#!/usr/bin/env node
/**
 * Optional Weekly Sync Script for BharatIAS OpenDesk Visual Maps (`atlas_leaders`).
 *
 * Queries Wikidata SPARQL for current Indian State/UT Chief Ministers & Governors
 * and sovereign world Heads of State / Government, outputs a normalized JSON snapshot,
 * and can optionally upsert records into Firestore `atlas_leaders/{entityId}`.
 *
 * Usage:
 *   node scripts/syncAtlasLeaders.mjs --dry-run
 *   node scripts/syncAtlasLeaders.mjs --out scripts/atlasLeadersSnapshot.json
 *   node scripts/syncAtlasLeaders.mjs --write   (requires FIREBASE_SERVICE_ACCOUNT + FIREBASE_PROJECT_ID)
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT = 'BharatIAS-OpenDesk-AtlasSync/1.0 (https://bharatias-opendesk.vercel.app)';
const REQUEST_TIMEOUT_MS = 20_000;

const INDIA_STATE_ID_MAP = {
  'andhra pradesh': 'ap',
  'arunachal pradesh': 'arunachal',
  assam: 'assam',
  bihar: 'bihar',
  chhattisgarh: 'chhattisgarh',
  goa: 'goa',
  gujarat: 'gujarat',
  haryana: 'haryana',
  'himachal pradesh': 'hp',
  jharkhand: 'jharkhand',
  karnataka: 'karnataka',
  kerala: 'kerala',
  keralam: 'kerala',
  'madhya pradesh': 'mp',
  maharashtra: 'maharashtra',
  manipur: 'manipur',
  meghalaya: 'meghalaya',
  mizoram: 'mizoram',
  nagaland: 'nagaland',
  odisha: 'odisha',
  punjab: 'punjab',
  rajasthan: 'rajasthan',
  sikkim: 'sikkim',
  'tamil nadu': 'tn',
  telangana: 'telangana',
  tripura: 'tripura',
  'uttar pradesh': 'up',
  uttarakhand: 'uttarakhand',
  'west bengal': 'wb',
  delhi: 'delhi',
  'national capital territory of delhi': 'delhi',
  'jammu and kashmir': 'jk',
  ladakh: 'ladakh',
  puducherry: 'puducherry',
  chandigarh: 'chandigarh',
  lakshadweep: 'lakshadweep',
  'andaman and nicobar islands': 'andaman',
  'dadra and nagar haveli and daman and diu': 'dnhdd',
};

const WORLD_COUNTRY_ID_MAP = {
  'united states': 'usa',
  'united states of america': 'usa',
  canada: 'canada',
  brazil: 'brazil',
  'united kingdom': 'uk',
  france: 'france',
  germany: 'germany',
  russia: 'russia',
  iran: 'iran',
  'united arab emirates': 'uae',
  egypt: 'egypt',
  'south africa': 'southafrica',
  india: 'india',
  'people\'s republic of china': 'china',
  china: 'china',
  japan: 'japan',
  indonesia: 'indonesia',
  australia: 'australia',
};

const INDIA_SPARQL = `
SELECT ?regionLabel ?cmLabel ?headLabel WHERE {
  ?region wdt:P17 wd:Q668 ;
          wdt:P31 ?type .
  VALUES ?type { wd:Q12443800 wd:Q467745 }
  OPTIONAL { ?region wdt:P6 ?cm . }
  OPTIONAL { ?region wdt:P35 ?head . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
`;

const WORLD_SPARQL = `
SELECT ?countryLabel ?headOfStateLabel ?headOfGovLabel WHERE {
  ?country wdt:P31 wd:Q3624078 .
  OPTIONAL { ?country wdt:P35 ?headOfState . }
  OPTIONAL { ?country wdt:P6 ?headOfGov . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
`;

async function queryWikidata(sparql) {
  const url = new URL(WIKIDATA_SPARQL_ENDPOINT);
  url.searchParams.set('format', 'json');
  url.searchParams.set('query', sparql);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Wikidata SPARQL returned HTTP ${res.status}`);
    }
    const json = await res.json();
    return Array.isArray(json?.results?.bindings) ? json.results.bindings : [];
  } finally {
    clearTimeout(timer);
  }
}

function slugifyCountry(name) {
  return `geo-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

function cleanLabel(binding, key) {
  const val = binding?.[key]?.value;
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || /^Q\d+$/.test(trimmed)) return '';
  return trimmed;
}

function buildRecordsFromSparql(indiaRows, worldRows, isoDate) {
  const records = {};

  for (const row of indiaRows) {
    const regionName = cleanLabel(row, 'regionLabel');
    if (!regionName) continue;
    const stateId = INDIA_STATE_ID_MAP[regionName.toLowerCase()];
    if (!stateId) continue;

    const cm = cleanLabel(row, 'cmLabel');
    const head = cleanLabel(row, 'headLabel');
    if (!cm && !head) continue;

    const docId = `india_${stateId}`;
    const existing = records[docId] ?? {
      entityId: docId,
      kind: 'india_state',
      lastUpdated: isoDate,
      source: 'Wikidata SPARQL',
    };

    if (cm) existing.chiefMinisterOrAdmin = `${cm} (CM)`;
    if (head) existing.governorOrLg = `${head} (Governor/LG)`;
    records[docId] = existing;
  }

  for (const row of worldRows) {
    const countryName = cleanLabel(row, 'countryLabel');
    if (!countryName) continue;
    const mappedId =
      WORLD_COUNTRY_ID_MAP[countryName.toLowerCase()] ?? slugifyCountry(countryName);
    const headOfState = cleanLabel(row, 'headOfStateLabel');
    const headOfGov = cleanLabel(row, 'headOfGovLabel');
    if (!headOfState && !headOfGov) continue;

    const combined =
      headOfGov && headOfState && headOfGov !== headOfState
        ? `${headOfGov} (Head of Govt) / ${headOfState}`
        : headOfGov || headOfState;

    const docId = `world_${mappedId}`;
    records[docId] = {
      entityId: docId,
      kind: 'world_country',
      headOfStateOrPM: combined,
      lastUpdated: isoDate,
      source: 'Wikidata SPARQL',
    };
  }

  return records;
}

async function getAccessTokenFromServiceAccount(serviceAccountJson) {
  const sa = JSON.parse(serviceAccountJson);
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    }),
  ).toString('base64url');
  const signingInput = `${header}.${claim}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(signingInput)
    .sign(sa.private_key, 'base64url');
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed: HTTP ${tokenRes.status}`);
  }
  const tokenJson = await tokenRes.json();
  return tokenJson.access_token;
}

function toFirestoreFields(record) {
  const fields = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string' && value.length > 0) {
      fields[key] = { stringValue: value };
    }
  }
  return fields;
}

async function fetchExistingFirestoreLeaders(projectId, accessToken) {
  const existing = {};
  let pageToken = '';
  do {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/atlas_leaders`,
    );
    url.searchParams.set('pageSize', '250');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      return existing;
    }
    const json = await res.json();
    const docs = Array.isArray(json.documents) ? json.documents : [];
    for (const doc of docs) {
      const docId = typeof doc.name === 'string' ? doc.name.split('/').pop() : '';
      if (!docId || !doc.fields) continue;
      const flat = {};
      for (const [k, v] of Object.entries(doc.fields)) {
        if (v && typeof v.stringValue === 'string') flat[k] = v.stringValue;
      }
      existing[docId] = flat;
    }
    pageToken = typeof json.nextPageToken === 'string' ? json.nextPageToken : '';
  } while (pageToken);
  return existing;
}

function hasLeaderChanged(prev, next) {
  if (!prev) return true;
  return (
    (prev.chiefMinisterOrAdmin || '') !== (next.chiefMinisterOrAdmin || '') ||
    (prev.governorOrLg || '') !== (next.governorOrLg || '') ||
    (prev.headOfStateOrPM || '') !== (next.headOfStateOrPM || '')
  );
}

async function writeRecordsToFirestore(records) {
  const rawServiceAccount =
    process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '';
  let parsedProjectId = '';
  if (rawServiceAccount.trim()) {
    try {
      const parsed = JSON.parse(rawServiceAccount);
      if (typeof parsed.project_id === 'string') parsedProjectId = parsed.project_id;
    } catch {
      // Handled below during token exchange if invalid JSON
    }
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || parsedProjectId;
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID (or service account project_id) is required for --write.');
  }

  let accessToken = process.env.FIRESTORE_ACCESS_TOKEN || '';
  if (!accessToken && rawServiceAccount.trim()) {
    accessToken = await getAccessTokenFromServiceAccount(rawServiceAccount);
  }
  if (!accessToken && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    const rawSa = await fs.readFile(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8');
    accessToken = await getAccessTokenFromServiceAccount(rawSa);
  }
  if (!accessToken) {
    throw new Error(
      'Provide FIREBASE_SERVICE_ACCOUNT, FIREBASE_SERVICE_ACCOUNT_JSON, FIRESTORE_ACCESS_TOKEN, or GOOGLE_APPLICATION_CREDENTIALS.',
    );
  }

  const existingDocs = await fetchExistingFirestoreLeaders(projectId, accessToken);
  const entries = Object.entries(records);
  let written = 0;
  let skippedUnchanged = 0;
  for (const [docId, record] of entries) {
    if (!hasLeaderChanged(existingDocs[docId], record)) {
      skippedUnchanged += 1;
      continue;
    }
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/atlas_leaders/${encodeURIComponent(docId)}`;
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: toFirestoreFields(record) }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Failed updating atlas_leaders/${docId} (${res.status}): ${body}`);
    }
    written += 1;
  }
  console.log(
    `[syncAtlasLeaders] Diff summary -> ${written} updated, ${skippedUnchanged} unchanged.`,
  );
  return written;
}

async function main() {
  const args = process.argv.slice(2);
  const shouldWrite = args.includes('--write');
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : '';
  const isoDate = new Date().toISOString().slice(0, 10);

  const [indiaRows, worldRows] = await Promise.all([
    queryWikidata(INDIA_SPARQL),
    queryWikidata(WORLD_SPARQL),
  ]);
  const records = buildRecordsFromSparql(indiaRows, worldRows, isoDate);
  const total = Object.keys(records).length;

  console.log(
    `[syncAtlasLeaders] Queried Wikidata SPARQL -> ${total} normalized leader records (${isoDate}).`,
  );

  if (outPath) {
    const resolved = path.resolve(process.cwd(), outPath);
    await fs.writeFile(resolved, JSON.stringify(records, null, 2), 'utf8');
    console.log(`[syncAtlasLeaders] Wrote snapshot to ${resolved}`);
  }

  if (shouldWrite) {
    const written = await writeRecordsToFirestore(records);
    console.log(`[syncAtlasLeaders] Synced ${written} documents to Firestore atlas_leaders.`);
  } else {
    console.log('[syncAtlasLeaders] Dry run complete (pass --write to push to Firestore).');
  }
}

main().catch((error) => {
  console.error('[syncAtlasLeaders] Error:', error instanceof Error ? error.message : error);
  process.exit(1);
});

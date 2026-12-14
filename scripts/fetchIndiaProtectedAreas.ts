// scripts/fetchIndiaProtectedAreas.ts
// Run with: node scripts/fetchIndiaProtectedAreas.ts

import fs from 'node:fs/promises';
import path from 'node:path';

export interface OsmProtectedArea {
  id: string;
  name: string;
  state: string;
  designation: string;
  lat: number;
  lon: number;
  wikidata: string | null;
}

const OVERPASS_QUERY = `
[out:json][timeout:60];
area["ISO3166-1"="IN"][admin_level=2]->.india;
(
  node["boundary"="national_park"](area.india);
  way["boundary"="national_park"](area.india);
  relation["boundary"="national_park"](area.india);
  relation["protect_class"="2"](area.india);
);
out center tags;
`;

async function fetchProtectedAreas() {
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': 'BharatIAS-OpenDesk/1.0 (Educational UPSC Open Source Project)',
    },
    body: `data=${encodeURIComponent(OVERPASS_QUERY)}`,
  });

  if (!res.ok) {
    throw new Error(`Overpass API returned HTTP ${res.status}`);
  }

  const json = (await res.json()) as { elements?: Array<Record<string, any>> };

  const deduped = new Map<string, OsmProtectedArea>();
  for (const el of json.elements || []) {
    const rawName = el.tags?.['name:en'] || el.tags?.name;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!rawName || typeof lat !== 'number' || typeof lon !== 'number') continue;

    const normalizedKey = String(rawName).trim().toLowerCase();
    if (deduped.has(normalizedKey)) continue;

    deduped.set(normalizedKey, {
      id: `osm-${el.id}`,
      name: String(rawName).trim(),
      state: el.tags?.['addr:state'] || el.tags?.['is_in:state'] || 'India',
      designation: el.tags?.designation || el.tags?.boundary || 'National Park / Protected Area',
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      wikidata: el.tags?.wikidata || null,
    });
  }

  const parks = Array.from(deduped.values()).sort((a, b) => a.name.localeCompare(b.name));
  const outPath = path.resolve('src/data/indiaProtectedAreas.json');
  await fs.writeFile(outPath, JSON.stringify(parks, null, 2), 'utf-8');
  console.log(`Fetched ${parks.length} Indian protected areas with coordinates to ${outPath}`);
}

fetchProtectedAreas();

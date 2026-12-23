export type CurrentAffairsTag =
  | 'GS I'
  | 'GS II'
  | 'GS III'
  | 'GS IV'
  | 'Police / SI / State PSC';

export interface CurrentAffairsBrief {
  id: string;
  tag: CurrentAffairsTag;
  headline: string;
  sourcePortal: string;
  summary: string;
  examRelevance: string;
  prelimsFact: string;
  mainsInterviewAngle: string;
}

export interface CurrentAffairsMcq {
  id: string;
  tag: CurrentAffairsTag;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DailyCurrentAffairsDigest {
  digestIndex: number;
  editionLabel: string;
  dateLabel: string;
  briefs: CurrentAffairsBrief[];
  quickCheckMcqs: CurrentAffairsMcq[];
}

const BRIEF_POOL: CurrentAffairsBrief[] = [
  {
    id: 'ca-pol-106',
    tag: 'GS II',
    headline: 'Delimitation, Census Readiness & Nari Shakti Vandan Adhiniyam Implementation',
    sourcePortal: 'PRS Legislative Research / Ministry of Law',
    summary:
      'Parliamentary and state-level reviews continue assessing administrative milestones linking Census data publication, delimitation commissions (Art. 82/170), and the operationalization of one-third women’s legislative seats under the 106th Constitutional Amendment.',
    examRelevance: 'Polity & Constitutional Federalism (Art. 82, 330A, 332A, 368).',
    prelimsFact:
      'The 106th Amendment reserves 1/3rd seats in Lok Sabha, State Assemblies, and Delhi Assembly (Art. 239AA) — NOT Rajya Sabha or State Legislative Councils.',
    mainsInterviewAngle:
      'Frame gender parity as democratic deepening while pairing delimitation with inter-state demographic-performance fiscal safeguards.',
  },
  {
    id: 'ca-sec-icjs',
    tag: 'Police / SI / State PSC',
    headline: 'Zero FIR, Mandatory Scene Forensics & ICJS Phase-II Rollout Under BNSS',
    sourcePortal: 'Ministry of Home Affairs / NCRB',
    summary:
      'State police stations are scaling mobile forensic van deployment for crimes carrying seven years or more imprisonment alongside full digital integration linking CCTNS police stations, e-Forensics labs, and e-Courts under ICJS.',
    examRelevance: 'Criminal Justice Modernization & Field Policing Standards (BNS / BNSS / BSA 2023).',
    prelimsFact:
      'Under BNSS Sec. 173, an e-FIR becomes formally recorded once signed/verified by the complainant within 3 days, and Zero FIR cannot be refused on boundary grounds.',
    mainsInterviewAngle:
      'Highlight why forensic manpower training and digital chain-of-custody verification matter more than hardware alone for higher conviction rates.',
  },
  {
    id: 'ca-eco-capex',
    tag: 'GS III',
    headline: 'RBI Liquidity Calibration, CPI Food Volatility & Public Capex Multiplier',
    sourcePortal: 'Reserve Bank of India / Ministry of Finance',
    summary:
      'Economic policy tracking emphasizes sustaining multi-year rail, highway, and PM Gati Shakti capital expenditure while keeping Headline CPI-Combined anchored inside the 4% ± 2% corridor amid weather-driven vegetable spikes.',
    examRelevance: 'Monetary Transmission, Fiscal Consolidation (FRBM) & Supply-Side Inflation.',
    prelimsFact:
      'If CPI-Combined stays above 6% or below 2% for three consecutive quarters, the Monetary Policy Committee must submit a statutory explanation report to the Union Government.',
    mainsInterviewAngle:
      'Distinguish demand-pull credit pressures (where Repo hikes act effectively) from perishable supply shocks (needing cold chains, e-NAM, and FCI OMSS releases).',
  },
  {
    id: 'ca-env-wetlands',
    tag: 'GS III',
    headline: 'Urban Flood Resilience, Amrit Dharohar & Coastal MISHTI Mangrove Shield',
    sourcePortal: 'MoEFCC / Indian Wetlands Portal',
    summary:
      'Urban local bodies and coastal states are pairing GIS wetland boundary mapping with shoreline mangrove belts under MISHTI to trap storm surges, replenish aquifers, and raise coastal Blue Carbon sequestration.',
    examRelevance: 'Environment, Disaster Mitigation & Ramsar Conservation.',
    prelimsFact:
      'Under Ramsar India’s Montreux Record status, Chilika Lake was removed in 2002 after hydrological revival—leaving Keoladeo (Rajasthan) and Loktak (Manipur) listed.',
    mainsInterviewAngle:
      'Connect Amrit Dharohar community stewardship directly to stopping urban flood-sponge encroachment in Bengaluru, Chennai, and Mumbai.',
  },
  {
    id: 'ca-hist-heritage',
    tag: 'GS I',
    headline: 'Maritime Heritage Conservation at Lothal & Paleoclimate Cultural Circuits',
    sourcePortal: 'Ministry of Culture / ASI',
    summary:
      'Archaeological and heritage investments spotlight Harappan hydraulic engineering at Dholavira (UNESCO World Heritage Site) and maritime port reconstruction at Lothal alongside digital conservation of classical manuscripts.',
    examRelevance: 'Ancient Indian Urbanism, Art & UNESCO Heritage Geography.',
    prelimsFact:
      'Dholavira in Kutch is unique among major Harappan cities for its 3-tier dressed-stone town plan (Citadel, Middle Town, Lower Town) and 16+ water reservoirs.',
    mainsInterviewAngle:
      'Link ancient rainwater harvesting wisdom cleanly to modern arid resilience and cultural heritage tourism.',
  },
  {
    id: 'ca-eth-karmayogi',
    tag: 'GS IV',
    headline: 'Mission Karmayogi Competency Benchmarks & Proactive Social Audits',
    sourcePortal: 'DARPG / Capacity Building Commission',
    summary:
      'District administrations increasingly integrate role-based iGOT Karmayogi modules with Panchayat Social Audits and Citizen’s Charter grievance SLA tracking via CPGRAMS to reduce last-mile delivery friction.',
    examRelevance: 'Ethics in Governance, Sevottam Framework & Foundational Civil Service Values.',
    prelimsFact:
      'DARPG’s Sevottam framework rests on three pillars: Citizen’s Charter implementation, Public Grievance Redressal, and Service Delivery Capability.',
    mainsInterviewAngle:
      'Quote Meghalaya’s statutory Social Audit model and T.S.R. Subramanian (2013) written-record rules as institutional pillars of ethical governance.',
  },
  {
    id: 'ca-sci-space-dpi',
    tag: 'GS III',
    headline: 'Deep-Space Solar Monitoring (Aditya-L1), NavIC Expansion & DPDP Guardrails',
    sourcePortal: 'ISRO / MeitY Official Releases',
    summary:
      'India’s technology roadmap combines uninterrupted L1 solar-storm telemetry protecting power grids with smartphone NavIC positioning adoption and operational rulemaking under the Digital Personal Data Protection Act, 2023.',
    examRelevance: 'Space Economy (IN-SPACe), NavIC & Informational Privacy Law.',
    prelimsFact:
      'Sun–Earth Lagrange Point L1 sits approximately 1.5 million km from Earth toward the Sun (~1% of the Earth–Sun distance), ensuring zero Earth-eclipse blind spots.',
    mainsInterviewAngle:
      'Balance Digital Public Infrastructure (UPI/ABDM) innovation speed with data minimization and independent regulatory oversight.',
  },
  {
    id: 'ca-psc-federal-grants',
    tag: 'Police / SI / State PSC',
    headline: 'State Finance Commissions, 16th FC Formula & District Disaster Mitigation Funds',
    sourcePortal: '16th Finance Commission / FinMin',
    summary:
      'Ahead of the 2026–31 award cycle, States and local bodies are submitting memoranda to the 16th Finance Commission seeking predictable disaster-mitigation grants (SDRF/DDMA), urban own-revenue reform, and fair tax-effort weights.',
    examRelevance: 'State-Centre Fiscal Relations, Local Self-Governance & Disaster Preparedness.',
    prelimsFact:
      'Unlike the Union Finance Commission (Art. 280), State Finance Commissions for Panchayats & Municipalities are mandated every 5 years under Articles 243I and 243Y.',
    mainsInterviewAngle:
      'Connect timely SFC Action Taken Reports directly to empowering District Collectors and local municipalities.',
  },
];

const MCQ_POOL: CurrentAffairsMcq[] = [
  {
    id: 'ca-mcq-1',
    tag: 'GS II',
    question:
      'Which legislatures are covered by the one-third women’s reservation under the 106th Constitutional Amendment Act, 2023?',
    options: [
      'Lok Sabha, State Legislative Assemblies, and the Legislative Assembly of NCT Delhi',
      'Lok Sabha and Rajya Sabha only, excluding State Legislative Assemblies',
      'All State Legislative Councils and Rajya Sabha exclusively',
      'Only Panchayats and Municipal Corporations under Part IX',
    ],
    correctIndex: 0,
    explanation:
      'The 106th Amendment inserts Articles 330A, 332A, and amends Art. 239AA for Lok Sabha, State Assemblies, and NCT Delhi Assembly (not Rajya Sabha or State Councils).',
  },
  {
    id: 'ca-mcq-2',
    tag: 'Police / SI / State PSC',
    question:
      'Under BNSS (2023), which statement regarding Zero FIR and crime-scene forensics is accurate?',
    options: [
      'Police must record a cognizable Zero FIR irrespective of station jurisdiction and mandate forensic inspection for offences punishable with 7+ years.',
      'Zero FIR may be refused if the incident occurred in a neighbouring district.',
      'Forensic inspection is restricted solely to financial tax offences.',
      'An e-FIR takes effect permanently without complainant signature.',
    ],
    correctIndex: 0,
    explanation:
      'BNSS Sec. 173 enforces boundary-free Zero FIR (and 3-day signature for e-FIR), while Sec. 176 mandates forensic visits for offences carrying ≥7 years punishment.',
  },
  {
    id: 'ca-mcq-3',
    tag: 'GS III',
    question:
      'Under Section 45ZA / RBI flexible inflation targeting framework, when is the Monetary Policy Committee deemed to have failed its inflation target?',
    options: [
      'When average CPI-Combined stays above 6% or below 2% for three consecutive quarters',
      'Whenever Wholesale Price Index crosses 5% in any single month',
      'If Core Inflation rises by 0.5% during monsoon sowing months',
      'When GDP growth falls below 8% in a single fiscal quarter',
    ],
    correctIndex: 0,
    explanation:
      'Statutory failure triggers when Headline CPI-Combined remains outside the 2%–6% tolerance band for three consecutive quarters.',
  },
  {
    id: 'ca-mcq-4',
    tag: 'GS I',
    question:
      'Which Harappan site is uniquely distinguished by a three-tier town division alongside large dressed-stone rainwater reservoirs?',
    options: ['Dholavira (Kutch)', 'Kalibangan (Rajasthan)', 'Chanhudaro (Sindh)', 'Banawali (Haryana)'],
    correctIndex: 0,
    explanation:
      'Unlike standard two-part Harappan towns, UNESCO-listed Dholavira features Citadel, Middle Town, and Lower Town with rock-cut/stone water reservoirs.',
  },
  {
    id: 'ca-mcq-5',
    tag: 'GS IV',
    question:
      'Which three pillars define DARPG’s Sevottam public service quality model?',
    options: [
      'Citizen’s Charter implementation, Public Grievance Redressal, and Service Delivery Capability',
      'Preventive Detention, Classified Budgets, and Executive Ordinances',
      'Import Tariffs, Forex Pegging, and PSU Privatisation',
      'Bicameral Debates, Question Hour, and Whip Enforcement',
    ],
    correctIndex: 0,
    explanation:
      'Sevottam (Seva + Uttam) combines measurable Citizen’s Charters, effective grievance redressal (CPGRAMS), and internal delivery capacity.',
  },
  {
    id: 'ca-mcq-6',
    tag: 'Police / SI / State PSC',
    question:
      'Which constitutional articles mandate constituting a State Finance Commission every 5 years for Panchayats and Municipalities?',
    options: [
      'Articles 243I and 243Y',
      'Articles 280 and 281 exclusively',
      'Articles 324 and 329',
      'Articles 352 and 356',
    ],
    correctIndex: 0,
    explanation:
      'Article 280 creates the Union Finance Commission, whereas Articles 243I (Panchayats) and 243Y (Municipalities) govern State Finance Commissions.',
  },
];

export function getDailyCurrentAffairsDigest(levelNumber = 1): DailyCurrentAffairsDigest {
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(now);

  const rotationOffset = Math.max(0, Math.floor(levelNumber - 1)) % BRIEF_POOL.length;
  const briefs = [
    ...BRIEF_POOL.slice(rotationOffset),
    ...BRIEF_POOL.slice(0, rotationOffset),
  ].slice(0, 7);

  const mcqOffset = Math.max(0, Math.floor(levelNumber - 1)) % MCQ_POOL.length;
  const quickCheckMcqs = [
    MCQ_POOL[mcqOffset],
    MCQ_POOL[(mcqOffset + 2) % MCQ_POOL.length],
    MCQ_POOL[(mcqOffset + 4) % MCQ_POOL.length],
  ];

  return {
    digestIndex: rotationOffset + 1,
    editionLabel: `Daily Current Affairs · Edition #${String(levelNumber).padStart(3, '0')}`,
    dateLabel,
    briefs,
    quickCheckMcqs,
  };
}

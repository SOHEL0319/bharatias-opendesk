export type PolicyDomain =
  | 'Polity & Law'
  | 'Security & Policing'
  | 'Economy'
  | 'Environment'
  | 'Governance'
  | 'Social Sector';

export interface OfficialPolicyPortal {
  id: string;
  name: string;
  domain: PolicyDomain;
  examRelevanceTag: string;
  primaryUrl: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
  coverage: string;
  upscUsageGuide: string;
}

export interface PolicyBriefDossier {
  id: string;
  title: string;
  domain: PolicyDomain;
  examRelevanceTag: string;
  gsTags: ('GS-I' | 'GS-II' | 'GS-III' | 'GS-IV')[];
  ministryOrBody: string;
  keySummary: string;
  constitutionalOrStatutoryLinkage: string;
  realWorldImpact: string;
  challenges: string[];
  wayForward: string[];
  officialUrl: string;
}

export const POLICY_HUB_PROVENANCE = {
  feedMode: 'STATIC_CURATED' as const,
  lastVerifiedDate: '2026-04-01',
  editionLabel: 'Curated Core Foundations (Verified 2026-04-01)',
  sourceAttribution:
    'Synthesized from PRS Legislative Research, PIB, Union Budget & Economic Survey, India Code, MHA, MNRE, MeitY, NITI Aayog, and Supreme Court digests.',
};

export const POLICY_DOMAINS: ('All' | PolicyDomain)[] = [
  'All',
  'Polity & Law',
  'Security & Policing',
  'Economy',
  'Environment',
  'Governance',
  'Social Sector',
];

export const OFFICIAL_POLICY_PORTALS: OfficialPolicyPortal[] = [
  {
    id: 'portal-indiacode',
    name: 'India Code & Legislative Department',
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    primaryUrl: 'https://www.indiacode.nic.in/',
    secondaryUrl: 'https://legislative.gov.in/',
    secondaryLabel: 'Constitution Bare Act',
    coverage: 'Authoritative Bare Acts of Parliament, Constitutional Amendments & BNS / BNSS / BSA Codes',
    upscUsageGuide: 'Verify verbatim Article clauses, schedule entries & statutory sections for IAS/IPS/SI exams.',
  },
  {
    id: 'portal-prs',
    name: 'PRS Legislative Research',
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    primaryUrl: 'https://prsindia.org/',
    coverage: 'Pending Bills, Standing Committee Reports, Parliamentary Trackers & State Budgets',
    upscUsageGuide: 'Track Bill summaries, key amendments, and Standing Committee critiques directly for GS-II.',
  },
  {
    id: 'portal-mha-certin',
    name: 'MHA, I4C & CERT-In Portals',
    domain: 'Security & Policing',
    examRelevanceTag: 'Police / SI / IPS',
    primaryUrl: 'https://www.mha.gov.in/',
    secondaryUrl: 'https://www.cert-in.org.in/',
    secondaryLabel: 'CERT-In',
    coverage: 'Internal Security Annual Reports, BNS/BNSS/BSA rules, 1930 Cyber Helpline & Coastal/Border schemes',
    upscUsageGuide: 'Primary source for Police modernization, LWE SAMADHAN data, cyber forensics & border infra.',
  },
  {
    id: 'portal-budget',
    name: 'India Budget, RBI & MoSPI Data',
    domain: 'Economy',
    examRelevanceTag: 'Economy',
    primaryUrl: 'https://www.indiabudget.gov.in/',
    secondaryUrl: 'https://www.rbi.org.in/',
    secondaryLabel: 'RBI Reports',
    coverage: 'Union Budget, Economic Survey, Finance Commission, RBI MPC & MoSPI CPI/PLFS metrics',
    upscUsageGuide: 'Extract exact fiscal deficit targets, capex ratios, CPI trends & GST Council metrics cleanly.',
  },
  {
    id: 'portal-moefcc-ndma',
    name: 'MoEFCC, Indian Wetlands & NDMA',
    domain: 'Environment',
    examRelevanceTag: 'Environment',
    primaryUrl: 'https://moef.gov.in/',
    secondaryUrl: 'https://ndma.gov.in/',
    secondaryLabel: 'NDMA SOPs',
    coverage: 'Ramsar/Montreux sites, Tiger/Elephant census, Panchamrit NDCs, EIA & Heatwave/Flood plans',
    upscUsageGuide: 'Verify protected species schedules, environmental acts & Disaster Management guidelines.',
  },
  {
    id: 'portal-pib-niti',
    name: 'PIB, NITI Aayog & DARPG',
    domain: 'Governance',
    examRelevanceTag: 'Ethics & Governance',
    primaryUrl: 'https://pib.gov.in/',
    secondaryUrl: 'https://www.niti.gov.in/',
    secondaryLabel: 'NITI Aayog',
    coverage: 'Cabinet approvals, National MPI, SDG India Index, Aspirational Districts & 2nd ARC Sevottam',
    upscUsageGuide: 'Authoritative public-administration metrics and DPI/e-governance case benchmarks.',
  },
  {
    id: 'portal-education-health',
    name: 'MoE (NEP 2020) & NHA (Ayushman Bharat)',
    domain: 'Social Sector',
    examRelevanceTag: 'Ethics & Governance',
    primaryUrl: 'https://www.education.gov.in/',
    secondaryUrl: 'https://nha.gov.in/',
    secondaryLabel: 'Ayushman NHA',
    coverage: 'NEP 2020 FLN/ANRF dashboards, PM-JAY 70+ coverage, ABDM digital health & NFSA/JJM water data',
    upscUsageGuide: 'Anchor GS-II Health, Education, Poverty & Social Justice answers with live ministry metrics.',
  },
];

export const UPSC_POLICY_BRIEFS: PolicyBriefDossier[] = [
  {
    id: 'brief-digital-public-infra',
    title: 'Digital Public Infrastructure (UPI, DigiLocker, ONDC & DPDP Act)',
    domain: 'Governance',
    examRelevanceTag: 'Science & Tech',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'MeitY / NPCI / DPIIT',
    keySummary:
      'India built population-scale open digital rails—Identity (Aadhaar), Fast Payments (UPI), Verifiable Credentials (DigiLocker), and Unbundled Commerce (ONDC)—anchored in consent-based informational privacy under the Digital Personal Data Protection (DPDP) Act, 2023.',
    constitutionalOrStatutoryLinkage:
      'Article 21 Fundamental Right to Privacy (K.S. Puttaswamy 2017); DPDP Act 2023 (Data Protection Board, consent & children’s age <18 safeguards); Payment & Settlement Systems Act 2007.',
    realWorldImpact:
      'UPI crosses 14+ billion monthly transactions at near-zero merchant fee, cut DBT welfare leakage drastically, enabled ONDC small-kirana discovery, and became India’s G20 Global South export model ("India Stack Global").',
    challenges: [
      'Digital divide & elderly biometric/connectivity exclusion in rural areas.',
      'Rising UPI/social-engineering cyber scams and broad Sec. 17 state exemptions under DPDP Act.',
    ],
    wayForward: [
      'Mandate offline Exception Registers alongside UPI/Aadhaar, operationalize an independent Data Protection Board, and expand rural digital literacy.',
    ],
    officialUrl: 'https://www.meity.gov.in/',
  },
  {
    id: 'brief-internal-security-cyber',
    title: 'Internal Security & Cyber Policing (1930 I4C, Border & Coastal Grid)',
    domain: 'Security & Policing',
    examRelevanceTag: 'Police / SI / IPS',
    gsTags: ['GS-III'],
    ministryOrBody: 'Ministry of Home Affairs (MHA) / I4C / CERT-In',
    keySummary:
      'India’s security architecture blends proactive cyber financial defence (I4C & 1930 helpline) with "One Border One Force" terrestrial guarding, Vibrant Villages along the LAC, and post-26/11 coastal radar & Sagar Prahari Bal coordination.',
    constitutionalOrStatutoryLinkage:
      'Seventh Schedule Union List Entry 2/2A; Information Technology Act 2000 (Sec. 66D/69/70B CERT-In); Unlawful Activities (Prevention) Act (UAPA); PMLA 2002 & Coastal Security SOPs.',
    realWorldImpact:
      'Real-time MHA I4C 1930 portal integration with 250+ banks freezes scammed cyber-fraud funds before layering across interstate mule ATMs, while LWE-affected districts dropped by over 60% under SAMADHAN.',
    challenges: [
      'AI deepfake voice/video "digital arrest" scams, cross-border encrypted servers & drone smuggling along western borders.',
      'Coordination gaps between state marine police boats, Indian Coast Guard, and Navy.',
    ],
    wayForward: [
      'Expand state cyber forensic labs at every district police HQ, enforce SIM/KYC mule-account analytics, and deepen community coastal intelligence via fishermen.',
    ],
    officialUrl: 'https://www.mha.gov.in/',
  },
  {
    id: 'brief-police-reforms-modernization',
    title: 'Police Reforms & Criminal Justice Modernization (Prakash Singh & BNS/BNSS/BSA)',
    domain: 'Security & Policing',
    examRelevanceTag: 'Police / SI / IPS',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'MHA / Supreme Court Monitoring / State Home Departments',
    keySummary:
      'Combines institutional autonomy urged in Prakash Singh v. Union of India (2006) with the 2023 criminal code overhaul (BNS, BNSS, BSA effective July 1, 2024) introducing statutory Zero FIR, e-Courts integration, and mandatory forensics for ≥7-year offences.',
    constitutionalOrStatutoryLinkage:
      'State List Entries 1 & 2 (Public Order & Police); Articles 20–22 custody rights; Prakash Singh (2006) 7 Directives; BNS / BNSS / BSA 2023 & Inter-Operable Criminal Justice System (ICJS).',
    realWorldImpact:
      'Zero FIR eliminates victim station-hopping, mandatory audio-video search recording checks custodial abuse allegations, and e-Courts/ICJS digital evidence links police CCTNS directly to courts and prisons.',
    challenges: [
      'Weak State compliance with Prakash Singh (fixed DGP/SP 2-year tenures, separating Investigation from Law & Order, independent Police Complaints Authorities).',
      'Acute shortage of mobile forensic vans, FSL chemists, and station-level SI training.',
    ],
    wayForward: [
      'Mandate dedicated Investigation Units at Thanas, scale mobile district FSL labs under Police Modernisation grants, and implement Model Police Act transparency.',
    ],
    officialUrl: 'https://www.indiacode.nic.in/',
  },
  {
    id: 'brief-energy-climate-resilience',
    title: 'Energy Transition & Climate Resilience (Solar, Green H₂, EVs & Urban Heat/Floods)',
    domain: 'Environment',
    examRelevanceTag: 'Environment',
    gsTags: ['GS-III'],
    ministryOrBody: 'MNRE / MoEFCC / NDMA',
    keySummary:
      'India pairs utility/rooftop solar expansion (PM Surya Ghar), National Green Hydrogen Mission (5 MMT/yr target), and ACC battery/EV PLI incentives with proactive Heatwave Action Plans and urban flood-sponge restoration.',
    constitutionalOrStatutoryLinkage:
      'Article 48A & 51A(g); Art. 21 Climate Right (M.K. Ranjitsinh v. Union of India, 2024); Energy Conservation (Amendment) Act 2022 (Carbon Credit Market); Disaster Management Act 2005.',
    realWorldImpact:
      'Non-fossil electricity crossed 45%+ installed capacity share; Ahmedabad Heat Action Plan & Odisha cyclone shelters slashed mortality; Green Hydrogen SIGHT incentives are seeding industrial steel/fertilizer decarbonization.',
    challenges: [
      'Grid evening stability ("duck curve") lacking pumped-hydro/battery storage & high Chinese polysilicon/lithium supply reliance.',
      'Urban lake/wetland concretization causing severe flash floods in Bengaluru, Chennai & Mumbai.',
    ],
    wayForward: [
      'Accelerate off-stream Pumped Hydro storage, domestic critical-mineral processing, coastal MISHTI mangrove shields & GIS-enforced urban blue-green drainage corridors.',
    ],
    officialUrl: 'https://mnre.gov.in/',
  },
  {
    id: 'brief-education-health-welfare',
    title: 'Education, Health & Social Welfare (NEP 2020, PM-JAY, ABDM & PDS/JJM)',
    domain: 'Social Sector',
    examRelevanceTag: 'Ethics & Governance',
    gsTags: ['GS-II'],
    ministryOrBody: 'Ministry of Education / MoHFW (NHA) / Food & Jal Shakti',
    keySummary:
      'Shifts social policy toward lifecycle human capital—Foundational Literacy (NEP 2020 NIPUN Bharat), ₹5L universal/70+ health cover (Ayushman Bharat + ABHA IDs), One Nation One Ration Card portability, and 55 lpcd rural tap water (Jal Jeevan Mission).',
    constitutionalOrStatutoryLinkage:
      'Article 21A (RTE), Article 45 (ECCE), Article 47 (Nutrition & Health); National Food Security Act 2013 & Puttaswamy exception safeguards against biometric failure.',
    realWorldImpact:
      'One Nation One Ration Card gave migrant labourers nationwide grain portability, Ayushman Arogya Mandirs scaled primary screening, and rural piped tap coverage rose sharply toward universal reach.',
    challenges: [
      'Public spending (~2.1% GDP health, ~4.1% education) lags NEP 6% / NHP 2.5% targets.',
      'Primary school learning deficits (ASER gaps), rural specialist doctor shortages & sustainable groundwater recharge behind JJM taps.',
    ],
    wayForward: [
      'Prioritize NIPUN Bharat FLN outcome audits, strengthen CHC/district hospital staffing + ABDM fraud analytics, and enforce NFSA Exception Registers alongside Paani Samiti water-source O&M.',
    ],
    officialUrl: 'https://nha.gov.in/',
  },
  {
    id: 'brief-federal-fiscal-governance',
    title: 'Federal Fiscal Governance & Cooperative Federalism (16th FC & GST Council)',
    domain: 'Economy',
    examRelevanceTag: 'Economy',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: '16th Finance Commission (Art. 280) / GST Council (Art. 279A) / MoF',
    keySummary:
      'Balances vertical Centre–State revenue sharing (41% under 15th FC) and horizontal equalization formulas (16th FC award period 2026–31) alongside consensus indirect taxation in the GST Council and capex-driven FRBM consolidation.',
    constitutionalOrStatutoryLinkage:
      'Articles 268–281 (Art. 279A GST Council: 1/3rd Union + 2/3rd States weighted vote; Art. 280 Finance Commission); 101st Constitutional Amendment Act 2016; FRBM Act 2003.',
    realWorldImpact:
      'GST unified India’s fragmented state check-posts into one common national market boosting logistics speed and compliance, while 50-year interest-free Union capex loans catalyzed state infrastructure investment.',
    challenges: [
      'Expanding Union cesses/surcharges (outside divisible pool!) shrinks real shareable revenue for States.',
      'Balancing Southern/industrial states’ Tax Effort weight against backward states’ Income Distance equity needs.',
    ],
    wayForward: [
      'Cap central surcharges transparently, strengthen State Finance Commission 3Fs devolution to municipalities, and gradually rationalize GST slabs & include excluded energy inputs.',
    ],
    officialUrl: 'https://fincomindia.nic.in/',
  },
  {
    id: 'brief-constitutional-amendments-101-106',
    title: 'Constitutional Amendments (101st–106th) & Judicial Federalism',
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    gsTags: ['GS-II'],
    ministryOrBody: 'Ministry of Law and Justice / Parliament of India',
    keySummary:
      'Tracks India’s latest constitutional evolution—pooled GST federalism (101st), NCBC & SEBC state lists (102nd/105th), 10% EWS affirmative action (103rd), SC/ST seat extension (104th), and 33% Women’s legislative reservation (106th Nari Shakti Vandan).',
    constitutionalOrStatutoryLinkage:
      'Article 368 amending power bounded by Kesavananda Bharati Basic Structure; Arts. 15(6)/16(6), Art. 338B, Art. 342A, Arts. 330A/332A/239AA.',
    realWorldImpact:
      'Upheld EWS economic reservation in Janhit Abhiyan (2022) expanding equality doctrine, restored State SEBC list autonomy via 105th Amendment, and enshrined 1/3rd women’s parliamentary/assembly seats.',
    challenges: [
      'Delay linking 106th Amendment rollout to post-Census delimitation & unresolved debates around 50% Indra Sawhney ceiling.',
    ],
    wayForward: [
      'Time-bound Census & transparent delimitation consultation paired with internal party women-ticket democratization immediately.',
    ],
    officialUrl: 'https://legislative.gov.in/',
  },
];

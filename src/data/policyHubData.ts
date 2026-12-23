export type PolicyDomain =
  | 'Bills & Acts'
  | 'Economic & Fiscal'
  | 'Flagship Schemes'
  | 'Constitutional & Supreme Court'
  | 'International & Strategic'
  | 'Reports & Indices';

export interface OfficialPolicyPortal {
  id: string;
  name: string;
  domain: PolicyDomain;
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
  gsTags: ('GS-I' | 'GS-II' | 'GS-III' | 'GS-IV')[];
  ministryOrBody: string;
  constitutionalOrStatutoryLinkage: string;
  keyProvisions: string[];
  mainsApplication: string;
  officialUrl: string;
}

export const POLICY_HUB_PROVENANCE = {
  feedMode: 'STATIC_CURATED' as const,
  lastVerifiedDate: '2026-04-01',
  editionLabel: 'Curated Institutional Edition (Verified 2026-04-01)',
  sourceAttribution:
    'Compiled from PRS Legislative Research, PIB, Union Budget & Economic Survey, India Code, NITI Aayog, and Supreme Court digests.',
};

export const POLICY_DOMAINS: ('ALL' | PolicyDomain)[] = [
  'ALL',
  'Bills & Acts',
  'Economic & Fiscal',
  'Flagship Schemes',
  'Constitutional & Supreme Court',
  'International & Strategic',
  'Reports & Indices',
];

export const OFFICIAL_POLICY_PORTALS: OfficialPolicyPortal[] = [
  {
    id: 'portal-prs',
    name: 'PRS Legislative Research',
    domain: 'Bills & Acts',
    primaryUrl: 'https://prsindia.org/',
    coverage: 'Pending Bills, Standing Committee Reports, Parliamentary Session Trackers & State Budgets',
    upscUsageGuide: 'Track Bill summaries, key amendments, and Standing Committee critiques directly for GS-II Parliamentary & legislative questions.',
  },
  {
    id: 'portal-pib',
    name: 'Press Information Bureau (PIB)',
    domain: 'Flagship Schemes',
    primaryUrl: 'https://pib.gov.in/',
    coverage: 'Official Union Ministry releases, Cabinet approvals & Year-End Reviews',
    upscUsageGuide: 'Primary Prelims & Mains verification source for Cabinet decisions, scheme guidelines, and Year-End Ministry scorecards.',
  },
  {
    id: 'portal-budget',
    name: 'India Budget & Economic Survey',
    domain: 'Economic & Fiscal',
    primaryUrl: 'https://www.indiabudget.gov.in/',
    secondaryUrl: 'https://www.indiabudget.gov.in/economicsurvey/',
    secondaryLabel: 'Economic Survey',
    coverage: 'Union Budget documents, FRBM statements, Finance Commission & Economic Survey chapters',
    upscUsageGuide: 'Extract authentic fiscal deficit targets, capex allocation ratios, and CEA macroeconomic framing for GS-III.',
  },
  {
    id: 'portal-niti',
    name: 'NITI Aayog',
    domain: 'Reports & Indices',
    primaryUrl: 'https://www.niti.gov.in/',
    coverage: 'National Multidimensional Poverty Index (MPI), SDG India Index, Aspirational Districts/Blocks & Strategy Papers',
    upscUsageGuide: 'Cite cooperative federalism rankings, MPI indicators, and policy roadmaps for balanced GS-II/GS-III conclusions.',
  },
  {
    id: 'portal-indiacode',
    name: 'India Code & Legislative Department',
    domain: 'Bills & Acts',
    primaryUrl: 'https://www.indiacode.nic.in/',
    secondaryUrl: 'https://legislative.gov.in/',
    secondaryLabel: 'Legislative Dept',
    coverage: 'Authoritative Bare Acts of Parliament, Constitutional Amendments & BNS / BNSS / BSA Codes',
    upscUsageGuide: 'Verify exact section wording, schedule structures, and constitutional amendment articles without coaching misquotes.',
  },
  {
    id: 'portal-mea',
    name: 'Ministry of External Affairs (MEA)',
    domain: 'International & Strategic',
    primaryUrl: 'https://www.mea.gov.in/',
    coverage: 'Bilateral briefs, G20/BRICS/QUAD/SCO/BIMSTEC declarations & Foreign Policy Year-End Reviews',
    upscUsageGuide: 'Source India’s official bilateral trade corridors, Indo-Pacific SAGAR doctrine & multilateral summit outcomes for GS-II IR.',
  },
  {
    id: 'portal-rbi-mospi',
    name: 'Reserve Bank of India (RBI) & MoSPI',
    domain: 'Economic & Fiscal',
    primaryUrl: 'https://www.rbi.org.in/',
    secondaryUrl: 'https://www.mospi.gov.in/',
    secondaryLabel: 'MoSPI Data',
    coverage: 'MPC resolutions, Financial Stability Report, CPI/IIP & PLFS periodic labour force surveys',
    upscUsageGuide: 'Reference CPI inflation bands, banking NPA/CRAR trends, GDP/GVA shares & LFPR employment data accurately.',
  },
  {
    id: 'portal-sci-lawcomm',
    name: 'Supreme Court of India & Law Commission',
    domain: 'Constitutional & Supreme Court',
    primaryUrl: 'https://www.sci.gov.in/',
    secondaryUrl: 'https://lawcommissionofindia.nic.in/',
    secondaryLabel: 'Law Commission',
    coverage: 'Constitution Bench judgments, Basic Structure/Federalism rulings & Law Commission Reports',
    upscUsageGuide: 'Anchor GS-II Polity answers with verified ratio decidendi (Kesavananda Bharati, Bommai, Puttaswamy, Article 32/142).',
  },
];

export const UPSC_POLICY_BRIEFS: PolicyBriefDossier[] = [
  {
    id: 'brief-constitutional-amendments-101-106',
    title: 'Recent Constitutional Amendments (101st to 106th Amendments)',
    domain: 'Constitutional & Supreme Court',
    gsTags: ['GS-II'],
    ministryOrBody: 'Ministry of Law and Justice / Parliament of India',
    constitutionalOrStatutoryLinkage: 'Article 368; Arts. 246A, 269A, 279A (101st); Art. 338B (102nd); Arts. 15(6), 16(6) (103rd); Art. 334 (104th); Art. 342A (105th); Arts. 330A, 332A, 239AA (106th)',
    keyProvisions: [
      '101st (2016): Introduced Goods & Services Tax (GST) and GST Council (Art. 279A) as a cooperative federal institution.',
      '102nd (2018) & 105th (2021): Granted constitutional status to NCBC (Art. 338B) and restored States’ power to maintain SEBC lists.',
      '103rd (2019): 10% EWS reservation in education & public employment (upheld 3:2 in Janhit Abhiyan v. Union of India, 2022).',
      '104th (2019) & 106th (2023): Extended SC/ST Lok Sabha/Assembly seats by 10 years, discontinued Anglo-Indian nominations, and enacted Nari Shakti Vandan Adhiniyam (33% women’s reservation post-delimitation/census).',
    ],
    mainsApplication: 'Use to illustrate living constitutionalism, pooled fiscal sovereignty (GST Council), substantive equality (EWS), and gender representation (106th Amendment).',
    officialUrl: 'https://legislative.gov.in/',
  },
  {
    id: 'brief-bns-bnss-bsa-2023',
    title: 'New Criminal Justice Codes: BNS, BNSS & BSA (2023)',
    domain: 'Bills & Acts',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'Ministry of Home Affairs (MHA)',
    constitutionalOrStatutoryLinkage: 'Bharatiya Nyaya Sanhita (replaces IPC 1860), Bharatiya Nagarik Suraksha Sanhita (CrPC 1973), Bharatiya Sakshya Adhiniyam (Evidence Act 1872); Effective July 1, 2024',
    keyProvisions: [
      'Citizen-centric policing: Zero FIR (register FIR at any police station), e-FIR, and mandatory audio-video recording of searches/seizures.',
      'Mandatory forensic team visits for offences punishable with 7 years or more to boost scientific conviction rates.',
      'Introduced Community Service as a formal minor penalty; Section 152 BNS replaces colonial sedition language with acts endangering sovereignty & integrity.',
      'Prescribed statutory timelines for charge-sheets (90/180 days), judgment pronouncement (30–45 days), and electronic digital records admissibility under BSA.',
    ],
    mainsApplication: 'Highlight decolonization of justice ("Dand-Vidhan to Nyaya-Vidhan"), victim-centric accountability, and forensic infrastructure capacity needs in GS-II/GS-III.',
    officialUrl: 'https://www.indiacode.nic.in/',
  },
  {
    id: 'brief-dpdp-act-2023',
    title: 'Digital Personal Data Protection (DPDP) Act, 2023',
    domain: 'Bills & Acts',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'Ministry of Electronics & Information Technology (MeitY)',
    constitutionalOrStatutoryLinkage: 'Article 21 Fundamental Right to Privacy (Justice K.S. Puttaswamy v. Union of India, 2017); Srikrishna Committee framework',
    keyProvisions: [
      'Governs processing of digital personal data inside India and extraterritorial profiling of Indian residents.',
      'Establishes consent-driven duties of Data Fiduciaries (notice, purpose limitation, erasure, Significant Data Fiduciary DPIA audits).',
      'Confers Data Principals with rights of access, correction, erasure, grievance redressal, and verifiable parental consent for children (<18 yrs).',
      'Creates Data Protection Board of India for adjudication & penalties up to ₹250 crore; Section 17 permits narrowly defined state/research exemptions.',
    ],
    mainsApplication: 'Examine balance between India’s trillion-dollar digital economy / DPI innovation, user informational privacy, and RTI/state-exemption safeguards.',
    officialUrl: 'https://www.meity.gov.in/',
  },
  {
    id: 'brief-nep-2020',
    title: 'National Education Policy (NEP) 2020',
    domain: 'Flagship Schemes',
    gsTags: ['GS-II', 'GS-I'],
    ministryOrBody: 'Ministry of Education (Kasturirangan Drafting Committee)',
    constitutionalOrStatutoryLinkage: 'Article 21A (Right to Education), 42nd Amendment Concurrent List Entry 25, Article 45 ECCE',
    keyProvisions: [
      'Replaces 10+2 with 5+3+3+4 curricular structure covering Foundational Stage (ages 3–8) to Secondary (14–18).',
      'Prioritizes Foundational Literacy & Numeracy (FLN) via NIPUN Bharat Mission and instruction in mother tongue/regional language till Grade 5.',
      'Reforms higher education: 4-year multidisciplinary UG with multiple entry-exit (Academic Bank of Credits), MERU, NRF (Anusandhan National Research Foundation), and PARAKH assessment.',
      'Targets raising combined Centre–State public education expenditure toward 6% of GDP and 50% Higher Education GER by 2035.',
    ],
    mainsApplication: 'Link demographic dividend conversion, human capital formation, research ecosystem (ANRF), and Centre-State fiscal capacity in GS-II Social Justice.',
    officialUrl: 'https://www.education.gov.in/',
  },
  {
    id: 'brief-pm-gati-shakti-nlp',
    title: 'PM Gati Shakti National Master Plan & National Logistics Policy (2022)',
    domain: 'Flagship Schemes',
    gsTags: ['GS-III'],
    ministryOrBody: 'DPIIT, Ministry of Commerce & Industry',
    constitutionalOrStatutoryLinkage: 'Whole-of-Government GIS Integration (16 Central Ministries & State Master Plans + BISAG-N)',
    keyProvisions: [
      'Integrates 7 growth engines: Roads, Railways, Airports, Ports, Mass Transport, Waterways & Logistics Infrastructure on one GIS digital platform.',
      'National Logistics Policy (NLP) operationalizes Unified Logistics Interface Platform (ULIP) and Ease of Logistics (ELOG) portal.',
      'Aims to eliminate departmental silos, prevent duplicate digging/clearances, and cut India’s logistics cost from ~13–14% toward global single-digit (~8%) benchmarks.',
    ],
    mainsApplication: 'Cite as India’s flagship model for capex multiplier efficiency, multimodal infrastructure competitiveness, and "Whole-of-Government" governance.',
    officialUrl: 'https://dpiit.gov.in/',
  },
  {
    id: 'brief-green-hydrogen-mission',
    title: 'National Green Hydrogen Mission (NGHM)',
    domain: 'Flagship Schemes',
    gsTags: ['GS-III'],
    ministryOrBody: 'Ministry of New & Renewable Energy (MNRE)',
    constitutionalOrStatutoryLinkage: 'UNFCCC Paris NDCs & Panchamrit 2030/2070 Decarbonization Roadmap',
    keyProvisions: [
      'Initial outlay of ₹19,744 crore (SIGHT programme incentives for domestic electrolyser manufacturing and green hydrogen production).',
      'Targets 5 Million Metric Tonnes (MMT) per annum green hydrogen capacity by 2030 alongside ~125 GW of associated renewable energy addition.',
      'Prioritizes hard-to-abate sectors: green ammonia/fertilizers, petroleum refining, green steel pilot hubs, and maritime bunkering.',
    ],
    mainsApplication: 'Connect clean energy sovereignty (cutting fossil imports), industrial decarbonization, and export-hub competitiveness.',
    officialUrl: 'https://mnre.gov.in/',
  },
  {
    id: 'brief-pli-schemes',
    title: 'Production Linked Incentive (PLI) Schemes (14 Sectors)',
    domain: 'Economic & Fiscal',
    gsTags: ['GS-III'],
    ministryOrBody: 'DPIIT / Respective Line Ministries',
    constitutionalOrStatutoryLinkage: 'Atmanirbhar Bharat Industrial Policy; Outcome-based Fiscal Transfer (~₹1.97 Lakh Crore Outlay)',
    keyProvisions: [
      'Provides 4%–6% incremental sales incentives over 5 years tied strictly to achieving domestic value addition & production milestones.',
      'Covers 14 strategic sectors: Mobile/Electronics, Semicon India, Pharma APIs/KSMs, Medical Devices, Automobiles/EVs, ACC Batteries, Solar PV Modules, Specialty Steel & Drones.',
      'Significantly boosted smartphone exports and domestic manufacturing ecosystem clustering.',
    ],
    mainsApplication: 'Evaluate strengths (scale economies, supply-chain diversification) vs challenges (tariff dependence, R&D/component depth & WTO subsidy norms).',
    officialUrl: 'https://www.investindia.gov.in/',
  },
  {
    id: 'brief-ayushman-bharat-pmjay',
    title: 'Ayushman Bharat — PM-JAY, Arogya Mandirs & ABDM',
    domain: 'Flagship Schemes',
    gsTags: ['GS-II'],
    ministryOrBody: 'Ministry of Health & Family Welfare / National Health Authority (NHA)',
    constitutionalOrStatutoryLinkage: 'Article 47 (Duty of State to raise nutrition & public health); National Health Policy 2017',
    keyProvisions: [
      'Two-pronged continuum of care: 1.7+ lakh Ayushman Arogya Mandirs (primary preventive care) + PM-JAY insurance cover of ₹5 lakh/family/year.',
      'Portability across public and empanelled private hospitals nationwide covering bottom ~40% vulnerable families (extended in 2024 to all senior citizens aged 70+ regardless of income).',
      'Ayushman Bharat Digital Mission (ABDM) deploys ABHA health IDs and Unified Health Interface (UHI) digital interoperability.',
    ],
    mainsApplication: 'Analyze reduction in catastrophic Out-of-Pocket Expenditure (OOPE) vs regulatory needs (package rate realism, private hospital fraud prevention, primary staffing).',
    officialUrl: 'https://nha.gov.in/',
  },
  {
    id: 'brief-jal-jeevan-mission',
    title: 'Jal Jeevan Mission (Har Ghar Jal)',
    domain: 'Flagship Schemes',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'Department of Drinking Water & Sanitation, Ministry of Jal Shakti',
    constitutionalOrStatutoryLinkage: 'Right to Safe Drinking Water under Article 21; 73rd Amendment 11th Schedule Drinking Water',
    keyProvisions: [
      'Aims to provide Functional Household Tap Connection (FHTC) supplying minimum 55 litres per capita per day (lpcd) of BIS-quality water to every rural household.',
      'Decentralized community ownership via Village Water & Sanitation Committees (VWSC / Paani Samitis) with 50% women members and field water-testing kits.',
      'Integrates greywater treatment, rainwater harvesting & MGNREGA convergence for long-term source sustainability.',
    ],
    mainsApplication: 'Showcase women’s time-poverty reduction, waterborne disease decline, and "Source Sustainability + Panchayat O&M" after asset creation.',
    officialUrl: 'https://jaljeevanmission.gov.in/',
  },
  {
    id: 'brief-pm-kisan-msp',
    title: 'PM-KISAN & MSP Agricultural Support Framework',
    domain: 'Economic & Fiscal',
    gsTags: ['GS-III'],
    ministryOrBody: 'Ministry of Agriculture & Farmers’ Welfare / CACP',
    constitutionalOrStatutoryLinkage: 'Central Sector DBT Scheme (100% Union Funded); Commission for Agricultural Costs and Prices (CACP)',
    keyProvisions: [
      'PM-KISAN transfers ₹6,000/year in three equal ₹2,000 Direct Benefit Transfer instalments directly into Aadhaar-seeded farmer bank accounts.',
      'MSP is announced for 22 mandated Kharif/Rabi crops + Fair & Remunerative Price (FRP) for sugarcane based on CACP recommendations (~1.5x A2+FL benchmark).',
      'Rebalancing input subsidies vs non-distortive income support, e-NAM electronic mandis, FPOs, and crop diversification away from water-guzzling paddy.',
    ],
    mainsApplication: 'Contrast price-distorting open-ended procurement (WTO Amber Box caps, groundwater depletion) with non-distorting DBT (PM-KISAN) & C2+50% debates.',
    officialUrl: 'https://agricoop.gov.in/',
  },
  {
    id: 'brief-16th-finance-commission',
    title: '16th Finance Commission — Constitutional Mandate & ToR',
    domain: 'Economic & Fiscal',
    gsTags: ['GS-II', 'GS-III'],
    ministryOrBody: 'Constitutional Body under Article 280 (Chaired by Dr. Arvind Panagariya)',
    constitutionalOrStatutoryLinkage: 'Articles 280 & 281; Award Period: April 1, 2026 – March 31, 2031',
    keyProvisions: [
      'Determines Vertical Devolution (share of Union net divisible tax pool to States—41% under 15th FC) and Horizontal Distribution formula across States.',
      'Reviews equity–efficiency weights: population (2011 Census), demographic performance, forest/ecology, income distance & tax effort.',
      'Terms of Reference specifically include reviewing financing arrangements for Disaster Management initiatives (NDRF/SDRF under Disaster Management Act 2005) and grants to local bodies.',
    ],
    mainsApplication: 'Address South–North horizontal equity debates, cess/surcharge proliferation shrinking the divisible pool, and urban/panchayat fiscal devolution.',
    officialUrl: 'https://fincomindia.nic.in/',
  },
  {
    id: 'brief-panchamrit-targets',
    title: 'India’s Panchamrit Climate Pledges & Updated Paris NDCs',
    domain: 'International & Strategic',
    gsTags: ['GS-III', 'GS-II'],
    ministryOrBody: 'MoEFCC / Ministry of External Affairs',
    constitutionalOrStatutoryLinkage: 'UNFCCC Paris Agreement (Art. 4 NDCs) & Energy Conservation (Amendment) Act 2022',
    keyProvisions: [
      'Two formal Updated NDCs (2022): Reduce GDP emissions intensity by 45% below 2005 levels by 2030; achieve ~50% cumulative electric power installed capacity from non-fossil sources by 2030.',
      'Broader COP26 Panchamrit vision: 500 GW non-fossil capacity by 2030, cut 1 billion tonnes projected CO2 by 2030, and Net-Zero by 2070.',
      'Global institutional diplomacy: International Solar Alliance (ISA), Coalition for Disaster Resilient Infrastructure (CDRI), Global Biofuels Alliance & Mission LiFE.',
    ],
    mainsApplication: 'Distinguish legally submitted Paris NDCs vs overarching Panchamrit pledges, and ground answers in CBDR-RC climate justice.',
    officialUrl: 'https://moef.gov.in/',
  },
];

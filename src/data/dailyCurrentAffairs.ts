import type {
  CurrentAffairsCategory,
  TargetExamName,
  UpscPaperTag,
} from '../utils/currentAffairsEngine';

export type CurrentAffairsTag =
  | 'GS I'
  | 'GS II'
  | 'GS III'
  | 'GS IV'
  | 'Police / SI / State PSC';

export type EditorialQuestionType =
  | 'Factual Understanding'
  | 'Conceptual Understanding'
  | 'Analytical / Application';

export interface CurrentAffairsBrief {
  id: string;
  tag: CurrentAffairsTag;
  category: CurrentAffairsCategory;
  targetExams: TargetExamName[];
  upscPapers: UpscPaperTag[];
  headline: string;
  sourcePortal: string;
  sourceUrl: string;
  /** Curated institutional briefs explicitly declare they are foundational briefs, not today's breaking wire */
  publishedAt: string | null;
  editorialReviewedIst: string;
  summary: string;
  backgroundContext: string;
  keyFacts: string[];
  importantTerminology: Array<{ term: string; meaning: string }>;
  constitutionalOrLegalProvisions: string[];
  examRelevance: string;
  prelimsFact: string;
  mainsInterviewAngle: string;
}

export interface CurrentAffairsMcq {
  id: string;
  tag: CurrentAffairsTag;
  questionType: EditorialQuestionType;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  incorrectOptionReasons: [string, string, string, string];
  sourceReference: string;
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
    category: 'Indian Polity and Constitution',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II'],
    upscPapers: ['Prelims', 'GS II', 'Essay'],
    headline: 'Delimitation, Census Readiness & Nari Shakti Vandan Adhiniyam Implementation',
    sourcePortal: 'PRS Legislative Research / Ministry of Law & Justice',
    sourceUrl: 'https://prsindia.org/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified Constitutional Text)',
    summary:
      'Parliamentary and state-level reviews evaluate constitutional sequencing linking decennial Census publication, delimitation under Articles 82 and 170, and operationalisation of one-third women’s reservation under the 106th Constitutional Amendment Act, 2023.',
    backgroundContext:
      'The 84th Constitutional Amendment froze Lok Sabha and State Assembly constituency boundaries on the basis of the 1971 Census until the first Census taken after 2026. The 106th Amendment ties commencement of women’s reservation to a post-enactment Census and subsequent delimitation exercise.',
    keyFacts: [
      'Reserves one-third of seats for women in Lok Sabha, State Legislative Assemblies, and the Legislative Assembly of NCT Delhi.',
      'Does NOT extend reservation to Rajya Sabha or State Legislative Councils (Vidhan Parishads).',
      'Contains a 15-year initial sunset period unless extended by Parliament; one-third sub-quota applies within SC/ST reserved seats.',
    ],
    importantTerminology: [
      {
        term: 'Delimitation',
        meaning: 'Redrawing territorial boundaries of Assembly and Lok Sabha constituencies based on latest Census population data.',
      },
      {
        term: 'Sunset Clause',
        meaning: 'Statutory provision fixing a finite validity period (15 years under the 106th Amendment) requiring Parliamentary renewal.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Articles 330A & 332A (Inserted by Constitution 106th Amendment Act, 2023)',
      'Article 239AA (Special provisions for Delhi Legislative Assembly)',
      'Articles 82 & 170 (Readjustment after each Census & freeze until post-2026 Census)',
    ],
    examRelevance: 'Polity & Constitutional Federalism (Art. 82, 239AA, 330A, 332A, 368).',
    prelimsFact:
      'The 106th Amendment reserves 1/3rd seats in Lok Sabha, State Assemblies, and Delhi Assembly (Art. 239AA) — NOT Rajya Sabha or State Legislative Councils.',
    mainsInterviewAngle:
      'Frame gender parity as democratic deepening while pairing delimitation with inter-state demographic-performance fiscal safeguards.',
  },
  {
    id: 'ca-sec-icjs',
    tag: 'Police / SI / State PSC',
    category: 'Judiciary and Legal Affairs',
    targetExams: ['UPSC CSE', 'IAS', 'IPS', 'DSP', 'SI', 'Police Constable', 'State PSC', 'Group I'],
    upscPapers: ['Prelims', 'GS II', 'GS III'],
    headline: 'Zero FIR, Mandatory Scene Forensics & ICJS Phase-II Rollout Under BNSS',
    sourcePortal: 'Ministry of Home Affairs / NCRB / India Code',
    sourceUrl: 'https://www.mha.gov.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified BNSS 2023 Statutory Text)',
    summary:
      'State police forces are operationalising mobile forensic vans for offences carrying seven years or more imprisonment alongside Inter-operable Criminal Justice System (ICJS) digital integration across CCTNS, e-Forensics, e-Prisons, and e-Courts.',
    backgroundContext:
      'The Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023 replaced the Code of Criminal Procedure (CrPC), 1973 effective July 1, 2024 to embed electronic evidence trails, citizen-centric FIR access, and scientific crime-scene investigation.',
    keyFacts: [
      'Zero FIR is codified statutorily: police must register cognizable information regardless of territorial police station limits.',
      'Electronic communication (e-FIR) requires complainant signature within 3 days to complete formal recording.',
      'Forensic expert crime-scene visit is mandatory for all offences punishable with 7 years or more imprisonment.',
    ],
    importantTerminology: [
      {
        term: 'Zero FIR',
        meaning: 'FIR registered at any police station irrespective of jurisdiction (numbered 0) before transfer to the competent station.',
      },
      {
        term: 'ICJS',
        meaning: 'Inter-operable Criminal Justice System platform linking Police (CCTNS), Courts, Prisons, Prosecution, and Forensics.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Section 173, Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023 — Information in cognizable cases & Zero FIR / e-FIR',
      'Section 176(3), BNSS, 2023 — Mandatory forensic team inspection for offences ≥ 7 years imprisonment',
      'Bharatiya Sakshya Adhiniyam (BSA), 2023 — Admissibility and hash certification of electronic records',
    ],
    examRelevance: 'Criminal Justice Modernization & Field Policing Standards (BNS / BNSS / BSA 2023).',
    prelimsFact:
      'Under BNSS Sec. 173, an e-FIR becomes formally recorded once signed/verified by the complainant within 3 days, and Zero FIR cannot be refused on boundary grounds.',
    mainsInterviewAngle:
      'Highlight why forensic manpower training and digital chain-of-custody verification matter more than hardware alone for higher conviction rates.',
  },
  {
    id: 'ca-eco-capex',
    tag: 'GS III',
    category: 'Economy and Banking',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II', 'Banking & SSC'],
    upscPapers: ['Prelims', 'GS III', 'Essay'],
    headline: 'RBI Liquidity Calibration, CPI Food Volatility & Public Capex Multiplier',
    sourcePortal: 'Reserve Bank of India / Ministry of Finance',
    sourceUrl: 'https://www.rbi.org.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified RBI Act Framework)',
    summary:
      'Macroeconomic policy balances multi-year rail, highway, and PM Gati Shakti capital expenditure with keeping Headline CPI-Combined anchored inside the statutory 4% ± 2% corridor amid perishable food supply shocks.',
    backgroundContext:
      'India adopted Flexible Inflation Targeting (FIT) via the 2016 amendment to the RBI Act, 1934, shifting policy decisions from the Governor alone to the 6-member Monetary Policy Committee (MPC).',
    keyFacts: [
      'MPC has 6 members: 3 from RBI (Governor as ex-officio Chairperson with casting vote) and 3 Central Government nominees.',
      'Statutory inflation target is 4% CPI-Combined with a ±2% tolerance band (2% to 6%).',
      'Three consecutive quarters outside 2%–6% constitutes statutory failure requiring a written report to the Union Government.',
    ],
    importantTerminology: [
      {
        term: 'CPI-Combined',
        meaning: 'Retail inflation index compiled by NSO (MoSPI) covering both rural and urban consumer baskets.',
      },
      {
        term: 'Capex Multiplier',
        meaning: 'Ratio measuring total GDP expansion generated per rupee of durable capital infrastructure spending.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Section 45ZA to 45ZO, Reserve Bank of India Act, 1934 (Flexible Inflation Targeting & MPC)',
      'FRBM Act, 2003 (Medium-term fiscal deficit glide path)',
    ],
    examRelevance: 'Monetary Transmission, Fiscal Consolidation (FRBM) & Supply-Side Inflation.',
    prelimsFact:
      'If CPI-Combined stays above 6% or below 2% for three consecutive quarters, the Monetary Policy Committee must submit a statutory explanation report to the Union Government.',
    mainsInterviewAngle:
      'Distinguish demand-pull credit pressures (where Repo hikes act effectively) from perishable supply shocks (needing cold chains, e-NAM, and FCI OMSS releases).',
  },
  {
    id: 'ca-env-wetlands',
    tag: 'GS III',
    category: 'Environment and Ecology',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II'],
    upscPapers: ['Prelims', 'GS III'],
    headline: 'Urban Flood Resilience, Amrit Dharohar & Coastal MISHTI Mangrove Shield',
    sourcePortal: 'MoEFCC / Indian Wetlands Portal',
    sourceUrl: 'https://moef.gov.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified Ramsar & MoEFCC Mandate)',
    summary:
      'Urban local bodies and coastal states pair GIS wetland demarcation with community-led Amrit Dharohar conservation and shoreline mangrove belts under MISHTI to buffer storm surges and raise Blue Carbon sequestration.',
    backgroundContext:
      'Unregulated urban concretisation shrinks natural flood sponges, while Ramsar Convention obligations require "wise use" of wetlands combining ecological health with local livelihoods.',
    keyFacts: [
      'MISHTI (Mangrove Initiative for Shoreline Habitats & Tangible Incomes) restores mangroves across coastal states and UTs via CAMPA/MGNREGA convergence.',
      'Amrit Dharohar focuses on optimal wetland utilisation, biodiversity conservation, eco-tourism, and green livelihood generation around Ramsar sites.',
      'Chilika Lake (Odisha) was removed from the Montreux Record in 2002 after hydrological restoration; Keoladeo & Loktak remain listed.',
    ],
    importantTerminology: [
      {
        term: 'Montreux Record',
        meaning: 'Register of Ramsar wetland sites facing ecological changes due to technological developments, pollution, or human interference.',
      },
      {
        term: 'Blue Carbon',
        meaning: 'Organic carbon captured and stored by coastal ecosystems such as mangroves, tidal marshes, and seagrasses.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Wetlands (Conservation and Management) Rules, 2017 under Environment (Protection) Act, 1986',
      'Coastal Regulation Zone (CRZ) Notification under EP Act, 1986',
      'Article 48A & Article 51A(g) of the Constitution of India',
    ],
    examRelevance: 'Environment, Disaster Mitigation & Ramsar Conservation.',
    prelimsFact:
      'Under Ramsar India’s Montreux Record status, Chilika Lake was removed in 2002 after hydrological revival—leaving Keoladeo (Rajasthan) and Loktak (Manipur) listed.',
    mainsInterviewAngle:
      'Connect Amrit Dharohar community stewardship directly to stopping urban flood-sponge encroachment in Bengaluru, Chennai, and Mumbai.',
  },
  {
    id: 'ca-hist-heritage',
    tag: 'GS I',
    category: 'National Affairs',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II'],
    upscPapers: ['Prelims', 'GS I'],
    headline: 'Maritime Heritage Conservation at Lothal & Hydraulic Circuits at Dholavira',
    sourcePortal: 'Ministry of Culture / Archaeological Survey of India',
    sourceUrl: 'https://asi.nic.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified ASI / UNESCO Heritage Record)',
    summary:
      'Cultural conservation programmes highlight Harappan hydraulic engineering at UNESCO-listed Dholavira alongside maritime dockyard heritage development at Lothal in Gujarat.',
    backgroundContext:
      'Indus Valley urban centres demonstrate calibrated water-management adaptation to arid Kachchh ecology and extensive maritime trade linking western India with Mesopotamia/Oman.',
    keyFacts: [
      'Dholavira lies on Khadir Bet island in Kachchh (Gujarat) and received UNESCO World Heritage inscription in 2021.',
      'Unlike standard two-sector Harappan towns, Dholavira uses a three-tier plan (Citadel, Middle Town, Lower Town) built predominantly with dressed stone.',
      'Lothal on the Bhogavo/Sabarmati basin preserves an engineered brick tidal dockyard and bead-making workshops.',
    ],
    importantTerminology: [
      {
        term: 'Three-Tier Town Plan',
        meaning: 'Unique Dholavira spatial layout separating Citadel, fortified Middle Town, and Lower Town.',
      },
      {
        term: 'Tidal Dockyard',
        meaning: 'Burnt-brick basin at Lothal connected to sea channels using sluice gates and spillways.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Ancient Monuments and Archaeological Sites and Remains (AMASR) Act, 1958',
      'Article 49 (Directive Principle for protection of monuments and objects of national importance)',
    ],
    examRelevance: 'Ancient Indian Urbanism, Art & UNESCO Heritage Geography.',
    prelimsFact:
      'Dholavira in Kutch is unique among major Harappan cities for its 3-tier dressed-stone town plan (Citadel, Middle Town, Lower Town) and 16+ water reservoirs.',
    mainsInterviewAngle:
      'Link ancient rainwater harvesting wisdom cleanly to modern arid resilience and cultural heritage tourism.',
  },
  {
    id: 'ca-eth-karmayogi',
    tag: 'GS IV',
    category: 'Governance and Public Administration',
    targetExams: ['UPSC CSE', 'IAS', 'IPS', 'State PSC', 'Group I'],
    upscPapers: ['GS II', 'GS IV', 'Essay'],
    headline: 'Mission Karmayogi Competency Benchmarks & Proactive Social Audits',
    sourcePortal: 'DARPG / Capacity Building Commission',
    sourceUrl: 'https://darpg.gov.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified DARPG Framework)',
    summary:
      'Civil service capacity reforms combine competency-based digital training on iGOT Karmayogi with statutory social audits and time-bound Citizen’s Charter grievance tracking through CPGRAMS.',
    backgroundContext:
      'Administrative ethics moves civil servants from rule-bound procedural compliance toward role-bound citizen outcomes, institutional transparency, and verifiable accountability.',
    keyFacts: [
      'Mission Karmayogi (NPCSCB) anchors civil service training on the iGOT-Karmayogi platform guided by the Capacity Building Commission.',
      'DARPG’s Sevottam framework rests on 3 modules: Citizen’s Charter, Public Grievance Redressal, and Service Delivery Capability.',
      'T.S.R. Subramanian (2013) judgment mandated recording written instructions in administrative decision-making.',
    ],
    importantTerminology: [
      {
        term: 'Sevottam',
        meaning: 'Administrative excellence model combining Citizen’s Charter standards, grievance SLA redressal, and institutional capability.',
      },
      {
        term: 'Social Audit',
        meaning: 'Citizen-led verification of official welfare/public works records against physical execution on the ground.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Article 311 (Constitutional safeguards and disciplinary accountability for civil servants)',
      'Right to Information Act, 2005 (Section 4 proactive disclosures)',
    ],
    examRelevance: 'Ethics in Governance, Sevottam Framework & Foundational Civil Service Values.',
    prelimsFact:
      'DARPG’s Sevottam framework rests on three pillars: Citizen’s Charter implementation, Public Grievance Redressal, and Service Delivery Capability.',
    mainsInterviewAngle:
      'Quote Meghalaya’s statutory Social Audit model and T.S.R. Subramanian (2013) written-record rules as institutional pillars of ethical governance.',
  },
  {
    id: 'ca-sci-space-dpi',
    tag: 'GS III',
    category: 'Science and Technology',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II'],
    upscPapers: ['Prelims', 'GS III'],
    headline: 'Deep-Space Solar Monitoring (Aditya-L1), NavIC Expansion & DPDP Guardrails',
    sourcePortal: 'ISRO / MeitY Official Portals',
    sourceUrl: 'https://www.isro.gov.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified ISRO & DPDP Act Text)',
    summary:
      'India’s strategic technology ecosystem combines continuous halo-orbit solar space-weather telemetry at Lagrange Point L1 with NavIC regional positioning and statutory personal-data governance under the DPDP Act, 2023.',
    backgroundContext:
      'Continuous solar coronal observation shields critical power grids, aviation communications, and satellites from geomagnetic storms, while statutory privacy rules anchor Digital Public Infrastructure.',
    keyFacts: [
      'Lagrange Point L1 sits roughly 1.5 million km from Earth along the Earth–Sun line (~1% of Earth–Sun distance).',
      'Halo orbit at L1 enables uninterrupted solar observation without occultation or eclipses.',
      'The DPDP Act, 2023 establishes the Data Protection Board of India and defines Data Principals and Data Fiduciaries.',
    ],
    importantTerminology: [
      {
        term: 'Halo Orbit (L1)',
        meaning: 'Three-dimensional periodic orbit near a gravitational equilibrium point allowing continuous line-of-sight to the Sun.',
      },
      {
        term: 'Data Fiduciary',
        meaning: 'Any person or entity determining the purpose and means of processing personal digital data under DPDP Act, 2023.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Digital Personal Data Protection Act, 2023',
      'Justice K.S. Puttaswamy v. Union of India (2017) — Fundamental Right to Privacy under Article 21',
    ],
    examRelevance: 'Space Economy (IN-SPACe), NavIC & Informational Privacy Law.',
    prelimsFact:
      'Sun–Earth Lagrange Point L1 sits approximately 1.5 million km from Earth toward the Sun (~1% of the Earth–Sun distance), ensuring zero Earth-eclipse blind spots.',
    mainsInterviewAngle:
      'Balance Digital Public Infrastructure (UPI/ABDM) innovation speed with data minimization and independent regulatory oversight.',
  },
  {
    id: 'ca-psc-federal-grants',
    tag: 'Police / SI / State PSC',
    category: 'Economy and Banking',
    targetExams: ['UPSC CSE', 'IAS', 'State PSC', 'Group I', 'Group II'],
    upscPapers: ['Prelims', 'GS II', 'GS III'],
    headline: 'State Finance Commissions, 16th FC Formula & District Disaster Mitigation Funds',
    sourcePortal: 'Finance Commission of India / FinMin',
    sourceUrl: 'https://fincomindia.nic.in/',
    publishedAt: null,
    editorialReviewedIst: 'Institutional Curriculum Brief (Verified Constitutional Text)',
    summary:
      'Ahead of the 2026–31 fiscal award window, States and urban/rural local bodies engage the 16th Finance Commission regarding vertical tax devolution, disaster mitigation funds (NDMF/SDMF), and strengthening State Finance Commissions.',
    backgroundContext:
      'Effective decentralisation depends on predictable fiscal transfers under Article 280(3)(bb)/(c) alongside functioning five-yearly State Finance Commissions.',
    keyFacts: [
      'Union Finance Commission is constituted every 5 years (or earlier) under Article 280 by the President of India.',
      'State Finance Commissions are mandated every 5 years under Articles 243I (Panchayats) and 243Y (Municipalities).',
      'Disaster mitigation grants follow Disaster Management Act, 2005 architectures (NDRF/NDMF and SDRF/SDMF).',
    ],
    importantTerminology: [
      {
        term: 'Vertical Devolution',
        meaning: 'Share of divisible Union net tax proceeds distributed from the Centre to all States collectively.',
      },
      {
        term: 'Horizontal Devolution',
        meaning: 'Inter-se distribution formula allocating the States’ divisible pool across individual States.',
      },
    ],
    constitutionalOrLegalProvisions: [
      'Article 280 — Union Finance Commission',
      'Articles 243I & 243Y — State Finance Commissions (73rd & 74th Amendments)',
      'Disaster Management Act, 2005 — National/State Disaster Mitigation Funds',
    ],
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
    questionType: 'Factual Understanding',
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
      'The 106th Amendment inserts Articles 330A and 332A and amends Article 239AA so one-third seats are reserved for women in Lok Sabha, State Legislative Assemblies, and NCT Delhi Assembly.',
    incorrectOptionReasons: [
      'Correct: matches Articles 330A, 332A, and 239AA as enacted.',
      'Incorrect: Rajya Sabha is excluded, whereas State Legislative Assemblies are explicitly covered.',
      'Incorrect: upper houses (Rajya Sabha and State Legislative Councils) are excluded from the 106th Amendment.',
      'Incorrect: Panchayats and Municipalities already have 1/3rd reservation under Articles 243D and 243T (73rd/74th Amendments), not the 106th Amendment.',
    ],
    sourceReference: 'Constitution (106th Amendment) Act, 2023 / PRS Legislative Research',
  },
  {
    id: 'ca-mcq-2',
    tag: 'Police / SI / State PSC',
    questionType: 'Conceptual Understanding',
    question:
      'Under the Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023, which principle accurately reflects statutory reforms in Zero FIR and forensic investigation?',
    options: [
      'Police must record a cognizable Zero FIR irrespective of station jurisdiction and mandate forensic visits for offences punishable with 7+ years.',
      'Zero FIR may be declined if the crime occurred in an adjacent police district.',
      'Forensic scene inspection applies exclusively to white-collar tax offences.',
      'An unsigned e-FIR remains legally operative indefinitely without complainant verification.',
    ],
    correctIndex: 0,
    explanation:
      'BNSS Section 173 codifies jurisdiction-free Zero FIR (with 3-day verification signature for e-FIR), and Section 176(3) mandates forensic visits for serious offences carrying ≥7 years punishment.',
    incorrectOptionReasons: [
      'Correct: aligns directly with BNSS Sections 173 and 176(3).',
      'Incorrect: jurisdictional refusal of cognizable FIR violates Section 173 BNSS.',
      'Incorrect: severity threshold is punishment of 7 years or more across cognizable offences, not exclusively tax matters.',
      'Incorrect: electronic information must be signed by the informant within three days to take effect.',
    ],
    sourceReference: 'BNSS 2023 (Secs. 173 & 176) / Ministry of Home Affairs',
  },
  {
    id: 'ca-mcq-3',
    tag: 'GS III',
    questionType: 'Analytical / Application',
    question:
      'Suppose Headline CPI-Combined stays at 6.4%, 6.2%, and 6.1% across three consecutive quarters mainly due to seasonal vegetable spikes. What statutory consequence follows under the RBI Act framework?',
    options: [
      'The Monetary Policy Committee is deemed to have failed its inflation target and must submit a written report to the Union Government explaining reasons and remedial steps.',
      'The Union Finance Commission immediately freezes State tax devolution for one fiscal year.',
      'Inflation target failure triggers only if Wholesale Price Index exceeds 6% in one month.',
      'The Governor alone unilaterally rewrites the inflation band without statutory reporting.',
    ],
    correctIndex: 0,
    explanation:
      'Under Section 45ZN of the RBI Act, 1934 (read with FIT rules), average CPI-Combined staying above 6% or below 2% for three consecutive quarters constitutes failure, requiring a formal explanatory report to the Government.',
    incorrectOptionReasons: [
      'Correct: captures both the 3-quarter >6% rule and the statutory reporting duty under RBI Act Sec. 45ZN.',
      'Incorrect: Union Finance Commission devolution under Art. 280 is unrelated to MPC inflation reporting.',
      'Incorrect: India’s nominal anchor is Headline CPI-Combined averaged over three consecutive quarters, not single-month WPI.',
      'Incorrect: inflation target is notified by the Central Government in consultation with RBI under Sec. 45ZA.',
    ],
    sourceReference: 'RBI Act, 1934 (Sections 45ZA–45ZN) / Reserve Bank of India',
  },
  {
    id: 'ca-mcq-4',
    tag: 'GS I',
    questionType: 'Factual Understanding',
    question:
      'Which Harappan site is uniquely distinguished by a three-tier town division alongside large dressed-stone rainwater reservoirs?',
    options: ['Dholavira (Kutch)', 'Kalibangan (Rajasthan)', 'Chanhudaro (Sindh)', 'Banawali (Haryana)'],
    correctIndex: 0,
    explanation:
      'Unlike standard two-part Harappan towns, UNESCO-listed Dholavira features Citadel, Middle Town, and Lower Town with rock-cut and dressed-stone water reservoirs.',
    incorrectOptionReasons: [
      'Correct: Dholavira on Khadir Bet is famous for its 3-tier urban division and cascading stone reservoirs.',
      'Incorrect: Kalibangan exhibits two major divisions (Citadel and Lower Town) with mud-brick fortification and ploughed fields.',
      'Incorrect: Chanhudaro is a single-mound craft settlement notably lacking a fortified Citadel.',
      'Incorrect: Banawali does not feature Dholavira’s tripartite stone-reservoir layout.',
    ],
    sourceReference: 'Archaeological Survey of India (ASI) / UNESCO World Heritage Dossier',
  },
  {
    id: 'ca-mcq-5',
    tag: 'GS IV',
    questionType: 'Conceptual Understanding',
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
      'Sevottam (Seva + Uttam) integrates verifiable Citizen’s Charters, responsive Public Grievance Redressal, and internal Service Delivery Capability.',
    incorrectOptionReasons: [
      'Correct: exact three foundational modules of DARPG’s Sevottam framework.',
      'Incorrect: relates to coercive/legislative mechanisms rather than citizen service quality.',
      'Incorrect: trade and disinvestment tools, unrelated to public grievance delivery.',
      'Incorrect: parliamentary accountability devices rather than executive service-delivery standards.',
    ],
    sourceReference: 'Department of Administrative Reforms & Public Grievances (DARPG)',
  },
  {
    id: 'ca-mcq-6',
    tag: 'Police / SI / State PSC',
    questionType: 'Analytical / Application',
    question:
      'A District Collector preparing municipal fiscal memoranda finds local body transfers delayed despite Union grants arriving on schedule. Which constitutional mechanism is specifically mandated every 5 years at the State level to review local body resource distribution?',
    options: [
      'State Finance Commission constituted under Articles 243I and 243Y',
      'Union Finance Commission under Article 280 replacing State budgets',
      'Inter-State Council under Article 263 exclusively',
      'Delimitation Commission under Article 82',
    ],
    correctIndex: 0,
    explanation:
      'Articles 243I (Panchayats) and 243Y (Municipalities) mandate the Governor of each State to constitute a State Finance Commission every five years to review local body finances.',
    incorrectOptionReasons: [
      'Correct: applies Articles 243I and 243Y directly to municipal/panchayat fiscal decentralisation.',
      'Incorrect: Union Finance Commission supplements local funds (Art. 280(3)(bb)/(c)) based on SFC recommendations, it does not replace State budgets.',
      'Incorrect: Article 263 promotes Centre-State/inter-state policy coordination, not quinquennial local fiscal awards.',
      'Incorrect: Delimitation Commission redraws electoral constituencies, not fiscal devolution.',
    ],
    sourceReference: 'Constitution of India (Articles 243I, 243Y, 280)',
  },
];

export function getDailyCurrentAffairsDigest(levelNumber = 1): DailyCurrentAffairsDigest {
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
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
  // Always rotate cleanly so all 3 distinct cognitive types (Factual, Conceptual, Analytical) appear
  const factualPool = MCQ_POOL.filter((q) => q.questionType === 'Factual Understanding');
  const conceptualPool = MCQ_POOL.filter((q) => q.questionType === 'Conceptual Understanding');
  const analyticalPool = MCQ_POOL.filter((q) => q.questionType === 'Analytical / Application');

  const quickCheckMcqs: CurrentAffairsMcq[] = [
    factualPool[mcqOffset % factualPool.length] ?? MCQ_POOL[0],
    conceptualPool[mcqOffset % conceptualPool.length] ?? MCQ_POOL[1],
    analyticalPool[mcqOffset % analyticalPool.length] ?? MCQ_POOL[2],
  ];

  return {
    digestIndex: rotationOffset + 1,
    editionLabel: `Daily Current Affairs · Edition #${String(levelNumber).padStart(3, '0')}`,
    dateLabel,
    briefs,
    quickCheckMcqs,
  };
}

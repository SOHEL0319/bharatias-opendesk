import { PolicyDomain } from './policyHubData';

export interface ResearchPaperDigest {
  id: string;
  number: number;
  domain: PolicyDomain;
  examRelevanceTag: string;
  title: string;
  shortTitle: string;
  gsTags: string[];
  issuingBody: string;
  officialPortal: string;
  coreFocus: string;
  keyRecommendations: string[];
  prelimsFacts: string[];
  mainsQuoteOrKeyword: string;
}

export const RESEARCH_DIGEST_PROVENANCE = {
  feedMode: 'STATIC_CURATED' as const,
  lastVerifiedDate: '2026-04-01',
  editionLabel: 'Curated Commission Digest (Verified 2026-04-01)',
  sourceAttribution:
    'Compiled from official DARPG (2nd ARC), Law Commission, Finance Commission, NITI Aayog, Sarkaria/Punchhi Commissions, MoEFCC & IPCC reports.',
};

export const RESEARCH_PAPERS: ResearchPaperDigest[] = [
  {
    id: 'arc-4',
    number: 1,
    domain: 'Governance',
    examRelevanceTag: 'Ethics & Governance',
    title: '2nd Administrative Reforms Commission (ARC) — 4th Report: Ethics in Governance',
    shortTitle: '2nd ARC 4th Report: Ethics in Governance',
    gsTags: ['GS-IV', 'GS-II'],
    issuingBody: 'Department of Administrative Reforms & Public Grievances (DARPG)',
    officialPortal: 'https://darpg.gov.in',
    coreFocus: 'Institutionalizing ethical conduct, combating political and administrative corruption, and shifting from coercive control to value-based governance.',
    keyRecommendations: [
      'Adopt a concise Code of Ethics for Ministers, Civil Servants, and Legislators alongside enforceable Code of Conduct rules.',
      'Enact Whistleblower Protection mechanisms and establish a constitutional/statutory Lokpal (Rashtriya Lokayukta) free from executive interference.',
      'Reform Prevention of Corruption Act: distinguish bona fide errors of judgment from mala fide corrupt intent; criminalize collusive bribery.',
      'Revisit Article 311 safeguards to streamline disciplinary action against corrupt officials while protecting honest officers.',
    ],
    prelimsFacts: [
      '2nd ARC was chaired by Veerappa Moily (constituted in 2005).',
      'Nolan Committee (UK) 7 Principles of Public Life: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.',
    ],
    mainsQuoteOrKeyword: '"Ethics is grounded in the twin pillars of personal integrity and institutional accountability." — Use terms: Collusive Bribery, Code of Ethics vs Conduct, Social Capital.',
  },
  {
    id: 'arc-6',
    number: 2,
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    title: '2nd ARC — 6th Report: Local Governance — An Inspiring Journey into the Future',
    shortTitle: '2nd ARC 6th Report: Local Governance',
    gsTags: ['GS-II'],
    issuingBody: 'DARPG',
    officialPortal: 'https://darpg.gov.in',
    coreFocus: 'Deepening the 73rd and 74th Constitutional Amendments through real devolution of the 3Fs (Funds, Functions, Functionaries) and tribal empowerment under PESA.',
    keyRecommendations: [
      'Enforce Activity Mapping so States clearly demarcate what Panchayats/ULBs do across the 29 subjects (11th Schedule) and 18 subjects (12th Schedule).',
      'Mandate timely constitution and Action Taken Reports (ATRs) for State Finance Commissions (Art. 243I).',
      'Empower Mayor/Municipal Chairperson with direct executive authority and strengthen District Planning Committees (Art. 243ZD).',
      'Operationalize PESA Act 1996 Gram Sabha consent for minor forest produce, minor minerals, and land acquisition in Fifth Schedule areas.',
    ],
    prelimsFacts: [
      '73rd Amendment (Part IX, Art. 243–243O); 74th Amendment (Part IXA, Art. 243P–243ZG).',
      'PESA Act (1996) applies to Fifth Schedule areas across 10 States.',
    ],
    mainsQuoteOrKeyword: '"Subsidiarity Principle: What can be done best at a lower tier of government should not be centralized at a higher tier." — 3Fs Devolution.',
  },
  {
    id: 'arc-12',
    number: 3,
    domain: 'Governance',
    examRelevanceTag: 'Ethics & Governance',
    title: '2nd ARC — 12th Report: Citizen-Centric Administration — The Heart of Governance',
    shortTitle: '2nd ARC 12th Report: Citizen-Centric Admin',
    gsTags: ['GS-II', 'GS-IV'],
    issuingBody: 'DARPG',
    officialPortal: 'https://darpg.gov.in',
    coreFocus: 'Transforming government from rule-bound bureaucratic aloofness to responsive, accountable public service delivery via the Sevottam framework.',
    keyRecommendations: [
      'Implement the Sevottam Model nationwide: (1) Citizen\'s Charter, (2) Public Grievance Redressal, (3) Service Delivery Capability.',
      'Make Citizen\'s Charters legally backed (Right to Public Services Acts) with measurable timelines and compensatory accountability.',
      'Institutionalize mandatory Social Audits (modeled on MGNREGA Section 17 & Meghalaya Social Audit Act) across all welfare schemes.',
      'Simplify processes via single-window e-Governance and empathetic frontline training.',
    ],
    prelimsFacts: [
      'Sevottam = Seva (Service) + Uttam (Excellence), developed by DARPG in 2006.',
      'CPGRAMS is the centralized online public grievance redressal portal.',
    ],
    mainsQuoteOrKeyword: '"Good governance must be citizen-centric, transparent, and empathetic—moving from passive beneficiaries to empowered rights-holders."',
  },
  {
    id: 'arc-13',
    number: 4,
    domain: 'Governance',
    examRelevanceTag: 'Ethics & Governance',
    title: '2nd ARC — 13th Report: Organisational Structure of Government of India',
    shortTitle: '2nd ARC 13th Report: Govt Structure & e-Gov',
    gsTags: ['GS-II'],
    issuingBody: 'DARPG',
    officialPortal: 'https://darpg.gov.in',
    coreFocus: 'Right-sizing Union Ministries, separating policy formulation from operational implementation, and modernizing Secretariat workflows.',
    keyRecommendations: [
      'Group related departments under coherent Ministries to eliminate siloed policy overlap and "turf wars".',
      'Distinguish policy-making Secretariats from autonomous Executive Agencies (e.g., UIDAI, NHAI) measured via outcome MoUs.',
      'Introduce lateral entry of domain specialists at senior levels alongside continuous mid-career specialization (Mission Karmayogi).',
      'Scale e-Governance standards via DARPG\'s National e-Governance Service Delivery Assessment (NeSDA).',
    ],
    prelimsFacts: [
      'Mission Karmayogi (NPCSCB) shifts civil service capacity building from rule-based to role-based competency.',
      'NeSDA benchmarks States/UTs and Central Ministries on e-service delivery maturity.',
    ],
    mainsQuoteOrKeyword: 'Use keywords: "Minimum Government, Maximum Governance", "Role-based Competency (Mission Karmayogi)", "NeSDA e-Governance Maturity".',
  },
  {
    id: 'economic-survey',
    number: 5,
    domain: 'Economy',
    examRelevanceTag: 'Economy',
    title: 'Economic Survey (Latest Edition — Key Analytical Chapters)',
    shortTitle: 'Economic Survey Key Chapters',
    gsTags: ['GS-III'],
    issuingBody: 'Department of Economic Affairs, Ministry of Finance',
    officialPortal: 'https://www.indiabudget.gov.in/economicsurvey/',
    coreFocus: 'Macroeconomic stability, public capex-led private crowding-in, Digital Public Infrastructure (DPI), agricultural diversification, and green transition finance.',
    keyRecommendations: [
      'Sustain Capital Expenditure (Capex) multiplier via PM Gati Shakti multimodal logistics while adhering to medium-term fiscal consolidation glidepath.',
      'Leverage Digital Public Infrastructure (JAM Trinity, UPI, Account Aggregator, ONDC) to formalize MSMEs and reduce credit friction.',
      'Shift agriculture from water-intensive rice/wheat monoculture toward pulses, oilseeds, millets (Shree Anna), and climate-resilient crops.',
      'Mobilize domestic and blended climate finance rather than relying solely on unfulfilled developed-country pledges.',
    ],
    prelimsFacts: [
      'Economic Survey is prepared by the Chief Economic Adviser (CEA) and tabled a day before the Union Budget.',
      'JAM = Jan Dhan + Aadhaar + Mobile; ONDC = Open Network for Digital Commerce.',
    ],
    mainsQuoteOrKeyword: 'Cite "Capex Multiplier", "Private Investment Crowding-in", "Digital Public Infrastructure (DPI)", and "Climate-Resilient Crop Diversification".',
  },
  {
    id: 'niti-aayog',
    number: 6,
    domain: 'Social Sector',
    examRelevanceTag: 'Ethics & Governance',
    title: 'NITI Aayog: Strategy for New India @75 & National Multidimensional Poverty Index (MPI)',
    shortTitle: 'NITI Aayog @75 & National MPI',
    gsTags: ['GS-II', 'GS-III'],
    issuingBody: 'NITI Aayog (National Institution for Transforming India)',
    officialPortal: 'https://www.niti.gov.in',
    coreFocus: 'Cooperative & competitive federalism across 41 sectors—anchored in Aspirational Districts, Health (Ayushman Bharat), Education (NEP 2020), and Water (CWMI).',
    keyRecommendations: [
      'Scale Aspirational Districts & Aspirational Blocks Programme using real-time delta ranking across Health, Nutrition, Education & Financial Inclusion.',
      'Strengthen Preventive & Primary Healthcare via Ayushman Arogya Mandirs alongside PM-JAY secondary/tertiary insurance.',
      'Use Composite Water Management Index (CWMI) to incentivize micro-irrigation, watershed restoration, and groundwater recharge.',
      'Track multidimensional deprivation via 3 dimensions & 12 indicators in the National MPI (Alkire-Foster method).',
    ],
    prelimsFacts: [
      'NITI Aayog replaced Planning Commission on Jan 1, 2015 as an executive think-tank chaired by the PM.',
      'National MPI adds 2 India-specific indicators (Maternal Health & Bank Accounts) to the 10 global MPI indicators.',
    ],
    mainsQuoteOrKeyword: 'Cite "Competitive & Cooperative Federalism", "Delta Ranking in Aspirational Districts", and "Alkire-Foster Multidimensional Poverty".',
  },
  {
    id: 'sarkaria-punchhi',
    number: 7,
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    title: 'Sarkaria Commission (1988) & Punchhi Commission (2010) on Centre-State Relations',
    shortTitle: 'Sarkaria & Punchhi Commissions',
    gsTags: ['GS-II'],
    issuingBody: 'Commission on Centre-State Relations, MHA',
    officialPortal: 'https://interstatecouncil.gov.in',
    coreFocus: 'Preserving India\'s cooperative federal balance by curbing arbitrary use of Article 356, insulating Governors, and activating the Inter-State Council.',
    keyRecommendations: [
      'Governor Selection (Sarkaria): Must be an eminent person outside the state, detached from active politics, appointed after consulting the Chief Minister.',
      'Governor Tenure & Removal (Punchhi): Provide a fixed 5-year tenure and remove via state legislature resolution/impeachment rather than arbitrary "pleasure" doctrine.',
      'Article 356 Safeguards: Use strictly as last resort after warning; test majority on the floor of the House; never dissolve Assembly before Parliamentary approval (S.R. Bommai 1994).',
      'Revitalize Inter-State Council (Art. 263) with a permanent secretariat for dispute resolution before litigation.',
    ],
    prelimsFacts: [
      'Inter-State Council was created in 1990 on Sarkaria Commission\'s recommendation under Article 263 (chaired by PM).',
      'GST Council (Art. 279A) is the modern constitutional exemplar of pooled-sovereignty cooperative federalism.',
    ],
    mainsQuoteOrKeyword: 'Quote Sarkaria: "Centre-State relations must rest on cooperative federalism, not subordinate compliance." Cite S.R. Bommai + Art. 263.',
  },
  {
    id: 'law-commission',
    number: 8,
    domain: 'Polity & Law',
    examRelevanceTag: 'Polity & Law',
    title: 'Law Commission of India Key Reports (255, 262, 279 & Simultaneous Elections)',
    shortTitle: 'Law Commission Reports (255, 262, 279)',
    gsTags: ['GS-II'],
    issuingBody: 'Law Commission of India',
    officialPortal: 'https://lawcommissionofindia.nic.in',
    coreFocus: 'Electoral transparency (Report 255), Death Penalty abolition debate (Report 262), Sedition/BNS Sec 152 safeguards (Report 279), and One Nation One Election.',
    keyRecommendations: [
      'Report 255 (Electoral Reforms): Cap corporate/anonymous donations, empower ECI with independent permanent secretariat, regulate opinion polls & curb paid news.',
      'Report 262 (Death Penalty): Recommended swift abolition of capital punishment for all crimes EXCEPT terrorism-related offences.',
      'Report 279 (Sedition / Sec 124A): Retaining state-security offence with strict procedural safeguards (incorporating Kedar Nath Singh 1962 incitement-to-violence test); reflected in BNS Section 152.',
      'Simultaneous Elections (2018 Draft & Kovind Panel): Constitutional amendments needed for synchronized 5-year Lok Sabha & State Assembly cycles.',
    ],
    prelimsFacts: [
      'Law Commission of India is a non-statutory, executive advisory body reconstituted periodically (first in 1955 under M.C. Setalvad).',
      'BNS Section 152 replaces colonial IPC Section 124A without using the word "sedition".',
    ],
    mainsQuoteOrKeyword: 'Balance national security with free speech (Shreya Singhal & Kedar Nath Singh cases) and electoral integrity (Report 255).',
  },
  {
    id: 'malimath-srikrishna',
    number: 9,
    domain: 'Security & Policing',
    examRelevanceTag: 'Police / SI / IPS',
    title: 'Malimath Committee (Criminal Justice) & Justice B.N. Srikrishna Committee (Data Protection)',
    shortTitle: 'Malimath & Srikrishna Reports (BNS & DPDP)',
    gsTags: ['GS-II', 'GS-III'],
    issuingBody: 'MHA Expert Committees (with MeitY DPDP Act Framework)',
    officialPortal: 'https://www.mha.gov.in',
    coreFocus: 'Modernizing criminal justice from colonial retributive policing toward victim-centric, forensic-backed justice (BNS, BNSS, BSA 2023) and building India\'s DPDP Act 2023 privacy architecture.',
    keyRecommendations: [
      'Malimath Reforms & BNS/BNSS/BSA 2023: Victim compensation & participation, mandatory videography/forensics for serious crimes, witness protection, and strict trial timelines.',
      'Separate Law & Order policing from Scientific Investigation wings to boost conviction rates and reduce undertrial congestion.',
      'Srikrishna Data Governance & DPDP Act 2023: Consent-centric processing by Data Fiduciaries, rights of Data Principals, Data Protection Board of India, and state exemptions balanced by necessity/proportionality.',
    ],
    prelimsFacts: [
      'Three new criminal codes effective July 1, 2024: BNS (replaces IPC 1860), BNSS (replaces CrPC 1973), BSA (replaces Indian Evidence Act 1872).',
      'DPDP Act 2023 follows K.S. Puttaswamy (2017) Right to Privacy verdict.',
    ],
    mainsQuoteOrKeyword: 'Highlight shift from "Dand-Vidhan (Punishment)" to "Nyaya-Vidhan (Justice)", forensic mandates in BNSS, and Informational Privacy under DPDP Act.',
  },
  {
    id: 'gadgil-kasturirangan',
    number: 10,
    domain: 'Environment',
    examRelevanceTag: 'Environment',
    title: 'Madhav Gadgil (WGEEP) vs. Kasturirangan (HLWG) Reports on Western Ghats Ecology',
    shortTitle: 'Gadgil vs Kasturirangan (Western Ghats)',
    gsTags: ['GS-III', 'GS-I'],
    issuingBody: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
    officialPortal: 'https://moef.gov.in',
    coreFocus: 'Designing Ecologically Sensitive Area (ESA) zoning across 6 Western Ghats states to halt landslides and biodiversity loss while protecting tribal/farmer livelihoods.',
    keyRecommendations: [
      'Gadgil Committee (2011): Declare entire 1,64,280 sq km Western Ghats as ESA divided into ESZ-1, ESZ-2, ESZ-3; empower Gram Sabhas via bottom-up consent; phase out chemical pesticides & mining.',
      'Kasturirangan Committee (2013): Distinguish "Cultural Landscape" (63% settled/farm areas) from "Natural Landscape" (37% / ~60,000 sq km ESA); ban red-category polluting industries, mining & thermal plants in ESA.',
      'Balance conservation with tribal rights under Forest Rights Act (2006) and sustainable eco-tourism.',
    ],
    prelimsFacts: [
      'Western Ghats span 6 states: Gujarat, Maharashtra, Goa, Karnataka, Kerala, Tamil Nadu (UNESCO World Heritage Site).',
      'Gadgil proposed 100% ESA (tiered); Kasturirangan narrowed ESA to ~37%.',
    ],
    mainsQuoteOrKeyword: 'Frame the classic "Development vs Ecology" Mains answer using Gadgil\'s bottom-up Gram Sabha governance vs Kasturirangan\'s pragmatic 37% Natural Landscape zoning.',
  },
  {
    id: 'swaminathan',
    number: 11,
    domain: 'Economy',
    examRelevanceTag: 'Economy',
    title: 'Swaminathan Commission Report (National Commission on Farmers)',
    shortTitle: 'Swaminathan Report (Farmers & MSP)',
    gsTags: ['GS-III'],
    issuingBody: 'National Commission on Farmers (Ministry of Agriculture)',
    officialPortal: 'https://agriwelfare.gov.in/',
    coreFocus: 'Transforming Indian agriculture from mere food-grain self-sufficiency to farmer income security, ecological sustainability, and evergreen revolution.',
    keyRecommendations: [
      'Fix Minimum Support Price (MSP) at least 50% above comprehensive weighted average cost of production (C2 + 50% formula).',
      'Distribute Soil Health Cards with micro-nutrient remediation, promote "Per Drop More Crop" micro-irrigation & rainwater harvesting.',
      'Expand institutional credit at low interest, universalize crop insurance (PMFBY improvements), and build Farmer Producer Organizations (FPOs) for market bargaining.',
      'Treat farmers\' income growth—not just crop yield—as the primary metric of agricultural policy.',
    ],
    prelimsFacts: [
      'Cost concepts by CACP: A2 (paid-out costs), A2+FL (paid-out + imputed family labour), C2 (A2+FL + imputed rent on owned land & interest on fixed capital).',
      'CACP recommends MSPs for 22 mandated crops + Fair & Remunerative Price (FRP) for sugarcane.',
    ],
    mainsQuoteOrKeyword: 'Quote M.S. Swaminathan: "Evergreen Revolution—productivity in perpetuity without ecological or social harm." Distinguish A2+FL vs C2+50%.',
  },
  {
    id: 'ipcc-panchamrit',
    number: 12,
    domain: 'Environment',
    examRelevanceTag: 'Environment',
    title: 'IPCC AR6 Synthesis Report & India\'s Panchamrit Commitments (UNFCCC)',
    shortTitle: 'IPCC AR6 & India Panchamrit (UNFCCC)',
    gsTags: ['GS-III', 'GS-II'],
    issuingBody: 'IPCC / UNFCCC / MoEFCC',
    officialPortal: 'https://www.ipcc.ch',
    coreFocus: 'Global 1.5°C warming threshold urgency, Common But Differentiated Responsibilities (CBDR-RC), and India\'s 5-fold Panchamrit clean-energy and resilience leadership.',
    keyRecommendations: [
      'India\'s Panchamrit (COP26): (1) 500 GW non-fossil capacity by 2030, (2) 50% energy from renewables by 2030, (3) Cut projected emissions by 1 billion tonnes by 2030, (4) Reduce GDP carbon intensity by 45% by 2030, (5) Net-Zero by 2070.',
      'Champion behavioural climate action via Mission LiFE (Lifestyle for Environment) and Global South coalitions: International Solar Alliance (ISA) & CDRI.',
      'Operationalize Loss & Damage Fund alongside CBDR-RC climate finance ($100B+ & NCQG) for developing nations.',
      'Adapt coastal cities, Himalayan cryosphere, and heat-stressed labour forces per IPCC AR6 vulnerability findings.',
    ],
    prelimsFacts: [
      'India accounts for ~17% of world population yet <4% of cumulative historical global CO2 emissions.',
      'ISA HQ: Gurugram, India; CDRI HQ: New Delhi; Global Biofuels Alliance launched at G20 New Delhi 2023.',
    ],
    mainsQuoteOrKeyword: 'Invoke "Climate Justice & CBDR-RC", "Mission LiFE (Mindful Utilization over Mindless Consumption)", and "Panchamrit 2030/2070 Milestones".',
  },
];

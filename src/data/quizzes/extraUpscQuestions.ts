import { QuizQuestion } from '../../types/curriculum';

export const EXTRA_UPSC_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ext_eco_1',
    subjectCategory: 'Indian Economy',
    question:
      'With reference to the Insolvency and Bankruptcy Code (IBC), 2016, consider the following statements:\n1. It provides a time-bound resolution process overseen by the National Company Law Tribunal (NCLT) for corporate debtors.\n2. The Insolvency and Bankruptcy Board of India (IBBI) regulates Insolvency Professionals and Information Utilities.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. IBC 2016 consolidated fragmented bankruptcy laws into a creditor-in-control resolution mechanism.',
    conceptTag: 'IBC 2016 & Banking Reforms',
  },
  {
    id: 'ext_eco_2',
    subjectCategory: 'Indian Economy',
    question:
      'Which of the following are components of the "Goods and Services Tax (GST) Council" under Article 279A of the Indian Constitution?\n1. Union Finance Minister as Chairperson\n2. Union Minister of State in charge of Revenue/Finance\n3. Minister in charge of Finance/Taxation nominated by each State Government\n4. Weightage of Central Government vote is one-third, and all States combined is two-thirds\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'All four are accurate constitutional provisions under Article 279A inserted by the 101st Constitutional Amendment Act, 2016; decisions require a 3/4th weighted majority.',
    conceptTag: 'GST Council (Art. 279A)',
  },
  {
    id: 'ext_eco_3',
    subjectCategory: 'Indian Economy',
    question:
      'In the context of Indian inflation measurement, how does the Consumer Price Index (CPI-Combined) differ from the Wholesale Price Index (WPI)?\n1. CPI includes services (housing, health, education), whereas WPI covers only goods.\n2. RBI uses CPI-Combined as its nominal anchor for Flexible Inflation Targeting (4% ± 2%).\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. CPI is published by NSO (MoSPI) while WPI is published by the Office of Economic Adviser (DPIIT, Ministry of Commerce & Industry).',
    conceptTag: 'CPI vs WPI & Inflation Targeting',
  },
  {
    id: 'ext_eco_4',
    subjectCategory: 'Indian Economy',
    question:
      'Which of the following correctly defines "Standing Deposit Facility (SDF)" introduced by the RBI in 2022?',
    options: [
      'A collateral-free liquidity absorption tool forming the floor of the LAF corridor',
      'An emergency long-term repo facility for NBFCs requiring government securities',
      'A statutory reserve ratio held in gold by scheduled commercial banks',
      'A sovereign green bond auction window managed by SEBI',
    ],
    correctIndex: 0,
    explanation:
      'SDF allows banks to park excess liquidity with RBI WITHOUT requiring RBI to pledge government securities as collateral, replacing Reverse Repo as the floor of the LAF corridor.',
    conceptTag: 'RBI LAF Corridor & SDF',
  },
  {
    id: 'ext_eco_5',
    subjectCategory: 'Indian Economy',
    question:
      'With reference to the Fiscal Responsibility and Budget Management (FRBM) framework (NK Singh Committee recommendations), which metric was recommended as the primary medium-term fiscal anchor?',
    options: [
      'Debt-to-GDP Ratio alongside Fiscal Deficit glidepath',
      'Complete elimination of Capital Expenditure deficits',
      'Zero Revenue Expenditure by States',
      'Fixed 10% Monetized Deficit by RBI',
    ],
    correctIndex: 0,
    explanation:
      'The NK Singh FRBM Review Committee (2017) recommended Debt-to-GDP ratio (60% combined: 40% Centre + 20% States) as the medium-term anchor alongside an operational Fiscal Deficit target.',
    conceptTag: 'FRBM & Fiscal Policy',
  },
  {
    id: 'ext_env_1',
    subjectCategory: 'Environment & Ecology',
    question:
      'With reference to the Forest Rights Act (Scheduled Tribes and Other Traditional Forest Dwellers Act), 2006, consider the following statements:\n1. Gram Sabha is the initial statutory authority for initiating the process of determining Individual and Community Forest Rights.\n2. It recognizes rights over Minor Forest Produce (MFP) such as bamboo and tendu leaves.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. FRA 2006 empowers Gram Sabhas to verify IFR, CFR, and Community Forest Resource management rights.',
    conceptTag: 'Forest Rights Act 2006',
  },
  {
    id: 'ext_env_2',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which of the following institutions were established directly under the Wildlife (Protection) Act, 1972 (via subsequent amendments)?\n1. National Tiger Conservation Authority (NTCA)\n2. Wildlife Crime Control Bureau (WCCB)\n3. Central Zoo Authority (CZA)\n4. National Biodiversity Authority (NBA)\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'NTCA, WCCB, and CZA are statutory bodies under WPA 1972. National Biodiversity Authority (NBA, Chennai) was established under the Biological Diversity Act, 2002.',
    conceptTag: 'Environmental Statutory Bodies',
  },
  {
    id: 'ext_env_3',
    subjectCategory: 'Environment & Ecology',
    question:
      'Consider the following statements about "Eutrophication" in aquatic ecosystems:\n1. Excess nitrogen and phosphorus runoff triggers rapid algal blooms.\n2. Decomposition of dead algae sharply increases Biological Oxygen Demand (BOD), causing hypoxia and fish kills.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. High BOD indicates severe organic pollution and depleted dissolved oxygen.',
    conceptTag: 'Eutrophication & BOD',
  },
  {
    id: 'ext_env_4',
    subjectCategory: 'Environment & Ecology',
    question:
      'With reference to the Montreal Protocol (1987) and its Kigali Amendment (2016), consider the following statements:\n1. Montreal Protocol phased out ozone-depleting substances like CFCs and Halons.\n2. The Kigali Amendment targets the phase-down of Hydrofluorocarbons (HFCs), which are potent greenhouse gases even though they do not deplete the ozone layer.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. India ratified the Kigali Amendment in 2021 with a phased reduction schedule starting 2032.',
    conceptTag: 'Montreal Protocol & Kigali Amendment',
  },
  {
    id: 'ext_env_5',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which of the following are recognized Biodiversity Hotspots located partly or wholly within India?\n1. Western Ghats & Sri Lanka\n2. Himalaya\n3. Indo-Burma\n4. Sundaland (Nicobar Islands)\nSelect the correct answer:',
    options: ['1 and 2 only', '1, 2 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'India hosts 4 of the world\'s 36 Conservation International Biodiversity Hotspots: Himalaya, Western Ghats, Indo-Burma, and Sundaland (covering the Nicobar group).',
    conceptTag: '4 Biodiversity Hotspots of India',
  },
  {
    id: 'ext_his_1',
    subjectCategory: 'History & Culture',
    question:
      'With reference to the Swadeshi and Boycott Movement (1905–1908), consider the following statements:\n1. It was triggered by Lord Curzon\'s Partition of Bengal announced in 1905.\n2. The 1907 Surat Split occurred between Moderates and Extremists over the pace and geographic extension of the boycott movement.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Swadeshi spurred indigenous enterprises (Bengal Chemicals, Swadeshi Steam Navigation) and national education.',
    conceptTag: 'Swadeshi & Surat Split',
  },
  {
    id: 'ext_his_2',
    subjectCategory: 'History & Culture',
    question:
      'Consider the following pairs of 19th-century Socio-Religious Reformers and their Organizations/Works:\n1. Jyotirao Phule — Satyashodhak Samaj & Gulamgiri\n2. Raja Ram Mohan Roy — Brahmo Samaj & Sambad Kaumudi\n3. Swami Dayananda Saraswati — Arya Samaj & Satyarth Prakash\nWhich of the pairs are correctly matched?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three are accurately matched milestones of India\'s 19th-century social awakening.',
    conceptTag: 'Socio-Religious Reforms',
  },
  {
    id: 'ext_his_3',
    subjectCategory: 'History & Culture',
    question:
      'With reference to Chola Local Self-Government in South India, the famous Uttaramerur Inscriptions belong to the reign of which Chola ruler?',
    options: ['Rajaraja I', 'Rajendra I', 'Parantaka I', 'Kulottunga I'],
    correctIndex: 2,
    explanation:
      'The Uttaramerur inscriptions (Kanchipuram, Tamil Nadu) from Parantaka I\'s reign (10th century CE) detail the Kudavolai (lottery) electoral system and qualifications for village Sabha committees (Variyams).',
    conceptTag: 'Chola Administration & Uttaramerur',
  },
  {
    id: 'ext_his_4',
    subjectCategory: 'History & Culture',
    question:
      'Which Constitutional Act introduced "Dyarchy" in the Provinces for the first time and established a bicameral legislature at the Centre?',
    options: [
      'Indian Councils Act, 1909 (Morley-Minto)',
      'Government of India Act, 1919 (Montagu-Chelmsford)',
      'Government of India Act, 1935',
      'Indian Independence Act, 1947',
    ],
    correctIndex: 1,
    explanation:
      'GoI Act 1919 introduced Provincial Dyarchy (Transferred vs Reserved subjects) and Central Bicameralism; GoI Act 1935 abolished provincial dyarchy (introducing Provincial Autonomy) and proposed Federal Dyarchy at the Centre.',
    conceptTag: 'Constitutional Acts 1919 vs 1935',
  },
  {
    id: 'ext_his_5',
    subjectCategory: 'History & Culture',
    question:
      'In the context of Indian Classical Literature and Philosophy, which of the following pairs belong to the Six Orthodox (Astika) Schools of Indian Philosophy (Shad-Darshana)?\n1. Samkhya — Kapila\n2. Nyaya — Gautama\n3. Vaisheshika — Kanada\n4. Charvaka — Brihaspati\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Samkhya, Yoga, Nyaya, Vaisheshika, Purva Mimamsa, and Vedanta (Uttara Mimamsa) are the 6 Astika (orthodox) schools. Charvaka (Lokayata), Buddhism, and Jainism are Nastika (heterodox) schools.',
    conceptTag: 'Shad-Darshana Philosophies',
  },
  {
    id: 'ext_sci_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'With reference to India\'s Aditya-L1 Solar Mission, why was the spacecraft placed in a halo orbit around the Sun-Earth Lagrange Point L1 (~1.5 million km from Earth)?',
    options: [
      'It offers an uninterrupted view of the Sun without occultation or eclipses',
      'It lies directly inside the Sun\'s corona for physical sample collection',
      'It is the closest point to Mars for interplanetary slingshot maneuvers',
      'Earth\'s magnetic field completely shields L1 from all solar winds',
    ],
    correctIndex: 0,
    explanation:
      'Lagrange Point L1 sits between the Sun and Earth where gravitational forces balance centripetal force, allowing continuous solar observation free of Earth eclipses.',
    conceptTag: 'ISRO Aditya-L1 Mission',
  },
  {
    id: 'ext_sci_2',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which of the following statements about India\'s National Quantum Mission (NQM) are correct?\n1. It aims to develop intermediate-scale quantum computers with 50–1000 physical qubits over 8 years.\n2. It targets satellite-based secure quantum communications over a 2,000 km range within India.\nSelect the correct answer:',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Approved in 2023 under DST, NQM sets up 4 Thematic Hubs across Quantum Computing, Communication, Sensing & Metrology, and Quantum Materials.',
    conceptTag: 'National Quantum Mission',
  },
  {
    id: 'ext_ir_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Consider the following groupings and India\'s membership status:\n1. Quadrilateral Security Dialogue (Quad) — India, USA, Japan, Australia\n2. Shanghai Cooperation Organisation (SCO) — India became a full member in 2017\n3. ASEAN — India is a full founding member\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 0,
    explanation:
      'India is a full member of Quad and SCO (joined 2017 alongside Pakistan), whereas India is a Comprehensive Strategic Partner (Sectoral/Dialogue Partner, NOT a member) of the 10-nation ASEAN bloc.',
    conceptTag: 'Quad, SCO & ASEAN',
  },
  {
    id: 'ext_eth_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'According to the Nolan Committee (UK Committee on Standards in Public Life), which of the following are part of the "Seven Principles of Public Life" frequently cited in UPSC GS-IV Ethics?\n1. Selflessness and Integrity\n2. Objectivity and Accountability\n3. Openness, Honesty, and Leadership\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All seven—Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, and Leadership—form the classic Nolan Principles adopted in 2nd ARC 4th Report discussions.',
    conceptTag: 'Nolan 7 Principles (GS-IV)',
  },
  {
    id: 'ext_eth_2',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In Emotional Intelligence (Daniel Goleman\'s model, GS-IV), which of the following distinguish "Empathy" from "Sympathy" in civil service administration?',
    options: [
      'Empathy involves understanding a citizen\'s lived perspective without losing administrative objectivity, whereas sympathy is passive pity',
      'Sympathy requires constitutional authority while empathy violates neutrality',
      'Empathy means bending statutory rules selectively for emotional appeals',
      'Both terms are identical in administrative ethics',
    ],
    correctIndex: 0,
    explanation:
      'Empathy enables civil servants to design humane, citizen-centric delivery (e.g., accessible ramps, multilingual portals) while upholding impartiality and rule of law.',
    conceptTag: 'Emotional Intelligence & Empathy',
  },
  {
    id: 'ext_pol_1',
    subjectCategory: 'Indian Polity',
    question:
      'Under the Constitution of India, which Articles confer executive authority over foreign affairs and legislative competence to Parliament to enact laws implementing international treaties across any State List subject?',
    options: [
      'Article 73 and Article 253',
      'Article 110 and Article 263',
      'Article 248 and Article 312',
      'Article 356 and Article 368',
    ],
    correctIndex: 0,
    explanation:
      'Article 73 vests Union executive power over external affairs, while Article 253 empowers Parliament to legislate for the whole or any part of India to implement any treaty, agreement, or international convention.',
    conceptTag: 'Treaty Power (Arts. 73 & 253)',
  },
  {
    id: 'ext_pol_2',
    subjectCategory: 'Indian Polity',
    question:
      'With reference to India’s anti-corruption architecture (2nd ARC 4th Report & Prevention of Corruption Amendment Act 2018), consider the following statements:\n1. Section 17A requires prior government sanction before probing bona fide official decisions of public servants.\n2. Active bribe-giving is punishable unless the coerced payer reports the extortion to authorities within 7 days.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. The 2018 amendment balances administrative protection against policy paralysis (Sec. 17A) with criminal liability for both bribe-takers and bribe-givers.',
    conceptTag: '2nd ARC Governance & Lokpal',
  },
  {
    id: 'ext_pol_3',
    subjectCategory: 'Indian Polity',
    question:
      'With reference to constitutional and statutory social justice provisions in India, consider the following statements:\n1. The 106th Constitutional Amendment Act (Nari Shakti Vandan Adhiniyam, 2023) reserves one-third of seats for women in Lok Sabha and State Assemblies after the next Census and Delimitation.\n2. The Rights of Persons with Disabilities (RPwD) Act, 2016 expanded recognised disabilities to 21 categories and increased government job reservation to 4%.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Notably, the 106th Amendment applies to Lok Sabha, State Legislative Assemblies, and the Delhi Assembly (not Rajya Sabha or Legislative Councils).',
    conceptTag: '106th Amend & RPwD Act 2016',
  },
  {
    id: 'ext_pol_4',
    subjectCategory: 'Indian Polity',
    question:
      'Consider the following international governance bodies and their headquarters:\n1. International Court of Justice (ICJ) — The Hague (only principal UN organ outside New York)\n2. International Solar Alliance (ISA) — Gurugram (opened to all UN members via 2020 amendment)\n3. Asian Infrastructure Investment Bank (AIIB) — Beijing (India is the second-largest shareholder)\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three institutional facts are verified: ICJ sits at The Hague, ISA is headquartered in Gurugram, and AIIB is headquartered in Beijing with India holding the second-largest shareholding.',
    conceptTag: 'UN Organs & Global Institutions',
  },
  {
    id: 'ext_pol_5',
    subjectCategory: 'Indian Polity',
    question:
      'Under India’s 2023 criminal justice overhaul (BNS, BNSS, and BSA), which of the following structural shifts are accurate?\n1. Zero FIR registration irrespective of territorial jurisdiction is codified in the Bharatiya Nagarik Suraksha Sanhita (BNSS).\n2. Electronic records and digital communications are accorded primary evidence status under Bharatiya Sakshya Adhiniyam (BSA).\n3. Sedition (old IPC Sec. 124A) is replaced by Section 152 of BNS addressing acts endangering sovereignty, unity, and integrity of India.\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three are signature structural shifts under BNS, BNSS, and BSA (effective July 1, 2024), alongside mandatory forensic videography for offences carrying >=7 years imprisonment.',
    conceptTag: 'BNS, BNSS & BSA Criminal Codes',
  },
  {
    id: 'ext_geo_1',
    subjectCategory: 'Geography',
    question:
      'Under Census of India criteria, which of the following conditions must an urban settlement satisfy to be classified as a "Census Town"?\n1. Minimum population of 5,000\n2. Population density of at least 400 persons per sq km\n3. At least 75% of the male main working population engaged in non-agricultural pursuits\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three conditions define a Census Town (whereas Statutory Towns are notified by a municipality, corporation, cantonment board, or notified town area committee under State law).',
    conceptTag: 'Census Town & Urbanisation',
  },
  {
    id: 'ext_geo_2',
    subjectCategory: 'Geography',
    question:
      'Compare the Western Ghats Ecology Expert Panel (Gadgil Report, 2011) and High-Level Working Group (Kasturirangan Report, 2013):\n1. Gadgil recommended designating almost the entire Western Ghats (~64% to 100% ecological zoning) under ESZ-1/2/3.\n2. Kasturirangan trimmed the Eco-Sensitive Area (ESA) boundary to ~37% (~59,940 sq km) focusing strictly on natural landscapes.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements accurately contrast the Gadgil (WGEEP) three-zone grading across the whole Western Ghats with the Kasturirangan (HLWG) 37% ESA demarcation.',
    conceptTag: 'Western Ghats WGEEP vs HLWG',
  },
  {
    id: 'ext_geo_3',
    subjectCategory: 'Geography',
    question:
      'Which National Waterway of India connects Haldia (West Bengal) to Prayagraj (Uttar Pradesh) along the Ganga–Bhagirathi–Hooghly river system as India’s longest inland waterway (~1,620 km)?',
    options: [
      'National Waterway-1 (NW-1)',
      'National Waterway-2 (NW-2)',
      'National Waterway-3 (NW-3)',
      'National Waterway-4 (NW-4)',
    ],
    correctIndex: 0,
    explanation:
      'NW-1 runs 1,620 km along Ganga-Bhagirathi-Hooghly (Prayagraj–Haldia), NW-2 spans the Brahmaputra (Sadiya–Dhubri), and NW-3 runs along Kerala’s West Coast Canal.',
    conceptTag: 'National Waterways & Ports',
  },
  {
    id: 'ext_geo_4',
    subjectCategory: 'Geography',
    question:
      'With reference to geospatial mapping programmes in India, consider the following pairs:\n1. NISAR — Joint NASA–ISRO dual-frequency Synthetic Aperture Radar Earth-observation satellite\n2. SVAMITVA — Drone-based mapping providing rural property "Record of Rights" cards in inhabited Abadi areas\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both are flagship geospatial initiatives: NISAR uses L-band and S-band SAR to track land deformation/cryosphere changes, while SVAMITVA partners Survey of India with Ministry of Panchayati Raj.',
    conceptTag: 'GIS, NISAR & SVAMITVA',
  },
  {
    id: 'ext_geo_5',
    subjectCategory: 'Geography',
    question:
      'Which structural phenomenon explains why resource-rich interior eastern regions of India often trail coastal industrial corridors despite abundant coal and iron reserves?',
    options: [
      'Freight equalisation legacy, ecological/displacement friction, and weaker downstream value-addition ("Resource Curse")',
      'Complete absence of river water or monsoon rainfall across Chhattisgarh and Jharkhand',
      'Constitutional prohibition against manufacturing plants inside eastern states',
      'Lack of broad-gauge railway connectivity to Kolkata or Paradip ports',
    ],
    correctIndex: 0,
    explanation:
      'Historical freight equalisation subsidised coastal raw-material haulage while mineral-rich eastern belts suffered weak downstream processing, governance deficits, and rehabilitation bottlenecks.',
    conceptTag: 'Spatial Inequality & Resource Curse',
  },
  {
    id: 'ext_his_6',
    subjectCategory: 'History & Culture',
    question:
      'Which post-World War II milestone led directly to the dissolution of the USSR into 15 independent republics in December 1991, ending the bipolar Cold War era?',
    options: [
      'Mikhail Gorbachev’s Glasnost and Perestroika reforms culminating in the Belavezha Accords',
      'Signing of the 1945 Yalta Conference Charter',
      'Creation of the Bandung Afro-Asian Conference in 1955',
      'Establishment of the European Coal and Steel Community in 1951',
    ],
    correctIndex: 0,
    explanation:
      'Gorbachev’s Perestroika (economic restructuring) and Glasnost (political openness) accelerated centrifugal nationalism, ending with the December 1991 USSR dissolution.',
    conceptTag: 'Cold War & 1991 Disintegration',
  },
  {
    id: 'ext_his_7',
    subjectCategory: 'History & Culture',
    question:
      'In Indian sociology and modern social history, M.N. Srinivas coined the terms "Sanskritisation" and "Dominant Caste". What does Sanskritisation denote?',
    options: [
      'Lower-ranked groups adopting rituals, diet, or cultural practices of higher castes in pursuit of upward social status',
      'Replacement of all vernacular scripts exclusively by Devanagari after 1857',
      'State imposition of temple entry bans under colonial revenue codes',
      'Complete abolition of endogamy and kinship across rural villages',
    ],
    correctIndex: 0,
    explanation:
      'M.N. Srinivas formulated Sanskritisation to describe positional mobility inside India’s caste hierarchy, distinct from structural eradication of caste.',
    conceptTag: 'Indian Society & Social Change',
  },
  {
    id: 'ext_eco_6',
    subjectCategory: 'Indian Economy',
    question:
      'In India’s power distribution sector, what structural imbalance does the Revamped Distribution Sector Scheme (RDSS) aim to fix?',
    options: [
      'High Aggregate Technical & Commercial (AT&C) losses and ACS–ARR tariff gaps among State DISCOMs via prepaid smart metering',
      'Prohibition of private solar generation from connecting to interstate transmission lines',
      'Elimination of all hydropower plants above 25 MW capacity',
      'Transferring RBI monetary policy oversight to state electricity regulators',
    ],
    correctIndex: 0,
    explanation:
      'RDSS funds prepaid smart meters, feeder segregation, and loss-reduction upgrades conditional on reducing AT&C losses (toward 12–15%) and eliminating ACS–ARR cost-revenue gaps.',
    conceptTag: 'DISCOM & Power Economics',
  },
  {
    id: 'ext_eco_7',
    subjectCategory: 'Indian Economy',
    question:
      'How does the developmental pillar of India’s LWE "SAMADHAN" doctrine strengthen border and interior economic resilience?',
    options: [
      'Saturating Eklavya schools, 4G telecom towers, PMGSY all-weather roads, and District Mineral Foundation welfare to dismantle insurgency recruitment',
      'Halting all road construction and mobile connectivity inside Fifth Schedule tribal blocks',
      'Replacing institutional bank branches exclusively with informal money-lenders',
      'Suspending Forest Rights Act titles across mineral-bearing districts',
    ],
    correctIndex: 0,
    explanation:
      'Pairing security FOBs with roads, 4G towers, schools, bank ATMs, and PESA/FRA enforcement permanently counters Left-Wing Extremism grievances.',
    conceptTag: 'Border Infra & LWE Economics',
  },
  {
    id: 'ext_env_6',
    subjectCategory: 'Environment & Ecology',
    question:
      'Under the Commission for Air Quality Management (CAQM) Act, 2021 for Delhi–NCR, what does the Graded Response Action Plan (GRAP) trigger?',
    options: [
      'Progressively stricter emergency curbs (construction halts, BS-III/IV bans, odd-even/work-from-home) tied to AQI severity thresholds',
      'Permanent shutdown of all hydro-electric dams across Himachal Pradesh',
      'Unregulated open burning of municipal solid waste during winter',
      'Exemption of thermal power plants from particulate emission norms',
    ],
    correctIndex: 0,
    explanation:
      'CAQM replaced EPCA as a statutory authority enforcing Stage I–IV GRAP curbs and promoting ex-situ paddy straw pelletisation & Pusa bio-decomposer.',
    conceptTag: 'CAQM GRAP & Air Ecology',
  },
  {
    id: 'ext_env_7',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which two apex regulatory bodies were established under the Dam Safety Act, 2021 to prevent structural and downstream ecological disasters across specified dams?',
    options: [
      'National Committee on Dam Safety (NCDS) and National Dam Safety Authority (NDSA)',
      'Central Zoo Authority (CZA) and National Biodiversity Authority (NBA)',
      'Forest Survey of India (FSI) and Genetic Engineering Appraisal Committee (GEAC)',
      'Inland Waterways Authority and National Green Tribunal',
    ],
    correctIndex: 0,
    explanation:
      'Dam Safety Act 2021 created NCDS for policy formulation and NDSA as the central technical regulatory body alongside State Dam Safety Organisations.',
    conceptTag: 'Dam Safety Act 2021 & Disasters',
  },
  {
    id: 'ext_env_8',
    subjectCategory: 'Environment & Ecology',
    question:
      'Under Article 262 of the Constitution and the Inter-State River Water Disputes Act, 1956, which institution exercises jurisdiction when Parliament enacts a statutory bar?',
    options: [
      'Ad-hoc River Water Disputes Tribunals (barring original Supreme Court/court jurisdiction over the water-sharing award itself)',
      'Zonal Councils acting under Article 263 exclusively',
      'Reserve Bank of India Monetary Policy Committee',
      'Election Commission of India under Article 324',
    ],
    correctIndex: 0,
    explanation:
      'Article 262 allows Parliament to exclude Supreme Court jurisdiction over inter-state river water disputes; Tribunals adjudicate river basin allocation under the 1956 Act.',
    conceptTag: 'River Water Disputes Art. 262',
  },
  {
    id: 'ext_his_8',
    subjectCategory: 'History & Culture',
    question:
      'Which 1953 Commission headed by Justice Fazl Ali (with K.M. Panikkar and H.N. Kunzru) laid the basis for the States Reorganisation Act, 1956 and the creation of 14 States and 6 Union Territories?',
    options: [
      'States Reorganisation Commission (SRC)',
      'Dhar Linguistic Provinces Commission (1948)',
      'JVP Committee (Jawaharlal Nehru, Vallabhbhai Patel, Pattabhi Sitaramayya)',
      'Sarkaria Commission (1983)',
    ],
    correctIndex: 0,
    explanation:
      'Following Potti Sriramulu’s fast and the creation of Andhra State (1953), the Fazl Ali States Reorganisation Commission recommended linguistic and administrative reorganisation enacted in 1956.',
    conceptTag: 'Post-1947 Princely & Linguistic States',
  },
  {
    id: 'ext_his_9',
    subjectCategory: 'History & Culture',
    question:
      'Which combination of post-1947 milestones marked India’s agrarian transformation and strategic consolidation between 1951 and 1971?',
    options: [
      'First Amendment Zamindari abolition, M.S. Swaminathan Green Revolution HYV seeds, and the 1971 Liberation of Bangladesh',
      'Permanent Settlement Act 1793 and Partition of Bengal 1905',
      'Regulating Act 1773 and Battle of Buxar 1764',
      'Montagu Declaration 1917 and Cabinet Mission Plan 1946',
    ],
    correctIndex: 0,
    explanation:
      'Independent India eliminated zamindari intermediaries via land reforms, achieved wheat self-sufficiency under Green Revolution HYV adoption, and reshaped South Asia in 1971.',
    conceptTag: 'Post-1947 Consolidation Milestones',
  },
  {
    id: 'ext_his_10',
    subjectCategory: 'History & Culture',
    question:
      'In Indian heritage and modern historical writing, how do UNESCO World Heritage sites like Assam’s Charaideo Moidams (2024) and Karnataka’s Hoysala Sacred Ensembles compare with colonial vs nationalist historiography?',
    options: [
      'Material heritage showcases diverse indigenous Ahom funerary mounds and Hoysala temple craft that counter colonial historiography denying pre-modern civic agency',
      'Only Delhi Sultanate monuments qualify under UNESCO cultural conventions in India',
      'Subaltern historiography deals exclusively with royal palace inscriptions',
      'Cambridge School historians attributed freedom struggle strictly to Marxist peasant revolts',
    ],
    correctIndex: 0,
    explanation:
      'UNESCO sites like Charaideo Moidams (Ahom dynasty mounds) and Hoysala temples reflect deep regional artistic lineages alongside pluralistic nationalist and subaltern historiography.',
    conceptTag: 'UNESCO Heritage & Historiography',
  },
  {
    id: 'ext_sci_3',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which nodal central agency is specifically designated under the Information Technology Act, 2000 to protect India’s designated "Critical Information Infrastructure" (power grids, banking, aviation, telecom)?',
    options: [
      'National Critical Information Infrastructure Protection Centre (NCIIPC)',
      'Reserve Bank Monetary Policy Committee (MPC)',
      'Central Zoo Authority (CZA)',
      'Competition Commission of India (CCI)',
    ],
    correctIndex: 0,
    explanation:
      'NCIIPC (created under Sec. 70A of IT Act 2000 under NTRO) safeguards Critical Information Infrastructure, complementing CERT-In (Sec. 70B) and MHA’s I4C cybercrime hub.',
    conceptTag: 'Cyber Warfare & NCIIPC Zero Trust',
  },
  {
    id: 'ext_sci_4',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which pillars anchor India’s official 2003 Nuclear Doctrine (Cabinet Committee on Security summary)?\n1. Credible Minimum Deterrence\n2. No First Use (NFU) — nuclear weapons only in retaliation against a nuclear attack on Indian territory or Indian forces anywhere\n3. Non-use against non-nuclear-weapon states\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three are foundational principles of India’s 2003 Nuclear Doctrine alongside massive retaliation and civilian Nuclear Command Authority control.',
    conceptTag: 'Nuclear Doctrine & Deterrence',
  },
];

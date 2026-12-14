import { QuizQuestion } from '../../types/curriculum';

export const ECONOMY_ENV_ETHICS_QUESTIONS: QuizQuestion[] = [
  {
    id: 'eco_1',
    question:
      'With reference to National Income Accounting in India, consider the following statements:\n1. Gross Domestic Product (GDP) measures the value of all final goods and services produced within the domestic territory of a country, regardless of ownership.\n2. Since 2015, India calculates headline GDP growth at Market Prices (rather than Factor Cost).\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. In January 2015, CSO (now NSO) shifted the base year to 2011–12 and adopted GDP at Constant Market Prices as the headline measure, with GVA at Basic Prices replacing GDP at Factor Cost.',
    conceptTag: 'GDP & National Income',
  },
  {
    id: 'eco_2',
    question:
      'Which of the following tools are "Quantitative" Monetary Policy instruments used by the Reserve Bank of India (RBI)?\n1. Repo Rate and Standing Deposit Facility (SDF)\n2. Cash Reserve Ratio (CRR) and Statutory Liquidity Ratio (SLR)\n3. Open Market Operations (OMOs)\n4. Moral Suasion and Margin Requirements\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 2 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Repo/SDF, CRR/SLR, and OMOs are Quantitative (general) instruments controlling overall liquidity. Moral Suasion, Margin Requirements, and Consumer Credit Regulation are Qualitative (selective) instruments.',
    conceptTag: 'RBI Monetary Policy Tools',
  },
  {
    id: 'eco_3',
    question:
      'Under the Balance of Payments (BoP) framework, which of the following transactions are recorded under the "Current Account"?\n1. Export and import of merchandise goods\n2. Software services exports and tourist receipts\n3. Remittances from Indian diaspora abroad\n4. Foreign Direct Investment (FDI) inflows\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Goods, Services, Primary Income (investment income/interest), and Secondary Income (remittances, grants) constitute the Current Account. FDI, FPI, and External Commercial Borrowings fall under the Capital/Financial Account.',
    conceptTag: 'Balance of Payments (BoP)',
  },
  {
    id: 'eco_4',
    question:
      'With reference to Government Budgeting in India, what does "Primary Deficit" indicate?',
    options: [
      'Fiscal Deficit minus Revenue Deficit',
      'Fiscal Deficit minus Interest Payments on past loans',
      'Revenue Expenditure minus Revenue Receipts',
      'Total Expenditure minus Non-Debt Capital Receipts',
    ],
    correctIndex: 1,
    explanation:
      'Primary Deficit = Fiscal Deficit − Interest Payments. It reflects the current year\'s borrowing requirement excluding the burden of servicing past debt.',
    conceptTag: 'Fiscal & Primary Deficit',
  },
  {
    id: 'eco_5',
    question:
      'Regarding Minimum Support Price (MSP) and the Swaminathan Commission (National Commission on Farmers), consider the following statements:\n1. The Commission for Agricultural Costs and Prices (CACP) recommends MSPs for 22 mandated crops plus FRP for sugarcane.\n2. The Swaminathan Commission recommended fixing MSP at C2 + 50% (comprehensive cost including imputed rent and interest on owned land/capital plus 50%).\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Currently, Union Government announces MSP at 1.5x of A2+FL cost, while farmers and Swaminathan Commission specifically emphasized C2+50%.',
    conceptTag: 'MSP & Swaminathan Formula',
  },
  {
    id: 'env_1',
    question:
      'Consider the following statements regarding Biodiversity & Protected Areas in India:\n1. National Parks enjoy a higher degree of protection under the Wildlife Protection Act, 1972 than Wildlife Sanctuaries, as grazing and private rights are strictly prohibited.\n2. Conservation Reserves and Community Reserves were introduced via the 2002 Amendment to the Wildlife Protection Act, 1972.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Also note that Project Tiger (NTCA) and Tiger Reserves have statutory backing under the 2006 Amendment to WPA 1972.',
    conceptTag: 'Wildlife Protection Act 1972',
  },
  {
    id: 'env_2',
    question:
      'With reference to India\'s "Panchamrit" climate targets announced at UNFCCC COP26 (Glasgow), which of the following are part of the 5 commitments?\n1. Reach 500 GW non-fossil energy capacity by 2030\n2. Meet 50% of energy requirements from renewable energy by 2030\n3. Reduce carbon intensity of the economy by 45% by 2030 (over 2005 levels)\n4. Achieve Net-Zero emissions by 2070\nSelect the correct answer:',
    options: ['1, 2 and 4 only', '1 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'All four (plus reducing total projected carbon emissions by 1 billion tonnes between 2021 and 2030) constitute India\'s 5 COP26 Panchamrit commitments; India\'s formal Updated NDC submitted to UNFCCC (Aug 2022) codified specifically the 45% GDP emissions intensity cut, ~50% cumulative non-fossil electric power capacity, and 2.5–3.0 BT CO2eq forest sink.',
    conceptTag: 'Panchamrit & UNFCCC',
  },
  {
    id: 'env_3',
    question:
      'Compare the Madhav Gadgil Committee (WGEEP) and Kasturirangan Committee (HLWG) reports on Western Ghats:\n1. Gadgil Committee recommended declaring the entire Western Ghats as Ecologically Sensitive Area (ESA) classified into ESZ-1, ESZ-2, and ESZ-3.\n2. Kasturirangan Committee reduced the ESA coverage to ~37% of the Western Ghats area ("natural landscape") while excluding "cultural landscape".\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Gadgil emphasized bottom-up Gram Sabha empowerment across 100% of Western Ghats (~1.64 lakh sq km), whereas Kasturirangan narrowed ESA to ~37% (~60,000 sq km).',
    conceptTag: 'Gadgil vs Kasturirangan Reports',
  },
  {
    id: 'eth_1',
    question:
      'According to the 2nd Administrative Reforms Commission (4th Report: "Ethics in Governance"), which of the following distinguishes a "Code of Ethics" from a "Code of Conduct"?',
    options: [
      'Code of Ethics consists of broad core values and principles, while Code of Conduct lays down specific dos and don\'ts with enforceable rules',
      'Code of Conduct is only for politicians, while Code of Ethics is only for private companies',
      'Code of Ethics is legally punishable under IPC, while Code of Conduct is purely voluntary',
      'There is no distinction; both terms are synonymous in Indian civil service rules',
    ],
    correctIndex: 0,
    explanation:
      '2nd ARC 4th Report highlights that India has Conduct Rules (specific rules of behaviour like All India Services Conduct Rules 1968), and recommended adopting a concise Code of Ethics rooted in foundational values like integrity, impartiality, and empathy.',
    conceptTag: '2nd ARC Ethics in Governance',
  },
  {
    id: 'eth_2',
    question:
      'In the "Sevottam" model recommended by the 2nd ARC (12th Report: Citizen-Centric Administration), what are the three foundational modules?',
    options: [
      'Citizen\'s Charter, Public Grievance Redressal Mechanism, and Service Delivery Capability',
      'Digital Locker, Direct Benefit Transfer, and Social Audit',
      'Lokpal, Central Vigilance Commission, and RTI Act',
      'Fiscal Devolution, Functionaries, and Functions (3Fs)',
    ],
    correctIndex: 0,
    explanation:
      'Sevottam (Seva + Uttam = Excellence in Service Delivery) rests on 3 pillars: (1) Citizen\'s Charter & Service Standards, (2) Effective Public Grievance Redressal, and (3) Capability Building for Service Delivery.',
    conceptTag: 'Sevottam Model (2nd ARC 12th)',
  },
  {
    id: 'ir_1',
    question:
      'Consider the following international connectivity initiatives involving India:\n1. Chabahar Port (Shahid Beheshti terminal) in Iran connects India to Afghanistan and Central Asia bypassing Pakistan.\n2. International North-South Transport Corridor (INSTC) links Mumbai to St. Petersburg (Russia) via Iran and the Caspian Sea.\n3. India-Middle East-Europe Economic Corridor (IMEC) was announced at the 2023 New Delhi G20 Summit.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three statements are correct and represent key pillars of India\'s multi-modal Eurasian and West Asian connectivity strategy.',
    conceptTag: 'Chabahar, INSTC & IMEC',
  },
  {
    id: 'ir_2',
    question:
      'Which of the following countries are members of BIMSTEC (Bay of Bengal Initiative for Multi-Sectoral Technical and Economic Cooperation)?\n1. India, Bangladesh, Bhutan, Nepal\n2. Sri Lanka, Myanmar, Thailand\n3. Maldives and Pakistan\nSelect the correct answer:',
    options: ['1 and 2 only', '1 and 3 only', '2 and 3 only', '1, 2 and 3'],
    correctIndex: 0,
    explanation:
      'BIMSTEC has 7 member states around the Bay of Bengal: 5 from South Asia (Bangladesh, Bhutan, India, Nepal, Sri Lanka) and 2 from Southeast Asia (Myanmar, Thailand). Maldives and Pakistan are NOT members.',
    conceptTag: 'BIMSTEC & Regional Groupings',
  },
  {
    id: 'csat_1',
    question:
      'CSAT Numeracy: A student scores 45% in a 200-mark Prelims paper and fails by 40 marks to reach the 65% threshold. Wait — what is the passing score in marks for 65% of 200, and what was the student\'s raw score?',
    options: [
      'Passing: 130 marks; Raw score: 90 marks',
      'Passing: 120 marks; Raw score: 80 marks',
      'Passing: 135 marks; Raw score: 95 marks',
      'Passing: 130 marks; Raw score: 85 marks',
    ],
    correctIndex: 0,
    explanation:
      '65% of 200 = 130 marks. 45% of 200 = 90 marks. Difference = 130 − 90 = 40 marks, matching the condition.',
    conceptTag: 'CSAT Percentage & Thresholds',
  },
  {
    id: 'csat_2',
    question:
      'CSAT Logical Reasoning: Consider the following statements:\nStatement 1: Every aspirant who completes 730 days of consistent revision develops strong conceptual clarity.\nStatement 2: Meera passed the UPSC Prelims.\nWhich conclusion strictly follows from ONLY these two statements?',
    options: [
      'Meera completed 730 days of revision',
      'Anyone who passes Prelims has completed 730 days',
      'Neither of the above conclusions strictly follows without additional premises',
      'Meera did not skip any Sunday consolidation',
    ],
    correctIndex: 2,
    explanation:
      'In formal logic, "If A then B" does NOT imply "If B then A" (converse fallacy), nor is passing Prelims equated to conceptual clarity in the given premises. Thus neither conclusion strictly follows.',
    conceptTag: 'CSAT Syllogism & Logic',
  },
  {
    id: 'pol_law_1',
    question:
      'With reference to the Bharatiya Nyaya Sanhita (BNS) 2023 and Law Commission Report No. 279, which section of BNS deals with acts endangering sovereignty, unity and integrity of India (replacing colonial Section 124A Sedition)?',
    options: ['Section 124A', 'Section 152', 'Section 144', 'Section 302'],
    correctIndex: 1,
    explanation:
      'Section 152 of BNS 2023 covers acts endangering sovereignty, unity, and integrity of India, replacing the word "sedition" (IPC 124A) while incorporating safeguards highlighted by judicial/Law Commission debates.',
    conceptTag: 'BNS 2023 & Law Commission 279',
  },
];

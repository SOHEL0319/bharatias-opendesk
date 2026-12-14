import { QuizQuestion } from '../../types/curriculum';

export const SCIENCE_SECURITY_SOCIAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sci_1',
    question:
      'Compare ISRO\'s PSLV (Polar Satellite Launch Vehicle) and GSLV Mk-III / LVM3:\n1. PSLV is a 4-stage launch vehicle alternating solid and liquid propulsion stages.\n2. LVM3 (GSLV Mk-III) uses an indigenous cryogenic upper stage (C25) fuelled by liquid oxygen and liquid hydrogen.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. PSLV is India\'s workhorse (1st solid, 2nd liquid Vikas, 3rd solid, 4th liquid), while LVM3 launched Chandrayaan-3 using S200 solid boosters, L110 liquid core, and C25 cryogenic stage.',
    conceptTag: 'ISRO Launch Vehicles',
  },
  {
    id: 'sci_2',
    question:
      'With reference to CRISPR-Cas9 gene editing technology, consider the following statements:\n1. Guide RNA (gRNA) directs the Cas9 enzyme to a specific target DNA sequence.\n2. Cas9 acts as molecular scissors creating a double-strand break at the targeted locus.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Adapted from bacterial immune defense against bacteriophages, CRISPR-Cas9 uses programmable gRNA and Cas9 endonuclease.',
    conceptTag: 'CRISPR-Cas9 Biotechnology',
  },
  {
    id: 'sec_1',
    question:
      'With reference to India\'s Digital Personal Data Protection (DPDP) Act, 2023 (shaped by Justice B.N. Srikrishna Committee deliberations), consider the following statements:\n1. It applies to the processing of digital personal data within India as well as outside India if linked to offering goods/services to Data Principals in India.\n2. It establishes the Data Protection Board of India (DPBI) as an adjudicatory body.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. DPDP Act 2023 relies on consent-based processing by Data Fiduciaries, grants rights to Data Principals, and establishes the Data Protection Board of India.',
    conceptTag: 'DPDP Act 2023 & Srikrishna Committee',
  },
  {
    id: 'sec_2',
    question:
      'Which of the following are border-guarding forces under the Ministry of Home Affairs (MHA) following the "One Border, One Force" principle?\n1. Border Security Force (BSF) — India-Pakistan & India-Bangladesh borders\n2. Indo-Tibetan Border Police (ITBP) — India-China border (LAC)\n3. Sashastra Seema Bal (SSB) — India-Nepal & India-Bhutan borders\n4. Assam Rifles — India-Myanmar border\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '2 and 4 only', '1, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'All four are accurately matched! Remember: BSF (Pak/Bangladesh), ITBP (China), SSB (Nepal/Bhutan), and Assam Rifles (Myanmar, operational control with Army, administrative control with MHA).',
    conceptTag: 'Internal Security Border Forces',
  },
  {
    id: 'soc_1',
    question:
      'According to NITI Aayog\'s National Multidimensional Poverty Index (MPI), which three equally weighted dimensions are measured?',
    options: [
      'Income, Employment, and Housing',
      'Health, Education, and Standard of Living',
      'Nutrition, Clean Water, and Per Capita GDP',
      'Literacy, Life Expectancy, and Gini Coefficient',
    ],
    correctIndex: 1,
    explanation:
      'The National MPI (aligned with UNDP-OPHI Alkire-Foster methodology) uses 3 equally weighted dimensions — Health, Education, and Standard of Living — across 12 indicators (including Maternal Health and Bank Accounts added for India).',
    conceptTag: 'NITI Aayog National MPI',
  },
  {
    id: 'soc_2',
    question:
      'With reference to India\'s Demographic Dividend and Census/SRS trends, consider the following statements:\n1. Total Fertility Rate (TFR) of 2.1 children per woman is considered the Replacement Level of Fertility.\n2. According to NFHS-5, India\'s national TFR has fallen below replacement level to 2.0.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. NFHS-5 (2019–21) recorded India\'s TFR at 2.0 (down from 2.2 in NFHS-4), signaling demographic stabilization and an expanding working-age window.',
    conceptTag: 'Indian Society & Demography',
  },
  {
    id: 'eco_6',
    question:
      'Consider the following statements regarding Digital Public Infrastructure (DPI) highlighted in the Economic Survey:\n1. India Stack combines Aadhaar (identity), UPI (fast payments), and DigiLocker/Account Aggregator (data empowerment).\n2. ONDC (Open Network for Digital Commerce) is a closed-platform monopoly owned by NPCI.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct. Statement 2 is incorrect: ONDC is an open, interoperable protocol (Section 8 non-profit) aimed at democratizing e-commerce and preventing platform monopolies.',
    conceptTag: 'Digital Public Infrastructure (DPI)',
  },
  {
    id: 'eco_7',
    question:
      'Which of the following accurately describes the "1991 LPG Reforms" in India?\n1. Abolition of industrial licensing (Licence Raj) for most industries\n2. Devaluation of the Rupee and transition toward market-determined exchange rate\n3. Reduction of peak customs tariffs and opening sectors to FDI\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three were core pillars of the July 1991 New Economic Policy (Liberalisation, Privatisation, Globalisation) triggered by the 1991 BoP crisis.',
    conceptTag: '1991 Economic Reforms',
  },
  {
    id: 'env_4',
    question:
      'Which international site designation in India applies specifically to wetlands of international importance, with Chilika Lake and Keoladeo National Park being India\'s first two sites designated in 1981?',
    options: [
      'UNESCO Geoparks',
      'Ramsar Convention Sites',
      'IUCN Category Ia Strict Nature Reserves',
      'Important Bird Areas (IBAs)',
    ],
    correctIndex: 1,
    explanation:
      'The Ramsar Convention on Wetlands (1971, Iran) designates Wetlands of International Importance; Chilika Lake (Odisha) and Keoladeo National Park (Rajasthan) were India\'s first two Ramsar sites (1981).',
    conceptTag: 'Ramsar Wetlands',
  },
  {
    id: 'eth_3',
    question:
      'In Moral Philosophy (GS-IV), John Rawls\' "Veil of Ignorance" thought experiment argues that a just society is one designed when decision-makers:',
    options: [
      'Maximize aggregate pleasure regardless of minority suffering',
      'Do not know their own future class, caste, gender, wealth, or talents in that society',
      'Follow categorical duties exclusively derived from religious texts',
      'Prioritize state security over all individual liberties',
    ],
    correctIndex: 1,
    explanation:
      'Rawls\' Veil of Ignorance ensures fairness ("Justice as Fairness"): not knowing where you will land in society leads rational agents to protect equal basic liberties and uplift the least advantaged (Difference Principle).',
    conceptTag: 'Rawlsian Justice & Ethics',
  },
];

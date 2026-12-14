import { QuizQuestion } from '../../types/curriculum';

export const POLITY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pol_1',
    question:
      'Consider the following statements regarding the Constituent Assembly of India:\n1. It was constituted under the scheme formulated by the Cabinet Mission Plan of 1946.\n2. Its members were directly elected by the people of India on the basis of universal adult franchise.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct (Cabinet Mission Plan, May 1946). Statement 2 is incorrect because members were indirectly elected by members of the Provincial Legislative Assemblies (limited franchise) and nominated by Princely States.',
    conceptTag: 'Constituent Assembly Election',
  },
  {
    id: 'pol_2',
    question:
      'Which of the following features of the Indian Constitution were borrowed from the Government of India Act, 1935?\n1. Federal Scheme and Office of Governor\n2. Emergency Provisions and Public Service Commissions\n3. Directive Principles of State Policy (DPSP)\nSelect the correct answer using the code below:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 0,
    explanation:
      'Federal Scheme, Office of Governor, Judiciary structure, Public Service Commissions, and Emergency Provisions came largely from the GoI Act 1935. DPSPs were borrowed from the Irish Constitution.',
    conceptTag: 'Sources of Constitution',
  },
  {
    id: 'pol_3',
    question:
      'With reference to the Objectives Resolution moved by Jawaharlal Nehru on December 13, 1946, consider the following statements:\n1. It was unanimously adopted by the Constituent Assembly in January 1947.\n2. Its modified version forms the Preamble of the present Constitution of India.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. The Objectives Resolution was moved on Dec 13, 1946, unanimously adopted on Jan 22, 1947, and its core ideals shaped the Preamble.',
    conceptTag: 'Objectives Resolution & Preamble',
  },
  {
    id: 'pol_4',
    question:
      'Who among the following served as the Constitutional Advisor (Legal Advisor) to the Constituent Assembly?',
    options: ['Dr. B.R. Ambedkar', 'Sir B.N. Rau', 'Alladi Krishnaswami Ayyar', 'K.M. Munshi'],
    correctIndex: 1,
    explanation:
      'Sir Benegal Narsing Rau (B.N. Rau) was the Constitutional Advisor to the Constituent Assembly and prepared the initial draft examined by the Drafting Committee chaired by Dr. B.R. Ambedkar.',
    conceptTag: 'Constituent Assembly Structure',
  },
  {
    id: 'pol_5',
    question:
      'Regarding the Preamble of the Indian Constitution, consider the following statements:\n1. The Supreme Court in Kesavananda Bharati (1973) held that the Preamble is an integral part of the Constitution.\n2. The words "Socialist", "Secular", and "Integrity" were added by the 44th Constitutional Amendment Act, 1978.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct (reversing Berubari Union 1960). Statement 2 is incorrect because those three words were added by the 42nd Constitutional Amendment Act, 1976, not the 44th.',
    conceptTag: 'Preamble & Amendments',
  },
  {
    id: 'pol_6',
    question:
      'Under Article 12 of the Constitution of India, the term "State" includes:\n1. Government and Parliament of India\n2. Government and Legislature of each State\n3. Local authorities such as Municipalities and Panchayats\n4. Private bodies performing public functions without any state control\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 2 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Article 12 includes the Union & State executives/legislatures, local authorities, and "other authorities" (statutory/non-statutory bodies that are agencies or instrumentalities of the State). Purely private bodies without state financial/functional/administrative control are not "State" under Art. 12.',
    conceptTag: 'Article 12 Definition of State',
  },
  {
    id: 'pol_7',
    question:
      'Consider the following statements about Article 13 of the Constitution:\n1. It explicitly provides the constitutional basis for Judicial Review of pre-constitutional and post-constitutional laws.\n2. Under Article 13(4), a Constitutional Amendment passed under Article 368 is deemed a "law" and cannot abridge Fundamental Rights under any circumstances.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct. Statement 2 is incorrect: the 24th Amendment added Art. 13(4) stating Art. 13 does not apply to amendments under Art. 368; Kesavananda Bharati upheld this subject to the Basic Structure Doctrine.',
    conceptTag: 'Article 13 & Judicial Review',
  },
  {
    id: 'pol_8',
    question:
      'Which of the following Fundamental Rights are available ONLY to citizens of India and NOT to foreigners?\n1. Article 15 (Prohibition of discrimination)\n2. Article 16 (Equality of opportunity in public employment)\n3. Article 19 (Six fundamental freedoms)\n4. Article 21 (Protection of life and personal liberty)\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Articles 15, 16, 19, 29, and 30 are exclusively available to citizens. Articles 14, 20, 21, 21A, 22, 23, 24, 25, 26, 27, and 28 are available to both citizens and foreigners (except enemy aliens for Art. 22).',
    conceptTag: 'Rights Exclusive to Citizens',
  },
  {
    id: 'pol_9',
    question:
      'Under Article 19(2), the State can impose "reasonable restrictions" on Freedom of Speech and Expression on which of the following grounds?\n1. Sovereignty and integrity of India\n2. Public order and morality\n3. Contempt of court and defamation\n4. General public interest\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      '"In the interests of the general public" is a ground under Art. 19(5) & 19(6) (movement, residence, profession), NOT under Art. 19(2). Art. 19(2) specifies 8 exact grounds: sovereignty & integrity, security of state, friendly relations with foreign states, public order, decency/morality, contempt of court, defamation, and incitement to an offence.',
    conceptTag: 'Article 19(2) Reasonable Restrictions',
  },
  {
    id: 'pol_10',
    question:
      'With reference to Article 20 of the Indian Constitution, consider the following statements:\n1. Protection against ex-post-facto laws applies to both criminal laws and civil/tax liabilities.\n2. Protection against double jeopardy under Article 20(2) applies only to proceedings before a court of law or judicial tribunal, not departmental inquiries.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 1,
    explanation:
      'Statement 1 is incorrect: Art. 20(1) prohibits retrospective criminal laws only; civil liabilities or taxes can be imposed retrospectively. Statement 2 is correct: Art. 20(2) applies only to judicial prosecution and punishment, not departmental/administrative proceedings.',
    conceptTag: 'Article 20 Conviction Safeguards',
  },
  {
    id: 'pol_11',
    question:
      'In which landmark judgment did the Supreme Court rule that "Right to Privacy" is an intrinsic part of the Right to Life and Personal Liberty under Article 21?',
    options: [
      'A.K. Gopalan v. State of Madras (1950)',
      'Maneka Gandhi v. Union of India (1978)',
      'Justice K.S. Puttaswamy (Retd.) v. Union of India (2017)',
      'Navtej Singh Johar v. Union of India (2018)',
    ],
    correctIndex: 2,
    explanation:
      'A 9-judge Constitution Bench in Justice K.S. Puttaswamy v. Union of India (2017) unanimously held that Right to Privacy is a Fundamental Right protected under Article 21 and Part III.',
    conceptTag: 'Article 21 & Privacy',
  },
  {
    id: 'pol_12',
    question:
      'Consider the following pairs regarding Constitutional Writs:\n1. Habeas Corpus — "To have the body of" (against unlawful detention by public or private individuals)\n2. Mandamus — Issued against a private individual or the President of India\n3. Quo Warranto — "By what authority" (against usurpation of a public office)\nWhich of the pairs given above are correctly matched?',
    options: ['1 and 2 only', '1 and 3 only', '2 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation:
      'Mandamus cannot be issued against a private individual (unless enforcing a statutory public duty) nor against the President or State Governors. Habeas Corpus and Quo Warranto descriptions in 1 and 3 are correct.',
    conceptTag: 'Five Writs (Art. 32 & 226)',
  },
  {
    id: 'pol_13',
    question:
      'Compare the writ jurisdiction of the Supreme Court (Article 32) and High Courts (Article 226):\n1. Supreme Court can issue writs only for the enforcement of Fundamental Rights, whereas High Courts can issue writs for Fundamental Rights as well as "any other purpose" (legal rights).\n2. High Court cannot refuse to exercise its writ jurisdiction under Article 226 as it is itself a Fundamental Right.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct (High Court writ jurisdiction is wider in scope). Statement 2 is incorrect: Art. 32 is a Fundamental Right so SC cannot refuse, whereas Art. 226 is discretionary for High Courts.',
    conceptTag: 'Art. 32 vs Art. 226',
  },
  {
    id: 'pol_14',
    question:
      'Which of the following Directive Principles of State Policy (DPSPs) were added by the 42nd Constitutional Amendment Act, 1976?\n1. Article 39A: Equal justice and free legal aid to the poor\n2. Article 43A: Participation of workers in management of industries\n3. Article 48A: Protection and improvement of environment and forests\n4. Article 43B: Promotion of co-operative societies\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1, 3 and 4 only', '2 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Articles 39A, 43A, and 48A (along with Art. 39(f) modification) were added by the 42nd Amendment Act, 1976. Article 43B (co-operative societies) was added later by the 97th Constitutional Amendment Act, 2011.',
    conceptTag: 'DPSP Amendments',
  },
  {
    id: 'pol_15',
    question:
      'With reference to the Election Commission of India (Article 324), consider the following statements:\n1. The Constitution specifies a fixed term of 6 years or 65 years of age for the Chief Election Commissioner.\n2. The Chief Election Commissioner can be removed from office only in like manner and on the like grounds as a Judge of the Supreme Court.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 1,
    explanation:
      'Statement 1 is incorrect: the Constitution does NOT fix the term of ECI members; the 6-year/65-year tenure is fixed by Parliamentary law (CEC & Other ECs Act). Statement 2 is explicitly provided in the proviso to Article 324(5).',
    conceptTag: 'Election Commission (Art. 324)',
  },
  {
    id: 'pol_16',
    question:
      'Consider the following statements regarding the Presidential Electoral College under Article 54:\n1. Nominated members of both Houses of Parliament participate in the election of the President.\n2. Elected members of the Legislative Assemblies of Delhi and Puducherry participate in the election of the President.\n3. Members of State Legislative Councils do not participate in the Presidential election.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation:
      'Nominated members of Parliament and State Assemblies do NOT participate in the Presidential election (unlike the Vice-Presidential election where nominated MPs participate). Elected MLAs of NCT Delhi and Puducherry were included via the 70th Amendment Act, 1992 (J&K UT MLAs await formal Art. 54 constitutional amendment via the 132nd Amendment Bill, 2026). MLCs never participate.',
    conceptTag: 'Presidential Electoral College',
  },
  {
    id: 'pol_17',
    question:
      'Regarding the Ordinance-making power of the President (Article 123), which of the following statements is/are correct?\n1. An ordinance can be promulgated only when both Houses of Parliament are not in session, or when one House is not in session.\n2. Every ordinance must be laid before both Houses of Parliament and ceases to operate at the expiration of 6 months from the reassembly of Parliament.\nSelect the correct answer:',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct (since lawmaking requires both Houses, even if one House is in session, an ordinance can be issued). Statement 2 is incorrect: an ordinance ceases to operate at the expiration of **6 weeks** (not 6 months) from the reassembly of Parliament! Maximum life without approval is 6 months + 6 weeks.',
    conceptTag: 'Ordinance Power (Art. 123)',
  },
  {
    id: 'pol_18',
    question:
      'With reference to Money Bills under Article 110, consider the following statements:\n1. A Money Bill can be introduced in either House of Parliament with the prior recommendation of the President.\n2. The Rajya Sabha cannot amend or reject a Money Bill; it can detain it for a maximum period of 14 days.\n3. There is no provision for a Joint Sitting (Article 108) in case of a deadlock over a Money Bill.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation:
      'Statement 1 is incorrect because a Money Bill can ONLY be introduced in the Lok Sabha (never Rajya Sabha). Statements 2 and 3 are correct.',
    conceptTag: 'Money Bill (Art. 110)',
  },
  {
    id: 'pol_19',
    question:
      'Which Parliamentary Committee consists exclusively of 30 members drawn from the Lok Sabha with no representation from the Rajya Sabha?',
    options: [
      'Public Accounts Committee (PAC)',
      'Estimates Committee',
      'Committee on Public Undertakings (CoPU)',
      'Business Advisory Committee',
    ],
    correctIndex: 1,
    explanation:
      'The Estimates Committee has 30 members all drawn from the Lok Sabha. Both PAC (15 LS + 7 RS = 22) and CoPU (15 LS + 7 RS = 22) include members from both Houses.',
    conceptTag: 'Parliamentary Committees',
  },
  {
    id: 'pol_20',
    question:
      'Under the Tenth Schedule (Anti-Defection Law, added by 52nd Amendment Act 1985), a nominated member of a House becomes disqualified if they join any political party:',
    options: [
      'Immediately upon taking oath',
      'After the expiry of 3 months from the date on which they take their seat',
      'After the expiry of 6 months from the date on which they take their seat',
      'They can join a political party at any time during their tenure',
    ],
    correctIndex: 2,
    explanation:
      'A nominated member has a 6-month window from taking their seat in the House to join a political party; joining any political party after the expiry of 6 months attracts disqualification under the 10th Schedule.',
    conceptTag: 'Anti-Defection Law (10th Schedule)',
  },
  {
    id: 'pol_21',
    question:
      'Which Article of the Constitution empowers the President to seek the advisory opinion of the Supreme Court on questions of law or fact of public importance?',
    options: ['Article 131', 'Article 136', 'Article 142', 'Article 143'],
    correctIndex: 3,
    explanation:
      'Article 143 confers Advisory Jurisdiction on the Supreme Court. Art. 131 is Original Jurisdiction (Centre-State/Inter-State disputes), Art. 136 is Special Leave Petition, and Art. 142 is power to do complete justice.',
    conceptTag: 'Supreme Court Jurisdictions',
  },
  {
    id: 'pol_22',
    question:
      'With reference to the Inter-State Council (Article 263), consider the following statements:\n1. It is a permanent constitutional body established directly by the Constitution in 1950.\n2. It was established by a Presidential Order in 1990 based on the recommendation of the Sarkaria Commission.\n3. The Prime Minister is the Chairman of the Inter-State Council.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation:
      'Article 263 empowers the President to establish an Inter-State Council if public interest would be served; it was not created directly in 1950, rather set up in 1990 on the Sarkaria Commission recommendation, chaired by the PM.',
    conceptTag: 'Centre-State Relations (Art. 263)',
  },
  {
    id: 'pol_23',
    question:
      'Under the 73rd Constitutional Amendment Act (1992), which of the following provisions are COMPULSORY (mandatory) for all States?\n1. Establishing Gram Sabha in a village or group of villages\n2. Direct elections to all seats in Panchayats at village, intermediate, and district levels\n3. Reservation of not less than one-third of total seats for women\n4. Giving voting rights to MPs and MLAs in Panchayats\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '1 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Giving representation/voting rights to MPs and MLAs in Panchayats, granting financial autonomy/powers, and reservation for Backward Classes are VOLUNTARY provisions left to State Legislatures. Items 1, 2, and 3 (along with minimum 21 years age under Art. 243F(1)(a) proviso) are compulsory.',
    conceptTag: '73rd Amendment Panchayati Raj',
  },
  {
    id: 'pol_24',
    question:
      'Consider the following statements regarding Constitutional Amendment procedure under Article 368:\n1. A Constitutional Amendment Bill can be initiated only in the Lok Sabha and requires prior permission of the President.\n2. There is no provision for holding a Joint Sitting of both Houses to resolve a deadlock over a Constitutional Amendment Bill.\n3. The 24th Amendment Act (1971) made it obligatory for the President to give assent to a Constitutional Amendment Bill.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation:
      'Statement 1 is incorrect: an Art. 368 bill can be introduced in either House (even by a private member) and does NOT require prior Presidential permission. Statements 2 and 3 are correct.',
    conceptTag: 'Amendment Procedure (Art. 368)',
  },
  {
    id: 'pol_25',
    question:
      'Which Constitutional Amendment added the 11th Fundamental Duty under Article 51A(k) — "to provide opportunities for education to his child or ward between the age of six and fourteen years"?',
    options: [
      '42nd Amendment Act, 1976',
      '44th Amendment Act, 1978',
      '86th Amendment Act, 2002',
      '91st Amendment Act, 2003',
    ],
    correctIndex: 2,
    explanation:
      'The 86th Constitutional Amendment Act, 2002 inserted Article 21A (Right to Education), modified Article 45 (early childhood care below 6 years), and added the 11th Fundamental Duty under Article 51A(k).',
    conceptTag: 'Fundamental Duties (Art. 51A)',
  },
  {
    id: 'pol_26',
    question:
      'Consider the following statements about Sixth Schedule areas of the Indian Constitution:\n1. It applies to tribal areas in Assam, Meghalaya, Tripura, and Mizoram.\n2. Autonomous District Councils (ADCs) under the Sixth Schedule have legislative, executive, and limited judicial powers.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Remember the mnemonic AMTM (Assam, Meghalaya, Tripura, Mizoram) for the Sixth Schedule under Art. 244(2).',
    conceptTag: 'Fifth & Sixth Schedules',
  },
  {
    id: 'pol_27',
    question:
      'With reference to PESA Act, 1996 (Panchayats Extension to Scheduled Areas), consider the following statements:\n1. It extends Part IX of the Constitution to Fifth Schedule areas across 10 States.\n2. Under PESA, Gram Sabha consultation is mandatory before acquiring land for development projects in Scheduled Areas.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. PESA 1996 empowers Gram Sabhas in Fifth Schedule tribal areas over minor forest produce, minor minerals, money-lending regulation, and mandatory land acquisition consultation.',
    conceptTag: 'PESA Act 1996',
  },
  {
    id: 'pol_28',
    question:
      'Regarding Article 356 (President\'s Rule) and the S.R. Bommai v. Union of India (1994) judgment, which of the following was held by the Supreme Court?\n1. Presidential proclamation under Art. 356 is subject to judicial review.\n2. The State Legislative Assembly can be dissolved by the President immediately upon issuing the proclamation, even before Parliamentary approval.\nSelect the correct answer:',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'S.R. Bommai held that Art. 356 is subject to judicial review and that the State Assembly should NOT be dissolved until BOTH Houses of Parliament approve the proclamation (until then, it may only be kept under suspended animation).',
    conceptTag: 'Article 356 & Bommai Case',
  },
  {
    id: 'pol_29',
    question:
      'Which of the following bodies are Constitutional Bodies (explicitly established by an Article of the Constitution)?\n1. Finance Commission (Art. 280)\n2. National Commission for Backward Classes (Art. 338B)\n3. Central Vigilance Commission (CVC)\n4. Goods and Services Tax (GST) Council (Art. 279A)\nSelect the correct answer:',
    options: ['1, 2 and 4 only', '1 and 2 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Finance Commission (Art. 280), NCBC (Art. 338B via 102nd Amendment), and GST Council (Art. 279A via 101st Amendment) are Constitutional bodies. CVC is a Statutory body (CVC Act, 2003).',
    conceptTag: 'Constitutional vs Statutory Bodies',
  },
  {
    id: 'pol_30',
    question:
      'Under Article 75 of the Constitution, the total number of Ministers, including the Prime Minister, in the Council of Ministers shall NOT exceed:',
    options: [
      '10% of the total strength of the Lok Sabha',
      '15% of the total strength of the Lok Sabha',
      '15% of the combined strength of Lok Sabha and Rajya Sabha',
      '20% of the total strength of the Lok Sabha',
    ],
    correctIndex: 1,
    explanation:
      'Inserted by the 91st Constitutional Amendment Act, 2003: Article 75(1A) caps the Union Council of Ministers (including PM) at 15% of the total strength of the Lok Sabha.',
    conceptTag: 'Council of Ministers (91st Amendment)',
  },
];

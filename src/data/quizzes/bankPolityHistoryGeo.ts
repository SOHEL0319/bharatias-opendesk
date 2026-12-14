import { QuizQuestion } from '../../types/curriculum';

export const BANK_POLITY_HISTORY_GEO: QuizQuestion[] = [
  // +12 Indian Polity (Total Polity = 42)
  {
    id: 'b_pol_1',
    subjectCategory: 'Indian Polity',
    question:
      'With reference to the Tenth Schedule (Anti-Defection Law), who is the final deciding authority on disqualification questions arising out of defection in a State Legislative Assembly?',
    options: [
      'Governor on the advice of Election Commission',
      'Speaker of the State Legislative Assembly',
      'Chief Justice of the High Court',
      'State Election Commissioner',
    ],
    correctIndex: 1,
    explanation:
      'Under Paragraph 6 of the Tenth Schedule, the Presiding Officer (Speaker/Chairman) decides disqualification petitions, subject to judicial review (Kihoto Hollohan, 1992).',
    conceptTag: '10th Schedule Authority',
  },
  {
    id: 'b_pol_2',
    subjectCategory: 'Indian Polity',
    question:
      'Which Article of the Indian Constitution empowers Parliament to create a new All-India Service common to the Union and the States if the Rajya Sabha passes a resolution by a two-thirds majority of members present and voting?',
    options: ['Article 249', 'Article 312', 'Article 315', 'Article 320'],
    correctIndex: 1,
    explanation:
      'Article 312 grants the Rajya Sabha exclusive federal power (2/3rds present and voting) to initiate creation of new All-India Services (like Indian Judicial Service).',
    conceptTag: 'All India Services (Art. 312)',
  },
  {
    id: 'b_pol_3',
    subjectCategory: 'Indian Polity',
    question:
      'Consider the following statements regarding the Comptroller and Auditor General (CAG) of India (Article 148):\n1. CAG holds office for a term of 6 years or up to 65 years of age, whichever is earlier.\n2. CAG is eligible for further office under the Government of India or any State after ceasing to hold office.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Statement 1 is correct. Statement 2 is incorrect: Article 148(4) explicitly bars the CAG from further office under Union or State governments after retirement.',
    conceptTag: 'CAG Independence (Art. 148)',
  },
  {
    id: 'b_pol_4',
    subjectCategory: 'Indian Polity',
    question:
      'Under Article 352 (National Emergency), how long must a proclamation of National Emergency be approved by both Houses of Parliament by a special majority?',
    options: ['Within 14 days', 'Within 1 month', 'Within 2 months', 'Within 6 months'],
    correctIndex: 1,
    explanation:
      'The 44th Amendment Act (1978) reduced the approval window for National Emergency from 2 months to 1 month and mandated special majority of both Houses.',
    conceptTag: 'National Emergency (Art. 352)',
  },
  {
    id: 'b_pol_5',
    subjectCategory: 'Indian Polity',
    question:
      'Which of the following Fundamental Rights are NOT automatically suspended during a National Emergency proclaimed on the ground of "Armed Rebellion"?',
    options: [
      'Article 19 freedoms only',
      'Articles 20 and 21 only',
      'Articles 19, 20, and 21',
      'Articles 14 and 19',
    ],
    correctIndex: 2,
    explanation:
      'Under the 44th Amendment: Art. 358 suspends Art. 19 ONLY during War or External Aggression (NOT Armed Rebellion); Art. 359 bars suspension of Arts. 20 and 21 in ALL emergencies.',
    conceptTag: 'Emergency Impact on FRs',
  },
  {
    id: 'b_pol_6',
    subjectCategory: 'Indian Polity',
    question:
      'With reference to the Attorney General for India (Article 76), consider the following statements:\n1. He has the right to speak and take part in the proceedings of both Houses of Parliament.\n2. He has the right to vote in a Joint Sitting of Parliament.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 0,
    explanation:
      'Under Article 88, the Attorney General has the right to speak and participate in Parliamentary proceedings and committees, but WITHOUT the right to vote.',
    conceptTag: 'Attorney General (Art. 76 & 88)',
  },
  {
    id: 'b_pol_7',
    subjectCategory: 'Indian Polity',
    question:
      'Which Schedule of the Indian Constitution deals with the allocation of seats in the Rajya Sabha to the States and Union Territories?',
    options: ['Third Schedule', 'Fourth Schedule', 'Fifth Schedule', 'Seventh Schedule'],
    correctIndex: 1,
    explanation:
      'Fourth Schedule allocates Rajya Sabha seats. Third Schedule is Oaths/Affirmations; Fifth is Scheduled Areas; Seventh is Union/State/Concurrent Lists.',
    conceptTag: 'Schedules of Constitution',
  },
  {
    id: 'b_pol_8',
    subjectCategory: 'Indian Polity',
    question:
      'In Parliamentary terminology, what is the "Guillotine" in the context of Budget enactment?',
    options: [
      'A motion to reduce a demand for grant to Re 1',
      'Putting all remaining un-discussed Demands for Grants to vote on the last allotted day',
      'Suspending Question Hour to discuss an urgent public matter',
      'Referring a Money Bill to a Joint Parliamentary Committee',
    ],
    correctIndex: 1,
    explanation:
      'On the final day allotted for voting on Demands for Grants, the Speaker puts all remaining un-discussed demands to vote at once—known as the Guillotine.',
    conceptTag: 'Budget & Parliamentary Motions',
  },
  {
    id: 'b_pol_9',
    subjectCategory: 'Indian Polity',
    question:
      'Which Constitutional Amendment reduced the voting age from 21 years to 18 years for Lok Sabha and State Legislative Assembly elections under Article 326?',
    options: ['42nd Amendment', '52nd Amendment', '61st Amendment', '73rd Amendment'],
    correctIndex: 2,
    explanation:
      'The 61st Constitutional Amendment Act, 1988 (effective 1989) amended Article 326 to lower the voting age from 21 to 18.',
    conceptTag: '61st Amendment & Voting Age',
  },
  {
    id: 'b_pol_10',
    subjectCategory: 'Indian Polity',
    question:
      'Which of the following bodies determines the principles governing the Grants-in-Aid of the revenues of the States out of the Consolidated Fund of India?',
    options: [
      'NITI Aayog',
      'Finance Commission (Article 280)',
      'Inter-State Council (Article 263)',
      'Public Accounts Committee',
    ],
    correctIndex: 1,
    explanation:
      'Under Article 280(3)(b), the Finance Commission recommends the principles governing Grants-in-Aid to States under Article 275.',
    conceptTag: 'Finance Commission (Art. 280)',
  },
  {
    id: 'b_pol_11',
    subjectCategory: 'Indian Polity',
    question:
      'With reference to the Legislative Council (Vidhan Parishad) under Article 169, consider the following statements:\n1. Parliament can abolish or create a State Legislative Council by a simple majority if the concerned State Legislative Assembly passes a resolution by special majority.\n2. Currently, six Indian States have a bicameral legislature.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. The 6 bicameral states are UP, Bihar, Maharashtra, Karnataka, Andhra Pradesh, and Telangana; Art. 169 Parliamentary law is NOT deemed an Art. 368 amendment.',
    conceptTag: 'State Legislative Council (Art. 169)',
  },
  {
    id: 'b_pol_12',
    subjectCategory: 'Indian Polity',
    question:
      'Who among the following chairs the Zonal Councils established under the States Reorganisation Act, 1956?',
    options: [
      'Prime Minister of India',
      'Union Home Minister',
      'Chief Ministers of member states by rotation',
      'Vice-President of India',
    ],
    correctIndex: 1,
    explanation:
      'Zonal Councils are statutory bodies chaired by the Union Home Minister, with Chief Ministers acting as Vice-Chairpersons by annual rotation.',
    conceptTag: 'Zonal Councils',
  },

  // +22 History & Culture (Total History = 42)
  {
    id: 'b_his_1',
    subjectCategory: 'History & Culture',
    question:
      'Which Harappan site in Haryana is the largest Indus Valley Civilization settlement discovered in India so far?',
    options: ['Banawali', 'Rakhigarhi', 'Mitathal', 'Kunal'],
    correctIndex: 1,
    explanation:
      'Rakhigarhi (Hisar district, Haryana) is the largest IVC site in India, exceeding Mohenjo-daro in estimated extent.',
    conceptTag: 'IVC Rakhigarhi',
  },
  {
    id: 'b_his_2',
    subjectCategory: 'History & Culture',
    question:
      'In Mesopotamian cuneiform inscriptions, which name was used to refer to the Indus Valley region?',
    options: ['Dilmun', 'Magan', 'Meluhha', 'Ur'],
    correctIndex: 2,
    explanation:
      'Mesopotamian texts mention trade with Dilmun (Bahrain), Magan (Oman/Makran), and Meluhha (Indus region, famous for carnelian, lapis lazuli, timber, and peacocks).',
    conceptTag: 'IVC Mesopotamian Trade',
  },
  {
    id: 'b_his_3',
    subjectCategory: 'History & Culture',
    question:
      'Consider the following Buddhist Councils and their royal patrons:\n1. First Council (Rajagriha) — Ajatashatru\n2. Second Council (Vaishali) — Kalashoka\n3. Third Council (Pataliputra) — Ashoka\n4. Fourth Council (Kashmir) — Kanishka\nWhich of the pairs are correctly matched?',
    options: ['1 and 3 only', '2 and 4 only', '1, 2 and 3 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'All four Buddhist Councils and their patrons/venues are accurately matched (Ajatashatru, Kalashoka, Ashoka, Kanishka — mnemonic "AKAK").',
    conceptTag: 'Four Buddhist Councils',
  },
  {
    id: 'b_his_4',
    subjectCategory: 'History & Culture',
    question:
      'Which Ashokan Pillar Edict located in Nepal records Ashoka\'s visit to the birthplace of Buddha and his exemption of the village from Bali tax (and reduction of Bhaga to 1/8th)?',
    options: ['Lauriya Nandangarh', 'Rummindei (Lumbini)', 'Topra', 'Rampurva'],
    correctIndex: 1,
    explanation:
      'The Rummindei Pillar Edict at Lumbini (Nepal) confirms Buddha\'s birthplace and Ashoka\'s fiscal concessions to the village.',
    conceptTag: 'Rummindei Pillar Edict',
  },
  {
    id: 'b_his_5',
    subjectCategory: 'History & Culture',
    question:
      'With reference to ancient Indian schools of sculpture, which school used bluish-grey schist stone and showed strong Greco-Roman Hellenistic influence (curly hair, muscular drapery)?',
    options: ['Mathura School', 'Gandhara School', 'Amaravati School', 'Sarnath School'],
    correctIndex: 1,
    explanation:
      'Gandhara School (Kushana NW frontier) used grey/bluish-grey schist and blended Greco-Roman realism with Buddhist themes; Mathura used spotted red sandstone; Amaravati used white marble.',
    conceptTag: 'Gandhara vs Mathura Art',
  },
  {
    id: 'b_his_6',
    subjectCategory: 'History & Culture',
    question:
      'Who composed the Allahabad (Prayag) Prashasti inscription in Sanskrit eulogizing the conquests of Gupta Emperor Samudragupta?',
    options: ['Kalidasa', 'Harishena', 'Banabhatta', 'Ravikirti'],
    correctIndex: 1,
    explanation:
      'Harishena, Samudragupta\'s court poet and Sandhivigrahika, composed the Prayag Prashasti inscribed on an Ashokan pillar. Ravikirti composed Pulakeshin II\'s Aihole Prashasti.',
    conceptTag: 'Prayag Prashasti (Gupta)',
  },
  {
    id: 'b_his_7',
    subjectCategory: 'History & Culture',
    question:
      'Which Chola king assumed the title "Gangaikondachola" after leading a victorious expedition up to the Ganga basin and built a new capital at Gangaikondacholapuram?',
    options: ['Vijayalaya', 'Rajaraja I', 'Rajendra I', 'Kulottunga I'],
    correctIndex: 2,
    explanation:
      'Rajendra I (son of Rajaraja I) marched up to Bengal/Ganga and also launched the naval expedition against the Srivijaya empire in Southeast Asia.',
    conceptTag: 'Imperial Cholas (Rajendra I)',
  },
  {
    id: 'b_his_8',
    subjectCategory: 'History & Culture',
    question:
      'In the Delhi Sultanate, what did the term "Iqta" denote?',
    options: [
      'A hereditary religious tax imposed on merchants',
      'Assignment of land revenue of a territory to an officer (Muqti/Iqtadar) in lieu of salary and military maintenance',
      'A silver coin introduced by Iltutmish',
      'Royal workshop manufacturing silk and weapons',
    ],
    correctIndex: 1,
    explanation:
      'The Iqta system (institutionalized by Iltutmish) assigned revenue rights (not hereditary ownership) to Muqtis/Walis to maintain troops and administration; silver coin was Tanka.',
    conceptTag: 'Delhi Sultanate Iqta System',
  },
  {
    id: 'b_his_9',
    subjectCategory: 'History & Culture',
    question:
      'Who among the following medieval Bhakti saints belonged to the "Nirguna" (formless God) tradition?\n1. Kabir\n2. Guru Nanak\n3. Mirabai\n4. Surdas\nSelect the correct answer:',
    options: ['1 and 2 only', '3 and 4 only', '1, 2 and 3 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Kabir and Guru Nanak preached Nirguna Bhakti (worship of an abstract, formless divine beyond rituals). Mirabai, Surdas, and Tulsidas were Saguna Bhakti saints.',
    conceptTag: 'Nirguna vs Saguna Bhakti',
  },
  {
    id: 'b_his_10',
    subjectCategory: 'History & Culture',
    question:
      'Which Sufi order (Silsila) in India—founded by Khwaja Muinuddin Chishti at Ajmer—was famous for Sama (devotional music) and refusing state land grants?',
    options: ['Suhrawardi Silsila', 'Chishti Silsila', 'Naqshbandi Silsila', 'Qadiri Silsila'],
    correctIndex: 1,
    explanation:
      'Chishti saints (Muinuddin Chishti, Baba Farid, Nizamuddin Auliya) emphasized poverty, Sama, and detachment from royal courts, unlike Suhrawardis who accepted official posts.',
    conceptTag: 'Chishti Sufi Order',
  },
  {
    id: 'b_his_11',
    subjectCategory: 'History & Culture',
    question:
      'What was the "Mahanavami Dibba" at Vijayanagara (Hampi)?',
    options: [
      'A royal water reservoir supplying Tungabhadra canals',
      'A massive ceremonial stone platform where the king reviewed military parades and tribute during Navaratri',
      'The principal granite fortification gate on the Krishna river',
      'A Buddhist stupa converted into a Jain basadi',
    ],
    correctIndex: 1,
    explanation:
      'Located in the Royal Centre of Hampi, the Mahanavami Dibba hosted grand nine-day Dussehra/Mahanavami ceremonies displaying imperial power to Nayakas.',
    conceptTag: 'Vijayanagara Mahanavami Dibba',
  },
  {
    id: 'b_his_12',
    subjectCategory: 'History & Culture',
    question:
      'In Mughal Mansabdari administration, what did the dual ranks "Zat" and "Sawar" represent?',
    options: [
      'Zat indicated personal rank/salary; Sawar indicated the number of cavalrymen to maintain',
      'Zat indicated revenue assessment; Sawar indicated judicial jurisdiction',
      'Zat indicated naval rank; Sawar indicated artillery strength',
      'Zat indicated hereditary zamindari; Sawar indicated jagir transfer',
    ],
    correctIndex: 0,
    explanation:
      'Akbar introduced Zat (personal status and pay) and Sawar (military contingent of horsemen required).',
    conceptTag: 'Mughal Mansabdari (Zat & Sawar)',
  },
  {
    id: 'b_his_13',
    subjectCategory: 'History & Culture',
    question:
      'Who introduced the "Permanent Settlement" (Zamindari) system in Bengal, Bihar, and Orissa in 1793?',
    options: ['Warren Hastings', 'Lord Cornwallis', 'Thomas Munro', 'Holt Mackenzie'],
    correctIndex: 1,
    explanation:
      'Lord Cornwallis introduced Permanent Settlement (1793, planned with John Shore). Thomas Munro & Alexander Read pioneered Ryotwari; Holt Mackenzie & Bird introduced Mahalwari.',
    conceptTag: 'British Land Revenue Systems',
  },
  {
    id: 'b_his_14',
    subjectCategory: 'History & Culture',
    question:
      'Which 1855–56 tribal uprising in the Rajmahal Hills (Damin-i-Koh) was led by Sidhu and Kanhu Murmu against moneylenders and colonial revenue oppression?',
    options: ['Munda Ulgulan', 'Santhal Hul', 'Kol Mutiny', 'Rampa Rebellion'],
    correctIndex: 1,
    explanation:
      'Sidhu and Kanhu led the Santhal Hul (1855–56), prompting the British to create the separate Santhal Parganas district. Birsa Munda led the Ulgulan (1899–1900).',
    conceptTag: 'Santhal Hul & Tribal Uprisings',
  },
  {
    id: 'b_his_15',
    subjectCategory: 'History & Culture',
    question:
      'Consider the following statements regarding the "Ilbert Bill Controversy" (1883):\n1. It sought to allow Indian District Magistrates and Sessions Judges to try European British subjects in criminal cases.\n2. Fierce European opposition to the Bill awakened Indian nationalists to the urgency of an all-India political organization.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Introduced during Lord Ripon\'s viceroyalty, its eventual dilution catalyzed the formation of the Indian National Congress in 1885.',
    conceptTag: 'Ilbert Bill (1883)',
  },
  {
    id: 'b_his_16',
    subjectCategory: 'History & Culture',
    question:
      'Who presided over the historic 1916 Lucknow Session of the Indian National Congress that reunited the Moderates and Extremists and finalized the Lucknow Pact with the Muslim League?',
    options: [
      'Bal Gangadhar Tilak',
      'Ambica Charan Mazumdar',
      'Annie Besant',
      'Gopal Krishna Gokhale',
    ],
    correctIndex: 1,
    explanation:
      'Ambica Charan Mazumdar presided over the 1916 Lucknow Session; Tilak and Annie Besant played decisive roles in bridging the Moderate-Extremist split.',
    conceptTag: 'Lucknow Pact (1916)',
  },
  {
    id: 'b_his_17',
    subjectCategory: 'History & Culture',
    question:
      'Which iconic nationalist organization was founded by Subhas Chandra Bose in 1939 after resigning as INC President following the Tripuri crisis?',
    options: ['Hindustan Socialist Republican Association', 'All India Forward Bloc', 'Swaraj Party', 'Azad Hind Fauj'],
    correctIndex: 1,
    explanation:
      'Subhas Chandra Bose formed the Forward Bloc in May 1939 inside Congress; later in 1943 in Singapore he assumed command of the INA (Azad Hind Fauj).',
    conceptTag: 'Subhas Chandra Bose & Forward Bloc',
  },
  {
    id: 'b_his_18',
    subjectCategory: 'History & Culture',
    question:
      'What did the "Poona Pact" (September 1932) between Mahatma Gandhi and Dr. B.R. Ambedkar agree upon?',
    options: [
      'Separate electorates for Depressed Classes across British provinces',
      'Abandoning separate electorates in favour of increased reserved seats for Depressed Classes within the general Hindu electorate',
      'Immediate Dominion Status for India',
      'Joint withdrawal of the Civil Disobedience Movement',
    ],
    correctIndex: 1,
    explanation:
      'Signed in Yerwada Jail, the Poona Pact replaced Ramsay MacDonald\'s Communal Award separate electorates with 148 reserved seats (up from 71) in provincial legislatures via joint electorates.',
    conceptTag: 'Poona Pact (1932)',
  },
  {
    id: 'b_his_19',
    subjectCategory: 'History & Culture',
    question:
      'With reference to Indian Mural and Miniature Painting traditions, which school is famous for "Bani Thani" (painted by Nihal Chand under Sawant Singh)?',
    options: ['Kangra School', 'Kishangarh School', 'Bundi School', 'Basohli School'],
    correctIndex: 1,
    explanation:
      'Bani Thani, celebrated for elongated lotus eyes and arched brows, is the masterpiece of the Kishangarh school of Rajasthani miniature painting.',
    conceptTag: 'Kishangarh Miniature Painting',
  },
  {
    id: 'b_his_20',
    subjectCategory: 'History & Culture',
    question:
      'In Nagara temple architecture, what is the "Amalaka"?',
    options: [
      'The sanctum sanctorum housing the main deity',
      'The notched, fluted stone disc crowning the top of the curvilinear Shikhara',
      'The pillared assembly hall in front of the shrine',
      'The circumambulatory path around the temple',
    ],
    correctIndex: 1,
    explanation:
      'Atop the curving Nagara Shikhara sits the ribbed stone disc called Amalaka, surmounted by the Kalasha finial.',
    conceptTag: 'Nagara Temple Parts',
  },
  {
    id: 'b_his_21',
    subjectCategory: 'History & Culture',
    question:
      'Which UNESCO World Heritage Site in Karnataka showcases star-shaped (stellate) soapstone temple plans built by the Hoysala dynasty (Belur, Halebidu, Somanathapura)?',
    options: [
      'Pattadakal Group of Monuments',
      'Sacred Ensembles of the Hoysalas',
      'Hampi Monuments',
      'Badami Cave Temples',
    ],
    correctIndex: 1,
    explanation:
      'Inscribed by UNESCO in 2023, the Sacred Ensembles of the Hoysalas (Chennakeshava at Belur, Hoysaleswara at Halebidu, Keshava at Somanathapura) exemplify Vesara stellate chloritic schist art.',
    conceptTag: 'Hoysala Vesara Architecture',
  },
  {
    id: 'b_his_22',
    subjectCategory: 'History & Culture',
    question:
      'During the Quit India Movement (August 1942), which leader operated an underground Congress Radio transmitter from Bombay to keep nationalist morale alive?',
    options: ['Aruna Asaf Ali', 'Usha Mehta', 'Sucheta Kripalani', 'Sarojini Naidu'],
    correctIndex: 1,
    explanation:
      'Usha Mehta ran the Secret Congress Radio in 1942; Aruna Asaf Ali hoisted the tricolour at Gowalia Tank Maidan after senior leaders were arrested.',
    conceptTag: 'Quit India Movement (1942)',
  },

  // +22 Geography (Total Geography = 42)
  {
    id: 'b_geo_1',
    subjectCategory: 'Geography',
    question:
      'Which discontinuity separates the Earth\'s Crust from the underlying Mantle?',
    options: [
      'Gutenberg Discontinuity',
      'Mohorovičić (Moho) Discontinuity',
      'Lehmann Discontinuity',
      'Conrad Discontinuity',
    ],
    correctIndex: 1,
    explanation:
      'Moho separates Crust and Mantle; Gutenberg separates Mantle and Outer Core; Lehmann separates Liquid Outer Core and Solid Inner Core.',
    conceptTag: 'Earth Discontinuities',
  },
  {
    id: 'b_geo_2',
    subjectCategory: 'Geography',
    question:
      'Which of the following is an INTRUSIVE igneous rock body formed as a horizontal sheet parallel to sedimentary bedding planes?',
    options: ['Dyke', 'Sill', 'Batholith', 'Caldera'],
    correctIndex: 1,
    explanation:
      'A Sill is a horizontal tabular intrusion along bedding planes; a Dyke cuts vertically across rock strata; a Batholith is a huge deep-seated dome.',
    conceptTag: 'Intrusive Volcanic Landforms',
  },
  {
    id: 'b_geo_3',
    subjectCategory: 'Geography',
    question:
      'Which glacial landform is a bowl-shaped amphitheatre carved at the head of a mountain valley by alpine glacier erosion (often holding a Tarn lake after ice melts)?',
    options: ['Moraine', 'Esker', 'Cirque', 'Drumlin'],
    correctIndex: 2,
    explanation:
      'Cirque (Corrie) is a classic glacial EROSIONAL amphitheatre; Moraines, Eskers, and Drumlins are glacial DEPOSITIONAL landforms.',
    conceptTag: 'Glacial Landforms',
  },
  {
    id: 'b_geo_4',
    subjectCategory: 'Geography',
    question:
      'What are "Barchans" in desert (Aeolian) geomorphology?',
    options: [
      'Crescent-shaped sand dunes with horns pointing downwind',
      'Deep dry desert canyons carved by flash floods',
      'Salt-encrusted dry lake beds (Playas)',
      'Mushroom-shaped wind-eroded rock pillars',
    ],
    correctIndex: 0,
    explanation:
      'Barchans are crescentic dunes where wind direction is constant and sand supply is moderate; Seif dunes are longitudinal.',
    conceptTag: 'Aeolian Desert Landforms',
  },
  {
    id: 'b_geo_5',
    subjectCategory: 'Geography',
    question:
      'Why is the Tropopause noticeably higher (~16–18 km) over the Equator than over the Poles (~8–10 km)?',
    options: [
      'Stronger Coriolis force at the Equator',
      'Intense thermal convection currents carrying heat upward at the Equator',
      'Higher ozone concentration at the Equator',
      'Lower gravitational pull at the Poles',
    ],
    correctIndex: 1,
    explanation:
      'Strong tropical solar heating drives vigorous vertical convection currents, pushing the tropopause to ~18 km over the Equator.',
    conceptTag: 'Tropopause Height Variation',
  },
  {
    id: 'b_geo_6',
    subjectCategory: 'Geography',
    question:
      'Which surface has the highest "Albedo" (percentage of incoming solar radiation reflected back to space)?',
    options: ['Tropical Evergreen Forest', 'Dark Ocean Water', 'Fresh Snow / Ice Sheet', 'Black Cotton Soil'],
    correctIndex: 2,
    explanation:
      'Fresh snow reflects ~80–90% of incoming short-wave solar radiation (highest albedo), creating positive ice-albedo feedback when polar ice melts.',
    conceptTag: 'Albedo & Heat Budget',
  },
  {
    id: 'b_geo_7',
    subjectCategory: 'Geography',
    question:
      'Where are the "Horse Latitudes" (calm, dry, descending air belts hosting major hot deserts like the Sahara and Thar) located?',
    options: [
      'At the Equator (0°–5°)',
      'Sub-Tropical High Pressure Belts (~30° N and 30° S)',
      'Sub-Polar Low Pressure Belts (~60° N and 60° S)',
      'Polar High Belts (90°)',
    ],
    correctIndex: 1,
    explanation:
      'Descending Hadley cell air around 30° N/S warms adiabatically, suppresses cloud formation, and creates Sub-Tropical High belts (Horse Latitudes).',
    conceptTag: 'Global Pressure Belts',
  },
  {
    id: 'b_geo_8',
    subjectCategory: 'Geography',
    question:
      'Which local wind is a warm, dry downslope wind descending the eastern slopes of the Rocky Mountains (known as "Snow Eater")?',
    options: ['Mistral', 'Chinook', 'Bora', 'Loo'],
    correctIndex: 1,
    explanation:
      'Chinook (Rockies) and Foehn (Alps) are warm dry katabatic winds; Mistral and Bora are cold European winds.',
    conceptTag: 'Local Winds',
  },
  {
    id: 'b_geo_9',
    subjectCategory: 'Geography',
    question:
      'Why does Ocean Salinity tend to be highest around 20°–30° N/S (Sub-Tropical Highs) rather than directly at the Equator?',
    options: [
      'Equatorial oceans receive zero river discharge',
      'Sub-tropics combine high evaporation with low rainfall, whereas the Equator has heavy daily convectional rainfall diluting surface waters',
      'Sub-tropical seas lack ocean currents',
      'Polar ice melt reaches only the Equator',
    ],
    correctIndex: 1,
    explanation:
      'At the Equator, heavy daily rain and cloudiness lower salinity (~34–35 ppt), whereas clear skies and dry winds in the sub-tropics drive intense evaporation (~37 ppt).',
    conceptTag: 'Ocean Salinity Distribution',
  },
  {
    id: 'b_geo_10',
    subjectCategory: 'Geography',
    question:
      'Compare "Spring Tides" and "Neap Tides":\n1. Spring tides occur during Full Moon and New Moon when Sun, Moon, and Earth are collinear (syzygy).\n2. Neap tides occur during Quarter Moon phases when Sun and Moon are at right angles to Earth.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Spring tides exhibit the maximum tidal range; Neap tides (every ~7 days apart) have the smallest tidal range.',
    conceptTag: 'Spring vs Neap Tides',
  },
  {
    id: 'b_geo_11',
    subjectCategory: 'Geography',
    question:
      'In the Northern Plains of India, which narrow pebble-studded belt running along the Shiwalik foothills causes small mountain streams to disappear underground due to high porosity?',
    options: ['Terai', 'Bhabar', 'Khadar', 'Bhangar'],
    correctIndex: 1,
    explanation:
      'From foothills outward: Bhabar (coarse pebbles, streams sink) → Terai (marshy belt where streams re-emerge) → Bhangar (old alluvium) → Khadar (fertile new flood alluvium).',
    conceptTag: 'Bhabar & Terai Plains',
  },
  {
    id: 'b_geo_12',
    subjectCategory: 'Geography',
    question:
      'What are the "Karewas" of the Kashmir Valley famous for?',
    options: [
      'Volcanic basaltic lava flows yielding black cotton soil',
      'Glacio-fluvial lacustrine deposits ideal for Saffron (Zafran) cultivation',
      'Tidal mangrove swamps along the Arabian Sea',
      'Karst limestone caves in Meghalaya',
    ],
    correctIndex: 1,
    explanation:
      'Karewas are thick unconsolidated glacial/lacustrine clay deposits in Kashmir Valley (Pampore), globally renowned for GI-tagged Kashmiri Saffron.',
    conceptTag: 'Kashmir Karewas',
  },
  {
    id: 'b_geo_13',
    subjectCategory: 'Geography',
    question:
      'Which strait/channel separates the Andaman Islands from the Nicobar Islands?',
    options: ['8° Channel', '9° Channel', '10° Channel', 'Duncan Passage'],
    correctIndex: 2,
    explanation:
      '10° Channel separates Little Andaman from Car Nicobar. 9° Channel separates Minicoy from Lakshadweep; 8° Channel separates Minicoy from Maldives.',
    conceptTag: 'Indian Island Channels',
  },
  {
    id: 'b_geo_14',
    subjectCategory: 'Geography',
    question:
      'Arrange the "Panch Prayag" river confluences in Uttarakhand in North-to-South order along the Alaknanda:\n1. Devprayag\n2. Vishnuprayag\n3. Rudraprayag\n4. Karnaprayag\nSelect the correct sequence:',
    options: ['2 - 4 - 3 - 1', '2 - 3 - 4 - 1', '4 - 2 - 3 - 1', '1 - 3 - 4 - 2'],
    correctIndex: 0,
    explanation:
      'North to South: Vishnuprayag (Dhauliganga) → Nandaprayag (Nandakini) → Karnaprayag (Pindar) → Rudraprayag (Mandakini) → Devprayag (Bhagirathi = Ganga).',
    conceptTag: 'Panch Prayag Confluence Order',
  },
  {
    id: 'b_geo_15',
    subjectCategory: 'Geography',
    question:
      'Which Peninsular river originates in the Brahmagiri Hills of Kodagu (Karnataka) and receives rainfall from BOTH the Southwest Monsoon (upper catchment) and Northeast Monsoon (lower Tamil Nadu catchment), giving it a nearly perennial regime?',
    options: ['Godavari', 'Krishna', 'Cauvery', 'Mahanadi'],
    correctIndex: 2,
    explanation:
      'Cauvery receives summer rain in Karnataka/Kerala and autumn-winter NE monsoon rain in Tamil Nadu, sustaining steady year-round flows.',
    conceptTag: 'Cauvery River Regime',
  },
  {
    id: 'b_geo_16',
    subjectCategory: 'Geography',
    question:
      'In India, which forest type covers the largest geographical share of total forest area and hosts commercially valuable species like Teak, Sal, Shisham, and Sandalwood?',
    options: [
      'Tropical Evergreen Forests',
      'Tropical Deciduous (Monsoon) Forests',
      'Montane Wet Temperate Forests',
      'Littoral and Swamp Forests',
    ],
    correctIndex: 1,
    explanation:
      'Tropical Deciduous (Moist & Dry) Forests—receiving 70–200 cm rainfall—are the most widespread forests in India.',
    conceptTag: 'Indian Forest Types',
  },
  {
    id: 'b_geo_17',
    subjectCategory: 'Geography',
    question:
      'Which Indian state has the longest mainland coastline (~1,600 km) and is home to the world\'s only wild population of Asiatic Lions?',
    options: ['Maharashtra', 'Tamil Nadu', 'Gujarat', 'Andhra Pradesh'],
    correctIndex: 2,
    explanation:
      'Gujarat has the longest state coastline (~1,600 km) and hosts Gir National Park, the sole natural habitat of the Asiatic Lion.',
    conceptTag: 'Indian Coastlines & Gir',
  },
  {
    id: 'b_geo_18',
    subjectCategory: 'Geography',
    question:
      'What are "Western Disturbances" in Indian Climatology?',
    options: [
      'Tropical cyclones originating in the Bay of Bengal during May',
      'Extra-tropical storms originating over the Mediterranean/Caspian region bringing winter rain to NW India and Himalayan snow',
      'Strong dry summer winds blowing over the Indo-Gangetic plain',
      'Oceanic upwelling events off the Kerala coast',
    ],
    correctIndex: 1,
    explanation:
      'Carried eastward by the Sub-Tropical Westerly Jet stream in winter, Western Disturbances provide crucial moisture for Rabi wheat crops across Punjab, Haryana, and UP.',
    conceptTag: 'Western Disturbances',
  },
  {
    id: 'b_geo_19',
    subjectCategory: 'Geography',
    question:
      'Which of the following Indian States does the Tropic of Cancer (23.5° N) pass through?\n1. Gujarat and Rajasthan\n2. Madhya Pradesh and Chhattisgarh\n3. Jharkhand and West Bengal\n4. Tripura and Mizoram\nSelect the correct answer:',
    options: ['1, 2 and 3 only', '2, 3 and 4 only', '1 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'Tropic of Cancer passes through all 8 Indian States: Gujarat, Rajasthan, MP, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.',
    conceptTag: 'Tropic of Cancer States',
  },
  {
    id: 'b_geo_20',
    subjectCategory: 'Geography',
    question:
      'Which strategic sea lane between Malaysia and Indonesia carries over 30% of global maritime trade and links the Indian Ocean to the South China Sea?',
    options: ['Strait of Hormuz', 'Strait of Malacca', 'Bab-el-Mandeb', 'Bering Strait'],
    correctIndex: 1,
    explanation:
      'The Strait of Malacca (adjacent to India\'s Andaman & Nicobar Command) is the primary maritime bottleneck between the Indian and Pacific Oceans.',
    conceptTag: 'Strait of Malacca',
  },
  {
    id: 'b_geo_21',
    subjectCategory: 'Geography',
    question:
      'Which of the following plateaus is known as the "Ruhr of India" due to rich deposits of coal, iron ore, and mica drained by the Damodar and Subarnarekha rivers?',
    options: ['Malwa Plateau', 'Chota Nagpur Plateau', 'Bundelkhand Plateau', 'Meghalaya Plateau'],
    correctIndex: 1,
    explanation:
      'Chota Nagpur Plateau (Jharkhand and adjoining Odisha/WB/Chhattisgarh) is India\'s premier mineral-industrial heartland.',
    conceptTag: 'Chota Nagpur Mineral Belt',
  },
  {
    id: 'b_geo_22',
    subjectCategory: 'Geography',
    question:
      'Why does the Sahara/Atacama/Namib desert belt lie predominantly along the WESTERN margins of continents in the 15°–30° latitude zone?',
    options: [
      'Warm ocean currents intensify evaporation onshore',
      'Trade winds blow offshore (east-to-west) and cold eastern-boundary ocean currents stabilize coastal air, suppressing rainfall',
      'High mountain barriers block polar easterlies',
      'Excessive monsoon rainfall washes away topsoil',
    ],
    correctIndex: 1,
    explanation:
      'Offshore Trade Winds plus Cold Currents (Canary, Humboldt/Peru, Benguela) chill lower air layers, creating strong atmospheric stability and hyper-arid coastal deserts.',
    conceptTag: 'Cold Currents & Western Deserts',
  },
];

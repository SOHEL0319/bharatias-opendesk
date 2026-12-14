import { QuizQuestion } from '../../types/curriculum';

export const GEOGRAPHY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'geo_1',
    question:
      'With reference to seismic waves and Earth\'s interior, consider the following statements:\n1. Primary (P) waves can travel through solid, liquid, and gaseous materials.\n2. Secondary (S) waves cannot travel through liquids, which helped establish that the Earth\'s outer core is liquid.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. P-waves are longitudinal compressional waves passing through all mediums, whereas S-waves are transverse shear waves blocked by the liquid outer core (creating an S-wave shadow zone beyond 105°).',
    conceptTag: 'Seismic Waves & Earth Interior',
  },
  {
    id: 'geo_2',
    question:
      'Which of the following were evidences cited by Alfred Wegener in support of his Continental Drift Theory?\n1. Jigsaw fit of the shorelines of Africa and South America\n2. Placer deposits of gold along the Ghana coast lacking source rocks locally\n3. Tillite (sedimentary rock formed out of deposits of glaciers) across Gondwana continents\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three (jigsaw matching, placer gold deposits of Ghana linked to Brazil plateau, Gondwana tillite, identical fossils like Mesosaurus) are classic evidences of Wegener\'s Continental Drift Theory.',
    conceptTag: 'Continental Drift Theory',
  },
  {
    id: 'geo_3',
    question:
      'Consider the following statements about Plate Tectonics and Volcanism:\n1. Mid-oceanic ridges represent divergent plate boundaries where new oceanic crust is formed.\n2. The Deccan Traps of Peninsular India were formed by basaltic fissure eruptions as the Indian plate passed over the Reunion hotspot.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Seafloor spreading occurs at divergent mid-oceanic ridges, and the Deccan Traps represent Cretaceous-Paleogene flood basalt eruptions from the Reunion mantle plume.',
    conceptTag: 'Plate Tectonics & Volcanism',
  },
  {
    id: 'geo_4',
    question:
      'Which of the following landforms are erosional landforms produced by Karst (groundwater/limestone) topography?\n1. Sinkholes and Doline\n2. Uvalas and Lapies\n3. Stalactites and Stalagmites\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 0,
    explanation:
      'Sinkholes, swallow holes, dolines, uvalas, and lapies are EROSIONAL landforms in Karst topography. Stalactites, stalagmites, and pillars are DEPOSITIONAL landforms inside limestone caves.',
    conceptTag: 'Geomorphic Landforms (Karst)',
  },
  {
    id: 'geo_5',
    question:
      'Regarding the structure of the Atmosphere, consider the following statements:\n1. In the Troposphere, temperature decreases with increasing height at the normal lapse rate of about 6.5°C per 1000 m.\n2. The Stratosphere contains the Ozone layer and is largely free from weather phenomena, making it ideal for jet aircraft flight.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Almost all weather phenomena occur in the Troposphere, while the Stratosphere hosts the ozone layer (causing temperature to rise with altitude there).',
    conceptTag: 'Atmosphere Structure',
  },
  {
    id: 'geo_6',
    question:
      'Which of the following conditions are ideal for the formation of a strong "Temperature Inversion" near the Earth\'s surface?\n1. Long winter night\n2. Clear cloudless sky\n3. Calm and stable air (no vertical mixing)\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'Long winter nights, clear skies (allowing rapid terrestrial radiation cooling), and calm stable air (preventing mixing of lower cold air with warmer air aloft) create classic surface radiation inversion.',
    conceptTag: 'Temperature Inversion',
  },
  {
    id: 'geo_7',
    question:
      'Compare Tropical Cyclones and Temperate (Extra-Tropical) Cyclones:\n1. Tropical cyclones originate only over warm seas (≥ 27°C) and dissipate quickly on reaching land due to cut-off of moisture supply.\n2. Temperate cyclones have well-defined warm and cold fronts and move from west to east under the influence of Westerlies.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Tropical cyclones derive energy from latent heat of condensation over warm oceans and lack fronts; temperate cyclones are frontal systems steered by Westerlies.',
    conceptTag: 'Tropical vs Temperate Cyclones',
  },
  {
    id: 'geo_8',
    question:
      'With reference to El Niño and Indian Monsoon, consider the following statements:\n1. El Niño is characterized by anomalous warming of the eastern and central equatorial Pacific Ocean near Peru.\n2. A strong El Niño generally weakens the Walker Circulation and is frequently associated with deficient monsoon rainfall in India.\n3. A positive Indian Ocean Dipole (IOD) can partially offset the negative impact of El Niño on Indian monsoon.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 3,
    explanation:
      'All three statements are correct. Positive IOD (warmer western Indian Ocean near East Africa/Arabian Sea than eastern Indian Ocean) enhances moisture flow toward the Indian subcontinent.',
    conceptTag: 'El Nino & IOD',
  },
  {
    id: 'geo_9',
    question:
      'Which of the following pairs of Ocean Currents and their nature are correctly matched?\n1. Kuroshio Current — Warm current (North Pacific)\n2. Humboldt (Peru) Current — Cold current (South Pacific)\n3. Agulhas Current — Cold current (Indian Ocean)\n4. Labrador Current — Cold current (North Atlantic)\nSelect the correct answer:',
    options: ['1, 2 and 4 only', '1 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Agulhas Current (along the southeast coast of Africa in the Indian Ocean) is a WARM current, not cold. Kuroshio (warm), Humboldt (cold), and Labrador (cold) are correctly matched.',
    conceptTag: 'Ocean Currents',
  },
  {
    id: 'geo_10',
    question:
      'Arrange the following Himalayan Mountain Ranges in their correct North-to-South order:\n1. Pir Panjal Range\n2. Karakoram Range\n3. Zanskar Range\n4. Ladakh Range\nSelect the correct sequence:',
    options: ['2 - 4 - 3 - 1', '2 - 3 - 4 - 1', '4 - 2 - 3 - 1', '1 - 3 - 4 - 2'],
    correctIndex: 0,
    explanation:
      'From North to South: Karakoram → Ladakh → Zanskar → Pir Panjal (Lesser Himalaya) → Shiwaliks. Mnemonic: "KaLa ZaPir".',
    conceptTag: 'Himalayan Ranges Order',
  },
  {
    id: 'geo_11',
    question:
      'Consider the following pairs of Mountain Passes and the States/UTs they are located in:\n1. Zoji La — Ladakh (connecting Srinagar to Leh)\n2. Nathu La — Sikkim\n3. Bomdi La — Arunachal Pradesh\n4. Shipki La — Uttarakhand\nWhich of the pairs are correctly matched?',
    options: ['1, 2 and 3 only', '1 and 4 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 0,
    explanation:
      'Shipki La (through which the Sutlej River enters India) is in HIMACHAL PRADESH, not Uttarakhand. Zoji La, Nathu La, and Bomdi La are correctly matched.',
    conceptTag: 'Indian Mountain Passes',
  },
  {
    id: 'geo_12',
    question:
      'With reference to the Indus River System (Indus Waters Treaty, 1960), which three rivers are "Eastern Rivers" whose waters are allocated to India for unrestricted use?',
    options: [
      'Indus, Jhelum, Chenab',
      'Ravi, Beas, Sutlej',
      'Jhelum, Chenab, Ravi',
      'Chenab, Beas, Sutlej',
    ],
    correctIndex: 1,
    explanation:
      'Under the Indus Waters Treaty (1960), the three Eastern Rivers — Ravi, Beas, and Sutlej — are allocated to India, while the three Western Rivers — Indus, Jhelum, and Chenab — are allocated to Pakistan (with specific non-consumptive/run-of-the-river rights for India).',
    conceptTag: 'Indus Drainage System',
  },
  {
    id: 'geo_13',
    question:
      'Which of the following are RIGHT-BANK tributaries of the Ganga River?\n1. Yamuna\n2. Son\n3. Gomti\n4. Kosi\nSelect the correct answer:',
    options: ['1 and 2 only', '1, 2 and 3 only', '3 and 4 only', '1 and 4 only'],
    correctIndex: 0,
    explanation:
      'Yamuna and Son (plus Punpun/Damodar via Hooghly) are right-bank tributaries of the Ganga. Gomti (plains origin at Pilibhit Gomat Taal), Ghaghara, Gandak, and Kosi (Himalayan origin) are left-bank tributaries.',
    conceptTag: 'Ganga Tributaries',
  },
  {
    id: 'geo_14',
    question:
      'Which of the following Peninsular rivers flow WESTWARD into the Arabian Sea through rift valleys?\n1. Narmada\n2. Tapi\n3. Godavari\n4. Mahanadi\nSelect the correct answer:',
    options: ['1 and 2 only', '2 and 3 only', '1, 2 and 4 only', '3 and 4 only'],
    correctIndex: 0,
    explanation:
      'Narmada (between Vindhya and Satpura) and Tapi (between Satpura and Ajanta) flow westward through rift valleys into the Gulf of Khambhat (Arabian Sea), forming estuaries rather than deltas.',
    conceptTag: 'Peninsular Drainage',
  },
  {
    id: 'geo_15',
    question:
      'Regarding Indian Monsoon dynamics, consider the following statements:\n1. During summer, the Inter-Tropical Convergence Zone (ITCZ) shifts northward to about 20°N–25°N latitude over the Gangetic plain (Monsoon Trough).\n2. Tamil Nadu coast receives maximum rainfall during October–December from the North-East (Retreating) Monsoon.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Tamil Nadu lies in the rain-shadow region of the Western Ghats during the SW monsoon, and receives over 50% of its annual rainfall during the NE retreating monsoon picking up moisture over the Bay of Bengal.',
    conceptTag: 'Indian Monsoon Mechanism',
  },
  {
    id: 'geo_16',
    question:
      'Which soil type in India is known as "Regur" soil, is rich in clay, develops deep cracks in dry season ("self-ploughing"), and is ideal for cotton cultivation?',
    options: ['Alluvial Soil', 'Black Soil', 'Laterite Soil', 'Red and Yellow Soil'],
    correctIndex: 1,
    explanation:
      'Black (Regur) soil, derived mainly from Deccan Trap basaltic lava, retains moisture well, swells when wet and shrinks with deep cracks when dry ("self-ploughing"), and excels for cotton.',
    conceptTag: 'Soils of India',
  },
  {
    id: 'geo_17',
    question:
      'Consider the following statements about Laterite Soils in India:\n1. They develop in areas with high temperature and heavy rainfall with alternate wet and dry periods.\n2. Intense leaching washes away lime and silica, leaving behind iron oxide and aluminium compounds.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. Laterite soils are typical of Western Ghats, Eastern Ghats, Rajmahal Hills, and Meghalaya plateau; suitable for cashew, tea, and coffee with proper manuring.',
    conceptTag: 'Laterite Soil Leaching',
  },
  {
    id: 'geo_18',
    question:
      'Which of the following Biosphere Reserves in India is/are included in UNESCO\'s World Network of Biosphere Reserves (MAB Programme)?\n1. Nilgiri\n2. Sundarbans\n3. Nanda Devi\n4. Nokrek\nSelect the correct answer:',
    options: ['1 and 2 only', '1, 2 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'India has 18 nationally notified Biosphere Reserves, of which 13 (Nilgiri, Gulf of Mannar, Sundarbans, Nanda Devi, Nokrek, Pachmarhi, Similipal, Achanakmar-Amarkantak, Great Nicobar, Agasthyamalai, Khangchendzonga, Panna [2020], and Cold Desert [Sept 2025]) are part of UNESCO\'s MAB World Network.',
    conceptTag: 'Biosphere Reserves & UNESCO MAB',
  },
  {
    id: 'geo_19',
    question:
      'Under the Disaster Management Act, 2005, who serves as the ex-officio Chairperson of the National Disaster Management Authority (NDMA)?',
    options: [
      'Union Home Minister',
      'Prime Minister of India',
      'Cabinet Secretary',
      'Union Minister of Environment, Forest and Climate Change',
    ],
    correctIndex: 1,
    explanation:
      'Under the Disaster Management Act 2005, the Prime Minister is the ex-officio Chairperson of NDMA, Chief Ministers chair SDMAs, and District Collectors/Magistrates chair DDMAs.',
    conceptTag: 'NDMA & Disaster Management',
  },
  {
    id: 'geo_20',
    question:
      'Which strategic maritime chokepoint connects the Persian Gulf with the Gulf of Oman and carries roughly one-fifth of global petroleum liquids trade?',
    options: ['Strait of Malacca', 'Bab-el-Mandeb', 'Strait of Hormuz', 'Strait of Bosporus'],
    correctIndex: 2,
    explanation:
      'The Strait of Hormuz (between Iran and Oman/UAE) links the Persian Gulf to the Gulf of Oman and Arabian Sea. Bab-el-Mandeb links the Red Sea to the Gulf of Aden.',
    conceptTag: 'Maritime Chokepoints',
  },
];

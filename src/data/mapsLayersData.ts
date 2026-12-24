export interface RiverTributary {
  name: string;
  bank: 'left' | 'right';
  origin: string;
  confluence: string;
  coords: [number, number][];
}

export interface PhysicalRiver {
  id: string;
  name: string;
  basin: 'Himalayan' | 'Peninsular';
  origin: string;
  tributaries: RiverTributary[];
  damsProjects: string;
  svgPath: string;
  labelX: number;
  labelY: number;
}

export interface MountainPassFeature {
  id: string;
  name: string;
  kind: 'Mountain Range' | 'Strategic Pass' | 'Plateau';
  location: string;
  significance: string;
  x: number;
  y: number;
  path?: string;
}

export interface ProtectedAreaPin {
  id: string;
  name: string;
  category: 'National Park' | 'Tiger Reserve' | 'Biosphere Reserve' | 'Ramsar Wetland';
  state: string;
  flagshipSpecies: string;
  iucnStatus: string;
  unescoMab?: boolean;
  x: number;
  y: number;
}

export interface WorldCountryProfile {
  id: string;
  name: string;
  region: string;
  capital: string;
  currency: string;
  headOfStateOrPM: string;
  lastUpdated?: string;
  subNationalStates?: { name: string; capital: string; leader: string }[];
  indiaBilateral: {
    tradeAndEconomy: string;
    defenseExercises: string;
    groupings: string[];
    strategicNote: string;
  };
  x: number;
  y: number;
  svgPath: string;
}

export interface MaritimeChokepoint {
  id: string;
  name: string;
  kind: 'Maritime Chokepoint' | 'Strategic Corridor / Port';
  connects: string;
  strategicImportance: string;
  x: number;
  y: number;
  corridorPath?: string;
}

export interface HistoricalSitePin {
  id: string;
  name: string;
  role: string;
  archaeologyOrEvent: string;
  x: number;
  y: number;
}

export interface HistoricalEraConfig {
  id:
    | 'historical-ivc'
    | 'historical-maurya'
    | 'historical-satavahana-chola'
    | 'historical-gupta'
    | 'historical-kakatiya'
    | 'historical-mughal'
    | 'historical-maratha-vijayanagara'
    | 'historical-freedom';
  eraNumber: number;
  title: string;
  period: string;
  capital: string;
  summary: string;
  routePaths: { label: string; d: string; color: string }[];
  sites: HistoricalSitePin[];
}

export const INDIA_RIVERS: PhysicalRiver[] = [
  {
    id: 'indus',
    name: 'Indus & Tributary Basin',
    basin: 'Himalayan',
    origin: 'Bokhar Chu Glacier (near Lake Mansarovar, Tibet)',
    tributaries: [
      {
        name: 'Zanskar',
        bank: 'left',
        origin: 'Zanskar Range / Padum (Doda & Tsarap confluence, Ladakh)',
        confluence: 'Nimu (near Leh, Ladakh)',
        coords: [[33.5, 76.9], [33.85, 77.2], [34.17, 77.33]],
      },
      {
        name: 'Jhelum',
        bank: 'left',
        origin: 'Verinag Spring (Pir Panjal foothills, Kashmir)',
        confluence: 'Trimmu (joins Chenab, Punjab)',
        coords: [[33.54, 75.25], [34.08, 74.79], [34.22, 74.35], [33.15, 73.7], [31.95, 72.4], [31.17, 72.14]],
      },
      {
        name: 'Chenab',
        bank: 'left',
        origin: 'Bara Lacha La (Chandra & Bhaga, Lahaul, HP)',
        confluence: 'Mithankot / Panjnad (Indus)',
        coords: [[32.72, 77.42], [33.25, 75.95], [32.92, 74.88], [32.15, 73.65], [31.17, 72.14], [29.35, 71.05], [28.95, 70.48]],
      },
      {
        name: 'Ravi',
        bank: 'left',
        origin: 'Rohtang Pass / Kullu Hills (Himachal Pradesh)',
        confluence: 'Sarai Sidhu (joins Chenab)',
        coords: [[32.35, 77.05], [32.55, 76.12], [32.35, 75.4], [31.58, 74.3], [30.65, 72.3], [30.58, 71.82]],
      },
      {
        name: 'Beas',
        bank: 'left',
        origin: 'Beas Kund near Rohtang Pass (HP)',
        confluence: 'Harike Pattan (joins Sutlej, Punjab)',
        coords: [[32.35, 77.15], [31.95, 77.11], [31.7, 76.93], [31.98, 75.95], [31.16, 74.98]],
      },
      {
        name: 'Sutlej',
        bank: 'left',
        origin: 'Rakas Tal near Mansarovar (enters India via Shipki La)',
        confluence: 'Panjnad / Mithankot (Indus)',
        coords: [[31.42, 81.2], [31.82, 78.72], [31.38, 77.65], [31.02, 76.5], [31.16, 74.98], [30.25, 73.4], [29.35, 71.05]],
      },
      {
        name: 'Shyok',
        bank: 'right',
        origin: 'Rimo Glacier (Siachen tongue, Karakoram)',
        confluence: 'Keris near Skardu (Baltistan)',
        coords: [[35.35, 77.7], [34.65, 77.6], [34.72, 76.95], [35.2, 75.92]],
      },
      {
        name: 'Nubra',
        bank: 'right',
        origin: 'Siachen Glacier snout (Karakoram)',
        confluence: 'Diskit / Nubra Valley (joins Shyok)',
        coords: [[35.2, 77.15], [34.85, 77.45], [34.58, 77.58]],
      },
      {
        name: 'Hunza',
        bank: 'right',
        origin: 'Kilik & Mintaka Passes (Pamir–Karakoram)',
        confluence: 'Gilgit–Jaglot (joins Gilgit → Indus)',
        coords: [[36.85, 74.85], [36.32, 74.66], [35.92, 74.37], [35.75, 74.62]],
      },
    ],
    damsProjects: 'Bhakra-Nangal (Sutlej), Pong (Beas), Baglihar/Salal/Dulhasti (Chenab), Kishanganga (Jhelum)',
    svgPath: 'M260,65 Q200,55 150,75 Q115,115 95,180',
    labelX: 145,
    labelY: 92,
  },
  {
    id: 'ganga',
    name: 'Ganga System (Bhagirathi + Alaknanda)',
    basin: 'Himalayan',
    origin: 'Gangotri Glacier (Gaumukh) & Satopanth Glacier; confluence at Devprayag',
    tributaries: [
      {
        name: 'Ramganga',
        bank: 'left',
        origin: 'Doodhatoli Hills (Garhwal; flows through Jim Corbett NP)',
        confluence: 'Kannauj, Uttar Pradesh',
        coords: [[30.05, 79.05], [29.53, 78.77], [28.82, 78.78], [27.9, 79.55], [27.05, 79.95]],
      },
      {
        name: 'Gomti',
        bank: 'left',
        origin: 'Gomat Taal / Fulhar Jheel (Pilibhit, UP — plain-fed)',
        confluence: 'Saidpur near Ghazipur, UP',
        coords: [[28.62, 80.1], [27.7, 80.68], [26.85, 80.94], [26.25, 82.07], [25.51, 83.21]],
      },
      {
        name: 'Ghaghara',
        bank: 'left',
        origin: 'Mapchachungo Glacier (Tibet; Karnali in Nepal)',
        confluence: 'Chhapra / Revelganj, Bihar',
        coords: [[30.25, 81.25], [28.85, 81.28], [27.55, 81.6], [26.8, 82.2], [26.25, 83.7], [25.78, 84.65]],
      },
      {
        name: 'Gandak',
        bank: 'left',
        origin: 'Nhubine Himal Glacier (Mustang, Nepal Himalayas)',
        confluence: 'Sonpur / Hajipur near Patna, Bihar',
        coords: [[28.9, 83.85], [27.45, 83.92], [26.75, 84.5], [26.15, 85.05], [25.68, 85.18]],
      },
      {
        name: 'Kosi',
        bank: 'left',
        origin: 'Sapta Kosi / Gosainthan massif (Nepal–Tibet)',
        confluence: 'Kursela near Bhagalpur, Bihar',
        coords: [[27.8, 86.2], [26.85, 87.15], [26.15, 86.95], [25.41, 87.25]],
      },
      {
        name: 'Mahananda',
        bank: 'left',
        origin: 'Mahaldiram Hills near Kurseong (Darjeeling, WB)',
        confluence: 'Godagiri (Bengal–Bangladesh reach)',
        coords: [[26.88, 88.28], [26.35, 88.1], [25.6, 87.95], [24.85, 88.15], [24.46, 88.32]],
      },
      {
        name: 'Yamuna',
        bank: 'right',
        origin: 'Yamunotri Glacier (Bandarpunch massif, Uttarakhand)',
        confluence: 'Triveni Sangam, Prayagraj (UP)',
        coords: [[31.01, 78.46], [29.95, 77.25], [28.65, 77.24], [27.18, 78.02], [26.45, 79.22], [25.43, 81.88]],
      },
      {
        name: 'Son',
        bank: 'right',
        origin: 'Amarkantak Plateau (MP, near Narmada origin)',
        confluence: 'Koilwar / Maner near Patna, Bihar',
        coords: [[22.75, 81.75], [23.6, 81.45], [24.45, 82.6], [24.85, 84.15], [25.64, 84.88]],
      },
      {
        name: 'Damodar',
        bank: 'right',
        origin: 'Chota Nagpur Plateau (Latehar/Palamau, Jharkhand)',
        confluence: 'Uluberia / Falta (Hooghly distributary, WB)',
        coords: [[23.75, 84.8], [23.7, 86.1], [23.5, 87.3], [23.22, 87.85], [22.28, 88.08]],
      },
    ],
    damsProjects: 'Tehri Dam (Bhagirathi), Farakka Barrage, Namami Gange',
    svgPath: 'M242,165 Q270,225 325,245 Q375,260 410,305',
    labelX: 300,
    labelY: 235,
  },
  {
    id: 'yamuna',
    name: 'Yamuna River (Largest Ganga Tributary)',
    basin: 'Himalayan',
    origin: 'Yamunotri Glacier (Bandarpunch massif, Garhwal, Uttarakhand); joins Ganga at Triveni Sangam, Prayagraj',
    tributaries: [
      {
        name: 'Hindon',
        bank: 'left',
        origin: 'Upper Shivalik Hills (Saharanpur, UP — rain-fed)',
        confluence: 'Tilwara / Noida Sector-150 (UP)',
        coords: [[30.22, 77.78], [29.45, 77.5], [28.98, 77.52], [28.45, 77.45]],
      },
      {
        name: 'Tons',
        bank: 'right',
        origin: 'Bandarpunch / Har-ki-Dun massif (carries higher volume than upper Yamuna)',
        confluence: 'Kalsi near Dakpathar, Uttarakhand',
        coords: [[31.12, 78.32], [30.85, 77.95], [30.52, 77.84]],
      },
      {
        name: 'Chambal',
        bank: 'right',
        origin: 'Janapav Hills (Vindhya Range, Mhow, MP)',
        confluence: 'Muradganj (Etawah, Uttar Pradesh)',
        coords: [[22.46, 75.68], [23.65, 75.45], [25.18, 75.85], [26.65, 78.15], [26.48, 79.18]],
      },
      {
        name: 'Betwa',
        bank: 'right',
        origin: 'Vindhya Range (Kumra Village, Raisen, MP)',
        confluence: 'Hamirpur, Uttar Pradesh',
        coords: [[23.08, 77.65], [24.25, 78.15], [25.45, 78.6], [25.95, 80.15]],
      },
      {
        name: 'Ken',
        bank: 'right',
        origin: 'Kaimur Hills (Ahirgawan, Katni, MP)',
        confluence: 'Chilla Ghat (Banda, Uttar Pradesh)',
        coords: [[23.88, 80.32], [24.75, 80.05], [25.48, 80.32], [25.77, 80.52]],
      },
    ],
    damsProjects: 'Hathnikund Barrage, Lakhwar-Vyasi Dam, Ken-Betwa Interlinking Project',
    svgPath: 'M234,168 Q232,208 258,236 L296,256',
    labelX: 248,
    labelY: 222,
  },
  {
    id: 'brahmaputra',
    name: 'Brahmaputra (Tsangpo → Dihang → Jamuna)',
    basin: 'Himalayan',
    origin: 'Chemayungdung Glacier (Kailash Range); enters Arunachal via Namcha Barwa gorge',
    tributaries: [
      {
        name: 'Dibang',
        bank: 'left',
        origin: 'Keya Pass (Mishmi Hills, Dibang Valley, Arunachal)',
        confluence: 'Sadiya (joins Lohit & Siang, Assam)',
        coords: [[28.95, 95.8], [28.3, 95.82], [27.85, 95.62], [27.78, 95.32]],
      },
      {
        name: 'Lohit',
        bank: 'left',
        origin: 'Zayal Chu Range (Eastern Tibet; enters via Kibithu)',
        confluence: 'Sadiya / Kobo Chapori, Assam',
        coords: [[28.35, 97.1], [27.92, 96.35], [27.82, 95.75], [27.78, 95.32]],
      },
      {
        name: 'Subansiri',
        bank: 'right',
        origin: 'Tibetan Himalayas (largest tributary by discharge)',
        confluence: 'Jamurighat near Majuli, Assam',
        coords: [[28.45, 93.8], [27.85, 94.15], [27.35, 94.25], [26.92, 94.08]],
      },
      {
        name: 'Kameng',
        bank: 'right',
        origin: 'Gori Chen Glacier (Tawang–West Kameng, Arunachal)',
        confluence: 'Tezpur (Bhomoraguri, Assam)',
        coords: [[27.78, 92.45], [27.25, 92.65], [26.85, 92.82], [26.62, 92.82]],
      },
      {
        name: 'Manas',
        bank: 'right',
        origin: 'Bhutan Himalayas (Drangme Chhu basin)',
        confluence: 'Jogighopa (Goalpara, Assam)',
        coords: [[27.35, 91.1], [26.82, 90.96], [26.45, 90.75], [26.22, 90.56]],
      },
      {
        name: 'Teesta',
        bank: 'right',
        origin: 'Tso Lhamo / Zemu Glacier (North Sikkim)',
        confluence: 'Fulchhari / Chilmari (Jamuna, Bangladesh)',
        coords: [[27.95, 88.62], [27.2, 88.5], [26.68, 88.45], [26.0, 89.2], [25.5, 89.68]],
      },
    ],
    damsProjects: 'Lower Subansiri Hydro, Bogibeel & Dhola-Sadiya Bridges, Majuli River Island',
    svgPath: 'M535,180 Q495,215 445,232 Q420,255 415,305',
    labelX: 482,
    labelY: 215,
  },
  {
    id: 'narmada',
    name: 'Narmada (West-Flowing Rift Valley)',
    basin: 'Peninsular',
    origin: 'Amarkantak Plateau (MP); flows between Vindhya & Satpura ranges into Gulf of Khambhat',
    tributaries: [
      {
        name: 'Sher',
        bank: 'left',
        origin: 'Satpura Hills (Seoni–Chhindwara plateau, MP)',
        confluence: 'Brahmand Ghat (Narsinghpur, MP)',
        coords: [[22.42, 79.48], [22.72, 79.25], [22.98, 79.12]],
      },
      {
        name: 'Tawa',
        bank: 'left',
        origin: 'Mahadeo Hills (Satpura Range near Pachmarhi — largest tributary)',
        confluence: 'Bandrabhan (Narmadapuram, MP)',
        coords: [[22.25, 78.32], [22.52, 77.95], [22.75, 77.78]],
      },
      {
        name: 'Kolar',
        bank: 'right',
        origin: 'Vindhya Range (Sehore District, MP; Kolar Dam)',
        confluence: 'Nasrullaganj (Sehore, Madhya Pradesh)',
        coords: [[23.15, 77.28], [22.88, 77.32], [22.63, 77.36]],
      },
    ],
    damsProjects: 'Sardar Sarovar Dam (Gujarat), Indira Sagar Dam (MP)',
    svgPath: 'M285,332 Q215,345 128,365',
    labelX: 205,
    labelY: 342,
  },
  {
    id: 'tapi',
    name: 'Tapi (West-Flowing Rift Valley)',
    basin: 'Peninsular',
    origin: 'Multai (Betul, MP); flows south of Satpura range to Surat',
    tributaries: [
      {
        name: 'Purna',
        bank: 'left',
        origin: 'Gawilgarh Hills (Betul–Amravati Satpura edge)',
        confluence: 'Changdev (Jalgaon, Maharashtra)',
        coords: [[21.38, 77.65], [20.92, 76.95], [21.05, 76.02]],
      },
      {
        name: 'Girna',
        bank: 'left',
        origin: 'Sahyadri / Kem Peak (Nashik, Maharashtra)',
        confluence: 'Nanded–Raver reach (Jalgaon, Maharashtra)',
        coords: [[20.52, 73.92], [20.68, 74.75], [21.08, 75.32]],
      },
      {
        name: 'Aner',
        bank: 'right',
        origin: 'Satpura Hills (Shirpur–Chopda border)',
        confluence: 'Thalner (Dhule, Maharashtra)',
        coords: [[21.45, 75.25], [21.25, 75.05], [21.15, 74.92]],
      },
    ],
    damsProjects: 'Ukai Dam & Kakrapar (Gujarat)',
    svgPath: 'M255,365 Q190,372 132,378',
    labelX: 195,
    labelY: 374,
  },
  {
    id: 'godavari',
    name: 'Godavari ("Dakshin Ganga")',
    basin: 'Peninsular',
    origin: 'Trimbakeshwar (Nashik, Western Ghats); longest Peninsular river (1,465 km)',
    tributaries: [
      {
        name: 'Purna',
        bank: 'left',
        origin: 'Ajanta Range (Aurangabad/Jalna, Maharashtra)',
        confluence: 'Kantheshwar near Parbhani, Maharashtra',
        coords: [[20.25, 75.75], [19.8, 76.35], [19.42, 76.85], [19.16, 77.08]],
      },
      {
        name: 'Pranahita',
        bank: 'left',
        origin: 'Combined Wardha + Wainganga + Penganga (~34% of Godavari basin)',
        confluence: 'Kaleshwaram (Telangana–Maharashtra border)',
        coords: [[20.85, 79.6], [20.1, 79.75], [19.45, 79.92], [18.82, 79.92]],
      },
      {
        name: 'Indravati',
        bank: 'left',
        origin: 'Dandakaranya / Kalahandi (Odisha; forms Chitrakoot Falls)',
        confluence: 'Bhadrakali (Bijapur–Telangana tri-reach)',
        coords: [[19.45, 82.7], [19.15, 81.9], [19.05, 81.1], [18.82, 80.28]],
      },
      {
        name: 'Sabari',
        bank: 'left',
        origin: 'Sinkaram Hills (Eastern Ghats, Koraput, Odisha)',
        confluence: 'Kunavaram (upstream of Polavaram, AP)',
        coords: [[18.75, 82.65], [18.25, 82.15], [17.85, 81.55], [17.58, 81.25]],
      },
      {
        name: 'Pravara',
        bank: 'right',
        origin: 'Western Ghats near Ratangad (Bhandardara Dam, MH)',
        confluence: 'Pravarasangam (Newasa, Ahmednagar, MH)',
        coords: [[19.53, 73.72], [19.54, 74.25], [19.58, 74.92]],
      },
      {
        name: 'Manjira',
        bank: 'right',
        origin: 'Balaghat Range (Beed, MH; Singur & Nizam Sagar dams)',
        confluence: 'Kandakurthi (Nizamabad, Telangana)',
        coords: [[18.75, 75.8], [18.2, 76.95], [17.85, 77.95], [18.4, 77.9], [18.92, 77.95]],
      },
    ],
    damsProjects: 'Polavaram Project (AP), Kaleshwaram Lift Irrigation (Telangana), Jayakwadi',
    svgPath: 'M152,402 Q235,418 308,468',
    labelX: 235,
    labelY: 425,
  },
  {
    id: 'krishna',
    name: 'Krishna River',
    basin: 'Peninsular',
    origin: 'Mahabaleshwar (Western Ghats, Maharashtra)',
    tributaries: [
      {
        name: 'Bhima',
        bank: 'left',
        origin: 'Bhimashankar Hills (Western Ghats, Pune, MH)',
        confluence: 'Kadlur (Raichur border, Karnataka)',
        coords: [[19.07, 73.53], [18.45, 74.45], [17.75, 75.5], [17.1, 76.85], [16.41, 77.28]],
      },
      {
        name: 'Musi',
        bank: 'left',
        origin: 'Ananthagiri Hills (Vikarabad; flows through Hyderabad)',
        confluence: 'Wadapally (Nalgonda, Telangana)',
        coords: [[17.32, 77.88], [17.37, 78.48], [17.15, 79.32], [16.72, 79.66]],
      },
      {
        name: 'Koyna',
        bank: 'right',
        origin: 'Mahabaleshwar (Satara, MH; Koyna Hydro Project)',
        confluence: 'Karad / Priti Sangam, Maharashtra',
        coords: [[17.82, 73.72], [17.55, 73.78], [17.29, 74.18]],
      },
      {
        name: 'Ghataprabha',
        bank: 'right',
        origin: 'Western Ghats (Sindhudurg–Kolhapur; Gokak Falls)',
        confluence: 'Almatti Backwater (Bagalkot, Karnataka)',
        coords: [[16.05, 74.18], [16.18, 74.82], [16.25, 75.55], [16.21, 76.08]],
      },
      {
        name: 'Malaprabha',
        bank: 'right',
        origin: 'Kankumbi (Belagavi Western Ghats, Karnataka)',
        confluence: 'Kudala Sangama (Bagalkot, Karnataka)',
        coords: [[15.68, 74.28], [15.82, 75.15], [15.96, 75.72], [16.21, 76.08]],
      },
      {
        name: 'Tungabhadra',
        bank: 'right',
        origin: 'Tunga + Bhadra confluence at Koodli (Western Ghats, KA; Hampi)',
        confluence: 'Sangameswaram (Kurnool–Jogulamba Gadwal)',
        coords: [[13.45, 75.25], [14.02, 75.67], [15.33, 76.46], [15.83, 78.04], [16.01, 78.33]],
      },
    ],
    damsProjects: 'Almatti Dam, Nagarjuna Sagar, Srisailam, Prakasam Barrage',
    svgPath: 'M155,445 Q225,465 292,505',
    labelX: 222,
    labelY: 472,
  },
  {
    id: 'cauvery',
    name: 'Cauvery (Kaveri)',
    basin: 'Peninsular',
    origin: 'Talakaveri (Brahmagiri Hills, Kodagu/Coorg, Karnataka); receives both SW & NE Monsoon',
    tributaries: [
      {
        name: 'Hemavati',
        bank: 'left',
        origin: 'Ballalarayana Durga (Chikkamagaluru, Western Ghats, KA)',
        confluence: 'Krishnarajasagara (KRS), Mandya, Karnataka',
        coords: [[13.12, 75.45], [12.88, 76.08], [12.55, 76.45], [12.42, 76.57]],
      },
      {
        name: 'Arkavati',
        bank: 'left',
        origin: 'Nandi Hills (Chikkaballapur near Bengaluru, KA)',
        confluence: 'Sangama / Mekedatu, Karnataka',
        coords: [[13.37, 77.68], [12.92, 77.38], [12.55, 77.45], [12.26, 77.44]],
      },
      {
        name: 'Kabini',
        bank: 'right',
        origin: 'Wayanad Hills (Kerala Western Ghats; Kabini Reserve)',
        confluence: 'Tirumakudal Narasipura, Karnataka',
        coords: [[11.82, 75.95], [11.98, 76.35], [12.15, 76.72], [12.21, 76.91]],
      },
      {
        name: 'Bhavani',
        bank: 'right',
        origin: 'Nilgiri Hills / Silent Valley (Kerala–TN border)',
        confluence: 'Kooduthurai near Erode, Tamil Nadu',
        coords: [[11.18, 76.52], [11.3, 76.95], [11.46, 77.38], [11.44, 77.68]],
      },
      {
        name: 'Noyyal',
        bank: 'right',
        origin: 'Vellingiri Hills (Coimbatore Western Ghats, TN)',
        confluence: 'Noyyal (Karur, Tamil Nadu)',
        coords: [[10.98, 76.72], [11.01, 77.1], [11.06, 77.6], [11.06, 77.96]],
      },
      {
        name: 'Amaravati',
        bank: 'right',
        origin: 'Anaimalai–Palani Hills (Munnar/Udumalpet border)',
        confluence: 'Thirumukkudalur near Karur, Tamil Nadu',
        coords: [[10.22, 77.18], [10.65, 77.55], [10.96, 78.08], [11.01, 78.16]],
      },
    ],
    damsProjects: 'Krishna Raja Sagara (KRS), Mettur Dam, Grand Anicut (Kallanai)',
    svgPath: 'M178,548 Q228,558 274,580',
    labelX: 228,
    labelY: 562,
  },
  {
    id: 'mahanadi',
    name: 'Mahanadi River',
    basin: 'Peninsular',
    origin: 'Sihawa Hills (Dhamtari, Dandakaranya, Chhattisgarh); drains into Bay of Bengal at Paradip',
    tributaries: [
      {
        name: 'Seonath',
        bank: 'left',
        origin: 'Panabaras Hills (Rajnandgaon, CG — longest tributary)',
        confluence: 'Changori near Shivrinarayan, Chhattisgarh',
        coords: [[20.78, 80.72], [21.25, 81.25], [21.65, 81.82], [21.72, 82.45]],
      },
      {
        name: 'Hasdeo',
        bank: 'left',
        origin: 'Koriya Hills / Sonhat Plateau (Hasdeo Arand, CG)',
        confluence: 'Kera / Shivrinarayan, Chhattisgarh',
        coords: [[23.25, 82.35], [22.45, 82.65], [21.85, 82.68], [21.71, 82.78]],
      },
      {
        name: 'Jonk',
        bank: 'right',
        origin: 'Khariar Plateau (Nuapada, Western Odisha)',
        confluence: 'Shivrinarayan, Chhattisgarh',
        coords: [[20.7, 82.5], [21.15, 82.55], [21.68, 82.6]],
      },
      {
        name: 'Ong',
        bank: 'right',
        origin: 'Nuapada–Bargarh Uplands (Western Odisha)',
        confluence: 'Sonepur (downstream of Hirakud Dam, Odisha)',
        coords: [[21.05, 82.85], [20.92, 83.45], [20.84, 83.92]],
      },
    ],
    damsProjects: 'Hirakud Dam (world\'s longest earthen dam), Gangrel Dam, Paradip Port',
    svgPath: 'M320,335 Q355,345 385,365',
    labelX: 350,
    labelY: 348,
  },
];

export const INDIA_MOUNTAINS_PASSES: MountainPassFeature[] = [
  {
    id: 'karakoram',
    name: 'Karakoram, Ladakh & Zanskar Ranges',
    kind: 'Mountain Range',
    location: 'Ladakh (Trans-Himalayas)',
    significance: 'Hosts Siachen Glacier, K2/Godwin-Austen & Pangong Tso; North-to-South: Karakoram → Ladakh → Zanskar → Pir Panjal.',
    x: 208,
    y: 65,
    path: 'M155,48 L268,78',
  },
  {
    id: 'zojila',
    name: 'Zoji La Pass',
    kind: 'Strategic Pass',
    location: 'Greater Himalayas (Kashmir Valley ↔ Kargil/Leh, NH-1)',
    significance: 'Crucial strategic mountain pass on Zoji La Tunnel corridor providing all-weather Ladakh connectivity.',
    x: 175,
    y: 88,
  },
  {
    id: 'lipulekh',
    name: 'Lipulekh Pass',
    kind: 'Strategic Pass',
    location: 'Uttarakhand–Tibet–Nepal Tri-junction',
    significance: 'Traditional Kailash Mansarovar Yatra route connecting Pithoragarh (Kumaon) to Tibet.',
    x: 266,
    y: 162,
  },
  {
    id: 'nathula',
    name: 'Nathu La & Jelep La Passes',
    kind: 'Strategic Pass',
    location: 'East Sikkim (Chumbi Valley border with Tibet)',
    significance: 'Historic Silk Road trade pass reopened in 2006; strategic tri-junction near Doklam.',
    x: 416,
    y: 206,
  },
  {
    id: 'bomdila',
    name: 'Bomdi La & Sela Pass',
    kind: 'Strategic Pass',
    location: 'West Kameng / Tawang, Arunachal Pradesh',
    significance: 'Sela Tunnel (world\'s longest bi-lane tunnel above 13,000 ft) ensures year-round Tawang access.',
    x: 478,
    y: 196,
  },
  {
    id: 'aravalli',
    name: 'Aravalli Range (Guru Shikhar)',
    kind: 'Mountain Range',
    location: 'Gujarat → Rajasthan → Haryana → Delhi Ridge',
    significance: 'World\'s oldest fold mountain relics; acts as barrier against eastward Thar Desert expansion.',
    x: 138,
    y: 262,
    path: 'M105,315 L178,215',
  },
  {
    id: 'vindhya-satpura',
    name: 'Vindhya & Satpura Ranges',
    kind: 'Mountain Range',
    location: 'Central India (MP, Gujarat, Maharashtra)',
    significance: 'Block/horst mountains flanking the Narmada rift valley; Satpura culminates at Dhupgarh (1,350m).',
    x: 215,
    y: 332,
    path: 'M155,342 L292,325',
  },
  {
    id: 'western-ghats',
    name: 'Western Ghats (Sahyadri) & Palghat Gap',
    kind: 'Mountain Range',
    location: 'Gujarat to Kanyakumari (6 States, UNESCO Hotspot)',
    significance: 'Continuous escarpment forcing SW Monsoon orographic rainfall; Palghat (Palakkad) Gap connects Kerala to Tamil Nadu.',
    x: 165,
    y: 525,
    path: 'M135,388 L175,540 L205,632',
  },
  {
    id: 'palghat',
    name: 'Palghat (Palakkad) Gap',
    kind: 'Strategic Pass',
    location: 'Between Nilgiri Hills & Anaimalai Hills (Kerala–TN)',
    significance: 'Major low mountain pass allowing SW monsoon winds and rail/road transit into interior Tamil Nadu.',
    x: 196,
    y: 582,
  },
];

export const INDIA_PROTECTED_AREAS: ProtectedAreaPin[] = [
  {
    id: 'pa-hemis',
    name: 'Hemis National Park',
    category: 'National Park',
    state: 'Ladakh',
    flagshipSpecies: 'Snow Leopard, Tibetan Wolf, Bharal',
    iucnStatus: 'Vulnerable (Snow Leopard)',
    x: 218,
    y: 80,
  },
  {
    id: 'pa-corbett',
    name: 'Jim Corbett NP & Tiger Reserve',
    category: 'Tiger Reserve',
    state: 'Uttarakhand',
    flagshipSpecies: 'Bengal Tiger, Asian Elephant (India\'s 1st NP, 1936)',
    iucnStatus: 'Endangered',
    x: 238,
    y: 178,
  },
  {
    id: 'pa-keoladeo',
    name: 'Keoladeo Ghana NP (Ramsar)',
    category: 'Ramsar Wetland',
    state: 'Rajasthan (Bharatpur)',
    flagshipSpecies: 'Migratory Cranes, Sarus Crane (India\'s 1st Ramsar site 1981 alongside Chilika)',
    iucnStatus: 'Vulnerable',
    x: 172,
    y: 238,
  },
  {
    id: 'pa-gir',
    name: 'Gir National Park',
    category: 'National Park',
    state: 'Gujarat',
    flagshipSpecies: 'Asiatic Lion (only wild population in world)',
    iucnStatus: 'Endangered / Vulnerable (IUCN reassessed)',
    x: 72,
    y: 350,
  },
  {
    id: 'pa-kanha',
    name: 'Kanha Tiger Reserve',
    category: 'Tiger Reserve',
    state: 'Madhya Pradesh',
    flagshipSpecies: 'Hardground Barasingha (Swamp Deer), Bengal Tiger',
    iucnStatus: 'Vulnerable (Barasingha)',
    x: 262,
    y: 325,
  },
  {
    id: 'pa-kaziranga',
    name: 'Kaziranga NP & Tiger Reserve',
    category: 'National Park',
    state: 'Assam',
    flagshipSpecies: 'Greater One-Horned Rhinoceros (2/3rds of world pop.)',
    iucnStatus: 'Vulnerable',
    x: 492,
    y: 230,
  },
  {
    id: 'pa-keibul',
    name: 'Keibul Lamjao NP (Loktak Lake)',
    category: 'Ramsar Wetland',
    state: 'Manipur',
    flagshipSpecies: 'Sangai (Brow-antlered Dancing Deer) on floating Phumdis',
    iucnStatus: 'Endangered',
    x: 526,
    y: 272,
  },
  {
    id: 'pa-sundarbans',
    name: 'Sundarbans Biosphere & Ramsar Site',
    category: 'Biosphere Reserve',
    state: 'West Bengal',
    flagshipSpecies: 'Mangrove Royal Bengal Tiger, Estuarine Crocodile',
    iucnStatus: 'Endangered',
    unescoMab: true,
    x: 412,
    y: 312,
  },
  {
    id: 'pa-chilika',
    name: 'Chilika Lake (Ramsar Wetland)',
    category: 'Ramsar Wetland',
    state: 'Odisha',
    flagshipSpecies: 'Irrawaddy Dolphin, Migratory Flamingos (Asia\'s largest brackish lagoon)',
    iucnStatus: 'Endangered (Irrawaddy Dolphin)',
    x: 372,
    y: 375,
  },
  {
    id: 'pa-nilgiri',
    name: 'Nilgiri Biosphere Reserve (1st in India, 1986)',
    category: 'Biosphere Reserve',
    state: 'TN, Kerala & Karnataka',
    flagshipSpecies: 'Nilgiri Tahr, Lion-Tailed Macaque, Asian Elephant',
    iucnStatus: 'Endangered',
    unescoMab: true,
    x: 198,
    y: 568,
  },
  {
    id: 'pa-greatnicobar',
    name: 'Great Nicobar Biosphere Reserve',
    category: 'Biosphere Reserve',
    state: 'Andaman & Nicobar Islands',
    flagshipSpecies: 'Nicobar Megapode, Leatherback Sea Turtle, Saltwater Crocodile',
    iucnStatus: 'Vulnerable',
    unescoMab: true,
    x: 484,
    y: 608,
  },
];

export const WORLD_COUNTRIES: WorldCountryProfile[] = [
  {
    id: 'usa',
    name: 'United States of America',
    region: 'North America',
    capital: 'Washington, D.C.',
    currency: 'US Dollar (USD)',
    headOfStateOrPM: 'President of the United States (Executive Presidency)',
    subNationalStates: [
      { name: 'California', capital: 'Sacramento', leader: 'Governor (State Executive)' },
      { name: 'Texas', capital: 'Austin', leader: 'Governor' },
      { name: 'New York', capital: 'Albany', leader: 'Governor' },
    ],
    indiaBilateral: {
      tradeAndEconomy: 'India\'s largest bilateral trading partner (~$190B+ goods & services); iCET (Critical & Emerging Tech).',
      defenseExercises: 'Yudh Abhyas, Malabar, Tiger Triumph, Cope India',
      groupings: ['Quad', 'I2U2', 'IMEC', 'G20'],
      strategicNote: 'Major Defense Partner with 4 foundational agreements (LEMOA, COMCASA, BECA, GSOMIA).',
    },
    x: 165,
    y: 165,
    svgPath: 'M95,125 L230,125 L220,195 L110,195 Z',
  },
  {
    id: 'canada',
    name: 'Canada',
    region: 'North America',
    capital: 'Ottawa',
    currency: 'Canadian Dollar (CAD)',
    headOfStateOrPM: 'Prime Minister of Canada (Parliamentary Monarchy)',
    subNationalStates: [
      { name: 'Ontario', capital: 'Toronto', leader: 'Premier of Ontario' },
      { name: 'British Columbia', capital: 'Victoria', leader: 'Premier of BC' },
      { name: 'Quebec', capital: 'Quebec City', leader: 'Premier of Quebec' },
    ],
    indiaBilateral: {
      tradeAndEconomy: 'Uranium, pulses, potash & large Indian diaspora / student corridor.',
      defenseExercises: 'Multilateral naval cooperation',
      groupings: ['G7', 'G20', 'Commonwealth'],
      strategicNote: 'Arctic Council member & Indo-Pacific Strategy partner.',
    },
    x: 165,
    y: 95,
    svgPath: 'M85,55 L245,55 L235,122 L95,122 Z',
  },
  {
    id: 'brazil',
    name: 'Brazil',
    region: 'South America',
    capital: 'Brasília',
    currency: 'Brazilian Real (BRL)',
    headOfStateOrPM: 'President Luiz Inácio Lula da Silva',
    subNationalStates: [
      { name: 'São Paulo', capital: 'São Paulo', leader: 'State Governor' },
      { name: 'Rio de Janeiro', capital: 'Rio de Janeiro', leader: 'State Governor' },
      { name: 'Amazonas', capital: 'Manaus', leader: 'State Governor' },
    ],
    indiaBilateral: {
      tradeAndEconomy: 'Biofuels (Ethanol blending Global Biofuels Alliance), Embraer aviation, pharmaceuticals & sugar/soybean.',
      defenseExercises: 'IBSAMAR (India-Brazil-South Africa Naval Exercise)',
      groupings: ['BRICS', 'IBSA', 'G20', 'G4 (UNSC Reform)'],
      strategicNote: 'Key Global South partner; G20 Troika link (India 2023 → Brazil 2024 → South Africa 2025).',
    },
    x: 265,
    y: 300,
    svgPath: 'M225,248 L305,260 L292,350 L235,340 Z',
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    region: 'Europe',
    capital: 'London',
    currency: 'Pound Sterling (GBP)',
    headOfStateOrPM: 'PM Keir Starmer (Head of Govt) / King Charles III',
    indiaBilateral: {
      tradeAndEconomy: 'India-UK FTA & Roadmap 2030; FinTech, green finance & education links.',
      defenseExercises: 'Ajeya Warrior (Army), Konkan (Navy), Indradhanush (Air)',
      groupings: ['G7', 'G20', 'Commonwealth', 'UNSC P5'],
      strategicNote: 'Source of India\'s Parliamentary system, Rule of Law & Single Citizenship.',
    },
    x: 420,
    y: 112,
    svgPath: 'M408,95 L432,95 L432,125 L408,125 Z',
  },
  {
    id: 'france',
    name: 'France',
    region: 'Europe',
    capital: 'Paris',
    currency: 'Euro (EUR)',
    headOfStateOrPM: 'President Emmanuel Macron',
    indiaBilateral: {
      tradeAndEconomy: 'Horizon 2047 Strategic Partnership; Rafale, Scorpene submarines, Jaitapur nuclear & UPI acceptance.',
      defenseExercises: 'Shakti (Army), Varuna (Navy), Garuda (Air)',
      groupings: ['EU', 'G7', 'G20', 'ISA Co-Founder', 'UNSC P5'],
      strategicNote: 'Co-founder of International Solar Alliance (ISA); Indo-Pacific resident power (Réunion).',
    },
    x: 440,
    y: 138,
    svgPath: 'M424,126 L458,126 L458,154 L424,154 Z',
  },
  {
    id: 'germany',
    name: 'Germany',
    region: 'Europe',
    capital: 'Berlin',
    currency: 'Euro (EUR)',
    headOfStateOrPM: 'Federal Chancellor (Bundestag Parliamentary Republic)',
    subNationalStates: [
      { name: 'Bavaria', capital: 'Munich', leader: 'Minister-President' },
      { name: 'North Rhine-Westphalia', capital: 'Düsseldorf', leader: 'Minister-President' },
    ],
    indiaBilateral: {
      tradeAndEconomy: 'India\'s largest EU trading partner; Green & Sustainable Development Partnership (€10B).',
      defenseExercises: 'Tarang Shakti (Multilateral Air Exercise)',
      groupings: ['EU', 'G7', 'G20', 'G4 (UNSC Reform)'],
      strategicNote: 'Supports India\'s vocational skilling, metro rail & renewable grid integration.',
    },
    x: 472,
    y: 122,
    svgPath: 'M458,105 L490,105 L490,138 L458,138 Z',
  },
  {
    id: 'russia',
    name: 'Russia',
    region: 'Eurasia',
    capital: 'Moscow',
    currency: 'Russian Ruble (RUB)',
    headOfStateOrPM: 'President Vladimir Putin',
    indiaBilateral: {
      tradeAndEconomy: 'Crude oil, fertilizers, Kudankulam Nuclear Plant, BrahMos JV & Far East Chennai-Vladivostok Corridor.',
      defenseExercises: 'INDRA (Tri-Service)',
      groupings: ['BRICS', 'SCO', 'RIC', 'G20', 'UNSC P5'],
      strategicNote: 'Time-tested "Special and Privileged Strategic Partnership"; INSTC northern anchor.',
    },
    x: 650,
    y: 88,
    svgPath: 'M515,48 L845,48 L845,130 L515,130 Z',
  },
  {
    id: 'iran',
    name: 'Iran',
    region: 'West Asia',
    capital: 'Tehran',
    currency: 'Iranian Rial (IRR)',
    headOfStateOrPM: 'President Masoud Pezeshkian / Supreme Leader',
    indiaBilateral: {
      tradeAndEconomy: '10-year Chabahar Port (Shahid Beheshti) operational contract connecting India to Central Asia.',
      defenseExercises: 'Naval port calls',
      groupings: ['BRICS+', 'SCO', 'INSTC'],
      strategicNote: 'Straddles the northern shore of the Strait of Hormuz.',
    },
    x: 575,
    y: 196,
    svgPath: 'M550,175 L605,175 L605,215 L550,215 Z',
  },
  {
    id: 'uae',
    name: 'United Arab Emirates',
    region: 'West Asia',
    capital: 'Abu Dhabi',
    currency: 'UAE Dirham (AED)',
    headOfStateOrPM: 'President Sheikh Mohamed bin Zayed Al Nahyan',
    indiaBilateral: {
      tradeAndEconomy: 'CEPA (Comprehensive Economic Partnership Agreement); IIT Delhi Abu Dhabi; UPI/RuPay & Rupee-Dirham trade.',
      defenseExercises: 'Desert Cyclone (Army), Zayed Talwar (Navy)',
      groupings: ['I2U2', 'IMEC', 'BRICS+', 'GCC'],
      strategicNote: 'Hosts 3.5M+ Indian diaspora; ~88 days rapid CEPA milestone.',
    },
    x: 562,
    y: 222,
    svgPath: 'M548,214 L575,214 L575,232 L548,232 Z',
  },
  {
    id: 'egypt',
    name: 'Egypt',
    region: 'North Africa / West Asia',
    capital: 'Cairo',
    currency: 'Egyptian Pound (EGP)',
    headOfStateOrPM: 'President Abdel Fattah el-Sisi',
    indiaBilateral: {
      tradeAndEconomy: 'Suez Canal Economic Zone investment, green ammonia & wheat/pharma trade.',
      defenseExercises: 'Exercise Cyclone (Special Forces)',
      groupings: ['BRICS+', 'African Union'],
      strategicNote: 'Custodian of the Suez Canal connecting Red Sea and Mediterranean.',
    },
    x: 492,
    y: 215,
    svgPath: 'M472,196 L512,196 L512,235 L472,235 Z',
  },
  {
    id: 'southafrica',
    name: 'South Africa',
    region: 'Africa',
    capital: 'Pretoria (Exec), Cape Town (Legis), Bloemfontein (Judic)',
    currency: 'South African Rand (ZAR)',
    headOfStateOrPM: 'President Cyril Ramaphosa',
    indiaBilateral: {
      tradeAndEconomy: 'Gold, coal, automobiles & Cheetah translocation collaboration.',
      defenseExercises: 'IBSAMAR',
      groupings: ['BRICS', 'IBSA', 'G20', 'AU'],
      strategicNote: 'Gandhi\'s satyagraha laboratory (Phoenix Settlement & Tolstoy Farm).',
    },
    x: 495,
    y: 358,
    svgPath: 'M468,332 L522,332 L515,382 L475,382 Z',
  },
  {
    id: 'india',
    name: 'India (Bharat)',
    region: 'South Asia',
    capital: 'New Delhi',
    currency: 'Indian Rupee (INR)',
    headOfStateOrPM: 'PM Narendra Modi / President Droupadi Murmu',
    indiaBilateral: {
      tradeAndEconomy: 'World\'s fastest-growing major economy (~$4T+ GDP); DPI, Space & Green Hydrogen leader.',
      defenseExercises: 'Hosts Milan (Navy) & Tarang Shakti (Air)',
      groupings: ['Quad', 'BRICS', 'SCO', 'G20', 'BIMSTEC', 'ISA', 'CDRI'],
      strategicNote: 'Voice of the Global South; bridges Continental Eurasia and Indo-Pacific Ocean lanes.',
    },
    x: 652,
    y: 222,
    svgPath: 'M622,175 L685,180 L678,235 L650,275 L625,235 Z',
  },
  {
    id: 'china',
    name: 'China',
    region: 'East Asia',
    capital: 'Beijing',
    currency: 'Renminbi / Yuan (CNY)',
    headOfStateOrPM: 'President Xi Jinping',
    indiaBilateral: {
      tradeAndEconomy: 'Large bilateral trade (~$118B+) with persistent trade deficit for India in electronics/APIs.',
      defenseExercises: 'Border confidence-building mechanisms along LAC',
      groupings: ['BRICS', 'SCO', 'G20', 'UNSC P5'],
      strategicNote: 'LAC boundary dispute (Western/Middle/Eastern sectors); String of Pearls & BRI dynamics.',
    },
    x: 725,
    y: 175,
    svgPath: 'M655,135 L790,135 L785,212 L685,205 Z',
  },
  {
    id: 'japan',
    name: 'Japan',
    region: 'East Asia',
    capital: 'Tokyo',
    currency: 'Japanese Yen (JPY)',
    headOfStateOrPM: 'Prime Minister of Japan',
    indiaBilateral: {
      tradeAndEconomy: 'Mumbai-Ahmedabad High-Speed Rail (Shinkansen), Delhi-Mumbai Industrial Corridor & semiconductor pact.',
      defenseExercises: 'Dharma Guardian (Army), JIMEX (Navy), Veer Guardian (Air), Malabar',
      groupings: ['Quad', 'G7', 'G20', 'G4 (UNSC Reform)'],
      strategicNote: 'Special Strategic and Global Partnership; co-pioneer of Indo-Pacific Oceans Initiative.',
    },
    x: 825,
    y: 175,
    svgPath: 'M812,150 L842,150 L835,198 L810,198 Z',
  },
  {
    id: 'indonesia',
    name: 'Indonesia',
    region: 'Southeast Asia',
    capital: 'Jakarta (transitioning to Nusantara)',
    currency: 'Indonesian Rupiah (IDR)',
    headOfStateOrPM: 'President Prabowo Subianto',
    indiaBilateral: {
      tradeAndEconomy: 'Palm oil, coal, Act East Policy maritime neighbour (Andaman Sea / Sabang Port).',
      defenseExercises: 'Garuda Shakti (Army), Samudra Shakti (Navy)',
      groupings: ['ASEAN', 'G20', 'BRICS+', 'IORA'],
      strategicNote: 'Controls Sunda & Lombok Straits alongside Strait of Malacca.',
    },
    x: 758,
    y: 292,
    svgPath: 'M710,275 L815,278 L810,308 L712,302 Z',
  },
  {
    id: 'australia',
    name: 'Australia',
    region: 'Oceania',
    capital: 'Canberra',
    currency: 'Australian Dollar (AUD)',
    headOfStateOrPM: 'PM Anthony Albanese',
    subNationalStates: [
      { name: 'New South Wales', capital: 'Sydney', leader: 'Premier of NSW' },
      { name: 'Victoria', capital: 'Melbourne', leader: 'Premier of Victoria' },
      { name: 'Western Australia', capital: 'Perth', leader: 'Premier of WA' },
    ],
    indiaBilateral: {
      tradeAndEconomy: 'India-Australia ECTA (Free Trade); critical minerals (Lithium), education & green hydrogen.',
      defenseExercises: 'AUSINDEX (Navy), AustraHind (Army), Malabar, Pitch Black',
      groupings: ['Quad', 'G20', 'IORA', 'Commonwealth'],
      strategicNote: 'Key Indo-Pacific partner securing East Indian Ocean sea lanes.',
    },
    x: 805,
    y: 368,
    svgPath: 'M745,328 L868,328 L860,408 L748,402 Z',
  },
];

export const MARITIME_CHOKEPOINTS: MaritimeChokepoint[] = [
  {
    id: 'cp-panama',
    name: 'Panama Canal',
    kind: 'Maritime Chokepoint',
    connects: 'Atlantic Ocean ↔ Pacific Ocean (Isthmus of Panama)',
    strategicImportance: 'Eliminates 12,000+ km Cape Horn detour; drought-induced Gatun Lake water levels impact global shipping.',
    x: 205,
    y: 238,
  },
  {
    id: 'cp-bosporus',
    name: 'Bosporus & Dardanelles Straits',
    kind: 'Maritime Chokepoint',
    connects: 'Black Sea ↔ Sea of Marmara ↔ Mediterranean Sea (Türkiye)',
    strategicImportance: 'Governed by the 1936 Montreux Convention; vital artery for Black Sea grain & Russian naval access.',
    x: 495,
    y: 158,
  },
  {
    id: 'cp-suez',
    name: 'Suez Canal',
    kind: 'Maritime Chokepoint',
    connects: 'Mediterranean Sea ↔ Red Sea (Egypt)',
    strategicImportance: 'Handles ~12% of global seaborne trade; links India-Europe shipping without circling Africa.',
    x: 505,
    y: 205,
  },
  {
    id: 'cp-bab',
    name: 'Bab-el-Mandeb Strait',
    kind: 'Maritime Chokepoint',
    connects: 'Red Sea ↔ Gulf of Aden (Yemen / Djibouti-Eritrea)',
    strategicImportance: '"Gate of Tears"; Houthi maritime disruptions directly affect India\'s European trade & insurance costs.',
    x: 528,
    y: 245,
  },
  {
    id: 'cp-hormuz',
    name: 'Strait of Hormuz',
    kind: 'Maritime Chokepoint',
    connects: 'Persian Gulf ↔ Gulf of Oman / Arabian Sea (Iran / Oman-UAE)',
    strategicImportance: 'World\'s most critical oil chokepoint (~20% of global petroleum & Qatari LNG supplies pass here).',
    x: 578,
    y: 218,
  },
  {
    id: 'cp-chabahar',
    name: 'Chabahar Port (Shahid Beheshti)',
    kind: 'Strategic Corridor / Port',
    connects: 'Mumbai/Kandla → Iran → Afghanistan & Central Asia',
    strategicImportance: 'India\'s sole foreign-operated port bypassing Pakistan, integrated with INSTC.',
    x: 598,
    y: 212,
  },
  {
    id: 'cp-malacca',
    name: 'Strait of Malacca',
    kind: 'Maritime Chokepoint',
    connects: 'Andaman Sea (Indian Ocean) ↔ South China Sea (Malaysia / Indonesia / Singapore)',
    strategicImportance: 'Narrowest point ~2.8 km (Phillips Channel); carries >30% of global trade & ~80% of China/Japan oil imports.',
    x: 742,
    y: 272,
  },
  {
    id: 'cp-south-china-sea',
    name: 'South China Sea (Nine-Dash / UNCLOS)',
    kind: 'Maritime Chokepoint',
    connects: 'Strait of Malacca ↔ Luzon Strait / Western Pacific Ocean (ASEAN–China)',
    strategicImportance: 'Carries ~1/3rd of global maritime trade (~$3.4T/yr); Spratly & Paracel territorial disputes; India\'s ONGC Videsh blocks & freedom of navigation (UNCLOS 1982).',
    x: 785,
    y: 245,
  },
  {
    id: 'cp-instc',
    name: 'INSTC Corridor (Mumbai → St. Petersburg)',
    kind: 'Strategic Corridor / Port',
    connects: 'Mumbai → Bandar Abbas/Chabahar (Iran) → Caspian Sea → Astrakhan → Moscow/St. Petersburg',
    strategicImportance: '7,200 km multimodal ship-rail-road corridor cutting India–Europe/Russia transit time by ~40%.',
    x: 578,
    y: 155,
    corridorPath: 'M638,238 Q595,215 572,190 Q560,150 538,95',
  },
  {
    id: 'cp-imec',
    name: 'IMEC (India–Middle East–Europe Corridor)',
    kind: 'Strategic Corridor / Port',
    connects: 'Mundra/Mumbai → Fujairah/Jebel Ali (UAE) → Saudi Rail → Haifa (Israel) → Piraeus/Europe',
    strategicImportance: 'Announced at New Delhi G20 Summit (2023) to integrate sea, rail, clean hydrogen & digital cables.',
    x: 540,
    y: 212,
    corridorPath: 'M638,238 Q585,232 558,224 Q525,208 498,195 Q468,175 445,152',
  },
];

export const HISTORICAL_ERAS: HistoricalEraConfig[] = [
  {
    id: 'historical-ivc',
    eraNumber: 1,
    title: 'I. Indus Valley Civilization (2600–1900 BCE)',
    period: '2600–1900 BCE',
    capital: 'Harappa & Mohenjo-daro (Twin Urban Metropolises)',
    summary: 'Bronze Age urbanism across the Indus & Ghaggar-Hakra basins with standardized weights, grid streets, covered brick drainage, and sea trade from Lothal to Dilmun (Bahrain) & Mesopotamia.',
    routePaths: [],
    sites: [
      { id: 'ivc-harappa', name: 'Harappa', role: 'Ravi River Metropolis (Punjab)', archaeologyOrEvent: 'Six granaries, red sandstone torso, Coffin burial R-37.', x: 132, y: 152 },
      { id: 'ivc-mohenjo', name: 'Mohenjo-daro', role: 'Indus River Citadel (Sindh)', archaeologyOrEvent: 'Great Bath, Great Granary, Bronze Dancing Girl, Pashupati Seal, Priest-King.', x: 74, y: 245 },
      { id: 'ivc-rakhigarhi', name: 'Rakhigarhi', role: 'Drishadvati Basin (Haryana)', archaeologyOrEvent: 'Largest IVC site in India; ancient DNA studies, planned lanes & terracotta wheels.', x: 170, y: 204 },
      { id: 'ivc-banawali', name: 'Banawali', role: 'Ghaggar Basin (Haryana)', archaeologyOrEvent: 'Radial streets, terracotta plough model, high-quality barley finds.', x: 158, y: 196 },
      { id: 'ivc-kalibangan', name: 'Kalibangan', role: 'Ghaggar-Hakra (Rajasthan)', archaeologyOrEvent: 'World\'s earliest ploughed field furrows, seven fire altars & camel bones.', x: 135, y: 215 },
      { id: 'ivc-dholavira', name: 'Dholavira (UNESCO)', role: 'Khadir Bet, Kutch (Gujarat)', archaeologyOrEvent: '3-tier town plan (Citadel-Middle-Lower), cascading stone water reservoirs, 10-sign signboard.', x: 74, y: 325 },
      { id: 'ivc-lothal', name: 'Lothal', role: 'Gulf of Khambhat (Gujarat)', archaeologyOrEvent: 'World\'s oldest artificial brick tidal dockyard, bead-making factory & rice husk.', x: 105, y: 352 },
    ],
  },
  {
    id: 'historical-maurya',
    eraNumber: 2,
    title: 'II. Mauryan Empire (322–185 BCE)',
    period: '322–185 BCE',
    capital: 'Pataliputra (Magadha)',
    summary: 'India\'s first pan-Indian centralized empire founded by Chandragupta Maurya & Ashoka—stretching from Hindukush to Karnataka, unified by Uttarapatha/Dakshinapatha highways and Rock/Pillar Edicts.',
    routePaths: [],
    sites: [
      { id: 'mau-taxila', name: 'Taxila', role: 'NW Viceroyalty & Seat of Learning', archaeologyOrEvent: 'Chanakya\'s university; Shahbazgarhi & Mansehra Kharoshthi Rock Edicts nearby.', x: 128, y: 88 },
      { id: 'mau-kosala', name: 'Kosala (Shravasti)', role: 'Northern Mahajanapada', archaeologyOrEvent: 'Key Buddhist centre near Lumbini (Rummindei Pillar Edict exempting Bali tax).', x: 288, y: 225 },
      { id: 'mau-kashi', name: 'Kashi & Sarnath', role: 'Ashoka Lion Capital', archaeologyOrEvent: 'Buddha\'s First Sermon (Dharmachakrapravartana); National Emblem Lion Pillar.', x: 315, y: 252 },
      { id: 'mau-magadha', name: 'Magadha (Pataliputra)', role: 'Imperial Capital', archaeologyOrEvent: '80-pillared Mauryan hall (Kumrahar); Megasthenes\' Indica; 3rd Buddhist Council.', x: 365, y: 255 },
      { id: 'mau-avanti', name: 'Avanti (Ujjain)', role: 'Western Viceroyalty', archaeologyOrEvent: 'Ashoka served as Viceroy before ascending throne; major iron & trade nexus.', x: 196, y: 318 },
      { id: 'mau-girnar', name: 'Girnar (Junagadh)', role: 'Major Rock Edict XIV', archaeologyOrEvent: 'Bears inscriptions of Ashoka, Rudradaman (Sudarshana Lake), and Skandagupta.', x: 75, y: 356 },
      { id: 'mau-dhauli', name: 'Dhauli (Kalinga)', role: 'Kalinga Rock Edicts', archaeologyOrEvent: 'Kalinga War remorse (MRE XIII); rock-cut Dhauli elephant sculpture.', x: 365, y: 365 },
      { id: 'mau-maski', name: 'Maski (Karnataka)', role: 'Southern Minor Rock Edict', archaeologyOrEvent: 'First inscription (1915) explicitly naming "Devanampiya Ashoka".', x: 205, y: 492 },
    ],
  },
  {
    id: 'historical-satavahana-chola',
    eraNumber: 3,
    title: 'III. Satavahanas & Sangam Cholas (200 BCE–300 CE)',
    period: '200 BCE–300 CE',
    capital: 'Pratishthana (Paithan) & Uraiyur / Puhar',
    summary: 'Post-Mauryan Deccan powerhouse under Gautamiputra Satakarni bridging North & South India, flourishing alongside the three Sangam Tamilakam crowns (Chola, Chera, Pandya) & Roman spice maritime trade.',
    routePaths: [],
    sites: [
      { id: 'sat-pratishthana', name: 'Pratishthana (Paithan)', role: 'Satavahana Imperial Capital', archaeologyOrEvent: 'Godavari-bank capital; center of Prakrit literature (Gatha Saptasati by Hala) & textile trade.', x: 185, y: 405 },
      { id: 'sat-nasik', name: 'Nasik & Karle Caves', role: 'Western Deccan Chaityas & Inscriptions', archaeologyOrEvent: 'Gautamiputra Satakarni\'s Nashik Prasasti ("Ekabrahmana"); rock-cut Buddhist Chaitya halls.', x: 145, y: 390 },
      { id: 'sat-amaravati', name: 'Amaravati (Dhanyakataka)', role: 'Eastern Satavahana Capital & Mahachaitya', archaeologyOrEvent: 'White marble Buddhist stupa on Krishna riverbanks; hub of Vajrayana/Mahayana art.', x: 300, y: 460 },
      { id: 'sat-urayur', name: 'Uraiyur (Tiruchirappalli)', role: 'Early Sangam Chola Capital', archaeologyOrEvent: 'Renowned in Sangam poetry for fine muslin textiles & Karikala Chola\'s Kaveri Grand Anicut (Kallanai).', x: 240, y: 585 },
      { id: 'sat-puhar', name: 'Puhar (Kaveripattinam)', role: 'Chola Emporium Port', archaeologyOrEvent: 'Celebrated in Silappadikaram & Pattinappalai for international ships & brick wharf excavations.', x: 268, y: 588 },
      { id: 'sat-muziris', name: 'Muziris (Kodungallur)', role: 'Chera Spice Port', archaeologyOrEvent: 'Roman gold coins exchanged for Malabar black pepper ("Yavanapriya"); Pattanam excavations.', x: 185, y: 595 },
      { id: 'sat-madurai', name: 'Madurai (Korkai)', role: 'Pandya Capital & Sangam Assemblies', archaeologyOrEvent: 'Patronized the Three Tamil Sangams & renowned Korkai pearl fisheries.', x: 238, y: 618 },
    ],
  },
  {
    id: 'historical-gupta',
    eraNumber: 4,
    title: 'IV. Gupta Empire & Vakatakas (319–550 CE)',
    period: '319–550 CE',
    capital: 'Pataliputra & Ujjain (Gupta) • Nandivardhana (Vakataka)',
    summary: 'Classical Golden Age of Sanskrit literature (Kalidasa), astronomy (Aryabhata), Nalanda Mahavihara, and Nagara stone temples—allied matrimonially in Deccan with the Vakatakas who patronized Ajanta.',
    routePaths: [],
    sites: [
      { id: 'gup-pataliputra', name: 'Pataliputra & Nalanda', role: 'Gupta Imperial Core & Mahavihara', archaeologyOrEvent: 'Nalanda founded by Kumaragupta I; Aryabhata\'s breakthroughs in zero & decimal system.', x: 368, y: 258 },
      { id: 'gup-prayag', name: 'Prayagraj (Allahabad)', role: 'Samudragupta\'s Prayag Prashasti', archaeologyOrEvent: 'Harishena\'s Sanskrit pillar inscription detailing Samudragupta\'s Aryavarta & Dakshinapatha campaigns.', x: 295, y: 256 },
      { id: 'gup-ujjain', name: 'Ujjain', role: 'Chandragupta II\'s Western Capital', archaeologyOrEvent: 'Seat of Kalidasa & Navaratnas after Shaka victory; prime meridian of Indian astronomy.', x: 196, y: 318 },
      { id: 'gup-deogarh', name: 'Deogarh (Dashavatara)', role: 'Early Nagara Temple', archaeologyOrEvent: 'Panchayatana Gupta stone temple with curvilinear Shikhara & Sheshashayi Vishnu relief.', x: 232, y: 288 },
      { id: 'gup-nandivardhana', name: 'Nandivardhana (Nagpur)', role: 'Vakataka Capital', archaeologyOrEvent: 'Capital of Pravarasena & Prabhavatigupta (daughter of Chandragupta II) linking North & Deccan.', x: 250, y: 360 },
      { id: 'gup-ajanta', name: 'Ajanta Caves (UNESCO)', role: 'Vakataka Mural Masterpiece', archaeologyOrEvent: 'Caves 16, 17 & 19 excavated under Harishena Vakataka with Padmapani & Jataka frescoes.', x: 170, y: 382 },
      { id: 'gup-tamralipti', name: 'Tamralipti (Tamluk)', role: 'Eastern Gupta Port', archaeologyOrEvent: 'Fa-Hien embarked homeward to China; gateway to Suvarnabhumi (SE Asia).', x: 398, y: 305 },
    ],
  },
  {
    id: 'historical-kakatiya',
    eraNumber: 5,
    title: 'V. Kakatiya Dynasty of Warangal & Deccan Kingdoms (1163–1323 CE)',
    period: '1163–1323 CE',
    capital: 'Orugallu (Warangal)',
    summary: 'Telangana\'s illustrious Kakatiya empire (Ganapati Deva, Rani Rudrama Devi, Prataparudra)—pioneers of chain-tank irrigation, Motupalli maritime charters, Trikuta Vesara architecture, and contemporaries of Yadavas & Hoysalas.',
    routePaths: [],
    sites: [
      { id: 'kak-orugallu', name: 'Orugallu (Warangal Fort)', role: 'Kakatiya Imperial Capital', archaeologyOrEvent: 'Iconic concentric mud/granite rings, Kakatiya Kala Thoranam gateways & Svayambhu Shiva temple.', x: 270, y: 432 },
      { id: 'kak-ramappa', name: 'Ramappa Temple (UNESCO)', role: 'Palampet Sandbox Temple (1213 CE)', archaeologyOrEvent: 'Floating bricks, sandbox foundation seismic engineering, sculpted Perini dance brackets (Rudreswara).', x: 282, y: 424 },
      { id: 'kak-thousand-pillar', name: 'Thousand Pillar Temple', role: 'Hanamkonda Trikuta Shrine (1163 CE)', archaeologyOrEvent: 'Built by Rudradeva (Prataparudra I) in star-shaped Vesara style honoring Shiva, Vishnu & Surya.', x: 264, y: 428 },
      { id: 'kak-motupalli', name: 'Motupalli Spice Port', role: 'Kakatiya Maritime Emporium', archaeologyOrEvent: 'Ganapati Deva\'s Abhaya Sasana guaranteed safety & low tariffs to foreign merchants; praised by Marco Polo.', x: 298, y: 472 },
      { id: 'kak-devagiri', name: 'Devagiri (Daulatabad)', role: 'Yadava Kingdom Capital', archaeologyOrEvent: 'Northern Deccan contemporary of Kakatiyas; later targeted by Alauddin Khalji & Muhammad bin Tughluq.', x: 172, y: 392 },
      { id: 'kak-dwarasamudra', name: 'Dwarasamudra (Halebidu)', role: 'Hoysala Capital', archaeologyOrEvent: 'Southern Deccan soapstone Vesara masterpieces (Belur, Halebidu, Somnathpura UNESCO).', x: 196, y: 528 },
      { id: 'kak-kanchi', name: 'Kanchipuram', role: 'Southern Chola-Pandya Frontier', archaeologyOrEvent: 'Ganapati Deva\'s southern campaigns reached Kanchi, balancing Pandyas & Cholas.', x: 266, y: 545 },
    ],
  },
  {
    id: 'historical-mughal',
    eraNumber: 6,
    title: 'VI. Mughal Empire at Peak (1526–1707 CE)',
    period: '1526–1707 CE',
    capital: 'Delhi (Shahjahanabad) & Agra / Fatehpur Sikri',
    summary: 'Early modern gunpowder empire from Kabul & Kashmir to Bengal & Carnatic—characterized by Mansabdari–Zabt administration, Indo-Persian Charbagh architecture, Grand Trunk Road trade & Surat port.',
    routePaths: [],
    sites: [
      { id: 'mug-lahore', name: 'Lahore', role: 'Akbar\'s Northern Capital (1584–98)', archaeologyOrEvent: 'Badshahi Mosque, Shalimar Gardens & western Grand Trunk bastion.', x: 142, y: 150 },
      { id: 'mug-panipat', name: 'Panipat', role: 'Three Pivotal Battles (1526, 1556, 1761)', archaeologyOrEvent: 'Babur vs Ibrahim Lodi (1526), Akbar vs Hemu (1556), Marathas vs Abdali (1761).', x: 188, y: 196 },
      { id: 'mug-delhi', name: 'Delhi (Shahjahanabad)', role: 'Imperial Capital', archaeologyOrEvent: 'Humayun\'s Tomb, Red Fort, Jama Masjid & Chandni Chowk.', x: 196, y: 215 },
      { id: 'mug-fatehpur', name: 'Agra & Fatehpur Sikri', role: 'Akbar & Shah Jahan\'s Heartland', archaeologyOrEvent: 'Buland Darwaza, Ibadat Khana (Sulh-i-Kul), Taj Mahal & Agra Fort.', x: 218, y: 242 },
      { id: 'mug-surat', name: 'Surat Port', role: 'Bab-ul-Makkah (Western Maritime Gateway)', archaeologyOrEvent: 'Premier Mughal port for Hajj & bullion trade; English factory (1613).', x: 122, y: 374 },
      { id: 'mug-burhanpur', name: 'Burhanpur', role: 'Khandesh Deccan Gateway', archaeologyOrEvent: 'Mughal military staging base on the Tapi crossing; Mughal-era underground Karez water system.', x: 188, y: 365 },
      { id: 'mug-golconda', name: 'Golconda & Bijapur', role: 'Deccan Annexations (1686–87)', archaeologyOrEvent: 'Subjugated by Aurangzeb; Gol Gumbaz, Charminar & Koh-i-Noor diamond mines.', x: 245, y: 452 },
      { id: 'mug-dhaka', name: 'Dhaka (Jahangirnagar)', role: 'Subah Bengal Capital', archaeologyOrEvent: 'Muslin textile export powerhouse & riverine Mughal eastern frontier.', x: 432, y: 292 },
    ],
  },
  {
    id: 'historical-maratha-vijayanagara',
    eraNumber: 7,
    title: 'VII. Maratha Confederacy & Vijayanagara',
    period: '1336–1818 CE',
    capital: 'Raigad / Pune (Maratha) & Hampi (Vijayanagara)',
    summary: 'Indigenous Deccan-Peninsular powers: Vijayanagara Empire (1336–1646 CE) on the Tungabhadra defending South Indian heritage, followed by Chhatrapati Shivaji Maharaj\'s Swarajya & the 18th-century Maratha Confederacy (Peshwa, Scindia, Holkar, Gaekwad).',
    routePaths: [],
    sites: [
      { id: 'mar-raigad', name: 'Raigad Fort', role: 'Chhatrapati Shivaji\'s Coronation Capital (1674)', archaeologyOrEvent: 'Sahyadri hill fortress where Shivaji Maharaj was crowned Chhatrapati with Ashtapradhan council.', x: 132, y: 422 },
      { id: 'mar-pune', name: 'Pune (Shaniwar Wada)', role: 'Peshwa Executive Seat', archaeologyOrEvent: 'Administrative hub of the Maratha Confederacy under Bajirao I & Nanasaheb Peshwa.', x: 144, y: 416 },
      { id: 'mar-satara', name: 'Satara', role: 'Royal Seat (Shahuji)', archaeologyOrEvent: 'Nominal Chhatrapati capital from 1708; later first victim of Dalhousie\'s Doctrine of Lapse (1848).', x: 148, y: 436 },
      { id: 'mar-hampi', name: 'Hampi (Vijayanagara)', role: 'Tungabhadra Imperial Capital', archaeologyOrEvent: 'Krishnadevaraya\'s Golden Age; Vitthala Stone Chariot, Hazara Rama Temple; Battle of Talikota (1565).', x: 205, y: 498 },
      { id: 'mar-thanjavur', name: 'Thanjavur (Tanjore)', role: 'Southern Maratha Principality', archaeologyOrEvent: 'Founded by Ekoji (Venkoji); Serfoji II\'s Saraswati Mahal Library & Carnatic synthesis.', x: 256, y: 590 },
      { id: 'mar-baroda', name: 'Baroda (Vadodara)', role: 'Gaekwad Confederacy Seat', archaeologyOrEvent: 'Gujarat Maratha power center balancing coastal Malwa–Surat routes.', x: 120, y: 342 },
      { id: 'mar-indore', name: 'Indore (Malwa)', role: 'Holkar Dynasty Seat', archaeologyOrEvent: 'Ahilyabai Holkar rebuilt Kashi Vishwanath, Somnath & pan-Indian ghats and dharamshalas.', x: 178, y: 332 },
      { id: 'mar-gwalior', name: 'Gwalior', role: 'Scindia (Shinde) Northern Bastion', archaeologyOrEvent: 'Mahadji Scindia restored Shah Alam II to Delhi throne as Maratha protectorate (1771–1803).', x: 215, y: 270 },
    ],
  },
  {
    id: 'historical-freedom',
    eraNumber: 8,
    title: 'VIII. Revolt of 1857 & 1947 Integration',
    period: '1857–1950 CE',
    capital: 'New Delhi (1857 Restoration Hub & 1947 Constituent Assembly)',
    summary: 'From the 1857 First War of Independence across Meerut–Delhi–Awadh–Bundelkhand and Gandhian Satyagrahas (Champaran, Dandi Salt March) to Sardar Patel & V.P. Menon\'s 1947–50 integration of 565 Princely States.',
    routePaths: [],
    sites: [
      { id: 'fre-meerut', name: 'Meerut & Delhi (1857)', role: '1857 Uprising Epicentre', archaeologyOrEvent: 'Sepoys marched May 10, 1857 proclaiming Bahadur Shah Zafar Emperor; later 1947 Constituent Assembly hub.', x: 202, y: 212 },
      { id: 'fre-lucknow', name: 'Lucknow & Kanpur', role: 'Begum Hazrat Mahal & Nana Saheb (1857)', archaeologyOrEvent: 'Awadh uprising & 1916 INC Lucknow Pact reuniting Moderates–Extremists.', x: 266, y: 238 },
      { id: 'fre-jhansi', name: 'Jhansi & Gwalior', role: 'Rani Lakshmibai & Tatya Tope', archaeologyOrEvent: 'Heroic resistance against Dalhousie\'s Doctrine of Lapse.', x: 225, y: 278 },
      { id: 'fre-arrah', name: 'Arrah & Champaran', role: 'Kunwar Singh (1857) & Gandhi (1917)', archaeologyOrEvent: 'Kunwar Singh led Bihar\'s 1857 revolt; Champaran marked Gandhi\'s 1st Indian Civil Disobedience.', x: 348, y: 252 },
      { id: 'fre-dandi', name: 'Sabarmati & Dandi', role: 'Salt March (Mar–Apr 1930)', archaeologyOrEvent: '240-mile march from Sabarmati Ashram to Dandi coast breaking British salt monopoly.', x: 112, y: 358 },
      { id: 'fre-junagadh', name: 'Junagadh (1948)', role: 'Plebiscite Integration', archaeologyOrEvent: 'Nawab acceded to Pakistan despite Hindu majority; integrated via popular plebiscite (Feb 1948).', x: 75, y: 356 },
      { id: 'fre-hyderabad', name: 'Hyderabad (1948)', role: 'Operation Polo Integration', archaeologyOrEvent: 'Sept 1948 police action integrated the largest Princely State into the Indian Union.', x: 252, y: 452 },
      { id: 'fre-srinagar', name: 'Srinagar / J&K (1947)', role: 'Instrument of Accession (Oct 26, 1947)', archaeologyOrEvent: 'Maharaja Hari Singh signed Accession following tribal invasion.', x: 165, y: 92 },
    ],
  },
];

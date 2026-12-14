import { WORLD_COUNTRIES, WorldCountryProfile } from './mapsLayersData';
import { WORLD_COUNTRY_GEO_NAME } from './realGeoCoordinates';

export type WorldContinent = 'Asia' | 'Europe' | 'Africa' | 'Americas' | 'Oceania';

export interface SovereignNationEntry {
  id: string;
  name: string;
  displayLabel: string;
  geoName?: string;
  continent: WorldContinent;
  region: string;
  capital: string;
  currency: string;
  latLon: [number, number];
  isMicroStatePin: boolean;
  isKeyPartner: boolean;
  profile: WorldCountryProfile;
}

export const KEY_PARTNER_IDS = [
  'india',
  'usa',
  'russia',
  'china',
  'japan',
  'france',
  'uae',
  'australia',
] as const;

type CompactNationRow = [
  name: string,
  continent: WorldContinent,
  capital: string,
  region: string,
  currency: string,
  lat: number,
  lon: number,
  geoName?: string,
  note?: string,
  groupings?: string[],
];

// Complete sovereign nations catalog (~195 UN member/observer states + Taiwan)
const COMPACT_NATIONS: CompactNationRow[] = [
  // ASIA
  ['Afghanistan', 'Asia', 'Kabul', 'South-Central Asia', 'Afghan Afghani (AFN)', 33.94, 67.71, 'Afghanistan', 'Landlocked Wakhan Corridor crossroads; India-built Salma Dam (Herat), Zaranj–Delaram Highway, and Chabahar–INSTC access.', ['SAARC', 'SCO (Observer)']],
  ['Armenia', 'Asia', 'Yerevan', 'West Asia (South Caucasus)', 'Armenian Dram (AMD)', 40.07, 45.04, 'Armenia', 'INSTC & South Caucasus connectivity partner; growing India–Armenia defence & cultural exchanges.', ['EAEU', 'CSTO']],
  ['Azerbaijan', 'Asia', 'Baku', 'West Asia (Caspian)', 'Azerbaijani Manat (AZN)', 40.14, 47.58, 'Azerbaijan', 'Caspian littoral node along the International North–South Transport Corridor (INSTC); COP29 host (2024).', ['NAM', 'OIC']],
  ['Bahrain', 'Asia', 'Manama', 'West Asia (Persian Gulf)', 'Bahraini Dinar (BHD)', 26.23, 50.59, undefined, 'Strategic Gulf island state hosting US 5th Fleet HQ & 350,000+ Indian diaspora; RuPay UPI remittance linkage.', ['GCC', 'Arab League']],
  ['Bangladesh', 'Asia', 'Dhaka', 'South Asia', 'Bangladeshi Taka (BDT)', 23.68, 90.36, 'Bangladesh', 'India’s largest trading partner in South Asia; 4,096 km border (100th Constitutional Amendment LBA), Padma/Teesta basins, Mongla & Chattogram access.', ['BIMSTEC', 'SAARC', 'IORA', 'BBIN']],
  ['Bhutan', 'Asia', 'Thimphu', 'South Asia (Himalayas)', 'Ngultrum (BTN)', 27.51, 90.43, 'Bhutan', 'Time-tested Himalayan partner; Punatsangchhu, Mangdechhu & Chukha hydro projects, Gelephu Mindfulness City, and Doklam tri-junction proximity.', ['BIMSTEC', 'SAARC', 'BBIN']],
  ['Brunei', 'Asia', 'Bandar Seri Begawan', 'Southeast Asia (Borneo)', 'Brunei Dollar (BND)', 4.54, 114.73, 'Brunei', 'ASEAN & Act East energy/space telemetry partner on northern Borneo coast; elevated ties during 2024 PM visit.', ['ASEAN', 'Commonwealth']],
  ['Cambodia', 'Asia', 'Phnom Penh', 'Southeast Asia', 'Cambodian Riel (KHR)', 12.57, 104.99, 'Cambodia', 'Mekong–Ganga Cooperation partner; ASI conservation of Angkor Wat & Ta Prohm temples.', ['ASEAN', 'Mekong–Ganga']],
  ['China', 'Asia', 'Beijing', 'East Asia', 'Renminbi / Yuan (CNY)', 35.86, 104.2, 'China'],
  ['East Timor', 'Asia', 'Dili', 'Southeast Asia (Timor Sea)', 'US Dollar (USD)', -8.87, 125.73, 'East Timor', 'Newest ASEAN member-in-process; India announced new Embassy in Dili under Delhi–Dili Act East outreach.', ['ASEAN (Accession)', 'CPLP']],
  ['Georgia', 'Asia', 'Tbilisi', 'West Asia (Caucasus / Black Sea)', 'Georgian Lari (GEL)', 42.32, 43.36, 'Georgia', 'Black Sea–Caucasus transit corridor linking Caspian energy to Europe; hosts St. Queen Ketevan relics.', ['EU Candidate']],
  ['India (Bharat)', 'Asia', 'New Delhi', 'South Asia', 'Indian Rupee (INR)', 22.4, 79.2, 'India'],
  ['Indonesia', 'Asia', 'Jakarta / Nusantara', 'Southeast Asia', 'Indonesian Rupiah (IDR)', -0.79, 113.92, 'Indonesia'],
  ['Iran', 'Asia', 'Tehran', 'West Asia', 'Iranian Rial (IRR)', 32.43, 53.69, 'Iran'],
  ['Iraq', 'Asia', 'Baghdad', 'West Asia (Fertile Crescent)', 'Iraqi Dinar (IQD)', 33.22, 43.68, 'Iraq', 'Consistently among India’s top 2–3 crude oil suppliers; Basra oilfields and ancient Indus–Mesopotamia trade links.', ['OPEC', 'Arab League']],
  ['Israel', 'Asia', 'Jerusalem (India Embassy in Tel Aviv)', 'West Asia (Levant)', 'Israeli New Shekel (ILS)', 31.05, 34.85, 'Israel', 'Key defence-tech, precision agriculture (Centres of Excellence), water desalination, and I2U2 / Haifa Port connectivity partner.', ['I2U2', 'IMEC']],
  ['Japan', 'Asia', 'Tokyo', 'East Asia', 'Japanese Yen (JPY)', 36.2, 138.25, 'Japan'],
  ['Jordan', 'Asia', 'Amman', 'West Asia (Levant)', 'Jordanian Dinar (JOD)', 30.59, 36.24, 'Jordan', 'Strategic Levantine phosphate/fertilizer joint venture (JIFCO) and IMEC rail transit bridge.', ['IMEC', 'Arab League']],
  ['Kazakhstan', 'Asia', 'Astana', 'Central Asia', 'Kazakhstani Tenge (KZT)', 48.02, 66.92, 'Kazakhstan', 'World’s largest landlocked nation and leading uranium supplier; key civil nuclear fuel supplier to India (KAZIND exercise).', ['SCO', 'EAEU', 'India–Central Asia']],
  ['Kuwait', 'Asia', 'Kuwait City', 'West Asia (Persian Gulf)', 'Kuwaiti Dinar (KWD)', 29.31, 47.48, 'Kuwait', 'Major Gulf oil supplier and home to ~1M Indian expatriates; elevated to Strategic Partnership.', ['GCC', 'OPEC']],
  ['Kyrgyzstan', 'Asia', 'Bishkek', 'Central Asia', 'Kyrgyzstani Som (KGS)', 41.2, 74.77, 'Kyrgyzstan', 'Tian Shan mountain state; high-altitude joint special forces exercise Khanjar and SCO counter-terror partner.', ['SCO', 'EAEU', 'India–Central Asia']],
  ['Laos', 'Asia', 'Vientiane', 'Southeast Asia', 'Lao Kip (LAK)', 19.86, 102.5, 'Laos', 'Only landlocked ASEAN state; Mekong–Ganga partner & Vat Phou heritage restoration by ASI.', ['ASEAN', 'Mekong–Ganga']],
  ['Lebanon', 'Asia', 'Beirut', 'West Asia (Levant)', 'Lebanese Pound (LBP)', 33.85, 35.86, 'Lebanon', 'Eastern Mediterranean state; India maintains major UNIFIL peacekeeping infantry battalion along the Blue Line.', ['Arab League', 'UNIFIL']],
  ['Malaysia', 'Asia', 'Kuala Lumpur', 'Southeast Asia (Malacca)', 'Malaysian Ringgit (MYR)', 4.21, 101.98, 'Malaysia', 'Malacca Strait littoral state; major palm oil & semiconductor supply chain hub and BRICS Partner country.', ['ASEAN', 'IORA', 'BRICS Partner']],
  ['Maldives', 'Asia', 'Malé', 'Indian Ocean Region (IOR)', 'Maldivian Rufiyaa (MVR)', 3.2, 73.22, undefined, 'Strategic Indian Ocean archipelago astride Eight Degree Channel; Greater Malé Connectivity Project (GMCP), Colombo Security Conclave & SAGAR.', ['SAARC', 'Colombo Security Conclave']],
  ['Mongolia', 'Asia', 'Ulaanbaatar', 'East-Central Asia', 'Mongolian Tögrög (MNT)', 46.86, 103.85, 'Mongolia', 'India’s "Third Neighbour" and spiritual partner; $1B Line of Credit for Mongol Refinery (Nomadic Elephant exercise).', ['Nomadic Elephant']],
  ['Myanmar', 'Asia', 'Naypyidaw', 'Southeast Asia / Bay of Bengal', 'Myanmar Kyat (MMK)', 21.92, 95.96, 'Myanmar', 'India’s land bridge to ASEAN (Act East Policy); Kaladan Multi-Modal Transit Project (Sittwe Port) & IMT Trilateral Highway.', ['ASEAN', 'BIMSTEC', 'Mekong–Ganga']],
  ['Nepal', 'Asia', 'Kathmandu', 'South Asia (Himalayas)', 'Nepalese Rupee (NPR)', 28.39, 84.12, 'Nepal', '1950 Treaty of Peace and Friendship; open border, Mahakali/Arun hydropower cooperation, and Surya Kiran exercise.', ['BIMSTEC', 'SAARC', 'BBIN']],
  ['North Korea', 'Asia', 'Pyongyang', 'East Asia', 'North Korean Won (KPW)', 40.34, 127.51, 'North Korea', 'Korean Peninsula nuclear proliferation & UNSC sanctions flashpoint affecting Northeast Asian security.', ['UN']],
  ['Oman', 'Asia', 'Muscat', 'West Asia (Arabian Sea)', 'Omani Rial (OMR)', 21.47, 55.98, 'Oman', 'India’s closest Gulf maritime partner; Port of Duqm strategic naval logistics access near Strait of Hormuz.', ['GCC', 'IORA']],
  ['Pakistan', 'Asia', 'Islamabad', 'South Asia', 'Pakistani Rupee (PKR)', 30.38, 69.35, 'Pakistan', 'Western neighbour along the Radcliffe Line / LoC; Indus Waters Treaty (1960), Kartarpur Corridor, and CPEC western corridor.', ['SCO', 'SAARC', 'OIC']],
  ['Palestine (West Bank)', 'Asia', 'Ramallah / East Jerusalem', 'West Asia (Levant)', 'Israeli Shekel / Jordanian Dinar', 31.95, 35.23, 'West Bank', 'UN Observer State; India champions a sovereign, independent State of Palestine living side-by-side with Israel in peace.', ['UN Observer', 'NAM']],
  ['Philippines', 'Asia', 'Manila', 'Southeast Asia (Western Pacific)', 'Philippine Peso (PHP)', 12.88, 121.77, 'Philippines', 'Key Indo-Pacific partner; first international export customer for India’s BrahMos supersonic cruise missile.', ['ASEAN']],
  ['Qatar', 'Asia', 'Doha', 'West Asia (Persian Gulf)', 'Qatari Riyal (QAR)', 25.35, 51.18, 'Qatar', 'India’s largest LNG supplier (~48% LNG imports) and major Gulf diaspora hub.', ['GCC']],
  ['Saudi Arabia', 'Asia', 'Riyadh', 'West Asia (Gulf)', 'Saudi Riyal (SAR)', 23.89, 45.08, 'Saudi Arabia', 'Anchor of IMEC railway–port corridor, top crude oil supplier to India, 2.4M+ Indian diaspora, Strategic Partnership Council.', ['GCC', 'G20', 'OPEC+', 'IMEC']],
  ['Singapore', 'Asia', 'Singapore', 'Southeast Asia (Malacca Strait)', 'Singapore Dollar (SGD)', 1.35, 103.82, undefined, 'Financial & semiconductor gateway on the Malacca Strait; India’s largest source of FDI inflows, UPI–PayNow linkage, and SIMBEX naval exercise.', ['ASEAN', 'IORA', 'Commonwealth']],
  ['South Korea', 'Asia', 'Seoul', 'East Asia', 'South Korean Won (KRW)', 35.91, 127.77, 'South Korea', 'Special Strategic Partnership; K9 Vajra howitzer co-production, CEPA trade pact, and shipbuilding/electronics ties.', ['G20', 'OECD']],
  ['Sri Lanka', 'Asia', 'Sri Jayawardenepura Kotte', 'Indian Ocean Region', 'Sri Lankan Rupee (LKR)', 7.87, 80.77, 'Sri Lanka', 'Strategically astride East–West SLOCs; Trincomalee oil tank farms, Hambantota Port, and Katchatheevu maritime boundary.', ['BIMSTEC', 'IORA', 'SAARC', 'CSC']],
  ['Syria', 'Asia', 'Damascus', 'West Asia (Levant)', 'Syrian Pound (SYP)', 34.8, 38.99, 'Syria', 'Eastern Mediterranean–Euphrates crossroads; post-2024 political transition monitored for West Asian stability.', ['Arab League']],
  ['Taiwan', 'Asia', 'Taipei', 'East Asia (Western Pacific)', 'New Taiwan Dollar (TWD)', 23.7, 120.96, 'Taiwan', 'Global semiconductor foundry hub (TSMC) across the Taiwan Strait; growing India–Taiwan electronics & Foxconn supply-chain partnership.', ['APEC', 'WTO']],
  ['Tajikistan', 'Asia', 'Dushanbe', 'Central Asia', 'Tajikistani Somoni (TJS)', 38.86, 71.28, 'Tajikistan', 'Nearest Central Asian state to India across the Wakhan Corridor; Pamir hydro potential and SCO security dialogue.', ['SCO', 'India–Central Asia']],
  ['Thailand', 'Asia', 'Bangkok', 'Southeast Asia', 'Thai Baht (THB)', 15.87, 100.99, 'Thailand', 'Maritime neighbour across Andaman Sea; IMT Trilateral Highway eastern terminus & BIMSTEC host.', ['ASEAN', 'BIMSTEC', 'IORA', 'BRICS Partner']],
  ['Turkey', 'Asia', 'Ankara', 'Eurasia (Bosporus)', 'Turkish Lira (TRY)', 38.96, 35.24, 'Turkey', 'Controls Bosporus & Dardanelles Straits (Montreux Convention 1936); Black Sea Grain corridor & NATO member.', ['NATO', 'G20', 'OIC']],
  ['Turkmenistan', 'Asia', 'Ashgabat', 'Central Asia', 'Turkmenistan Manat (TMT)', 38.97, 59.56, 'Turkmenistan', 'UN-recognized Permanent Neutrality; Ashgabat Agreement corridor and TAPI natural gas pipeline origin.', ['Ashgabat Agreement']],
  ['United Arab Emirates', 'Asia', 'Abu Dhabi', 'West Asia (Gulf)', 'UAE Dirham (AED)', 23.42, 53.85, 'United Arab Emirates'],
  ['Uzbekistan', 'Asia', 'Tashkent', 'Central Asia', 'Uzbekistani Som (UZS)', 41.38, 64.59, 'Uzbekistan', 'Double-landlocked Silk Road heartland; DUSTLIK joint exercise and Chabahar connectivity partner.', ['SCO', 'India–Central Asia']],
  ['Vietnam', 'Asia', 'Hanoi', 'Southeast Asia', 'Vietnamese Dong (VND)', 14.06, 108.28, 'Vietnam', 'Comprehensive Strategic Partner; ONGC Videsh South China Sea blocks, VINBAX exercise & INS Kirpan transfer.', ['ASEAN', 'Mekong–Ganga']],
  ['Yemen', 'Asia', 'Sanaa', 'West Asia (Bab-el-Mandeb)', 'Yemeni Rial (YER)', 15.55, 48.52, 'Yemen', 'Borders Bab-el-Mandeb strait & Socotra Island; Red Sea maritime security trigger for Indian Navy Op Sankalp.', ['Arab League']],

  // EUROPE
  ['Albania', 'Europe', 'Tirana', 'Southeastern Europe (Balkans)', 'Albanian Lek (ALL)', 41.15, 20.17, 'Albania', 'Adriatic–Ionian coastal state; NATO ally and EU accession candidate.', ['NATO', 'OSCE']],
  ['Andorra', 'Europe', 'Andorra la Vella', 'Southwestern Europe (Pyrenees)', 'Euro (EUR)', 42.55, 1.6, undefined, 'Pyrenean parliamentary co-principality between France and Spain.', ['UN', 'OSCE']],
  ['Austria', 'Europe', 'Vienna', 'Central Europe', 'Euro (EUR)', 47.52, 14.55, 'Austria', 'Neutral EU member hosting IAEA, UNIDO, OPEC & OSCE headquarters in Vienna.', ['EU', 'OSCE']],
  ['Belarus', 'Europe', 'Minsk', 'Eastern Europe', 'Belarusian Ruble (BYN)', 53.71, 27.95, 'Belarus', 'Major global potash fertilizer exporter vital for Indian agriculture & Union State partner of Russia.', ['EAEU', 'CSTO', 'SCO']],
  ['Belgium', 'Europe', 'Brussels', 'Western Europe', 'Euro (EUR)', 50.5, 4.47, 'Belgium', 'De facto capital of the European Union & NATO HQ; Antwerp–Surat global diamond polishing corridor.', ['EU', 'NATO']],
  ['Bosnia and Herzegovina', 'Europe', 'Sarajevo', 'Southeastern Europe (Balkans)', 'Convertible Mark (BAM)', 43.92, 17.68, 'Bosnia and Herzegovina', 'Post-Dayton federated Balkan republic along the Adriatic hinterland.', ['UN', 'OSCE']],
  ['Bulgaria', 'Europe', 'Sofia', 'Southeastern Europe (Black Sea)', 'Bulgarian Lev (BGN)', 42.73, 25.49, 'Bulgaria', 'Black Sea EU/NATO frontier state along southeastern European energy routes.', ['EU', 'NATO']],
  ['Croatia', 'Europe', 'Zagreb', 'Southeastern Europe (Adriatic)', 'Euro (EUR)', 45.1, 15.2, 'Croatia', 'Adriatic EU/Eurozone gateway state connecting Central Europe to Mediterranean shipping.', ['EU', 'NATO']],
  ['Cyprus', 'Europe', 'Nicosia', 'Eastern Mediterranean', 'Euro (EUR)', 35.13, 33.43, 'Cyprus', 'EU member in Eastern Mediterranean; key maritime shipping registry and India–EU FDI partner.', ['EU', 'Commonwealth']],
  ['Czech Republic', 'Europe', 'Prague', 'Central Europe', 'Czech Koruna (CZK)', 49.82, 15.47, 'Czech Republic', 'Industrial engineering & defence manufacturing hub (Tatra trucks in India).', ['EU', 'NATO']],
  ['Denmark', 'Europe', 'Copenhagen', 'Northern Europe (Nordic)', 'Danish Krone (DKK)', 56.26, 9.5, 'Denmark', 'India–Denmark Green Strategic Partnership (offshore wind, water, circular economy) & controls Danish Straits.', ['EU', 'NATO', 'Arctic Council']],
  ['Estonia', 'Europe', 'Tallinn', 'Northern Europe (Baltics)', 'Euro (EUR)', 58.6, 25.01, 'Estonia', 'World pioneer in e-governance & cyber defence (NATO CCDCOE), partnering with India on DPI.', ['EU', 'NATO']],
  ['Finland', 'Europe', 'Helsinki', 'Northern Europe (Nordic)', 'Euro (EUR)', 61.92, 25.75, 'Finland', 'Clean energy, 6G telecom (Nokia) & quantum tech partner; joined NATO in 2023.', ['EU', 'NATO', 'Arctic Council']],
  ['France', 'Europe', 'Paris', 'Western Europe', 'Euro (EUR)', 46.23, 2.21, 'France'],
  ['Germany', 'Europe', 'Berlin', 'Central Europe', 'Euro (EUR)', 51.17, 10.45, 'Germany'],
  ['Greece', 'Europe', 'Athens', 'Southern Europe (Aegean)', 'Euro (EUR)', 39.07, 21.82, 'Greece', 'Strategic Partnership linking India to Piraeus Port & Europe under the IMEC maritime gateway.', ['EU', 'NATO', 'IMEC']],
  ['Hungary', 'Europe', 'Budapest', 'Central Europe', 'Hungarian Forint (HUF)', 47.16, 19.5, 'Hungary', 'Danube industrial hub attracting European EV battery manufacturing & Apollo Tyres investment.', ['EU', 'NATO']],
  ['Iceland', 'Europe', 'Reykjavik', 'North Atlantic (Arctic)', 'Icelandic Króna (ISK)', 64.96, -19.02, 'Iceland', 'Geothermal clean energy pioneer and EFTA–India TEPA trade pact signatory.', ['NATO', 'EFTA (TEPA)', 'Arctic Council']],
  ['Ireland', 'Europe', 'Dublin', 'Western Europe', 'Euro (EUR)', 53.14, -7.69, 'Ireland', 'European tech/pharma hub; historic influence on Directive Principles (DPSP) of the Indian Constitution.', ['EU', 'Commonwealth (Historical)']],
  ['Italy', 'Europe', 'Rome', 'Southern Europe', 'Euro (EUR)', 41.87, 12.57, 'Italy', 'G7 & Mediterranean gateway; Global Biofuels Alliance & Indo-Mediterranean IMEC co-link.', ['G7', 'EU', 'NATO', 'G20']],
  ['Latvia', 'Europe', 'Riga', 'Northern Europe (Baltics)', 'Euro (EUR)', 56.88, 24.6, 'Latvia', 'Baltic Sea maritime & digital governance partner.', ['EU', 'NATO']],
  ['Liechtenstein', 'Europe', 'Vaduz', 'Central Europe (Alps)', 'Swiss Franc (CHF)', 47.17, 9.56, undefined, 'Alpine principality participating in India–EFTA Trade & Economic Partnership Agreement (TEPA).', ['EFTA (TEPA)', 'EEA']],
  ['Lithuania', 'Europe', 'Vilnius', 'Northern Europe (Baltics)', 'Euro (EUR)', 55.17, 23.88, 'Lithuania', 'Baltic laser-optics, fintech, and LNG energy diversification hub.', ['EU', 'NATO']],
  ['Luxembourg', 'Europe', 'Luxembourg City', 'Western Europe', 'Euro (EUR)', 49.82, 6.13, 'Luxembourg', 'Global green bond & investment fund centre; EU founding state.', ['EU', 'NATO', 'Benelux']],
  ['Malta', 'Europe', 'Valletta', 'Southern Europe (Central Med)', 'Euro (EUR)', 35.94, 14.38, 'Malta', 'Central Mediterranean island chokepoint state & international maritime flag hub.', ['EU', 'Commonwealth']],
  ['Moldova', 'Europe', 'Chisinau', 'Eastern Europe', 'Moldovan Leu (MDL)', 47.41, 28.37, 'Moldova', 'Landlocked Eastern European republic between Romania and Ukraine.', ['EU Candidate']],
  ['Monaco', 'Europe', 'Monaco', 'Western Europe (Riviera)', 'Euro (EUR)', 43.74, 7.42, undefined, 'Mediterranean microstate hosting International Hydrographic Organization (IHO).', ['UN', 'Council of Europe']],
  ['Montenegro', 'Europe', 'Podgorica', 'Southeastern Europe (Adriatic)', 'Euro (EUR)', 42.71, 19.37, 'Montenegro', 'Adriatic NATO ally & EU accession front-runner.', ['NATO', 'UN']],
  ['Netherlands', 'Europe', 'Amsterdam', 'Western Europe', 'Euro (EUR)', 52.13, 5.29, 'Netherlands', 'India’s top European export gateway (Port of Rotterdam) & major FDI investor.', ['EU', 'NATO', 'Benelux']],
  ['North Macedonia', 'Europe', 'Skopje', 'Southeastern Europe (Balkans)', 'Macedonian Denar (MKD)', 41.61, 21.75, 'Macedonia', 'Prespa Agreement NATO member across the Vardar–Morava corridor.', ['NATO', 'OSCE']],
  ['Norway', 'Europe', 'Oslo', 'Northern Europe (Nordic)', 'Norwegian Krone (NOK)', 60.47, 8.47, 'Norway', 'Part of India–EFTA TEPA ($100B FDI pledge), Arctic Council (Svalbard Himadri station), & sovereign wealth fund.', ['NATO', 'EFTA (TEPA)', 'Arctic Council']],
  ['Poland', 'Europe', 'Warsaw', 'Central Europe', 'Polish Złoty (PLN)', 51.92, 19.15, 'Poland', 'Elevated to Strategic Partnership (2024); NATO eastern flank anchor & Jam Saheb humanitarian heritage.', ['EU', 'NATO']],
  ['Portugal', 'Europe', 'Lisbon', 'Southwestern Europe', 'Euro (EUR)', 39.4, -8.22, 'Portugal', 'Atlantic blue economy partner and host of UN Ocean Conference.', ['EU', 'NATO', 'CPLP']],
  ['Romania', 'Europe', 'Bucharest', 'Southeastern Europe (Black Sea)', 'Romanian Leu (RON)', 45.94, 24.97, 'Romania', 'Black Sea NATO logistics hub (Constanta) & key Op Ganga border transit.', ['EU', 'NATO']],
  ['Russia', 'Europe', 'Moscow', 'Eurasia', 'Russian Ruble (RUB)', 61.52, 105.32, 'Russia'],
  ['San Marino', 'Europe', 'San Marino', 'Southern Europe', 'Euro (EUR)', 43.94, 12.46, undefined, 'World’s oldest surviving sovereign republic embedded inside northern Italy.', ['UN', 'Council of Europe']],
  ['Serbia', 'Europe', 'Belgrade', 'Southeastern Europe (Balkans)', 'Serbian Dinar (RSD)', 44.02, 21.01, 'Republic of Serbia', 'Historic Non-Aligned Movement (NAM) Belgrade 1961 co-host with India.', ['UN', 'OSCE']],
  ['Slovakia', 'Europe', 'Bratislava', 'Central Europe', 'Euro (EUR)', 48.67, 19.7, 'Slovakia', 'Central European automotive hub (Jaguar Land Rover Nitra plant owned by Tata Motors).', ['EU', 'NATO']],
  ['Slovenia', 'Europe', 'Ljubljana', 'Central-South Europe', 'Euro (EUR)', 46.15, 15.0, 'Slovenia', 'Adriatic Port of Koper logistics gateway to Central Europe.', ['EU', 'NATO']],
  ['Spain', 'Europe', 'Madrid', 'Southwestern Europe', 'Euro (EUR)', 40.46, -3.75, 'Spain', 'Airbus C295 military transport co-production in Vadodara under Make in India.', ['EU', 'NATO']],
  ['Sweden', 'Europe', 'Stockholm', 'Northern Europe (Nordic)', 'Swedish Krona (SEK)', 60.13, 18.64, 'Sweden', 'Co-founder with India of LeadIT (Industry Transition) and new NATO member.', ['EU', 'NATO', 'LeadIT']],
  ['Switzerland', 'Europe', 'Bern', 'Western-Central Europe', 'Swiss Franc (CHF)', 46.82, 8.23, 'Switzerland', 'Anchor of India–EFTA TEPA (2024), precision manufacturing & Geneva UN headquarters.', ['EFTA (TEPA)', 'UN (Geneva)']],
  ['Ukraine', 'Europe', 'Kyiv', 'Eastern Europe', 'Ukrainian Hryvnia (UAH)', 48.38, 31.17, 'Ukraine', 'Black Sea grain/sunflower corridor; Operation Ganga evacuation (2022) and India’s call for dialogue.', ['UN', 'Black Sea']],
  ['United Kingdom', 'Europe', 'London', 'Northern/Western Europe', 'Pound Sterling (GBP)', 55.38, -3.44, 'United Kingdom'],
  ['Vatican City', 'Europe', 'Vatican City', 'Southern Europe (Rome)', 'Euro (EUR)', 41.9, 12.45, undefined, 'Smallest internationally recognized independent state & Holy See (UN Permanent Observer).', ['UN Observer']],

  // AFRICA
  ['Algeria', 'Africa', 'Algiers', 'North Africa (Maghreb)', 'Algerian Dinar (DZD)', 28.03, 1.66, 'Algeria', 'Largest African nation by area; key Mediterranean gas exporter & BRICS Partner.', ['AU', 'Arab League', 'OPEC', 'BRICS Partner']],
  ['Angola', 'Africa', 'Luanda', 'Southern Africa (Atlantic)', 'Angolan Kwanza (AOA)', -11.2, 17.87, 'Angola', 'Top African crude oil exporter & Lobito Atlantic critical minerals railway terminus.', ['AU', 'SADC', 'OPEC']],
  ['Benin', 'Africa', 'Porto-Novo', 'West Africa', 'West African CFA Franc (XOF)', 9.31, 2.32, 'Benin', 'Gulf of Guinea cotton & cashew exporter partnering with India under ISA.', ['ECOWAS', 'AU']],
  ['Botswana', 'Africa', 'Gaborone', 'Southern Africa', 'Botswana Pula (BWP)', -22.33, 24.68, 'Botswana', 'Diamond-led stable democracy & Project Cheetah wildlife translocation dialogue with India.', ['SADC', 'AU', 'Commonwealth']],
  ['Burkina Faso', 'Africa', 'Ouagadougou', 'West Africa (Sahel)', 'West African CFA Franc (XOF)', 12.24, -1.56, 'Burkina Faso', 'Alliance of Sahel States member; gold & regional Sahel security dynamics.', ['AU', 'AES']],
  ['Burundi', 'Africa', 'Gitega', 'East Africa (Great Lakes)', 'Burundian Franc (BIF)', -3.37, 29.92, 'Burundi', 'Lake Tanganyika highland state along East African Rift.', ['EAC', 'AU']],
  ['Cameroon', 'Africa', 'Yaoundé', 'Central Africa', 'Central African CFA Franc (XAF)', 7.37, 12.35, 'Cameroon', 'Chad–Cameroon pipeline corridor linking Sahel to Atlantic Gulf of Guinea.', ['AU', 'Commonwealth']],
  ['Cape Verde', 'Africa', 'Praia', 'West Africa (Atlantic Islands)', 'Cabo Verdean Escudo (CVE)', 15.12, -23.61, undefined, 'Mid-Atlantic volcanic archipelago strategically placed along Europe–South America maritime lanes.', ['ECOWAS', 'AU']],
  ['Central African Republic', 'Africa', 'Bangui', 'Central Africa', 'Central African CFA Franc (XAF)', 6.61, 20.94, 'Central African Republic', 'Congo–Ubangi watershed state with UN MINUSCA stabilization presence.', ['AU', 'CEMAC']],
  ['Chad', 'Africa', 'N’Djamena', 'Central-North Africa (Sahel)', 'Central African CFA Franc (XAF)', 15.45, 18.73, 'Chad', 'Lake Chad basin crossroads between North and Central Africa.', ['AU', 'CEMAC']],
  ['Comoros', 'Africa', 'Moroni', 'Indian Ocean (Mozambique Channel)', 'Comorian Franc (KMF)', -11.65, 43.33, undefined, 'Indian Ocean Rim Association (IORA) archipelago astride the Mozambique Channel.', ['AU', 'IORA', 'Arab League']],
  ['Democratic Republic of the Congo', 'Africa', 'Kinshasa', 'Central Africa', 'Congolese Franc (CDF)', -4.04, 21.76, 'Democratic Republic of the Congo', 'Produces >70% of global cobalt critical for clean energy transition; major Indian UN MONUSCO peacekeeping role.', ['SADC', 'AU', 'EAC']],
  ['Djibouti', 'Africa', 'Djibouti City', 'Horn of Africa (Bab-el-Mandeb)', 'Djiboutian Franc (DJF)', 11.83, 42.59, 'Djibouti', 'Guards southern mouth of Red Sea; hosts US, French, Japanese & Chinese military bases.', ['AU', 'IGAD', 'Arab League']],
  ['Egypt', 'Africa', 'Cairo', 'North Africa / Suez', 'Egyptian Pound (EGP)', 26.82, 30.8, 'Egypt'],
  ['Equatorial Guinea', 'Africa', 'Malabo', 'Central Africa (Gulf of Guinea)', 'Central African CFA Franc (XAF)', 1.65, 10.27, 'Equatorial Guinea', 'Oil/LNG producer in Gulf of Guinea (Bioko Island + mainland).', ['AU', 'OPEC']],
  ['Eritrea', 'Africa', 'Asmara', 'Horn of Africa (Red Sea)', 'Eritrean Nakfa (ERN)', 15.18, 39.78, 'Eritrea', 'Long Red Sea coastline near Dahlak Archipelago and Bab-el-Mandeb approach.', ['AU', 'UN']],
  ['Eswatini', 'Africa', 'Mbabane', 'Southern Africa', 'Swazi Lilangeni (SZL)', -26.52, 31.47, 'Swaziland', 'Landlocked Southern African kingdom partnering with India on IT & solar outreach.', ['SADC', 'AU', 'Commonwealth']],
  ['Ethiopia', 'Africa', 'Addis Ababa', 'Horn of Africa', 'Ethiopian Birr (ETB)', 9.15, 40.49, 'Ethiopia', 'Hosts African Union HQ (admitted to G20 under India’s 2023 Presidency) & Grand Ethiopian Renaissance Dam (Blue Nile).', ['AU (HQ)', 'BRICS+']],
  ['Gabon', 'Africa', 'Libreville', 'Central Africa', 'Central African CFA Franc (XAF)', -0.8, 11.61, 'Gabon', 'Tropical Congo Basin timber, manganese & oil producer; joined Commonwealth in 2022.', ['AU', 'OPEC', 'Commonwealth']],
  ['Gambia', 'Africa', 'Banjul', 'West Africa', 'Gambian Dalasi (GMD)', 13.44, -15.31, 'Gambia', 'Narrow Atlantic riverine state surrounded by Senegal.', ['ECOWAS', 'AU', 'Commonwealth']],
  ['Ghana', 'Africa', 'Accra', 'West Africa', 'Ghanaian Cedi (GHS)', 7.95, -1.02, 'Ghana', 'Major gold, cocoa & new oil producer; AfCFTA Secretariat HQ in Accra & Global South pharma ties.', ['ECOWAS', 'AU', 'Commonwealth']],
  ['Guinea', 'Africa', 'Conakry', 'West Africa', 'Guinean Franc (GNF)', 9.95, -9.7, 'Guinea', 'Holds world’s largest high-grade bauxite & Simandou iron ore reserves.', ['ECOWAS', 'AU']],
  ['Guinea-Bissau', 'Africa', 'Bissau', 'West Africa', 'West African CFA Franc (XOF)', 11.8, -15.18, 'Guinea Bissau', 'Bijagós archipelago coastal state; major cashew trade link with India.', ['ECOWAS', 'AU', 'CPLP']],
  ['Ivory Coast', 'Africa', 'Yamoussoukro', 'West Africa', 'West African CFA Franc (XOF)', 7.54, -5.55, 'Ivory Coast', 'World’s #1 cocoa & raw cashew exporter supplying Indian processing hubs.', ['ECOWAS', 'AU']],
  ['Kenya', 'Africa', 'Nairobi', 'East Africa (IOR)', 'Kenyan Shilling (KES)', -0.02, 37.91, 'Kenya', 'SAGAR / Bahari Indian Ocean partner; Nairobi hosts UNEP & UN-Habitat global headquarters.', ['EAC', 'IORA', 'AU', 'UNEP HQ']],
  ['Lesotho', 'Africa', 'Maseru', 'Southern Africa', 'Lesotho Loti (LSL)', -29.61, 28.23, 'Lesotho', 'Highland enclave kingdom inside South Africa ("Kingdom in the Sky").', ['SADC', 'AU', 'Commonwealth']],
  ['Liberia', 'Africa', 'Monrovia', 'West Africa', 'Liberian Dollar (LRD)', 6.43, -9.43, 'Liberia', 'Historic site of India’s first all-women UN Formed Police Unit (UNMIL).', ['ECOWAS', 'AU']],
  ['Libya', 'Africa', 'Tripoli', 'North Africa (Mediterranean)', 'Libyan Dinar (LYD)', 26.34, 17.23, 'Libya', 'Holds Africa’s largest proven crude oil reserves along the central Mediterranean.', ['AU', 'Arab League', 'OPEC']],
  ['Madagascar', 'Africa', 'Antananarivo', 'Indian Ocean (IOR)', 'Malagasy Ariary (MGA)', -18.77, 46.87, 'Madagascar', 'Fourth-largest island globally; key SAGAR humanitarian & vanilla/graphite partner.', ['AU', 'SADC', 'IORA']],
  ['Malawi', 'Africa', 'Lilongwe', 'Southeastern Africa', 'Malawian Kwacha (MWK)', -13.25, 34.3, 'Malawi', 'Lake Malawi Rift valley economy partnering with India on pulses & solar.', ['SADC', 'AU', 'Commonwealth']],
  ['Mali', 'Africa', 'Bamako', 'West Africa (Sahel)', 'West African CFA Franc (XOF)', 17.57, -4.0, 'Mali', 'Niger River Sahel state with major gold mining & Timbuktu heritage.', ['AU', 'AES']],
  ['Mauritania', 'Africa', 'Nouakchott', 'West-North Africa', 'Mauritanian Ouguiya (MRU)', 21.01, -10.94, 'Mauritania', 'Atlantic offshore gas & iron ore exporter bridging Maghreb and Sahel.', ['AU', 'Arab League']],
  ['Mauritius', 'Africa', 'Port Louis', 'Indian Ocean Region', 'Mauritian Rupee (MUR)', -20.35, 57.55, undefined, 'Key Indian Ocean anchor; Agalega Island airstrip/jetty infrastructure, CECPA FTA with India, and deep cultural/diaspora bond.', ['AU', 'SADC', 'IORA', 'CSC']],
  ['Morocco', 'Africa', 'Rabat', 'North Africa (Maghreb)', 'Moroccan Dirham (MAD)', 31.79, -7.09, 'Morocco', 'Holds ~70% of global phosphate reserves crucial for India’s DAP fertilizer security via OCP–India JVs.', ['AU', 'Arab League']],
  ['Mozambique', 'Africa', 'Maputo', 'Southeastern Africa (IOR)', 'Mozambican Metical (MZN)', -18.67, 35.53, 'Mozambique', 'Rovuma Basin offshore LNG (ONGC Videsh / Bharat PetroResources stakes) along Indian Ocean coast.', ['SADC', 'AU', 'IORA', 'Commonwealth']],
  ['Namibia', 'Africa', 'Windhoek', 'Southern Africa', 'Namibian Dollar (NAD)', -22.96, 18.49, 'Namibia', 'Uranium & green hydrogen hub; origin of Kuno National Park cheetahs (Project Cheetah 2022).', ['SADC', 'AU', 'Commonwealth']],
  ['Niger', 'Africa', 'Niamey', 'West Africa (Sahel)', 'West African CFA Franc (XOF)', 17.61, 8.08, 'Niger', 'Major Sahel uranium producer along the trans-Saharan corridor.', ['AU', 'AES']],
  ['Nigeria', 'Africa', 'Abuja', 'West Africa', 'Nigerian Naira (NGN)', 9.08, 8.68, 'Nigeria', 'Africa’s most populous nation & top energy/pharma market for India; Gulf of Guinea anti-piracy partner.', ['ECOWAS', 'AU', 'OPEC', 'BRICS Partner']],
  ['Republic of the Congo', 'Africa', 'Brazzaville', 'Central Africa', 'Central African CFA Franc (XAF)', -0.23, 15.83, 'Republic of the Congo', 'Congo Basin oil & tropical forest conservation nation across from Kinshasa.', ['AU', 'OPEC', 'CEMAC']],
  ['Rwanda', 'Africa', 'Kigali', 'East Africa', 'Rwandan Franc (RWF)', -1.94, 29.87, 'Rwanda', 'Kigali Amendment (HFC phase-down under Montreal Protocol) & rapid African tech hub.', ['EAC', 'AU', 'Commonwealth']],
  ['Sao Tome and Principe', 'Africa', 'São Tomé', 'Central Africa (Gulf of Guinea)', 'Dobra (STN)', 0.19, 6.61, undefined, 'Equatorial island state in Gulf of Guinea hydrocarbon basin.', ['AU', 'CPLP']],
  ['Senegal', 'Africa', 'Dakar', 'West Africa', 'West African CFA Franc (XOF)', 14.5, -14.45, 'Senegal', 'Westernmost African Atlantic hub & phosphate/fertilizer partner (ICS Senegal).', ['ECOWAS', 'AU']],
  ['Seychelles', 'Africa', 'Victoria', 'Indian Ocean Region', 'Seychellois Rupee (SCR)', -4.68, 55.49, undefined, 'Western Indian Ocean archipelago; strategic Assumption Island & SAGAR maritime security partner.', ['AU', 'IORA', 'CSC']],
  ['Sierra Leone', 'Africa', 'Freetown', 'West Africa', 'Sierra Leonean Leone (SLL)', 8.46, -11.78, 'Sierra Leone', 'Atlantic coastal state partnering with India on solar & rural electrification.', ['ECOWAS', 'AU', 'Commonwealth']],
  ['Somalia', 'Africa', 'Mogadishu', 'Horn of Africa (IOR)', 'Somali Shilling (SOS)', 5.15, 46.2, 'Somalia', 'Longest coastline in mainland Africa bordering Gulf of Aden & Indian Ocean anti-piracy zones.', ['AU', 'Arab League', 'EAC']],
  ['South Africa', 'Africa', 'Pretoria / Cape Town', 'Southern Africa', 'South African Rand (ZAR)', -30.56, 22.94, 'South Africa'],
  ['South Sudan', 'Africa', 'Juba', 'East-Central Africa', 'South Sudanese Pound (SSP)', 6.88, 31.31, 'South Sudan', 'World’s youngest sovereign country (2011); Indian ONGC oil equity & UNMISS peacekeeping presence.', ['EAC', 'AU', 'UNMISS']],
  ['Sudan', 'Africa', 'Khartoum', 'Northeast Africa (Red Sea)', 'Sudanese Pound (SDG)', 12.86, 30.22, 'Sudan', 'Nile confluence & Port Sudan on Red Sea; site of India’s Operation Kaveri evacuation (2023).', ['AU', 'Arab League']],
  ['Tanzania', 'Africa', 'Dodoma', 'East Africa (IOR)', 'Tanzanian Shilling (TZS)', -6.37, 34.89, 'United Republic of Tanzania', 'Hosts IIT Madras Zanzibar (first IIT campus outside India) & key blue economy partner.', ['EAC', 'SADC', 'IORA']],
  ['Togo', 'Africa', 'Lomé', 'West Africa', 'West African CFA Franc (XOF)', 8.62, 0.82, 'Togo', 'Port of Lomé West African transshipment hub & phosphate exporter.', ['ECOWAS', 'AU', 'Commonwealth']],
  ['Tunisia', 'Africa', 'Tunis', 'North Africa (Mediterranean)', 'Tunisian Dinar (TND)', 33.89, 9.54, 'Tunisia', 'Southern shore of Strait of Sicily; TIFERT phosphoric acid JV with Indian cooperatives.', ['AU', 'Arab League']],
  ['Uganda', 'Africa', 'Kampala', 'East Africa', 'Ugandan Shilling (UGX)', 1.37, 32.29, 'Uganda', 'Source of White Nile (Lake Victoria) & hosts NAM 2024 Summit in Kampala.', ['EAC', 'AU', 'NAM']],
  ['Zambia', 'Africa', 'Lusaka', 'Southern Africa', 'Zambian Kwacha (ZMW)', -13.13, 27.85, 'Zambia', 'Global Copperbelt hub critical to EV electrification & solar microgrids.', ['SADC', 'AU', 'Commonwealth']],
  ['Zimbabwe', 'Africa', 'Harare', 'Southern Africa', 'Zimbabwe Gold (ZiG)', -19.02, 29.15, 'Zimbabwe', 'Rich in lithium & platinum group metals; growing Global South mining interest.', ['SADC', 'AU']],

  // AMERICAS
  ['Antigua and Barbuda', 'Americas', "Saint John's", 'Caribbean', 'East Caribbean Dollar (XCD)', 17.06, -61.8, undefined, 'Co-host of SIDS4 Conference (2024) championing climate finance for island nations.', ['CARICOM', 'Commonwealth', 'OAS']],
  ['Argentina', 'Americas', 'Buenos Aires', 'South America', 'Argentine Peso (ARS)', -38.42, -63.62, 'Argentina', 'Lithium Triangle partner: India’s KABIL acquired lithium brine exploration blocks in Catamarca; top soybean oil supplier.', ['Mercosur', 'G20']],
  ['Bahamas', 'Americas', 'Nassau', 'Caribbean', 'Bahamian Dollar (BSD)', 25.03, -77.4, 'The Bahamas', 'Atlantic island financial & maritime ship-registry state off Florida.', ['CARICOM', 'Commonwealth']],
  ['Barbados', 'Americas', 'Bridgetown', 'Caribbean', 'Barbadian Dollar (BBD)', 13.19, -59.54, undefined, 'Champion of the Bridgetown Initiative for IMF/World Bank climate finance reform.', ['CARICOM', 'Commonwealth']],
  ['Belize', 'Americas', 'Belmopan', 'Central America', 'Belize Dollar (BZD)', 17.19, -88.5, 'Belize', 'Home to the Belize Barrier Reef & only English-speaking Central American state.', ['CARICOM', 'SICA', 'Commonwealth']],
  ['Bolivia', 'Americas', 'Sucre / La Paz', 'South America (Andes)', 'Boliviano (BOB)', -16.29, -63.59, 'Bolivia', 'Holds the world’s largest lithium resources (Salar de Uyuni) & newly joined BRICS Partner / Mercosur.', ['Mercosur', 'BRICS Partner']],
  ['Brazil', 'Americas', 'Brasília', 'South America', 'Brazilian Real (BRL)', -14.24, -51.93, 'Brazil'],
  ['Canada', 'Americas', 'Ottawa', 'North America', 'Canadian Dollar (CAD)', 56.13, -106.35, 'Canada'],
  ['Chile', 'Americas', 'Santiago', 'South America (Andes)', 'Chilean Peso (CLP)', -35.68, -71.54, 'Chile', 'World’s #1 copper & #2 lithium producer (Atacama); Preferential Trade Agreement expansion with India.', ['APEC', 'OECD', 'Pacific Alliance']],
  ['Colombia', 'Americas', 'Bogotá', 'South America', 'Colombian Peso (COP)', 4.57, -74.3, 'Colombia', 'Dual Atlantic–Pacific coastline state; growing pharma & engineering exports from India.', ['Pacific Alliance', 'OECD']],
  ['Costa Rica', 'Americas', 'San José', 'Central America', 'Costa Rican Colón (CRC)', 9.75, -83.75, 'Costa Rica', 'Abolished its standing army (1948); biodiversity & clean electricity model.', ['OECD', 'SICA']],
  ['Cuba', 'Americas', 'Havana', 'Caribbean', 'Cuban Peso (CUP)', 21.52, -77.78, 'Cuba', 'Founder member of Non-Aligned Movement (NAM) & G77+China voice.', ['NAM', 'OAS (Suspended)']],
  ['Dominica', 'Americas', 'Roseau', 'Caribbean', 'East Caribbean Dollar (XCD)', 15.41, -61.37, undefined, 'Volcanic Eastern Caribbean island partnering with India on climate resilience.', ['CARICOM', 'Commonwealth']],
  ['Dominican Republic', 'Americas', 'Santo Domingo', 'Caribbean', 'Dominican Peso (DOP)', 18.74, -70.16, 'Dominican Republic', 'Largest economy in the Caribbean & fast-growing trade hub.', ['SICA', 'OAS']],
  ['Ecuador', 'Americas', 'Quito', 'South America', 'US Dollar (USD)', -1.83, -78.18, 'Ecuador', 'Andean & Galápagos Pacific state; major cocoa and energy exporter.', ['Andean Community', 'OAS']],
  ['El Salvador', 'Americas', 'San Salvador', 'Central America', 'US Dollar (USD)', 13.79, -88.9, 'El Salvador', 'Smallest Central American nation along the Pacific Ring of Fire.', ['SICA', 'OAS']],
  ['Grenada', 'Americas', "St. George's", 'Caribbean', 'East Caribbean Dollar (XCD)', 12.12, -61.68, undefined, 'Windward Spice Isle & CARICOM climate advocacy member.', ['CARICOM', 'Commonwealth']],
  ['Guatemala', 'Americas', 'Guatemala City', 'Central America', 'Guatemalan Quetzal (GTQ)', 15.78, -90.23, 'Guatemala', 'Most populous Central American republic & Mayan cultural heartland.', ['SICA', 'OAS']],
  ['Guyana', 'Americas', 'Georgetown', 'South America (Caribbean)', 'Guyanese Dollar (GYD)', 4.86, -58.93, 'Guyana', '40%+ Indo-Guyanese heritage; massive offshore Stabroek oil discoveries & CARICOM HQ.', ['CARICOM', 'Commonwealth']],
  ['Haiti', 'Americas', 'Port-au-Prince', 'Caribbean', 'Haitian Gourde (HTG)', 18.97, -72.29, 'Haiti', 'Western Hispaniola state undergoing UN-backed security stabilization.', ['CARICOM', 'OAS']],
  ['Honduras', 'Americas', 'Tegucigalpa', 'Central America', 'Honduran Lempira (HNL)', 15.2, -86.24, 'Honduras', 'Dual Caribbean–Pacific Central American state.', ['SICA', 'OAS']],
  ['Jamaica', 'Americas', 'Kingston', 'Caribbean', 'Jamaican Dollar (JMD)', 18.11, -77.3, 'Jamaica', 'Major bauxite/alumina source & cultural/cricket Commonwealth partner.', ['CARICOM', 'Commonwealth']],
  ['Mexico', 'Americas', 'Mexico City', 'North America', 'Mexican Peso (MXN)', 23.63, -102.55, 'Mexico', 'USMCA manufacturing powerhouse & growing automotive/IT base for Indian firms.', ['USMCA', 'G20', 'OECD']],
  ['Nicaragua', 'Americas', 'Managua', 'Central America', 'Nicaraguan Córdoba (NIO)', 12.87, -85.21, 'Nicaragua', 'Largest Central American nation straddling Lake Nicaragua.', ['SICA', 'ALBA']],
  ['Panama', 'Americas', 'Panama City', 'Central America (Canal)', 'Panamanian Balboa / USD', 8.54, -80.78, 'Panama', 'Guards the Panama Canal connecting Atlantic & Pacific (~5% of global maritime trade).', ['SICA', 'OAS']],
  ['Paraguay', 'Americas', 'Asunción', 'South America', 'Paraguayan Guaraní (PYG)', -23.44, -58.44, 'Paraguay', 'Landlocked Mercosur hydroelectric powerhouse (Itaipu Dam).', ['Mercosur', 'OAS']],
  ['Peru', 'Americas', 'Lima', 'South America (Andes)', 'Peruvian Sol (PEN)', -9.19, -75.02, 'Peru', 'Major copper & gold producer; Chancay deepwater port Indo-Pacific gateway & India FTA talks.', ['APEC', 'Pacific Alliance']],
  ['Saint Kitts and Nevis', 'Americas', 'Basseterre', 'Caribbean', 'East Caribbean Dollar (XCD)', 17.36, -62.78, undefined, 'Two-island Caribbean federation & Commonwealth member.', ['CARICOM', 'Commonwealth']],
  ['Saint Lucia', 'Americas', 'Castries', 'Caribbean', 'East Caribbean Dollar (XCD)', 13.91, -60.98, undefined, 'Windward Caribbean island nation & CARICOM partner.', ['CARICOM', 'Commonwealth']],
  ['Saint Vincent and the Grenadines', 'Americas', 'Kingstown', 'Caribbean', 'East Caribbean Dollar (XCD)', 12.98, -61.29, undefined, 'Multi-island Caribbean state in the Lesser Antilles.', ['CARICOM', 'Commonwealth']],
  ['Suriname', 'Americas', 'Paramaribo', 'South America', 'Surinamese Dollar (SRD)', 3.92, -56.03, 'Suriname', 'Deep Indian diaspora heritage (Sarnami) & emerging offshore Guyana–Suriname Basin oil.', ['CARICOM', 'OAS']],
  ['Trinidad and Tobago', 'Americas', 'Port of Spain', 'Caribbean', 'Trinidad & Tobago Dollar (TTD)', 10.69, -61.22, 'Trinidad and Tobago', '35%+ Indo-Trinidadian population, LNG producer, & cultural bridge to CARICOM.', ['CARICOM', 'Commonwealth']],
  ['United States of America', 'Americas', 'Washington, D.C.', 'North America', 'US Dollar (USD)', 39.8, -98.58, 'United States of America'],
  ['Uruguay', 'Americas', 'Montevideo', 'South America', 'Uruguayan Peso (UYU)', -32.52, -55.77, 'Uruguay', 'Mercosur headquarters & Latin American renewable-grid leader (~98% renewable electricity).', ['Mercosur', 'OAS']],
  ['Venezuela', 'Americas', 'Caracas', 'South America (Caribbean)', 'Venezuelan Bolívar (VES)', 6.42, -66.59, 'Venezuela', 'Holds world’s largest proven heavy crude oil reserves; ONGC Videsh Orinoco basin equity.', ['OPEC', 'NAM']],

  // OCEANIA
  ['Australia', 'Oceania', 'Canberra', 'Oceania', 'Australian Dollar (AUD)', -25.27, 133.78, 'Australia'],
  ['Fiji', 'Oceania', 'Suva', 'Oceania (Melanesia)', 'Fijian Dollar (FJD)', -17.71, 178.07, 'Fiji', 'FIPIC Pacific anchor; ~37% Indo-Fijian diaspora & climate-resilient SIDS partner.', ['FIPIC', 'PIF', 'Commonwealth']],
  ['Kiribati', 'Oceania', 'Tarawa', 'Oceania (Micronesia)', 'Australian Dollar (AUD)', 1.87, -157.36, undefined, 'Equatorial central-Pacific atoll nation facing sea-level rise.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['Marshall Islands', 'Oceania', 'Majuro', 'Oceania (Micronesia)', 'US Dollar (USD)', 7.13, 171.18, undefined, 'Central Pacific atoll republic & global ship-registry leader.', ['PIF', 'FIPIC']],
  ['Micronesia', 'Oceania', 'Palikir', 'Oceania (Micronesia)', 'US Dollar (USD)', 6.92, 158.16, undefined, 'Western Pacific Compact state across Caroline Islands.', ['PIF', 'FIPIC']],
  ['Nauru', 'Oceania', 'Yaren', 'Oceania (Micronesia)', 'Australian Dollar (AUD)', -0.52, 166.93, undefined, 'World’s smallest island republic; deep-sea polymetallic nodule sponsorship.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['New Zealand', 'Oceania', 'Wellington', 'Oceania (Southwest Pacific)', 'New Zealand Dollar (NZD)', -40.9, 174.89, 'New Zealand', 'Indo-Pacific & FIPIC partner in agritech, dairy, education & maritime dialogue.', ['PIF', 'Commonwealth', 'RCEP']],
  ['Palau', 'Oceania', 'Ngerulmud', 'Oceania (Micronesia)', 'US Dollar (USD)', 7.51, 134.58, undefined, 'Western Pacific marine sanctuary & Indo-Pacific security node.', ['PIF', 'FIPIC']],
  ['Papua New Guinea', 'Oceania', 'Port Moresby', 'Oceania (Melanesia)', 'Kina (PGK)', -6.31, 143.96, 'Papua New Guinea', 'Hosted India’s 3rd FIPIC Summit (2023) & major Pacific LNG/resource hub.', ['FIPIC', 'PIF', 'APEC', 'Commonwealth']],
  ['Samoa', 'Oceania', 'Apia', 'Oceania (Polynesia)', 'Samoan Tala (WST)', -13.76, -172.1, undefined, 'Hosted CHOGM 2024 & champions Pacific climate adaptation.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['Solomon Islands', 'Oceania', 'Honiara', 'Oceania (Melanesia)', 'Solomon Islands Dollar (SBD)', -9.65, 160.16, 'Solomon Islands', 'Strategic Southwest Pacific Guadalcanal archipelago in Indo-Pacific geopolitics.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['Tonga', 'Oceania', 'Nukuʻalofa', 'Oceania (Polynesia)', 'Tongan Paʻanga (TOP)', -21.18, -175.2, undefined, 'Polynesian constitutional monarchy along Southwest Pacific sea lanes.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['Tuvalu', 'Oceania', 'Funafuti', 'Oceania (Polynesia)', 'Australian Dollar (AUD)', -7.11, 177.65, undefined, 'Low-lying Polynesian atoll pioneer of digital nationhood.', ['PIF', 'FIPIC', 'Commonwealth']],
  ['Vanuatu', 'Oceania', 'Port Vila', 'Oceania (Melanesia)', 'Vanuatu Vatu (VUV)', -15.38, 166.96, 'Vanuatu', 'Southwest Pacific archipelago championing ICJ climate-justice advisory opinion.', ['PIF', 'FIPIC', 'Commonwealth']],
];

function slugifyId(name: string): string {
  return `geo-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

// Build fast lookup of the 16 curated Partner Nation dossiers by geoName
const CURATED_BY_GEO_NAME = new Map<string, WorldCountryProfile>();
WORLD_COUNTRIES.forEach((wc) => {
  const geoName = WORLD_COUNTRY_GEO_NAME[wc.id];
  if (geoName) {
    CURATED_BY_GEO_NAME.set(geoName.toLowerCase(), wc);
  }
});

const KEY_PARTNER_SET = new Set<string>(KEY_PARTNER_IDS);

export const WORLD_SOVEREIGN_DIRECTORY: SovereignNationEntry[] = COMPACT_NATIONS.map(
  ([name, continent, capital, region, currency, lat, lon, geoName, note, groupings]) => {
    const curated = geoName ? CURATED_BY_GEO_NAME.get(geoName.toLowerCase()) : undefined;
    const id = curated ? curated.id : slugifyId(geoName ?? name);
    const displayLabel = name;

    const profile: WorldCountryProfile = curated
      ? { ...curated, name: name === 'India (Bharat)' ? 'India (Bharat)' : curated.name }
      : {
          id,
          name,
          region,
          capital,
          currency,
          headOfStateOrPM: 'National Executive / Constitutional Leadership',
          indiaBilateral: {
            tradeAndEconomy: `Bilateral trade, pharmaceuticals, IT/DPI & ITEC capacity-building cooperation with ${name}.`,
            defenseExercises: 'UN Multilateral & Diplomatic Cooperation',
            groupings: groupings ?? ['United Nations'],
            strategicNote:
              note ??
              `${name} (${region}) — monitored under UPSC GS Paper II International Relations & Prelims World Mapping.`,
          },
          x: 0,
          y: 0,
          svgPath: '',
        };

    return {
      id,
      name: profile.name,
      displayLabel,
      geoName,
      continent,
      region,
      capital,
      currency,
      latLon: [lat, lon] as [number, number],
      isMicroStatePin: !geoName,
      isKeyPartner: KEY_PARTNER_SET.has(id),
      profile,
    };
  },
).sort((a, b) => a.displayLabel.localeCompare(b.displayLabel));

const DIRECTORY_BY_GEO_NAME = new Map<string, SovereignNationEntry>();
const DIRECTORY_BY_ID = new Map<string, SovereignNationEntry>();
WORLD_SOVEREIGN_DIRECTORY.forEach((entry) => {
  DIRECTORY_BY_ID.set(entry.id, entry);
  if (entry.geoName) {
    DIRECTORY_BY_GEO_NAME.set(entry.geoName.toLowerCase(), entry);
  }
});

export function getSovereignEntryById(id: string): SovereignNationEntry | undefined {
  return DIRECTORY_BY_ID.get(id);
}

export function getSovereignEntryByGeoName(geoName: string): SovereignNationEntry | undefined {
  return DIRECTORY_BY_GEO_NAME.get(geoName.toLowerCase());
}

function inferContinentFromCoords(lat: number, lon: number): { continent: WorldContinent; region: string } {
  if (lat < -60) return { continent: 'Oceania', region: 'Antarctica' };
  if (lon < -30) {
    return lat >= 12
      ? { continent: 'Americas', region: 'North & Central America' }
      : { continent: 'Americas', region: 'South America' };
  }
  if (lon >= -30 && lon <= 55 && lat >= 35) return { continent: 'Europe', region: 'Europe' };
  if (lon >= -20 && lon <= 52 && lat < 35 && lat >= -36) return { continent: 'Africa', region: 'Africa' };
  if (lon > 110 && lat < -10) return { continent: 'Oceania', region: 'Oceania' };
  return { continent: 'Asia', region: 'Asia' };
}

export function resolveCountryProfile(
  geoName: string,
  curatedProfile: WorldCountryProfile | undefined,
  centerLatLon: [number, number],
): WorldCountryProfile {
  const dirEntry = DIRECTORY_BY_GEO_NAME.get(geoName.toLowerCase());
  if (dirEntry) return dirEntry.profile;
  if (curatedProfile) return curatedProfile;

  const { region } = inferContinentFromCoords(centerLatLon[0], centerLatLon[1]);
  return {
    id: slugifyId(geoName),
    name: geoName,
    region,
    capital: 'Territorial Administrative Center',
    currency: 'Local / Sovereign Currency',
    headOfStateOrPM: 'Territorial / National Administration',
    indiaBilateral: {
      tradeAndEconomy: `Global trade & diplomatic tracking for ${geoName}.`,
      defenseExercises: 'UN / Multilateral',
      groupings: ['United Nations / Regional'],
      strategicNote: `${geoName} (${region}) — mapped on BharatIAS World Geopolitics Atlas.`,
    },
    x: 0,
    y: 0,
    svgPath: '',
  };
}

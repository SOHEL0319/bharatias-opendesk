import { QuizQuestion } from '../../types/curriculum';

export const BANK_ECON_ENV_SCI: QuizQuestion[] = [
  // +30 Indian Economy (Total Economy = 42)
  {
    id: 'b_eco_1',
    subjectCategory: 'Indian Economy',
    question:
      'In RBI monetary policy, what is the "Money Multiplier"?',
    options: [
      'Ratio of Broad Money (M3) to Reserve Money (M0)',
      'Ratio of Fiscal Deficit to Primary Deficit',
      'Ratio of Export earnings to Foreign Exchange Reserves',
      'Ratio of Repo Rate to Cash Reserve Ratio',
    ],
    correctIndex: 0,
    explanation:
      'Money Multiplier = Broad Money (M3) / Reserve Money (M0). Lower CRR and higher banking deposit habits increase the money multiplier.',
    conceptTag: 'Money Multiplier (M3/M0)',
  },
  {
    id: 'b_eco_2',
    subjectCategory: 'Indian Economy',
    question:
      'Which monetary aggregate in India is called "Narrow Money" vs "Broad Money"?',
    options: [
      'M1 is Narrow Money; M3 is Broad Money',
      'M0 is Broad Money; M4 is Narrow Money',
      'M2 is Narrow Money; M0 is Broad Money',
      'M3 is Narrow Money; M1 is Broad Money',
    ],
    correctIndex: 0,
    explanation:
      'M1 (Currency with public + Demand deposits + Other deposits with RBI) is Narrow Money; M3 (M1 + Time deposits with banks) is Broad Money.',
    conceptTag: 'Monetary Aggregates (M1 & M3)',
  },
  {
    id: 'b_eco_3',
    subjectCategory: 'Indian Economy',
    question:
      'With reference to RBI\'s Monetary Policy Committee (MPC), consider the following statements:\n1. It is a 6-member statutory committee under the amended RBI Act, 1934.\n2. The RBI Governor chairs the MPC and exercises a casting vote in case of a tie.\nWhich of the statements given above is/are correct?',
    options: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    correctIndex: 2,
    explanation:
      'Both statements are correct. MPC has 3 RBI officials and 3 Government-nominated external members, targeting CPI inflation at 4% ± 2%.',
    conceptTag: 'Monetary Policy Committee',
  },
  {
    id: 'b_eco_4',
    subjectCategory: 'Indian Economy',
    question:
      'What does "Stagflation" describe in macroeconomics?',
    options: [
      'Rapid GDP growth accompanied by falling prices (deflation)',
      'Slow economic growth and high unemployment occurring simultaneously with high inflation',
      'Zero fiscal deficit paired with rising exports',
      'Temporary fall in inflation rate while prices still rise slowly (disinflation)',
    ],
    correctIndex: 1,
    explanation:
      'Stagflation combines economic stagnation (low growth + high unemployment) with persistent inflation—often triggered by supply shocks like oil spikes.',
    conceptTag: 'Stagflation vs Disinflation',
  },
  {
    id: 'b_eco_5',
    subjectCategory: 'Indian Economy',
    question:
      'Under the Union Budget classification, which of the following is a "Capital Expenditure" rather than a "Revenue Expenditure"?',
    options: [
      'Payment of salaries and pensions to central government employees',
      'Interest payments on past public borrowings',
      'Construction of National Highways and equity infusion into public sector infrastructure',
      'Food and fertilizer subsidies under PDS',
    ],
    correctIndex: 2,
    explanation:
      'Capital expenditure creates physical/financial assets or reduces liabilities (high fiscal multiplier). Salaries, interest, and subsidies are Revenue Expenditure.',
    conceptTag: 'Capex vs Revex',
  },
  {
    id: 'b_eco_6',
    subjectCategory: 'Indian Economy',
    question:
      'Under Article 266(1) of the Constitution, all revenues raised by the Government of India, loans raised, and loan recoveries flow into which fund (from which no money can be withdrawn without Parliamentary Appropriation)?',
    options: [
      'Public Account of India',
      'Contingency Fund of India',
      'Consolidated Fund of India (CFI)',
      'National Investment Fund',
    ],
    correctIndex: 2,
    explanation:
      'Consolidated Fund of India (Art. 266(1)) requires Parliamentary appropriation; Contingency Fund (Art. 267) is at the President\'s disposal for unforeseen urgent needs; Public Account (Art. 266(2)) holds PF/small savings.',
    conceptTag: 'Consolidated Fund of India',
  },
  {
    id: 'b_eco_7',
    subjectCategory: 'Indian Economy',
    question:
      'What does the "Laffer Curve" illustrate in public finance?',
    options: [
      'Relationship between inflation and unemployment',
      'Relationship between tax rates and total tax revenue collected by government',
      'Income inequality distribution across a population',
      'Currency depreciation effect on trade balance',
    ],
    correctIndex: 1,
    explanation:
      'The Laffer Curve shows that excessively high tax rates can reduce total tax revenue by discouraging work/investment and increasing evasion.',
    conceptTag: 'Laffer Curve',
  },
  {
    id: 'b_eco_8',
    subjectCategory: 'Indian Economy',
    question:
      'Which curve graphically represents income or wealth inequality across a population (used to compute the Gini Coefficient)?',
    options: ['Phillips Curve', 'Lorenz Curve', 'Kuznets Curve', 'Engel Curve'],
    correctIndex: 1,
    explanation:
      'Lorenz Curve plots cumulative % of income vs cumulative % of population; Gini = 0 means perfect equality, Gini = 1 means extreme inequality.',
    conceptTag: 'Lorenz Curve & Gini',
  },
  {
    id: 'b_eco_9',
    subjectCategory: 'Indian Economy',
    question:
      'What does "Real Effective Exchange Rate (REER)" adjust Nominal Effective Exchange Rate (NEER) for?',
    options: [
      'Gold reserve fluctuations',
      'Inflation differentials between the domestic economy and its basket of trading partners',
      'Foreign Direct Investment inflows',
      'Domestic fiscal deficit',
    ],
    correctIndex: 1,
    explanation:
      'REER adjusts NEER for relative price/inflation levels; a rising REER above 100 indicates Rupee real appreciation, eroding export price competitiveness.',
    conceptTag: 'NEER vs REER',
  },
  {
    id: 'b_eco_10',
    subjectCategory: 'Indian Economy',
    question:
      'In WTO Agreement on Agriculture (AoA), subsidies that distort production and trade (such as uncapped price-support procurement above external reference prices) fall under which box?',
    options: ['Green Box', 'Blue Box', 'Amber Box', 'White Box'],
    correctIndex: 2,
    explanation:
      'Amber Box covers trade-distorting subsidies (subject to De Minimis limits); Green Box covers non-distorting R&D/conservation; Blue Box covers production-limiting direct payments.',
    conceptTag: 'WTO Amber/Green/Blue Box',
  },
  {
    id: 'b_eco_11',
    subjectCategory: 'Indian Economy',
    question:
      'What is a "Peace Clause" in the WTO Bali Ministerial (2013) context relevant to India?',
    options: [
      'A ban on all agricultural tariffs globally',
      'Temporary immunity protecting developing countries\' public stockholding food security programmes from WTO legal challenges even if Amber Box limits are breached',
      'Exemption of IT services from customs duties',
      'Mandatory bilateral arbitration for currency disputes',
    ],
    correctIndex: 1,
    explanation:
      'India secured the Bali Peace Clause protecting its MSP-backed PDS food security procurement while negotiating a permanent solution.',
    conceptTag: 'WTO Peace Clause & MSP',
  },
  {
    id: 'b_eco_12',
    subjectCategory: 'Indian Economy',
    question:
      'Which of the following constitute India\'s "Foreign Exchange Reserves" managed by the RBI?\n1. Foreign Currency Assets (FCAs)\n2. Gold Reserves\n3. Special Drawing Rights (SDRs) with IMF\n4. Reserve Tranche Position (RTP) in the IMF\nSelect the correct answer:',
    options: ['1 and 2 only', '1, 2 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    correctIndex: 3,
    explanation:
      'All four components (FCAs, Gold, SDRs, and IMF Reserve Tranche Position) make up India\'s official Forex Reserves.',
    conceptTag: 'Forex Reserves Components',
  },
  {
    id: 'b_eco_13',
    subjectCategory: 'Indian Economy',
    question:
      'Under RBI Priority Sector Lending (PSL) norms, domestic scheduled commercial banks must allocate what minimum percentage of Adjusted Net Bank Credit (ANBC) to priority sectors?',
    options: ['25%', '33%', '40%', '50%'],
    correctIndex: 2,
    explanation:
      'Domestic commercial banks must meet a 40% PSL target (covering Agriculture, MSMEs, Education, Housing, Renewable Energy, etc.), with 18% sub-target for Agriculture.',
    conceptTag: 'Priority Sector Lending',
  },
  {
    id: 'b_eco_14',
    subjectCategory: 'Indian Economy',
    question:
      'What is the core objective of India\'s "Production Linked Incentive (PLI)" scheme?',
    options: [
      'Subsidizing agricultural electricity consumption',
      'Providing financial incentives tied to incremental domestic manufacturing sales and capex to boost global competitiveness and exports',
      'Replacing GST with state-level VAT',
      'Financing overseas acquisitions by PSUs',
    ],
    correctIndex: 1,
    explanation:
      'PLI across 14 strategic sectors (electronics, pharma APIs, solar PV, ACC batteries, textiles, drones) rewards incremental domestic production and exports.',
    conceptTag: 'PLI Manufacturing Scheme',
  },
  {
    id: 'b_eco_15',
    subjectCategory: 'Indian Economy',
    question:
      'What does "Crowding Out" refer to in fiscal policy?',
    options: [
      'Excessive private exports reducing domestic food supply',
      'High government borrowing raising interest rates and reducing available credit for private investment',
      'Foreign tourists displacing domestic consumers',
      'AI automation replacing formal manufacturing workers',
    ],
    correctIndex: 1,
    explanation:
      'When fiscal deficits soak up domestic savings, bond yields and interest rates rise—crowding out private sector borrowing unless matched by productive capex ("crowding in").',
    conceptTag: 'Crowding Out vs Crowding In',
  },
  {
    id: 'b_eco_16',
    subjectCategory: 'Indian Economy',
    question:
      'Which distinction separates Foreign Direct Investment (FDI) from Foreign Portfolio Investment (FPI)?',
    options: [
      'FDI involves a lasting management interest (≥10% equity) and is relatively stable, whereas FPI involves short-term financial market holdings ("hot money")',
      'FPI is permitted only in infrastructure while FDI is permitted only in stocks',
      'FDI is recorded in the Current Account while FPI is in the Revenue Account',
      'FDI cannot exceed 5% in any Indian company',
    ],
    correctIndex: 0,
    explanation:
      'FDI creates long-term productive capacity and technology transfer; FPI enters stock/bond markets and can exit rapidly during global risk-off shocks.',
    conceptTag: 'FDI vs FPI',
  },
  {
    id: 'b_eco_17',
    subjectCategory: 'Indian Economy',
    question:
      'What is a "Sovereign Green Bond" issued by the Government of India?',
    options: [
      'A bond denominated exclusively in US Dollars for oil imports',
      'A government debt instrument whose proceeds are earmarked exclusively for environmentally sustainable and climate-mitigation public projects',
      'A zero-interest loan from the World Bank',
      'A municipal tax exemption certificate for organic farmers',
    ],
    correctIndex: 1,
    explanation:
      'Proceeds from India\'s Sovereign Green Bonds finance renewable energy, clean transport (metro/EV), and green infrastructure under RBI\'s Green Finance framework.',
    conceptTag: 'Sovereign Green Bonds',
  },
  {
    id: 'b_eco_18',
    subjectCategory: 'Indian Economy',
    question:
      'In Banking regulation, what do "Basel III" norms primarily target?',
    options: [
      'Minimum Capital Adequacy Ratio (CRAR), leverage limits, and liquidity buffers (LCR/NSFR) for banks',
      'Uniform interest rates across all global central banks',
      'Eliminating digital payments in rural branches',
      'Merging cooperative banks into regional rural banks',
    ],
    correctIndex: 0,
    explanation:
      'Basel III strengthens bank resilience via higher Tier-1 Common Equity capital, Capital Conservation Buffer, and Liquidity Coverage Ratio.',
    conceptTag: 'Basel III Banking Norms',
  },
  {
    id: 'b_eco_19',
    subjectCategory: 'Indian Economy',
    question:
      'Which index measures India\'s core infrastructure output across 8 Core Industries (Electricity, Steel, Refinery Products, Crude Oil, Coal, Cement, Natural Gas, Fertilizers)?',
    options: ['Purchasing Managers Index (PMI)', 'Index of Industrial Production (IIP — 8 Core Industries)', 'Wholesale Price Index (WPI)', 'Baltic Dry Index'],
    correctIndex: 1,
    explanation:
      'The 8 Core Industries together carry 40.27% weight in the Index of Industrial Production (IIP), led by Refinery Products and Electricity.',
    conceptTag: 'IIP & 8 Core Industries',
  },
  {
    id: 'b_eco_20',
    subjectCategory: 'Indian Economy',
    question:
      'What does "Angel Tax" (abolished in Union Budget 2024–25 to boost startups) refer to?',
    options: [
      'A customs duty on imported solar panels',
      'Income tax on startups when shares were issued to resident/non-resident investors above Fair Market Value under Section 56(2)(viib)',
      'A surcharge on luxury electric vehicles',
      'Capital gains tax on sovereign gold bonds',
    ],
    correctIndex: 1,
    explanation:
      'Abolishing Angel Tax removed valuation friction for early-stage Indian startups raising equity funding.',
    conceptTag: 'Startup Taxation & Angel Tax',
  },
  {
    id: 'b_eco_21',
    subjectCategory: 'Indian Economy',
    question:
      'Which body in India acts as the sole regulator for commodity derivatives, equity markets, mutual funds, and corporate bond disclosures?',
    options: ['RBI', 'SEBI', 'IRDAI', 'PFRDA'],
    correctIndex: 1,
    explanation:
      'Securities and Exchange Board of India (SEBI, statutory since 1992) regulates capital and commodity derivatives markets.',
    conceptTag: 'SEBI & Capital Markets',
  },
  {
    id: 'b_eco_22',
    subjectCategory: 'Indian Economy',
    question:
      'What is "PM Gati Shakti" National Master Plan designed to resolve in India\'s economy?',
    options: [
      'Fragmented departmental planning in infrastructure by integrating 16 Ministries on a GIS-based multimodal logistics platform',
      'Providing free fertilizers to every district',
      'Replacing all state highways with private toll plazas',
      'Regulating cryptocurrency exchanges',
    ],
    correctIndex: 0,
    explanation:
      'PM Gati Shakti synchronizes roads, railways, ports, inland waterways, and industrial corridors via BISAG-N GIS layers to cut logistics costs.',
    conceptTag: 'PM Gati Shakti Logistics',
  },
  {
    id: 'b_eco_23',
    subjectCategory: 'Indian Economy',
    question:
      'What is "Disguised Unemployment", commonly observed in Indian agriculture?',
    options: [
      'Workers losing jobs during winter off-seasons',
      'More workers engaged in a farm than needed so marginal productivity of extra labour is zero',
      'Graduates refusing low-wage jobs',
      'Unemployment caused by technological automation in IT',
    ],
    correctIndex: 1,
    explanation:
      'In disguised unemployment, removing surplus labour from small farms does not reduce total agricultural output (marginal productivity = 0).',
    conceptTag: 'Disguised Unemployment',
  },
  {
    id: 'b_eco_24',
    subjectCategory: 'Indian Economy',
    question:
      'Which payment instrument created by NPCI enables instant 24×7 inter-bank mobile transfers and has become a flagship pillar of India\'s Digital Public Infrastructure?',
    options: ['SWIFT', 'Unified Payments Interface (UPI)', 'RTGS Paper Cheque', 'NEFT Batch Settlement'],
    correctIndex: 1,
    explanation:
      'UPI (launched 2016 by NPCI) is an open, interoperable fast-payment rail integrated into India Stack alongside Aadhaar and DigiLocker.',
    conceptTag: 'UPI & NPCI',
  },
  {
    id: 'b_eco_25',
    subjectCategory: 'Indian Economy',
    question:
      'What is the purpose of the "Account Aggregator (AA)" framework licensed by the RBI?',
    options: [
      'Printing high-denomination currency notes',
      'Consent-based encrypted sharing of financial data between banks/NBFCs to expand cash-flow credit for MSMEs',
      'Auditing Union Ministry budgets',
      'Setting daily gold import quotas',
    ],
    correctIndex: 1,
    explanation:
      'Account Aggregators act as consent managers (data blind) empowering citizens and MSMEs to share verified GST/bank statements for instant collateral-free credit.',
    conceptTag: 'Account Aggregator Framework',
  },
  {
    id: 'b_eco_26',
    subjectCategory: 'Indian Economy',
    question:
      'What does "K-Shaped Recovery" signify after an economic shock?',
    options: [
      'Every sector rebounds uniformly at the same speed',
      'Different sectors or income groups recover at starkly divergent trajectories—formal/tech firms surge while informal/MSMEs lag',
      'Double-dip recession lasting two quarters',
      'Steady V-shaped bounce in agricultural exports only',
    ],
    correctIndex: 1,
    explanation:
      'A K-shaped recovery widens inequality as digital/formal sectors expand upward while contact-intensive and informal micro-enterprises decline or stagnate.',
    conceptTag: 'K-Shaped vs V-Shaped Recovery',
  },
  {
    id: 'b_eco_27',
    subjectCategory: 'Indian Economy',
    question:
      'Under the RBI\'s "Prompt Corrective Action (PCA)" framework, what triggers regulatory restrictions on a commercial bank?',
    options: [
      'Breaching thresholds in Capital Adequacy (CRAR), Asset Quality (Net NPAs), or Leverage',
      'Opening too many rural branches',
      'Offering UPI payments free of charge',
      'Purchasing Government Securities above SLR',
    ],
    correctIndex: 0,
    explanation:
      'PCA intervenes early when a bank\'s capital ratios fall or Net NPAs cross risk thresholds, restricting branch expansion, dividends, and risky lending.',
    conceptTag: 'RBI PCA Framework',
  },
  {
    id: 'b_eco_28',
    subjectCategory: 'Indian Economy',
    question:
      'What is the primary distinction between "GNP" and "GDP"?',
    options: [
      'GNP = GDP + Net Factor Income from Abroad (NFIA)',
      'GDP = GNP + Indirect Taxes',
      'GNP excludes depreciation while GDP includes it',
      'GDP measures only agriculture while GNP measures services',
    ],
    correctIndex: 0,
    explanation:
      'GNP adjusts domestic production (GDP) by adding Net Factor Income from Abroad (income earned by residents abroad minus income earned by foreigners domestically).',
    conceptTag: 'GDP vs GNP',
  },
  {
    id: 'b_eco_29',
    subjectCategory: 'Indian Economy',
    question:
      'Which agricultural mission promotes "More Crop Per Drop" through drip and sprinkler micro-irrigation systems?',
    options: [
      'Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)',
      'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      'Paramparagat Krishi Vikas Yojana (PKVY)',
      'e-NAM',
    ],
    correctIndex: 0,
    explanation:
      'PMKSY ("Har Khet Ko Pani" & "Per Drop More Crop") targets water-use efficiency via micro-irrigation, while PKVY supports organic farming.',
    conceptTag: 'PMKSY Micro-Irrigation',
  },
  {
    id: 'b_eco_30',
    subjectCategory: 'Indian Economy',
    question:
      'What is the primary role of "e-NAM" (National Agriculture Market)?',
    options: [
      'Pan-India electronic trading portal networking existing APMC mandis for transparent price discovery',
      'Providing crop insurance claims for hailstorms',
      'Distributing subsidized urea directly to factories',
      'Fixing international wheat export tariffs',
    ],
    correctIndex: 0,
    explanation:
      'e-NAM integrates physical APMC mandis onto a unified online auction platform, improving price transparency for farmers.',
    conceptTag: 'e-NAM Agri Markets',
  },

  // +33 Environment & Ecology (Total Environment = 42)
  {
    id: 'b_env_1',
    subjectCategory: 'Environment & Ecology',
    question:
      'According to Lindeman\'s 10% Law of energy transfer in an ecosystem, why are food chains typically limited to 3–5 trophic levels?',
    options: [
      'Decomposers consume all sunlight directly',
      'Only about 10% of chemical energy passes from one trophic level to the next, with ~90% lost as metabolic heat',
      'Herbivores cannot digest plant cellulose',
      'Top carnivores outnumber primary producers',
    ],
    correctIndex: 1,
    explanation:
      'Due to 90% energy dissipation at each transfer, energy available shrinks exponentially—keeping energy pyramids always upright and food chains short.',
    conceptTag: '10% Energy Law',
  },
  {
    id: 'b_env_2',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Biomagnification" in an aquatic food chain?',
    options: [
      'Decrease in toxin concentration at higher trophic levels',
      'Progressive increase in concentration of persistent, fat-soluble toxicants (like DDT or mercury) at successive higher trophic levels',
      'Rapid multiplication of phytoplankton due to nitrates',
      'Breakdown of microplastics by sunlight',
    ],
    correctIndex: 1,
    explanation:
      'Non-biodegradable fat-soluble toxins accumulate in tissues and multiply in concentration from plankton → small fish → predatory fish → fish-eating birds.',
    conceptTag: 'Biomagnification',
  },
  {
    id: 'b_env_3',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which marine ecosystem in India is home to the world\'s only floating National Park (Keibul Lamjao) and its endemic Sangai (Brow-antlered Deer)?',
    options: [
      'Chilika Lake (Odisha)',
      'Loktak Lake (Manipur)',
      'Pulicat Lake (AP–TN)',
      'Vembanad Lake (Kerala)',
    ],
    correctIndex: 1,
    explanation:
      'Loktak Lake (Manipur, a Montreux Record Ramsar site) features floating biomass islands called "Phumdis", supporting the endangered Sangai deer.',
    conceptTag: 'Loktak Lake & Sangai',
  },
  {
    id: 'b_env_4',
    subjectCategory: 'Environment & Ecology',
    question:
      'Under the Ramsar Convention on Wetlands, what is the "Montreux Record"?',
    options: [
      'A list of newly discovered coral reef species',
      'A register of Ramsar wetland sites where changes in ecological character have occurred, are occurring, or are likely to occur due to human interference',
      'A global treaty banning mangrove deforestation',
      'An annual award for zero-waste cities',
    ],
    correctIndex: 1,
    explanation:
      'In India, Keoladeo National Park (Rajasthan) and Loktak Lake (Manipur) are currently on the Montreux Record; Chilika Lake was removed in 2002 after successful restoration.',
    conceptTag: 'Montreux Record Wetlands',
  },
  {
    id: 'b_env_5',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Gahirmatha Marine Sanctuary" (near Bhitarkanika, Odisha) globally famous for?',
    options: [
      'Dugong (Sea Cow) breeding lagoons',
      'World\'s largest mass nesting (Arribada) rookery of Olive Ridley Sea Turtles',
      'Only habitat of the Gangetic River Dolphin',
      'Largest kelp forest in Asia',
    ],
    correctIndex: 1,
    explanation:
      'Gahirmatha beach (plus Rushikulya and Devi river mouths in Odisha) hosts massive Arribada nesting of Vulnerable Olive Ridley turtles.',
    conceptTag: 'Olive Ridley & Gahirmatha',
  },
  {
    id: 'b_env_6',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which International Convention regulates international trade in endangered wild fauna and flora specimens through Appendices I, II, and III?',
    options: ['CMS (Bonn Convention)', 'CITES', 'Basel Convention', 'Stockholm Convention'],
    correctIndex: 1,
    explanation:
      'CITES (Convention on International Trade in Endangered Species, 1973) regulates wildlife trade; CMS protects migratory species; Basel controls hazardous waste.',
    conceptTag: 'CITES Wildlife Trade',
  },
  {
    id: 'b_env_7',
    subjectCategory: 'Environment & Ecology',
    question:
      'What does the "Kunming-Montreal Global Biodiversity Framework" (CBD COP15, 2022) "30×30 Target" aim to achieve by 2030?',
    options: [
      'Reduce global coal use by 30% in 30 countries',
      'Conserve and effectively manage at least 30% of Earth\'s land, inland waters, coastal areas, and oceans by 2030',
      'Plant 30 billion mangroves in 30 deltas',
      'Cut plastic packaging by 30% annually',
    ],
    correctIndex: 1,
    explanation:
      'Target 3 of the Kunming-Montreal GBF commits nations to protecting 30% of terrestrial and marine areas by 2030.',
    conceptTag: 'Kunming-Montreal 30x30',
  },
  {
    id: 'b_env_8',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which veterinary drug—widely used in cattle—caused the catastrophic >95% collapse of Gyps vulture populations across India in the 1990s–2000s?',
    options: ['Penicillin', 'Diclofenac', 'Meloxicam', 'Ivermectin'],
    correctIndex: 1,
    explanation:
      'Diclofenac causes acute renal failure (visceral gout) in vultures scavenging treated cattle carcasses. Meloxicam and Tolfenamic acid are vulture-safe alternatives.',
    conceptTag: 'Diclofenac & Vulture Crisis',
  },
  {
    id: 'b_env_9',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Ocean Acidification"?',
    options: [
      'Rise in ocean pH due to glacial melting',
      'Decrease in ocean pH as seawater absorbs excess atmospheric CO₂ forming carbonic acid, reducing carbonate ions needed for shells/corals',
      'Thermal expansion of surface waters from El Niño',
      'Salinity rise in closed inland seas',
    ],
    correctIndex: 1,
    explanation:
      'CO₂ + H₂O → H₂CO₃ lowers ocean pH and depletes aragonite/calcite carbonate ions, impairing calcifying organisms like corals and pteropods.',
    conceptTag: 'Ocean Acidification',
  },
  {
    id: 'b_env_10',
    subjectCategory: 'Environment & Ecology',
    question:
      'With reference to "Blue Carbon", which coastal ecosystems sequester carbon at rates up to 10x higher per hectare than terrestrial tropical forests?',
    options: [
      'Alpine tundra and permafrost',
      'Mangroves, Seagrass meadows, and Tidal Salt Marshes',
      'Subtropical desert scrub',
      'Boreal coniferous taiga',
    ],
    correctIndex: 1,
    explanation:
      'Blue Carbon ecosystems (Mangroves, Seagrasses, Salt Marshes) trap organic carbon deep in waterlogged anaerobic sediments for centuries. India\'s MISHTI scheme promotes mangroves.',
    conceptTag: 'Blue Carbon & Mangroves',
  },
  {
    id: 'b_env_11',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which statutory tribunal in India—established in 2010—has specialized fast-track jurisdiction over civil environmental disputes under 7 scheduled Acts (excluding Wildlife Protection Act 1972 & FRA 2006)?',
    options: [
      'Central Pollution Control Board (CPCB)',
      'National Green Tribunal (NGT)',
      'Genetic Engineering Appraisal Committee (GEAC)',
      'National Biodiversity Authority',
    ],
    correctIndex: 1,
    explanation:
      'NGT (NGT Act 2010) hears cases under Water, Air, EPA 1986, Forest Conservation, Public Liability Insurance, and Biodiversity Act—guided by principles of Sustainable Development, Precautionary Principle, and Polluter Pays.',
    conceptTag: 'National Green Tribunal (NGT)',
  },
  {
    id: 'b_env_12',
    subjectCategory: 'Environment & Ecology',
    question:
      'Under the Biological Diversity Act, 2002, what is the 3-tier institutional structure for Access and Benefit Sharing (ABS)?',
    options: [
      'MoEFCC → CPCB → SPCB',
      'National Biodiversity Authority (NBA) → State Biodiversity Boards (SBBs) → Local Biodiversity Management Committees (BMCs)',
      'NTCA → WCCB → CZA',
      'NDMA → SDMA → DDMA',
    ],
    correctIndex: 1,
    explanation:
      'BDA 2002 creates NBA (national), SBBs (state), and BMCs (local) that prepare People\'s Biodiversity Registers (PBRs).',
    conceptTag: 'Biological Diversity Act 2002',
  },
  {
    id: 'b_env_13',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is the purpose of the "Compensatory Afforestation Fund Management and Planning Authority (CAMPA)" Act, 2016?',
    options: [
      'Paying compensation when forest land is diverted for non-forest projects to fund afforestation and wildlife habitat restoration',
      'Subsidizing timber exports from NE India',
      'Insuring coastal fishermen against cyclones',
      'Regulating urban air quality monitors',
    ],
    correctIndex: 0,
    explanation:
      'CAMPA Act 2016 established National and State Funds (90% to States, 10% Centre) to manage Net Present Value (NPV) and compensatory afforestation levies.',
    conceptTag: 'CAMPA Act 2016',
  },
  {
    id: 'b_env_14',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which pollutant is NOT one of the 8 pollutants used to compute India\'s National Air Quality Index (NAQI)?',
    options: ['PM2.5 and PM10', 'Ozone (O₃) and Ammonia (NH₃)', 'Carbon Dioxide (CO₂)', 'Sulphur Dioxide (SO₂) and Lead (Pb)'],
    correctIndex: 2,
    explanation:
      'NAQI tracks 8 pollutants: PM10, PM2.5, NO₂, SO₂, CO, O₃, NH₃, and Pb. CO₂ is a greenhouse gas, NOT an NAQI local criteria air pollutant!',
    conceptTag: 'National Air Quality Index',
  },
  {
    id: 'b_env_15',
    subjectCategory: 'Environment & Ecology',
    question:
      'What does "Flue Gas Desulphurization (FGD)" installed in coal-fired thermal power plants remove?',
    options: ['Methane', 'Sulphur Dioxide (SO₂)', 'Tropospheric Ozone', 'Radon'],
    correctIndex: 1,
    explanation:
      'FGD scrubbers capture SO₂ from exhaust flue gases before emission, curbing acid rain and secondary PM2.5 sulfate formation.',
    conceptTag: 'Thermal Power SO₂ Control',
  },
  {
    id: 'b_env_16',
    subjectCategory: 'Environment & Ecology',
    question:
      'In Climate Governance, what is the "Carbon Border Adjustment Mechanism (CBAM)" introduced by the European Union?',
    options: [
      'A carbon tariff imposed on carbon-intensive imports (steel, aluminium, cement, fertilizers) into the EU to prevent carbon leakage',
      'A free fund transferring solar panels to Africa',
      'An international ban on air travel',
      'A voluntary tree-planting pledge by EU banks',
    ],
    correctIndex: 0,
    explanation:
      'EU CBAM prices embedded carbon emissions in imports like steel and aluminium, impacting Indian exporters unless domestic carbon credits/decarbonization align.',
    conceptTag: 'EU CBAM & Carbon Leakage',
  },
  {
    id: 'b_env_17',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which species serves as India\'s National Aquatic Animal (and an indicator of freshwater river health in the Ganga–Brahmaputra–Meghna basin)?',
    options: [
      'Gharial',
      'Gangetic River Dolphin (Susu)',
      'Irrawaddy Dolphin',
      'Mahseer',
    ],
    correctIndex: 1,
    explanation:
      'The blind Gangetic River Dolphin (Platanista gangetica, Endangered) navigates via echolocation and serves as an umbrella bio-indicator of river ecology.',
    conceptTag: 'Gangetic River Dolphin',
  },
  {
    id: 'b_env_18',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Biochar" and why is it promoted in climate-smart agriculture?',
    options: [
      'Synthetic plastic mulch sheet',
      'Charcoal-like carbon-rich material produced by pyrolysis of crop residue (like paddy straw) that locks carbon in soil and improves water/nutrient retention',
      'Liquid chemical herbicide',
      'Genetically modified nitrogen bacterium',
    ],
    correctIndex: 1,
    explanation:
      'Converting paddy stubble into Biochar via low-oxygen pyrolysis prevents open stubble burning smog while sequestering carbon in soil.',
    conceptTag: 'Biochar & Stubble Management',
  },
  {
    id: 'b_env_19',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which Indian National Park in Assam is the world\'s stronghold of the Greater One-Horned Rhinoceros (~2/3rds of global population)?',
    options: ['Manas NP', 'Kaziranga NP', 'Nameri NP', 'Dibru-Saikhowa NP'],
    correctIndex: 1,
    explanation:
      'Kaziranga National Park (UNESCO World Heritage Site along the Brahmaputra floodplains) hosts the largest population of Indian One-Horned Rhinos and Eastern Swamp Deer.',
    conceptTag: 'Kaziranga & One-Horned Rhino',
  },
  {
    id: 'b_env_20',
    subjectCategory: 'Environment & Ecology',
    question:
      'In which Indian State is Kuno National Park—chosen for the intercontinental Cheetah Reintroduction Project—located?',
    options: ['Rajasthan', 'Madhya Pradesh', 'Gujarat', 'Maharashtra'],
    correctIndex: 1,
    explanation:
      'Kuno National Park (Sheopur, Madhya Pradesh) received African Cheetahs from Namibia and South Africa to restore open grassland-savanna ecology.',
    conceptTag: 'Kuno NP & Project Cheetah',
  },
  {
    id: 'b_env_21',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is the core principle of "Ecological Succession" from a Pioneer Community (e.g., lichens on bare rock) to a Climax Community?',
    options: [
      'Random extinction of all plants every decade',
      'Predictable, directional replacement of species over time as organisms modify the habitat until a relatively stable climax ecosystem forms',
      'Immediate dominance of large hardwood trees on bare lava',
      'Decline in total biomass and biodiversity',
    ],
    correctIndex: 1,
    explanation:
      'Primary succession (xerarch/hydrarch) progresses via seral stages from pioneer lichens/mosses to stable mesic climax forests.',
    conceptTag: 'Ecological Succession',
  },
  {
    id: 'b_env_22',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is an "Ecotone" and the "Edge Effect"?',
    options: [
      'A dead zone in deep oceans lacking oxygen',
      'A transition zone between two biomes (e.g., mangrove between land and sea) where species richness and density often exceed either adjacent biome',
      'A protected buffer corridor exclusively for tigers',
      'Soil erosion along steep Himalayan slopes',
    ],
    correctIndex: 1,
    explanation:
      'Ecotones (estuaries, mangroves, grasslands-forest edges) exhibit the Edge Effect, hosting unique "edge species" alongside species from both neighbouring habitats.',
    conceptTag: 'Ecotone & Edge Effect',
  },
  {
    id: 'b_env_23',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which international treaty bans the production and use of Persistent Organic Pollutants (POPs, the "Dirty Dozen" such as DDT, PCBs, and Dioxins)?',
    options: [
      'Rotterdam Convention',
      'Stockholm Convention',
      'Minamata Convention',
      'Vienna Convention',
    ],
    correctIndex: 1,
    explanation:
      'Stockholm Convention targets POPs; Minamata targets Mercury; Rotterdam governs Prior Informed Consent for hazardous chemicals; Vienna/Montreal protect Ozone.',
    conceptTag: 'Stockholm & Minamata Conventions',
  },
  {
    id: 'b_env_24',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which of the following is an EX-SITU biodiversity conservation method (outside natural habitat)?',
    options: [
      'National Parks and Biosphere Reserves',
      'Seed Banks, Botanical Gardens, and Cryopreservation',
      'Sacred Groves (Devrais / Orans)',
      'Community Conservation Reserves',
    ],
    correctIndex: 1,
    explanation:
      'Seed banks, zoos, botanical gardens, and tissue culture/cryopreservation conserve genetic diversity EX-SITU; Parks, Sanctuaries, and Sacred Groves are IN-SITU.',
    conceptTag: 'In-Situ vs Ex-Situ Conservation',
  },
  {
    id: 'b_env_25',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which Indian coastal lagoon—spanning Odisha—is Asia\'s largest brackish water lagoon and home to the Endangered Irrawaddy Dolphin?',
    options: ['Pulicat Lake', 'Chilika Lake', 'Vembanad Kol', 'Ashtamudi Lake'],
    correctIndex: 1,
    explanation:
      'Chilika Lake (Odisha) is India\'s first Ramsar site (1981 alongside Keoladeo) and hosts Irrawaddy dolphins and winter migratory birds at Nalabana Sanctuary.',
    conceptTag: 'Chilika Lagoon & Irrawaddy Dolphin',
  },
  {
    id: 'b_env_26',
    subjectCategory: 'Environment & Ecology',
    question:
      'Under the Wildlife (Protection) Amendment Act, 2022, how many Schedules are there now in the Wildlife Protection Act (streamlined from 6)?',
    options: ['2 Schedules', '4 Schedules', '6 Schedules', '8 Schedules'],
    correctIndex: 1,
    explanation:
      'WPA Amendment 2022 rationalized 6 schedules into 4: Schedule I (highest protection), Schedule II (lesser protection), Schedule III (protected plants), and Schedule IV (CITES specimens).',
    conceptTag: 'WPA Amendment 2022 Schedules',
  },
  {
    id: 'b_env_27',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which Indian initiative launched at COP26 (jointly with UK & Australia) aims to build resilient infrastructure in Small Island Developing States (SIDS) against climate disasters?',
    options: ['IRIS (Infrastructure for Resilient Island States)', 'Mission LiFE', 'Green Grids Initiative (OSOWOG)', 'LiDAR Forest Atlas'],
    correctIndex: 0,
    explanation:
      'IRIS (under CDRI) supports SIDS in disaster-resilient infrastructure; OSOWOG ("One Sun One World One Grid") connects cross-border solar grids under ISA.',
    conceptTag: 'IRIS, CDRI & OSOWOG',
  },
  {
    id: 'b_env_28',
    subjectCategory: 'Environment & Ecology',
    question:
      'What does "Eco-Sensitive Zone (ESZ)" around National Parks and Wildlife Sanctuaries act as under the Environment (Protection) Act, 1986?',
    options: [
      'A shock absorber / transition zone regulating polluting red-category industries while allowing sustainable local livelihoods',
      'An industrial mining free-zone',
      'A total eviction zone for all villages within 50 km',
      'An offshore Exclusive Economic Zone',
    ],
    correctIndex: 0,
    explanation:
      'Notified under EPA 1986 (typically up to 10 km or site-specific), ESZs buffer core protected areas against commercial mining, sawmills, and heavy pollution.',
    conceptTag: 'Eco-Sensitive Zones (ESZ)',
  },
  {
    id: 'b_env_29',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which organism is a classic "Mutualistic Symbiosis" between fungi (providing water/minerals) and algae/cyanobacteria (providing photosynthates), widely used as an air-quality bio-indicator against SO₂?',
    options: ['Mycorrhiza', 'Lichens', 'Corals', 'Rhizobium'],
    correctIndex: 1,
    explanation:
      'Lichens are highly sensitive to sulphur dioxide air pollution and disappear in polluted industrial zones.',
    conceptTag: 'Lichens Bio-Indicators',
  },
  {
    id: 'b_env_30',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Net Zero Emissions" (committed by India for 2070)?',
    options: [
      'Absolute zero use of electricity across the country',
      'Achieving balance where residual greenhouse gas emissions are completely offset by natural/technological carbon sinks (forests, soil, CCUS)',
      'Cutting only methane while doubling coal output',
      'Exporting all fossil fuel power plants abroad',
    ],
    correctIndex: 1,
    explanation:
      'Net Zero (Carbon Neutrality) balances anthropogenic GHG emissions with verified removals via afforestation, soil carbon, and Carbon Capture, Utilization & Storage.',
    conceptTag: 'Net Zero 2070',
  },
  {
    id: 'b_env_31',
    subjectCategory: 'Environment & Ecology',
    question:
      'Which type of Wetland in Northeast India (such as Deepor Beel in Assam) plays a vital role as an urban flood sponge and migratory bird refuge?',
    options: ['Karewa', 'Floodplain Beel / Ox-bow Wetland', 'Atoll Lagoon', 'Playa Salt Pan'],
    correctIndex: 1,
    explanation:
      'Deepor Beel (Assam\'s sole Ramsar site) is a permanent freshwater floodplain lake buffering Brahmaputra floodwaters and Guwahati stormwater.',
    conceptTag: 'Deepor Beel Wetland',
  },
  {
    id: 'b_env_32',
    subjectCategory: 'Environment & Ecology',
    question:
      'What is "Greenwashing" in climate finance and corporate ESG reporting?',
    options: [
      'Cleaning solar panels using recycled rainwater',
      'Making misleading or unsubstantiated claims about a product or investment\'s environmental sustainability to appear eco-friendly',
      'Financing mangrove restoration through green bonds',
      'Converting diesel buses to electric fleets',
    ],
    correctIndex: 1,
    explanation:
      'Greenwashing deceives investors/consumers via vague eco-labels; India\'s CCPA and SEBI BRSR guidelines penalize misleading green claims.',
    conceptTag: 'Greenwashing & ESG',
  },
  {
    id: 'b_env_33',
    subjectCategory: 'Environment & Ecology',
    question:
      'In India\'s National Bioenergy / Ethanol Blending Programme (EBP), what target did India advance to 2025–26 for blending ethanol in petrol?',
    options: ['5% (E5)', '10% (E10)', '20% (E20)', '50% (E50)'],
    correctIndex: 2,
    explanation:
      'India advanced the E20 (20% ethanol-blended petrol) target from 2030 to 2025–26 to cut crude import bills, boost farmer income, and lower tailpipe emissions.',
    conceptTag: 'E20 Ethanol Blending',
  },

  // +23 Science, IR & Ethics (Total Science/IR/Ethics = 42)
  {
    id: 'b_sci_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which satellite navigation constellation built by ISRO provides regional positioning, navigation, and timing (PNT) across India and up to 1,500 km beyond its borders?',
    options: ['Galileo', 'NavIC (IRNSS)', 'GLONASS', 'BeiDou'],
    correctIndex: 1,
    explanation:
      'NavIC (Navigation with Indian Constellation) uses satellites in GEO and GSO orbits providing high-accuracy positioning (including L1 civilian band in newer satellites).',
    conceptTag: 'ISRO NavIC',
  },
  {
    id: 'b_sci_2',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is "mRNA Vaccine" technology (pioneered globally during COVID-19 and researched for cancer immunotherapy)?',
    options: [
      'Injecting live weakened bacteria into the bloodstream',
      'Delivering synthetic messenger RNA instructing host cells to temporarily produce a harmless viral protein (antigen) that triggers immune memory',
      'Editing human germline chromosomes permanently',
      'Using magnetic nanoparticles to filter blood plasma',
    ],
    correctIndex: 1,
    explanation:
      'mRNA vaccines do NOT enter the cell nucleus or alter DNA; ribosomes translate the mRNA into spike/target antigens to train B and T cells.',
    conceptTag: 'mRNA Vaccine Mechanism',
  },
  {
    id: 'b_sci_3',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In India\'s Three-Stage Nuclear Power Programme formulated by Dr. Homi Bhabha, what is the abundant domestic fuel targeted for Stage 3 (Advanced Heavy Water Reactors)?',
    options: ['Uranium-235', 'Thorium-232 (converted to fissile Uranium-233)', 'Plutonium-240', 'Deuterium'],
    correctIndex: 1,
    explanation:
      'Stage 1 (PHWR with natural Uranium) → Stage 2 (Fast Breeder Reactor using Plutonium-239 & Thorium blanket) → Stage 3 (Thorium-232 / U-233 cycle utilizing India\'s vast monazite sands).',
    conceptTag: '3-Stage Nuclear Programme',
  },
  {
    id: 'b_sci_4',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What does "Generative AI" (Large Language Models) rely on as its core neural network architecture introduced in 2017?',
    options: [
      'Linear Regression Trees',
      'Transformer Architecture with Self-Attention Mechanism',
      'Boolean Relay Circuits',
      'K-Means Unsupervised Clustering',
    ],
    correctIndex: 1,
    explanation:
      'Transformer self-attention weighs relationships across long token sequences in parallel, powering modern LLMs and India\'s IndiaAI / Bhashini initiatives.',
    conceptTag: 'AI Transformers & IndiaAI',
  },
  {
    id: 'b_sci_5',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is "Antimicrobial Resistance (AMR)" and why does the WHO warn of a silent pandemic?',
    options: [
      'Human skin developing immunity to UV rays',
      'Bacteria, viruses, and fungi evolving to survive standard antibiotics due to overuse in humans, livestock, and poultry',
      'Vaccines losing refrigeration potency',
      'Increased sensitivity to herbal remedies',
    ],
    correctIndex: 1,
    explanation:
      'Misuse of over-the-counter antibiotics and growth-promoter antibiotics in poultry drives AMR ("Superbugs"), tackled via India\'s One Health & Red Line campaigns.',
    conceptTag: 'Antimicrobial Resistance (AMR)',
  },
  {
    id: 'b_sci_6',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which Indian organization acts as the national nodal agency under the IT Act (Section 70B) for responding to cybersecurity incidents and issuing vulnerability advisories?',
    options: ['TRAI', 'CERT-In (Indian Computer Emergency Response Team)', 'UIDAI', 'NITI Aayog'],
    correctIndex: 1,
    explanation:
      'CERT-In (under MeitY) handles cyber incident response, while NCIIPC protects Critical Information Infrastructure (power grids, banking, telecom).',
    conceptTag: 'CERT-In & Cyber Security',
  },
  {
    id: 'b_sci_7',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In India\'s Defence Technology, what distinguishes the "BrahMos" missile developed jointly by DRDO and Russia?',
    options: [
      'A subsonic intercontinental ballistic missile',
      'A supersonic cruise missile capable of launch from land, sea, sub-sea, and air platforms (~Mach 2.8–3.0)',
      'An anti-satellite laser weapon',
      'A short-range unguided artillery rocket',
    ],
    correctIndex: 1,
    explanation:
      'BrahMos (named after Brahmaputra + Moskva) is a ramjet-powered supersonic cruise missile now also exported to partner nations like the Philippines.',
    conceptTag: 'DRDO BrahMos Missile',
  },
  {
    id: 'b_sci_8',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is "Gaganyaan", ISRO\'s flagship human spaceflight programme?',
    options: [
      'A rover landing on Venus',
      'Sending a 3-member Indian crew to a ~400 km Low Earth Orbit for 3 days and returning them safely via LVM3',
      'Building a telescope at Moon\'s South Pole',
      'A solar-sail probe beyond Pluto',
    ],
    correctIndex: 1,
    explanation:
      'Gaganyaan uses human-rated LVM3 (HLVM3) with Crew Escape System and Environmental Control & Life Support System (ECLSS).',
    conceptTag: 'ISRO Gaganyaan Mission',
  },
  {
    id: 'b_sci_9',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is the difference between "Green Hydrogen" and "Grey Hydrogen"?',
    options: [
      'Green Hydrogen is produced by water electrolysis powered by renewable energy (zero carbon); Grey Hydrogen comes from steam methane reforming of fossil natural gas',
      'Grey Hydrogen is stored as solid bars while Green Hydrogen is radioactive',
      'Green Hydrogen uses coal gasification without carbon capture',
      'There is no chemical or production difference',
    ],
    correctIndex: 0,
    explanation:
      'India\'s National Green Hydrogen Mission targets 5 MMT annual green hydrogen production by 2030 to decarbonize steel, fertilizers, and shipping.',
    conceptTag: 'National Green Hydrogen Mission',
  },
  {
    id: 'b_sci_10',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is "CAR-T Cell Therapy" (highlighted by India\'s indigenous NexCAR19 breakthrough at IIT Bombay & Tata Memorial Centre)?',
    options: [
      'Replacing diseased blood vessels with carbon nanotubes',
      'Genetically engineering a patient\'s own T-cells to express Chimeric Antigen Receptors that specifically hunt and destroy blood cancer cells',
      'A robotic knee surgery technique',
      'A synthetic insulin pill',
    ],
    correctIndex: 1,
    explanation:
      'NexCAR19 became India\'s first indigenous CDSCO-approved CAR-T cell immunotherapy, slashing costs by over 90% compared to US therapies.',
    conceptTag: 'CAR-T Cell Immunotherapy',
  },
  {
    id: 'b_ir_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What does India\'s "SAGAR" (Security and Growth for All in the Region) vision focus on?',
    options: [
      'Arctic glacier drilling',
      'Cooperative maritime security, blue economy, HADR, and capacity building across the Indian Ocean Region',
      'Continental railway gauge standardization in Europe',
      'Establishing exclusive military alliances against ASEAN',
    ],
    correctIndex: 1,
    explanation:
      'Launched in 2015, SAGAR positions India as a net security provider and preferred disaster/maritime partner in the Indian Ocean Region (expanded via MAHASAGAR).',
    conceptTag: 'SAGAR Maritime Doctrine',
  },
  {
    id: 'b_ir_2',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which 4 countries constitute the "I2U2" West Asian–Indo-Pacific grouping?',
    options: [
      'India, Indonesia, UK, USA',
      'India, Israel, UAE, USA',
      'Iran, Iraq, UAE, UK',
      'India, Italy, Uganda, USA',
    ],
    correctIndex: 1,
    explanation:
      'I2U2 (India, Israel, UAE, USA) focuses on joint investments in food security corridors, clean energy, water, and space.',
    conceptTag: 'I2U2 Grouping',
  },
  {
    id: 'b_ir_3',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What was a historic institutional outcome of the 2023 New Delhi G20 Summit under India\'s Presidency?',
    options: [
      'Admission of the 55-nation African Union as a permanent G20 member',
      'Dissolution of the World Trade Organization',
      'Abolition of IMF voting quotas',
      'Replacement of UN Security Council by G20',
    ],
    correctIndex: 0,
    explanation:
      'India championed the permanent inclusion of the African Union into the G20 ("Vasudhaiva Kutumbakam" / Voice of the Global South) and launched IMEC and Global Biofuels Alliance.',
    conceptTag: 'G20 New Delhi & African Union',
  },
  {
    id: 'b_ir_4',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which bilateral treaty governs the sharing of the Ganga waters at Farakka between India and Bangladesh (signed in 1996 for 30 years)?',
    options: [
      'Indus Waters Treaty',
      'Ganga Water Sharing Treaty (1996)',
      'Mahakali Treaty',
      'Teesta Interim Pact',
    ],
    correctIndex: 1,
    explanation:
      'Signed in December 1996 for 30 years (up for renewal/review in 2026), the Ganga Water Treaty allocates dry-season flows at Farakka Barrage.',
    conceptTag: 'India-Bangladesh Ganga Treaty',
  },
  {
    id: 'b_ir_5',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Why does the "G4" grouping (India, Brazil, Germany, Japan) coordinate diplomatically at the United Nations?',
    options: [
      'To abolish the UN General Assembly',
      'To mutually support each other\'s bid for permanent seats on a reformed, representative UN Security Council',
      'To regulate Arctic shipping lanes',
      'To create a single global currency',
    ],
    correctIndex: 1,
    explanation:
      'G4 advocates expanding both permanent and non-permanent UNSC seats to reflect 21st-century geopolitical realities (opposed by the "Uniting for Consensus" Coffee Club).',
    conceptTag: 'G4 & UNSC Reforms',
  },
  {
    id: 'b_ir_6',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'Which international financial watchdog—headquartered in Paris—maintains "Grey" and "Black" lists to combat Money Laundering and Terrorist Financing?',
    options: ['World Bank', 'Financial Action Task Force (FATF)', 'Asian Development Bank', 'Bank for International Settlements'],
    correctIndex: 1,
    explanation:
      'FATF sets global AML/CFT standards; India is a full FATF member and passed PMLA 2002.',
    conceptTag: 'FATF & AML/CFT',
  },
  {
    id: 'b_ir_7',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What does the "Montreux Convention of 1936" regulate?',
    options: [
      'Wetlands of international importance',
      'Transit of naval warships and commercial vessels through the Turkish Straits (Bosporus and Dardanelles)',
      'Antarctic mineral exploration',
      'Deep seabed mining in the Pacific',
    ],
    correctIndex: 1,
    explanation:
      'The Montreux Convention gives Türkiye control over the Bosporus and Dardanelles Straits, restricting non-Black Sea warships\' tonnage and duration.',
    conceptTag: 'Montreux Convention (Bosporus)',
  },
  {
    id: 'b_eth_1',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In Immanuel Kant\'s Deontological Ethics (GS-IV), what does the "Categorical Imperative" demand?',
    options: [
      'Always maximize happiness for the greatest number even if one innocent person is harmed',
      'Act only according to rules you could will to be universal laws, and always treat humanity as an end in itself—never merely as a means',
      'Follow whichever action yields the highest personal promotion',
      'Rely exclusively on emotional sympathy without moral rules',
    ],
    correctIndex: 1,
    explanation:
      'Kant emphasizes duty (Deontology) and intrinsic human dignity regardless of consequences—contrasting with Bentham/Mill\'s Consequentialist Utilitarianism.',
    conceptTag: 'Kantian Deontology',
  },
  {
    id: 'b_eth_2',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In Aristotle\'s Virtue Ethics, what is the "Golden Mean"?',
    options: [
      'Averaging exam marks across all subjects',
      'Moral virtue lying as a balanced mean between two extremes of excess and deficiency (e.g., Courage between Rashness and Cowardice)',
      'Using gold reserves to back paper currency',
      'Maximizing material wealth for political stability',
    ],
    correctIndex: 1,
    explanation:
      'Aristotle taught that excellence of character (eudaimonia) comes from habituating balanced virtues—avoiding both deficiency and excess.',
    conceptTag: 'Aristotle Golden Mean',
  },
  {
    id: 'b_eth_3',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What did Mahatma Gandhi mean by "Seven Social Sins" (specifically "Politics without Principles" and "Science without Humanity")?',
    options: [
      'Criminal offences listed under IPC',
      'Ethical pathologies where power, wealth, knowledge, or technology become detached from moral conscience and human welfare',
      'Seven rules for industrial taxation',
      'Religious rituals banned by the Constitution',
    ],
    correctIndex: 1,
    explanation:
      'Gandhi\'s Seven Social Sins (Wealth without Work, Pleasure without Conscience, Knowledge without Character, Commerce without Morality, Science without Humanity, Religion without Sacrifice, Politics without Principles) anchor GS-IV answers.',
    conceptTag: 'Gandhian Seven Social Sins',
  },
  {
    id: 'b_eth_4',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In Public Administration (GS-IV), what is "Conflict of Interest" (actual, potential, or perceived)?',
    options: [
      'Two departments disagreeing over budget allocations',
      'A situation where a public official\'s private financial, family, or personal interests could improperly influence (or appear to influence) official impartiality',
      'A healthy policy debate inside Parliament',
      'Judicial review of an executive ordinance',
    ],
    correctIndex: 1,
    explanation:
      '2nd ARC stresses recusal, asset disclosures, and cooling-off periods to prevent actual and perceived conflicts of interest.',
    conceptTag: 'Conflict of Interest',
  },
  {
    id: 'b_eth_5',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'What is a "Social Audit" (institutionalized under MGNREGA Section 17 and praised by 2nd ARC 12th Report)?',
    options: [
      'An internal audit conducted solely by private chartered accountants',
      'A citizen-led public verification comparing official scheme records against physical ground reality in an open Gram Sabha',
      'Monitoring social media accounts of civil servants',
      'An annual GDP revision by NSO',
    ],
    correctIndex: 1,
    explanation:
      'Social Audits empower ordinary beneficiaries to verify muster rolls, worksites, and wages publicly, curbing corruption through grassroots transparency.',
    conceptTag: 'Social Audit & Probity',
  },
  {
    id: 'b_eth_6',
    subjectCategory: 'Science, IR & Ethics',
    question:
      'In administrative decision-making, what distinguishes "Probity" from mere "Honesty"?',
    options: [
      'Honesty means not stealing, whereas Probity implies proactive adherence to highest ethical standards, transparency, procedural fairness, and public trust',
      'Probity applies only to private corporations',
      'Honesty is enforceable by law while Probity means secrecy',
      'There is no difference between them',
    ],
    correctIndex: 0,
    explanation:
      'Probity is confirmed integrity in public life—going beyond personal non-corruption to institutional transparency, fairness, and stewardship of public resources.',
    conceptTag: 'Probity in Governance',
  },
];

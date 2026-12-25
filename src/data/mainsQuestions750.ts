import { DailyMainsQuestionSpec, MainsQuestionFormat } from './mainsQuestionsGenerator';
import { CanonicalLevelRecord } from '../types/curriculum';

export type BankDifficulty = 'Easy' | 'Moderate' | 'Hard';

export interface MainsBankQuestion {
  index: number; // 1..750
  id: string;
  difficulty: BankDifficulty;
  gsPaper: CanonicalLevelRecord['gsPaper'];
  subject: string;
  topicFocus: string;
  format: MainsQuestionFormat;
  spec: DailyMainsQuestionSpec;
}

interface TopicSeed {
  gsPaper: CanonicalLevelRecord['gsPaper'];
  subject: string;
  topic: string;
  subThemeA: string;
  subThemeB: string;
  anchors: string[];
  diagramHint: string;
}

const GS_TOPIC_SEEDS: TopicSeed[] = [
  // GS-I
  {
    gsPaper: 'GS-I',
    subject: 'History & Culture',
    topic: 'Indus Valley Urban Planning & Civic Sanitation',
    subThemeA: 'grid street geometry and citadel-lower town hierarchy',
    subThemeB: 'covered brick drainage and standardised weights',
    anchors: ['Mohenjo-daro Great Bath', 'Dholavira Water Reservoirs', 'Lothal Dockyard'],
    diagramHint: 'Draw a 3-tier Harappan Civic Layout diagram separating Citadel, Middle Town, and Drainage conduits.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'History & Culture',
    topic: 'Mauryan Dhamma & Asokan Edicts as Administrative Policy',
    subThemeA: 'moral persuasion over coercive statecraft',
    subThemeB: 'Dhamma Mahamattas and welfare governance',
    anchors: ['Major Rock Edict XIII', 'Pillar Edict VII', 'Kalinga Transformation'],
    diagramHint: 'Include a schematic comparing Arthashastra realpolitik with Asokan welfare Dhamma pillars.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'History & Culture',
    topic: 'Bhakti & Sufi Movements in Social Integration',
    subThemeA: 'vernacular literary democratization and anti-caste critique',
    subThemeB: 'syncretic khanqah-matha community networks',
    anchors: ['Kabir Bijak', 'Guru Nanak Dev Ji', 'Nizamuddin Auliya'],
    diagramHint: 'Map regional Bhakti-Sufi currents across North, West, and South India with key social reforms.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'History & Culture',
    topic: 'Revolt of 1857 & Transition to Crown Administration',
    subThemeA: 'agrarian-sepoy grievances and civil-military solidarity',
    subThemeB: 'Government of India Act 1858 and princely realignment',
    anchors: ['Awadh Annexation 1856', 'Queen’s Proclamation 1858', 'Peel Commission'],
    diagramHint: 'Flowchart linking Socio-Economic Grievances -> 1857 Uprising -> Post-1858 Administrative Shifts.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'History & Culture',
    topic: 'Gandhian Mass Satyagraha & Constructive Programme',
    subThemeA: 'ethical mobilisation from Champaran to Quit India',
    subThemeB: 'khadi, village upliftment, and anti-untouchability',
    anchors: ['Champaran 1917', 'Dandi March 1930', 'Harijan Sevak Sangh'],
    diagramHint: 'Timeline highlighting Non-Cooperation, Civil Disobedience, and Constructive Social Reform.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'Geography',
    topic: 'Indian Monsoon Variability, El Nino & IOD',
    subThemeA: 'ITCZ migration, Somali jet, and Mascarene high',
    subThemeB: 'monsoon breaks, spatial floods, and rainfed agriculture',
    anchors: ['Indian Ocean Dipole', 'Madden-Julian Oscillation', 'IMD Long-Range Forecast'],
    diagramHint: 'Sketch an Indian Ocean cross-section showing Mascarene High, Somali Jet, and Western Ghats orography.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'Geography',
    topic: 'Himalayan Cryosphere, GLOFs & Fragile Slope Hazards',
    subThemeA: 'tectonic seismicity and permafrost thaw',
    subThemeB: 'unplanned hydropower, road widening, and early warning',
    anchors: ['NDMA GLOF Guidelines', 'Teesta Basin Study', 'Wadia Institute Monitoring'],
    diagramHint: 'Cross-section of Moraine-Dammed Glacial Lake failure trigger and downstream mitigation zones.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'Society',
    topic: 'Demographic Dividend, Female Labour Force & Care Economy',
    subThemeA: 'median age window and regional fertility divergence',
    subThemeB: 'unpaid care burden, safe mobility, and skilling gaps',
    anchors: ['PLFS Labour Data', 'National Creche Scheme', 'Skill India Mission'],
    diagramHint: '2x2 matrix contrasting Youth Skill Absorption vs Regional Demographic Aging across Indian states.',
  },
  {
    gsPaper: 'GS-I',
    subject: 'Geography',
    topic: 'Urban Heat Islands, Peri-Urban Sprawl & Blue-Green Infra',
    subThemeA: 'impervious concrete surfaces and wetland encroachment',
    subThemeB: 'sponge cities, urban forests, and cool-roof codes',
    anchors: ['AMRUT 2.0 Water Bodies', 'Heat Action Plans', 'ECBC Building Codes'],
    diagramHint: 'Heat-profile schematic comparing Dense Concrete Core vs Blue-Green Sponge Corridor.',
  },
  // GS-II
  {
    gsPaper: 'GS-II',
    subject: 'Indian Polity',
    topic: 'Basic Structure Doctrine & Judicial Review',
    subThemeA: 'implied limits on Article 368 amending power',
    subThemeB: 'constitutional supremacy vs parliamentary sovereignty',
    anchors: ['Kesavananda Bharati (1973)', 'Minerva Mills (1980)', 'I.R. Coelho (2007)'],
    diagramHint: 'Triangle diagram linking Article 13, Article 32/226, and Article 368 Basic Structure balance.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'Indian Polity',
    topic: 'Cooperative & Competitive Federalism in India',
    subThemeA: 'GST Council consensus and Finance Commission transfers',
    subThemeB: 'Governor-State friction and Centrally Sponsored Schemes',
    anchors: ['Article 279A', 'Sarkaria & Punchhi Commissions', '16th Finance Commission'],
    diagramHint: 'Hub-and-Spoke Federal Fiscal & Institutional Architecture linking Union, States, and 3rd Tier.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'Indian Polity',
    topic: '73rd & 74th Amendments: Grassroots Devolution (3Fs)',
    subThemeA: 'Funds, Functions, and Functionaries gap at local bodies',
    subThemeB: 'Panchayat own-source revenue and municipal bond readiness',
    anchors: ['Article 243G & 243W', 'State Finance Commissions', 'E-GramSwaraj Social Audit'],
    diagramHint: '3F Triangle showing gaps in Funds, Functions, and Functionaries across PRIs and ULBs.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'Indian Polity',
    topic: 'Parliamentary Committees, Anti-Defection & Legislative Deliberation',
    subThemeA: 'DRSC scrutiny vs declining sitting days',
    subThemeB: 'Tenth Schedule whip rigidity and Speaker impartiality',
    anchors: ['Tenth Schedule', 'Keisham Meghachandra (2020)', 'Kihoto Hollohan (1992)'],
    diagramHint: 'Legislative Accountability Funnel from Bill Introduction -> DRSC Scrutiny -> Floor Debate.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'Governance',
    topic: 'Digital Public Infrastructure (DPI) & Welfare Inclusion',
    subThemeA: 'Aadhaar-DBT leakage reduction and Open Networks (ONDC)',
    subThemeB: 'biometric exclusion safeguards and offline grievance redressal',
    anchors: ['K.S. Puttaswamy (2017)', 'JAM Trinity', 'DPDP Act 2023'],
    diagramHint: 'Layered DPI Stack showing Identity, Payments, Consent Layer, and Last-Mile Safeguards.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'International Relations',
    topic: 'India’s Multi-Alignment, Global South & Neighbourhood First',
    subThemeA: 'strategic autonomy amid Quad-BRICS multipolarity',
    subThemeB: 'maritime security in Indo-Pacific and connectivity corridors',
    anchors: ['SAGAR Doctrine', 'IMEC Corridor', 'Voice of Global South'],
    diagramHint: 'Concentric Geopolitical Rings: Neighbourhood -> Extended Indo-Pacific -> Multilateral Reform.',
  },
  {
    gsPaper: 'GS-II',
    subject: 'Social Justice',
    topic: 'Universal Health Coverage, Primary Care & Out-of-Pocket Expenditure',
    subThemeA: 'Ayushman Bharat HWCs vs tertiary insurance skew',
    subThemeB: 'district hospital staffing and generic drug supply chains',
    anchors: ['National Health Policy 2017', 'NFHS Indicators', 'Jan Aushadhi Kendra'],
    diagramHint: '3-Tier Care Pyramid highlighting Preventive PHC/HWC investment to cut OOPE.',
  },
  // GS-III
  {
    gsPaper: 'GS-III',
    subject: 'Indian Economy',
    topic: 'Inflation Targeting, Growth-Price Stability & RBI MPC',
    subThemeA: 'food inflation volatility vs core repo transmission',
    subThemeB: 'supply-side warehousing and fiscal-monetary coordination',
    anchors: ['RBI Act Sec 45ZB', 'Flexible Inflation Targeting (4% +/- 2%)', 'CPI vs WPI'],
    diagramHint: 'Transmission loop connecting Repo Rate -> Credit Cost -> Aggregate Demand vs Supply Shocks.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Indian Economy',
    topic: 'Crop Diversification, MSP Reforms & Agrarian Supply Chains',
    subThemeA: 'paddy-wheat procurement bias and groundwater depletion',
    subThemeB: 'FPO collectives, e-NAM integration, and agro-processing',
    anchors: ['Shanta Kumar Committee', 'PM-KISAN & FPO 10,000', 'PMKSY Micro-Irrigation'],
    diagramHint: 'Farm-to-Fork Reform Diagram from Input Rationalisation -> Storage/FPO -> Market Price Discovery.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Indian Economy',
    topic: 'Capex-Led Fiscal Consolidation & Manufacturing PLI',
    subThemeA: 'FRBM glide path and multiplier of logistics infrastructure',
    subThemeB: 'MSME formalisation, R&D spend, and global value chains',
    anchors: ['PM Gati Shakti', 'FRBM Review (N.K. Singh)', 'PLI Semiconductor & Electronics'],
    diagramHint: 'Capex Multiplier Cycle: Logistics Infra -> Lower Logistics Cost -> Export Competitiveness.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Environment & Ecology',
    topic: 'Net-Zero 2070, Grid Storage & Just Energy Transition',
    subThemeA: 'solar-wind intermittency and pumped-hydro/battery storage',
    subThemeB: 'coal-belt worker reskilling and green finance mobilization',
    anchors: ['Panchamrit Targets', 'National Green Hydrogen Mission', 'CCTS Carbon Market'],
    diagramHint: 'Energy Transition Balance showing Renewable Integration + BESS Storage + Just Transition.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Environment & Ecology',
    topic: 'Human-Wildlife Conflict, Corridor Connectivity & FRA Balance',
    subThemeA: 'linear infrastructure fragmentation near buffer zones',
    subThemeB: 'ecoducts, Van Mitra engagement, and swift crop compensation',
    anchors: ['Wildlife Protection Act 1972', 'Project Tiger & Elephant', 'FRA 2006 Section 3'],
    diagramHint: 'Buffer-Core Landscape Diagram illustrating Eco-Sensitive Zone, Overpass Corridor, and Gram Sabha.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Science & Security',
    topic: 'Critical Infrastructure Cybersecurity & Sovereign AI Governance',
    subThemeA: 'ransomware defence for power, banking, and health grids',
    subThemeB: 'deepfake accountability, compute access, and CERT-In drills',
    anchors: ['CERT-In Directions', 'NCIIPC Framework', 'IndiaAI Compute Mission'],
    diagramHint: 'Layered Cyber Defence Shield: Prevention -> Real-Time Threat Intel -> Incident Recovery.',
  },
  {
    gsPaper: 'GS-III',
    subject: 'Internal Security',
    topic: 'Border Management, Drone Threats & Coastal Surveillance',
    subThemeA: 'narco-drone smuggling along western and eastern frontiers',
    subThemeB: 'community border development (Vibrant Villages) and radar grids',
    anchors: ['CIBMS Smart Fencing', 'Vibrant Villages Programme', 'Coastal Security Scheme'],
    diagramHint: 'Integrated Border Shield: Tech Sensors + Inter-Agency Fusion + Border Community Trust.',
  },
  // GS-IV
  {
    gsPaper: 'GS-IV',
    subject: 'Ethics & Integrity',
    topic: 'Foundational Civil Service Values: Objectivity, Empathy & Courage',
    subThemeA: 'constitutional neutrality amid partisan or hierarchy pressure',
    subThemeB: 'compassionate rule application for vulnerable citizens',
    anchors: ['Article 311', 'Nolan Committee Seven Principles', '2nd ARC 4th Report'],
    diagramHint: 'Values Compass centering Constitutional Morality across Integrity, Empathy, and Objectivity.',
  },
  {
    gsPaper: 'GS-IV',
    subject: 'Ethics & Integrity',
    topic: 'Emotional Intelligence in High-Stress District Administration',
    subThemeA: 'de-escalating crowd flashpoints without excessive force',
    subThemeB: 'listening to aggrieved communities while enforcing statutory order',
    anchors: ['Goleman 5 EI Pillars', 'Gandhian Talisman', 'Code of Conduct Rules 1964'],
    diagramHint: 'EI Response Chain: Self-Regulation -> Stakeholder Empathy -> Measured Administrative Action.',
  },
  {
    gsPaper: 'GS-IV',
    subject: 'Ethics & Integrity',
    topic: 'Conflict of Interest, Whistleblower Safeguards & Probity',
    subThemeA: 'recusal norms in public procurement and licensing',
    subThemeB: 'anonymous reporting channels and Citizen Charter accountability',
    anchors: ['Whistle Blowers Protection Act', 'Sevottam Model', 'Central Vigilance Commission'],
    diagramHint: 'Integrity Ecosystem Diagram linking Disclosure -> Transparent E-Tender -> Independent Audit.',
  },
];

interface LensTemplate {
  difficulty: BankDifficulty;
  format: MainsQuestionFormat;
  directives: string[];
  stemBuilder: (seed: TopicSeed, variantIndex: number) => string;
  angleNote: string;
}

const DIFFICULTY_TEMPLATES: Record<BankDifficulty, LensTemplate[]> = {
  Easy: [
    {
      difficulty: 'Easy',
      format: '10M',
      directives: ['Explain', 'Elucidate', 'Outline', 'Describe'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` ${s.gsPaper === 'GS-II' ? 'core constitutional and institutional foundations' : 'key conceptual and structural foundations'} of "${s.topic}", highlighting ${s.subThemeA}. (150 words · 10 Marks)`
          : ` how ${s.subThemeA} and ${s.subThemeB} shape the primary significance of "${s.topic}" in India. (150 words · 10 Marks)`,
      angleNote: 'Foundational Conceptual Clarity & Direct Examples',
    },
    {
      difficulty: 'Easy',
      format: '10M',
      directives: ['Discuss', 'Explain', 'Illustrate'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` the key features and institutional relevance of "${s.topic}" with concrete reference to ${s.anchors[0]}. (150 words · 10 Marks)`
          : ` why strengthening ${s.subThemeB} is essential to address baseline bottlenecks in "${s.topic}". (150 words · 10 Marks)`,
      angleNote: 'NCERT/Baseline Understanding & Institutional Relevance',
    },
  ],
  Moderate: [
    {
      difficulty: 'Moderate',
      format: '10M',
      directives: ['Analyze', 'Examine', 'Compare'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` the interplay between ${s.subThemeA} and ${s.subThemeB} in shaping policy outcomes for "${s.topic}". (150 words · 10 Marks)`
          : ` key implementation gaps in "${s.topic}" despite institutional anchors such as ${s.anchors[0]} and ${s.anchors[1]}. (150 words · 10 Marks)`,
      angleNote: 'Multi-Dimensional Policy Analysis & Field Bottlenecks',
    },
    {
      difficulty: 'Moderate',
      format: '15M',
      directives: ['Examine', 'Discuss', 'Analyze'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` structural bottlenecks and corrective reform pathways for "${s.topic}", citing ${s.anchors.join(' and ')}. (250 words · 15 Marks)`
          : ` how balancing ${s.subThemeA} with ${s.subThemeB} strengthens long-term resilience in "${s.topic}". (250 words · 15 Marks)`,
      angleNote: 'Balanced Cause-Impact-Way-Forward Synthesis',
    },
  ],
  Hard: [
    {
      difficulty: 'Hard',
      format: '15M',
      directives: ['Critically examine', 'Critically evaluate', 'Critically analyze'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` the trade-offs between ${s.subThemeA} and ${s.subThemeB} in "${s.topic}". Suggest an actionable governance roadmap anchored in ${s.anchors[0]} and ${s.anchors[2] ?? s.anchors[1]}. (250 words · 15 Marks)`
          : ` whether existing frameworks such as ${s.anchors[0]} adequately resolve emerging fiscal, federal, or ethical tensions in "${s.topic}". (250 words · 15 Marks)`,
      angleNote: 'Dholpur/Mains Critical Evaluation, Trade-Offs & Constitutional Synthesis',
    },
    {
      difficulty: 'Hard',
      format: '15M',
      directives: ['Evaluate', 'Examine in detail', 'Critically assess'],
      stemBuilder: (s, v) =>
        v % 2 === 0
          ? ` the assertion that reforms in "${s.topic}" fail less due to statutory design and more due to weak accountability around ${s.subThemeB}. Substantiate with illustrations. (250 words · 15 Marks)`
          : ` cross-sectoral implications of "${s.topic}" for sustainable development, citizen trust, and institutional federalism in India over the next decade. (250 words · 15 Marks)`,
      angleNote: 'High-Stakes Analytical Nuance & Committee/Precedent Backing',
    },
  ],
};

export const TOTAL_MAINS_BANK_QUESTIONS = 750;

export const MAINS_QUESTIONS_750: MainsBankQuestion[] = Array.from(
  { length: TOTAL_MAINS_BANK_QUESTIONS },
  (_, i) => {
    const index = i + 1;
    const difficulty: BankDifficulty =
      index <= 250 ? 'Easy' : index <= 500 ? 'Moderate' : 'Hard';
    const localIdx = difficulty === 'Easy' ? i : difficulty === 'Moderate' ? i - 250 : i - 500;
    const seed = GS_TOPIC_SEEDS[(i * 7 + Math.floor(i / GS_TOPIC_SEEDS.length)) % GS_TOPIC_SEEDS.length];
    const round = Math.floor(i / GS_TOPIC_SEEDS.length) + 1;
    const templates = DIFFICULTY_TEMPLATES[difficulty];
    const tpl = templates[(localIdx + round) % templates.length];
    const directive = tpl.directives[(localIdx + seed.topic.length + round) % tpl.directives.length];
    const lensSuffix =
      round > 1
        ? ` Focus specifically on Round-${round} perspective: ${round % 2 === 0 ? seed.subThemeB : seed.anchors[round % seed.anchors.length]}.`
        : '';
    const promptBody = `${tpl.stemBuilder(seed, localIdx + round).replace(/\. \((150|250) words/, `${lensSuffix}. ($1 words`)}`;
    const maxMarks = tpl.format === '10M' ? 10 : 15;
    const wordLimit = tpl.format === '10M' ? 150 : 250;
    const writingSeconds = tpl.format === '10M' ? 420 : 660;
    const id = `mains-q-${String(index).padStart(3, '0')}`;

    const spec: DailyMainsQuestionSpec = {
      id,
      dayNumber: index,
      format: tpl.format,
      maxMarks,
      wordLimit,
      writingSeconds,
      scanUploadGraceSeconds: 120,
      directiveWord: directive,
      gsPaper: seed.gsPaper,
      subject: seed.subject,
      tierLabel: `${difficulty} · Bank #${index}`,
      anchorUnitId: id,
      anchorTopicFocus: `${seed.topic} (${tpl.angleNote})`,
      questionPrompt: `${directive}${promptBody}`,
      mandatoryRubricKeywords: [
        ...seed.anchors,
        seed.subThemeA,
        seed.subThemeB,
      ].slice(0, 6),
      modelTopperFramework: {
        intro: `Define "${seed.topic}" crisply or anchor with ${seed.anchors[0]} to establish UPSC examiner context within 2 lines.`,
        bodyPillars: [
          `Pillar 1 (${seed.gsPaper} Core): Analyse ${seed.subThemeA} with concrete Indian institutional facts.`,
          `Pillar 2 (Applied Tension): Evaluate ${seed.subThemeB} and real administrative/stakeholder trade-offs.`,
          `Pillar 3 (Substantiation): Cite ${seed.anchors.slice(0, 2).join(', ')} to elevate answer beyond generic commentary.`,
        ],
        diagramsOrFlowcharts: seed.diagramHint,
        wayForward: `Propose 2 time-bound, verifiable reforms grounded in ${seed.anchors[seed.anchors.length - 1]} balancing equity and efficiency.`,
      },
      prelimsToMainsTrap: `Avoid listing textbook definitions alone; explicitly answer the directive ("${directive}") with ${seed.anchors[0]} substantiation.`,
    };

    return {
      index,
      id,
      difficulty,
      gsPaper: seed.gsPaper,
      subject: seed.subject,
      topicFocus: seed.topic,
      format: tpl.format,
      spec,
    };
  },
);

export function getMainsBankQuestion(indexOneBased: number): MainsBankQuestion {
  const clamped = Math.max(1, Math.min(TOTAL_MAINS_BANK_QUESTIONS, Math.floor(indexOneBased)));
  return MAINS_QUESTIONS_750[clamped - 1];
}

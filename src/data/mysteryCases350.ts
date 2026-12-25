export type MysteryDifficulty = 'Easy' | 'Moderate' | 'Hard';

export type MysteryDomain =
  | 'Ethics & Integrity'
  | 'Law & Crisis Command'
  | 'Disaster & Field Governance'
  | 'Policy & Public Finance';

export interface MysteryTimelineEvent {
  time: string;
  event: string;
}

export interface MysteryEvidenceClue {
  id: string;
  label: string;
  category: 'Audit Excerpt' | 'Field Report' | 'Citizen Petition' | 'Telemetry / Record';
  detail: string;
}

export interface RealWorldReveal {
  realWorldTitle: string;
  solvedBy: string;
  whatActuallyHappened: string;
  newsArticle: {
    headline: string;
    source: string;
    date: string;
    url: string;
    excerpt: string;
  };
}

export interface MysteryCaseItem {
  index: number; // 1..350
  id: string;
  difficulty: MysteryDifficulty;
  domain: MysteryDomain;
  title: string;
  roleAssigned: string;
  districtContext: string;
  incidentWindow: string;
  incidentLocation: string;
  mysteryBrief: string;
  incidentTimeline: MysteryTimelineEvent[];
  evidenceClues: MysteryEvidenceClue[];
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  legalFramework: string[];
  competingPressures: string[];
  modelSteps: string[];
  realWorldReveal: RealWorldReveal;
  options: string[];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

interface RealWorldCaseTemplate {
  domain: MysteryDomain;
  roleAssigned: string;
  titleStem: string;
  incidentWindow: string;
  incidentLocation: string;
  briefPattern: (difficulty: MysteryDifficulty, unitCode: number) => string;
  incidentTimeline: MysteryTimelineEvent[];
  evidenceClues: MysteryEvidenceClue[];
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  legalFramework: string[];
  competingPressures: string[];
  modelSteps: string[];
  realWorldReveal: RealWorldReveal;
  options: [string, string, string, string];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

const REAL_WORLD_TEMPLATES: RealWorldCaseTemplate[] = [
  {
    domain: 'Disaster & Field Governance',
    roleAssigned: 'Sub-Divisional Officer (SDO)',
    titleStem: 'Cut-Off Hill Sub-Division Lifeline Crisis',
    incidentWindow: 'Monsoon Cycle · 2012',
    incidentLocation: 'Remote Tri-State Border Hill Sub-Division, Northeast India',
    briefPattern: (diff, unit) =>
      `A remote hilly sub-division of over 40 villages has remained disconnected from motorable roads for three decades. Sick villagers and expectant mothers must be carried up to 35 km across swollen streams on bamboo stretchers. Multiple state road proposals have lapsed for lack of budgetary sanction. ${
        diff === 'Hard'
          ? 'Fresh landslides cut off two mule trails while monsoon rains isolate three relief camps ahead of harvest season.'
          : 'Community elders urge urgent motorable alignment across steep forest ridges before the next monsoon peak.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01', event: 'Field tour confirms zero all-weather road access across 100 km tri-junction stretch.' },
      { time: 'Day 06', event: 'Public Works division reiterates zero state capex allocation for the current fiscal year.' },
      { time: 'Day 14', event: 'Village councils pledge voluntary labour if basic earthmover fuel and alignment engineering are arranged.' },
    ],
    evidenceClues: [
      {
        id: 'clue-road-1',
        label: 'PWD Survey Archive Note',
        category: 'Audit Excerpt',
        detail: 'Route survey connecting the valley to two neighbouring state highways was approved technically decades ago but shelved due to Rs 40 lakh gap funding.',
      },
      {
        id: 'clue-road-2',
        label: 'PHC Emergency Transport Log',
        category: 'Field Report',
        detail: '19 obstetric and trauma referrals over 4 months required 6-hour bamboo-stretcher marches; two critical cases delayed overnight.',
      },
      {
        id: 'clue-road-3',
        label: 'Village Council Resolution',
        category: 'Citizen Petition',
        detail: '200+ local residents offer voluntary earth-clearing shramdaan and free local timber bridges if transparent public accounting is published.',
      },
    ],
    hiddenClue:
      'Wait-free budgetary rigidity fails Article 21 health access; audited voluntary crowdfunding + citizen shramdaan with published rupee-by-rupee ledgers bridges urgent last-mile connectivity legally.',
    stakeholders: [
      'Hill Tribal Villages',
      'Expectant Mothers & Patients',
      'Public Works Engineers',
      'Village Development Councils',
    ],
    constraints: [
      'Zero sanctioned state PWD budget in current fiscal',
      'Steep monsoon landslide terrain',
      'Strict public financial auditability required for non-budget donations',
    ],
    legalFramework: [
      'Article 21 (Right to Life & Emergency Health Access)',
      'Conduct Rules Transparency on Public Donations & Trust Accounting',
      'Forest Clearance & Community Consent Norms',
    ],
    competingPressures: [
      'Departmental reluctance citing "no budget head available"',
      'Urgent medical evacuation delays during rains',
      'Need to prevent any allegation of fund mismanagement',
    ],
    modelSteps: [
      'Conduct joint technical inspection with local PWD junior engineers to lock safe, erosion-resistant alignment.',
      'Open an audited, publicly visible community infrastructure account with zero cash secrecy and regular donor disclosure.',
      'Mobilize verified citizen shramdaan alongside earthmovers funded by transparent civic contributions and personal example.',
      'Engage village elders directly for dispute-free land passage and local maintenance ownership.',
      'Submit completed alignment dossier to State/National highway authorities for formal permanent blacktopping & integration.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Building the 100-km "People\'s Road" in Tousem Without Government Funds',
      solvedBy: 'Armstrong Pame (IAS, 2009 Batch) — Sub-Divisional Officer, Tousem (Tamenglong, Manipur)',
      whatActuallyHappened:
        'When told government funds were unavailable, Armstrong Pame contributed Rs 5 lakh from personal savings, launched a transparent social-media crowdfunding campaign raising ~Rs 40 lakh globally, and led villagers in manual road-cutting to connect Manipur, Nagaland, and Assam via the 100-km "People\'s Road" (later incorporated into NH-137).',
      newsArticle: {
        headline: "Manipur bureaucrat Armstrong Pame brings happiness to people of Tousem",
        source: 'India Today',
        date: 'April 3, 2013',
        url: 'https://www.indiatoday.in/india/northeast/story/manipur-bureaucrat-armstrong-pame-brings-happiness-to-people-of-tousem-157786-2013-04-03',
        excerpt: 'Using Facebook and personal savings alongside local villagers\' labour, SDO Armstrong Pame connected remote Tousem subdivision to neighbouring states without direct state grant.',
      },
    },
    options: [
      'File a routine annual budget reminder and postpone action for 3–5 fiscal cycles.',
      'Pair technical PWD alignment checks with an audited community-crowdfunded account and voluntary village shramdaan while documenting every rupee publicly for formal highway integration.',
      'Spend unapproved emergency treasury advances directly without audit approval.',
      'Collect cash door-to-door from villagers without issuing receipts or ledgers.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Ethical resourcefulness within transparent public accounting solves chronic last-mile deprivation while catalyzing formal state highway adoption.',
    upscEthicalPrinciple:
      '2nd ARC Compassionate Probity & Innovation: Bureaucratic initiative must turn "no budget" bottlenecks into transparent citizen partnerships.',
  },
  {
    domain: 'Law & Crisis Command',
    roleAssigned: 'Sub-Divisional Magistrate (SDM)',
    titleStem: 'Riverbed Sand Mafia Syndicate & Political Pressure',
    incidentWindow: 'Monsoon Mining Crackdown · July 2013',
    incidentLocation: 'Rapidly Urbanizing River-Basin Sub-Division, Northern Plains',
    briefPattern: (diff, unit) =>
      `Night-time satellite imagery and bridge-pillar inspections confirm mechanized sand extraction undermining flood embankments along two major rivers supplying an adjacent metropolis. Your flying squads seize dozens of trucks and arrest operators. ${
        diff === 'Hard'
          ? 'Immediately after, an unverified complaint alleges a minor local wall demolition sparked communal friction, triggering intense political pressure for your suspension.'
          : 'Powerful local syndicate handlers lobby superiors claiming enforcement is disrupting construction jobs.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Week 01', event: 'Flying squads seize over 50 illegal sand-mining trucks and register FIRs along two riverbanks.' },
      { time: 'Week 03', event: 'Irrigation engineers warn illegal dredging threatens bridge foundations before peak river discharge.' },
      { time: 'Week 04', event: 'Administrative show-cause/suspension move arises citing "communal sensitivity" over an unrelated village boundary wall.' },
    ],
    evidenceClues: [
      {
        id: 'clue-sand-1',
        label: 'Irrigation Executive Engineer Report',
        category: 'Field Report',
        detail: 'Illegal suction dredging within 200m of bridge piers violated NGT & MMDR safety limits; active syndicates operate 23:00–04:00 hrs.',
      },
      {
        id: 'clue-sand-2',
        label: 'Station House Officer Daily Diary',
        category: 'Telemetry / Record',
        detail: 'Local residents confirmed peaceful voluntary removal of the disputed village boundary wall with zero communal disturbance.',
      },
      {
        id: 'clue-sand-3',
        label: 'Revenue Penalty Ledger',
        category: 'Audit Excerpt',
        detail: 'Prior quarters showed zero royalty recovery despite heavy tipper movement on highway weighbridges.',
      },
    ],
    hiddenClue:
      'Document every seizure with GPS-stamped video, engineer safety memos, and magistrate station diaries beforehand so retaliatory pretexts fail scrutiny under due process.',
    stakeholders: [
      'Riverbank Farmers & Villagers',
      'Mining & Police Joint Task Force',
      'National Green Tribunal Compliance Cell',
      'Illegal Sand Cartel & Intermediaries',
    ],
    constraints: [
      'Maintain communal peace while enforcing MMDR Act & NGT bans',
      'Personal career & transfer/suspension retaliation risk',
      'Prevent structural bridge failure during monsoon',
    ],
    legalFramework: [
      'Mines and Minerals (Development and Regulation) Act, 1957',
      'Environment Protection Act 1986 & NGT Riverbed Mining Directives',
      'AIS (Discipline and Appeal) Rules & Due Process Safeguards',
    ],
    competingPressures: [
      'Mafia lobbies threatening career stagnation',
      'Risk of pretextual administrative allegations against strict officers',
      'Need to maintain uninterrupted impartial law-and-order documentation',
    ],
    modelSteps: [
      'Conduct joint inspections with Mining, Irrigation, and Police officers—never act solo without multi-department witness records.',
      'Geo-tag and video-record all seizures, embankment damage, and peaceful local negotiations in station daily diaries.',
      'Route environmental violations strictly through statutory NGT/MMDR notices and judicial magistrates.',
      'Keep calm, dignified silence toward political friction while submitting complete factual records through official appellate channels.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Gautam Buddha Nagar Sand Mafia Crackdown & Suspension Controversy',
      solvedBy: 'Durga Shakti Nagpal (IAS, 2010 Batch) — SDM Gautam Buddha Nagar, Uttar Pradesh',
      whatActuallyHappened:
        'SDM Durga Shakti Nagpal formed flying squads that seized illegal sand trucks, registered FIRs, and arrested over 100 offenders plundering the Yamuna and Hindon riverbeds. Though abruptly suspended on pretext of a village mosque wall demolition, local villagers and civil society exposed the sand-mafia backlash, leading the state government to revoke her suspension in September 2013.',
      newsArticle: {
        headline: 'IAS officer leading crackdown on UP sand mafia suspended',
        source: 'The Hindu',
        date: 'July 29, 2013',
        url: 'https://www.thehindu.com/news/national/other-states/ias-officer-leading-crackdown-on-up-sand-mafia-suspended/article4965763.ece',
        excerpt: 'SDM Durga Shakti Nagpal mounted an uncompromising campaign against the Yamuna-Hindon sand mafia before her controversial suspension sparked nationwide civil-service outrage.',
      },
    },
    options: [
      'Ignore night-time river dredging to avoid friction with powerful contractors.',
      'Enforce MMDR & NGT directives jointly with Police/Irrigation, maintain GPS-stamped evidence & station diaries, and uphold due process firmly.',
      'Carry out unilateral demolitions without local Peace Committee communication or police diaries.',
      'Resign immediately upon receiving informal warnings from intermediaries.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Methodical evidentiary documentation paired with impartial statutory enforcement shields both public ecology and officer integrity against retaliatory pressure.',
    upscEthicalPrinciple:
      'Civil Service Courage & Fortitude (Nolan Committee Objectivity): Uphold statutory rule of law fearlessly while building watertight factual records.',
  },
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'Project Director (Highways Infrastructure)',
    titleStem: 'National Highway Sub-Contracting & Bribery Leak',
    incidentWindow: 'Flagship Highway Expansion · 2002–2003',
    incidentLocation: 'Four-Lane National Corridor Stretch, Eastern Mineral Belt',
    briefPattern: (diff, unit) =>
      `As Project Director of a flagship multi-crore highway stretch, field inspections reveal major contractors illegally sub-letting work to unqualified local syndicates, falsifying asphalt mix test sheets, and inflating variation bills. ${
        diff === 'Hard'
          ? 'Your internal memo stalls, and intimidators warn staff after a colleague resigns over quality-control pressure.'
          : 'You uncover systematic kickbacks across regional billing offices and must escalate without compromising witness safety.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'Project audit exposes unauthorized sub-contracting of core civil packages.' },
      { time: 'Month 03', event: 'Independent core-cutting reveals sub-standard bitumen thickness despite clearance certificates.' },
      { time: 'Month 05', event: 'Confidential whistleblower dossier drafted requesting strict identity secrecy.' },
    ],
    evidenceClues: [
      {
        id: 'clue-nh-1',
        label: 'Site Quality Lab Core Sample',
        category: 'Audit Excerpt',
        detail: 'Compressive strength and asphalt binder ratio fall 28% below MoRTH tender specs on Package IV.',
      },
      {
        id: 'clue-nh-2',
        label: 'Sub-Contractor Billing Trail',
        category: 'Telemetry / Record',
        detail: 'Heavy machinery deployed belongs to unregistered local syndicates while prime EPC firm bills full Tier-1 rates.',
      },
      {
        id: 'clue-nh-3',
        label: 'Escalation Confidentiality Note',
        category: 'Field Report',
        detail: 'Attached bio-sheet requested sealed anonymity when forwarded beyond regional project hierarchy.',
      },
    ],
    hiddenClue:
      'Whistleblower identity protection is an institutional life-safety duty: audit evidence must be sealed to independent vigilance/CBI channels without circulating complainant names back down the chain.',
    stakeholders: [
      'Honest Project Engineers',
      'National Highway Taxpayers & Commuters',
      'CVC / Independent Vigilance Agencies',
      'EPC Prime Contractors & Sub-Lessees',
    ],
    constraints: [
      'Severe physical safety risks from organized highway mafia',
      'Institutional leaks if complaints pass down open ministry dockets',
      'Preserving technical evidence before repair overlay conceals defects',
    ],
    legalFramework: [
      'Public Interest Disclosure and Protection of Informers (PIDPI) Resolution 2004 / Whistle Blowers Protection Act 2014',
      'Prevention of Corruption Act 1988',
      'Central Vigilance Commission Confidential Complaint Protocol',
    ],
    competingPressures: [
      'Institutional hierarchy wanting "quiet compromise" to meet ribbon-cutting deadlines',
      'Risk of complainant identity leaking to accused contractors',
      'Urgent need for physical core-sample preservation',
    ],
    modelSteps: [
      'Preserve sealed lab core samples, dated photographs, and duplicate digital backups off-site under witness panchnama.',
      'File strictly via sealed CVC PIDPI / CBI confidential whistleblower channels rather than unredacted open ministry mail.',
      'Recommend immediate administrative shield (security cover / safe posting) for whistleblowing engineers and halt tainted bill disbursal.',
      'Black-list defaulting EPC firms and enforce structural rectification at contractor risk-and-cost.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Golden Quadrilateral Corruption Exposure & India\'s Whistleblower Law Catalyst',
      solvedBy: 'Satyendra Dubey (IES Officer) — Project Director, NHAI Koderma & Subsequent CBI Probe',
      whatActuallyHappened:
        'NHAI Project Director Satyendra Dubey exposed rampant sub-contracting and loot on the Golden Quadrilateral highway project in a confidential letter to the PMO asking for anonymity. Tragically, his identity leaked down bureaucratic channels and he was assassinated in Gaya in Nov 2003. A CBI inquiry vindicated his corruption findings, sparking PIDPI (2004) and India\'s Whistle Blowers Protection Act.',
      newsArticle: {
        headline: 'Whistleblower was right: CBI',
        source: 'The Times of India',
        date: 'March 15, 2005',
        url: 'https://timesofindia.indiatimes.com/india/whistleblower-was-right-cbi/articleshow/1051546.cms',
        excerpt: 'CBI investigations verified Satyendra Dubey\'s allegations regarding unauthorized sub-contracting and financial irregularities on the Golden Quadrilateral stretch.',
      },
    },
    options: [
      'Circulate unredacted signed complaints openly down to accused regional offices.',
      'Seal physical core-sample audit proof, freeze disputed contractor payments, and escalate strictly through anonymous PIDPI/CVC & independent investigative channels with witness protection.',
      'Quietly clear faulty highway bills to avoid delay penalties.',
      'Delete site inspection notes to avoid confrontation.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Institutional whistleblower identity protection paired with forensic quality-control freezes prevents both financial loot and fatal retaliation.',
    upscEthicalPrinciple:
      'Institutional Duty of Care & PIDPI Safeguard: Whistleblower anonymity is sacred; systemic ethics reforms must follow sacrifice.',
  },
  {
    domain: 'Disaster & Field Governance',
    roleAssigned: 'District Collector / DDMA Chairperson',
    titleStem: 'Category-5 Super-Cyclone 36-Hour Zero-Casualty Evacuation',
    incidentWindow: 'October Cyclone Window · 2013',
    incidentLocation: 'Densely Populated Eastern Coastal District, Bay of Bengal Belt',
    briefPattern: (diff, unit) =>
      `Meteorological bulletins warn a massive cyclone with 220+ km/h gusts will make direct landfall in 36 hours across your coastal district. Over 8 lakh low-lying residents, fishing hamlets, and hospitals face severe storm-surge inundation. ${
        diff === 'Hard'
          ? 'Many coastal families refuse to vacate thatch homes fearing cattle theft or livelihood loss, while highway bottlenecks delay relief trucks.'
          : 'Memories of a catastrophic prior cyclone that killed nearly 10,000 people trigger intense anxiety across relief rooms.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'T-36 Hrs', event: 'IMD issues Category-5 red alert; state mandate declares "Zero Casualty" operational goal.' },
      { time: 'T-20 Hrs', event: 'Resistant fishing hamlets hesitate to abandon boats and livestock for concrete shelters.' },
      { time: 'T-06 Hrs', event: 'Telecom towers experience brownouts along coastal talukas as outer wind bands strike.' },
    ],
    evidenceClues: [
      {
        id: 'clue-cyc-1',
        label: 'Multi-Purpose Cyclone Shelter Audit',
        category: 'Audit Excerpt',
        detail: '280 concrete shelters + reinforced school buildings verified ready with 7-day dry rations, generators, and women-friendly sanitation.',
      },
      {
        id: 'clue-cyc-2',
        label: 'Block Evacuation Resistance Log',
        category: 'Field Report',
        detail: 'Elderly villagers fear leaving cattle behind; designating adjacent high-ground cattle mounds removes psychological resistance.',
      },
      {
        id: 'clue-cyc-3',
        label: 'VHF / HAM Backup Grid',
        category: 'Telemetry / Record',
        detail: 'Satellite phones and police VHF repeaters bypass cellular tower outage.',
      },
    ],
    hiddenClue:
      'People refuse evacuation mainly to protect elders, pregnant women, and livestock—pre-registering shelters, moving livestock safely, and deploying statutory DDMA requisition turns coercion into rapid community compliance.',
    stakeholders: [
      'Coastal Fishing & Farming Families',
      'NDRF / ODRAF / Police Rescue Teams',
      'District Medical & Maternity Staff',
      'State Disaster Management Authority',
    ],
    constraints: [
      'Narrow 36-hour evacuation window before 220 km/h landfall',
      'Reluctance of households to leave property/livestock',
      'Power & cellular communication blackout likelihood',
    ],
    legalFramework: [
      'Disaster Management Act, 2005 (Sections 30 & 34 DDMA Requisition Powers)',
      'Article 21 Positive State Obligation to Protect Life',
      'NDMA National Cyclone Risk Mitigation Protocols',
    ],
    competingPressures: [
      'Overcoming evacuation hesitation without triggering panic or stampedes',
      'Coordinating buses, pregnant-woman airlifts/hospitalization, and tree-cutting teams concurrently',
      'Sustaining continuous 72-hour command leadership under fatigue',
    ],
    modelSteps: [
      'Set explicit Zone-wise evacuation targets for high-surge coastal belts, prioritizing pregnant women, elderly, and PWDs 24 hours ahead.',
      'Provide designated raised cattle shelters and village watch patrols so families evacuate without livelihood fear.',
      'Commandeer buses/trucks under DM Act Sec 34, test VHF/satellite links, and pre-position JCBs/power saws inland behind wind lines.',
      'Keep kitchens running inside reinforced shelters through storm passage and trigger rapid 24-hour road/power clearance post-landfall.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Cyclone Phailin Zero-Casualty Million-Person Evacuation Benchmark',
      solvedBy: 'Dr. Krishan Kumar (IAS, District Collector Ganjam) & OSDMA / Odisha Administration',
      whatActuallyHappened:
        'Following a strict "Zero Casualty" target ahead of Cyclone Phailin (Oct 2013), IAS officers led by Ganjam Collector Dr. Krishan Kumar (who worked ~100 hours straight) and OSDMA evacuated nearly 1 million people into concrete shelters within 36 hours—reducing deaths to roughly 21–44 compared to ~10,000 in 1999 and earning UNDRR global praise.',
      newsArticle: {
        headline: 'Cyclone evacuation to become global example',
        source: 'UNDRR (United Nations Office for Disaster Risk Reduction)',
        date: 'October 18, 2013',
        url: 'https://www.undrr.org/news/cyclone-evacuation-become-global-example',
        excerpt: 'The evacuation of nearly one million people ahead of Cyclone Phailin turned potential catastrophe into an international benchmark in early-warning disaster governance.',
      },
    },
    options: [
      'Issue a routine newspaper advisory and allow coastal villages to decide individually.',
      'Execute zone-by-zone DM Act evacuation 24+ hrs ahead, hospitalize expectant mothers early, shelter livestock, activate VHF backups, and pre-position clearance teams.',
      'Keep schools open and wait until wind speeds cross 120 km/h before moving buses.',
      'Disconnect all road access inland without setting up shelters.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Empathy-aware logistics (early hospitalization + livestock security + VHF redundancy) turns statutory DDMA evacuation orders into near-zero casualty outcomes.',
    upscEthicalPrinciple:
      'Proactive Humanitarian Statecraft (Article 21): Preparedness and empathy save thousands more lives than post-disaster relief.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'Municipal Commissioner',
    titleStem: 'Municipal Anti-Encroachment vs Elected Corporator Backlash',
    incidentWindow: 'Civic Governance Drive · 2016–2017',
    incidentLocation: 'Planned Satellite Municipal Corporation, Western Metro Belt',
    briefPattern: (diff, unit) =>
      `Upon taking charge as Municipal Commissioner of a booming planned city, audits reveal dozens of illegal high-rise extensions, encroached public footpaths, and blocked stormwater drains linked to influential builder lobbies and local corporators. ${
        diff === 'Hard'
          ? 'Midway through your transparent demolition drive, cross-party corporators move a historic no-confidence resolution against you while thousands of residents march in support of your weekly open-air public grievance walks.'
          : 'Contractors demand cancellation of automated biometric attendance and tender transparency checks.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'GIS audit identifies illegal civic-plot encroachments and unsafe building violations.' },
      { time: 'Month 04', event: 'Statutory MRTP demolition notices served uniformly irrespective of political backing.' },
      { time: 'Month 08', event: 'Elected municipal general body passes political no-confidence vote; citizen petitions surge in support.' },
    ],
    evidenceClues: [
      {
        id: 'clue-nmmc-1',
        label: 'Town Planning Violation Registry',
        category: 'Audit Excerpt',
        detail: '140+ unauthorized commercial slabs built over designated civic amenity plots without fire/structural NOCs.',
      },
      {
        id: 'clue-nmmc-2',
        label: 'Stormwater Drain Flood Survey',
        category: 'Field Report',
        detail: 'Encroached nullahs caused monsoon waterlogging across four residential sectors.',
      },
      {
        id: 'clue-nmmc-3',
        label: 'Weekly "Walk with Commissioner" Log',
        category: 'Citizen Petition',
        detail: 'Direct ward-walk grievance redressal resolved 1,200+ civic sanitation & street-lighting tickets in 90 days.',
      },
    ],
    hiddenClue:
      'Strict adherence to natural justice (statutory show-cause notices before demolition) combined with transparent citizen-outreach walks preserves legal validity even amid elected-body friction.',
    stakeholders: [
      'Taxpaying Flat Buyers & Residents',
      'Municipal Elected Corporators',
      'Town Planning & Encroachment Squad',
      'State Urban Development Department',
    ],
    constraints: [
      'Strict Town Planning Act due-process notice windows',
      'Hostile elected municipal council relations',
      'Balancing firmness with civic dialogue toward cooperative societies',
    ],
    legalFramework: [
      'Municipal Corporations Act & Regional Town Planning (MRTP) Act Notice Rules',
      'Principles of Natural Justice (Show-Cause & Speaking Order)',
      'Municipal Commissioner Executive Statutory Independence Norms',
    ],
    competingPressures: [
      'Political backlash and transfer pressure from builder-corporator nexus',
      'Managing democratic friction cleanly with elected representatives without arrogance',
      'Protecting innocent middle-class homebuyers caught in illegal projects',
    ],
    modelSteps: [
      'Serve uniform, non-discriminatory statutory show-cause and speaking demolition orders under Town Planning law.',
      'Hold documented ward-level open public meetings so citizens clearly distinguish legal enforcement from personal vendetta.',
      'Separate municipal vendor/biometric audit reforms from personal conflict—brief the general body formally with audited facts.',
      'Accept statutory state transfer orders with grace while ensuring zero tampering with digital enforcement/tender files.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Navi Mumbai Anti-Encroachment Drive & Citizen "Walk with the Commissioner"',
      solvedBy: 'Tukaram Mundhe (IAS, 2005 Batch) — Commissioner, Navi Mumbai Municipal Corporation (NMMC)',
      whatActuallyHappened:
        'IAS officer Tukaram Mundhe strictly enforced MRTP building norms, cleared encroachments on civic plots/footpaths, introduced biometric attendance, and launched weekly "Walk with the Commissioner" public grievance drives. Even after facing a political no-confidence vote and transfer in March 2017, thousands of residents protested in support of his clean, rule-based administration.',
      newsArticle: {
        headline: 'Navi Mumbai civic chief who took on land mafia shunted',
        source: 'The Times of India',
        date: 'March 26, 2017',
        url: 'https://timesofindia.indiatimes.com/city/navi-mumbai/navi-mumbai-civic-chief-who-took-on-land-mafia-shunted/articleshow/57820915.cms',
        excerpt: 'Municipal Commissioner Tukaram Mundhe faced political opposition after dismantling illegal encroachments and land-mafia violations across Navi Mumbai.',
      },
    },
    options: [
      'Selectively ignore illegal structures linked to influential councilors.',
      'Enforce Town Planning statutory notices uniformly with clear speaking orders, maintain transparent ward-walk citizen accountability, and hand over clean files upon transfer.',
      'Demolish occupied apartments overnight without serving statutory show-cause notices.',
      'Close public grievance hearings permanently.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Impartial statutory enforcement backed by transparent citizen engagement wins durable public trust even against entrenched vested interests.',
    upscEthicalPrinciple:
      'Impartiality & Rule of Law (2nd ARC Ethics in Urban Governance): Public office exists for statutory fairness, not selective appeasement.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'District Collector / High Court Special Legal Officer',
    titleStem: 'Multi-Thousand Crore Illegal Granite Quarry Audit',
    incidentWindow: 'Mineral Royalty Investigation · 2012–2015',
    incidentLocation: 'Granite-Rich Southern Temple District',
    briefPattern: (diff, unit) =>
      `Leased granite quarries across multiple talukas report modest royalty payments while satellite terrain maps show hills vanished well beyond lease boundaries onto poramboke (commons) land and irrigation tank beds. ${
        diff === 'Hard'
          ? 'Your initial report uncovers a staggering Rs 16,000+ crore estimated exchequer loss; witnesses later allege grim cover-ups inside quarry pits as influential exporters challenge your jurisdiction.'
          : 'Exporters petition for immediate delay of physical boundary surveys.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Stage 01', event: 'Collectorate mineral teams inspect 175 licensed and adjoining unlicensed quarry pits.' },
      { time: 'Stage 02', event: 'Total-station drone/laser volume survey reveals massive depth & boundary encroachment.' },
      { time: 'Stage 03', event: 'High Court appoints Special Officer to seal, quantify, and submit an exhaustive judicial report.' },
    ],
    evidenceClues: [
      {
        id: 'clue-gran-1',
        label: '3D Pit Volume vs Permit Royalty Diff',
        category: 'Audit Excerpt',
        detail: 'Actual cubic metres extracted exceed transport-permit royalty receipts by 600%+ across major export leases.',
      },
      {
        id: 'clue-gran-2',
        label: 'Revenue Village Encroachment Map',
        category: 'Telemetry / Record',
        detail: 'Village irrigation canals and temple land boundaries quarried 40 metres deep past lease pillars.',
      },
      {
        id: 'clue-gran-3',
        label: 'Whistleblower Safety Memo',
        category: 'Field Report',
        detail: 'Field informants request court-monitored physical security before pinpointing concealed dump sites.',
      },
    ],
    hiddenClue:
      'Physical volumetric 3D pit measurement + matching customs port export invoices catches illegal quarrying far beyond forged truck-permit books.',
    stakeholders: [
      'State Exchequer & Taxpayers',
      'Local Farmers & Irrigation Tank Users',
      'High Court Monitoring Bench',
      'Granite Quarry Operators & Workers',
    ],
    constraints: [
      'Personal security threats against honest investigators',
      '175 scattered sites requiring scientific volume measurement',
      'Natural-justice verification against exporters\' court appeals',
    ],
    legalFramework: [
      'Mines and Minerals (Development and Regulation) Act, 1957 (Section 21 Penalties)',
      'State Minor Mineral Concession Rules',
      'Public Trust Doctrine (Natural Resources Belong to Citizens)',
    ],
    competingPressures: [
      'Organized wealth & intimidation from multi-crore mineral lobbies',
      'Urgent need for objective forensic measurement to defeat procedural stay orders',
      'Rehabilitating livelihood options for daily quarry workers',
    ],
    modelSteps: [
      'Constitute multi-disciplinary scientific survey teams (Revenue, Geology, Forest, PWD) with video-documented 3D volumetric pit scans.',
      'Cross-verify pit volumes against customs export shipping bills and electricity meter loads at polishing units.',
      'Seek judicial protection/camera recording for vulnerable field witnesses and submit itemized, lease-by-lease loss schedules to court.',
      'Recommend environmental restoration cess and statutory confiscation under Section 21 MMDR Act.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Madurai Rs 16,000 Crore Granite Mining Probe',
      solvedBy: 'U. Sagayam (IAS) — Collector Madurai & Madras High Court Special Legal Commissioner',
      whatActuallyHappened:
        'As Madurai Collector (2012), U. Sagayam exposed illegal granite quarrying causing an estimated ~Rs 16,000 crore loss to the state exchequer. Later appointed Special Legal Commissioner by the Madras High Court, he courageously inspected 175 quarries despite threats, documented massive boundary & criminal violations, and filed a landmark probe report.',
      newsArticle: {
        headline: 'Sagayam to begin probe into granite scam today',
        source: 'The Hindu',
        date: 'December 4, 2014',
        url: 'https://www.thehindu.com/news/cities/Madurai/sagayam-to-begin-probe-into-granite-scam-today/article6657813.ece',
        excerpt: 'Madras High Court-appointed Legal Commissioner U. Sagayam launched comprehensive inspections into alleged illegal granite quarrying across Madurai.',
      },
    },
    options: [
      'Accept self-declared quarry operator books without inspecting pit dimensions.',
      'Execute scientific 3D volumetric surveys cross-matched against customs export records, protect witnesses via court channels, and compute itemized statutory recovery.',
      'Shut down small brick kilns instead while exempting major exporters.',
      'Delay field visits until leases expire naturally.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Forensic scientific measurement linked to port export trails defeats paper-permit evasion and protects finite natural wealth.',
    upscEthicalPrinciple:
      'Stewardship of Public Commons (Article 39(b)): An officer is custodian of state natural resources against predatory extraction.',
  },
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'District Collector',
    titleStem: 'Dignified Urban Hunger Solution Without Extra Budget',
    incidentWindow: 'Civic Compassion Program · 2015',
    incidentLocation: 'Coastal Commercial City District, Southern India',
    briefPattern: (diff, unit) =>
      `Hospital attendants, elderly destitute citizens, and daily-wage migrants stranded in a bustling city often skip meals because formal BPL ration formalities require local domicile cards they do not possess—or feel humiliated queuing at charity vans. Meanwhile, local restaurants dispose of surplus edible capacity and citizens wish to help reliably. ${
        diff === 'Hard'
          ? 'At the same time, neglected 14-acre city ponds choked with plastic waste trigger urban flooding and vector disease with minimal municipal desilting funds.'
          : 'You must design zero-corruption, dignity-preserving civic participation without waiting for new state scheme grants.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'District review highlights hungry hospital attendants & zero-document migrants excluded from PDS.' },
      { time: 'Month 02', event: 'Consultations with local Hotel & Restaurant Association reveal willingness to accept prepaid dignity tokens.' },
      { time: 'Month 04', event: 'Youth volunteers ask for meaningful civic missions to clean clogged urban water bodies.' },
    ],
    evidenceClues: [
      {
        id: 'clue-koz-1',
        label: 'Medical College Attendant Survey',
        category: 'Citizen Petition',
        detail: '70% of rural patient families sleeping outside government wards skip dinner due to high out-of-pocket costs.',
      },
      {
        id: 'clue-koz-2',
        label: 'Hoteliers Association Pledge',
        category: 'Field Report',
        detail: 'Participating eateries agree to serve full wholesome meals at cost price upon anonymous token redemption with zero stigma.',
      },
      {
        id: 'clue-koz-3',
        label: 'Pond Encroachment & Volunteer Log',
        category: 'Audit Excerpt',
        detail: 'Students volunteer for weekend pond desilting if equipment, medical safety, and local community hospitality are arranged.',
      },
    ],
    hiddenClue:
      'Replacing demeaning charity queues with anonymous restaurant meal coupons ("suspended-coffee" trust model) lets needy citizens eat with complete dignity alongside paying patrons.',
    stakeholders: [
      'Destitute Citizens & Patient Attendants',
      'Hotel & Restaurant Owners Association',
      'Youth Volunteers & Social Media Citizens',
      'Municipal & Revenue Collectors',
    ],
    constraints: [
      'Preserve 100% human dignity—no humiliating "beggar queues" or intrusive interrogation',
      'Zero diversion of statutory disaster/PDS funds',
      'Maintain strict financial audit of voluntary donor boxes',
    ],
    legalFramework: [
      'Article 21 Right to Food with Human Dignity (PUCL vs Union of India)',
      'Trust & Societies Transparency Norms for Civic Crowd-Funding',
      'Local Self-Government Community Partnership Guidelines',
    ],
    competingPressures: [
      'Ensuring meal coupons are never stigmatized or resold for cash',
      'Sustaining long-term restaurant & volunteer enthusiasm beyond launch hype',
      'Guarding district social-media outreach against partisan tone',
    ],
    modelSteps: [
      'Partner formally with the local Hoteliers Association to issue uniform dignity coupons distributed transparently at railway stations, hospitals, and collectorate counters.',
      'Ensure coupon bearers dine inside regular restaurant seating with identical quality—never via backdoor queues.',
      'Audit voluntary donation boxes weekly via multi-member civil society & revenue committees.',
      'Extend the exact civic empathy network to weekend community pond-restoration drives with local hospitality.',
    ],
    realWorldReveal: {
      realWorldTitle: '"Compassionate Kozhikode" & Operation Sulaimani Hunger-With-Dignity Model',
      solvedBy: 'Prasanth Nair (IAS, "Collector Bro") — District Collector, Kozhikode, Kerala',
      whatActuallyHappened:
        'Partnering with the Kerala Hotel and Restaurants Association, Prasanth Nair launched "Operation Sulaimani" allowing anyone hungry to collect a free dignity coupon from public counters and eat respectfully at top local restaurants funded by voluntary donor boxes, alongside volunteering drives like cleaning Mananchira & regional water bodies with community biryani.',
      newsArticle: {
        headline: 'Kozhikode IAS officer does it again, now offers biriyani to clean water body',
        source: 'The Indian Express',
        date: 'March 2, 2016',
        url: 'https://indianexpress.com/article/india/india-news-india/kozhikode-ias-officer-does-it-again-now-offers-biriyani-to-clean-water-body/',
        excerpt: 'District Collector Prasanth Nair mobilized thousands of volunteers under Compassionate Kozhikode alongside Operation Sulaimani to solve civic challenges empathetically.',
      },
    },
    options: [
      'Require 3 domicile certificates before offering emergency food aid.',
      'Co-create anonymous restaurant meal-token partnerships funded by audited civic boxes so anyone eats with full dignity alongside regular patrons.',
      'Set up gated camera-filmed distribution queues outside collectorate gates.',
      'Wait 3 years for central budget approval before organizing volunteer civic cleanups.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Empathy-driven administrative design preserves constitutional dignity while turning public goodwill into self-sustaining civic infrastructure.',
    upscEthicalPrinciple:
      'Empathy, Dignity & Emotional Intelligence (Article 21): How help is delivered matters as much as the aid itself.',
  },
  {
    domain: 'Law & Crisis Command',
    roleAssigned: 'Chief Constitutional Electoral Officer',
    titleStem: 'Chronic Booth Capturing, Money Power & Paper-Code Elections',
    incidentWindow: 'Electoral Governance Reform · 1990–1996',
    incidentLocation: 'Multi-State Parliamentary & Assembly Elections',
    briefPattern: (diff, unit) =>
      `A vital constitutional oversight body has long been mocked as a "toothless advisor." Ahead of massive elections, musclemen routinely intimidate rural booths, state ministries release populist handouts days before polling, and bogus impersonation voting runs rampant without voter identity proof. ${
        diff === 'Hard'
          ? 'Senior politicians threaten impeachment and insist issuing universal photo ID cards across hundreds of millions of voters is logistically impossible.'
          : 'Returning officers report fear of post-election state punitive transfers if they report ruling-party violations.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Phase 01', event: 'Review uncovers over 150 recurring electoral malpractices left unpunished in prior cycles.' },
      { time: 'Phase 02', event: 'Commission invokes plenary Article 324 constitutional powers to turn the advisory Code strictly binding.' },
      { time: 'Phase 03', event: 'States protest "No ID, No Vote" mandate citing administrative cost and logistics.' },
    ],
    evidenceClues: [
      {
        id: 'clue-ec-1',
        label: 'Returning Officer Security Audit',
        category: 'Field Report',
        detail: 'Deploying out-of-state central observers and staggered polling allows tight central paramilitary coverage of sensitive booths.',
      },
      {
        id: 'clue-ec-2',
        label: 'MCC Violation Pattern Sheet',
        category: 'Audit Excerpt',
        detail: 'Official vehicles, state circuit houses, and ad-hoc foundation stones were misused until strict spending caps and zero-tolerance postponement followed.',
      },
      {
        id: 'clue-ec-3',
        label: 'Electoral Roll Impersonation Sample',
        category: 'Telemetry / Record',
        detail: 'Random booth audits reveal 12% ghost/duplicate names resolvable only by photo-linked Elector Identity Cards.',
      },
    ],
    hiddenClue:
      'Article 324 vests plenary residual power of superintendence: staggering poll phases, deploying outside IAS/IPS observers, and enforcing "No EPIC, No Poll" systematically breaks local muscle capture.',
    stakeholders: [
      'Hundreds of Millions of Voters',
      'Out-of-State Election Observers',
      'Political Parties & Candidates',
      'Supreme Court & Constitutional Press',
    ],
    constraints: [
      'Massive population scale across diverse rural & urban terrain',
      'Fierce pushback from incumbent state administrations',
      'Avoiding authoritarian excess while restoring fearlessness to rules',
    ],
    legalFramework: [
      'Constitution of India Article 324 (Superintendence, Direction & Control of Elections)',
      'Representation of the People Act, 1951 (Corrupt Practices & Expenditure Limits)',
      'Model Code of Conduct & Mohinder Singh Gill Jurisprudence',
    ],
    competingPressures: [
      'Balancing zero-tolerance enforcement with natural-justice fairness so genuine marginalized voters aren\'t excluded abruptly',
      'Withstanding intense executive/parliamentary hostility without personal grandstanding',
    ],
    modelSteps: [
      'Enforce Model Code of Conduct strictly—ban official machinery misuse, freeze pre-poll freebie announcements, and order re-polls cleanly where booth capture occurs.',
      'Phase elections scientifically so Central Armed Police Forces guard every hyper-sensitive polling booth.',
      'Mandate phased universal Photo Voter ID (EPIC) rollout with accessible rural photo camps so legitimate citizens aren\'t disenfranchised.',
      'Appoint independent out-of-state IAS/IPS/IRS expenditure and general observers insulated from local political reprisal.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Rewriting India\'s Electoral Integrity — EPIC Cards, MCC Teeth & Observer System',
      solvedBy: 'T.N. Seshan (IAS, 1955 Batch) — 10th Chief Election Commissioner of India',
      whatActuallyHappened:
        'Taking charge as CEC in Dec 1990, T.N. Seshan invoked Article 324 to give sharp teeth to the Model Code of Conduct, rolled out Voter Photo ID cards (EPIC), enforced campaign expenditure caps, deployed independent observers and central paramilitary forces, and drastically curbed booth capturing—creating what is remembered as "The Seshan Effect."',
      newsArticle: {
        headline: 'T.N. Seshan obituary: The man who cleaned up the Indian electoral system',
        source: 'The Hindu',
        date: 'November 11, 2019',
        url: 'https://www.thehindu.com/news/national/tn-seshan-obituary-the-man-who-cleaned-up-the-indian-electoral-system/article29939660.ece',
        excerpt: 'Former CEC T.N. Seshan transformed the Election Commission into a fearless constitutional watchdog through EPIC voter cards and uncompromising Model Code enforcement.',
      },
    },
    options: [
      'Treat the Model Code of Conduct as merely symbolic advice.',
      'Invoke Article 324 to enforce the MCC, deploy out-of-state observers and staggered CAPF protection, audit campaign accounts, and roll out universal EPIC voter IDs.',
      'Postpone national elections indefinitely without remedial timeline.',
      'Allow incumbent state cabinets to supervise poll observers directly.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Institutional autonomy backed by constitutional powers turns formal rules on paper into lived democratic equality.',
    upscEthicalPrinciple:
      'Constitutional Integrity & Fearlessness: Independent regulators protect democracy only when they enforce rules equally upon the powerful.',
  },
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'District Social Audit & Transparency Facilitator',
    titleStem: 'Phantom Muster Rolls Exposed by Open Village Audits',
    incidentWindow: 'Grassroots Transparency Movement · 1994–1996',
    incidentLocation: 'Semi-Arid Rural Blocks, Western India',
    briefPattern: (diff, unit) =>
      `Rural daily-wage labourers report receiving less than half the statutory minimum wage for public check-dam and school repairs, yet local officials claim all funds were paid transparently. When villagers ask to inspect muster rolls and bills, clerks cite the colonial Official Secrets Act claiming public works ledgers are "confidential government property." ${
        diff === 'Hard'
          ? 'Powerful sarpanches and block engineers threaten boycott of public hearings while unpaid labourers mount an indefinite dharna in the sub-divisional town.'
          : 'You uncover deceased names and migrant workers still marked "present" on verified payment vouchers.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Dec 1994', event: 'First rural public hearing reads official muster rolls aloud before 1,000 villagers.' },
      { time: 'Mid 1995', event: 'Villagers spot ghost names, fake cement bills, and non-existent culverts on paid ledgers.' },
      { time: 'Apr 1996', event: '44-day peaceful town agitation demands legal right to inspect and photocopy all public bills.' },
    ],
    evidenceClues: [
      {
        id: 'clue-rti-1',
        label: 'Block Muster Roll Cross-Check',
        category: 'Audit Excerpt',
        detail: '22 workers listed on a Panchayat check-dam voucher had either migrated to another city or passed away years earlier.',
      },
      {
        id: 'clue-rti-2',
        label: 'School Building Bill vs Actual Roof',
        category: 'Field Report',
        detail: 'Public ledger records full expenditure for finished classrooms where villagers see only bare foundations.',
      },
      {
        id: 'clue-rti-3',
        label: 'Official Secrets Refusal Memo',
        category: 'Citizen Petition',
        detail: 'Clerks refused certified copies of public expenditure citing administrative secrecy rules.',
      },
    ],
    hiddenClue:
      'Open-air reading of official bills before the exact community where money was spent ("Jan Sunwai" Social Audit) exposes phantom works instantly without expensive external detectives.',
    stakeholders: [
      'Rural Daily-Wage Workers',
      'Gram Sabha Residents',
      'Block Development & Panchayat Staff',
      'State Transparency Activists',
    ],
    constraints: [
      'Overcoming bureaucratic secrecy culture rooted in Official Secrets Act 1923',
      'Preventing retaliation against village social-audit speakers',
      'Codifying inspection rights into durable statutory law',
    ],
    legalFramework: [
      'Article 19(1)(a) Citizen Right to Know Public Expenditure',
      'Social Audit & Panchayati Raj Accountability (Precursor to RTI Act 2005)',
      'Minimum Wages Act 1948 & Sec 4 Proactive Disclosure Norms',
    ],
    competingPressures: [
      'Resistance from petty officials and local elites fearing exposure',
      'Maintaining strictly peaceful, evidence-based public hearings',
      'Translating local block victories into state and national statutory guarantees',
    ],
    modelSteps: [
      'Publish certified photocopies of muster rolls, cash books, and material vouchers at Panchayat Bhavans 15 days prior.',
      'Conduct neutral, multi-stakeholder public Jan Sunwai hearings where every bill is read aloud and physically verified on site.',
      'Recover verified misappropriated wages directly for labourers while initiating departmental/criminal recovery against culpable officials.',
      'Institutionalize statutory proactive disclosure (digital/wall-painted ledgers) so citizens never have to beg for public accounts.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Kot Kirana & Beawar Jan Sunwais — Birth of India\'s RTI Act 2005',
      solvedBy: 'Aruna Roy (former IAS), Nikhil Dey, Shankar Singh & MKSS (Mazdoor Kisan Shakti Sangathan)',
      whatActuallyHappened:
        'Resigning from the IAS to work with rural Rajasthan labourers, Aruna Roy and MKSS pioneered open-air Jan Sunwais (public hearings) starting in Kot Kirana (Dec 1994) and a 44-day dharna in Beawar (1996) with the slogan "Hamara Paisa, Hamara Hisab"—forcing corrupt muster rolls into the open and catalyzing India\'s landmark Right to Information Act, 2005.',
      newsArticle: {
        headline: 'Candlelight before codification',
        source: 'The Hindu',
        date: 'October 2025',
        url: 'https://www.thehindu.com/news/national/rajasthan/candlelight-before-codification/article70164354.ece',
        excerpt: 'From rural Rajasthan Jan Sunwais and Beawar\'s grassroots fight against muster-roll corruption emerged the national Right to Information framework.',
      },
    },
    options: [
      'Keep public works bills sealed under the Official Secrets Act to avoid embarrassment.',
      'Institutionalize advance wall-disclosure and open Jan Sunwai social audits where communities verify muster rolls and recover unpaid wages cleanly.',
      'Audit public works only internally behind closed district doors every 5 years.',
      'Cancel rural wage schemes whenever discrepancies arise.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Transparency in public expenditure turns ordinary citizens into empowered custodians of ethical governance.',
    upscEthicalPrinciple:
      'Transparency & Social Accountability (2nd ARC Right to Information): Sunlight on public ledgers is the strongest antidote to rural leakage.',
  },
  {
    domain: 'Disaster & Field Governance',
    roleAssigned: 'District Collector',
    titleStem: 'Conflict-Zone Youth Alienation & Tribal Education Turnaround',
    incidentWindow: 'LWE District Initiative · 2011–2016',
    incidentLocation: 'Left-Wing Extremism (LWE) Affected Tribal District, Central India',
    briefPattern: (diff, unit) =>
      `A forested mineral-rich district suffers severe insurgency, damaged remote schools, and near-zero tribal youth representation in engineering, medical, or university institutions. Most Class 11–12 students have never met a single career mentor outside the conflict zone and risk dropping out or getting lured into extremism. ${
        diff === 'Hard'
          ? 'Insurgents oppose state-built isolated hostels, while good teachers decline rural postings citing security concerns.'
          : 'You hold District Mineral Foundation / special central funds but previous dispersed school repairs failed to retain senior students.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Year 01', event: 'Audit shows high Class 10–12 dropout and acute lack of science/career guidance in remote blocks.' },
      { time: 'Year 02', event: 'Administration conceptualizes an integrated residential "Education City" hub in safe nodal territory.' },
      { time: 'Year 04', event: 'Weekly direct Collector career lunches reach thousands of rural Class 11–12 teens.' },
    ],
    evidenceClues: [
      {
        id: 'clue-dant-1',
        label: 'Block Education Retention Data',
        category: 'Audit Excerpt',
        detail: '78% of remote tribal schools lacked physics/chemistry teachers; consolidating upper-secondary labs in safe central residential campuses boosts attendance 3x.',
      },
      {
        id: 'clue-dant-2',
        label: 'Student Aspiration Baseline',
        category: 'Citizen Petition',
        detail: 'Over 65% of senior secondary students could not name two non-manual career options prior to direct mentorship workshops.',
      },
      {
        id: 'clue-dant-3',
        label: 'Community Security Consensus Note',
        category: 'Field Report',
        detail: 'Co-locating girls/boys residential hostels, sports facilities, and health clinic inside one inclusive campus reassures parents.',
      },
    ],
    hiddenClue:
      'Fighting extremism sustainably requires aspiration infrastructure + direct human mentorship ("winning minds") rather than policing alone.',
    stakeholders: [
      'Tribal First-Generation Students',
      'Rural Parents & Teachers',
      'District Mineral Foundation / Education Cell',
      'Security & Civil Reconstruction Units',
    ],
    constraints: [
      'Faculty recruitment & retention in remote conflict districts',
      'Cultural sensitivity so tribal students feel respected, not alienated',
      'Sustainable funding & multi-batch officer continuity',
    ],
    legalFramework: [
      'Right of Children to Free and Compulsory Education (RTE) Norms',
      'Article 46 Educational Upliftment of Scheduled Tribes',
      'PESA & District Mineral Foundation (DMF) Social Infrastructure Guidelines',
    ],
    competingPressures: [
      'Security threats on isolated single-teacher village structures',
      'Ensuring long-term continuity so successive Collectors sustain initiatives rather than abandoning predecessor projects',
    ],
    modelSteps: [
      'Establish safe, inclusive centralized residential Education Hubs ("Education City") featuring science labs, hostels, and specialized entrance coaching ("Choo Lo Aasman").',
      'Institutionalize direct weekly grassroots mentorship ("Lunch with the Collector") demystifying college, engineering, nursing, and civil career paths.',
      'Recruit local bilingual mentors alongside visiting expert faculty with remote hardship incentives.',
      'Hand over institutional trusts and annual DMF calendars so successive district collectors continue and scale results.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Dantewada Education City, "Choo Lo Aasman" & "Lunch with the Collector"',
      solvedBy: 'O.P. Choudhary (IAS, 2005 Batch) & Saurabh Kumar (IAS, 2009 Batch) — Collectors of Dantewada',
      whatActuallyHappened:
        'In insurgency-hit Dantewada (Chhattisgarh), O.P. Choudhary built the PM-Award-winning Atal Bihari Vajpayee Education City and "Choo Lo Aasman" coaching for tribal youth to crack IIT/NIT/medical exams. Successive Collector Saurabh Kumar institutionalized "Lunch with the Collector" every Wednesday to counsel rural Class 11–12 students directly into modern careers.',
      newsArticle: {
        headline: 'How this IAS officer in Maoist-hit Dantewada is changing lives over lunch',
        source: 'The Better India',
        date: 'December 2017',
        url: 'https://thebetterindia.com/124411/ias-officer-saurabh-kumar-dantewada/',
        excerpt: 'Building on Dantewada\'s Education City initiative, District Collector Saurabh Kumar sat down every Wednesday for "Lunch with the Collector" to mentor rural youth away from conflict.',
      },
    },
    options: [
      'Close rural senior-secondary schools citing security difficulties.',
      'Build inclusive centralized residential Education Hubs with specialized STEM/career coaching plus recurring officer-led student mentorship carried forward across transfers.',
      'Focus solely on policing patrols while ignoring youth aspirations.',
      'Restrict science education exclusively to state capitals.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Institution-building paired with direct officer mentorship transforms conflict zones by replacing alienation with concrete opportunity.',
    upscEthicalPrinciple:
      'Continuity & Empowerment Governance: Sustainable internal security grows through accessible education and personal mentorship.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'Municipal Commissioner / District Collector',
    titleStem: 'Cash-Strapped Urban Amenities & Maternal Care Gap',
    incidentWindow: 'Civic PPP & Maternal Health Drive · 2009–2014',
    incidentLocation: 'Rapidly Growing Tier-2 City & Rural Adjoining District',
    briefPattern: (diff, unit) =>
      `In a fast-growing municipal corporation, parks lie dilapidated, unsafe highway intersections lack foot-over-bridges, and public bus shelters crumble—yet municipal tax revenues barely cover salaries. Later, in an adjoining rural district, maternal mortality spikes because poor pregnant mothers skip antenatal check-ups due to wage loss and long hospital queues. ${
        diff === 'Hard'
          ? 'Corporate houses agree to sponsor civic assets only if given intrusive billboard monopolies unless clear PPP safeguards exist.'
          : 'You must design scalable, non-corrupt civic & maternal interventions that deliver visible results within 12 months.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Quarter 01', event: 'Audit shows acute civic infrastructure deficit vs zero spare municipal capex.' },
      { time: 'Quarter 02', event: 'Transparent Adopt-a-Utility PPP policy drafted inviting citizens, alumni & firms without monopoly billboards.' },
      { time: 'Year 02', event: 'Rural maternal audit identifies 48% high-risk pregnancies needing dedicated nutrition & transport follow-up.' },
    ],
    evidenceClues: [
      {
        id: 'clue-smita-1',
        label: 'Municipal Capital Headroom Sheet',
        category: 'Audit Excerpt',
        detail: '91% of civic revenue consumed by establishment costs; transparent civic co-funding can build junctions, parks, and foot-bridges rapidly.',
      },
      {
        id: 'clue-smita-2',
        label: 'Primary Health Centre Antenatal Gap',
        category: 'Field Report',
        detail: 'Missed 2nd/3rd trimester anaemia checks and lack of doctor telephone follow-up drove preventable complications.',
      },
      {
        id: 'clue-smita-3',
        label: 'Local Civic Chamber Feedback',
        category: 'Citizen Petition',
        detail: 'Local businesses will fund public shelters/parks if clear architectural specs and public recognition plaques replace garish ads.',
      },
    ],
    hiddenClue:
      'Transparent civic PPP ("Fund Your City") unlocks non-tax capital for public spaces while targeted maternal tracking ("Ammalalana") brings institutional deliveries close to 100%.',
    stakeholders: [
      'Urban Commuters & Families',
      'Rural Expectant Mothers & ANMs',
      'Local Philanthropists & Civic Businesses',
      'District Medical Officers',
    ],
    constraints: [
      'Preventing commercial capture or ugly billboard clutter under PPP',
      'Ensuring poor rural mothers actually reach CHCs comfortably',
      'Strict accountability of NGO/donor-built public utilities',
    ],
    legalFramework: [
      'Municipal Public-Private Partnership Transparency Norms',
      'National Health Mission Maternal & Child Tracking Directives',
      'Article 47 Public Health Improvement Mandate',
    ],
    competingPressures: [
      'Maintaining aesthetic & public-access rules over donor branding requests',
      'Coordinating revenue, ASHA, and hospital staff seamlessly without turf wars',
    ],
    modelSteps: [
      'Publish a standardized open menu of civic assets (parks, traffic islands, shelters) with clear engineering specs and transparent donor-adoption MoUs.',
      'Retain 100% municipal ownership and zero public-entry restrictions on all co-funded urban utilities.',
      'In rural health blocks, institute line-listed high-risk pregnancy tracking, Skype/phone specialist consults, and nutritious mid-day care ("Ammalalana").',
      'Recognize community & medical champions publicly while keeping real-time outcome dashboards open.',
    ],
    realWorldReveal: {
      realWorldTitle: '"Fund Your City" Urban PPP & "Ammalalana" Maternal Health Turnaround',
      solvedBy: 'Smita Sabharwal (IAS, 2001 Batch) — Municipal Commissioner Warangal & Collector Medak',
      whatActuallyHappened:
        'As Warangal Municipal Commissioner, Smita Sabharwal launched "Fund Your City" partnering transparently with local firms/citizens to build junctions, foot-over-bridges, and parks on constrained budgets. As Collector of Medak/Karimnagar, her "Ammalalana" initiative paired doctor outreach with mobile monitoring to sharply boost institutional deliveries.',
      newsArticle: {
        headline: "Telangana's First Woman IAS in CMO, This Officer Shows Public Service Has No Barriers",
        source: 'The Better India',
        date: 'November 2017',
        url: 'https://thebetterindia.com/122225/telanganas-ias-officer-smita-sabharwal/',
        excerpt: 'From Warangal\'s Fund Your City PPP infrastructure drive to Medak\'s Ammalalana maternal initiative, Smita Sabharwal delivered measurable grassroots impact.',
      },
    },
    options: [
      'Sell public parks outright to commercial advertisers for cash.',
      'Create transparent standardized civic adoption MoUs retaining municipal ownership alongside focused high-risk rural maternal tracking.',
      'Wait passively for central municipal bailouts before repairing junctions.',
      'Charge poor rural expectant mothers fees for antenatal hospital beds.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Disciplined civic co-funding plus targeted primary health tracking expands public welfare fast without sacrificing public ownership.',
    upscEthicalPrinciple:
      'Resource Stewardship & Social Equity: Innovative governance multiplies public outcomes even under tight fiscal budgets.',
  },
  {
    domain: 'Law & Crisis Command',
    roleAssigned: 'Inspector General of Prisons (IPS)',
    titleStem: 'Overcrowded Correctional Prison Mafia & Human Rights Crisis',
    incidentWindow: 'Prison Governance Overhaul · 1993–1995',
    incidentLocation: 'Asia\'s Largest Metropolitan Correctional Complex',
    briefPattern: (diff, unit) =>
      `Taking command of an overcrowded mega-prison housing over 9,000 inmates (triple its sanctioned capacity), you discover internal extortion rackets run by hardened gangs, corrupt warders smuggling narcotics, filthy cells, and high rates of suicide and inmate violence. Undertrials languish for years without legal literacy or rehabilitation. ${
        diff === 'Hard'
          ? 'Hardened warder unions resist anti-smuggling transfers while sceptics argue hardened criminals can only be controlled through punitive solitary confinement.'
          : 'You must transform a violent punitive fortress into a lawful, humane correctional institution.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'Surprise barrack inspections expose drug smuggling, weapon caches, and staff collusion.' },
      { time: 'Month 03', event: 'Open petition boxes installed in every ward bypass corrupt intermediary censorship.' },
      { time: 'Nov 1993', event: 'First large-scale inmate + staff Vipassana mindfulness & literacy camp piloted inside Jail No. 2.' },
    ],
    evidenceClues: [
      {
        id: 'clue-tih-1',
        label: 'Inmate Grievance Petition Box Audit',
        category: 'Citizen Petition',
        detail: '60% of complaints concern delayed bail legal aid, bribe demands for family visits, and unsafe drinking water.',
      },
      {
        id: 'clue-tih-2',
        label: 'Medical Detox & Psychiatry Assessment',
        category: 'Field Report',
        detail: 'Nearly 40% of young undertrials suffer acute withdrawal anxiety and rage without detox or counselling.',
      },
      {
        id: 'clue-tih-3',
        label: 'Staff Integrity Transfers',
        category: 'Audit Excerpt',
        detail: 'Breaking gang-warder collusion requires rotating vulnerable gate duties and rewarding honest correctional staff.',
      },
    ],
    hiddenClue:
      'Dismantling prison mafias requires BOTH strict supply-chain accountability (transparent complaint boxes + staff rotation) AND psychological reform (literacy + meditation + vocational skills).',
    stakeholders: [
      'Incarcerated Convicts & Undertrials',
      'Prison Warders & Correctional Staff',
      'Children Living with Incarcerated Mothers',
      'Legal Aid Committees & NGOs',
    ],
    constraints: [
      '300% overcrowding in ageing cell blocks',
      'Resistance from entrenched gang networks & corrupt warders',
      'Statutory security protocols inside high-security wards',
    ],
    legalFramework: [
      'Article 21 Prisoner Dignity Jurisprudence (Sunil Batra vs Delhi Administration)',
      'Model Prison Manual & NALSA Free Legal Aid Mandate',
      'Prevention of Corruption Act Enforcement Inside Custodial Institutions',
    ],
    competingPressures: [
      'Scepticism from conservative security hierarchies favoring force over reform',
      'Balancing firm security discipline against humanizing inmates\' daily routines',
    ],
    modelSteps: [
      'Break gang-staff collusion through surprise inspections, transparent visiting rooms, and sealed personal complaint drop-boxes opened directly by senior officers.',
      'Separate first-time/young undertrials from hardened gangs and launch legal-aid clinics to accelerate pending bail hearings.',
      'Institutionalize prison literacy ("each one teach one"), drug de-addiction, vocational workshops, and creches for inmates\' children.',
      'Introduce voluntary Vipassana meditation programs jointly for inmates and prison staff to transform anger into self-discipline.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Transformation of Tihar Jail into "Tihar Ashram" & Dhamma Tihar Reforms',
      solvedBy: 'Dr. Kiran Bedi (IPS, 1972 Batch) — Inspector General of Prisons, Delhi (1993–1995)',
      whatActuallyHappened:
        'As IG Prisons (1993–1995), Dr. Kiran Bedi dismantled internal prison mafias, introduced direct inmate petition boxes, literacy & vocational education, creches, de-addiction clinics, and partnered with S.N. Goenka to launch historic Vipassana meditation camps inside Tihar (later inspiring the permanent "Dhamma Tihar" center and international acclaim).',
      newsArticle: {
        headline: "The Power of the Human Heart: Transforming Asia's Biggest Prison",
        source: 'Mandala / FPMT Archive (Feature on Tihar Vipassana Reforms)',
        date: 'May 1999',
        url: 'https://fpmt.org/mandala/archives/older/mandala-issues-for-1999/may/the-power-of-the-human-heart-transforming-asias-biggest-prison/',
        excerpt: 'Under IG Kiran Bedi, Tihar Jail paired strict anti-corruption accountability with literacy, vocational skills, and mass Vipassana courses that reshaped inmate behaviour.',
      },
    },
    options: [
      'Increase solitary lockdowns while ignoring warder extortion and undertrial bail delays.',
      'Install direct sealed complaint boxes, rotate compromised staff, start detox/legal-aid/vocational schools, and pilot mindfulness programs alongside strict security.',
      'Outsource all prison discipline privately to senior gang leaders.',
      'Stop all family visits permanently.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Reformative policing unites firm internal accountability with humanizing rehabilitation, cutting recidivism and custodial violence.',
    upscEthicalPrinciple:
      'Restorative Justice (Gandhian Trusteeship & Article 21): Hate the crime, reform the criminal through dignity and inner accountability.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'District Collector & Sanitation Mission Lead',
    titleStem: 'Exclusion of Persons with Disabilities & Broken Municipal Waste Chain',
    incidentWindow: 'Accessible Civic & Sanitation Drive · 2010–2017',
    incidentLocation: 'Historic Tier-2 & Commercial Hub Districts, Central India',
    briefPattern: (diff, unit) =>
      `Audit surveys across two major postings reveal systemic exclusion: wheelchair users, blind citizens, and pregnant women cannot enter 90% of courts, collectorates, schools, or buses due to missing ramps and tactile signage; simultaneously, a commercial metropolis suffers overflowing garbage dumps, zero household segregation, and weak municipal user discipline. ${
        diff === 'Hard'
          ? 'Shopkeeper guilds threaten strikes over evening door-to-door waste fees while departments claim retrofitting old heritage buildings is too costly.'
          : 'Citizens dismiss cleanliness drives as one-day photo-ops destined to fail within months.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Phase 01', event: 'Accessibility access audit shows under 10% of public offices meet Persons with Disabilities ramp norms.' },
      { time: 'Phase 02', event: 'Sanitation baseline records mixed dumping at 1,400+ open street garbage bins across the city.' },
      { time: 'Phase 03', event: 'Joint NGO-citizen-corporation model targets complete bin elimination & barrier-free compliance.' },
    ],
    evidenceClues: [
      {
        id: 'clue-nara-1',
        label: 'PWD Building Accessibility Survey',
        category: 'Audit Excerpt',
        detail: '1:12 gradient ramps, handrails, and accessible toilets require less than 1.5% of annual district repair grants.',
      },
      {
        id: 'clue-nara-2',
        label: 'Door-to-Door Segregated Waste Log',
        category: 'Telemetry / Record',
        detail: 'GPS-tracked partitioned tippers + decentralized wet-waste composting eliminate toxic landfill dumping.',
      },
      {
        id: 'clue-nara-3',
        label: 'Safai Karmachari Safety Note',
        category: 'Field Report',
        detail: 'Providing mechanization, gloves, health checkups, and dignified wages transforms frontline municipal morale.',
      },
    ],
    hiddenClue:
      'Universal barrier-free design helps ALL citizens (elders, injured, parents) just as bin-free door-to-door segregated collection works only when Safai Karmacharis get respect, gear, and real-time citizen ownership.',
    stakeholders: [
      'Persons with Disabilities & Senior Citizens',
      'Safai Karmacharis & Waste Collectors',
      'Resident Welfare & Trader Associations',
      'Municipal & Public Works Engineers',
    ],
    constraints: [
      'Changing deeply ingrained citizen littering habits',
      'Zero tolerance for superficial one-day photo drives',
      'Ensuring full compliance across private & public buildings alike',
    ],
    legalFramework: [
      'Rights of Persons with Disabilities Act (2016) Accessible India Mandate',
      'Solid Waste Management Rules, 2016 (Mandatory Source Segregation)',
      '74th Constitutional Amendment Municipal Solid Waste Obligation',
    ],
    competingPressures: [
      'Initial trader backlash against strict segregation fines',
      'Departmental apathy treating accessibility ramps as "optional afterthought"',
    ],
    modelSteps: [
      'Run a thorough building-by-building accessibility audit and mandate ramps, tactile tiles, and disabled-friendly toilets across collectorates, schools, and malls within fixed deadlines.',
      'Eliminate open roadside dustbins ("Bin-Free City"), deploying GPS-tracked dual-compartment door-to-door collection vehicles.',
      'Pair strict SWM 2016 fines with intensive citizen education, ward-rank competitions, and welfare/safety gear for Safai Karmacharis.',
      'Convert wet organic waste into compost/bio-CNG locally so landfills shrink sustainably.',
    ],
    realWorldReveal: {
      realWorldTitle: '95% Barrier-Free Gwalior & Indore\'s Cleanest City Institutional Blueprint',
      solvedBy: 'P. Narahari (IAS, 2001 Batch) — District Collector Gwalior & Indore, Madhya Pradesh',
      whatActuallyHappened:
        'P. Narahari pioneered the "Barrier-Free Gwalior" campaign making ~95% of public places accessible for persons with disabilities and earlier helped architect MP\'s Ladli Laxmi Yojana. As Indore Collector, working alongside the municipal team, he drove behavioural source segregation, bin-free sanitation systems, and Safai Karmachari dignity—launching Indore\'s record streak as India\'s cleanest city.',
      newsArticle: {
        headline: 'Parikipandla Narahari — Barrier-Free Governance & Indore Swachh Survekshan Profile',
        source: 'Wikipedia / Public Administration Record',
        date: '2017 Reference',
        url: 'https://en.wikipedia.org/wiki/Parikipandla_Narahari',
        excerpt: 'MP-cadre IAS officer P. Narahari championed barrier-free disability access in Seoni/Gwalior and institutionalized citizen-led sanitation foundations in Indore.',
      },
    },
    options: [
      'Install decorative fountains outside city offices while ignoring broken ramps and unsegregated dumps.',
      'Mandate time-bound universal accessibility audits alongside bin-free GPS source segregation, decentralized composting, and worker dignity.',
      'Outsource landfill expansion indefinitely further outside rural boundaries.',
      'Impose fines solely on households while letting bulk commercial markets dump mixed waste.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Universal inclusive engineering and behaviourally backed municipal systems create permanent civic dignity rather than temporary cosmetic drives.',
    upscEthicalPrinciple:
      'Inclusivity & Sabka Saath Probity (RPwD Act 2016): True public administration designs spaces accessible to the most vulnerable citizen first.',
  },
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'Director General of Land Consolidation & Registration',
    titleStem: 'High-Profile Commercial Land Mutation & Transfer Pressure',
    incidentWindow: 'Revenue Records Audit · October 2012',
    incidentLocation: 'Rapidly Expanding Metropolitan Fringe, Northern Plains',
    briefPattern: (diff, unit) =>
      `Upon taking charge of Land Consolidation and Registration, you uncover an irregular commercial land mutation in an urban periphery corridor involving a powerful corporate developer and politically connected entities. An unauthorized subordinate officer sanctioned the title transfer illegally months ago, bypassing state consolidation law. ${
        diff === 'Hard'
          ? 'Barely days after initiating a broader multi-district probe into similar high-value mutations, you receive an abrupt late-evening transfer order giving you just hours before handing over charge.'
          : 'Subordinates whisper that touching this file will trigger career stagnation and departmental charge-sheets.'
      } [File Series R-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01', event: 'Consolidation records flag a Rs 58 Cr urban-edge land sale sanctioned without statutory authority.' },
      { time: 'Day 08', event: 'Departmental inquiry opened across four surrounding high-growth revenue districts.' },
      { time: 'Day 12', event: 'Abrupt transfer order received mid-probe; formal charge-handover due next morning.' },
    ],
    evidenceClues: [
      {
        id: 'clue-khem-1',
        label: 'Assistant Consolidation Officer Order',
        category: 'Audit Excerpt',
        detail: 'Land parcel lay outside consolidation jurisdiction after prior notification; Assistant Officer lacked statutory competence to mutate title.',
      },
      {
        id: 'clue-khem-2',
        label: 'Registry Valuation Variance',
        category: 'Telemetry / Record',
        detail: 'Commercial land-use change approval coincided rapidly with sub-circle valuation anomalies across 4 border tehsils.',
      },
      {
        id: 'clue-khem-3',
        label: 'AIS Transfer Conduct Window',
        category: 'Field Report',
        detail: 'Prior to formal relieving signature, sitting statutory authority retains full legal competence—provided reasoned speaking orders cite exact statutory violations.',
      },
    ],
    hiddenClue:
      'While an officer remains in lawful charge before handing over, passing a strictly reasoned, non-vindictive statutory order cancelling an illegal mutation preserves the legal record regardless of transfer.',
    stakeholders: [
      'State Revenue & Land Farmers',
      'Statutory Quasi-Judicial Registrar Desk',
      'Real-Estate Promoters & Lenders',
      'High Court / Vigilance Scrutiny',
    ],
    constraints: [
      'Ensuring strict legal competence—any order must survive High Court judicial review',
      'Avoiding emotional rhetoric; rely purely on Act section numbers and revenue maps',
      'Protecting honest junior revenue clerks from harassment',
    ],
    legalFramework: [
      'State Consolidation of Holdings Act & Registration Act Sections 34–35',
      'Quasi-Judicial Reasoned Speaking Order Doctrine',
      'All India Services Conduct Rules (Neutrality & Fortitude)',
    ],
    competingPressures: [
      'Frequent punitive transfers for upright civil servants',
      'Balancing rapid last-hour quasi-judicial action with strict adherence to statutory hearing rules',
    ],
    modelSteps: [
      'Verify jurisdictional notifications and statutory competence of the sanctioning revenue official word-for-word.',
      'Draft an objective, non-partisan speaking order cancelling the ultra-vires mutation with clear appeal notice.',
      'Order systematic multi-district digital record audits preserved in official state registries—never private files.',
      'Accept administrative transfers calmly, hand over formal charge cleanly, and pursue any unfair service grievance purely via courts/CAT.',
    ],
    realWorldReveal: {
      realWorldTitle: 'Shikohpur Land Mutation Cancellation & 34-Year Whistleblowing Service',
      solvedBy: 'Ashok Khemka (IAS, 1991 Batch, Haryana Cadre) — DG Consolidation & Land Holdings',
      whatActuallyHappened:
        'Hours before relinquishing charge upon an abrupt transfer in October 2012, IAS officer Ashok Khemka passed a quasi-judicial order setting aside the Shikohpur land-deal mutation on grounds of statutory incompetence and ordered a 4-district audit. Despite enduring 57 career transfers, courts later upheld his empanelment rights prior to his retirement.',
      newsArticle: {
        headline: 'Haryana IAS officer cancels mutation of Vadra land',
        source: 'Hindustan Times',
        date: 'October 15, 2012',
        url: 'https://www.hindustantimes.com/chandigarh/haryana-ias-officer-cancels-mutation-of-vadra-land/story-q6Ie8PzkzZxjJD4HozrwVL.html',
        excerpt: 'Senior Haryana bureaucrat Ashok Khemka set aside the mutation of a high-profile Gurgaon land transaction citing lack of legal competence by the subordinate officer.',
      },
    },
    options: [
      'Sign routine handover papers quietly and leave the ultra-vires mutation untouched.',
      'Examine jurisdictional revenue notifications, issue an objective statutory speaking order backed strictly by law, archive multi-district audit terms officially, and hand over charge cleanly.',
      'Leak confidential revenue files directly to press reporters without issuing an administrative order.',
      'Refuse to hand over physical charge after valid transfer notification.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Quasi-judicial fortitude grounded in exact statutory citations upholds land-record sanctity despite career turbulence.',
    upscEthicalPrinciple:
      'Integrity Without Fear or Favour (Bhagavad Gita Nishkama Karma / Nolan Selflessness): Do lawful duty thoroughly until the final minute of lawful charge.',
  },
];

export const TOTAL_MYSTERY_CASES = 350;

export const MYSTERY_CASES_350: MysteryCaseItem[] = Array.from(
  { length: TOTAL_MYSTERY_CASES },
  (_, i) => {
    const index = i + 1;
    const difficulty: MysteryDifficulty =
      index <= 115 ? 'Easy' : index <= 235 ? 'Moderate' : 'Hard';
    const tpl = REAL_WORLD_TEMPLATES[i % REAL_WORLD_TEMPLATES.length];
    const unitCode = Math.floor(i / REAL_WORLD_TEMPLATES.length) + 1;

    // Preserve rotated options + balanced optimalOptionIndex cleanly for baseline audit invariant
    const shift = (i + unitCode) % tpl.options.length;
    const rotatedOptions = tpl.options.map((_, oi) => tpl.options[(oi + shift) % tpl.options.length]);
    const rotatedOptimalIdx =
      (tpl.optimalOptionIndex - shift + tpl.options.length) % tpl.options.length;

    return {
      index,
      id: `case-${String(index).padStart(3, '0')}`,
      difficulty,
      domain: tpl.domain,
      title: `${tpl.titleStem} · Case File ${String(unitCode).padStart(2, '0')}`,
      roleAssigned: tpl.roleAssigned,
      districtContext: tpl.incidentLocation,
      incidentWindow: tpl.incidentWindow,
      incidentLocation: tpl.incidentLocation,
      mysteryBrief: tpl.briefPattern(difficulty, unitCode),
      incidentTimeline: tpl.incidentTimeline,
      evidenceClues: tpl.evidenceClues,
      hiddenClue: tpl.hiddenClue,
      stakeholders: tpl.stakeholders,
      constraints: tpl.constraints,
      legalFramework: tpl.legalFramework,
      competingPressures: tpl.competingPressures,
      modelSteps: tpl.modelSteps,
      realWorldReveal: tpl.realWorldReveal,
      options: rotatedOptions,
      optimalOptionIndex: rotatedOptimalIdx,
      resolutionVerdict: tpl.resolutionVerdict,
      upscEthicalPrinciple: tpl.upscEthicalPrinciple,
    };
  },
);

export function getMysteryCase(indexOneBased: number): MysteryCaseItem {
  const clamped = Math.max(1, Math.min(TOTAL_MYSTERY_CASES, Math.floor(indexOneBased)));
  return MYSTERY_CASES_350[clamped - 1];
}

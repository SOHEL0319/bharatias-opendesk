import { WeeklySubjectCategory } from '../types/curriculum';

export type OfficerRoleLabel =
  | 'District Collector & DM'
  | 'Superintendent of Police (SP)'
  | 'Sub-Inspector (SI) · Field SHO'
  | 'Municipal Commissioner'
  | 'Sub-Divisional Magistrate (SDM)'
  | 'Divisional Forest Officer (DFO)';

export type CaseOptionOutcomeTag =
  | 'Optimal Officer Action'
  | 'Procedural Delay / Passive'
  | 'Legal Overreach Risk'
  | 'Integrity / Safety Failure';

export interface OfficerCaseOption {
  id: 'A' | 'B' | 'C' | 'D';
  label: string;
  outcomeTag: CaseOptionOutcomeTag;
  isBest: boolean;
  feedback: string;
}

export type CaseDifficulty = 'Easy' | 'Moderate' | 'Challenging' | 'Hard';

export type CaseDifficultyTierLabel =
  | 'Gold · Foundational'
  | 'Platinum I · Foundational'
  | 'Platinum II · Moderate'
  | 'Diamond · Challenging'
  | 'Heroic · Crisis-Grade';

export interface OfficerGroundFacts {
  timePressure: string;
  resourceBudget: string;
  affectedPopulation: string;
  legalTrigger: string;
}

export interface OfficerCoreDilemma {
  tensionLabel: string;
  explanation: string;
}

export interface OfficerStakeholderPressure {
  stakeholder: string;
  demand: string;
  riskIfIgnored: string;
}

export interface OfficerSolveStep {
  stepNumber: 1 | 2 | 3 | 4 | 5;
  stageTitle: string;
  officerReasoning: string;
}

export interface OfficerCaseStudy {
  caseId: string;
  caseCode: string;
  title: string;
  officerRole: OfficerRoleLabel;
  cadreBadge: string;
  difficulty: CaseDifficulty;
  difficultyTier: CaseDifficultyTierLabel;
  tierComplexityBrief: string;
  districtSetting: string;
  topicAlignmentNote: string;
  scenario: string;
  groundFacts: OfficerGroundFacts;
  coreDilemma: OfficerCoreDilemma;
  stakeholderPressures: OfficerStakeholderPressure[];
  stakeholdersAndConstraints: string[];
  howToSolve: OfficerSolveStep[];
  options: OfficerCaseOption[];
  modelDebrief: {
    bestActionSummary: string;
    constitutionalLegalBasis: string;
    whyOtherOptionsFail: string[];
    examEthicsPrinciple: string;
  };
}

interface CaseTemplateSeed {
  slug: string;
  domain: 'polity' | 'law_order' | 'geography_disaster' | 'economy' | 'environment' | 'sci_governance' | 'ethics';
  title: string;
  officerRole: OfficerRoleLabel;
  cadreBadge: string;
  districtSetting: string;
  scenario: string;
  stakeholdersAndConstraints: [string, string, string, string];
  options: OfficerCaseOption[];
  modelDebrief: OfficerCaseStudy['modelDebrief'];
}

const OFFICER_CASE_BANK: CaseTemplateSeed[] = [
  // -------------------------------------------------------------------------
  // 1. POLITY & CONSTITUTIONAL GOVERNANCE
  // -------------------------------------------------------------------------
  {
    slug: 'illegal-transfer-pressure-mining',
    domain: 'polity',
    title: 'Riverbank Sand-Mafia Encroachment vs Political Transfer Threat',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS / State PCS · Constitutional Rule of Law',
    districtSetting: 'Rural riverine district during peak dry-season sand extraction',
    scenario:
      'Joint revenue-police inspections reveal unauthorized mechanized sand mining undermining a rural drinking-water intake bridge. Two hours after you seal 14 tippers under Mines & Minerals rules, an influential local MLA calls warning of an immediate transfer unless vehicles are released without penalty before evening. Meanwhile, downstream villagers are protesting dropping well levels.',
    stakeholdersAndConstraints: [
      'Time Window: Bridge pier erosion risks collapse before next monsoon release (72-hour safety window).',
      'Legal Boundary: Mines & Minerals (Development & Regulation) Act & Art. 21 clean drinking water duty.',
      'Political Pressure: Unofficial verbal telephonic pressure contradicting written statutory seizure memo.',
      'Public Trust: Gram Sabhas watching whether district administration bends before cartel influence.',
    ],
    options: [
      {
        id: 'A',
        label: 'Release the vehicles on a verbal warning to maintain working rapport with elected representatives.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Capitulating to oral illegal pressure abdicates statutory duty under MMDR Act and endangers bridge safety.',
      },
      {
        id: 'B',
        label: 'Document the seizure panchnama transparently, impose statutory compounding fines, request SP protection for intake bridge, and politely record only lawful written orders.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Upholds Weberian neutrality, Art. 14 Equality before Law, and SC rules on recording oral instructions cleanly.',
      },
      {
        id: 'C',
        label: 'Call an immediate press conference naming the MLA directly before finishing departmental verification.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Violates All India Services Conduct Rules on public media restraint and diverts from factual adjudication.',
      },
      {
        id: 'D',
        label: 'Forward the file quietly to the State Secretariat and halt all riverbank seizures for 30 days pending clarity.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Passivity allows continued illicit extraction and irreversible drinking-water intake damage.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Execute lawful MMDR seizure & NGT-compliant fine assessment strictly on file, safeguard drinking-water infrastructure with police pickets, and record all instructions objectively per T.S.R. Subramanian Supreme Court guidelines.',
      constitutionalLegalBasis:
        'Article 14 (Rule of Law), Article 21 (Right to Safe Water), Section 21 MMDR Act 1957, and SC directive in T.S.R. Subramanian (2013) requiring civil servants to act only on written, recorded directions.',
      whyOtherOptionsFail: [
        'Option A violates Rule of Law and sets a corrupt precedent incentivizing illegal extraction.',
        'Option C breaches AIS (Conduct) Rules, 1968 against premature media statements outside official briefings.',
        'Option D constitutes administrative dereliction while environmental and public-utility assets degrade.',
      ],
      examEthicsPrinciple:
        'GS-IV Foundational Values: Objectivity, Non-Partisanship, Courage of Conviction & Accountability.',
    },
  },
  {
    slug: 'mcc-enforcement-public-inauguration',
    domain: 'polity',
    title: 'Model Code of Conduct Breach During District Hospital Ribbon-Cutting',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · Returning Officer & ECI Mandate',
    districtSetting: 'District Headquarters 48 hours after General Election notification',
    scenario:
      'As District Election Officer (DEO), you receive complaints that a sitting Minister plans to inaugurate a half-finished primary health wing tomorrow morning using government ambulances, official banners, and new welfare promises inside a poll-bound constituency. Local administration staff ask whether they should print the welcome banners tonight.',
    stakeholdersAndConstraints: [
      'Constitutional Duty: Under Art. 324 & Representation of the People Act, DEO operates under ECI superintendence.',
      'Public Welfare Balance: Emergency patient ambulance services must NOT stop because of a political row.',
      'Time Pressure: Event is scheduled for 9:00 AM tomorrow.',
      'Neutrality: Both ruling and opposition parties demand equal treatment under ECI norms.',
    ],
    options: [
      {
        id: 'A',
        label: 'Allow the official inauguration quietly as the hospital serves sick patients anyway.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'State-funded publicity and ministerial welfare announcements violate MCC level-playing-field norms.',
      },
      {
        id: 'B',
        label: 'Issue a polite written advisory halting official stage, govt banners & ministerial ceremony per MCC, keep clinical OPD/ambulances running normally by civil surgeons, and notify ECI Observer.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Separates uninterrupted public healthcare cleanly from prohibited political credit-taking under Art. 324.',
      },
      {
        id: 'C',
        label: 'Lock down the entire hospital campus and freeze ambulance movement until voting concludes.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'MCC never stops essential medical care; halting ambulances breaches Art. 21 Right to Health.',
      },
      {
        id: 'D',
        label: 'Wait until the event finishes and send a belated inquiry report to the Chief Electoral Officer next week.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Preventive enforcement of MCC fails if illegal publicity is allowed to air first.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Prevent official machinery, funds, and ministerial ceremonies from creating electoral advantage while keeping routine non-ceremonial medical services and patient admissions operating uninterrupted.',
      constitutionalLegalBasis:
        'Article 324 (ECI plenary superintendence of free & fair polls), Representation of the People Act 1951 (Sec. 123 corrupt practices), and Model Code of Conduct guidelines on official visits.',
      whyOtherOptionsFail: [
        'Option A undermines ECI neutrality and invites opposition petitions/disciplinary action.',
        'Option C conflates political ceremonies with essential healthcare, harming patients needlessly.',
        'Option D renders MCC enforcement reactive and ineffective after publicity damage occurs.',
      ],
      examEthicsPrinciple:
        'Neutrality & Constitutional Propriety: Protecting Level Playing Field Without Halting Citizen Welfare.',
    },
  },
  {
    slug: 'gram-sabha-land-protest-art21',
    domain: 'polity',
    title: 'Peaceful Land-Acquisition Sit-In vs Section 163 BNSS Prohibitory Pressure',
    officerRole: 'Sub-Divisional Magistrate (SDM)',
    cadreBadge: 'State PCS / IAS Probationer · Rights & Protest',
    districtSetting: 'Tehsil industrial corridor boundary with 400 sitting farmers',
    scenario:
      'Around 400 farmers have staged a peaceful sit-in outside the Tehsil office demanding revised solatium and rehabilitation disclosure under the 2013 Land Acquisition Act before survey pillars are laid. A contractor group lobbies you to impose sweeping prohibitory orders (Sec. 163 BNSS) and detain organizers immediately so earthmovers can roll tonight.',
    stakeholdersAndConstraints: [
      'Constitutional Rights: Art. 19(1)(a)&(b) peaceful unarmed assembly vs public road access.',
      'Statutory Rule: RFCTLARR Act, 2013 mandates transparent Social Impact Assessment & R&R disclosure.',
      'Budget & Project Timeline: Delayed highway link raises state compensation interest liability.',
      'Public Order: Sit-in is unarmed and daytime peaceful, yet blocks one lane of state highway.',
    ],
    options: [
      {
        id: 'A',
        label: 'Invoke sweeping midnight prohibitory orders and detain farm leaders without dialogue.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Supreme Court (Anuradha Bhasin / Ramlila Maidan) bars arbitrary misuse of prohibitory orders against peaceful dissent.',
      },
      {
        id: 'B',
        label: 'Hold open tripartite verification in Tehsil hall displaying compensation & R&R award rolls publicly, designate safe protest space clear of ambulance lanes, and pause physical pillaring for 48h transparency audit.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Honors Art. 19(1)(b), RFCTLARR transparency, and prevents escalation through empathetic governance.',
      },
      {
        id: 'C',
        label: 'Promise double compensation verbally on microphone right away even without Collector/State sanction.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Making ultra vires financial promises exceeds SDM authority and destroys administrative credibility.',
      },
      {
        id: 'D',
        label: 'Leave the Tehsil office locked for three days hoping the crowd disperses naturally.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Leadership vacuum lets rumours fester and invites confrontation between contractor staff and farmers.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Open the statutory compensation/R&R records transparently in dialogue with elected Panchayat/farmer representatives while keeping emergency road lanes clear—de-escalating conflict without unlawful coercion.',
      constitutionalLegalBasis:
        'Article 19(1)(b) (Peaceful Unarmed Assembly), Anuradha Bhasin (2020) proportionality test on Section 144/163 BNSS, and Section 21–31 RFCTLARR Act 2013 disclosure mandates.',
      whyOtherOptionsFail: [
        'Option A criminalizes legitimate statutory grievance and risks mass unrest.',
        'Option C exceeds statutory budget authority and causes legal chaos later.',
        'Option D abandons citizen engagement and worsens distrust.',
      ],
      examEthicsPrinciple:
        'Emotional Intelligence & Constitutional Proportionality: Persuasion Before Coercion.',
    },
  },
  {
    slug: 'rti-transparency-medical-stock',
    domain: 'polity',
    title: 'RTI Exposure Threat vs Proactive Disclosure of Medicine Procurement',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · RTI Act Sec. 4 & Accountability',
    districtSetting: 'District Health Society facing audit queries over expired drug batches',
    scenario:
      'An RTI applicant seeks supplier invoices, quality-test batch reports, and district-hospital expiry logs for ₹1.8 crore of antibiotics bought last quarter. A subordinate clerk suggests rejecting the plea citing "commercial confidence" under Sec. 8(1)(d) because preliminary stock audits show 12% near-expiry stock pushed unfairly by one vendor.',
    stakeholdersAndConstraints: [
      'Statutory Rule: RTI Act, 2005 Sec. 4 proactive disclosure & Sec. 8(2) public-interest override.',
      'Patient Safety: Substandard or near-expiry antibiotics risk patient treatment failure.',
      'Natural Justice: Honest staff vs negligent supplier accountability must be established fairly.',
      'Deadline: 30-day statutory RTI reply clock is ticking.',
    ],
    options: [
      {
        id: 'A',
        label: 'Invoke Section 8(1)(d) commercial confidence to block all tender and expiry records permanently.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Public procurement paid from taxpayers cannot hide behind commercial secrecy when public health is at stake.',
      },
      {
        id: 'B',
        label: 'Supply verified batch/expiry records openly under RTI, publish medicine stock dashboards suo motu (Sec. 4), quarantine suspect stock immediately, and initiate vendor blacklisting + inquiry.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Turns an accountability challenge into systemic Sec. 4 transparency and patient safety reform.',
      },
      {
        id: 'C',
        label: 'Transfer the clerk quietly and withhold the RTI reply past 30 days until vendor replaces stock privately.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Violates RTI Act 30-day mandate (attracting Sec. 20 penalty) and covers up procurement flaws.',
      },
      {
        id: 'D',
        label: 'Arrest the vendor immediately without chemical testing or show-cause notice under Contract Law.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Skipping Drug Inspector sampling and natural justice ruins prosecution in court.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Disclose public procurement records transparently within 30 days, leverage RTI Sec. 4 proactive dashboards so citizens track live stock, quarantine suspect batches via Drug Control lab testing, and proceed strictly per GFR procurement penalties.',
      constitutionalLegalBasis:
        'Article 19(1)(a) (Right to Information), RTI Act 2005 Sections 4, 7(1), and 8(2) (Public Interest Override), and Drugs & Cosmetics Act testing protocol.',
      whyOtherOptionsFail: [
        'Option A abuses exemption clauses to shield administrative/vendor negligence.',
        'Option C breaks the 30-day statutory timeline and enables secret cover-ups.',
        'Option D bypasses evidentiary sampling needed for valid blacklisting or prosecution.',
      ],
      examEthicsPrinciple:
        'Transparency & Probity in Governance: Sunlight as the Best Disinfectant.',
    },
  },

  // -------------------------------------------------------------------------
  // 2. LAW & ORDER / IPS & SUB-INSPECTOR (SI) FIELD DUTY
  // -------------------------------------------------------------------------
  {
    slug: 'viral-social-media-communal-rumor',
    domain: 'law_order',
    title: 'Viral Morphed Video Threatening Communal Clash Ahead of Procession',
    officerRole: 'Superintendent of Police (SP)',
    cadreBadge: 'IPS / DySP · Internal Security & Crowd Control',
    districtSetting: 'Dense mixed-heritage town 4 hours before evening religious procession',
    scenario:
      'At 2:15 PM, a morphed 18-second video claiming shrine desecration spreads rapidly on local WhatsApp groups, drawing 600 agitated youths near Clock Tower Chowk where a traditional procession passes at 6:00 PM. Rumors urge retaliatory stone-pelting while an influential group demands snapping total district internet for 7 days.',
    stakeholdersAndConstraints: [
      'Time Window: Less than 4 hours before procession convergence.',
      'Legal Standard: Proportionality under Anuradha Bhasin (2020) before any Temporary Telecom Suspension.',
      'Resources: Limited District Armed Reserve + 2 PAC companies en route (90 min away).',
      'Human Life: Prevent communal riot without choking emergency hospital/student connectivity indefinitely.',
    ],
    options: [
      {
        id: 'A',
        label: 'Deploy Tear Gas and lathi-charge immediately into the entire Clock Tower crowd before calling elders.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Sudden disproportionate force on mixed bystanders triggers stampede and widens communal polarization.',
      },
      {
        id: 'B',
        label: 'Verify original intact shrine via live video with Peace Committee elders from both communities, trace & book rumor originator under BNS/IT Act, picket choke points, and seek narrow time-bound hotspot restriction only if essential.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Pairs counter-disinformation proof + Peace Committee trust + cyber accountability + targeted proportionality.',
      },
      {
        id: 'C',
        label: 'Impose an indefinite 7-day district-wide internet shutdown immediately without factual verification.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Indefinite blanket shutdown fails Supreme Court Anuradha Bhasin review and panics markets.',
      },
      {
        id: 'D',
        label: 'Cancel the entire traditional procession unilaterally via loudspeaker without talking to organizers.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Sudden unconsulted cancellation sparks wider outrage rather than orderly consensus.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Disprove the fake video visibly via joint Peace Committee & live-feed verification within 30 minutes, book the cyber mischief-maker cleanly under BNS/IT Act, secure procession junctions visibly, and preserve proportionality on any telecom curbs.',
      constitutionalLegalBasis:
        'Bharatiya Nyaya Sanhita (promoting enmity / public mischief), Anuradha Bhasin v. Union of India (2020) proportionality for telecom rules, and Community Policing Peace Committee protocols.',
      whyOtherOptionsFail: [
        'Option A uses excessive force prematurely before graded persuasion and warnings.',
        'Option C violates Telecom Suspension Rules 2017 periodic review & proportionality.',
        'Option D alienates peaceful organizers instead of co-opting them into joint marshaling.',
      ],
      examEthicsPrinciple:
        'Tact, Impartiality & Credible Communication in Crisis Policing.',
    },
  },
  {
    slug: 'si-custodial-rights-fir-pressure',
    domain: 'law_order',
    title: 'Station House Officer Facing Illegal Detention & Delayed FIR Pressure',
    officerRole: 'Sub-Inspector (SI) · Field SHO',
    cadreBadge: 'SI / State Police · Criminal Justice & Art. 22',
    districtSetting: 'Urban Police Station at 11:30 PM during theft & assault complaint',
    scenario:
      'Patrol officers bring in a 19-year-old factory helper suspected of snatching a gold chain near the bus stand without independent witnesses yet. Simultaneously, a local trader demands you hold the suspect "off the register" overnight for rough interrogation, while another woman waits to file a cognizable assault complaint from outside your station jurisdiction.',
    stakeholdersAndConstraints: [
      'Constitutional Safeguards: Art. 20(3) (no compelled self-incrimination), Art. 22 (24-hour magistrate production).',
      'SC Mandates: D.K. Basu arrest memo guidelines, Arnesh Kumar notice rules, and Zero FIR mandate.',
      'Evidence Integrity: CCTV/forensic corroboration decays quickly overnight.',
      'Human Rights: NHRC scrutiny over unrecorded station lockup detentions.',
    ],
    options: [
      {
        id: 'A',
        label: 'Keep the suspect informally in lockup without General Diary entry overnight, and send the woman complainant to the neighbouring police station.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Both actions violate supreme law: unrecorded custody invites custodial abuse liability and refusing Zero FIR violates BNSS Sec. 173 / Lalita Kumari.',
      },
      {
        id: 'B',
        label: 'Register the woman’s Zero FIR immediately, follow BNSS Sec. 35/D.K. Basu memo & medical check transparently if arresting the youth (or issue notice while pulling CCTV), and log every step in CCTNS/GD.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Follows Lalita Kumari (Zero FIR), D.K. Basu custody transparency, and scientific CCTV policing cleanly.',
      },
      {
        id: 'C',
        label: 'Detain the youth’s elderly father until the youth signs a written confession tonight.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Illegal proxy detention and coerced confession violate Art. 21 & BNSS/BSA admissibility rules.',
      },
      {
        id: 'D',
        label: 'Ask both complainants to return tomorrow morning when the senior Inspector arrives.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Delays lose golden-hour CCTV & injury medical MLRs.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Register Zero FIR without territorial refusal, enforce D.K. Basu arrest/notice checklists transparently on GD/CCTNS, get immediate medical examination if custody occurs, and investigate via bus-stand CCTV rather than third-degree shortcuts.',
      constitutionalLegalBasis:
        'Articles 20(3), 21 & 22(2) (24h Magistrate rule), BNSS Sec. 173 (Zero FIR), Lalita Kumari (2013), D.K. Basu (1997), and Arnesh Kumar (2014).',
      whyOtherOptionsFail: [
        'Option A violates criminal procedure on both illegal detention and mandatory Zero FIR.',
        'Option C commits unlawful confinement and produces inadmissible confession under BSA.',
        'Option D compromises golden-hour forensic and medical evidence.',
      ],
      examEthicsPrinciple:
        'Respect for Human Dignity & Procedural Fairness: Policing Within Law.',
    },
  },
  {
    slug: 'si-vip-drunk-driving-checkpoint',
    domain: 'law_order',
    title: 'Night Naka Breathalyzer Stop Involving Influential Convoy & Speeding',
    officerRole: 'Sub-Inspector (SI) · Field SHO',
    cadreBadge: 'SI / Traffic Police · Equality Before Law',
    districtSetting: 'National Highway night checkpoint at 12:40 AM near college hostel zone',
    scenario:
      'While conducting Supreme Court-mandated drunk-driving checks, your team halts a speeding SUV carrying a municipal councillor’s son with an open liquor bottle and damaged fender matching a hit-and-run tip 3 km back. The driver flashes VIP stickers, offers ₹25,000 cash to let them drive on, and films your constables angrily.',
    stakeholdersAndConstraints: [
      'Bodycam & Transparency: Road-safety witnesses and mobile cameras are active.',
      'Hit-and-Run Clue: Victim 3 km behind may need urgent ambulance trace & forensic paint match.',
      'Legal Authority: Motor Vehicles Act Sec. 185 (drunk driving) & BNSS hit-and-run trace.',
      'Safety Risk: Allowing an intoxicated driver to resume driving risks fatal highway crash.',
    ],
    options: [
      {
        id: 'A',
        label: 'Accept a quiet compromise or seize only ₹500 challan and let them drive away fast to avoid trouble.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Permitting an intoxicated suspect linked to a hit-and-run to drive on is corrupt and lethal.',
      },
      {
        id: 'B',
        label: 'Keep bodycam recording continuously, dispatch patrol/ambulance immediately to the 3 km hit-and-run spot, conduct Sec. 185 breathalyzer/blood test & seize vehicle per law, and book bribery offer.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Protects Art. 14 Equality before Law, preserves hit-and-run forensic evidence, and saves life.',
      },
      {
        id: 'C',
        label: 'Confiscate bystanders’ and the driver’s phones to erase all video before calling higher officers.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Erasing footage looks like cover-up and violates citizens’ lawful recording rights.',
      },
      {
        id: 'D',
        label: 'Note down only the number plate and tell them to report to court next month.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Allows blood alcohol to dissipate and hit-and-run vehicle dent repairs overnight.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Simultaneously dispatch emergency aid to the crash site 3 km away, administer lawful breathalyzer/medical blood-alcohol draw on camera, impound the vehicle for forensic match, and log the bribery attempt transparently.',
      constitutionalLegalBasis:
        'Article 14 (No VIP Immunity), Motor Vehicles (Amendment) Act 2019 Sec. 185, Good Samaritan Guidelines (urgent crash care), and Prevention of Corruption Act.',
      whyOtherOptionsFail: [
        'Option A violates integrity and puts innocent motorists at mortal risk.',
        'Option C undermines transparent bodycam policing and looks guilty.',
        'Option D destroys time-sensitive alcohol and hit-and-run forensic proof.',
      ],
      examEthicsPrinciple:
        'Moral Courage & Road-Safety Accountability: Law Applies Equally at Midnight.',
    },
  },
  {
    slug: 'sp-cyber-digital-arrest-racket',
    domain: 'law_order',
    title: 'Senior Citizen Trapped in "Digital Arrest" Cyber-Extortion Call',
    officerRole: 'Superintendent of Police (SP)',
    cadreBadge: 'IPS · Cyber Crime & Public Outreach',
    districtSetting: 'District Cyber Police Station receiving urgent bank branch alert',
    scenario:
      'A public-sector bank manager alerts your cyber helpline at 1:10 PM that an 72-year-old retired teacher is visibly trembling at the counter demanding immediate RTGS closure of her ₹42 lakh lifetime FD to a "CBI verification account" while kept non-stop on a fake Skype/WhatsApp "digital arrest" video call by scammers.',
    stakeholdersAndConstraints: [
      'Time Critical: Once RTGS settles outward into mule accounts, funds disperse within minutes across states.',
      'Psychological Coercion: Fraudsters impersonating IPS/ED officers have isolated the victim mentally.',
      'Protocols: 1930 National Cyber Crime Helpline & MHA I4C Citizen Financial Cyber Fraud System.',
      'Privacy & Evidence: Call logs, mule account IFSCs, and bank CCTV preserve inter-state syndicate trails.',
    ],
    options: [
      {
        id: 'A',
        label: 'Tell the bank manager to process her withdrawal since she is legally an adult signing her own slip.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Ignoring active psychological fraud ruins a citizen’s life savings when banks & police hold duty to caution.',
      },
      {
        id: 'B',
        label: 'Send a uniformed beat team + Cyber SI immediately to bank, gently reassure the senior citizen ("no Indian law uses video-call digital arrest"), freeze suspicious beneficiary via 1930/I4C, and trace mule network.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Rescues the citizen empathetically in real time and flips the call into actionable I4C/1930 enforcement.',
      },
      {
        id: 'C',
        label: 'Freeze ALL bank accounts of the retired teacher indefinitely without explaining why.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Freezing the victim’s legitimate savings long-term causes needless distress; target mule accounts via 1930.',
      },
      {
        id: 'D',
        label: 'Advise her to file an offline application next Monday after the bank closes.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Waiting past golden minutes allows the scammer to extract cash elsewhere.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Intervene kindly on-site with uniformed reassuring presence to break scammer coercion, pause the suspicious RTGS safely with bank compliance, log mule beneficiary on 1930/I4C portal immediately, and broadcast anti-"digital arrest" advisories district-wide.',
      constitutionalLegalBasis:
        'BNSS Sec. 318/319 (Cheating & Personation), IT Act 2000 Sec. 66D (Cheating by personation using computer resource), and MHA I4C 1930 freeze SOP.',
      whyOtherOptionsFail: [
        'Option A abandons vulnerable elder protection under active criminal extortion.',
        'Option C punishes the victim rather than freezing target mule destinations.',
        'Option D misses the golden-hour fraud prevention window completely.',
      ],
      examEthicsPrinciple:
        'Citizen-Centric Empathy & Tech-Enabled Proactive Policing.',
    },
  },

  // -------------------------------------------------------------------------
  // 3. GEOGRAPHY & DISASTER MANAGEMENT
  // -------------------------------------------------------------------------
  {
    slug: 'flash-flood-dam-spillway-evacuation',
    domain: 'geography_disaster',
    title: '3:00 AM Dam Reservoir Surge & Downstream Village Evacuation Triage',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · DDMA Chairperson & NDMA SOP',
    districtSetting: 'Upstream rain gauge hits Red Alert; reservoir at 97% Full Reservoir Level',
    scenario:
      'Unprecedented cloudburst rainfall upstream pushes your district reservoir to 97% capacity at 3:00 AM. Dam engineers warn spillway gates MUST open within 90 minutes to prevent catastrophic dam breach—threatening 14 low-lying riverside villages (~9,500 residents), though half of villagers remain asleep and reluctant to leave livestock behind.',
    stakeholdersAndConstraints: [
      'Time Window: 90 minutes before controlled spillway discharge peaks.',
      'Legal Authority: Disaster Management Act, 2005 empowers DM (DDMA Chair) for mandatory evacuation.',
      'Human Psychology: Families refuse evacuation if cattle, elderly, and essential documents are abandoned.',
      'Comms Gap: Weak rural mobile towers in 3 tail-end hamlets.',
    ],
    options: [
      {
        id: 'A',
        label: 'Hold back spillway gates past safe structural limits until sunrise so evacuation looks calmer.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Overtopping an earthen/masonry dam causes catastrophic uncontrollable breach threatening 10× more lives.',
      },
      {
        id: 'B',
        label: 'Coordinate staged gate release with engineers to buy maximum minutes, activate sirens/police vehicle PA/Gram Sevaks door-to-door, evacuate elderly/children + allow cattle-tether release into relief high-ground schools via SDRF boats.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Follows NDMA Zero-Casualty flood SOP combining calibrated hydrology, last-mile sirens, and livestock-sensitive evacuation.',
      },
      {
        id: 'C',
        label: 'Send only an SMS Common Alerting Protocol message and wait inside the collectorate for villagers to self-evacuate.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Sleeping households on 3 AM silent/dead phones miss SMS warnings without door-to-door sirens.',
      },
      {
        id: 'D',
        label: 'Open 100% spillway gates immediately without warning downstream SDRF posts first.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Sudden unannounced surge drowns sleeping hamlets needlessly.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Blend dam-safety calibrated stepped discharge with immediate multi-channel physical evacuation (temple/mosque loudspeakers, patrol sirens, ASHA/Panchayat runners) moving both humans and untethered livestock to pre-mapped high-ground relief shelters.',
      constitutionalLegalBasis:
        'Disaster Management Act, 2005 (Sec. 25–34 DDMA powers), NDMA Flood Management Guidelines, and Sendai Framework Target (reducing mortality).',
      whyOtherOptionsFail: [
        'Option A risks catastrophic dam overtopping and mega-casualty failure.',
        'Option C relies passively on digital alerts during sleep hours in low-connectivity hamlets.',
        'Option D turns manageable flood discharge into an avoidable sudden wave.',
      ],
      examEthicsPrinciple:
        'Decisive Utilitarian Duty Under Pressure & Zero-Casualty Compassion.',
    },
  },
  {
    slug: 'landslide-cut-highway-tourist-rescue',
    domain: 'geography_disaster',
    title: 'Mountain Highway Landslide Cut-Off With Hypothermia & Medical Oxygen Risk',
    officerRole: 'Sub-Divisional Magistrate (SDM)',
    cadreBadge: 'State PCS / IAS · Himalayan Disaster Incident Commander',
    districtSetting: 'High-altitude Himalayan pass road severed on both sides at 2,800 m',
    scenario:
      'Continuous Western Disturbance sleet triggers two massive landslides 6 km apart, trapping 180 pilgrims/tourists in buses overnight at near-freezing temperatures—including an infant needing nebulizer oxygen and 12 diabetic elders. BRO bulldozers estimate 14 hours to clear unstable boulders safely without triggering secondary slope collapse.',
    stakeholdersAndConstraints: [
      'Slope Safety: Night clearing under active boulder fall risks killing BRO operators.',
      'Medical Triage: Two high-risk patients cannot survive 14 hours inside unheated buses.',
      'Shelter & Rations: Nearby forest guest house and army transit post lie 1.5 km footpath away.',
      'Information: Panicked families nationwide jamming police helpline.',
    ],
    options: [
      {
        id: 'A',
        label: 'Order BRO dozers to blast and clear boulders at midnight in sleet regardless of secondary slide alerts.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Blasting rain-soaked unstable slopes at night violates mountain rescue SOP and buries workers/buses.',
      },
      {
        id: 'B',
        label: 'Pause heavy night cutting safely, coordinate ITBP/SDRF/local porters to move trapped passengers on foot/stretchers 1.5 km to heated transit shelter with medical oxygen/ration, request dawn air-evac standby, and publish verified helpline list.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Prioritizes life triage and secondary-slide safety while coordinating multi-agency shelter + helpline clarity.',
      },
      {
        id: 'C',
        label: 'Instruct everyone to stay locked inside idling buses all night without fuel checks.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Idling sealed buses risk carbon monoxide poisoning and medical exhaustion for infant/elders.',
      },
      {
        id: 'D',
        label: 'Wait passively until sunrise before sending any ground assessment team.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Overnight hypothermia turns treatable distress into fatalities before morning.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Execute Incident Response System (IRS): safeguard life by relocating stranded passengers under SDRF/ITBP escort out of the slide zone into heated army/forest shelters with emergency oxygen, keep BRO night risk safe, and run transparent family helplines.',
      constitutionalLegalBasis:
        'NDMA Landslide Risk Management Strategy & Incident Response System (IRS) SOP on multi-agency Himalayan rescue.',
      whyOtherOptionsFail: [
        'Option A causes avoidable secondary-landslide fatalities among rescue crews.',
        'Option C exposes vulnerable elders and infants to hypothermia/CO risks.',
        'Option D loses critical golden night hours for emergency stabilization.',
      ],
      examEthicsPrinciple:
        'Incident Command Coordination & Safeguarding Vulnerable Lives First.',
    },
  },
  {
    slug: 'heatwave-red-alert-worker-protection',
    domain: 'geography_disaster',
    title: 'Severe 46°C Wet-Bulb Heatwave Clashing With Urgent Smart-Road Paving Deadlines',
    officerRole: 'Municipal Commissioner',
    cadreBadge: 'IAS · Urban Resilience & Labour Welfare',
    districtSetting: 'Tier-2 city facing 5th straight IMD Red Alert >46°C day',
    scenario:
      'IMD issues a 4-day Heatwave Red Alert (46.5°C, high humidity) after three outdoor construction workers suffer heatstroke downtown. Municipal engineers warn that pausing daytime bitumen road paving ahead of next week’s VIP summit will incur contractor delay penalties unless shifts finish cleanly.',
    stakeholdersAndConstraints: [
      'Occupational Health: Heat exhaustion spikes sharply between 12:00 PM and 4:00 PM on hot asphalt.',
      'Contractual Deadline: Public works deadlines carry financial penalties unless force majeure/heat advisory invoked.',
      'Urban Poor: Slum/rickshaw workers also lack daytime cooling shade & ORS stations.',
      'Legal Backing: NDMA Heatwave Action Plan & Art. 21 Safe Working Conditions.',
    ],
    options: [
      {
        id: 'A',
        label: 'Keep midday asphalt paving running as scheduled so contractors finish before inspection.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Sacrificing human life on 60°C hot tar for ceremonial schedule violates Art. 21 and labour safety laws.',
      },
      {
        id: 'B',
        label: 'Enforce mandatory 12–4 PM outdoor work ban under Heat Action Plan (shifting work to cooler early/night hours without wage cuts), open ORS/shaded cool hubs & extended park access, and invoke weather advisory to waive contractor penalties.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Models Ahmedabad Heat Action Plan best practice—saving worker lives while adapting schedules pragmatically.',
      },
      {
        id: 'C',
        label: 'Cancel all city water tankers for parks to divert water strictly to private commercial towers.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Violates equity and worsens heat island stress on vulnerable outdoor residents.',
      },
      {
        id: 'D',
        label: 'Issue a newspaper appeal advising citizens to stay indoors without adjusting municipal work shifts.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Daily-wage workers cannot stay indoors unless work timings and shaded pay are protected legally.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Reschedule municipal/MGNREGA/construction outdoor shifts away from 12–4 PM peak heat with full wage protection, deploy shaded ORS water kiosks + cooling centres at labour chowks, and equip PHCs with ice-pack heatstroke emergency beds.',
      constitutionalLegalBasis:
        'Article 21 (Right to Life & Safe Livelihood), Article 42 (Humane Conditions of Work), Occupational Safety Code principles, and NDMA Heatwave Action Plan SOP.',
      whyOtherOptionsFail: [
        'Option A knowingly exposes workers to fatal heatstroke.',
        'Option C prioritizes private commercial convenience over vulnerable public access.',
        'Option D shifts all burden onto daily-wage earners who have zero choice.',
      ],
      examEthicsPrinciple:
        'Compassion Toward Marginalized Labour & Adaptive Urban Climate Governance.',
    },
  },

  // -------------------------------------------------------------------------
  // 4. INDIAN ECONOMY & DEVELOPMENT ADMINISTRATION
  // -------------------------------------------------------------------------
  {
    slug: 'pds-biometric-exclusion-elders',
    domain: 'economy',
    title: 'Aadhaar Fingerprint Mismatch Denying Free Ration to Elderly & Manual Labourers',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · Food Security & Digital Inclusion',
    districtSetting: 'Tribal block fair-price shops experiencing 28% biometric failure rate',
    scenario:
      'Local journalists report that elderly leprosy-cured pensioners and elderly farm workers in three tribal blocks went home empty-handed because worn fingerprints failed e-POS Aadhaar authentication and weak 2G towers timed out. Fair Price Shop dealers insist district civil-supplies software blocks non-biometric manual issues.',
    stakeholdersAndConstraints: [
      'Statutory Mandate: National Food Security Act (NFSA) 2013 & SC Puttaswamy (2017) "no denial due to tech failure".',
      'Leakage Prevention: State Food Department worries offline overrides could enable ghost-ration diversion.',
      'Immediate Need: Vulnerable households depend on monthly 5 kg/person grain immediately.',
      'Accountability: Ensuring genuine inclusion without sacrificing audit trails.',
    ],
    options: [
      {
        id: 'A',
        label: 'Strictly enforce biometric-only e-POS lockouts so zero ghost leakage happens on paper.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Violates Supreme Court Puttaswamy / Right to Food directives prohibiting welfare denial from biometric failure.',
      },
      {
        id: 'B',
        label: 'Activate mandatory NFSA Exception Register + OTP/iris/nominated-relative verification immediately so ZERO eligible resident is denied grain, notify fair-price dealers publicly, and conduct monthly social audit of exception entries.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Balances Puttaswamy inclusion dignity with transparent Social Audit anti-leakage checks.',
      },
      {
        id: 'C',
        label: 'Instruct villagers to spend ₹400 bus fare visiting the district headquarters Aadhaar Seva Kendra first.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Shifts administrative burden onto hungry elderly citizens unnecessarily.',
      },
      {
        id: 'D',
        label: 'Cancel the licenses of all local FPS dealers overnight without checking network tower downtime.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Shuttering all local FPS shops leaves the entire block stranded without rations.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Mandate the statutory Exception Register / alternate OTP or iris mode whenever fingerprint authentication fails—guaranteeing NFSA rations same day—while curbing diversion through Panchayat Social Audits and random SMS alerts.',
      constitutionalLegalBasis:
        'Article 21 (Right to Food), National Food Security Act 2013 (Exception handling protocols), and SC ruling in K.S. Puttaswamy (2018) barring exclusion over Aadhaar glitches.',
      whyOtherOptionsFail: [
        'Option A turns digital governance into automated starvation exclusion.',
        'Option C imposes unjust travel/wage loss on poor disabled/elderly families.',
        'Option D punishes delivery endpoints arbitrarily while cutting village supply lines.',
      ],
      examEthicsPrinciple:
        'Technology as Enabler, Never Barrier: Antyodaya Welfare Ethics.',
    },
  },
  {
    slug: 'street-vendor-eviction-vs-smart-market',
    domain: 'economy',
    title: 'Railway Approach Congestion vs Street Vendor Livelihoods',
    officerRole: 'Municipal Commissioner',
    cadreBadge: 'IAS · Urban Informal Economy & Street Vendors Act',
    districtSetting: 'Crowded station-road market obstructing emergency fire-engine access',
    scenario:
      'Over 240 vegetable and snack street vendors line both sides of Station Approach Road, squeezing traffic so badly a fire tender was delayed 18 minutes yesterday. Traders inside formal shops demand an instant 5 AM bulldozer sweep, whereas vendor unions cite the Street Vendors Act, 2014 and fear losing daily subsistence.',
    stakeholdersAndConstraints: [
      'Statutory Process: Street Vendors (Protection of Livelihood) Act, 2014 mandates Town Vending Committee (TVC) & relocation notice.',
      'Public Safety: Fire-tender and ambulance lane width is non-negotiable.',
      'Urban Economy: 240 low-income families depend on daily footfall (~₹400–800/day earnings).',
      'Spatial Availability: Idle municipal plot lies 180 meters off the main junction.',
    ],
    options: [
      {
        id: 'A',
        label: 'Deploy midnight bulldozers to crush all handcarts unannounced before sunrise.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Violates Street Vendors Act Sec. 18 relocation notice rules, Olga Tellis livelihood precedent, and natural justice.',
      },
      {
        id: 'B',
        label: 'Convene Town Vending Committee urgently, clearly demarcate a "No-Vending Red Emergency Lane" directly outside station gate while upgrading the adjacent 180 m municipal plot into shaded metered Vending Zone with water/toilets & PM SVANidhi credit linkages.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Clears emergency access legally via participatory TVC design while safeguarding informal urban livelihoods.',
      },
      {
        id: 'C',
        label: 'Leave Station Road untouched because touching vendors risks bad press.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Ignores lethal ambulance/fire-engine gridlock outside a busy station.',
      },
      {
        id: 'D',
        label: 'Relocate vendors 8 km outside city limits where zero passengers commute.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Non-viable remote sites force vendors straight back onto pavements within weeks.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Use Town Vending Committee dialogue to enforce zero-obstruction emergency corridors right beside the station while shifting licensed vendors 180 m into organized, footfall-connected vending bays backed by PM SVANidhi micro-credit.',
      constitutionalLegalBasis:
        'Article 19(1)(g) & Olga Tellis (1985 Art. 21 Right to Livelihood), Street Vendors (Protection of Livelihood & Regulation of Street Vending) Act 2014.',
      whyOtherOptionsFail: [
        'Option A violates statutory notice & destroys working-poor assets unlawfully.',
        'Option C leaves life-critical emergency lanes obstructed.',
        'Option D guarantees relocation failure by cutting customer footfall completely.',
      ],
      examEthicsPrinciple:
        'Inclusive Urban Planning: Balancing Public Safety with Informal Sector Dignity.',
    },
  },
  {
    slug: 'msme-delayed-payment-tender-bias',
    domain: 'economy',
    title: 'GeM Procurement Pressure Favoring Middleman Over Verified Local MSME',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · Public Procurement & GFR Probity',
    districtSetting: 'District school-furniture tender worth ₹3.2 crore before academic term',
    scenario:
      'For procuring 6,000 classroom desks via Government e-Marketplace (GeM), committee scrutiny catches a middleman firm tweaking technical specs (an arbitrary obscure plywood thickness brand) that disqualifies five genuine local MSE manufacturers while charging 22% above GeM benchmark prices.',
    stakeholdersAndConstraints: [
      'Financial Integrity: General Financial Rules (GFR 2017) mandate fair, non-discriminatory competition.',
      'Statutory Rule: Public Procurement Policy for MSEs (25% share + purchase preference) + MSME Samadhaan.',
      'Time Pressure: Schools reopen in 35 days requiring desks on time.',
      'Vendor Lobby: The inflated bidder hints high-level acquaintance expects fast award.',
    ],
    options: [
      {
        id: 'A',
        label: 'Approve the restrictive spec tender to avoid missing the 35-day school reopening deadline.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Paying 22% extra for tailor-made brand specs breaches GFR Rule 144/173 probity and CVC anti-tailoring norms.',
      },
      {
        id: 'B',
        label: 'Cancel the skewed brand-specific clause immediately under CVC/GFR norms, re-float clean generic BIS-standard tender on GeM with rapid 10-day window & split-lot MSE delivery schedule so genuine local workshops supply fast at fair price.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Eliminates cartel tailoring cleanly, protects exchequer money, and meets school timelines via split-lot MSE delivery.',
      },
      {
        id: 'C',
        label: 'Award the contract privately by nomination to your favourite artisan cooperative without GeM bidding.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Bypassing GeM competitive transparency violates GFR and invites CAG/Vigilance audit objections.',
      },
      {
        id: 'D',
        label: 'Postpone desk purchase to next financial year indefinitely.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Leaves students sitting on floors unnecessarily when a clean fast-track GeM tender works.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Strike down brand/spec tailoring per CVC guidelines, enforce generic BIS quality specs on GeM using split-lot MSE awarding so local manufacturers deliver on time without cartel inflation, and log a vigilance note on specification tampering.',
      constitutionalLegalBasis:
        'General Financial Rules (GFR 2017 Rule 144/153), Central Vigilance Commission (CVC) tender-spec fairness guidelines, and MSMED Act 2006.',
      whyOtherOptionsFail: [
        'Option A wastes ~₹70 lakh taxpayer funds on rigged procurement.',
        'Option C breaks mandatory competitive GeM/GFR bidding transparency.',
        'Option D punishes school children for avoidable procurement laziness.',
      ],
      examEthicsPrinciple:
        'Financial Rectitude & Vigilance: Safeguarding Public Exchequer Value.',
    },
  },

  // -------------------------------------------------------------------------
  // 5. ENVIRONMENT & ECOLOGY
  // -------------------------------------------------------------------------
  {
    slug: 'industrial-effluent-river-fish-kill',
    domain: 'environment',
    title: 'Night-Time Dyeing Effluent Discharge Causing River Fish Kill & Well Contamination',
    officerRole: 'Divisional Forest Officer (DFO)',
    cadreBadge: 'IFoS / State Env Board · Polluter Pays & ZLD',
    districtSetting: 'Industrial cluster bordering a Ramsar-tributary wetland & 8 farming villages',
    scenario:
      'At dawn, thousands of dead fish surface along a 5 km stretch bordering a protected bird wetland; villagers report pungent blue chemical water inside hand-pumps. Drones catch a textile dyeing cluster quietly bypassing its Common Effluent Treatment Plant (CETP) through an underground storm pipe, though owners warn shutting units puts 1,400 daily workers out of wages.',
    stakeholdersAndConstraints: [
      'Environmental Law: Water Act 1974, Environment (Protection) Act 1986 & NGT Polluter Pays Principle.',
      'Immediate Public Health: Villagers must NOT drink contaminated handpump water today.',
      'Livelihood Concern: Sudden blanket permanent closure hurts 1,400 innocent mill workers.',
      'Evidence Preservation: Joint PCB/Magistrate water sampling required legally before tampering.',
    ],
    options: [
      {
        id: 'A',
        label: 'Allow the bypass pipe for 60 days silently while negotiating voluntary CSR donations from mill owners.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Permitting ongoing toxic bypass poisons human groundwater and wildlife illegally.',
      },
      {
        id: 'B',
        label: 'Seal the illegal bypass pipe immediately with Joint PCB/SDM legal sampling, provide emergency safe drinking water tankers + veterinary alerts to all 8 villages, and issue conditional show-cause requiring verified CETP/ZLD hookup & remediation deposit before resume.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Protects village health & wetland instantly, preserves watertight Water Act evidence, and links factory restart to verified ZLD.',
      },
      {
        id: 'C',
        label: 'Demolish all textile factory buildings in the industrial estate without statutory notice.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Extra-legal demolition violates due process under EPA/Water Act and permanently destroys worker jobs.',
      },
      {
        id: 'D',
        label: 'Form a 5-member inquiry committee submitting its initial report after 90 days before sealing any pipe.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Leaves toxic discharge flowing into wetlands and wells for three months.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Execute immediate preventive stoppage of the illegal bypass pipe with legally sealed PCB water samples, supply emergency clean water to affected villages, and enforce Polluter Pays environmental compensation + real-time Online Continuous Effluent Monitoring (OCEMS) tied to CETP compliance.',
      constitutionalLegalBasis:
        'Article 48A & 51A(g), Article 21 (Clean Water), Water (Prevention & Control of Pollution) Act 1974 (Sec. 33A closure), and Vellore Citizens’ Welfare Forum (1996 — Polluter Pays & Precautionary Principle).',
      whyOtherOptionsFail: [
        'Option A prioritizes polluter profit over acute toxic exposure to humans and Ramsar habitats.',
        'Option C exceeds legal closure power and needlessly destroys lawful compliant infrastructure.',
        'Option D uses committee delay while irreversible groundwater poisoning continues.',
      ],
      examEthicsPrinciple:
        'Precautionary & Polluter Pays Principles: Sustainable Livelihoods Over Toxic Shortcuts.',
    },
  },
  {
    slug: 'human-elephant-corridor-compensation',
    domain: 'environment',
    title: 'Elephant Herd Crop Raid Tragedy & Angry Village Highway Blockade',
    officerRole: 'Divisional Forest Officer (DFO)',
    cadreBadge: 'IFoS · Coexistence & Corridor Governance',
    districtSetting: 'Forest-fringe paddy village beside an encroached elephant corridor',
    scenario:
      'A migrating elephant herd trampled 14 acres of ripe paddy overnight and damaged two mud huts, sparking an angry blockade of the state forest highway by 250 farmers demanding forest staff capture or shoot the herd. Rumors also circulate that previous crop compensations stayed stuck for 9 months.',
    stakeholdersAndConstraints: [
      'Wildlife Law: Asian Elephant holds Schedule I highest protection under Wildlife (Protection) Act, 1972.',
      'Genuine Livelihood Distress: Marginal farmers lost their entire seasonal harvest.',
      'Crowd Risk: Firecrackers/harassment by angry crowds often provokes fatal elephant charge.',
      'Coexistence Need: Restoring trust requires rapid ex-gratia payout and non-lethal deterrence.',
    ],
    options: [
      {
        id: 'A',
        label: 'Promise farmers you will order forest guards to tranquilize and deport the entire healthy wild herd permanently tomorrow.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Mass removal of healthy Schedule I elephants violates WPA 1972 & CWLW norms and disrupts ecological corridors.',
      },
      {
        id: 'B',
        label: 'Visit the village personally with SDM immediately, disburse rapid verified e-ex-gratia interim relief within 48h, engage trained Hathi-Mitra / Rapid Response teams to guide herd calmly without mob crackers, and clear corridor bottlenecks + solar fencing.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Addresses farmer pain quickly via DBT relief while enforcing scientific Schedule I corridor coexistence.',
      },
      {
        id: 'C',
        label: 'File criminal trespass cases against all 250 mourning farmers immediately before hearing their crop damage claims.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Alienates fringe villagers—making communities hostile allies instead of conservation partners.',
      },
      {
        id: 'D',
        label: 'Tell farmers to file paper claims through block revenue offices and wait for quarterly treasury allotment.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: '9-month bureaucratic waits triggered the blockade in the first place!',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'De-escalate empathetically on-site, fast-track DBT crop/house compensation within 48–72 hours alongside Pradhan Mantri Fasal Bima linkages, deploy trained Rapid Response Teams & early-warning SMS alerts to guide elephants safely, and install community solar fences/bio-barriers.',
      constitutionalLegalBasis:
        'Wildlife (Protection) Act 1972 (Schedule I protection), Project Elephant (1992) Human–Elephant Conflict Guidelines, and Article 51A(g).',
      whyOtherOptionsFail: [
        'Option A violates WPA 1972 norms on healthy Schedule I wildlife capture.',
        'Option C destroys community conservation partnership along forest borders.',
        'Option D perpetuates delays that drive retaliatory electrocution/poisoning.',
      ],
      examEthicsPrinciple:
        'Environmental Justice & Empathy: Protecting Both Fringe Farmers and Schedule I Wildlife.',
    },
  },

  // -------------------------------------------------------------------------
  // 6. SCIENCE, HEALTH & GOVERNANCE INTEGRITY
  // -------------------------------------------------------------------------
  {
    slug: 'recruitment-exam-paper-leak-6am',
    domain: 'sci_governance',
    title: 'Suspected State Recruitment Paper Leak Alert at 6:30 AM Before Exam Bell',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS / State PCS · Exam Integrity & Youth Trust',
    districtSetting: '28 district exam centres hosting 18,000 aspirants at 9:30 AM start',
    scenario:
      'At 6:30 AM, Police Cyber Cell flags screenshots of handwritten MCQ keys circulating on encrypted channels matching two pages photographed from a sealed district treasury trunk? Examination starts in 3 hours and 18,000 rural youth have traveled all night to wait outside centres. State Commission headquarters asks for your urgent factual verification.',
    stakeholdersAndConstraints: [
      'Youth Equity: Allowing a compromised test cheats 18,000 honest aspirants who studied for years.',
      'Law & Order Risk: Abrupt centre-gate confusion can spark station vandalism unless handled calmly & kindly.',
      'Evidence Integrity: Seal CCTV, trunk custody logs, and suspect phones immediately before wiping.',
      'Statute: Public Examinations (Prevention of Unfair Means) norms & BNS criminal breach of trust.',
    ],
    options: [
      {
        id: 'A',
        label: 'Proceed quietly with the 9:30 AM exam as planned to avoid embarrassing headlines or crowd protest today.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Conducting a compromised test rewards cheat networks and destroys meritocratic faith for years.',
      },
      {
        id: 'B',
        label: 'Inspect sealed physical trunks vs circulating screenshots within 45 min with SP & Treasury Officer; upon confirmed breach, recommend urgent State Commission deferment before paper opening, deploy police security + transport/shelter advisories politely, and seal all custody CCTVs/FIR.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Verifies fact before acting, safeguards merit integrity, treats stranded students humanely, and locks forensic custody.',
      },
      {
        id: 'C',
        label: 'Cancel the exam independently over personal WhatsApp without informing the State Public Service Commission.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Only the constitutional/statutory Exam Commission cancels an exam formally; unilateral rumors create chaos.',
      },
      {
        id: 'D',
        label: 'Wait until results are declared next month to investigate the leaked screenshots.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Post-exam cover-up wastes months and compounds legal litigation.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Verify physical trunk seals and screenshot authenticity urgently within 45 minutes alongside SP; on confirmed compromise, secure immediate State Commission postponement announcement, preserve treasury/centre forensic evidence cleanly, and facilitate free/safe return buses & clear re-exam assurance for traveling youths.',
      constitutionalLegalBasis:
        'Public Examinations (Prevention of Unfair Means) framework, Articles 14 & 16 (Equal Opportunity in Public Employment), and BNSS digital forensic seizure protocols.',
      whyOtherOptionsFail: [
        'Option A knowingly legitimizes corrupt examination fraud.',
        'Option C bypasses institutional Exam Commission authority.',
        'Option D inflicts months of avoidable uncertainty and court stays on youths.',
      ],
      examEthicsPrinciple:
        'Meritocratic Integrity & Empathetic Communication Toward Aspiring Youth.',
    },
  },
  {
    slug: 'hospital-oxygen-surge-crisis',
    domain: 'sci_governance',
    title: 'Midnight District Hospital Oxygen Pressure Drop & ICU Surge Allocation',
    officerRole: 'District Collector & DM',
    cadreBadge: 'IAS · Public Health Logistics & Triage Ethics',
    districtSetting: 'District General Hospital (64 ICU beds) at 1:20 AM during respiratory surge',
    scenario:
      'Due to a highway tanker breakdown 70 km away, the District Hospital’s liquid medical oxygen (LMO) reserve drops to 3.5 hours for 64 ICU patients. A local politician demands immediate diversion of 20 reserve JUMBO D-type cylinders to a private nursing home he owns, while nearby CHCs hold unused spare cylinders.',
    stakeholdersAndConstraints: [
      'Time Window: 3.5 hours before central pipeline pressure falls critically.',
      'Ethical Priority: Objective clinical severity vs VIP/commercial pressure.',
      'Logistics Grid: Green-corridor highway police escort can speed backup tanker + CHC spare cylinders in 75 minutes.',
      'Conservation: Hospital engineers can trim non-essential line leaks immediately.',
    ],
    options: [
      {
        id: 'A',
        label: 'Send 20 reserve cylinders quietly to the politician’s private clinic to preserve political goodwill.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Diverting life-saving public ICU oxygen for partisan patronage directly causes preventable ICU deaths.',
      },
      {
        id: 'B',
        label: 'Activate emergency green-corridor police escort for both the stranded tanker and unused CHC spare cylinders immediately, audit hospital oxygen manifold leaks, triage ICU reserve equitably by clinical need, and deny unlawful private diversion.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Executes rapid supply logistics + leak engineering + objective medical triage protecting all 64 ICU lives.',
      },
      {
        id: 'C',
        label: 'Switch off oxygen manifolds across general wards immediately without physician review.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Non-clinical blanket shutoffs risk avoidable hypoxia deaths.',
      },
      {
        id: 'D',
        label: 'Wait until morning OPD hours to call a routine District Health Society meeting.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Waiting past 3.5 hours depletes ICU manifolds completely before dawn.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Mobilize police Green Corridor immediately to bridge spare CHC cylinders and expedite the stranded highway tanker within 75 minutes, stop manifold waste with hospital engineers, and enforce strict clinical-need rationing rejecting political diversion.',
      constitutionalLegalBasis:
        'Article 21 (Right to Health & Emergency Medical Care), Essential Commodities / Disaster Management oxygen supply powers, and Medical Ethics (Justice & Non-Maleficence).',
      whyOtherOptionsFail: [
        'Option A commits corrupt diversion risking ICU fatalities.',
        'Option C bypasses clinical physician triage endangering ward patients.',
        'Option D guarantees midnight oxygen exhaustion.',
      ],
      examEthicsPrinciple:
        'Impartial Equity in Scarce Life-Saving Resource Allocation.',
    },
  },

  // -------------------------------------------------------------------------
  // 7. CIVIL SERVICES ETHICS & INTEGRITY (GS-IV)
  // -------------------------------------------------------------------------
  {
    slug: 'flood-relief-contractor-kickback-envelope',
    domain: 'ethics',
    title: 'Contractor Offers "Festival Cash Envelope" Inside Disaster Relief Depot',
    officerRole: 'Sub-Divisional Magistrate (SDM)',
    cadreBadge: 'Ethics (GS-IV) · Probity & Anti-Corruption',
    districtSetting: 'Block Flood Relief Godown clearing urgent ₹85 lakh tarpaulin & grain bills',
    scenario:
      'While clearing emergency disaster supply bills after verifying deliveries, a major empanelled supplier shuts your cabin door, places a sealed envelope carrying ₹2 lakh cash inside a sweet box for "staff welfare", and hints that withholding his unverified extra transport claim will delay relief supplies next week.',
    stakeholdersAndConstraints: [
      'Statutory Rule: Prevention of Corruption Act, 1988 (Amended 2018) prohibits undue advantage.',
      'Fairness Check: Only verified delivered items should be paid promptly so honest suppliers trust government.',
      'Witnesses & Proof: Keeping witnesses or CCTV prevents false counter-allegations.',
      'Supply Continuity: Blacklisting/action must not starve current flood-camp rations.',
    ],
    options: [
      {
        id: 'A',
        label: 'Donate the ₹2 lakh cash anonymously to a local orphanage so no one profits personally.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Accepting or handling illicit bribe money—even for charity—violates Conduct Rules and normalizes bribery.',
      },
      {
        id: 'B',
        label: 'Refuse flatly in front of office staff witnesses without touching the envelope, record a formal panchnama/incident memo, initiate Vigilance/FIR action per Prevention of Corruption Act, approve ONLY verified genuine bills, and activate backup alternate supplier.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Demonstrates zero-tolerance probity, objective bill fairness, witness safety, and uninterrupted relief continuity.',
      },
      {
        id: 'C',
        label: 'Keep quiet and reject even his legitimate already-delivered grain invoices out of anger.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Withholding verified legitimate payments out of anger breaches fairness and risks litigation; pay ONLY what is verified while prosecuting the bribe!',
      },
      {
        id: 'D',
        label: 'Ask him verbally to take the box back quietly and forget the incident occurred.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Silent dismissal lets the contractor test or corrupt other junior officers tomorrow.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Refuse unequivocally before office witnesses without touching cash, document formal seizure/complaint under Prevention of Corruption Act, authorize payment strictly for verified genuine relief deliveries while cutting fraudulent claims, and diversify standby empanelled vendors.',
      constitutionalLegalBasis:
        'Prevention of Corruption Act, 1988 (Sec. 7/8/12), All India Services (Conduct) Rules 1968, and 2nd ARC 4th Report ("Ethics in Governance").',
      whyOtherOptionsFail: [
        'Option A violates zero-tolerance financial probity regardless of charitable motive.',
        'Option C mixes objective contract verification with emotional retaliation.',
        'Option D fails to deter active bribery in disaster procurement.',
      ],
      examEthicsPrinciple:
        'Nolan Committee Principles: Integrity, Honesty, Objectivity & Selflessness.',
    },
  },
  {
    slug: 'bridge-safety-pre-inauguration-dilemma',
    domain: 'ethics',
    title: 'Whistleblowing Uncured Bridge Load-Test Flaw 48 Hours Before VIP Inauguration',
    officerRole: 'District Collector & DM',
    cadreBadge: 'Ethics (GS-IV) · Engineering Integrity vs Career Risk',
    districtSetting: 'District Public Works river bridge slated for gala state inauguration',
    scenario:
      'Two days before a grand televised inauguration of a ₹45 crore river bridge, the junior quality-control engineer hands you confidential ultrasonic concrete tests showing hairline pier honeycombing below safe load tolerance. Senior contractors and local leaders urge proceeding lightly since "traffic won’t peak until next month anyway".',
    stakeholdersAndConstraints: [
      'Human Life Risk: Opening an unsafe span to celebratory crowds risks immediate collapse.',
      'Whistleblower Protection: Junior engineer fears career retaliation for flagging defects late.',
      'Financial & Political Optics: Postponing an advertised inauguration triggers intense political displeasure.',
      'Technical Verification: Independent IIT/NIT/CRRI rapid structural audit takes 5 days.',
    ],
    options: [
      {
        id: 'A',
        label: 'Allow the ribbon-cutting ceremony cleanly while quietly ordering repairs next month after traffic opens.',
        outcomeTag: 'Integrity / Safety Failure',
        isBest: false,
        feedback: 'Allowing celebratory buses/crowds onto compromised concrete piers invites Morbi-scale tragedy.',
      },
      {
        id: 'B',
        label: 'Prioritize public safety unequivocally: share confidential technical memo with State PWD/Secretariat recommending immediate deferment pending independent IIT/CRRI structural audit, protect the junior whistleblower, and impose contractual defect rectification.',
        outcomeTag: 'Optimal Officer Action',
        isBest: true,
        feedback: 'Places human safety above optics, anchors policy in independent engineering evidence, and shields honest whistleblowers.',
      },
      {
        id: 'C',
        label: 'Ignore the junior engineer’s file because he lacks the Chief Engineer’s counter-signature.',
        outcomeTag: 'Procedural Delay / Passive',
        isBest: false,
        feedback: 'Bureaucratic evasion after seeing concrete-failure evidence makes the DM morally & legally complicit.',
      },
      {
        id: 'D',
        label: 'Jail the junior engineer for slowing down government development work on the eve of launch.',
        outcomeTag: 'Legal Overreach Risk',
        isBest: false,
        feedback: 'Retaliating against honest technical disclosure violates Whistle Blowers Protection ethics and endangers citizens.',
      },
    ],
    modelDebrief: {
      bestActionSummary:
        'Halt opening on safety precaution, commission an independent third-party structural verification (IIT/NIT/CRRI), safeguard the whistleblower from retaliation, and recover full repair/re-testing costs strictly from the defaulting contractor/consultants.',
      constitutionalLegalBasis:
        'Article 21 (Right to Life), Whistle Blowers Protection ethos, and Kautilya / Nolan Principle of Public Safety Accountability.',
      whyOtherOptionsFail: [
        'Option A trades citizen structural safety for political ceremony.',
        'Option C hides behind hierarchy while knowing concrete defects exist.',
        'Option D crushes internal integrity and technical dissent.',
      ],
      examEthicsPrinciple:
        'Ethical Courage & Moral Responsibility Over Expediency ("Truthfulness in Public Works").',
    },
  },
];

function selectDomainPool(primarySubject?: WeeklySubjectCategory, levelNumber = 1): CaseTemplateSeed[] {
  const domainMap: Record<WeeklySubjectCategory, CaseTemplateSeed['domain'][]> = {
    'Indian Polity': ['polity', 'law_order', 'ethics'],
    'History & Culture': ['polity', 'law_order', 'ethics'],
    Geography: ['geography_disaster', 'environment'],
    'Indian Economy': ['economy', 'sci_governance', 'ethics'],
    'Environment & Ecology': ['environment', 'geography_disaster'],
    'Science, IR & Ethics': ['sci_governance', 'ethics', 'law_order'],
  };

  const preferredDomains: readonly CaseTemplateSeed['domain'][] = primarySubject
    ? domainMap[primarySubject]
    : levelNumber % 2 === 1
      ? ['polity', 'law_order', 'geography_disaster']
      : ['economy', 'environment', 'sci_governance', 'ethics'];

  const filtered = OFFICER_CASE_BANK.filter((item) => preferredDomains.includes(item.domain));
  return filtered.length > 0 ? filtered : OFFICER_CASE_BANK;
}

interface CaseDeepIntel {
  coreDilemma: OfficerCoreDilemma;
  groundFacts: OfficerGroundFacts;
  stakeholderPressures: [
    OfficerStakeholderPressure,
    OfficerStakeholderPressure,
    OfficerStakeholderPressure,
    OfficerStakeholderPressure,
  ];
}

const CASE_DEEP_INTEL: Record<string, CaseDeepIntel> = {
  'illegal-transfer-pressure-mining': {
    coreDilemma: {
      tensionLabel: 'Rule of Law vs. Local Political Pressure',
      explanation: 'Uphold statutory seizure under MMDR Act despite informal transfer threat without letting bridge piers erode.',
    },
    groundFacts: {
      timePressure: '72-hour structural window before upstream dam release erodes undermined bridge piers.',
      resourceBudget: 'Zero extra emergency fund; compounding fines & regular police reserve only.',
      affectedPopulation: '~18,000 downstream villagers relying on intake wells & rural bridge access.',
      legalTrigger: 'Sec. 21 MMDR Act 1957 illegal extraction + Art. 21 safe drinking water mandate.',
    },
    stakeholderPressures: [
      { stakeholder: 'Local Political Patron', demand: 'Release 14 seized tippers before sunset without fine.', riskIfIgnored: 'Threatens immediate retaliatory transfer request.' },
      { stakeholder: 'Downstream Villagers', demand: 'Halt riverbed dredging permanently to protect wells.', riskIfIgnored: 'Bridge damage & water blockade trigger rural agitation.' },
      { stakeholder: 'Mining Syndicate', demand: 'Escape vehicle confiscation and NGT compensation.', riskIfIgnored: 'May attempt overnight vehicle retrieval without pickets.' },
      { stakeholder: 'Revenue & Police Field Team', demand: 'Clear written executive backing to hold line.', riskIfIgnored: 'Staff demoralization if Collector caves verbally.' },
    ],
  },
  'mcc-enforcement-public-inauguration': {
    coreDilemma: {
      tensionLabel: 'Electoral Neutrality vs. Uninterrupted Healthcare',
      explanation: 'Enforce Model Code restrictions on political credit-taking without halting patient ambulances or OPD services.',
    },
    groundFacts: {
      timePressure: 'Event begins at 9:00 AM tomorrow (<16 hours to stop banners & vehicle misuse).',
      resourceBudget: 'District Health emergency ambulances cannot be diverted for ceremonial convoys.',
      affectedPopulation: '~4,500 daily OPD/emergency block patients & entire parliamentary constituency.',
      legalTrigger: 'Article 324 ECI superintendence & Representation of People Act Sec. 123.',
    },
    stakeholderPressures: [
      { stakeholder: 'Incumbent Minister’s Office', demand: 'Protocol convoy, official banners, and ribbon-cutting stage.', riskIfIgnored: 'Complains of non-cooperation against DEO.' },
      { stakeholder: 'Opposition Candidates', demand: 'Immediate freezing of all new clinic activities.', riskIfIgnored: 'Files ECI petition alleging District Officer bias.' },
      { stakeholder: 'Hospital Patients & Doctors', demand: 'Keep ambulances & emergency care active on time.', riskIfIgnored: 'Disrupting care threatens Art. 21 medical safety.' },
      { stakeholder: 'ECI General Observer', demand: 'Neutral documented compliance report by 8:00 AM.', riskIfIgnored: 'DEO faces disciplinary ECI stricture.' },
    ],
  },
  'gram-sabha-land-protest-art21': {
    coreDilemma: {
      tensionLabel: 'Public Order vs. Peaceful Right to Protest',
      explanation: 'Keep emergency highway access clear while honoring unarmed Art. 19(1)(b) protest and RFCTLARR transparency.',
    },
    groundFacts: {
      timePressure: 'Nightfall within 5 hours; contractor earthmovers demanding Sec. 163 BNSS clearance tonight.',
      resourceBudget: 'Award compensation already locked in District Land Acquisition treasury escrow.',
      affectedPopulation: '400 marginal land-owning farmers & ~12,000 commuters using state highway.',
      legalTrigger: 'Art. 19(1)(b) assembly + RFCTLARR Act 2013 Sec. 21–31 award disclosure.',
    },
    stakeholderPressures: [
      { stakeholder: 'Protesting Farmers', demand: 'Public display of verified solatium & R&R calculations.', riskIfIgnored: 'Sit-in escalates into overnight highway blockade.' },
      { stakeholder: 'Highway Contractor', demand: 'Immediate police removal of protesters to avoid delay penalty.', riskIfIgnored: 'Pushes pressure through state infrastructure desk.' },
      { stakeholder: 'Emergency Commuters', demand: 'Unobstructed ambulance and bus lane.', riskIfIgnored: 'Medical transit delays cause public outrage.' },
      { stakeholder: 'Tehsil Revenue Staff', demand: 'Orderly mediation without violence complaints.', riskIfIgnored: 'Lathi-charge invites judicial & NHRC inquiry.' },
    ],
  },
  'rti-transparency-medical-stock': {
    coreDilemma: {
      tensionLabel: 'Transparency Mandate vs. Departmental Reputational Fear',
      explanation: 'Uphold citizen RTI right & patient safety over hiding an internal vendor expiry lapse.',
    },
    groundFacts: {
      timePressure: '30-day statutory RTI reply deadline expires in 48 hours; near-expiry stock still in CHCs.',
      resourceBudget: '₹1.8 crore annual district drug procurement outlay under audit scrutiny.',
      affectedPopulation: '~90,000 public-clinic outpatients consuming essential antibiotics monthly.',
      legalTrigger: 'RTI Act 2005 Sec. 4 proactive disclosure, Sec. 8(2) public-interest override & Sec. 20 penalty.',
    },
    stakeholderPressures: [
      { stakeholder: 'RTI Activist & Media', demand: 'Batch-wise tender invoices and expiry registers.', riskIfIgnored: 'Appeals to State Information Commission & triggers scandal.' },
      { stakeholder: 'Pharmaceutical Vendor', demand: 'Invoke commercial confidence to avoid blacklisting.', riskIfIgnored: 'May challenge penalty unless lab testing follows due process.' },
      { stakeholder: 'Hospital Patients', demand: 'Zero ineffective or near-expiry medicine dispensing.', riskIfIgnored: 'AMR/treatment failure directly harms patient health.' },
      { stakeholder: 'Health Clerk Staff', demand: 'Shield minor ledger clerical delays from blanket suspension.', riskIfIgnored: 'Fact-finding audit separates honest errors from collusion.' },
    ],
  },
  'viral-social-media-communal-rumor': {
    coreDilemma: {
      tensionLabel: 'Law & Order Prevention vs. Civil Liberties Proportionality',
      explanation: 'Stop imminent communal clash & viral rumors without imposing illegal indefinite blanket blackout.',
    },
    groundFacts: {
      timePressure: 'Under 4 hours until 6:00 PM procession reaches Clock Tower flashpoint.',
      resourceBudget: '2 PAC companies 90 minutes out; local Cyber Cell & Peace Committee active.',
      affectedPopulation: '600 agitated youths on street + ~1.5 lakh town residents & businesses.',
      legalTrigger: 'BNS public mischief rules + Anuradha Bhasin (2020) telecom suspension proportionality.',
    },
    stakeholderPressures: [
      { stakeholder: 'Agitated Youth Crowd', demand: 'Immediate retribution based on unverified 18s video.', riskIfIgnored: 'Stone-pelting triggers communal violence within minutes.' },
      { stakeholder: 'Procession Organizers', demand: 'Safe completion along traditional route.', riskIfIgnored: 'Sudden unconsulted ban triggers widespread protest.' },
      { stakeholder: 'Local Business & Hospitals', demand: 'Do not cut district banking/telemedicine internet blindly.', riskIfIgnored: '7-day blanket shutdown collapses clinics & exams.' },
      { stakeholder: 'Peace Committee Elders', demand: 'Fact-verified joint reassurance to calm rumours fast.', riskIfIgnored: 'Credible local voices get drowned out by rumor-mongers.' },
    ],
  },
  'si-custodial-rights-fir-pressure': {
    coreDilemma: {
      tensionLabel: 'Crime Control Pressure vs. Constitutional Custodial Safeguards',
      explanation: 'Investigate street snatching swiftly via CCTV/evidence without illegal lockup torture or refusing Zero FIR.',
    },
    groundFacts: {
      timePressure: '11:30 PM night shift; bus-stand CCTV overwrites every 48h & assault victim awaits MLR.',
      resourceBudget: 'Single night-duty patrol & CCTNS terminal inside busy Urban Thana.',
      affectedPopulation: '19-year-old suspect, out-of-jurisdiction woman complainant & market commuters.',
      legalTrigger: 'Art. 20(3)/22(2), BNSS Sec. 173 (Zero FIR), Lalita Kumari & D.K. Basu custody rules.',
    },
    stakeholderPressures: [
      { stakeholder: 'Angry Market Trader', demand: '"Off-register" third-degree lockup interrogation tonight.', riskIfIgnored: 'Complains police are "soft on crime", yet yielding is unlawful.' },
      { stakeholder: 'Out-of-Station Complainant', demand: 'Immediate FIR & medical aid despite jurisdiction border.', riskIfIgnored: 'Turning her away violates Zero FIR law & compromises safety.' },
      { stakeholder: 'Young Suspect’s Family', demand: 'Legal arrest memo, medical check & magistrate access.', riskIfIgnored: 'Unrecorded custody triggers NHRC & custodial violence liability.' },
      { stakeholder: 'Constable & Patrol Team', demand: 'Clear lawful GD direction backed by Station Officer.', riskIfIgnored: 'Subordinates act recklessly without SHO protocol clarity.' },
    ],
  },
  'si-vip-drunk-driving-checkpoint': {
    coreDilemma: {
      tensionLabel: 'Equality Before Law vs. Political Intimidation & Bribery',
      explanation: 'Book intoxicated influential driver and rush emergency care to the 3 km hit-and-run scene under live filming.',
    },
    groundFacts: {
      timePressure: '12:40 AM highway check; blood alcohol dissipates & injured crash victim 3 km away.',
      resourceBudget: '4-constable night naka team with 1 bodycam, 1 breathalyzer & patrol SUV.',
      affectedPopulation: 'Impaired SUV occupants, hit-and-run victim 3 km back, highway night travelers.',
      legalTrigger: 'Art. 14 Equality, Motor Vehicles Act Sec. 185, Prevention of Corruption Act & BSA forensic chain.',
    },
    stakeholderPressures: [
      { stakeholder: 'Councillor’s Son', demand: 'Accept ₹25,000 bribe/VIP pass and release SUV now.', riskIfIgnored: 'Threatens political retaliation & records aggressive video.' },
      { stakeholder: 'Hit-and-Run Victim (3 km back)', demand: 'Immediate ambulance & criminal hit-and-run proof.', riskIfIgnored: 'Delayed medical trace or car repair destroys survival & case.' },
      { stakeholder: 'Night Highway Commuters', demand: 'Remove dangerous drunk driver off express lane.', riskIfIgnored: 'Letting them drive risks fatal collision within minutes.' },
      { stakeholder: 'Departmental Integrity', demand: 'Untampered bodycam & transparent breathalyzer log.', riskIfIgnored: 'Seizing citizen phones creates viral police-coverup backlash.' },
    ],
  },
  'sp-cyber-digital-arrest-racket': {
    coreDilemma: {
      tensionLabel: 'Individual Financial Autonomy vs. Active Psychological Cyber Coercion',
      explanation: 'Interrupt live extortion call kindly without freezing the innocent elder’s legitimate banking permanently.',
    },
    groundFacts: {
      timePressure: 'Seconds to minutes before ₹42 lakh RTGS settles into layered interstate mule accounts.',
      resourceBudget: 'District Cyber Unit + MHA I4C 1930 portal + beat patrol 800m from bank branch.',
      affectedPopulation: '72-year-old retired teacher & growing district senior-citizen retiree demographic.',
      legalTrigger: 'IT Act Sec. 66D personation cheating, BNSS Sec. 318/319 & I4C 1930 freeze SOP.',
    },
    stakeholderPressures: [
      { stakeholder: 'Panicked Elderly Victim', demand: 'Transfer ₹42L FD immediately to escape fake "arrest".', riskIfIgnored: 'Suffers irreversible loss of entire retirement corpus.' },
      { stakeholder: 'Public-Sector Bank Manager', demand: 'Written police protection before halting signed RTGS slip.', riskIfIgnored: 'Bank liability fears delay crucial hold.' },
      { stakeholder: 'Cyber Fraud Syndicate', demand: 'Keep victim isolated on video until RTGS clears.', riskIfIgnored: 'If alert fails, mule funds disappear across ATM/crypto within 20m.' },
      { stakeholder: 'Senior Citizen Families', demand: 'District-wide clarity that digital video arrest does not exist.', riskIfIgnored: 'Repeat scams hit dozens of pensioners same month.' },
    ],
  },
  'flash-flood-dam-spillway-evacuation': {
    coreDilemma: {
      tensionLabel: 'Structural Dam Safety vs. Reluctant Midnight Rural Evacuation',
      explanation: 'Prevent catastrophic dam collapse via calibrated release while clearing sleeping hamlets & livestock in 90 minutes.',
    },
    groundFacts: {
      timePressure: '90 minutes until spillway gates MUST open at 97% Full Reservoir Level.',
      resourceBudget: 'SDRF motorboats, school high-ground shelters & district DDMA emergency requisition.',
      affectedPopulation: '~9,500 residents + ~3,000 livestock across 14 riverside villages.',
      legalTrigger: 'Disaster Management Act 2005 Sec. 25–34 DDMA mandatory evacuation mandate.',
    },
    stakeholderPressures: [
      { stakeholder: 'Dam Safety Engineers', demand: 'Open spillway within 90m or risk complete dam breach.', riskIfIgnored: 'Overtopping kills 10× more downstream residents.' },
      { stakeholder: 'Sleeping Riverside Villagers', demand: 'Refuse departure if cattle remain tied inside sheds.', riskIfIgnored: 'Families sneak back mid-flood to untie livestock.' },
      { stakeholder: 'SDRF Rescue Teams', demand: 'Prioritized elderly/infant boat list before surge crest.', riskIfIgnored: 'Chaotic scattered boats strand immobile elders.' },
      { stakeholder: 'Tail-End Weak-Signal Hamlets', demand: 'Physical vehicle sirens & runner alerts (SMS fails at 3 AM).', riskIfIgnored: 'Blackout hamlets receive zero warning before water hits.' },
    ],
  },
  'landslide-cut-highway-tourist-rescue': {
    coreDilemma: {
      tensionLabel: 'Urgent Medical Rescue vs. Unstable Night Mountain Slope Risk',
      explanation: 'Evacuate hypothermia/oxygen patients on foot safely while prohibiting suicidal midnight dozer blasting.',
    },
    groundFacts: {
      timePressure: 'Sub-zero freezing sleet falling now; 14h minimum safe daylight road clearance.',
      resourceBudget: 'ITBP transit post & forest rest house 1.5 km footpath away; limited spare cylinders.',
      affectedPopulation: '180 stranded travelers including 1 oxygen-dependent infant & 12 diabetic elders.',
      legalTrigger: 'NDMA Landslide Safety & Incident Response System (IRS) command protocol.',
    },
    stakeholderPressures: [
      { stakeholder: 'BRO Road Engineers', demand: 'Halt heavy night rock-blasting under falling boulders.', riskIfIgnored: 'Midnight cutting triggers secondary slide burying dozers & buses.' },
      { stakeholder: 'Stranded Families & Infant', demand: 'Immediate warm shelter, oxygen & insulin/food.', riskIfIgnored: 'Overnight hypothermia & CO exhaust inside buses turn fatal.' },
      { stakeholder: 'Tourist Bus Drivers', demand: 'Keep engines idling sealed until road opens.', riskIfIgnored: 'Fuel exhaustion & carbon monoxide threaten passengers.' },
      { stakeholder: 'Out-of-State Relatives', demand: 'Verified passenger safety list & dawn chopper readiness.', riskIfIgnored: 'Panic rumors flood emergency state helplines.' },
    ],
  },
  'heatwave-red-alert-worker-protection': {
    coreDilemma: {
      tensionLabel: 'Occupational Health Protection vs. Rigid Infrastructure Deadlines',
      explanation: 'Ban lethal 12–4 PM outdoor tar paving without cutting daily wages or breaching contracts unfairly.',
    },
    groundFacts: {
      timePressure: '5th consecutive 46.5°C Red Alert day; 3 workers already suffered heatstroke.',
      resourceBudget: 'Existing municipal PHC ORS stocks & shaded parks; contractual force majeure clause.',
      affectedPopulation: '~15,000 outdoor road workers, rickshaw pullers & slum households.',
      legalTrigger: 'Art. 21 Safe Livelihood, Art. 42 Humane Work & NDMA Heatwave Action Plan.',
    },
    stakeholderPressures: [
      { stakeholder: 'Road Contractors', demand: 'Finish daytime paving before summit or waive delay fine.', riskIfIgnored: 'Pressure supervisors to push exhausted midday labour.' },
      { stakeholder: 'Daily-Wage Construction Workers', demand: 'Protect daily earnings while shifting off 60°C afternoon tar.', riskIfIgnored: 'Workers skip safety advisories out of hunger fear.' },
      { stakeholder: 'District PHCs', demand: 'Rapid ice-pack cooling protocols & peak-hour load cut.', riskIfIgnored: 'Preventable fatal heatstroke deaths climb sharply.' },
      { stakeholder: 'Urban Commuters & Vendors', demand: 'Drinking water & shaded rest zones at transit chowks.', riskIfIgnored: 'City public spaces become lethal urban heat islands.' },
    ],
  },
  'pds-biometric-exclusion-elders': {
    coreDilemma: {
      tensionLabel: 'Digital Leak-Proofing vs. Zero Hunger Exclusion',
      explanation: 'Guarantee instant grain via Exception Register/OTP without dismantling fair-price audit accountability.',
    },
    groundFacts: {
      timePressure: 'Monthly ration cycle closing this week with 28% elder biometric failure.',
      resourceBudget: 'Existing NFSA district grain quota & Panchayat Social Audit teams.',
      affectedPopulation: '~3,200 tribal elders, leprosy-cured & manual-labour cardholders.',
      legalTrigger: 'National Food Security Act 2013 Exception clause & Puttaswamy non-denial directive.',
    },
    stakeholderPressures: [
      { stakeholder: 'Elderly Beneficiaries', demand: 'Receive monthly grain today despite worn fingerprints.', riskIfIgnored: 'Acute household hunger & Art. 21 Right to Food breach.' },
      { stakeholder: 'Civil Supplies Audit Desk', demand: 'Prevent ghost-ration diversion during offline overrides.', riskIfIgnored: 'Unchecked manual issues risk dealer black-marketing.' },
      { stakeholder: 'Fair Price Shop Dealers', demand: 'Written district directive shielding authorized exception overrides.', riskIfIgnored: 'Dealers fear software audit penalties and turn elders away.' },
      { stakeholder: 'Investigative Journalists', demand: 'Fix systemic exclusion before filing state nutrition report.', riskIfIgnored: 'National embarrassment over starvation in surplus district.' },
    ],
  },
  'street-vendor-eviction-vs-smart-market': {
    coreDilemma: {
      tensionLabel: 'Emergency Road Clearance vs. Informal Livelihood Rights',
      explanation: 'Clear fire-engine & ambulance lanes cleanly while relocating vendors to viable footfall zones via TVC.',
    },
    groundFacts: {
      timePressure: '18-minute fire-engine delay yesterday demands immediate junction clearance.',
      resourceBudget: 'Idle municipal plot 180m off junction + PM SVANidhi micro-credit tie-ups.',
      affectedPopulation: '240 vendor families (~1,000 dependents) & thousands of rail commuters.',
      legalTrigger: 'Street Vendors Act 2014 (TVC & notice rules) + Olga Tellis Art. 21 livelihood protection.',
    },
    stakeholderPressures: [
      { stakeholder: 'Formal Shopkeepers Association', demand: 'Instant 5 AM bulldozer sweep removing every cart.', riskIfIgnored: 'Threatens municipal tax boycott & traffic complaints.' },
      { stakeholder: 'Street Vendor Unions', demand: 'Statutory TVC consultation & viable nearby vending bay.', riskIfIgnored: 'Destroying carts causes destitution & court stays.' },
      { stakeholder: 'Fire & Ambulance Services', demand: 'Unblocked Red Emergency Lane at Station Gate.', riskIfIgnored: 'Delay in station fire/trauma costs lives.' },
      { stakeholder: 'Daily Rail Commuters', demand: 'Safe walkable pavement + affordable fresh produce.', riskIfIgnored: 'Remote 8 km relocation fails as vendors return to streets.' },
    ],
  },
  'msme-delayed-payment-tender-bias': {
    coreDilemma: {
      tensionLabel: 'Procurement Speed vs. GFR Fair Competition & Anti-Cartel Probity',
      explanation: 'Scrap rigged specs without delaying desks past the 35-day school reopening deadline.',
    },
    groundFacts: {
      timePressure: '35 days until school reopening for ₹3.2 crore 6,000-desk requirement.',
      resourceBudget: '₹70 lakh potential exchequer savings by scrapping 22% cartel mark-up.',
      affectedPopulation: '6,000 government school students & 5 genuine local MSE workshops.',
      legalTrigger: 'GFR 2017 Rules 144/153, CVC anti-spec-tailoring mandate & MSE Procurement Policy.',
    },
    stakeholderPressures: [
      { stakeholder: 'Local MSE Manufacturers', demand: 'Generic BIS standards so 5 genuine workshops can bid.', riskIfIgnored: 'Local jobs lost & inflated middleman cartel wins.' },
      { stakeholder: 'Rigged Middleman Lobby', demand: 'Keep obscure plywood clause citing "urgent deadline".', riskIfIgnored: 'Applies informal Secretariat/patron pressure.' },
      { stakeholder: 'District Education Officer', demand: 'Classrooms furnished before day one of term.', riskIfIgnored: 'Split-lot GeM MSE award solves delivery speed cleanly!' },
      { stakeholder: 'CAG / State Vigilance', demand: 'Full GFR Rule 144/173 fairness audit trail.', riskIfIgnored: 'Approving skewed tender invites formal vigilance charges.' },
    ],
  },
  'industrial-effluent-river-fish-kill': {
    coreDilemma: {
      tensionLabel: 'Environmental Protection vs. Industrial Worker Livelihoods',
      explanation: 'Seal toxic bypass & supply emergency village water instantly while conditioning factory restart on verified CETP/ZLD.',
    },
    groundFacts: {
      timePressure: 'Dawn fish kill along 5 km stretch; village morning handpumps already turning blue.',
      resourceBudget: 'PCB mobile water lab + municipal drinking tankers + statutory remediation deposit.',
      affectedPopulation: '8 river-bank villages, Ramsar wetland avifauna & 1,400 textile workers.',
      legalTrigger: 'Water Act 1974 Sec. 33A, Environment Protection Act 1986 & Vellore Polluter Pays.',
    },
    stakeholderPressures: [
      { stakeholder: 'Affected Farming Villagers', demand: 'Immediate safe drinking water & crop/cattle check.', riskIfIgnored: 'Acute poisoning outbreak & angry estate gherao.' },
      { stakeholder: 'Dyeing Unit Owners', demand: 'Avoid sudden blanket demolition/closure citing jobs.', riskIfIgnored: 'Bypass continues polluting unless conditional ZLD enforced.' },
      { stakeholder: '1,400 Mill Workers', demand: 'Do not raze compliant factories over owner shortcuts.', riskIfIgnored: 'Extra-legal demolition permanently destroys jobs.' },
      { stakeholder: 'NGT / Wetland Monitors', demand: 'Legally sealed water samples + Polluter Pays penalty.', riskIfIgnored: 'Improper sampling collapses prosecution in NGT/High Court.' },
    ],
  },
  'human-elephant-corridor-compensation': {
    coreDilemma: {
      tensionLabel: 'Schedule I Wildlife Protection vs. Agrarian Distress & Crowd Fury',
      explanation: 'Deliver immediate crop relief and protect migrating herd from mob retaliation within WPA 1972.',
    },
    groundFacts: {
      timePressure: '250 angry villagers blocking forest highway now while herd rests 800m away.',
      resourceBudget: 'State ex-gratia disaster/wildlife DBT fund + existing RRT & Hathi-Mitra units.',
      affectedPopulation: 'Marginal paddy farmers across 14 damaged acres & Schedule I elephant herd.',
      legalTrigger: 'Wildlife (Protection) Act 1972 Schedule I safeguard & Project Elephant Guidelines.',
    },
    stakeholderPressures: [
      { stakeholder: 'Distressed Farmers', demand: 'Immediate fair crop-loss payout ending 9-month waits.', riskIfIgnored: 'Retaliatory live-wire electrocution or poisonings.' },
      { stakeholder: 'Angry Highway Blockade', demand: 'Fire crackers or shoot/capture the elephants now.', riskIfIgnored: ' mob noise panics herd into fatal trample charge.' },
      { stakeholder: 'CWLW / Wildlife Monitors', demand: 'Zero illegal capture of healthy Schedule I animals.', riskIfIgnored: 'Unlawful tranquilization breaches WPA 1972.' },
      { stakeholder: 'Forest Beat Staff', demand: 'SDM co-presence so revenue DBT unlocks smoothly.', riskIfIgnored: 'DFO alone lacks revenue/police highway crowd authority.' },
    ],
  },
  'recruitment-exam-paper-leak-6am': {
    coreDilemma: {
      tensionLabel: 'Exam Merit Integrity vs. Short-Notice Logistics & Student Distress',
      explanation: 'Verify physical trunk leak objectively in 45 min and defer peacefully before opening compromised papers.',
    },
    groundFacts: {
      timePressure: '6:30 AM alert — 3 hours remaining before 9:30 AM exam bell across 28 centres.',
      resourceBudget: 'District Police Cyber Cell + State Roadways standby buses for stranded youth.',
      affectedPopulation: '18,000 rural aspirants & entire credibility of State recruitment.',
      legalTrigger: 'Public Examinations (Prevention of Unfair Means) norms & Art. 14/16 Merit Equity.',
    },
    stakeholderPressures: [
      { stakeholder: '18,000 Honest Aspirants', demand: 'Zero compromised test; safe, humane travel support.', riskIfIgnored: 'Proceeding invalidates years of honest student labour.' },
      { stakeholder: 'State Exam Commission', demand: 'Verified physical trunk comparison before cancelling.', riskIfIgnored: 'Unverified panic rumor causes chaotic false cancellations.' },
      { stakeholder: 'Treasury & Centre Custodians', demand: 'Clear forensic audit separating culprit from honest staff.', riskIfIgnored: 'Suspect phones/CCTVs wiped within hours.' },
      { stakeholder: 'Law & Order Police', demand: 'Prevent railway/bus-stand vandalism via calm humane briefing.', riskIfIgnored: 'Cold abrupt gate lockouts spark student rioting.' },
    ],
  },
  'hospital-oxygen-surge-crisis': {
    coreDilemma: {
      tensionLabel: 'Life-Saving Triage Equity vs. VIP Commercial Pressure',
      explanation: 'Bridge a 3.5-hour midnight ICU LMO shortage cleanly via police green corridor without illegal diversion.',
    },
    groundFacts: {
      timePressure: '3.5 hours LMO remaining for 64 ICU patients; backup route 75 min by green corridor.',
      resourceBudget: 'Unused CHC spare JUMBO cylinders + police escort corridor + manifold engineers.',
      affectedPopulation: '64 critical District Hospital ICU patients & general respiratory wards.',
      legalTrigger: 'Art. 21 Right to Emergency Health, Essential Commodities & DM Act triage.',
    },
    stakeholderPressures: [
      { stakeholder: 'Politician Nursing-Home Owner', demand: 'Divert 20 JUMBO reserve cylinders privately now.', riskIfIgnored: 'Threatens political backlash; compliance kills ICU patients.' },
      { stakeholder: '64 ICU Patient Families', demand: 'Uninterrupted pipeline oxygen until dawn.', riskIfIgnored: 'Any drop below threshold causes immediate mass fatalities.' },
      { stakeholder: 'ICU Physicians', demand: 'Strict clinical-severity allocation rather than panicked cutoff.', riskIfIgnored: 'Arbitrary valve shutdown harms recoverable ward patients.' },
      { stakeholder: 'Highway Tanker & CHCs', demand: 'Signal-free police Green Corridor escort.', riskIfIgnored: 'Highway traffic delay exhausts LMO buffer past dawn.' },
    ],
  },
  'flood-relief-contractor-kickback-envelope': {
    coreDilemma: {
      tensionLabel: 'Zero-Tolerance Probity vs. Urgent Relief Supply Continuity',
      explanation: 'Prosecute contractor bribery strictly while still paying genuine delivered bills and securing backup rations.',
    },
    groundFacts: {
      timePressure: 'Monsoon relief camps need unbroken tarpaulin & grain delivery next week.',
      resourceBudget: '₹85 lakh disaster relief bills under SDM verification; ₹2L bribe cash in box.',
      affectedPopulation: 'Flood-displaced camp families + honest empanelled backup vendors.',
      legalTrigger: 'Prevention of Corruption Act 1988 (2018 Amend Sec. 7/8/12) & AIS Conduct Rules.',
    },
    stakeholderPressures: [
      { stakeholder: 'Empanelled Supplier', demand: 'Clear unverified transport claims in exchange for ₹2L cash.', riskIfIgnored: 'Threatens delaying next week’s relief shipment.' },
      { stakeholder: 'Flood-Camp Residents', demand: 'Uninterrupted grain & tarpaulin deliveries.', riskIfIgnored: 'Blacklisting without standby vendor starves flood camps.' },
      { stakeholder: 'Office Clerks & Witnesses', demand: 'Transparent panchnama shielding honest staff.', riskIfIgnored: 'Quiet cash handling exposes staff to blackmail traps.' },
      { stakeholder: 'Vigilance & Audit System', demand: 'Pay ONLY physically verified deliveries; book bribe attempt.', riskIfIgnored: 'Emotions/charity or quiet silence both breach Conduct Rules.' },
    ],
  },
  'bridge-safety-pre-inauguration-dilemma': {
    coreDilemma: {
      tensionLabel: 'Engineering Life Safety vs. High-Profile Political Optics',
      explanation: 'Halt unsafe bridge launch on confidential ultrasonic test flaw while protecting the junior whistleblower.',
    },
    groundFacts: {
      timePressure: '48 hours before televised VIP ribbon-cutting on ₹45 crore river bridge.',
      resourceBudget: '5-day independent IIT/CRRI audit cost recoverable via contractor defect clause.',
      affectedPopulation: 'Thousands of inaugural convoy attendees & daily district commuters.',
      legalTrigger: 'Art. 21 Right to Life, PWD defect liability & Whistle Blowers ethics.',
    },
    stakeholderPressures: [
      { stakeholder: 'Junior Quality Engineer', demand: 'Protection against transfer/harassment for flagging defect.', riskIfIgnored: 'Silences future safety warnings across all public works.' },
      { stakeholder: 'Senior Contractors & VIP Hosts', demand: 'Proceed with gala launch; patch concrete quietly later.', riskIfIgnored: 'Crowded inaugural convoy risks catastrophic pier failure.' },
      { stakeholder: 'PWD Senior Chief', demand: 'Formal counter-verified independent audit before freeze.', riskIfIgnored: 'Bureaucratic file-pushing delays decisive pre-launch halt.' },
      { stakeholder: 'Daily Bridge Commuters', demand: 'Structurally certified safe span over political haste.', riskIfIgnored: 'Long-term collapse risk erodes public faith fatally.' },
    ],
  },
};

function getTierScalingMeta(levelNumber: number): {
  difficulty: CaseDifficulty;
  difficultyTier: CaseDifficultyTierLabel;
  tierComplexityBrief: string;
} {
  if (levelNumber <= 180) {
    return {
      difficulty: 'Easy',
      difficultyTier: 'Gold · Foundational',
      tierComplexityBrief:
        'Gold Foundation Case (Lv 1–180): Clear single-dilemma ground scenarios introducing constitutional SOPs & civil-service basics.',
    };
  }
  if (levelNumber <= 300) {
    return {
      difficulty: 'Easy',
      difficultyTier: 'Platinum I · Foundational',
      tierComplexityBrief:
        'Platinum I Entry Case (Lv 181–300): Clear single-dilemma field scenarios rooted in core legal & SOP duties.',
    };
  }
  if (levelNumber <= 420) {
    return {
      difficulty: 'Moderate',
      difficultyTier: 'Platinum II · Moderate',
      tierComplexityBrief:
        'Platinum II Multi-Stakeholder Triage (Lv 301–420): Balance statutory rules, budget limits & public trust.',
    };
  }
  if (levelNumber <= 570) {
    return {
      difficulty: 'Challenging',
      difficultyTier: 'Diamond · Challenging',
      tierComplexityBrief:
        'Diamond Inter-Agency Friction (Lv 421–570): Resolve competing constitutional rights & political pressure.',
    };
  }
  return {
    difficulty: 'Hard',
    difficultyTier: 'Heroic · Crisis-Grade',
    tierComplexityBrief:
      'Heroic Crisis-Grade Gray Zone (Lv 571–730): Severe ethical gray zones, scarce resources & policy fallout.',
  };
}

function buildStepByStepHowToSolve(
  seed: CaseTemplateSeed,
  intel: CaseDeepIntel,
  tierMeta: ReturnType<typeof getTierScalingMeta>,
): OfficerSolveStep[] {
  const bestOpt = seed.options.find((o) => o.isBest) ?? seed.options[1];
  const shortLegal = seed.modelDebrief.constitutionalLegalBasis.split(',')[0]?.trim() || 'Statutory mandate';

  return [
    {
      stepNumber: 1,
      stageTitle: 'Assess Facts & Legal Mandate',
      officerReasoning: `Verify ground facts objectively before reacting (${intel.groundFacts.timePressure}). Anchor every move strictly in ${shortLegal} rather than verbal pressure.`,
    },
    {
      stepNumber: 2,
      stageTitle: 'Identify Immediate Priorities',
      officerReasoning: `Protect human life, essential services, and evidentiary integrity first for ${intel.groundFacts.affectedPopulation}. Separate core dilemma (${intel.coreDilemma.tensionLabel}) from secondary noise.`,
    },
    {
      stepNumber: 3,
      stageTitle: 'Evaluate Options & Risks',
      officerReasoning: `Reject passive delay, extra-legal shortcuts, and partisan compromises (${seed.modelDebrief.whyOtherOptionsFail[0] ?? 'avoid unlawful coercion'}). Check proportionality under ${tierMeta.difficultyTier}.`,
    },
    {
      stepNumber: 4,
      stageTitle: 'Execute Action Plan',
      officerReasoning: `${bestOpt.label} Pair enforcement with transparent stakeholder communication and inter-departmental coordination.`,
    },
    {
      stepNumber: 5,
      stageTitle: 'Follow-Up & Accountability',
      officerReasoning: `Record written orders/panchnama on file, initiate systemic audit/social-audit checks, and uphold ${seed.modelDebrief.examEthicsPrinciple}.`,
    },
  ];
}

export function getCaseStudyForLevel(
  levelNumber: number,
  options?: {
    primarySubject?: WeeklySubjectCategory;
    gsPaper?: string;
    topicFocus?: string;
  },
): OfficerCaseStudy {
  const clamped = Math.max(1, Math.min(730, Math.floor(levelNumber)));
  const pool = selectDomainPool(options?.primarySubject, clamped);
  // Step cleanly across pool & full bank so adjacent levels never repeat identical dilemmas
  const index = (Math.floor((clamped - 1) / 2) + (clamped % 3)) % pool.length;
  const seed = pool[index];
  const tierMeta = getTierScalingMeta(clamped);
  const intel = CASE_DEEP_INTEL[seed.slug] ?? {
    coreDilemma: {
      tensionLabel: 'Public Trust vs. Procedural Pressure',
      explanation: seed.modelDebrief.bestActionSummary,
    },
    groundFacts: {
      timePressure: seed.stakeholdersAndConstraints[0] ?? 'Immediate field action window.',
      resourceBudget: seed.stakeholdersAndConstraints[2] ?? 'Existing district/departmental resources.',
      affectedPopulation: seed.stakeholdersAndConstraints[3] ?? 'Local district citizens.',
      legalTrigger: seed.modelDebrief.constitutionalLegalBasis,
    },
    stakeholderPressures: seed.stakeholdersAndConstraints.map((c, idx) => ({
      stakeholder: `Stakeholder Group 0${idx + 1}`,
      demand: c,
      riskIfIgnored: 'Erodes citizen trust or breaches statutory mandate.',
    })),
  };

  const topicSnippet = options?.topicFocus
    ? `${options.primarySubject ?? 'UPSC Governance'} (${options.gsPaper ?? 'GS'}) — ${options.topicFocus}`
    : `Level ${clamped} Integrated Governance & Ethics Drill`;

  const shift = clamped % seed.options.length;
  const optionLabels = ['A', 'B', 'C', 'D'] as const;
  const rotatedOptions = seed.options.map((_, oi) => {
    const src = seed.options[(oi + shift) % seed.options.length];
    return {
      ...src,
      id: optionLabels[oi],
    };
  });

  return {
    caseId: `lvl-${clamped}-${seed.slug}`,
    caseCode: `CADRE CASE • LVL ${String(clamped).padStart(3, '0')}`,
    title: seed.title,
    officerRole: seed.officerRole,
    cadreBadge: seed.cadreBadge,
    difficulty: tierMeta.difficulty,
    difficultyTier: tierMeta.difficultyTier,
    tierComplexityBrief: tierMeta.tierComplexityBrief,
    districtSetting: seed.districtSetting,
    topicAlignmentNote: topicSnippet,
    scenario: seed.scenario,
    groundFacts: intel.groundFacts,
    coreDilemma: intel.coreDilemma,
    stakeholderPressures: intel.stakeholderPressures,
    stakeholdersAndConstraints: [...seed.stakeholdersAndConstraints],
    howToSolve: buildStepByStepHowToSolve(seed, intel, tierMeta),
    options: rotatedOptions,
    modelDebrief: seed.modelDebrief,
  };
}

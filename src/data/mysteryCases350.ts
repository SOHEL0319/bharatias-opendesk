export type MysteryDifficulty = 'Easy' | 'Moderate' | 'Hard';

export type CaseLadderTier = 'Foundation' | 'Intermediate' | 'Advanced' | 'Apex';

export type CaseUrgencyLevel = 'Standard Triage' | 'High Priority' | 'Critical Alert' | 'Multi-Agency Emergency';

export type MysteryDomain =
  | 'Ethics & Integrity'
  | 'Law & Crisis Command'
  | 'Disaster & Field Governance'
  | 'Policy & Public Finance';

export interface MysteryTimelineEvent {
  time: string;
  event: string;
}

export interface WitnessStatement {
  speaker: string;
  role: string;
  statement: string;
}

export interface MysteryEvidenceClue {
  id: string;
  label: string;
  category:
    | 'Bank / Audit Ledger Extract'
    | 'Call Detail / IP Metadata Summary'
    | 'Forensic / Stock Inspection Note'
    | 'Anonymous Tip Sheet';
  detail: string;
  isRedHerring: boolean;
  redHerringExplanation?: string;
}

export interface StructuredActionPlan {
  evidencePreservation: string;
  interAgencyCoordination: string;
  legalSections: string;
  citizenProtection: string;
  longTermSystemicFix: string;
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
  ladderTier: CaseLadderTier;
  urgencyLevel: CaseUrgencyLevel;
  domain: MysteryDomain;
  title: string;
  roleAssigned: string;
  districtContext: string;
  incidentWindow: string;
  incidentLocation: string;
  mysteryBrief: string;
  incidentTimeline: MysteryTimelineEvent[];
  witnessStatements: WitnessStatement[];
  evidenceClues: MysteryEvidenceClue[];
  coreCrimeSummary: string;
  coreDetectionKeywords: string[];
  redHerringSummary: string;
  redHerringTrapKeywords: string[];
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  legalFramework: string[];
  competingPressures: string[];
  actionPlan5Phase: StructuredActionPlan;
  modelSteps: string[];
  realWorldReveal: RealWorldReveal;
  options: string[];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

interface RealWorldInvestigationTemplate {
  ladderTier: CaseLadderTier;
  urgencyLevel: CaseUrgencyLevel;
  domain: MysteryDomain;
  roleAssigned: string;
  titleStem: string;
  incidentWindow: string;
  incidentLocation: string;
  briefPattern: (difficulty: MysteryDifficulty, unitCode: number) => string;
  incidentTimeline: MysteryTimelineEvent[];
  witnessStatements: WitnessStatement[];
  evidenceClues: MysteryEvidenceClue[];
  coreCrimeSummary: string;
  coreDetectionKeywords: string[];
  redHerringSummary: string;
  redHerringTrapKeywords: string[];
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  legalFramework: string[];
  competingPressures: string[];
  actionPlan5Phase: StructuredActionPlan;
  realWorldReveal: RealWorldReveal;
  options: [string, string, string, string];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

const INVESTIGATION_TEMPLATES: RealWorldInvestigationTemplate[] = [
  // CASE 01 — Foundation: Local PDS / Ration Diversion & Biometric Exclusion
  {
    ladderTier: 'Foundation',
    urgencyLevel: 'High Priority',
    domain: 'Ethics & Integrity',
    roleAssigned: 'Sub-Divisional Magistrate (SDM)',
    titleStem: 'Night-Window PDS Biometric Ration Diversion',
    incidentWindow: 'Quarterly Food Audit · Case Window 2017–2018',
    incidentLocation: 'Forest-Fringe Block, Eastern Mineral State',
    briefPattern: (diff, unit) =>
      `Grievance camps in three adjoining rural blocks complain that 380 BPL families received zero wheat and rice for two straight months. Dealers claim their ePOS biometric machines failed due to forest tower outages and point to printed portal "100% stock disbursed" summaries. ${
        diff === 'Hard'
          ? 'Meanwhile, one local political broker pushes an urgent memo blaming poor families for not seeding bank accounts in time and demands permanent deletion of 140 cards.'
          : 'However, physical godown sack counts remain strangely low despite villagers signing zero physical receipts.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: '02 Nov · 02:18', event: 'ePOS logs show 118 "biometric thumb approvals" stamped within 14 minutes.' },
      { time: '14 Nov · 11:00', event: 'Village women testify fair-price shutters were locked all week citing "zero grain".' },
      { time: '18 Nov · 16:30', event: 'Assistant Supply Clerk recommends striking 140 "inactive beneficiaries" off the portal.' },
    ],
    witnessStatements: [
      {
        speaker: 'Fair Price Dealer Representative',
        role: 'Accused Licensee',
        statement: 'Server connectivity only stabilizes after midnight; I kept shop open early morning and delivered every grain fairly.',
      },
      {
        speaker: 'Hamlet Women\'s Collective (18 Families)',
        role: 'Affected Beneficiaries',
        statement: 'Dealer scanned our thumbs thrice claiming "server error, come next week," printed nothing, and sold sacks to passing rice-mill trucks.',
      },
      {
        speaker: 'Block Technical Operator',
        role: 'IT Contractor',
        statement: 'Dealer asked me to enable manual offline-override tokens using old deceased pensioners\' ration IDs last month.',
      },
    ],
    evidenceClues: [
      {
        id: 'c1-ledger',
        label: 'ePOS Weight vs Godown Stock Register',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Portal billed 420 quintals disbursed (35 kg/family), yet weighbridge gate-pass shows two private rice-mill lorries leaving shop alley after dark.',
        isRedHerring: false,
      },
      {
        id: 'c1-meta',
        label: 'ePOS Transaction Timestamp Dump',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Transactions clustered at 02:15 AM from a single operator OTP override account rather than live daytime family fingerprints.',
        isRedHerring: false,
      },
      {
        id: 'c1-forensic',
        label: 'Physical Sack & Weighing Scale Check',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Electronic weighing bridge was calibrated 2.5 kg light per 50 kg sack, proving simultaneous quantity skimming + phantom billing.',
        isRedHerring: false,
      },
      {
        id: 'c1-tip',
        label: 'Broken Telecom Tower Complaint (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Unsigned note blames the telecom tower fire 25 km away for missing distributions—yet tower logs confirm normal 4G uptime during daytime shop hours.',
        isRedHerring: true,
        redHerringExplanation: 'Daytime 4G uptime was normal; dealers staged 02:15 AM offline overrides to fake distribution and siphon grain to private millers.',
      },
    ],
    coreCrimeSummary:
      'Dealers combined quantity skimming, deceptive multiple thumb-scans ("server failed" excuses), and 02:15 AM operator OTP overrides to siphon subsidised NFSA grain to commercial millers while blocking genuine poor families.',
    coreDetectionKeywords: ['diver', 'epos', '02:15', 'override', 'skimming', 'miller', 'lorr', 'grain', 'suspend', 'nfSa', 'ration', 'family', 'access'],
    redHerringSummary:
      'The telecom tower outage claim 25 km away was a deliberate smokescreen—tower uptime logs proved normal daytime connectivity.',
    redHerringTrapKeywords: ['tower', 'telecom outage', 'delete cards', 'cancel bpl'],
    hiddenClue:
      'Never cancel beneficiary ration cards when ePOS failures occur—audit daytime tower logs, private lorry exit passes, and operator OTP overrides instead.',
    stakeholders: ['BPL & Antyodaya Families', 'Fair Price Shop Dealers', 'District Supply Officer', 'Local Mill Owners'],
    constraints: ['Zero hunger/starvation interruption during inquiry', 'NFSA Sec 14 Grievance Redressal compliance', 'Preserve ePOS logs before dealer factory-resets terminal'],
    legalFramework: [
      'National Food Security Act (NFSA), 2013 (Zero Exclusion Mandate)',
      'Essential Commodities Act, 1955 (Sec 3 & 7 Hoarding / Diversion)',
      'Bharatiya Nyaya Sanhita (BNS) Cheating & Criminal Breach of Trust',
    ],
    competingPressures: [
      'Pressure to close audit quickly by deleting unseeded cards',
      'Threats of temporary shop strike by dealer guild during investigation',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Seize ePOS terminal memory logs, operator OTP audit trails, and nearby highway weighbridge lorry slips immediately under panchnama.',
      interAgencyCoordination: 'Form joint SDM + District Supply Officer + Legal Metrology + Police flying squad to inspect rice mills linked to night lorries.',
      legalSections: 'Invoke Essential Commodities Act Sec 3/7 for diversion and suspend tainted dealer licenses after statutory show-cause.',
      citizenProtection: 'Deploy mobile emergency PDS distribution and register manual food-grain delivery immediately—ban punitive Aadhaar deletion of genuine cards.',
      longTermSystemicFix: 'Mandate live e-weighing scale API sync with SMS/voice quantity confirmation and offline assisted exemption rules under NFSA.',
    },
    realWorldReveal: {
      realWorldTitle: 'PDS Biometric Exclusion & Quantity Diversion Crisis (Jharkhand / NFSA Probes)',
      solvedBy: 'NFSA Grievance Audits, State Supply Inquiries & Judicial Right-to-Food Interventions',
      whatActuallyHappened:
        'Investigations across Jharkhand and rural PDS belts exposed how rigid "No Biometric, No Ration" rules masked two distinct failures: genuine poor households excluded by connectivity/Aadhaar glitches, and dealers exploiting failed authentication logs to practice quantity fraud and siphon grain illegally.',
      newsArticle: {
        headline: 'Balancing corruption and exclusion: Incorporating Aadhaar into PDS',
        source: 'Ideas for India (I4I)',
        date: 'Policy Research Dossier',
        url: 'https://www.ideasforindia.in/topics/poverty-inequality/balancing-corruption-and-exclusion-a-response',
        excerpt: 'Empirical evaluation of Aadhaar-based biometric authentication in Jharkhand PDS highlighting both beneficiary exclusion risks and persistent quantity skimming by dealers.',
      },
    },
    options: [
      'Delete unseeded cards immediately and accept tower outage claims.',
      'Freeze ePOS logs & weighbridge slips, suspend complicit dealers under EC Act, deploy emergency grain vans for families, and prosecute millers.',
      'Fine beneficiaries for failed thumb scans.',
      'Wait six months until annual license renewal.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Isolating dealer quantity fraud while protecting genuine households\' right to food enforces both integrity and constitutional compassion.',
    upscEthicalPrinciple: '2nd ARC Probity & Article 21 Right to Food: Protect beneficiaries first while surgically prosecuting supply diversion.',
  },

  // CASE 02 — Foundation: Fake Land-Mutation Registry & Ultra-Vires Transfer
  {
    ladderTier: 'Foundation',
    urgencyLevel: 'High Priority',
    domain: 'Ethics & Integrity',
    roleAssigned: 'Director General of Land Consolidation & Registration',
    titleStem: 'Ultra-Vires Urban-Fringe Land Mutation Mystery',
    incidentWindow: 'Revenue Records Audit · October 2012',
    incidentLocation: 'Rapidly Expanding Metropolitan Fringe, Northern Plains',
    briefPattern: (diff, unit) =>
      `A 3.5-acre agricultural parcel notified out of consolidation decades ago suddenly acquires a commercial land-use conversion and sells for Rs 58 crore inside three months—sanctioned through a rare fast-track "mutation order" signed by an Assistant Consolidation Officer instead of the Sub-Registrar. ${
        diff === 'Hard'
          ? 'Hours after ordering a 4-district mutation probe, you receive an abrupt evening transfer order with strict instructions to vacate office before dawn.'
          : 'Registry clerks claim the mutation was merely a clerical routine update already sealed on paper.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01', event: 'Consolidation inspection spots Rs 58 Cr urban-fringe title transfer cleared outside regular tehsil registry.' },
      { time: 'Day 06', event: 'Check of circle notification archive confirms village ceased consolidation operations years earlier.' },
      { time: 'Day 11', event: 'Abrupt transfer order arrives within hours of expanding audit across four growth districts.' },
    ],
    witnessStatements: [
      {
        speaker: 'Assistant Consolidation Officer',
        role: 'Signing Official',
        statement: 'I passed the mutation under verbal urgency instructions believing it helped speedy rural housing.',
      },
      {
        speaker: 'Tehsil Kanungo (Record Keeper)',
        role: 'Revenue Witness',
        statement: 'The original village jamabandi register was still locked in the Sub-Registrar room; we were ordered to bypass standard public objection notices.',
      },
      {
        speaker: 'Corporate Buyer Representative',
        role: 'Real-Estate Transferee',
        statement: 'We paid valid cheque consideration and obtained state CLU permits cleanly; any technical irregularity belongs solely to clerks.',
      },
    ],
    evidenceClues: [
      {
        id: 'c2-ledger',
        label: 'Bank Consideration & Stamp Duty Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Cheque transfer timing coincided with unusual unsecured inter-corporate advances prior to official zoning change announcement.',
        isRedHerring: false,
      },
      {
        id: 'c2-meta',
        label: 'Portal Timestamp & E-Dharani Log',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Digital mutation upload skipped mandatory 15-day public proclamation window by resetting workflow batch date.',
        isRedHerring: false,
      },
      {
        id: 'c2-forensic',
        label: '1984 Gazette Notification Copy',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Confirms Assistant Consolidation Officer lacked statutory jurisdiction once village consolidation stood closed.',
        isRedHerring: false,
      },
      {
        id: 'c2-tip',
        label: 'Spelling-Mismatch Partition Petition (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Points to a minor spelling typo in an adjacent 1978 ancestral heir\'s surname—an irrelevant clerical typo with zero legal effect on title validity.',
        isRedHerring: true,
        redHerringExplanation: 'A minor 1978 surname typo is harmless; the true fatal illegality is lack of statutory jurisdiction (ultra vires) and skipped mandatory public notice.',
      },
    ],
    coreCrimeSummary:
      'An Assistant Consolidation Officer acted ultra vires without statutory jurisdiction and skipped mandatory public proclamation to sanitize an overnight commercial land-deal flip worth Rs 58 crore.',
    coreDetectionKeywords: ['jurisdiction', 'ultra vires', 'consolidation', 'mutation', 'cancel', 'speaking order', 'notice', 'registration', 'transfer'],
    redHerringSummary:
      'The minor 1978 surname spelling typo was a distraction from the substantive jurisdictional illegality and bypassed public-notice rule.',
    redHerringTrapKeywords: ['spelling typo', '1978 typo', 'surname error'],
    hiddenClue:
      'Before formal relieving, a sitting statutory officer retains legal duty to cancel an ultra-vires mutation via an objective reasoned speaking order.',
    stakeholders: ['State Revenue & Small Farmers', 'Quasi-Judicial Registry Office', 'Corporate Developers', 'High Court Vigilance'],
    constraints: ['Reasoned speaking order must survive judicial review', 'Prevent punitive personal rhetoric before handover', 'Protect digitized jamabandi records from tampering'],
    legalFramework: [
      'State Consolidation of Holdings Act (Jurisdictional Limits)',
      'Registration Act, 1908 (Sections 34–35 Title Inquiry)',
      'Administrative Law Doctrine of Ultra Vires & Natural Justice',
    ],
    competingPressures: [
      'Abrupt punitive transfer pressure',
      'Threats of corporate litigation claiming bona-fide purchaser defence',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Freeze original mutation file, gazette notification pages, and portal batch logs in sealed custody prior to charge handover.',
      interAgencyCoordination: 'Refer suspicious inter-corporate advances and CLU timing to Town & Country Planning, Vigilance, and Income Tax wings.',
      legalSections: 'Pass an objective quasi-judicial speaking order setting aside the ultra-vires mutation under Consolidation Act with clear statutory appeal path.',
      citizenProtection: 'Restore 15-day public village proclamation safeguards so small agrarian owners aren\'t dispossessed via silent entries.',
      longTermSystemicFix: 'Lock jurisdictional permissions directly in state e-registration software so closed-consolidation villages cannot accept legacy mutations.',
    },
    realWorldReveal: {
      realWorldTitle: 'Shikohpur Land Mutation Cancellation & 34-Year Whistleblowing Service',
      solvedBy: 'Ashok Khemka (IAS, 1991 Batch) — DG Consolidation & Land Holdings, Haryana',
      whatActuallyHappened:
        'Hours before handing over charge in Oct 2012, Ashok Khemka passed a reasoned order setting aside the Shikohpur land mutation for lack of statutory competence and ordered a multi-district probe. Despite facing 57 career transfers, courts upheld his empanelment rights before his 2025 retirement.',
      newsArticle: {
        headline: 'Ashok Khemka — Haryana Land Consolidation & Mutation Cancellation Case',
        source: 'Wikipedia · Public Administration Dossier',
        date: '2012–2025 Case Archive',
        url: 'https://en.wikipedia.org/wiki/Ashok_Khemka',
        excerpt: 'Documented archive of Haryana IAS officer Ashok Khemka setting aside the Shikohpur land-deal mutation on grounds of statutory incompetence prior to charge handover.',
      },
    },
    options: [
      'Leave the illegal mutation untouched due to transfer orders.',
      'Freeze mutation logs, pass an objective ultra-vires cancellation speaking order backed by gazette jurisdiction, and hand over charge cleanly.',
      'Leak unverified files to the media instead of passing a legal order.',
      'Focus solely on correcting the 1978 surname spelling.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Quasi-judicial fortitude anchored strictly in statutory jurisdiction protects land sanctity regardless of administrative turbulence.',
    upscEthicalPrinciple: 'Integrity & Statutory Duty (Nishkama Karma): Execute lawful authority cleanly until the final minute of lawful charge.',
  },

  // CASE 03 — Foundation: Forged Welfare / MGNREGS Muster Rolls
  {
    ladderTier: 'Foundation',
    urgencyLevel: 'Standard Triage',
    domain: 'Ethics & Integrity',
    roleAssigned: 'District Social Audit & Grievance Officer',
    titleStem: 'Phantom Muster Rolls & Forged Beneficiary Wage Lists',
    incidentWindow: 'Social Audit Cycle · Kot Kirana Model (1994–1996)',
    incidentLocation: 'Semi-Arid Rural Development Block, Western India',
    briefPattern: (diff, unit) =>
      `Rural daily-wage workers allege they received less than half the statutory minimum wage for building village check-dams and school rooms. Yet Panchayat cash books carry full signed thumb impressions claiming 100% completion. When workers demand copies of bills, block clerks stamp requests "Confidential under Official Secrets Act." ${
        diff === 'Hard'
          ? 'Village contractors intimidate audit volunteers and shut the Panchayat hall on hearing morning while unpaid families sit in peaceful dharna.'
          : 'You are tasked with reconciling paper records against physical ground reality.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01', event: 'Workers submit wage shortfall petition; block office cites Official Secrets Act to withhold copies.' },
      { time: 'Day 05', event: 'Independent verification obtains photocopied muster rolls listing 92 full-wage recipients.' },
      { time: 'Day 10', event: 'Open-air village assembly convenes to verify names, work measurement, and cement vouchers publicly.' },
    ],
    witnessStatements: [
      {
        speaker: 'Block Engineer & Sarpanch',
        role: 'Implementing Officials',
        statement: 'Every check-dam was built to full height and workers preferred cash advances rather than signing weekly sheets cleanly.',
      },
      {
        speaker: 'Migrant Construction Couple',
        role: 'Listed Muster Beneficiaries',
        statement: 'Our names are marked "14 days present in June," but we were working brick-kilns 300 km away all summer and never got one rupee.',
      },
      {
        speaker: 'Post Office Branch Postmaster',
        role: 'Records Witness',
        statement: 'Withdrawals from five wage accounts occurred in a single afternoon by one local contractor holding blank passbooks.',
      },
    ],
    evidenceClues: [
      {
        id: 'c3-ledger',
        label: 'Material Supplier Bank & GST Voucher',
        category: 'Bank / Audit Ledger Extract',
        detail: '240 cement bags billed to an unregistered hardware shack that actually sells tea and bicycle tyres.',
        isRedHerring: false,
      },
      {
        id: 'c3-meta',
        label: 'Thumbprint Batch Pattern Analysis',
        category: 'Call Detail / IP Metadata Summary',
        detail: '27 distinct "worker thumbprints" on May muster sheets share identical ridge smudges—forged from two persons.',
        isRedHerring: false,
      },
      {
        id: 'c3-forensic',
        label: 'Physical Culvert Measurement',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Measured stone masonry equals only 35% of the billed volume; two listed school classrooms exist only as foundations.',
        isRedHerring: false,
      },
      {
        id: 'c3-tip',
        label: 'Late Rainfall Soil Erosion Note (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Claims flash floods washed away the completed school roof & stones—even though dry weather station logs show zero rain during that quarter.',
        isRedHerring: true,
        redHerringExplanation: 'Weather logs confirm zero rainfall; fake weather loss cannot explain forged twin thumbprints or tea-stall cement bills.',
      },
    ],
    coreCrimeSummary:
      'Local officials & contractors embezzled public wages using ghost/migrant names, duplicated forged thumbprints, fake cement vouchers from a tea stall, and Official Secrets Act stonewalling.',
    coreDetectionKeywords: ['muster roll', 'jan sunwai', 'social audit', 'ghost', 'thumbprint', 'tea', 'cement', 'transparency', 'rti', 'wage', 'recover'],
    redHerringSummary:
      'The claim that flash floods washed away structures was disproved by dry quarterly rainfall logs and fake cement vendor receipts.',
    redHerringTrapKeywords: ['flash flood', 'rain washed', 'weather damaged'],
    hiddenClue:
      'Publicly reading certified copies of muster rolls and bills aloud at the exact village work site (Jan Sunwai) immediately exposes ghost names.',
    stakeholders: ['Rural Wage Labourers', 'Gram Sabha Elders', 'Block Engineers & Clerks', 'District Vigilance Audit Team'],
    constraints: ['Protect village witnesses from contractor intimidation', 'Refuse illegal misuse of Official Secrets Act on development bills', 'Ensure back-wage disbursement quickly'],
    legalFramework: [
      'Article 19(1)(a) & Right to Information Act Sec 4 Proactive Disclosure',
      'Minimum Wages Act, 1948 & MGNREGA Social Audit Rules',
      'BNS Forgery of Valuable Security & Embezzlement',
    ],
    competingPressures: [
      'Administrative reluctance to expose block-level forgery publicly',
      'Coordinated contractor boycotts seeking quiet settlement without recovery',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Seize original muster rolls, post-office passbook withdrawal slips, and forged cement bills; photograph unfinished foundation sites.',
      interAgencyCoordination: 'Partner District Audit Cell, Police Economic Wing, and Postal Inspectors to trace passbook capture & duplicate thumbprints.',
      legalSections: 'Reject Official Secrets Act excuses; file criminal forgery & misappropriation charges plus departmental recovery against culpable officials.',
      citizenProtection: 'Convene neutral Police-protected Jan Sunwai readings; disburse verified back wages directly into workers\' verified accounts.',
      longTermSystemicFix: 'Mandate Panchayat wall-painted work ledgers, open citizen bill inspection 15 days pre-audit, and geo-tagged work stages.',
    },
    realWorldReveal: {
      realWorldTitle: 'Kot Kirana & Beawar Jan Sunwais — Birth of India\'s RTI Act 2005',
      solvedBy: 'Aruna Roy (former IAS), Nikhil Dey, Shankar Singh & MKSS',
      whatActuallyHappened:
        'Resigning from the IAS, Aruna Roy and MKSS conducted rural Jan Sunwais starting in Kot Kirana (1994) and a 44-day dharna in Beawar (1996) reading muster rolls publicly—"Hamara Paisa, Hamara Hisab"—exposing forged wages and catalyzing India\'s Right to Information Act, 2005.',
      newsArticle: {
        headline: 'Right to Information Act, 2005 & MKSS Jan Sunwai Origins',
        source: 'Wikipedia · Legislative & Governance Archive',
        date: '1994–2005 Transparency Record',
        url: 'https://en.wikipedia.org/wiki/Right_to_Information_Act,_2005',
        excerpt: 'Open public-interest overview of how rural Rajasthan Jan Sunwai hearings against muster-roll forgery catalyzed India\'s Right to Information Act, 2005.',
      },
    },
    options: [
      'Uphold secrecy under the Official Secrets Act to preserve department image.',
      'Hold open-air Jan Sunwai social audits with police protection, expose ghost names/fake bills, recover misappropriated funds, and pay unpaid labourers.',
      'Write off structures as monsoon flood losses.',
      'Halt all rural employment works indefinitely.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Proactive public disclosure and community social audits dismantle phantom welfare rolls permanently.',
    upscEthicalPrinciple: 'Transparency & Social Accountability: Public money belongs under the direct audit of citizens.',
  },

  // CASE 04 — Intermediate: Shell-Company Highway Cartel & Bribery Trail
  {
    ladderTier: 'Intermediate',
    urgencyLevel: 'High Priority',
    domain: 'Policy & Public Finance',
    roleAssigned: 'Project Director (Highways & Procurement Vigilance)',
    titleStem: 'Split-Tender Shell Cartel & Sub-Contracting Fraud',
    incidentWindow: 'National Corridor Construction · 2002–2003 / GFR Audit',
    incidentLocation: 'Four-Lane Highway Package & Regional Works Belt',
    briefPattern: (diff, unit) =>
      `Reviewing Rs 180 crore highway packages and adjacent district road tenders, you spot six separate variation contracts priced just below e-tender limits alongside prime highway stretches quietly sub-contracted to unlicensed firms. Fresh asphalt develops severe potholes within 30 days despite clean lab sign-offs. ${
        diff === 'Hard'
          ? 'An anonymous engineering whistleblower attached his identity sheet separately asking for strict protection, yet open ministry files risk leaking his name to syndicate contractors.'
          : 'Contractors claim cost escalations reflect sudden quarry stone shortages.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 02', event: 'Field inspection finds crushed-stone sub-base failing load tests behind valid payment certificates.' },
      { time: 'Day 07', event: 'Financial registry shows three winning firms share identical registered phone & bank signatory.' },
      { time: 'Day 12', event: 'Whistleblowing engineer flags systematic kickbacks and requests sealed identity anonymity.' },
    ],
    witnessStatements: [
      {
        speaker: 'Prime EPC Contractor Director',
        role: 'Tender Awardee',
        statement: 'We deployed Tier-1 equipment; minor surface patches came only from unseasonably heavy agricultural tractors.',
      },
      {
        speaker: 'Junior Quality Lab Technician',
        role: 'Site Witness',
        statement: 'Retiring Executive Engineer pressured me to swap core cylinders from a stronger neighbouring batch before uploading test reports.',
      },
      {
        speaker: 'Toll-Plaza Fleet Manager',
        role: 'Independent Witness',
        statement: 'Tippers hauling materials on that stretch belong to an unlisted local political contractor, never the prime national bidder.',
      },
    ],
    evidenceClues: [
      {
        id: 'c4-ledger',
        label: 'Bank Signatory & Shell GST Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Three supposedly competing bidders transferred Rs 4.2 Cr within 48 hours to a single non-operational "consultancy" entity.',
        isRedHerring: false,
      },
      {
        id: 'c4-meta',
        label: 'E-Procurement Bid Submission IP Log',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'All three "independent competing bids" were uploaded from the exact same cybercafe/office static IP inside 19 minutes.',
        isRedHerring: false,
      },
      {
        id: 'c4-forensic',
        label: 'Blind Bitumen Core-Cut Lab Note',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Independent IIT/CRRI core extraction shows 28% deficit bitumen binder content and zero geotextile layer.',
        isRedHerring: false,
      },
      {
        id: 'c4-tip',
        label: 'Quarry Diesel Price Hike Circular (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Blames minor regional diesel-price adjustment for cost spikes—even though fixed-price EPC clauses absorbed minor fuel variance and never permitted skipping bitumen thickness.',
        isRedHerring: true,
        redHerringExplanation: 'Diesel price variance cannot explain collusive same-IP bidding, swapped lab samples, or illegal sub-contracting.',
      },
    ],
    coreCrimeSummary:
      'Bid-rigging cartel uploaded three "competing" tenders from one IP, laundered funds via shell consultancy accounts, illegally sub-contracted work, and swapped lab cores with insider collusion.',
    coreDetectionKeywords: ['same ip', 'shell', 'sub-contract', 'core', 'bitumen', 'whistleblower', 'pidpi', 'cvc', 'freeze', 'gfr', 'cartel'],
    redHerringSummary:
      'The diesel price variance memo was a red herring—core-thickness failure and identical-IP bid rigging prove deliberate procurement fraud.',
    redHerringTrapKeywords: ['diesel price', 'fuel hike'],
    hiddenClue:
      'Protect whistleblower identity strictly via sealed PIDPI/CVC channels—never forward names down to accused project offices—while freezing payments via blind CRRI core testing.',
    stakeholders: ['Commuters & Taxpayers', 'Honest Site Engineers', 'CVC / CBI Vigilance', 'Prime EPC Bidders'],
    constraints: ['Zero leakage of whistleblower identity', 'Prevent overlay paving from concealing defective cores', 'Ensure safe highway completion at contractor cost'],
    legalFramework: [
      'General Financial Rules (GFR 2017) Anti-Bid Rigging & Split-Tender Bar',
      'Public Interest Disclosure (PIDPI) / Whistle Blowers Protection Safeguards',
      'Prevention of Corruption Act, 1988 & Competition Act Cartel Provisions',
    ],
    competingPressures: [
      'Senior pressure to disburse bills before financial-year budget lapse',
      'Organized intimidation threats against quality-control staff',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Conduct blind video-recorded CRRI/IIT core drilling and preserve sealed e-procurement IP logs & GST/bank trails before overlay.',
      interAgencyCoordination: 'Transmit sealed PIDPI file directly to CVC/CBI and Income Tax/ED for shell-consultancy money-trail tracing.',
      legalSections: 'Invoke GFR blacklisting after show-cause, PC Act against colluding engineers, and Competition Act bid-rigging provisions.',
      citizenProtection: 'Place physical/posting security shield around whistleblowing technician & engineers; seal defective lanes safely pending reconstruction.',
      longTermSystemicFix: 'Enforce automated e-procurement duplicate-IP alerts, mandatory beneficial-owner disclosure, and Aadhaar/QR-tagged lab cores.',
    },
    realWorldReveal: {
      realWorldTitle: 'Golden Quadrilateral Corruption Exposure & CBI Vindication',
      solvedBy: 'Satyendra Dubey (IES Officer) & Central Bureau of Investigation (CBI)',
      whatActuallyHappened:
        'NHAI Project Director Satyendra Dubey exposed illegal sub-contracting and sub-standard highway loot on the Golden Quadrilateral in a letter requesting strict confidentiality. His identity tragically leaked down official channels leading to his 2003 murder; CBI later confirmed his allegations completely, catalyzing India\'s PIDPI whistleblower protection regime.',
      newsArticle: {
        headline: 'Satyendra Dubey — NHAI Golden Quadrilateral Whistleblower Case',
        source: 'Wikipedia · Anti-Corruption Public Archive',
        date: '2002–2010 Judicial Record',
        url: 'https://en.wikipedia.org/wiki/Satyendra_Dubey',
        excerpt: 'Comprehensive record of IES officer Satyendra Dubey\'s Golden Quadrilateral procurement-fraud disclosure, CBI corroboration, and PIDPI whistleblower reforms.',
      },
    },
    options: [
      'Forward the whistleblower\'s unredacted letter down to the project office.',
      'Freeze payments, seal same-IP bid logs & blind lab cores, escalate confidentially under PIDPI to CVC/CBI, shield engineers, and blacklist cartels.',
      'Approve diesel escalation payments quietly.',
      'Repave over faulty stretches immediately.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Forensic IP/core evidence plus ironclad PIDPI anonymity stops highway loot without exposing honest whistleblowers to mortal danger.',
    upscEthicalPrinciple: 'Duty of Care & Financial Probity: Never sacrifice ethical whistleblowers on the altar of bureaucratic carelessness.',
  },

  // CASE 05 — Intermediate: Phishing / APK & UPI Mule-Account Cyber Syndicate
  {
    ladderTier: 'Intermediate',
    urgencyLevel: 'Critical Alert',
    domain: 'Law & Crisis Command',
    roleAssigned: 'Superintendent of Police (Cyber & Economic Offences)',
    titleStem: 'Malicious APK Phishing & Rural UPI Mule-Account Ring',
    incidentWindow: 'Cyber Financial Crackdown · 2023–2024',
    incidentLocation: 'Forested Rail-Belt Cluster & Inter-State Banking Corridors',
    briefPattern: (diff, unit) =>
      `Over 140 elderly pensioners and small traders across four states report empty bank accounts within minutes of receiving fake "KYC Update / Electricity Disconnection" SMS messages containing Android APK links. Victim complaints spike on Helpline 1930, but local bank branches say KYC papers look formally signed by innocent rural daily-wagers. ${
        diff === 'Hard'
          ? 'Masterminds swap SIM boxes rapidly across border villages while funds vanish within 9 minutes through 45 linked Layer-2 UPI mule accounts and POS gold purchases.'
          : 'Junior officers debate seizing elderly mule holders\' cows/lands without tracing the central APK server operators.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01 · 10:15', event: 'NCRP Helpline 1930 flags Rs 1.8 Cr siphoned across 92 victims using cloned bank-support APKs.' },
      { time: 'Day 03 · 14:40', event: 'Layer-1 mule account holders turn out to be villagers tricked with Rs 1,500 "welfare KYC" bribes.' },
      { time: 'Day 06 · 04:30', event: 'Pre-dawn multi-state Samanvay cyber raid zeroes in on rural forest hideout with SIM-box cluster.' },
    ],
    witnessStatements: [
      {
        speaker: 'Daily-Wage Villager (Mule Account Holder)',
        role: 'Layer-1 KYC Witness',
        statement: 'An agent paid me Rs 1,500 promising a government housing subsidy if I opened a fresh Jan Dhan SIM+bank kit and handed him the ATM PIN.',
      },
      {
        speaker: 'Retired Teacher (Victim)',
        role: 'Complainant',
        statement: 'I clicked "E-BillUpdate.apk" after receiving a threatening disconnection call; my phone screen froze while 6 OTPs auto-forwarded silently.',
      },
      {
        speaker: 'Local Mobile Recharge Kiosk Owner',
        role: 'Suspect Intermediary',
        statement: 'I only activated 60 bulk SIMs for travelling telecom promoters; I don\'t know what calls they made afterwards.',
      },
    ],
    evidenceClues: [
      {
        id: 'c5-ledger',
        label: 'NPCI / Bank Layer-1 to Layer-3 Money Trail',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Stolen rupees hopped cleanly across 18 mule UPI handles into 3 bullion merchant accounts and ATM cash-out points inside 11 minutes.',
        isRedHerring: false,
      },
      {
        id: 'c5-meta',
        label: 'IMEI Tower Dump & Command-Server Telemetry',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'A single stolen IMEI swapped 38 fake-KYC SIMs inside one 3-acre forest ridge; malicious APK routed SMS intercepts directly to Telegram bot API.',
        isRedHerring: false,
      },
      {
        id: 'c5-forensic',
        label: 'Decompiled APK Permission Analysis',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Fake app requested READ_SMS + RECEIVE_SMS silently mirroring banking OTPs without user knowledge.',
        isRedHerring: false,
      },
      {
        id: 'c5-tip',
        label: 'Rival Bank Branch Rumour (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Claims a regional cooperative bank ATM skimmer infected all victims—yet victims never used ATMs and held zero cards at that bank.',
        isRedHerring: true,
        redHerringExplanation: 'Zero victims touched that ATM; the vector was SMS malicious APK interception + rural mule SIM recruitment.',
      },
    ],
    coreCrimeSummary:
      'An organized cyber syndicate used malicious SMS-stealing APK apps to hijack OTPs, funneled stolen cash rapidly across recruited rural Layer-1/2 mule accounts to bullion/cash outlets, and used fake-KYC bulk SIM kiosks.',
    coreDetectionKeywords: ['apk', 'mule', '1930', 'ncrp', 'samanvay', 'sim', 'pmla', 'ed', 'imei', 'freeze', 'layer', 'kyc'],
    redHerringSummary:
      'The cooperative bank ATM skimmer tip was false—forensic analysis proved malware APK SMS-forwarding caused the breaches.',
    redHerringTrapKeywords: ['atm skimmer', 'cooperative bank atm'],
    hiddenClue:
      'Golden-hour 1930/NCRP freeze stops Layer-2 drain immediately, while IMEI-tower correlation + Samanvay portal exposes kingpins rather than scapegoating illiterate villagers.',
    stakeholders: ['Defrauded Pensioners & Citizens', 'Coerced Rural Mule-Account Youth', 'I4C / Samanvay & State Cyber Units', 'Banks & Telecom Agents'],
    constraints: ['Minutes matter—funds layer out in < 15 minutes', 'Distinguish ignorant rural KYC dupes from master handlers', 'Preserve encrypted Telegram/APK server artifacts lawfully'],
    legalFramework: [
      'Information Technology Act, 2000 (Sec 66C Identity Theft & 66D Cheating by Personation)',
      'Prevention of Money Laundering Act (PMLA) Asset Attachment for Cyber Proceeds',
      'Bharatiya Nagarik Suraksha Sanhita (BNSS Sec 106/94 Bank Freeze & Digital Seizure)',
    ],
    competingPressures: [
      'Victims demanding instant refunds ahead of judicial recovery',
      'Inter-state jurisdictional friction across bank & telecom headquarters',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Trigger instant NCRP/1930 Layer-1 to Layer-3 lien-freeze, image seized phones using write-blockers, and preserve APK hashes + Telegram bot logs.',
      interAgencyCoordination: 'Sync State Cyber Cell with MHA I4C Samanvay, RBI/NPCI fraud desk, Telecom DoT (Sanchar Saathi SIM-block), and ED for PMLA asset attachment.',
      legalSections: 'Charge handlers & complicit POS/telecom kiosk agents under IT Act Sec 66C/66D, BNS organized cheating, and PMLA proceeds confiscation.',
      citizenProtection: 'Expedite BNSS court refund release of frozen balances to defrauded pensioners while enrolling tricked rural youth as prosecution witnesses rather than scapegoats.',
      longTermSystemicFix: 'Enforce strict biometric POS SIM caps, real-time velocity alerts on dormant Jan Dhan mule spikes, and rural cyber-hygiene campaigns.',
    },
    realWorldReveal: {
      realWorldTitle: 'Jamtara Cyber-Phishing & PMLA Mule-Money Laundering Convictions',
      solvedBy: 'Jharkhand Police, Multi-State Cyber Teams, I4C (Samanvay) & Enforcement Directorate',
      whatActuallyHappened:
        'Using NCRP/Samanvay digital trails and multi-state raids, police and the ED dismantled major Jamtara-belt vishing, malicious APK, and mule-account laundering syndicates—attaching proceeds under PMLA and winning landmark court convictions for cyber-fraud money laundering.',
      newsArticle: {
        headline: 'MHA I4C Joint Cyber Coordination Teams (JCCT Jamtara) & Pratibimb Crackdown',
        source: 'Press Information Bureau (PIB · Govt. of India)',
        date: 'Official MHA Release',
        url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=1992949',
        excerpt: 'Official Government of India briefing on I4C Joint Cyber Coordination Teams (Jamtara), geospatial Pratibimb tracking, NCRP 1930 freezes, and mule-account enforcement.',
      },
    },
    options: [
      'Arrest only village Jan Dhan farmers and close the file.',
      'Trigger 1930 multi-layer bank freezes, correlate IMEI/APK command bots via I4C Samanvay, prosecute telecom/handlers under IT Act & PMLA, and protect scammed citizens.',
      'Raid only the unrelated cooperative ATM kiosk.',
      'Instruct victims to recover funds privately.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Golden-hour financial lien freezing plus multi-agency IMEI-to-PMLA asset tracing cripples both infrastructure and kingpins.',
    upscEthicalPrinciple: 'Proportional Justice & Technological Vigilance: Trace master syndicates cleanly instead of criminalizing poor pawns.',
  },

  // CASE 06 — Intermediate: Leaked Exam-Paper Logistics & Forensic Custody Break
  {
    ladderTier: 'Intermediate',
    urgencyLevel: 'Critical Alert',
    domain: 'Policy & Public Finance',
    roleAssigned: 'Special Investigation Officer (Examinations & Cyber Forensics)',
    titleStem: 'High-Stakes Competitive Exam Paper Custody Breach',
    incidentWindow: 'Public Exam Integrity Inquiry · 2018 / 2024 Pattern',
    incidentLocation: 'Multi-Centre Transit Vault & University Examination Grid',
    briefPattern: (diff, unit) =>
      `Three hours after a national competitive entrance exam concludes, identical high-resolution images of Booklets Set-Q appear on encrypted channels, while hundreds of thousands of honest aspirants protest nationwide. An anonymous tip blames a regional university printing press, yet trunk seals inside that press remain factory-intact. ${
        diff === 'Hard'
          ? 'Meanwhile, burnt question-paper remnants recovered from a safe-house hostel carry unique centre serial codes tracing back to a mid-route courier vault break and an insiders\' secret hotel coaching briefing.'
          : 'You must pinpoint the exact custody breach and protect honest candidates without blind chaos.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'T-12 Hrs', event: 'Secret "solver safe-house" conducts overnight rote drill using pre-leaked paper pages.' },
      { time: 'Exam Day 09:40', event: 'Custodian opens sealed bank-vault trunks at designated centres; one regional transit trunk arrives 45 mins late.' },
      { time: 'Exam Day 17:00', event: 'Encrypted WhatsApp/Telegram screenshots trigger emergency national cyber inquiry.' },
    ],
    witnessStatements: [
      {
        speaker: 'State Printing Press Security Officer',
        role: 'Custody Witness',
        statement: 'Our press runs 24/7 CCTV and biometric lockers; every box left sealed directly in GPS courier vans.',
      },
      {
        speaker: 'Hostel Watchman (Safe-House Raid)',
        role: 'Key Witness',
        statement: 'Twenty-five students arrived by bus at 11 PM; an armed handler confiscated their phones and burnt printed sheets in a bucket at 07:30 AM.',
      },
      {
        speaker: 'Bank Strongroom Clerk',
        role: 'Transit Witness',
        statement: 'A regional private courier representative arrived unaccompanied requesting quick access citing broken trunk strap repairs.',
      },
    ],
    evidenceClues: [
      {
        id: 'c6-ledger',
        label: 'Solver Gang UPI & Coaching Escrow Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Post-dated cheques (Rs 30–40 lakh/candidate) and coaching middlemen escrow trails match the exact 25 hostel attendees.',
        isRedHerring: false,
      },
      {
        id: 'c6-meta',
        label: 'EXIF Photo Timestamp & Telegram Forward Chain',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'First photo uploaded at 07:12 AM—seven hours before exam afternoon leak—tagged with a deleted private phone IMEI.',
        isRedHerring: false,
      },
      {
        id: 'c6-forensic',
        label: 'Burnt Booklet Serial Fragment Match',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Charred paper corner barcode #419-JK matches a specific regional school transit trunk—NOT the central printing press.',
        isRedHerring: false,
      },
      {
        id: 'c6-tip',
        label: 'Social Media "Post-Exam Viral Video" Lead (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Claims a student filmed the paper from an exam hall toilet at 15:30 PM—hours AFTER EXIF evidence proves the 07:12 AM pre-exam leak.',
        isRedHerring: true,
        redHerringExplanation: 'A 15:30 PM hall clip cannot cause a 07:12 AM leak; the real breach occurred overnight inside the regional transit trunk chain.',
      },
    ],
    coreCrimeSummary:
      'Insiders compromised the regional trunk transit vault (proven by charred centre barcode #419-JK) to photograph booklets before 07:12 AM for paid coaching safe-houses.',
    coreDetectionKeywords: ['barcode', 'serial', 'transit', 'trunk', '07:12', 'exif', 'safe-house', 'charred', 'courier', 'cbi', 'public examinations act'],
    redHerringSummary:
      'The 15:30 PM exam-hall video and printing-press blame were red herrings—EXIF timestamps (07:12 AM) and trunk serial barcodes exposed the mid-route custody breach.',
    redHerringTrapKeywords: ['printing press', '15:30 toilet video'],
    hiddenClue:
      'Correlate charred booklet barcodes + pre-exam EXIF timestamps to separate pre-exam systemic breaches from post-exam social-media noise.',
    stakeholders: ['Lakhs of Honest Aspirants', 'Testing Agency / Exam Board', 'State Police & CBI Cyber Labs', 'Middlemen & Solver Nexus'],
    constraints: ['Protect legitimate candidates\' career timeline fairly', 'Preserve charred physical + deleted mobile artifacts admissibly', 'Contain nationwide panic through verified updates'],
    legalFramework: [
      'Public Examinations (Prevention of Unfair Means) Act, 2024',
      'Indian Evidence Act / BSA Digital Electronic Admissibility (Sec 63)',
      'BNS Criminal Conspiracy & Breach of Public Trust',
    ],
    competingPressures: [
      'Conflicting demands between immediate total cancellation vs surgical center-wise containment',
      'Urgent need to rebuild public exam credibility transparently',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Seal charred paper fragments for FSL serial authentication, forensically clone seized mobile devices for deleted chats/EXIF, and impound trunk GPS logs.',
      interAgencyCoordination: 'Hand nationwide solver/transit-nexus probe to CBI Cyber Forensics + Enforcement Directorate while auditing vendor SOPs with expert tech panel.',
      legalSections: 'Invoke Public Examinations (Prevention of Unfair Means) Act, 2024 (up to 10-yr imprisonment/Rs 1 Cr fine) + BSA electronic certificates.',
      citizenProtection: 'Determine transparently whether breach remained localized or systemic before ordering calibrated re-tests/disqualifications so honest youth get fair justice.',
      longTermSystemicFix: 'Introduce tamper-evident cryptographic RFID locks on trunks, staggered dynamic question encryption until T-30 min, and zero third-party courier gaps.',
    },
    realWorldReveal: {
      realWorldTitle: 'National Competitive Exam Paper-Leak Probes & Anti-Paper Leak Law',
      solvedBy: 'State SITs, Central Bureau of Investigation (CBI) & High-Powered Exam Reform Panels',
      whatActuallyHappened:
        'Using charred question-paper serial fragments matched against specific examination-centre trunks and cyber forensics on seized phones, CBI mapped how mid-transit breaks and solver safe-houses leaked papers pre-exam—driving enforcement of the Public Examinations (Prevention of Unfair Means) Act, 2024.',
      newsArticle: {
        headline: 'The Public Examinations (Prevention of Unfair Means) Act, 2024',
        source: 'PRS Legislative Research (Official Parliamentary Act)',
        date: 'Enacted Statute · 2024',
        url: 'https://prsindia.org/files/bills_acts/bills_parliament/2024/The_Public_Examinations_(Prevention_of_Unfair_Means)_Act,_2024.pdf',
        excerpt: 'Full parliamentary statute targeting organized exam paper-leak syndicates, custody breaches, solver rings, and service-provider complicity across public examinations.',
      },
    },
    options: [
      'Blame the central printing press without checking trunk serial codes.',
      'Forensically match burnt serial barcodes and 07:12 AM EXIF logs to isolate the transit custody breach, prosecute handlers under the 2024 Unfair Means Act, and institute RFID/encryption locks.',
      'Focus solely on arresting the student holding a 15:30 PM phone.',
      'Suppress inquiry findings quietly.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Chain-of-custody forensics linking serial barcodes and EXIF metadata safeguards meritocracy and exam credibility.',
    upscEthicalPrinciple: 'Meritocracy & Institutional Fairness: Every leaked question steals the rightful future of an honest student.',
  },

  // CASE 07 — Advanced: Multi-District Hooch / Methanol Supply Chain Tragedy
  {
    ladderTier: 'Advanced',
    urgencyLevel: 'Multi-Agency Emergency',
    domain: 'Law & Crisis Command',
    roleAssigned: 'District Collector & Special SIT Co-Lead',
    titleStem: 'Multi-District Toxic Hooch & Industrial Methanol Supply Chain',
    incidentWindow: 'Public Health & Excise Emergency · July 2020',
    incidentLocation: 'Three Adjoining Border Agrarian Districts',
    briefPattern: (diff, unit) =>
      `Overnight, 28 labourers across three districts arrive at district hospitals with blurred vision, acidosis, and multi-organ failure after consuming cheap pouch liquor; fatalities cross 95 within 48 hours. Local excise guards claim villagers drank spoiled home-fermented jaggery wash, yet toxicological blood screens confirm lethal industrial methanol contamination. ${
        diff === 'Hard'
          ? 'Terrified families begin hiding sick relatives fearing police arrest under prohibition/excise sections, while truck tankers carrying chemical drums disappear across highway dhabas.'
          : 'You must simultaneously save poisoned survivors clinically and trace the upstream chemical supplier.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Day 01 · 06:00', event: 'First 14 victims arrive with acute optic toxicity & metabolic acidosis; 9 perish by noon.' },
      { time: 'Day 02 · 11:00', event: 'Forensic viscera tests confirm deadly methyl alcohol (methanol) spike—far above natural fermentation.' },
      { time: 'Day 04 · 19:00', event: 'Highway CCTV + paint-store chemical invoices link three district bootleggers to one urban solvent dealer.' },
    ],
    witnessStatements: [
      {
        speaker: 'Excise Circle Inspector',
        role: 'Suspended Official',
        statement: 'Small villagers occasionally over-ferment old sugarcane wash; we confiscated four earthen pots last week.',
      },
      {
        speaker: 'Recovering Brick-Kiln Survivor',
        role: 'Critical Patient',
        statement: 'Vendor sold sealed green plastic pouches smelling sharp like paint thinner for Rs 40 behind the highway depot.',
      },
      {
        speaker: 'Industrial Transporter Helper',
        role: 'Logistics Witness',
        statement: 'We unloaded unmarked blue 200-litre solvent drums at a paint shop that never paints houses—they rebilled them as "agricultural thinner."',
      },
    ],
    evidenceClues: [
      {
        id: 'c7-ledger',
        label: 'Paint Store & Chemical E-Way Bill Discrepancy',
        category: 'Bank / Audit Ledger Extract',
        detail: 'A small town hardware/paint outlet purchased 18,000 litres of pure methyl alcohol on cash slips disguised as varnish thinner.',
        isRedHerring: false,
      },
      {
        id: 'c7-meta',
        label: 'Tower Location Dump Behind Highway Depot',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Three regional bootlegger numbers pinged together outside the urban chemical depot 48 hours before pouch distribution.',
        isRedHerring: false,
      },
      {
        id: 'c7-forensic',
        label: 'Clinical Acidosis & Gas Chromatography Note',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Hospital blood assays prove ~35% methanol concentration—chemically impossible in home-brewed jaggery/fruit fermentation; urgent ethanol/fomepizole antidote required.',
        isRedHerring: false,
      },
      {
        id: 'c7-tip',
        label: 'Spoiled Village Jaggery-Pot Rumour (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Blames a local farmer\'s spoilt seasonal jaggery brew—ignoring chemical proof that industrial methanol drums poisoned all three districts simultaneously.',
        isRedHerring: true,
        redHerringExplanation: 'Natural jaggery spoilage cannot produce lethal methanol outbreaks across 3 districts; industrial solvent diversion was the real killer.',
      },
    ],
    coreCrimeSummary:
      'An urban paint/chemical trader diverted 18,000L of toxic industrial methanol to regional bootleggers who blended it into Rs 40 illicit pouches, enabled by negligent/collusive local excise oversight.',
    coreDetectionKeywords: ['methanol', 'paint', 'chemical', 'solvent', 'ethanol', 'antidote', 'amnesty', 'excise', 'hospital', 'supply chain', 'murder'],
    redHerringSummary:
      'The home-brewed jaggery pot rumour was false—gas chromatography confirmed industrial methanol diversion from chemical wholesalers.',
    redHerringTrapKeywords: ['spoiled jaggery', 'home fermentation', 'earthen pots'],
    hiddenClue:
      'Declare urgent medical amnesty so hidden victims come to hospitals immediately for ethanol/fomepizole antidote, while tracing upstream methanol chemical wholesalers via e-Way bills.',
    stakeholders: ['Hospitalized Victims & Bereaved Families', 'District Hospitals & Toxicologists', 'Police SIT & Excise Vigilance', 'Industrial Methanol Dealers'],
    constraints: ['Golden-hour blindness & death prevention (< 12 hrs)', 'Fear of police arrest deterring survivors from seeking ICU care', 'Tracking cross-district chemical drum movement before destruction'],
    legalFramework: [
      'BNS Section 105/103 Culpable Homicide / Murder by Poisonous Adulteration',
      'State Excise Act & Poisons Act Industrial Methanol Tracking Rules',
      'Article 21 Emergency Healthcare Guarantee (Medical Amnesty Advisory)',
    ],
    competingPressures: [
      'Intense media/public rage requiring visible relief without stalling root chemical arrests',
      'Overcoming police-vs-excise blame shifting',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Seal remaining green pouches, hospital blood vials, paint-shop solvent ledgers, and e-Way/FASTag tanker movement logs immediately.',
      interAgencyCoordination: 'Launch unified DM + Police SIT + State Excise + Pollution/Poisons Control raids on urban chemical/paint distributors.',
      legalSections: 'Book chemical suppliers & kingpins for culpable homicide/poisoning under BNS + Excise Act; suspend complicit local SHO/excise inspectors.',
      citizenProtection: 'Broadcast immediate loud-speaker/radio Medical Amnesty guaranteeing ZERO arrest for sick drinkers coming forward for ICU dialysis/antidote + ex-gratia family relief.',
      longTermSystemicFix: 'Enforce mandatory Poison-Rule QR denaturing (bitterant/blue dye) and digital quantity reconciliation on all industrial methanol sales.',
    },
    realWorldReveal: {
      realWorldTitle: '2020 Punjab Hooch Tragedy & Industrial Methanol Supply Crackdown',
      solvedBy: 'Punjab Police SIT & District Administrations (Tarn Taran, Amritsar, Batala)',
      whatActuallyHappened:
        'Following over 110 deaths in Tarn Taran, Amritsar, and Gurdaspur (July 2020), police SITs traced the lethal batches upstream past village sellers to an urban Ludhiana paint-store supplier who diverted drums of industrial methanol—resulting in dozens of arrests and suspension of culpable excise & police officers.',
      newsArticle: {
        headline: '2020 Punjab Illicit Liquor (Methanol) Poisoning & SIT Supply Inquiry',
        source: 'Wikipedia · Public Safety Incident Dossier',
        date: 'July–August 2020 Archive',
        url: 'https://en.wikipedia.org/wiki/2020_Punjab_alcohol_poisoning',
        excerpt: 'Factual documentation of the 2020 Tarn Taran–Amritsar–Gurdaspur methanol hooch tragedy, SIT arrests tracing industrial solvent supply, and administrative action.',
      },
    },
    options: [
      'Arrest sick patients at hospitals and blame home-brewed earthen pots.',
      'Guarantee medical amnesty for ICU treatment, trace methanol e-Way bills to urban chemical suppliers with Police/Excise SIT, suspend negligent staff, and enforce methanol QR-denaturing.',
      'Close inquiry after arresting two village pouch vendors.',
      'Ignore chemical wholesalers.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Life-saving medical amnesty plus forensic upstream chemical supply tracing breaks deadly hooch networks permanently.',
    upscEthicalPrinciple: 'Humanitarian Crisis Command: Remove legal fear when citizens need life-saving ICU care, while ruthlessly dismantling upstream poison suppliers.',
  },

  // CASE 08 — Advanced: Deepfake / WhatsApp Rumour Outbreak & Mob Violence Control
  {
    ladderTier: 'Advanced',
    urgencyLevel: 'Critical Alert',
    domain: 'Law & Crisis Command',
    roleAssigned: 'District Magistrate & Superintendent of Police (Joint Command)',
    titleStem: 'Viral Child-Lifting Deepfake & WhatsApp Mob Lynching Alert',
    incidentWindow: 'Digital Misinformation Crisis · 2018 Pattern',
    incidentLocation: 'Rural Border Talukas & Industrial Highway Town',
    briefPattern: (diff, unit) =>
      `At 17:30, an emotionally manipulated video allegedly showing strangers drugging schoolchildren goes viral across regional WhatsApp groups. Crowds brandishing lathis gather around four out-of-state maintenance workers near a highway bus stand, while panicked messages spread across five adjacent blocks warning "child-lifters are roaming tonight." ${
        diff === 'Hard'
          ? 'One excited local unit demands blanket district internet suspension immediately, while another wants mass preventive arrests of all passing strangers.'
          : 'You have under 25 minutes to rescue trapped outsiders and stop copycat mob panic spreading district-wide.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: '17:30', event: 'Forwarded WhatsApp video clip triggers 400-strong agitated crowd around four migrant technicians.' },
      { time: '17:48', event: 'Quick Cyber Desk reverse-search confirms video came from a foreign road-safety ad from 2015.' },
      { time: '18:20', event: 'Three neighbouring villages begin erecting makeshift roadblocks checking passing autos.' },
    ],
    witnessStatements: [
      {
        speaker: 'Trapped Telecom Fibre Technicians',
        role: 'At-Risk Citizens',
        statement: 'We carried company IDs repairing village 4G cables; someone filmed our truck shouting "kidnappers" and locked our cab.',
      },
      {
        speaker: 'Local Market Panchayat Leader',
        role: 'Community Influencer',
        statement: 'People forwarded the scary clip 50 times in ten minutes; mothers came running to the bus stand terrified.',
      },
      {
        speaker: 'Sub-Inspector Cyber Lab',
        role: 'Forensic Officer',
        statement: 'The video is completely doctored from an old South American safety ad with dubbed regional screaming audio added locally.',
      },
    ],
    evidenceClues: [
      {
        id: 'c8-ledger',
        label: 'Verified Work-Permit & Employer ID Roster',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Telecom infrastructure portal confirms the four trapped men hold valid district trenching passes & Aadhaar verification.',
        isRedHerring: false,
      },
      {
        id: 'c8-meta',
        label: 'Viral Clip Audio-Dub & Reverse Frame Match',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Keyframe reverse-image hash matches a 2015 overseas awareness reel; regional scream track spliced in via smartphone app 4 hours ago.',
        isRedHerring: false,
      },
      {
        id: 'c8-forensic',
        label: 'District Missing-Children Station Register',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Zero missing-child FIRs logged across all 14 police stations in the past 60 days—disproving "gang activity" claims entirely.',
        isRedHerring: false,
      },
      {
        id: 'c8-tip',
        label: 'Unrelated Border Bus-Route Rumour (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Urges shutting down the state highway bridge completely citing "10 suspicious vans"—diluting rescue police away from the trapped workers.',
        isRedHerring: true,
        redHerringExplanation: 'Diverting rescue units to a false bridge tip risks allowing the mob at the bus stand to lynch the four innocent workers.',
      },
    ],
    coreCrimeSummary:
      'A doctored overseas awareness clip dubbed with fake local screaming audio triggered coordinated WhatsApp panic targeting innocent migrant telecom technicians despite zero missing-child cases.',
    coreDetectionKeywords: ['reverse', 'doctored', 'deepfake', 'rescue', 'peace committee', 'helpline', 'fact-check', 'anuradha bhasin', 'proportional', 'migrant'],
    redHerringSummary:
      'The false highway-bridge tip risked pulling rescue police away from the real crowd threatening four innocent workers.',
    redHerringTrapKeywords: ['shut highway bridge', '10 vans', 'mass arrest strangers'],
    hiddenClue:
      'Rescue trapped victims first, publish split-screen visual debunking + Peace Committee assurance on WhatsApp/cable loudspeakers, and trace the original audio-splicer rather than blind total blackouts.',
    stakeholders: ['Four Innocent Migrant Workers', 'Panicked Parents & Crowds', 'Police Quick-Response & Cyber Unit', 'Village Peace Committees'],
    constraints: ['Life-or-death 25-minute rescue window', 'Prevent blind mob lynching without indiscriminate police firing', 'Proportionality compliance (Anuradha Bhasin internet-rule discipline)'],
    legalFramework: [
      'Bharatiya Nyaya Sanhita (BNS Sec 103(2) Mob Lynching / Sec 196 Rumour-Mongering)',
      'Tehseen Poonawalla Supreme Court Anti-Lynching Guidelines (Nodal Officer Mandate)',
      'Anuradha Bhasin vs Union of India Proportionality Standard on Telecom Restrictions',
    ],
    competingPressures: [
      'Mob pressure demanding "interrogation" of innocent technicians',
      'Panic demands for unlawful multi-day internet shutdowns',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Secure original dubbed file metadata, WhatsApp group forward trail, and body-cam/CCTV recordings of crowd instigators.',
      interAgencyCoordination: 'Dispatch joint QRT Police + SDM convoy + Telecom supervisor + Fact-Check Cyber Helpline team; activate village sarpanches & cable announcements.',
      legalSections: 'Enforce Tehseen Poonawalla preventive dispersal, book audio-splicers & instigators under BNS misinformation/mob provisions, and avoid unlawful blackouts.',
      citizenProtection: 'Safely extract and protect the four technicians publicly showing verified IDs; broadcast visual side-by-side clip debunk + official WhatsApp verification helpline.',
      longTermSystemicFix: 'Establish permanent District Cyber Fact-Check WhatsApp Desk, Beat Constable school outreach, and Panchayat misinformation drills.',
    },
    realWorldReveal: {
      realWorldTitle: 'Anti-Lynching Police WhatsApp Helplines & Cyber Fact-Check Units',
      solvedBy: 'State Police Forces (Maharashtra, Telangana, Assam) & Independent Fact-Check Networks',
      whatActuallyHappened:
        'Amid tragic WhatsApp child-lifting mob panics across multiple Indian states driven by recycled overseas videos, progressive police commands launched dedicated citizen WhatsApp verification helplines, partnered with fact-checking labs, and used public-address vans & village committees to stop rumours fast.',
      newsArticle: {
        headline: 'Indian WhatsApp Rumour Lynchings & Police Counter-Misinformation Response',
        source: 'Wikipedia · Public Order & Digital Policy Archive',
        date: '2017–2018 Case Archive',
        url: 'https://en.wikipedia.org/wiki/Indian_WhatsApp_lynchings',
        excerpt: 'Documented overview of viral manipulated child-lifting videos on WhatsApp, mob violence outbreaks, police fact-check helplines, and Tehseen Poonawalla guidelines.',
      },
    },
    options: [
      'Impose an indefinite district-wide internet blackout without rescuing the bus-stand workers.',
      'Rescue the workers immediately, publish split-screen visual debunking + Peace Committee alerts via dedicated Cyber Fact-Check helplines, and trace the original clip-dubber.',
      'Detain all migrant workers across five talukas.',
      'Move entire police force away to inspect the distant bridge rumour.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Rapid physical rescue paired with visual counter-speech and Tehseen Poonawalla accountability halts mob panic cleanly.',
    upscEthicalPrinciple: 'Proportional Rule of Law: Counter viral falsehoods with instant truth and visible protection of innocent lives.',
  },

  // CASE 09 — Advanced: Fuel Adulteration Mafia, Tampered Audits & Whistleblower Protection
  {
    ladderTier: 'Advanced',
    urgencyLevel: 'Critical Alert',
    domain: 'Ethics & Integrity',
    roleAssigned: 'District Vigilance Officer & SP Crime Branch',
    titleStem: 'Adulterated Fuel Cartel, Re-Opened Seal & Retaliation Threat',
    incidentWindow: 'Public Enterprise Integrity Case · November 2005 Pattern',
    incidentLocation: 'Sugar-Belt Highway & Fuel Depot Corridor',
    briefPattern: (diff, unit) =>
      `A young public-sector oil Sales Officer seals a busy highway petrol station after surprise hydrometer tests uncover toxic industrial naphtha/kerosene blending ruining hundreds of farmers' tractors. Weeks later, the influential owner breaks government seals illegally to resume sales; the officer schedules a lone evening re-inspection despite receiving death threats. ${
        diff === 'Hard'
          ? 'Hours before the scheduled audit, local depot registers disappear and an anonymous call claims the officer merely had a personal dispute over unpaid station snacks.'
          : 'You must protect the field officer, trace how broken seals were bypassed, and prosecute the adulteration cartel.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'Surprise filter-paper & density audit catches 30% solvent adulteration; pump sealed formally.' },
      { time: 'Month 02', event: 'Influential dealer breaks seals using forged local clearance slip and resumes night tanker unloading.' },
      { time: 'Month 03 · 18:00', event: 'Lone field officer heads to re-inspect site amid escalating threats and missing depot stock sheets.' },
    ],
    witnessStatements: [
      {
        speaker: 'Petrol Pump Manager',
        role: 'Accused Operator',
        statement: 'Our nozzles calibrated fine; the officer targeted us out of ego and stormed in with zero legal seal notice.',
      },
      {
        speaker: 'Night Tanker Driver',
        role: 'Turned Approver',
        statement: 'We unloaded unmarked white kerosene-solvent drums directly into underground diesel tanks after midnight bypassing GPS depot locks.',
      },
      {
        speaker: 'Tractor Owners Union (12 Farmers)',
        role: 'Affected Citizens',
        statement: 'Nine village tractors seized up mid-harvest after filling diesel here; sample bottles turned black with residue.',
      },
    ],
    evidenceClues: [
      {
        id: 'c9-ledger',
        label: 'Depository Tax & Solvent Reconciliation Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Pump recorded 2x higher diesel retail volume than official PSU refinery dispatch invoices accounted for—proving phantom external tanker mixing.',
        isRedHerring: false,
      },
      {
        id: 'c9-meta',
        label: 'Tanker GPS & Toll Booth Fastag Trail',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Unregistered tanker crossed district toll at 01:40 AM directly matching dealer security guard call logs.',
        isRedHerring: false,
      },
      {
        id: 'c9-forensic',
        label: 'Tampered Seal & Density Sample Analysis',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Broken brass seals carried tool-pry marks alongside density drops matching industrial hydrocarbon solvent adulteration.',
        isRedHerring: false,
      },
      {
        id: 'c9-tip',
        label: 'Personal Dispute Gossip Memo (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Alleges the inspection stemmed from an argument at a roadside canteen—defamation crafted to paint systematic fuel adulteration as a trivial personal spat.',
        isRedHerring: true,
        redHerringExplanation: 'Refinery dispatch deficits (2x volume mismatch) and chemical sample tests confirm systematic adulteration, not personal ego.',
      },
    ],
    coreCrimeSummary:
      'An influential pump dealer broke PSU seals illegally, blended ghost solvent tankers tracked via toll logs to sell 2x refinery supply volume, and threatened lone field inspectors.',
    coreDetectionKeywords: ['solvent', 'seal', 'tanker', 'volume', 'police escort', 'adulteration', 'security', 'manjunath', 'gps', 'essential commodities'],
    redHerringSummary:
      'The personal canteen-dispute rumour was character-assassination noise meant to conceal massive refinery-volume adulteration.',
    redHerringTrapKeywords: ['canteen dispute', 'personal ego'],
    hiddenClue:
      'Never send lone junior inspectors against sealed fuel/mining mafias—mandate joint armed police magistrate escorts and automated refinery-to-nozzle volume locks.',
    stakeholders: ['Honest Field Inspectors', 'Agrarian Tractor Consumers', 'PSU Oil Vigilance & Police', 'Pump Dealers'],
    constraints: ['Zero lone unguarded raids on violent mafias', 'Preserve broken seal & underground tank samples swiftly', 'Prevent witness intimidation during court trial'],
    legalFramework: [
      'Essential Commodities Act (Motor Spirit & High Speed Diesel Adulteration Order)',
      'BNS Criminal Intimidation, Seal Tampering & Attempted Violence',
      'Supreme Court Witness Protection Scheme, 2018',
    ],
    competingPressures: [
      'Local political shielding of wealthy fuel dealers',
      'Urgency to stop adulteration ruining harvest machinery while ensuring airtight trial conviction',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Conduct surprise Police-escorted joint inspection; seal underground tank samples for forensic chromatography + toll-booth tanker logs.',
      interAgencyCoordination: 'Dispatch armed SP Crime team alongside PSU Vigilance, Food & Civil Supplies, and Legal Metrology—strictly barring solo field checks.',
      legalSections: 'Cancel dealership permanently, attach proceeds under EC Act/BNS, and oppose bail strongly with protected approver testimonies.',
      citizenProtection: 'Provide immediate 24x7 police security cover to field officers/witnesses and establish farmer machinery-damage claim desks.',
      longTermSystemicFix: 'Automate refinery dispatch vs nozzle dispenser e-lock alerts so broken seals or unbilled excess nozzle volume auto-lock station dispensers.',
    },
    realWorldReveal: {
      realWorldTitle: 'Manjunath Shanmugam Fuel Adulteration Case & Supreme Court Verdict',
      solvedBy: 'Uttar Pradesh Police, Lakhimpur Sessions Court & Supreme Court of India',
      whatActuallyHappened:
        'IIM-L alumnus and IOCL officer Manjunath Shanmugam exposed massive petrol/diesel adulteration at a Lakhimpur Kheri pump and ordered it sealed. During a follow-up visit in Nov 2005, he was tragically murdered; quick highway police interception caught the killers, leading the Trial Court, High Court, and Supreme Court (2015) to uphold life sentences.',
      newsArticle: {
        headline: 'Shanmugam Manjunath — IOCL Fuel Adulteration Probe & Supreme Court Verdict',
        source: 'Wikipedia · Public Enterprise Integrity Archive',
        date: '2005–2015 Judicial Record',
        url: 'https://en.wikipedia.org/wiki/Shanmugam_Manjunath',
        excerpt: 'Open public record of IOCL officer Manjunath Shanmugam\'s anti-adulteration crackdown in Lakhimpur Kheri, trial convictions, and Supreme Court affirmation.',
      },
    },
    options: [
      'Send the junior officer back alone without police escort.',
      'Mandate armed police-vigilance joint raids, seal underground tank & toll-tanker proof, cancel dealership permanently, provide officer security, and lock refinery-nozzle telemetry.',
      'Investigate the canteen dispute first.',
      'Impose a token Rs 5,000 fine and allow reopening.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Institutional protection (never solo enforcement) plus automated supply-to-nozzle volume reconciliation safeguards both honest officers and citizens.',
    upscEthicalPrinciple: 'Institutional Courage & Officer Safety: Upright public servants must be backed by systemic security protocols, never left exposed alone.',
  },

  // CASE 10 — Apex: Cross-Border "Digital Arrest" Cyber-Extortion & Crypto-Hawala Laundering
  {
    ladderTier: 'Apex',
    urgencyLevel: 'Multi-Agency Emergency',
    domain: 'Law & Crisis Command',
    roleAssigned: 'Joint Director (Cyber Coordination & Economic Intelligence)',
    titleStem: 'Cross-Border "Digital Arrest" & Crypto-Hawala Mule Loop',
    incidentWindow: 'Transnational Cyber-Crime Operation · 2024–2026',
    incidentLocation: 'Multi-State Victim Grid Linked to Overseas Scam Compounds',
    briefPattern: (diff, unit) =>
      `A panicked senior scientist transfers Rs 2.4 crore via RTGS after fake video-call officers wearing IPS/CBI badges inside staged police-station studios accuse him of shipping narcotics parcels and keep him under 38 hours of continuous "Digital Arrest" surveillance. Complaints surge nationally; within 40 minutes of RTGS settlement, money fractures into 300 corporate current accounts, shifts into stablecoins (USDT), and exits through shadow hawala brokers overseas. ${
        diff === 'Hard'
          ? 'Preliminary IP tracing points straight to domestic tourist hostels, while inside bank managers overlook suspicious overnight current-account turnover caps.'
          : 'Solving the loop demands simultaneous coordination across state police, I4C, CBI, FIU-IND, and ED.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Hour 02', event: 'Fake Skype/WhatsApp "courtroom" threatens imminent asset freeze, coercing Rs 2.4 Cr RTGS.' },
      { time: 'Hour 03', event: 'Proceeds split across 24 shell corporate current accounts and converted into cross-border USDT wallets.' },
      { time: 'Week 02', event: 'Coordinated raids across 80+ locations uncover VoIP spoof boxes and complicit domestic bank/shell facilitators.' },
    ],
    witnessStatements: [
      {
        speaker: 'Senior Citizen Victim',
        role: 'Extorted Complainant',
        statement: 'They flashed forged Supreme Court arrest warrants carrying my Aadhaar details and banned me from hanging up the video call or telling my daughter.',
      },
      {
        speaker: 'Shell-Company Clerk',
        role: 'Arrested Facilitator',
        statement: 'A handler overseas paid Rs 25,000 per current-account kit; complicit relationship managers bypassed physical office inspections.',
      },
      {
        speaker: 'Telecom Routing Analyst',
        role: 'Technical Witness',
        statement: 'Indian caller-IDs were injected through illegal VoIP-to-GSM SIM gateways hosted domestically while video studio operators sat in Southeast Asian compounds.',
      },
    ],
    evidenceClues: [
      {
        id: 'c10-ledger',
        label: 'RTGS-to-USDT Crypto & Hawala Flow Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Rs 2.4 Cr routed through dormant textile shell accounts onto P2P crypto exchanges converted into overseas USDT wallets linked to hawala settlement.',
        isRedHerring: false,
      },
      {
        id: 'c10-meta',
        label: 'SIP/VoIP Gateway & Foreign Server Trace',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'SIP trunk logs reveal VoIP traffic originating in Mekong scam compounds routed into domestic GSM gateways using spoofed agency numbers.',
        isRedHerring: false,
      },
      {
        id: 'c10-forensic',
        label: 'Bank KYC & Branch Velocity Exception Log',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Newly opened current accounts pushed Rs 40 Cr turnover in 11 days without a single electricity bill or employee salary entry.',
        isRedHerring: false,
      },
      {
        id: 'c10-tip',
        label: 'Legitimate Courier Company Narcotics Tip (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Claims customs actually intercepted a real drug box addressed to the scientist—pure psychological script bait invented by the scammers themselves.',
        isRedHerring: true,
        redHerringExplanation: 'No genuine Indian court or police ever serves "digital arrest" video warrants or demands money transfers to verify innocence.',
      },
    ],
    coreCrimeSummary:
      'Transnational scam compounds used VoIP caller-spoofing & staged police studios for psychological "digital arrest" extortion, laundering Rs 2.4 Cr through complicit bank shell current accounts into P2P crypto/hawala channels.',
    coreDetectionKeywords: ['digital arrest', 'i4c', 'cbi', 'voip', 'usdt', 'crypto', 'hawala', 'shell', 'fiu', 'ed', 'pmla', '1930'],
    redHerringSummary:
      'The narcotics courier allegation was itself the scammers\' fabricated psychological weapon—zero real customs seizure existed.',
    redHerringTrapKeywords: ['real narcotics', 'customs drug box', 'check parcel'],
    hiddenClue:
      'Break transnational scam networks by shutting domestic VoIP SIM-boxes, freezing corporate current-account mule hubs with FIU/RBI/ED, and educating citizens: "No Indian agency conducts Digital Arrests."',
    stakeholders: ['Senior Citizens & Families', 'I4C / CBI / State Cyber Police', 'FIU-IND / ED / RBI Bank Fraud Desk', 'MEA Overseas Cyber-Slavery Cells'],
    constraints: ['Instant USDT off-ramping makes post-45-minute recovery hard', 'Rescuing trafficked Indian youth forced inside overseas scam hubs', 'Holding negligent bank KYC staff accountable under PMLA'],
    legalFramework: [
      'Prevention of Money Laundering Act (PMLA) FIU-IND Reporting & ED Attachment',
      'IT Act Sec 66D/66F & BNS Organized Cyber Crime Provisions',
      'Telecommunications Act 2023 (Unauthorized Caller-ID Spoofing & Illegal Gateways)',
    ],
    competingPressures: [
      'Overcoming international Mutual Legal Assistance Treaty (MLAT) delays',
      'Managing public panic before viral fake CBI logos erode trust in genuine law enforcement',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Preserve SIP/VoIP trunk logs, P2P crypto wallet hashes, bank KYC CCTV/onboarding signatures, and victim screen-recordings cleanly.',
      interAgencyCoordination: 'Operate unified Task Force: MHA I4C + CBI (Operation Chakra) + ED (PMLA) + FIU-IND (crypto exchanges) + DoT (kill illegal gateways) + MEA for overseas rescue.',
      legalSections: 'Invoke PMLA & RBI KYC Master Directions against complicit bank managers/shell operators, Telecommunications Act against SIM-box operators, and BNS organized extortion.',
      citizenProtection: 'Trigger instant NCRP 1930 multi-layer freezes and run nationwide DoT/caller-ringtone alerts stating zero Indian agency conducts video "digital arrests".',
      longTermSystemicFix: 'Enforce RBI velocity circuit-breakers on fresh corporate current accounts, mandatory FIU-IND registration for VDA/crypto gateways, and instant cross-border INTERPOL cyber freeze desks.',
    },
    realWorldReveal: {
      realWorldTitle: 'Operation Chakra Multi-State CBI Raids & Supreme Court "Digital Arrest" Mandate',
      solvedBy: 'Central Bureau of Investigation (CBI), MHA I4C & Enforcement Directorate',
      whatActuallyHappened:
        'Following thousands of crore lost to "digital arrest" extortion scams, the Supreme Court backed CBI\'s pan-India mandate and standardized bank freeze SOPs. CBI and I4C conducted sweeping searches across 80+ locations dismantling shell mule companies, illegal VoIP SIM boxes, and crypto-hawala laundering nodes.',
      newsArticle: {
        headline: 'MHA & I4C Multi-Agency Crackdown on "Digital Arrest" Cyber Extortion & Mule Accounts',
        source: 'Press Information Bureau (PIB · Govt. of India)',
        date: 'Official MHA Release',
        url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2114750',
        excerpt: 'Official Government of India dossier detailing MHA/I4C action against video-call "digital arrest" scams, NCRP 1930 account freezes, and illegal VoIP/mule dismantling.',
      },
    },
    options: [
      'Investigate whether the innocent scientist really shipped narcotics first.',
      'Trigger NCRP/FIU crypto-mule freezes, shut domestic VoIP gateways via DoT/I4C, prosecute shell-account bankers under PMLA & CBI Operation Chakra, and issue mass "zero digital arrest" public alerts.',
      'Treat each state FIR as an isolated petty theft.',
      'Wait for overseas suspects to return voluntarily.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Cutting domestic mule accounts and telecom gateways starves overseas cyber-extortion empires simultaneously.',
    upscEthicalPrinciple: 'Inter-Agency Synergy & Public Awareness: Modern transnational crime collapses when financial rails, telecom pipes, and citizen literacy unite.',
  },

  // CASE 11 — Apex: Large-Scale Chit-Fund / Ponzi Collapse & Multi-Agency Regulatory Probe
  {
    ladderTier: 'Apex',
    urgencyLevel: 'Multi-Agency Emergency',
    domain: 'Policy & Public Finance',
    roleAssigned: 'Special Economic Offences Commissioner / Inter-Agency Lead',
    titleStem: '200-Company Chit-Fund Ponzi Collapse & Missing Evidence Conflict',
    incidentWindow: 'Multi-State Financial Collapse · April 2013–2014',
    incidentLocation: 'Eastern Metropolitan Hub & Tri-State Rural Deposit Belts',
    briefPattern: (diff, unit) =>
      `A conglomerate of over 200 interrelated private firms collapses overnight after enticing 17 lakh rural daily-wage depositors with "24% guaranteed timber/tourism returns," vanishing with Rs 2,500+ crore while commission agents face furious protests. Initial regulators traded jurisdiction notes (SEBI vs RBI vs State Police SIT), and media outlets owned by the conglomerate suddenly disappear offline. ${
        diff === 'Hard'
          ? 'Shockingly, primary electronic Call Detail Records and laptop hard drives locked with an earlier local probe team suffer unexplained gaps amid allegations of high-level political shielding.'
          : 'You must coordinate forensic asset recovery, preserve evidence neutrally, and deliver justice across state borders.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: 'Month 01', event: 'Deposit collection collapses; rural agents lose life savings and face angry village mobs.' },
      { time: 'Month 04', event: 'Conflicting regulatory filings emerge between SEBI Collective Investment rules and RBI NBFC gaps.' },
      { time: 'Year 01', event: 'Apex judicial bench transfers entire multi-state probe to federal agencies due to international & evidence risks.' },
    ],
    witnessStatements: [
      {
        speaker: 'Rural Collection Agent',
        role: 'Victim & Commission Agent',
        statement: 'Glossy television channels and celebrity launches convinced villagers this group was legally blessed; our own family deposits vanished inside.',
      },
      {
        speaker: 'Group Accountant',
        role: 'Approver Witness',
        statement: 'Fresh rural cash paid off old urban bondholders while promoter trusts bought resorts and offshore shell equity in non-deposit company names.',
      },
      {
        speaker: 'Original State Probe Clerk',
        role: 'Custody Witness',
        statement: 'Several seized mobile diaries and hard drives were collected informally before formal judicial panchnama sealing.',
      },
    ],
    evidenceClues: [
      {
        id: 'c11-ledger',
        label: '200-Entity Mirror Book & Asset Diversion Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Zero real agricultural/timber revenue existed; 96% of payouts came strictly from fresh rural deposit inflows (classic Ponzi structure).',
        isRedHerring: false,
      },
      {
        id: 'c11-meta',
        label: 'Missing / Altered CDR Log Gap Audit',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Critical 90-day call-detail records between promoters and political intermediaries show selective deletions before federal handover.',
        isRedHerring: false,
      },
      {
        id: 'c11-forensic',
        label: 'SEBI Notice vs Delayed RoC Compliance',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Group floated 200+ small private subsidiaries below single-company RoC thresholds to dodge SEBI CIS scrutiny for five years.',
        isRedHerring: false,
      },
      {
        id: 'c11-tip',
        label: 'Sudden Overseas Timber-Market Crash Note (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Blames a global teak-wood price dip for bankruptcy—false, since corporate ledgers show zero actual timber plantations ever existed.',
        isRedHerring: true,
        redHerringExplanation: 'A Ponzi scheme claiming fake timber returns fails mechanically when new deposits stop, not due to timber market prices.',
      },
    ],
    coreCrimeSummary:
      'Promoters layered 200+ shell firms to evade SEBI/RBI thresholds in a Rs 2,500+ Cr Ponzi scam paying old returns out of new rural deposits, followed by tampered CDR evidence during initial local custody.',
    coreDetectionKeywords: ['ponzi', 'sebi', 'cbi', 'ed', 'buds', '200', 'attach', 'evidence', 'tamper', 'refund', 'depositor', 'pmla'],
    redHerringSummary:
      'The "global timber price dip" claim was fabricated cover—audits revealed zero real plantations.',
    redHerringTrapKeywords: ['timber market', 'teak price dip'],
    hiddenClue:
      'Enforce strict federal CBI + ED (PMLA) coordination to prevent selective state-level evidence destruction, liquidate attached resorts for small-depositor restitution, and seal BUDS Act gaps.',
    stakeholders: ['17 Lakh Small Rural Depositors', 'SEBI / RBI / RoC Regulators', 'CBI & Enforcement Directorate', 'Supreme Court / Depositor Compensation Commission'],
    constraints: ['Avoiding jurisdictional turf wars between SEBI, RBI, and State Police', 'Securing tampered CDR backups from telecom operators swiftly', 'Prioritizing poorest rural depositors in asset liquidation'],
    legalFramework: [
      'Banning of Unregulated Deposit Schemes (BUDS) Act, 2019 (Direct Result of Failures)',
      'SEBI Act Collective Investment Scheme (CIS) & Prize Chits Act',
      'Prevention of Money Laundering Act (PMLA) Restitution Sec 8(8)',
    ],
    competingPressures: [
      'High political-nexus pressure interfering with forensic evidence custody',
      'Despair & suicide risk among defrauded small commission agents and rural families',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Retrieve immutable raw CDR/tower backups directly from TSPs and freeze corporate mirror-server accounts before tampering.',
      interAgencyCoordination: 'Operate unified CBI (conspiracy/tampering) + ED (PMLA resort/asset attachment) + SEBI/RBI/SFIO financial forensic audit team under court supervision.',
      legalSections: 'Charge promoters under BUDS Act 2019, SEBI CIS violations, BNS criminal breach of trust, and PMLA; prosecute officials involved in CDR tampering.',
      citizenProtection: 'Establish fast-track State/High Court Depositor Compensation Commissioners prioritizing verified small claims (< Rs 50,000) via PMLA Sec 8(8) auctioned assets.',
      longTermSystemicFix: 'Operate unified RBI-SEBI-MCA Sachet portal flagging multi-entity shell deposit rings immediately across state borders.',
    },
    realWorldReveal: {
      realWorldTitle: 'Saradha Chit-Fund Scam — Supreme Court CBI Transfer, ED & BUDS Act Reform',
      solvedBy: 'Supreme Court of India, Central Bureau of Investigation (CBI), ED & SEBI',
      whatActuallyHappened:
        'After the 2013 Saradha Group Ponzi collapse cheated lakhs of rural depositors across eastern states, the Supreme Court transferred the multi-state probe to the CBI alongside ED PMLA asset attachments and judicial scrutiny over tampered SIT electronic records—directly spurring passage of the Banning of Unregulated Deposit Schemes (BUDS) Act, 2019.',
      newsArticle: {
        headline: 'Saradha Group Financial Scandal — SEBI, CBI & Supreme Court Proceedings',
        source: 'Wikipedia · Economic & Regulatory Dossier',
        date: '2013–2021 Case Archive',
        url: 'https://en.wikipedia.org/wiki/Saradha_Group_financial_scandal',
        excerpt: 'Open regulatory and judicial summary of the 200-entity Saradha Ponzi collapse, SEBI CIS enforcement, Supreme Court CBI transfer, ED PMLA seizures, and BUDS reforms.',
      },
    },
    options: [
      'Accept the timber market downturn explanation and wait for bankruptcy.',
      'Lock raw telecom CDRs & corporate mirror servers, unite CBI/ED/SEBI to attach promoter assets under PMLA/BUDS for small-depositor restitution, and flag shell linkages on Sachet.',
      'Arrest only rural collection agents without touching promoter companies.',
      'Keep investigations fragmented inside individual police stations.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Unified multi-agency PMLA/BUDS asset recovery paired with proactive regulatory Sachet alerts ends small-depositor Ponzi devastation.',
    upscEthicalPrinciple: 'Regulatory Accountability & Restorative Equity: Protecting the savings of India\'s poorest citizens demands unified inter-agency courage.',
  },

  // CASE 12 — Apex: Environmental / Industrial Hazard Cover-Up Requiring DM + SP + SPCB/NGT
  {
    ladderTier: 'Apex',
    urgencyLevel: 'Multi-Agency Emergency',
    domain: 'Disaster & Field Governance',
    roleAssigned: 'District Collector / DDMA & Pollution Compliance Lead',
    titleStem: 'Midnight Toxic Polymer Gas Leak & Clearance Cover-Up',
    incidentWindow: 'Industrial Chemical Disaster · May 2020',
    incidentLocation: 'Industrial Coastal Suburb Bordering 5 Residential Villages',
    briefPattern: (diff, unit) =>
      `At 02:30 AM, thick white toxic styrene vapour escapes an unsupervised polymer storage tank sitting idle since COVID lockdown, sweeping into five densely populated villages—killing 11 residents on streets and hospitalizing 1,000+ citizens with respiratory collapse. Plant executives rush to reopen emergency production excuses while initial local filings claim the plant held full modern Environmental Clearance. ${
        diff === 'Hard'
          ? 'However, Pollution Board archives expose the factory ran for years without central MoEFCC Environmental Clearance on an expired safety permit and disabled refrigerated tank temperature alarms.'
          : 'You must execute instant toxic plume evacuation, neutralise the boiling storage tank, and enforce strict Absolute Liability.'
      } [Dispatch M-${String(unit).padStart(2, '0')}]`,
    incidentTimeline: [
      { time: '02:30 AM', event: 'Runaway auto-polymerization heats 1,800-tonne styrene tank past safe 20°C limit; toxic cloud vents.' },
      { time: '03:15 AM', event: 'Citizens collapse along streets; DM, SP, NDRF & medical ambulances launch emergency village evacuation.' },
      { time: 'Day 03', event: 'NGT takes suo motu cognizance; audit reveals years of operations lacking mandatory valid Environmental Clearance.' },
    ],
    witnessStatements: [
      {
        speaker: 'Factory Plant Operations Head',
        role: 'Accused Management',
        statement: 'Force-majeure lockdown prevented normal crew checks; minor valve condensation leaked only briefly with zero regulatory gaps.',
      },
      {
        speaker: 'Shift Boiler Technician',
        role: 'Plant Witness',
        statement: 'Tank cooling chiller alarms were bypassed manually two weeks ago; chemical inhibitor (TBC) reserves ran critically low inside the idle tank.',
      },
      {
        speaker: 'Venkatpuram Village Resident',
        role: 'Survivor Witness',
        statement: 'No community siren ever sounded—we woke up choking in the street while plant managers quietly evacuated their own guesthouse.',
      },
    ],
    evidenceClues: [
      {
        id: 'c12-ledger',
        label: 'MoEFCC Clearance & SPCB Consent Audit Extract',
        category: 'Bank / Audit Ledger Extract',
        detail: 'Plant expanded hazardous capacity repeatedly without securing prior statutory Central Environmental Clearance under EIA 2006.',
        isRedHerring: false,
      },
      {
        id: 'c12-meta',
        label: 'SCADA Tank Temp & Siren Silence Log',
        category: 'Call Detail / IP Metadata Summary',
        detail: 'Styrene tank climbed steadily over 65°C for 5 days before venting; perimeter community warning sirens were never triggered.',
        isRedHerring: false,
      },
      {
        id: 'c12-forensic',
        label: 'TBC Chemical Inhibitor Stock Note',
        category: 'Forensic / Stock Inspection Note',
        detail: 'Lacked adequate tertiary-butylcatechol (TBC) stabilizer to arrest runaway polymerization heat inside stagnant lockdown storage.',
        isRedHerring: false,
      },
      {
        id: 'c12-tip',
        label: 'Sabotage / Seismic Tremor Claim (Red Herring)',
        category: 'Anonymous Tip Sheet',
        detail: 'Plant PR hints a "minor night earthquake tremor" ruptured the pipeline—yet National Seismology sensors logged zero tremor anywhere along the coast.',
        isRedHerring: true,
        redHerringExplanation: 'Zero seismic event occurred; stagnant unchilled styrene lacking TBC inhibitor caused predictable thermal polymerization blowout.',
      },
    ],
    coreCrimeSummary:
      'Industrial plant operated without valid MoEFCC Environmental Clearance, let stagnant styrene lack TBC cooling inhibitor for days until runaway venting, failed to sound public sirens, and hid behind false lockdown/tremor excuses.',
    coreDetectionKeywords: ['absolute liability', 'mc mehta', 'ngt', 'environmental clearance', 'tbc', 'siren', 'evacuate', 'styrene', '50 crore', 'dm act', 'seal'],
    redHerringSummary:
      'The minor-earthquake / sabotage claim was false—SCADA logs and seismology proved gradual unchilled runaway polymerization.',
    redHerringTrapKeywords: ['earthquake', 'seismic tremor', 'act of god'],
    hiddenClue:
      'In India, hazardous industries are governed by **Absolute Liability (M.C. Mehta)**—not forgiving Strict Liability—meaning zero "Act of God/lockdown" defence escapes full restitution and plant sealing.',
    stakeholders: ['Five Exposed Residential Villages', 'NDRF / CBRN Decontamination Teams', 'State Pollution Board & NGT', 'Factory Management & Workers'],
    constraints: ['Prevent secondary catastrophic tank explosion (stabilize TBC immediately)', 'Decontaminate village drinking wells & crops safely', 'Seal culpable evidence before management alters plant logs'],
    legalFramework: [
      'MC Mehta Absolute Liability Doctrine (Zero Exception for Hazardous Industry)',
      'Environment (Protection) Act, 1986 & Manufacture, Storage and Import of Hazardous Chemical Rules',
      'National Green Tribunal (NGT) Act & BNS Culpable Negligence',
    ],
    competingPressures: [
      'Corporate legal challenges attempting to stay sealing & compensation deposits',
      'Urgent medical triage for thousands alongside safe hazardous-inventory export/disposal',
    ],
    actionPlan5Phase: {
      evidencePreservation: 'Seize plant SCADA temperature servers, TBC chemical stock books, siren relays, and past SPCB/MoEFCC clearance files under High Court/Magistrate panchnama.',
      interAgencyCoordination: 'Direct joint DM + SP + NDRF CBRN team + IICT/CSIR chemical experts + SPCB + NGT Fact-Finding Panel; airlift emergency TBC stabilizer immediately.',
      legalSections: 'Enforce Absolute Liability (rejecting "Strict Liability/Act of God"), deposit initial Rs 50 Cr+ interim victim compensation, seal plant, and prosecute directors + complicit clearance officials.',
      citizenProtection: 'Evacuate perimeter villages into clean camps, ensure free long-term respiratory/maternal care, and test all borewells/soil before re-entry.',
      longTermSystemicFix: 'Mandate live automated SPCB-connected SCADA hazardous tank alarms, public-earshot disaster sirens, and zero un-cleared industrial buffers near homes.',
    },
    realWorldReveal: {
      realWorldTitle: 'Visakhapatnam LG Polymers Styrene Gas Leak & NGT Rs 50 Cr Penalty Order',
      solvedBy: 'District Administration, NDRF/CBRN Experts, NGT Bench & Andhra Pradesh High Court',
      whatActuallyHappened:
        'Following the May 2020 Venkatpuram styrene leak killing 11+ citizens and hospitalizing hundreds, district authorities & NDRF evacuated villages and stabilized the boiling tank with airlifted TBC inhibitor. The NGT took suo motu cognisance imposing Rs 50 crore interim damages while probes exposed missing statutory Environmental Clearances and ignited national debate upholding India\'s strict Absolute Liability rule.',
      newsArticle: {
        headline: 'Visakhapatnam LG Polymers Styrene Gas Leak & NGT Absolute Liability Action',
        source: 'Wikipedia · Industrial & Environmental Disaster Dossier',
        date: 'May 2020 Case Archive',
        url: 'https://en.wikipedia.org/wiki/Visakhapatnam_gas_leak',
        excerpt: 'Detailed open dossier on the May 2020 Venkatpuram styrene leak, TBC tank stabilization, NGT Rs 50 Cr interim damages order, and Absolute Liability proceedings.',
      },
    },
    options: [
      'Accept "Act of God" lockdown excuses and let management restart tanks quietly.',
      'Evacuate villages, airlift TBC stabilizer with NDRF/CSIR, seize SCADA & MoEFCC records, seal the unit under Absolute Liability, and enforce interim NGT victim restitution.',
      'Wait for seismic sensors to investigate the rumour first.',
      'Levy a minor municipal smoke fine without stopping operations.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Immediate CBRN containment backed by India\'s uncompromising Absolute Liability principle defends citizens against hazardous industrial negligence.',
    upscEthicalPrinciple: 'Public Trust & Absolute Liability (M.C. Mehta): Corporate profit can never externalize lethal chemical risk onto innocent neighbourhoods.',
  },
];

export const TOTAL_MYSTERY_CASES = 350;

function computeLadderTier(index: number, tplTier: CaseLadderTier): CaseLadderTier {
  if (index <= 3) return 'Foundation';
  if (index <= 6) return 'Intermediate';
  if (index <= 9) return 'Advanced';
  if (index <= 12) return 'Apex';
  return tplTier;
}

export const MYSTERY_CASES_350: MysteryCaseItem[] = Array.from(
  { length: TOTAL_MYSTERY_CASES },
  (_, i) => {
    const index = i + 1;
    // Cases 1..12 align 1-to-1 with the explicit 4-tier progression (Foundation -> Intermediate -> Advanced -> Apex)
    const tplIdx = i < INVESTIGATION_TEMPLATES.length ? i : i % INVESTIGATION_TEMPLATES.length;
    const tpl = INVESTIGATION_TEMPLATES[tplIdx];
    const ladderTier = computeLadderTier(index, tpl.ladderTier);

    const difficulty: MysteryDifficulty =
      ladderTier === 'Foundation'
        ? 'Easy'
        : ladderTier === 'Intermediate'
          ? 'Moderate'
          : 'Hard';

    const unitCode = Math.floor(i / INVESTIGATION_TEMPLATES.length) + 1;

    // Preserve rotated options + balanced optimalOptionIndex cleanly for baseline audit invariant
    const shift = (i + unitCode) % tpl.options.length;
    const rotatedOptions = tpl.options.map((_, oi) => tpl.options[(oi + shift) % tpl.options.length]);
    const rotatedOptimalIdx =
      (tpl.optimalOptionIndex - shift + tpl.options.length) % tpl.options.length;

    const modelSteps = [
      `Evidence Preservation: ${tpl.actionPlan5Phase.evidencePreservation}`,
      `Inter-Agency Coordination: ${tpl.actionPlan5Phase.interAgencyCoordination}`,
      `Legal Sections: ${tpl.actionPlan5Phase.legalSections}`,
      `Citizen Protection: ${tpl.actionPlan5Phase.citizenProtection}`,
      `Long-Term Systemic Fix: ${tpl.actionPlan5Phase.longTermSystemicFix}`,
    ];

    return {
      index,
      id: `case-${String(index).padStart(3, '0')}`,
      difficulty,
      ladderTier,
      urgencyLevel: tpl.urgencyLevel,
      domain: tpl.domain,
      title:
        unitCode === 1
          ? tpl.titleStem
          : `${tpl.titleStem} · Dispatch Series ${String(unitCode).padStart(2, '0')}`,
      roleAssigned: tpl.roleAssigned,
      districtContext: tpl.incidentLocation,
      incidentWindow: tpl.incidentWindow,
      incidentLocation: tpl.incidentLocation,
      mysteryBrief: tpl.briefPattern(difficulty, unitCode),
      incidentTimeline: tpl.incidentTimeline,
      witnessStatements: tpl.witnessStatements,
      evidenceClues: tpl.evidenceClues,
      coreCrimeSummary: tpl.coreCrimeSummary,
      coreDetectionKeywords: tpl.coreDetectionKeywords,
      redHerringSummary: tpl.redHerringSummary,
      redHerringTrapKeywords: tpl.redHerringTrapKeywords,
      hiddenClue: tpl.hiddenClue,
      stakeholders: tpl.stakeholders,
      constraints: tpl.constraints,
      legalFramework: tpl.legalFramework,
      competingPressures: tpl.competingPressures,
      actionPlan5Phase: tpl.actionPlan5Phase,
      modelSteps,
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

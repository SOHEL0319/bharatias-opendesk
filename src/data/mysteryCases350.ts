export type MysteryDifficulty = 'Easy' | 'Moderate' | 'Hard';

export type MysteryDomain =
  | 'Ethics & Integrity'
  | 'Law & Crisis Command'
  | 'Disaster & Field Governance'
  | 'Policy & Public Finance';

export interface MysteryCaseItem {
  index: number; // 1..350
  id: string;
  difficulty: MysteryDifficulty;
  domain: MysteryDomain;
  title: string;
  roleAssigned: string;
  districtContext: string;
  mysteryBrief: string;
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  options: string[];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

interface CaseScenarioTemplate {
  domain: MysteryDomain;
  roleAssigned: string;
  titleStem: string;
  briefPattern: (ctx: DistrictSetting, difficulty: MysteryDifficulty, v: number) => string;
  hiddenClue: string;
  stakeholders: string[];
  constraints: string[];
  options: [string, string, string, string];
  optimalOptionIndex: number;
  resolutionVerdict: string;
  upscEthicalPrinciple: string;
}

interface DistrictSetting {
  place: string;
  sector: string;
  triggerStat: string;
}

const DISTRICT_SETTINGS: DistrictSetting[] = [
  { place: 'Kaveri Delta Sub-Division', sector: 'Public Distribution & Grain Storage', triggerStat: '420 quintals unverified' },
  { place: 'Satpura Tribal Block', sector: 'MGNREGS & Minor Forest Produce', triggerStat: '180 muster rolls duplicated' },
  { place: 'Eastern Coastal Tehsil', sector: 'Cyclone Shelter & Relief Logistics', triggerStat: '36 hours to landfall' },
  { place: 'North Border Industrial Belt', sector: 'Hazardous Effluent & Licensing', triggerStat: 'groundwater TDS spike 3x' },
  { place: 'Vidarbha Agrarian District', sector: 'Crop Insurance & Canal Release', triggerStat: '640 farmer petitions pending' },
  { place: 'Himalayan Transit Valley', sector: 'Landslide Clearance & Pilgrimage Safety', triggerStat: '14,000 stranded commuters' },
  { place: 'Deccan Municipal Corporation', sector: 'Smart Streetlight & E-Tender Audit', triggerStat: 'Rs 4.8 Cr variation claim' },
  { place: 'Chotanagpur Mining Subdivision', sector: 'District Mineral Foundation & SchoolInfra', triggerStat: 'zero utilisation in 3 blocks' },
  { place: 'Doab Highway Corridor', sector: 'Highway Land Compensation & Revenue Mutation', triggerStat: '42 disputed title deeds' },
  { place: 'Brahmaputra Riverine Char', sector: 'Mobile Health Boat & Cold-Chain Vaccines', triggerStat: 'solar freezer outage logged' },
];

const CASE_TEMPLATES: CaseScenarioTemplate[] = [
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'Sub-Divisional Magistrate (SDM)',
    titleStem: 'Phantom Ration Card Audit Anomaly',
    briefPattern: (ctx, diff) =>
      `During a quarterly food-security review in ${ctx.place}, biometric logs reveal ${ctx.triggerStat} occurring strictly at 02:15 AM across three adjacent fair-price shops while beneficiaries claim zero grain receipt. ${
        diff === 'Hard'
          ? 'A locally influential contractor warns that freezing supply will spark protests ahead of local elections.'
          : 'Shop dealers cite "night server sync delays" and request manual clearance.'
      }`,
    hiddenClue: 'Check PoS device GPS coordinates + e-KYC offline override logs; legitimate rural shops never transact at 02:15 AM consecutively across 3 booths.',
    stakeholders: ['BPL Cardholder Families', 'Fair Price Shop Dealers', 'District Supply Officer', 'Block Data Operator'],
    constraints: ['Essential Commodities Act SOP', 'Zero disruption to genuine ration families', '72-hour verification window'],
    options: [
      'Quietly approve manual overrides for 30 days to avoid local controversy while warning dealers verbally.',
      'Immediately seal PoS terminals, audit device GPS/biometric logs, deploy mobile backup distribution so families still receive grain, and suspend complicit licenses under due process.',
      'Cancel all BPL cards linked to the three shops pending a 6-month Vigilance inquiry.',
      'Transfer the Block Data Operator without auditing stock or biometric logs.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Preserving food access for innocent citizens while freezing tainted biometric logs and launching forensic e-PoS audit balances compassion with strict administrative integrity.',
    upscEthicalPrinciple: '2nd ARC Probity & Compassion: Never punish vulnerable citizens for dealer/system fraud; isolate corrupt nodes swiftly via verifiable logs.',
  },
  {
    domain: 'Disaster & Field Governance',
    roleAssigned: 'District Collector / DDMA Chairperson',
    titleStem: 'Pre-Landfall Triage & Relief Dispatch Lock',
    briefPattern: (ctx, diff) =>
      `IMD issues a red alert in ${ctx.place} (${ctx.triggerStat}). Two critical bridges have weight limits, forcing a choice between immediate evacuation buses for low-lying hamlets or heavy generator convoys demanded by a major industrial park. ${
        diff === 'Hard'
          ? 'Simultaneously, false dam-breach rumours spread on encrypted messaging groups triggering highway gridlock.'
          : 'Shelter volunteers report medical oxygen cylinders running low at two primary health centres.'
      }`,
    hiddenClue: 'Life safety under Disaster Management Act 2005 overrides commercial power continuity; pre-positioned HAM radio + verified official bulletins neutralize panic rumors.',
    stakeholders: ['Coastal/Lowland Families', 'NDRF/SDRF Teams', 'District Health Officer', 'Local Media & Citizens'],
    constraints: ['NDMA Life-First Triage', 'Bridge load ceiling 12 tonnes', 'Communication blackout risk'],
    options: [
      'Prioritise heavy industrial generators first since industrial losses impact district revenue.',
      'Enforce DDMA Life-First triage: route light evacuation + oxygen vans first, issue timed verified official bulletins to quash dam rumours, and clear emergency corridors via police.',
      'Wait for State Secretariat written approval before restricting bridge traffic or issuing advisories.',
      'Shut down all telecom towers across the district indefinitely without providing emergency helplines.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Statutory DDMA authority mandates human life protection and medical continuity first, paired with transparent proactive communication to prevent stampede/rumour panic.',
    upscEthicalPrinciple: 'Constitutional Right to Life (Article 21) & DM Act 2005 Section 30: Preventive public triage + verified crisis communication.',
  },
  {
    domain: 'Law & Crisis Command',
    roleAssigned: 'Superintendent of Police / Joint Magistrate',
    titleStem: 'Viral Deepfake Provocation Near Heritage Market',
    briefPattern: (ctx, diff) =>
      `At 18:40 in ${ctx.place}, an edited audio-video clip alleging temple/shrine vandalism triggers crowds near a congested market. ${
        diff === 'Hard'
          ? 'Your cyber team confirms the clip metadata originates outside the state, while a local faction demands immediate preventive arrests of rival traders within an hour.'
          : 'Foot-patrol constables report peaceful shopkeepers asking for clarity before closing stalls.'
      }`,
    hiddenClue: 'Verify site CCTV timestamp + Peace Committee visual walkthrough immediately; arresting innocent rivals validates false rumours and escalates tension.',
    stakeholders: ['Market Traders', 'District Peace Committee', 'Cyber Crime Cell', 'Commuters & Residents'],
    constraints: ['BNSS Preventive Powers', 'Proportionality (Anuradha Bhasin)', 'Zero custodial overreach'],
    options: [
      'Conduct mass preventive arrests of 50 bystanders based solely on social media rumours.',
      'Verify live ground facts via station CCTV, publish timestamped joint Peace Committee video verification, trace the source IP under BNSS/IT Act, and deploy measured flag marches.',
      'Ignore the gathering overnight hoping the crowd disperses on its own.',
      'Order indiscriminate lathi-charge before verifying whether market property is actually safe.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Rapid ground-truth verification, transparent Peace Committee reassurance, and targeted cyber attribution neutralize artificial provocation without violating proportionality.',
    upscEthicalPrinciple: 'Rule of Law & Proportionality Principle: Evidence-based policing + community trust beats sweeping coercive sweeps.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'CEO Zilla Parishad / Municipal Commissioner',
    titleStem: 'Split-Tender Cartel Pattern in Rural Works',
    briefPattern: (ctx, diff) =>
      `Reviewing ${ctx.sector} in ${ctx.place} (${ctx.triggerStat}), you notice six road-repair tenders all priced at Rs 4.95 lakh—just Rs 5,000 below the Rs 5 lakh e-procurement threshold—awarded to three firms sharing one bank signatory. ${
        diff === 'Hard'
          ? 'Files carry countersignatures of a retiring senior engineer who is family to an elected committee member.'
          : 'Field inspection shows half the culverts lack cured concrete.'
      }`,
    hiddenClue: 'Systematic sub-threshold tender splitting + common beneficial bank signatory = classic GFR 2017 procurement evasion.',
    stakeholders: ['Gram Sabhas & Villagers', 'District Audit Cell', 'Local Contractors', 'State Finance Oversight'],
    constraints: ['General Financial Rules (GFR 2017)', 'Preservation of digital audit trail', 'Completion of stalled village roads'],
    options: [
      'Clear final bills with a 2% penalty so the financial year budget does not lapse.',
      'Hold pending payments, document split-tender & common-signatory evidence for vigilance/audit, blacklist verified shell bidders after show-cause, and re-tender consolidated package transparently on e-procurement.',
      'Allow contractors to submit backdated invoices splitting the amount further.',
      'Cancel public road construction in the block permanently for five years.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Enforcing GFR Rule 149/150 against artificial splitting protects public exchequer probity while consolidated e-tendering completes civic roads fairly.',
    upscEthicalPrinciple: 'Financial Propriety & Transparency (GFR 2017): Fiscal accountability cannot be traded for year-end expenditure targets.',
  },
  {
    domain: 'Ethics & Integrity',
    roleAssigned: 'District Vigilance & Grievance Officer',
    titleStem: 'Whistleblower Transfer Threat During Pollution Audit',
    briefPattern: (ctx, diff) =>
      `A junior lab analyst in ${ctx.place} submits sealed water-toxicity readings (${ctx.triggerStat}) implicating an influential industrial unit that employs 1,800 residents. Within 48 hours, an informal note seeks her "routine transfer" to a remote outpost. ${
        diff === 'Hard'
          ? 'The unit’s association offers a CSR donation for your flagship school initiative if re-testing is delayed by one quarter.'
          : 'Villagers downstream report rising skin rashes and livestock distress.'
      }`,
    hiddenClue: 'Independent third-party NABL split-sampling protects both public health and fair industrial hearing while shielding the whistleblower from retaliatory transfer.',
    stakeholders: ['Downstream Farmers & Children', 'Junior Lab Analyst', '1,800 Factory Workers', 'State Pollution Control Board'],
    constraints: ['Water (Prevention & Control of Pollution) Act 1974', 'Whistleblower protection', 'Natural justice for unit hearing'],
    options: [
      'Accept the CSR school donation and defer lab testing for 90 days.',
      'Reject CSR quid-pro-quo, stay the retaliatory transfer, order blind NABL third-party effluent audit with SPCB show-cause notice and interim safe-water tankers for villages.',
      'Approve the analyst’s immediate transfer to avoid administrative friction.',
      'Leak unverified raw notes to social media without conducting statutory sample sealing.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Shielding the internal whistleblower, rejecting conflict-of-interest CSR inducements, and following statutory SPCB testing uphold constitutional integrity and environmental justice.',
    upscEthicalPrinciple: 'Public Trust Doctrine (M.C. Mehta) & Nolan Integrity: Institutional courage + fair statutory procedure.',
  },
  {
    domain: 'Disaster & Field Governance',
    roleAssigned: 'Integrated Tribal Development Officer',
    titleStem: 'FRA Community Rights vs Urgent Forest Check-Dam',
    briefPattern: (ctx, diff) =>
      `In ${ctx.place} (${ctx.triggerStat}), summer drought threatens drinking wells across five forest-fringe hamlets. The Irrigation wing wants to construct a concrete weir on common forest land immediately without convening the Gram Sabha. ${
        diff === 'Hard'
          ? 'Youth groups block survey pegs fearing loss of sacred grove and tendu-leaf access unless statutory consent is recorded.'
          : 'Panchayat elders agree a small check-dam helps, provided site placement respects seasonal grazing.'
      }`,
    hiddenClue: 'Gram Sabha resolution under PESA/FRA takes 72 hours and unlocks local labour ownership while preventing months of litigation.',
    stakeholders: ['Forest-Dwelling Families', 'Gram Sabha Elders', 'Forest & Irrigation Departments', 'MGNREGS Job-Card Holders'],
    constraints: ['Forest Rights Act 2006 & PESA 1996', 'Monsoon deadline in 45 days', 'Zero sacred-grove encroachment'],
    options: [
      'Deploy police protection to force survey pegs without calling a Gram Sabha.',
      'Convene an urgent joint Gram Sabha + technical walk within 72 hours, jointly shift the check-dam alignment outside sacred groves, record statutory FRA consent, and build via MGNREGS.',
      'Abandon drought mitigation completely until the next state budget cycle.',
      'Delegate alignment decisions exclusively to an outside private contractor.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Co-designing the micro-watershed with statutory Gram Sabha consent respects PESA/FRA jurisprudence and ensures faster, conflict-free drought relief.',
    upscEthicalPrinciple: 'Niyamgiri Precedent (PESA/FRA): Democratic consent is a governance accelerator, not an obstacle.',
  },
  {
    domain: 'Policy & Public Finance',
    roleAssigned: 'District Health & Digital Nodal Officer',
    titleStem: 'Dead-Zone Cold Chain & Offline Tele-Clinic Puzzle',
    briefPattern: (ctx, diff) =>
      `A surprise audit of ${ctx.sector} in ${ctx.place} shows vaccine potency alerts alongside citizen complaints that OTP-mandatory portals drop elderly patients living in zero-connectivity pockets (${ctx.triggerStat}). ${
        diff === 'Hard'
          ? 'Vendor dashboards falsely show "100% uptime" because offline sensors cached stale green readings from three weeks earlier.'
          : 'ASHA workers already walk 8 km with paper registers that are never reconciled digitally.'
      }`,
    hiddenClue: 'Compare physical Vaccine Vial Monitor (VVM) colour strips + telemetry heartbeat timestamps instead of trusting summary dashboard uptime.',
    stakeholders: ['Rural Infants & Elderly', 'ASHA & ANM Workers', 'Cold-Chain Vendor', 'State Health Mission'],
    constraints: ['Universal Immunization SOP', 'Puttaswamy non-exclusion rule', 'Real cold-chain potency verification'],
    options: [
      'Trust the vendor green dashboard and reprimand ASHA workers for filing complaints.',
      'Quarantine suspect batches by physical VVM checks, switch zero-network hubs to assisted offline ration/health tokens synced weekly, and penalise telemetry spoofing under SLA.',
      'Mandate smartphone OTP verification before any emergency vaccination.',
      'Stop rural outreach camps until 5G fibre reaches every char/hamlet.',
    ],
    optimalOptionIndex: 1,
    resolutionVerdict:
      'Cross-verifying digital telemetry against physical VVM indicators and preserving human/offline fallbacks enforces Article 21 welfare access without exclusion.',
    upscEthicalPrinciple: 'Inclusive Digital Governance (Puttaswamy): Technology must include last-mile citizens, never gatekeep essential rights.',
  },
];

export const TOTAL_MYSTERY_CASES = 350;

export const MYSTERY_CASES_350: MysteryCaseItem[] = Array.from(
  { length: TOTAL_MYSTERY_CASES },
  (_, i) => {
    const index = i + 1;
    const difficulty: MysteryDifficulty =
      index <= 115 ? 'Easy' : index <= 235 ? 'Moderate' : 'Hard';
    const tpl = CASE_TEMPLATES[(i + Math.floor(i / 7)) % CASE_TEMPLATES.length];
    const ctx = DISTRICT_SETTINGS[(i * 3 + Math.floor(i / 10)) % DISTRICT_SETTINGS.length];
    const variantCode = Math.floor(i / CASE_TEMPLATES.length) + 1;

    const shift = (i + variantCode) % tpl.options.length;
    const rotatedOptions = tpl.options.map((_, oi) => tpl.options[(oi + shift) % tpl.options.length]);
    const rotatedOptimalIdx = (tpl.optimalOptionIndex - shift + tpl.options.length) % tpl.options.length;

    return {
      index,
      id: `case-${String(index).padStart(3, '0')}`,
      difficulty,
      domain: tpl.domain,
      title: `${tpl.titleStem} · Unit ${String(variantCode).padStart(2, '0')}`,
      roleAssigned: tpl.roleAssigned,
      districtContext: `${ctx.place} (${ctx.sector})`,
      mysteryBrief: `${tpl.briefPattern(ctx, difficulty, i)} [Dispatch Ref: M-${String(index).padStart(3, '0')} · ${tpl.roleAssigned}]`,
      hiddenClue: tpl.hiddenClue,
      stakeholders: tpl.stakeholders,
      constraints: tpl.constraints,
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

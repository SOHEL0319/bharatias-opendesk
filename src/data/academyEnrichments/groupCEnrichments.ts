import { AcademyUnitEnrichment } from '../../types/curriculum';

/**
 * Compact curated specification per unit for Levels 11–20 (`gold_*_06..10`),
 * expanded deterministically into the full AcademyUnitEnrichment 3-tier schema.
 * Keeps Levels 11–20 lazily chunked while ensuring zero shallow/generic entries.
 */
interface GroupCSpec {
  definition: string;
  background: string;
  whyItMatters: string;
  subtopicA: { title: string; explanation: string; points: [string, string][]; refs: string[] };
  subtopicB: { title: string; explanation: string; points: [string, string][]; refs: string[] };
  table: { caption: string; columns: [string, string, string]; rows: [string, string, string][] };
  examples: [
    { title: string; tag: string; narrative: string; takeaway: string },
    { title: string; tag: string; narrative: string; takeaway: string },
  ];
  trap: { pair: string; check: string };
  mains: {
    paper: string;
    prompt: string;
    intro: string;
    dims: [string, string, string];
    wayForward: string;
  };
  facts: [string, string, string];
  hook: string;
  mcq: {
    question: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
  };
}

function buildEnrichment(spec: GroupCSpec): AcademyUnitEnrichment {
  return {
    coreContext: {
      definition: spec.definition,
      background: spec.background,
      whyItMatters: spec.whyItMatters,
    },
    structuredSubtopics: [
      {
        title: spec.subtopicA.title,
        explanation: spec.subtopicA.explanation,
        keyPoints: spec.subtopicA.points.map(([lead, detail]) => ({ lead, detail })),
        references: spec.subtopicA.refs,
      },
      {
        title: spec.subtopicB.title,
        explanation: spec.subtopicB.explanation,
        keyPoints: spec.subtopicB.points.map(([lead, detail]) => ({ lead, detail })),
        references: spec.subtopicB.refs,
      },
    ],
    comparisonTable: {
      caption: spec.table.caption,
      columns: spec.table.columns,
      rows: spec.table.rows,
    },
    realWorldExamples: spec.examples.map((ex) => ({
      title: ex.title,
      contextTag: ex.tag,
      narrative: ex.narrative,
      takeaway: ex.takeaway,
    })),
    prelimsTrapAlerts: [
      {
        confusionPair: spec.trap.pair,
        realityCheck: spec.trap.check,
      },
    ],
    mainsAngle: {
      paperTag: spec.mains.paper,
      marksLabel: '10 Marks · 150 Words',
      questionPrompt: spec.mains.prompt,
      introHook: spec.mains.intro,
      bodyDimensions: spec.mains.dims,
      wayForward: spec.mains.wayForward,
    },
    detailedHierarchy: {
      definitions: [spec.definition],
      causesOrDrivers: [spec.background],
      coreFeatures: [
        ...spec.subtopicA.points.map(([l, d]) => `${l}: ${d}`),
        ...spec.subtopicB.points.map(([l, d]) => `${l}: ${d}`),
      ],
      significance: [spec.whyItMatters, spec.examples[0].takeaway],
      challenges: [spec.trap.check],
      reformsAndWayForward: [spec.mains.wayForward],
      keyFactsArticlesDates: spec.facts,
    },
    shortNotesCard: {
      keyTakeaways: [
        ...spec.subtopicA.points.slice(0, 2).map(([l, d]) => `${l} — ${d}`),
        ...spec.subtopicB.points.slice(0, 2).map(([l, d]) => `${l} — ${d}`),
      ],
      mustRememberFacts: spec.facts,
      memoryHook: spec.hook,
      quickSelfCheck: spec.mcq,
    },
  };
}

const RAW_SPECS: Record<string, GroupCSpec> = {
  gold_pol_06: {
    definition:
      'Indian secularism guarantees principled State neutrality combined with positive reform (Art. 25–28), minority cultural safeguards (Art. 29–30), and writ remedies (Art. 32/226).',
    background:
      'Unlike strict French/US church–state walls, India crafted "principled distance" to protect minority identity while abolishing regressive social practices like untouchability.',
    whyItMatters:
      'UPSC frequently compares Art. 32 (Supreme Court, Fundamental Rights only) with Art. 226 (High Courts, FRs + legal rights) and distinguishes Art. 29 vs Art. 30 beneficiaries.',
    subtopicA: {
      title: 'Articles 25–30: Religious Freedom & Minority Protections',
      explanation: 'Balances individual conscience with community institutional autonomy subject to public order, morality, and health.',
      points: [
        ['Article 25', 'Freedom of conscience and right to profess, practice, and propagate religion (excludes coercive conversion).'],
        ['Article 29', 'Applies to ANY section of citizens residing in India with distinct language, script, or culture—not only minorities.'],
        ['Article 30', 'Grants religious and linguistic minorities the right to establish and administer educational institutions.'],
      ],
      refs: ['S.R. Bommai (1994)', 'T.M.A. Pai Foundation (2002)', 'Indian Young Lawyers Assn. (2018)'],
    },
    subtopicB: {
      title: 'Five Constitutional Writs (Art. 32 & Art. 226)',
      explanation: 'Dr. Ambedkar called Article 32 the "heart and soul" of the Constitution because rights without remedies are mere declarations.',
      points: [
        ['Habeas Corpus & Mandamus', 'Habeas protects liberty even against private individuals; Mandamus commands public officials to perform legal duty (not against President/Governors).'],
        ['Prohibition vs Certiorari', 'Prohibition stops ongoing excess jurisdiction in lower courts/tribunals; Certiorari quashes completed orders for jurisdictional error.'],
        ['Quo-Warranto', 'Questions by what legal authority a person occupies a substantive public office; any public-spirited citizen can seek it.'],
      ],
      refs: ['Art. 32 (Heart & Soul)', 'Art. 226 (Wider Writ Jurisdiction)', 'Kesavananda Bharati (1973)'],
    },
    table: {
      caption: 'Writ Jurisdiction: Supreme Court (Art. 32) vs High Court (Art. 226)',
      columns: ['Feature', 'Supreme Court (Art. 32)', 'High Court (Art. 226)'],
      rows: [
        ['Scope of Rights', 'Only Fundamental Rights (Part III)', 'Fundamental Rights + ordinary legal rights'],
        ['Territorial Reach', 'All-India jurisdiction', 'State territory or where cause of action arises'],
        ['Discretionary Status', 'Itself a Fundamental Right (cannot refuse FR remedy)', 'Discretionary constitutional remedy'],
      ],
    },
    examples: [
      {
        title: 'Habeas Corpus Expansion During Habeas Litigation',
        tag: 'India · Personal Liberty',
        narrative: 'Courts routinely entertain Habeas Corpus petitions even via simple letters when illegal detention by police or private parties is alleged.',
        takeaway: 'Habeas Corpus is the only writ available against both State authorities and private detention.',
      },
      {
        title: 'Essential Religious Practices Doctrine (Art. 25)',
        tag: 'Constitutional Morality',
        narrative: 'In Shirur Mutt (1954) and subsequent benches, courts examined whether a ritual is integral to religion or secular/administrable by law.',
        takeaway: 'Shows India’s reformist secularism allowing State regulation of temple administration & social reform.',
      },
    ],
    trap: {
      pair: 'Article 29 beneficiaries vs Article 30 beneficiaries',
      check: 'Article 29 covers "any section of citizens" (including majority groups protecting culture), whereas Article 30 exclusively applies to religious and linguistic minorities.',
    },
    mains: {
      paper: 'GS-II · Indian Polity',
      prompt: 'How is Indian secularism distinct from the Western model? Examine how Art. 32 & 226 safeguard both liberty and institutional pluralism.',
      intro: 'Define Indian secularism as "principled distance" anchored in Sarva Dharma Sambhava and Part III guarantees.',
      dims: [
        'Positive reform vs strict separation wall.',
        'Art. 29–30 pluralism protecting linguistic and religious schools.',
        'Writ remedies translating text into enforceable dignity.',
      ],
      wayForward: 'Ensure transparent statutory guidelines for uniform civil fairness alongside respectful minority dialogue.',
    },
    facts: [
      'Writ of Prohibition = preventive (during proceeding); Certiorari = preventive + curative (quashes order).',
      'Mandamus cannot issue against private individuals without public duty, President, or Governors.',
      'Constitution defines neither "minority" nor "secularism" textually inside Art. 29–30.',
    ],
    hook: 'H-M-P-C-Q = Habeas (Have body), Mandamus (We command), Prohibition (Prevent), Certiorari (Quash), Quo-Warranto (What authority).',
    mcq: {
      question: 'Which constitutional writ can be issued against a private individual holding someone in unlawful confinement?',
      options: ['Habeas Corpus', 'Quo-Warranto', 'Certiorari', 'Prohibition'],
      correctIndex: 0,
      explanation: 'Habeas Corpus lies against both State officials and private individuals detaining a person without lawful authority.',
    },
  },

  gold_pol_07: {
    definition:
      'Part IV (DPSPs, Art. 36–51) sets positive socio-economic directives for governance, while Part IVA (Art. 51A) lists 11 non-justiciable Fundamental Duties of citizens.',
    background:
      'DPSPs drew inspiration from the 1937 Irish Constitution (sourced earlier from Spain); Fundamental Duties were added by the 42nd Amendment (1976) on Swaran Singh Committee advice.',
    whyItMatters:
      'Prelims routinely tests which DPSP articles were added by 42nd, 44th, 86th, and 97th Amendments and distinguishes justiciable Part III vs non-justiciable Part IV/IVA.',
    subtopicA: {
      title: 'Classification & Amendments of DPSPs (Art. 36–51)',
      explanation: 'Scholars group DPSPs into Socialistic, Gandhian, and Liberal-Intellectual strands to guide Parliament and State Assemblies.',
      points: [
        ['42nd Amendment (1976)', 'Added Art. 39(f) child development, Art. 39A free legal aid, Art. 43A worker participation, and Art. 48A environment protection.'],
        ['44th & 86th Amendments', '44th added Art. 38(2) to minimize income/status inequalities; 86th (2002) altered Art. 45 to cover early childhood care under age 6.'],
        ['97th Amendment (2011)', 'Added Art. 43B promoting voluntary formation and democratic management of cooperative societies.'],
      ],
      refs: ['Minerva Mills (1980)', 'Article 37 (Fundamental in Governance)', 'Article 51 (International Peace)'],
    },
    subtopicB: {
      title: 'Fundamental Duties (Art. 51A) & Harmony Doctrine',
      explanation: 'Fundamental Rights and Duties act as correlative wheels; courts harmonize Part III and Part IV rather than subordinating rights.',
      points: [
        ['Original 10 + 11th Duty', 'Swaran Singh recommended 8 duties (with penalty tax ideas rejected); 42nd enacted 10; 86th Amendment (2002) added 51A(k) education duty.'],
        ['Scientific Temper & Heritage', '51A(h) calls for scientific temper and inquiry; 51A(g) protects forests, lakes, rivers, and wildlife with compassion for living creatures.'],
        ['Enforceability via Statutes', 'Though not directly justiciable, Parliament enforces duties via Flag Code, Wildlife Protection Act, and Prevention of Insults to National Honour Act.'],
      ],
      refs: ['Swaran Singh Committee (1976)', 'Verma Committee on Fundamental Duties (1999)', '86th Constitutional Amendment (2002)'],
    },
    table: {
      caption: 'Fundamental Rights vs Directive Principles vs Fundamental Duties',
      columns: ['Dimension', 'Fundamental Rights (Part III)', 'DPSPs (Part IV) & Duties (IVA)'],
      rows: [
        ['Justiciability', 'Enforceable directly under Art. 32/226', 'Non-justiciable (moral & political sanctions)'],
        ['Nature of Mandate', 'Mostly negative restraints on State power', 'Positive State welfare goals & citizen civic duties'],
        ['Citizen Scope', 'Art. 15, 16, 19, 29, 30 citizens only; others for all', 'Fundamental Duties apply exclusively to Indian citizens'],
      ],
    },
    examples: [
      {
        title: 'NALSA & Lok Adalats Operationalizing Article 39A',
        tag: 'India · Access to Justice',
        narrative: 'Added by the 42nd Amendment, Article 39A inspired the Legal Services Authorities Act (1987), creating free legal aid for vulnerable litigants.',
        takeaway: 'Demonstrates how non-justiciable DPSPs shape landmark binding welfare statutes.',
      },
      {
        title: 'Minerva Mills (1980) Harmony Principle',
        tag: 'Judicial Balance',
        narrative: 'The Supreme Court struck down unchecked Art. 31C primacy, holding that India’s Constitution rests on the bedrock of balance between Part III and Part IV.',
        takeaway: 'Neither FRs nor DPSPs hold absolute supremacy; welfare laws must respect Basic Structure.',
      },
    ],
    trap: {
      pair: 'Gandhian vs Liberal DPSP Amendments',
      check: 'Art. 48 (cow slaughter prohibition) was original, whereas Art. 48A (forests & wildlife environment protection) came via the 42nd Amendment (1976).',
    },
    mains: {
      paper: 'GS-II · Constitutional Framework',
      prompt: 'Evaluate how DPSPs and Fundamental Duties together transform formal political democracy into socio-economic democracy in India.',
      intro: 'Quote Granville Austin’s description of Part III and Part IV as the "Conscience of the Constitution".',
      dims: [
        'Welfare architecture: Panchayats (Art. 40), MGNREGA (Art. 41), RTE (Art. 45/21A), Legal Aid (Art. 39A).',
        'Minerva Mills harmony preserving individual liberty during welfare legislation.',
        'Civic responsibility under Art. 51A reinforcing environmental & public-property stewardship.',
      ],
      wayForward: 'Embed Verma Committee civic awareness in school curricula without turning Art. 51A into punitive censorship.',
    },
    facts: [
      '42nd Amendment added Art. 39(f), 39A, 43A, 48A, and Part IVA (Art. 51A).',
      '11th Fundamental Duty 51A(k) added by 86th Amendment (2002) for ages 6–14 education.',
      'Uniform Civil Code (Art. 44) & Separation of Judiciary from Executive (Art. 50) are Liberal-Intellectual DPSPs.',
    ],
    hook: '42nd = "39A, 43A, 48A + 51A" (A-for-Amendment-42); 86th = "45 + 21A + 51A(k)" Education trio.',
    mcq: {
      question: 'Which constitutional amendment inserted Article 43B relating to promotion of cooperative societies?',
      options: ['42nd Amendment, 1976', '44th Amendment, 1978', '86th Amendment, 2002', '97th Amendment, 2011'],
      correctIndex: 3,
      explanation: 'The 97th Constitutional Amendment Act, 2011 inserted Article 43B in Part IV and added "co-operative societies" under Article 19(1)(c).',
    },
  },

  gold_pol_08: {
    definition:
      'India’s Parliamentary executive splits authority between the Constitutional Head of State (President) and the politically accountable real executive (Prime Minister & Council of Ministers).',
    background:
      'Rooted in the 1919/1935 parliamentary familiarity and Dr. Ambedkar’s preference for daily legislative accountability over fixed-term US presidential stability.',
    whyItMatters:
      'UPSC closely examines Art. 74 ("aid and advice"), Art. 75 collective responsibility, Art. 78 PM communication duties, and Presidential electoral/veto/ordinance powers.',
    subtopicA: {
      title: 'President: Election, Impeachment & Constitutional Discretion',
      explanation: 'The President is indirectly elected by proportional representation with single transferable vote to preserve federal consensus without rivaling the PM.',
      points: [
        ['Electoral College (Art. 54)', 'Includes ONLY elected MPs of both Houses + elected MLAs of States + Delhi, Puducherry (70th Am.) & J&K UT; excludes all nominated MPs/MLAs and MLCs.'],
        ['Impeachment (Art. 61)', 'Only on "violation of the Constitution"; initiated in EITHER House with 14-day notice by 1/4th members and passed by 2/3rd of TOTAL membership of both Houses.'],
        ['Art. 74 Binding Advice', '42nd Amendment made Cabinet advice binding; 44th Amendment allowed President ONE reconsideration before mandatory assent.'],
      ],
      refs: ['Article 54 & 55', 'Article 61 (Impeachment)', 'Article 74 & 75', 'Article 123 (Ordinances)'],
    },
    subtopicB: {
      title: 'Prime Minister & Council of Ministers (COM)',
      explanation: 'Collective responsibility to the Lok Sabha ensures ministers swim or sink together as a unified executive team.',
      points: [
        ['91st Amendment Cap (2003)', 'Total Council of Ministers including PM shall NOT exceed 15% of the total strength of the Lok Sabha.'],
        ['Individual vs Collective Responsibility', 'Art. 75(3): COM collectively responsible to Lok Sabha ONLY (not Rajya Sabha); Art. 75(2): Ministers hold office during President’s pleasure (on PM advice).'],
        ['PM Duties (Art. 78)', 'Channel between Cabinet and President; communicates all COM decisions and furnishes information if the President requires reconsideration.'],
      ],
      refs: ['Article 75(3) Collective Responsibility', '91st Amendment (2003)', 'Article 111 Veto Powers'],
    },
    table: {
      caption: 'Presidential Veto & Ordinance Rules (Art. 111 & 123)',
      columns: ['Bill / Instrument Type', 'Return for Reconsideration?', 'Constitutional Rule'],
      rows: [
        ['Ordinary Bill (Art. 111)', 'Yes (Suspensive Veto — once)', 'Must give assent if Parliament repasses it by simple majority'],
        ['Money Bill (Art. 110)', 'No', 'Introduced with prior recommendation; can approve or withhold (rare), never return'],
        ['Constitutional Amendment (Art. 368)', 'No (24th Amendment, 1971)', 'President MUST give assent; neither pocket nor suspensive veto applies'],
      ],
    },
    examples: [
      {
        title: 'Cooper Case (1970) & D.C. Wadhwa (1987) on Ordinances',
        tag: 'India · Executive Accountability',
        narrative: 'The Supreme Court held that re-promulgating ordinances repeatedly without placing them before the legislature is a "fraud on the Constitution".',
        takeaway: 'Art. 123 ordinance power is strictly co-extensive with Parliament’s legislative competence and expires 6 weeks after reassembly.',
      },
      {
        title: '1990s Coalition Caretaker Conventions',
        tag: 'Situational Discretion',
        narrative: 'During hung Parliaments in 1989–1998, Presidents exercised situational discretion to invite leaders able to demonstrate a Lok Sabha floor majority.',
        takeaway: 'When no single party wins clear seats, Presidential discretion awakens within constitutional propriety.',
      },
    ],
    trap: {
      pair: 'President Electoral College vs Impeachment House Composition',
      check: 'State MLAs vote in Presidential ELECTION (nominated members excluded), whereas MLAs take NO part in IMPEACHMENT—while nominated MPs DO participate in impeachment.',
    },
    mains: {
      paper: 'GS-II · Union Executive',
      prompt: 'India chose a Parliamentary Executive preferring daily responsibility over fixed stability. Discuss structural safeguards against executive overreach.',
      intro: 'Reference Ambedkar’s Constituent Assembly speech contrasting responsibility with periodic accountability.',
      dims: [
        'Daily legislative accountability via Question Hour, Adjournment, and No-Confidence motions.',
        '91st Amendment 15% cap curbing jumbo ministry patronage.',
        'Judicial review of Art. 123 ordinance repromulgation and Art. 72 mercy decisions.',
      ],
      wayForward: 'Strengthen Parliamentary Standing Committees and limit frequent ordinance promulgation to genuine urgency.',
    },
    facts: [
      'President’s veto over Constitutional Amendment Bills was abolished by the 24th Amendment Act (1971).',
      'Non-MP Minister can hold office for maximum 6 consecutive months without getting elected to either House.',
      'Joint Sitting (Art. 108) CANNOT be summoned for Money Bills or Constitutional Amendment Bills.',
    ],
    hook: 'Electoral = Elected only (MPs+MLAs); Impeachment = Parliament ONLY (Elected + Nominated MPs, zero MLAs).',
    mcq: {
      question: 'Which statement accurately describes collective responsibility of the Union Council of Ministers under Article 75(3)?',
      options: [
        'Collectively responsible to both Houses of Parliament equally',
        'Collectively responsible solely to the Lok Sabha',
        'Collectively responsible solely to the President of India',
        'Enforced through impeachment by State Legislative Assemblies',
      ],
      correctIndex: 1,
      explanation: 'Article 75(3) states explicitly that the Council of Ministers shall be collectively responsible to the House of the People (Lok Sabha).',
    },
  },

  gold_pol_09: {
    definition:
      'India’s bicameral Parliament consists of the President, Rajya Sabha (Council of States), and Lok Sabha (House of the People), enacting laws, scrutiny, and financial supply.',
    background:
      'Modeled on Westminster legislative supremacy moderated by written constitutional limits, federal Rajya Sabha representation, and Speaker certification of Money Bills.',
    whyItMatters:
      'Prelims heavily tests Money Bill (Art. 110) vs Financial Bills (Art. 117), Rajya Sabha special powers (Art. 249 & 312), and parliamentary motions/lapsing rules.',
    subtopicA: {
      title: 'Rajya Sabha vs Lok Sabha: Asymmetric Federal Design',
      explanation: 'Lok Sabha holds financial and executive-confidence primacy; Rajya Sabha safeguards State interests and legislative continuity.',
      points: [
        ['Rajya Sabha Exclusive Powers', 'Art. 249 (authorize Parliament on State List in national interest by 2/3rd present & voting) and Art. 312 (create All-India Services).'],
        ['Permanent Continuing House', 'Never dissolved; 1/3rd retire every 2 years (6-year term under RPA 1951); Vice-President is ex-officio Chairman (not a member).'],
        ['Lok Sabha Primacy', 'No-Confidence Motion & Adjournment Motion belong solely to LS; Money Bill rejection/amendment lies solely with LS.'],
      ],
      refs: ['Article 79 (Constitution of Parliament)', 'Article 108 (Joint Sitting)', 'Article 249 & 312'],
    },
    subtopicB: {
      title: 'Lawmaking Stages, Money Bills & Lapsing on Dissolution',
      explanation: 'Every bill passes First, Second (committee/clause scrutiny), and Third readings in both Houses before Presidential assent.',
      points: [
        ['Money Bill (Art. 110)', 'Speaker certifies; Lok Sabha origin only; RS can only suggest recommendations within 14 days; President cannot return it.'],
        ['Joint Sitting (Art. 108)', 'Presided by Speaker LS (never RS Chairman); decided by simple majority of total members present and voting; Ordinary & Financial Bills only.'],
        ['Lapsing on LS Dissolution', 'Bill pending in RS and NOT passed by LS does NOT lapse; Bill passed by LS and pending in RS DOES lapse.'],
      ],
      refs: ['Article 110 (Money Bill)', 'Article 117 (Financial Bills I & II)', 'Article 107 (Lapsing Rules)'],
    },
    table: {
      caption: 'Money Bill (Art. 110) vs Ordinary Bill vs Constitutional Amendment (Art. 368)',
      columns: ['Dimension', 'Money Bill (Art. 110)', 'Constitutional Amendment (Art. 368)'],
      rows: [
        ['Originating House', 'Lok Sabha ONLY (prior President nod)', 'Either Lok Sabha or Rajya Sabha (no prior nod)'],
        ['Rajya Sabha Power', '14-day advisory limit; cannot amend/reject', 'Equal power; must pass independently in both Houses'],
        ['Joint Sitting (Art. 108)', 'NOT allowed', 'NOT allowed (separate special majority required)'],
      ],
    },
    examples: [
      {
        title: 'K.S. Puttaswamy / Aadhaar Money Bill Debate',
        tag: 'India · Art. 110 Certification',
        narrative: 'Triggered constitutional scrutiny on whether broad regulatory statutes incidental to Consolidated Fund spending qualify under Article 110(1).',
        takeaway: 'Highlights why Art. 110 speaker certification and judicial review of finality clauses are frequent UPSC themes.',
      },
      {
        title: 'Historical Art. 108 Joint Sittings (1961, 1978, 2002)',
        tag: 'Legislative Deadlock Resolution',
        narrative: 'Parliament invoked Joint Sitting only three times: Dowry Prohibition (1961), Banking Service Commission Repeal (1978), and POTA (2002).',
        takeaway: 'Demonstrates rarity of Art. 108 and why Lok Sabha numerical strength usually prevails in deadlocks.',
      },
    ],
    trap: {
      pair: 'Adjournment vs Prorogation vs Dissolution (Lapsing)',
      check: 'Adjournment/Prorogation do NOT lapse bills; Dissolution lapses bills pending in LS or passed by LS & waiting in RS—NOT bills originating & still pending in RS.',
    },
    mains: {
      paper: 'GS-II · Parliament Functioning',
      prompt: 'Critically assess the declining role of Parliamentary Committees in Indian lawmaking and suggest institutional reforms.',
      intro: 'Note that Departmentally Related Standing Committees (DRSCs) enable bipartisan, detailed technical scrutiny away from floor theatrics.',
      dims: [
        'Drop in share of Bills referred to Committees compared to 2004–2014.',
        'Disruptions truncating Question Hour & Guillotine of Demand for Grants.',
        'Reform: Mandatory committee scrutiny for complex bills, dedicated research staff, and shadow Prime Minister’s Question Time.',
      ],
      wayForward: 'Establish minimum 100 annual sitting days and automatic DRSC referral for every major regulatory statute.',
    },
    facts: [
      'Quorum in each House is 1/10th (10%) of total membership including the Presiding Officer.',
      'Rajya Sabha Chairman (VP) is NOT a member of the House, yet exercises a casting vote in a tie.',
      'President’s prior assent is required before introducing Money Bill (Art. 110) and Financial Bill-I (Art. 117(1)).',
    ],
    hook: 'Pending in LS OR Passed by LS = Lapses! Untouched in RS = Survives dissolution.',
    mcq: {
      question: 'Which bill does NOT lapse upon dissolution of the Lok Sabha?',
      options: [
        'A bill pending in the Lok Sabha after introduction there',
        'A bill passed by the Lok Sabha and pending in the Rajya Sabha',
        'A bill pending in the Rajya Sabha and not passed by the Lok Sabha',
        'A bill returned to a dissolved Lok Sabha with Presidential message',
      ],
      correctIndex: 2,
      explanation: 'A bill introduced and still pending in the Rajya Sabha (not yet passed by the Lok Sabha) does not lapse when the Lok Sabha is dissolved.',
    },
  },

  gold_pol_10: {
    definition:
      'India’s integrated single judiciary (Supreme Court, High Courts, Subordinate Courts) pairs judicial review with decentralized 3-tier Panchayats (73rd Am.) and Municipalities (74th Am.).',
    background:
      'Unlike dual US federal/state court systems, India adopted unified courts while fulfilling Gandhi’s Gram Swaraj dream via Constitutional Parts IX and IXA (1992).',
    whyItMatters:
      'UPSC directly tests Supreme Court Original vs Appellate jurisdiction, Collegium vs NJAC, and Mandatory vs Voluntary provisions of 73rd/74th Amendments.',
    subtopicA: {
      title: 'Integrated Judiciary & Supreme Court Jurisdictions',
      explanation: 'Supreme Court acts as federal arbiter, final constitutional interpreter, and guardian of Fundamental Rights.',
      points: [
        ['Original Exclusive Jurisdiction (Art. 131)', 'Disputes between Centre & State(s) or State vs State on legal rights—excludes private citizens, inter-state water tribunals (Art. 262), and political questions.'],
        ['Advisory Jurisdiction (Art. 143)', 'President refers law/fact of public importance (SC may decline) or pre-constitution treaty (SC MUST advise); advice is NOT legally binding.'],
        ['Removal of Judges (Art. 124)', 'Grounded ONLY on "proved misbehaviour or incapacity" via special majority in BOTH Houses in the same session.'],
      ],
      refs: ['Article 131 (Original)', 'Article 136 (SLP)', 'Article 142 (Complete Justice)', 'Article 143 (Advisory)'],
    },
    subtopicB: {
      title: '73rd & 74th Amendments: Grassroots Third Tier (Parts IX & IXA)',
      explanation: 'Constitutionalized rural PRIs (11th Schedule, 29 items) and urban ULBs (12th Schedule, 18 items) with mandatory 5-year elections.',
      points: [
        ['Mandatory 73rd Provisions', 'Gram Sabha, 3-tier PRIs (except <20 lakh pop. states), direct election at all tiers (chairperson indirect at intermediate/district), 1/3rd women reservation, SEC & SFC every 5 years.'],
        ['Voluntary Provisions', 'MPs/MLAs voting rights in PRIs, OBC reservation (subject to Triple Test), devolution of actual financial taxes/powers from the 11th Schedule.'],
        ['PESA Act, 1996', 'Extends Part IX to 5th Schedule tribal areas empowering Gram Sabha ownership over minor forest produce and land alienation protection.'],
      ],
      refs: ['Balwant Rai Mehta (1957)', '73rd Amendment (11th Schedule)', 'PESA Act (1996)'],
    },
    table: {
      caption: 'Local Self-Government: 73rd vs 74th Constitutional Amendments',
      columns: ['Attribute', '73rd Amendment (Panchayats)', '74th Amendment (Municipalities)'],
      rows: [
        ['Part & Schedule', 'Part IX · 11th Schedule (29 subjects)', 'Part IXA · 12th Schedule (18 subjects)'],
        ['Base Assembly', 'Gram Sabha (all registered village voters)', 'Ward Committees (>=3 lakh population ULBs)'],
        ['Financial & Poll Oversight', 'State Finance Commission & SEC (Art. 243I/K)', 'District/Metropolitan Planning Committees (243ZD/ZE)'],
      ],
    },
    examples: [
      {
        title: 'Niyamgiri Gram Sabha Verdict (2013)',
        tag: 'India · Grassroots Constitutionalism',
        narrative: 'The Supreme Court upheld the authority of Odisha Gram Sabhas under PESA/FRA to decide on religious/cultural mining impacts in Niyamgiri hills.',
        takeaway: 'Demonstrates transformative strength when statutory local bodies hold substantive consent power.',
      },
      {
        title: '15th Finance Commission Untied vs Tied PRI Grants',
        tag: 'Fiscal Federalism',
        narrative: 'Earmarked basic (untied) and tied grants (water & sanitation) directly to rural and urban bodies conditional on online audited accounts.',
        takeaway: 'Addresses the core 3Fs deficit—Funds, Functions, and Functionaries.',
      },
    ],
    trap: {
      pair: 'State Election Commission (SEC) Conduct vs Removal',
      check: 'Governor appoints SEC, who conducts PRI/ULB polls ONLY (not MLA/MP polls); however, Governor CANNOT remove SEC—removal mirrors High Court Judge procedure!',
    },
    mains: {
      paper: 'GS-II · Federalism & Governance',
      prompt: 'Three decades after the 73rd and 74th Amendments, Indian local bodies remain constrained by the "3Fs" gap. Analyze remedies.',
      intro: 'Note that constitutional status created regular elections (~3.1 million representatives), yet fiscal and functional devolution lagged.',
      dims: [
        'Funds: Narrow own-tax base (property tax undercollection) & delayed SFC implementation.',
        'Functions: Parastatals & MPLADS overlapping 11th/12th Schedule domains.',
        'Functionaries: Lack of dedicated municipal cadres and frequent bureaucratic transfers.',
      ],
      wayForward: 'Link Finance Commission grants to property tax GIS digitization, activity-mapping by states, and empowered District Planning Committees.',
    },
    facts: [
      'Minimum age to contest Panchayat/Municipal elections is 21 years (NOT 25).',
      'Disputes over PRI elections are settled by state-designated authorities—NOT the Election Commission of India.',
      'Re-constituted Panchayat after premature dissolution serves ONLY the remainder of the 5-year term (unlike Lok Sabha).',
    ],
    hook: '73rd = Part IX + 11th Sched (29 items); 74th = Part IXA + 12th Sched (18 items); Min Age = 21 yrs.',
    mcq: {
      question: 'Which feature is a COMPULSORY provision of the 73rd Constitutional Amendment Act, 1992?',
      options: [
        'Reservation of seats for Backward Classes (OBCs)',
        'Giving voting rights to MPs and MLAs in Zila Parishads',
        'Minimum one-third reservation of seats and chairperson posts for women',
        'Granting Panchayats autonomous power to levy GST on agricultural trade',
      ],
      correctIndex: 2,
      explanation: 'Reserving at least one-third of seats and chairperson offices for women is mandatory; OBC quotas and MP/MLA membership are left to State discretion.',
    },
  },

  gold_his_06: {
    definition:
      'Post-Mauryan, Gupta, and Sangam centuries (200 BCE–550 CE) saw Kushana/Satavahana guilds, Gandhara–Mathura–Amaravati art schools, Gupta golden synthesis, and Tamil maritime trade.',
    background:
      'Following Mauryan decline, Central Asian Indo-Greeks, Shakas, and Kushanas linked India to the Silk Route while Indo-Roman spice trade enriched Muziris and Arikamedu.',
    whyItMatters:
      'UPSC Prelims tests sculpture material/patronage comparisons (Gandhara vs Mathura vs Amaravati), Gupta literary-scientific icons, and Sangam eco-zones (Tinai).',
    subtopicA: {
      title: 'Three Sculpture Schools: Gandhara, Mathura & Amaravati',
      explanation: 'Sculpting the Buddha in human form marked the rise of Mahayana Buddhism across northwest, Gangetic, and Krishna basins.',
      points: [
        ['Gandhara (Kushana)', 'Greco-Roman/Hellenistic influence, bluish-grey schist/stucco, wavy hair, muscular drapery, yogic calm.'],
        ['Mathura (Kushana)', 'Indigenous spotted red sandstone, broad-shouldered smiling Buddha, also sculpted Jain Tirthankaras and Kanishka’s headless statue.'],
        ['Amaravati (Satavahana/Ikshvaku)', 'White/greenish marble (palnad), narrative relief medallions showing dynamic movement (Buddhism).'],
      ],
      refs: ['Kanishka (78 CE Saka Era)', 'Nagarjunakonda & Amaravati Stupas', 'Rabatak Inscription'],
    },
    subtopicB: {
      title: 'Gupta Age & Sangam South India',
      explanation: 'Gupta copper/gold coins (Dinars), temple starts (Dashavatara Deogarh), and Aryabhata–Kalidasa flourished alongside early feudal land grants (Brahmadeya/Agrahara).',
      points: [
        ['Gupta Administration & Society', 'Decentralized Bhukti–Vishaya–Vithi hierarchy; Fa-Hien noted peaceful prosperity but highlighted Chandalas’ segregation and growing land grants.'],
        ['Science & Metallurgy', 'Aryabhata (place value, earth rotation, solar eclipse cause), Varahamihira (Brihat Samhita), Sushruta/Charaka compilations, Mehrauli rustless Iron Pillar.'],
        ['Sangam Polity (Chera–Chola–Pandya)', 'Tolkappiyam grammar, Five Tinai landscapes (Kurinji, Mullai, Marutam, Neytal, Palai), ports Puhar (Kaveripattinam) & Muziris (Muchiri).'],
      ],
      refs: ['Allahabad Pillar (Prayag Prashasti by Harisena)', 'Silappadikaram & Manimekalai', 'Pattinam / Arikamedu'],
    },
    table: {
      caption: 'Gandhara vs Mathura vs Amaravati Sculpture Traditions',
      columns: ['Dimension', 'Gandhara School', 'Mathura School'],
      rows: [
        ['Material Used', 'Bluish-grey sandstone / schist & stucco', 'Spotted red sandstone'],
        ['External Influence', 'Strong Hellenistic / Greco-Roman realism', 'Purely indigenous Yaksha/Bharhut-rooted style'],
        ['Religious Breadth', 'Almost exclusively Buddhist', 'Buddhist, Jain Tirthankaras & Brahmanical images'],
      ],
    },
    examples: [
      {
        title: 'Muziris & Berenike (Egypt) Spice Corridor',
        tag: 'Ancient Maritime Economy',
        narrative: 'Roman Pliny lamented Rome’s gold drain to India for black pepper; archaeological finds at Pattanam (Kerala) unearthed Roman amphorae and beads.',
        takeaway: 'Sangam prosperity depended heavily on Indo-Roman monsoon trade discovered/utilized around Hippalus winds.',
      },
      {
        title: 'Prayag Prashasti of Samudragupta (Harisena)',
        tag: 'Epigraphy & Polity',
        narrative: 'Engraved in Sanskrit Champu prose-verse on Ashoka’s Kaushambi pillar, detailing Digvijaya policies: direct annexation in Aryavarta vs tribute in Dakshinapatha.',
        takeaway: 'Single monument bridging Ashoka, Samudragupta, and later Mughal Jahangir inscriptions.',
      },
    ],
    trap: {
      pair: 'Gandhara material vs Mathura material',
      check: 'Mathura uses SPOTTED RED sandstone; Gandhara uses BLUISH-GREY schist/stone; Amaravati uses WHITE limestone/marble.',
    },
    mains: {
      paper: 'GS-I · Art, Culture & History',
      prompt: 'Was the Gupta period truly a "Golden Age" across all social strata? Evaluate architectural, scientific, and agrarian evidence critically.',
      intro: 'Recognize peak Sanskrit literature, Nagara temple birth, and mathematics while testing social equity against primary sources.',
      dims: [
        'Heights: Kalidasa, Aryabhata, Dashavatara temple, Ajanta cave murals, coin artistry.',
        'Limitations: Rise of Vishhti (forced labour), caste rigidity noted by Fa-Hien, decline of urban centres in late Gupta era.',
        'Balanced verdict: Cultural-scientific zenith for elites alongside agrarian feudalization.',
      ],
      wayForward: 'Synthesize inscriptions, coinage debasement curves, and Chinese travelogues for objective historiography.',
    },
    facts: [
      'Gautamiputra Satakarni issued portrait silver coins; Satavahanas also pioneered lead/potin coinage & matronymics.',
      'Kushana king Kanishka patronized 4th Buddhist Council in Kashmir (Vasumitra/Ashvaghosha).',
      'Korkai (Pandya pearls), Muziris (Chera pepper), Puhar/Kaveripattinam (Chola) were premier Sangam ports.',
    ],
    hook: 'G-B-S / M-R-I / A-W-S = Gandhara (Blue-grey, Hellenistic), Mathura (Red, Indigenous), Amaravati (White, Satavahana).',
    mcq: {
      question: 'Which Sangam port was famous for Indo-Roman pepper trade on the Malabar (Chera) coast?',
      options: ['Tamralipti', 'Kaveripattinam', 'Muziris (Muchiri)', 'Sopara'],
      correctIndex: 2,
      explanation: 'Muziris (identified with Pattanam near Kodungallur in Kerala) was the premier Chera port exporting black pepper to the Roman Empire.',
    },
  },

  gold_his_07: {
    definition:
      'Indian sacred art evolved Nagara (North), Dravida (South), and Vesara (Deccan) temple styles alongside Ajanta–Ellora rock-cut monasteries and Natyashastra classical dances.',
    background:
      'From simple flat-roofed Gupta shrines, temple architecture scaled towering Shikharas/Vimanas between 600–1300 CE, funded by Guptas, Pallavas, Cholas, Chalukyas, and Chandellas.',
    whyItMatters:
      'UPSC Prelims tests architectural terms (Amalaka, Kalasha, Gopuram, Mandapa, Panchayatana, Dravida vs Nagara), rock-cut caves, and UNESCO/classical dance lineages.',
    subtopicA: {
      title: 'Nagara, Dravida & Vesara Temple Grammar',
      explanation: 'Temples served as spiritual sanctums, royal legitimacy centres, art schools, and agrarian credit banks.',
      points: [
        ['Nagara Style (North)', 'Curvilinear Rekha-prasada Shikhara crowned by fluted disc Amalaka & Kalasha; raised stone platform (Jagati); usually lacks boundary walls & water tank.'],
        ['Dravida Style (South)', 'Stepped pyramidal Vimana; towering entrance gateways (Gopurams); enclosed compound walls; temple tank (Kalyani/Pushkarini); Dwarapalas at sanctum.'],
        ['Vesara / Deccan Hybrid', 'Chalukya (Pattadakal, Aihole) & Hoysala (Halebidu star-shaped soapstone plinths) blended Nagara shikhara curves with Dravida storeyed tiers.'],
      ],
      refs: ['Brihadisvara Temple (Rajaraja I)', 'Kandariya Mahadeva (Khajuraho)', 'Hoysaleswara Temple (UNESCO 2023)'],
    },
    subtopicB: {
      title: 'Ajanta–Ellora Caves & Classical Dances',
      explanation: 'Rock-cut architecture shifted from timber-imitating Buddhist Chaityas/Viharas to multi-faith monolithic marvels.',
      points: [
        ['Ajanta vs Ellora', 'Ajanta (Waghora river, Maharashtra): exclusively Buddhist (Hinayana + Mahayana Vakataka frescoes). Ellora: tri-religious—Buddhist, Brahmanical (Kailasa monolithic), & Jain caves!'],
        ['Kailasa Temple (Cave 16)', 'Carved top-down from single basalt rock by Rashtrakuta King Krishna I (8th century CE).'],
        ['8 Classical Dances (SNA)', 'Bharatanatyam (TN), Kathak (North), Kathakali & Mohiniyattam (Kerala), Kuchipudi (AP), Odissi (Odisha), Manipuri, Sattriya (Assam — Srimanta Sankardev).'],
      ],
      refs: ['Bharata Muni’s Natyashastra', 'Abhinaya Darpana', 'Sattriya (500-yr Vaishnava tradition)'],
    },
    table: {
      caption: 'Nagara vs Dravida Temple Architecture Comparison',
      columns: ['Element', 'Nagara (North India)', 'Dravida (South India)'],
      rows: [
        ['Main Tower', 'Curvilinear Shikhara topped by Amalaka & Kalasha', 'Stepped pyramidal Vimana topped by octagonal Stupika'],
        ['Compound & Gateway', 'Normally open without high outer walls or Gopuram', 'High enclosure walls entered via towering Gopurams'],
        ['Sanctum Guardians', 'River goddesses Ganga & Yamuna at doorway', 'Fierce Dwarapalas guarding the Garbhagriha'],
      ],
    },
    examples: [
      {
        title: 'Brihadisvara Temple (Thanjavur, 1010 CE)',
        tag: 'Chola Dravida Pinnacle',
        narrative: 'Constructed by Rajaraja Chola I with an 80-ton monolithic granite capstone atop a hollow 66-metre Vimana towering over the Kaveri delta.',
        takeaway: 'Exemplifies pinnacle Dravida engineering, bronze Chola Nataraja casting, and stone inscription records.',
      },
      {
        title: 'Kandariya Mahadeva (Khajuraho) & Sun Temple (Modhera)',
        tag: 'Nagara Regional Mastery',
        narrative: 'Khajuraho showcases Panchayatana layout with rhythmic clustering shikharas (Urushringas), while Solanki Modhera displays an extraordinary stepped Surya Kund tank.',
        takeaway: 'Illustrates rich regional sub-schools within the broader Nagara idiom.',
      },
    ],
    trap: {
      pair: 'Ajanta Faith Coverage vs Ellora Faith Coverage',
      check: 'Ajanta is 100% Buddhist (29 caves overlooking a horseshoe gorge), whereas Ellora (34 caves) houses Buddhist, Hindu, AND Jain monuments carved side by side.',
    },
    mains: {
      paper: 'GS-I · Heritage & Architecture',
      prompt: 'Trace how Indian rock-cut caves and structural temples functioned as mirrors of patronage, technology, and regional synthesis.',
      intro: 'Highlight the transition from Barabar Ajivika polish and Ajanta timber-ribbed rock-cuts to Chola/Chandella structural engineering.',
      dims: [
        'Patronage networks: Vakataka murals, Satavahana guilds, Pallava monoliths at Mahabalipuram.',
        'Regional synthesis: Chalukya Pattadakal combining northern Rekha-nagara with southern Dravida shrines.',
        'Socio-economic hub: Chola temples anchoring irrigation tanks, music, dance, and local assemblies.',
      ],
      wayForward: 'Prioritize non-invasive conservation (lighting, humidity control at Ajanta) and living artisan support.',
    },
    facts: [
      'Panchayatana style = 1 main central shrine surrounded by 4 subsidiary corner shrines.',
      'Badami, Aihole, Pattadakal = Chalukya cradle of Indian temple experimentation.',
      'Sattriya (Assam) entered Sangeet Natak Akademi classical list in 2000 (founded by 15th-c. saint Srimanta Sankardev).',
    ],
    hook: 'Nagara = Amalaka + Ganga-Yamuna; Dravida = Vimana + Gopuram + Dwarapala; Ajanta = Only Buddhist.',
    mcq: {
      question: 'Which statement accurately describes the Ellora Caves (UNESCO World Heritage Site)?',
      options: [
        'They exclusively belong to Hinayana and Mahayana Buddhism',
        'They contain Buddhist, Brahmanical (Hindu), and Jain rock-cut monuments',
        'They were carved entirely during the Mauryan reign of Ashoka',
        'They represent Nagara-style free-standing brick temples only',
      ],
      correctIndex: 1,
      explanation: 'Ellora (Maharashtra) uniquely houses 34 rock-cut caves spanning Buddhist (1–12), Brahmanical including Kailasa (13–29), and Jain (30–34) traditions.',
    },
  },

  gold_his_08: {
    definition:
      'Early medieval & Deccan India saw Chola village Ur/Sabha self-rule, egalitarian Bhakti–Sufi movements, and Vijayanagara’s Nayankara military-agrarian architecture.',
    background:
      'From 750–1565 CE, regional empires consolidated agrarian tanks and vernacular languages while Bhakti saints & Sufi silsilas questioned rigid orthodoxy.',
    whyItMatters:
      'UPSC frequently asks Chola Uttaramerur Kudavolai inscriptions, Alvars vs Nayanars, Nirguna vs Saguna Bhakti, Chishti/Suhrawardi Sufis, and Vijayanagara Amara-nayakas.',
    subtopicA: {
      title: 'Chola Assemblies & Vijayanagara Nayankara State',
      explanation: 'Uttaramerur (Parantaka I) recorded detailed rules for committee elections by lot while Vijayanagara harnessed Amara-nayaka military governors.',
      points: [
        ['Uttaramerur Sabha (Kudavolai)', 'Reserved for Brahmadeva landowning villagers meeting strict tax, age (35–70), Vedic scholarship, and spotless-audit integrity criteria.'],
        ['Bhakti Alvars & Nayanars', 'Tamil Vaishnava Alvars (Nalayira Divya Prabandham; woman saint Andal) and Shaiva Nayanars (Tevaram; Karaikkal Ammaiyar) sang in vernacular Tamil.'],
        ['Nirguna vs Saguna & Sufis', 'Saguna worshipped form (Mirabai, Surdas, Tulsidas); Nirguna worshipped formless One (Kabir, Nanak, Ravidas); Chishti Sufis practised poverty/Sama while avoiding royal courts.'],
      ],
      refs: ['Uttaramerur Inscriptions (Parantaka I)', 'Basavanna Virashaiva (Vachanas)', 'Nizamuddin Auliya (Chishti)'],
    },
    subtopicB: {
      title: 'Vijayanagara Empire (1336–1565): Krishnadevaraya & Hampi',
      explanation: 'Founded by Harihara and Bukka (Sangama), Vijayanagara reached peak glory under Tuluva ruler Krishnadevaraya (Amuktamalyada).',
      points: [
        ['Amara-Nayaka System', 'Military commanders assigned revenue territories (amaram) to maintain horse/elephant contingents and pay annual tribute; akin to Delhi Iqta system.'],
        ['Waterworks & Bazaars', 'Anantapur/Kamalapuram tanks, Hiriya canal, Domingo Paes & Abdur Razzaq accounts of fortified agricultural zones and Hampi diamond markets.'],
        ['Battle of Talikota (1565)', 'Deccan Sultanate coalition defeated Rama Raya, shifting residual Aravidu rule southward.'],
      ],
      refs: ['Krishnadevaraya (Ashtadiggajas)', 'Vittala Stone Chariot', 'Domingo Paes & Nicolo Conti'],
    },
    table: {
      caption: 'Chishti vs Suhrawardi Sufi Orders in Medieval India',
      columns: ['Feature', 'Chishti Silsila', 'Suhrawardi Silsila'],
      rows: [
        ['Core Hubs', 'Ajmer (Muinuddin Chishti), Delhi, Ajodhan (Baba Farid)', 'Multan & Uchch in Sind/Punjab (Bahauddin Zakariya)'],
        ['Attitude to State Wealth', 'Strict refusal of royal land grants & court titles', 'Accepted royal patronage, offices & accumulated wealth'],
        ['Spiritual Practice', 'Sama (devotional music) & Langar open kitchens', 'Orthodox Sharia compliance & state engagement'],
      ],
    },
    examples: [
      {
        title: 'Basavanna & Anubhava Mantapa (12th-c. Karnataka)',
        tag: 'Social Reform History',
        narrative: 'Virashaiva (Lingayat) movement challenged caste hierarchy, image ritualism, and gender exclusion through Kannada Vachana poetry debates.',
        takeaway: 'Early medieval India possessed powerful indigenous anti-caste vernacular reform currents.',
      },
      {
        title: 'Hazara Rama & Vittala Musical Pillars at Hampi',
        tag: 'Vijayanagara Urban Design',
        narrative: 'Hampi integrated royal sacred space (Virupaksha, Vittala temples) directly with military bazaars and multi-line stone fortifications protecting farms.',
        takeaway: 'Explains Abdur Razzaq’s amazement at seven concentric fortified lines enclosing gardens and fields.',
      },
    ],
    trap: {
      pair: 'Alvars vs Nayanars Faith Alignment',
      check: 'ALVars = Vishnu devotees (Nalayira Divya Prabandham); NAYanars = Shiva devotees (63 saints, Tevaram). Do not swap them!',
    },
    mains: {
      paper: 'GS-I · Bhakti & Medieval Polity',
      prompt: 'Assess the social and literary contributions of the Bhakti and Sufi movements in bridging sectarian divides in medieval India.',
      intro: 'Note how vernacular poetry bypassed priestly Sanskrit/Arabic monopoly to speak directly to artisans, women, and peasants.',
      dims: [
        'Social critique: Kabir, Nanak, Chokhamela, and Basavanna rejecting untouchability and empty ritual.',
        'Gender voices: Andal, Akkamahadevi, Lal Ded, and Mirabai asserting spiritual agency.',
        'Syncretic culture: Hindavi/Dakhni poetry, Khanqah langars, and Guru Granth Sahib’s inclusive hymns.',
      ],
      wayForward: 'Recognize both their egalitarian reach and limits in dismantling structural economic caste.',
    },
    facts: [
      'Krishnadevaraya wrote Amuktamalyada (Telugu) & Jambavati Kalyanam (Sanskrit); titled Yavana-rajya-sthapanacharya.',
      'Chola local units: Ur (ordinary non-Brahmin assembly), Sabha (Brahmin agrahara), Nagaram (merchant guild).',
      'Four Vijayanagara dynasties order: Sangama → Saluva → Tuluva → Aravidu (SS-TA).',
    ],
    hook: 'Vijayanagara Dynasties = S-S-T-A (Sangama, Saluva, Tuluva [Krishnadevaraya], Aravidu).',
    mcq: {
      question: 'In medieval Vijayanagara administration, "Amara-Nayakas" most closely functioned as:',
      options: [
        'Village council auditors elected by Kudavolai lottery',
        'Military commanders granted territory revenue in return for maintaining army contingents',
        'Maritime customs collectors at Calicut and Bhatkal ports',
        'Court poets composing in Telugu and Kannada under the Ashtadiggajas',
      ],
      correctIndex: 1,
      explanation: 'Amara-nayakas were military commanders granted revenue assignments (amaram) to maintain troops and pay tribute to the Raya.',
    },
  },

  gold_his_09: {
    definition:
      'Delhi Sultanate (Iqta) and Mughal (Mansabdari–Zabt) statecraft, 19th-century socio-religious renaissance, and the 1857 Revolt laid foundations for modern Indian nationalism.',
    background:
      'Colonial land settlements (Zamindari, Ryotwari, Mahalwari) and East India Company annexations triggered resistance culminating in 1857 and reformist introspection.',
    whyItMatters:
      'UPSC heavily tests Alauddin Khalji market reforms, Akbar’s Zat/Sawar Mansabdari, 18th–19th c. social reformers (Rammohan Roy, Vidyasagar, Phule), and 1857 centres/causes.',
    subtopicA: {
      title: 'Sultanate Iqta, Mughal Mansabdari & Colonial Land Tenures',
      explanation: 'Agrarian surplus extraction determined military strength in both medieval empires and Company Raj.',
      points: [
        ['Iqta vs Mansabdari', 'Iltutmish institutionalized Iqta (transferable revenue assignment); Akbar structured Mansabdari using Zat (personal rank/salary) and Sawar (cavalrymen to maintain) + Todar Mal’s Dahsala/Zabt.',],
        ['Permanent Settlement (1793)', 'Cornwallis in Bengal/Bihar/Odisha made Zamindars hereditary owners with fixed revenue ("Sunset Law"), causing absentee landlordism.'],
        ['Ryotwari vs Mahalwari', 'Munro/Read in Madras & Bombay settled directly with peasant (Ryot); Holt Mackenzie settled with entire village unit (Mahal) in NW Provinces/Punjab.'],
      ],
      refs: ['Ziauddin Barani (Tarikh-i-Firoz Shahi)', 'Ain-i-Akbari (Abul Fazl)', 'GoI Act 1858 (Crown Takeover)'],
    },
    subtopicB: {
      title: '1857 Uprising & 19th-Century Social Reforms',
      explanation: 'Colonial racial arrogance, Doctrine of Lapse, and greased cartridges united sepoy mutiny with peasant-zamindar grievances before modern intellectuals reformed society.',
      points: [
        ['1857 Leaders & Geography', 'Delhi (Bakht Khan/Bahadur Shah II), Kanpur (Nana Saheb/Tantia Tope), Lucknow (Begum Hazrat Mahal), Jhansi (Lakshmi Bai), Arrah/Bihar (Kunwar Singh).'],
        ['Reform Pioneers', 'Raja Rammohan Roy (Atmiya Sabha 1815, Brahmo Samaj 1828, Sati Abolition 1829); Ishwar Chandra Vidyasagar (Widow Remarriage Act 1856).'],
        ['Anti-Caste & Women Voices', 'Jyotiba & Savitribai Phule (Satyashodhak Samaj 1873, girls’ school Pune 1848); Pandita Ramabai (Arya Mahila Samaj); Dayananda (Arya Samaj 1875).'],
      ],
      refs: ['Regulation XVII of 1829 (Bentinck)', 'Queen’s Proclamation (1858)', 'Gulamgiri (Phule, 1873)'],
    },
    table: {
      caption: 'Three Colonial Land Revenue Systems in British India',
      columns: ['System', 'Regions & Architects', 'Revenue Collector & Rate'],
      rows: [
        ['Permanent Settlement (1793)', 'Bengal, Bihar, Odisha (Cornwallis / John Shore)', 'Zamindar; permanently fixed demand (10/11th State)'],
        ['Ryotwari (1820)', 'Madras, Bombay, Assam (Thomas Munro / Read)', 'Direct individual peasant (Ryot); periodically revised'],
        ['Mahalwari (1822)', 'Gangetic Doab, NW Provinces, Punjab (Holt Mackenzie)', 'Village headman/Lambardar on collective Mahal basis'],
      ],
    },
    examples: [
      {
        title: 'Santhal Hul (1855–56) Before 1857',
        tag: 'Tribal Anti-Colonial Resistance',
        narrative: 'Sidho and Kanho Murmu led 60,000 Santhals against "Dikus" (outsider moneylenders & colonial revenue courts), prompting creation of Santhal Parganas.',
        takeaway: 'Civil and tribal uprisings challenged Company rule decades before Meerut sepoys marched to Delhi.',
      },
      {
        title: 'Savitribai Phule’s Pioneer School Movement (1848)',
        tag: 'Grassroots Social Transformation',
        narrative: 'Alongside Fatima Sheikh, Savitribai opened India’s first indigenous girls’ school at Bhide Wada, Pune, pairing anti-caste critique with literacy.',
        takeaway: 'Demonstrates reform movements were led by diverse regional and marginalized leaders, not only Calcutta elites.',
      },
    ],
    trap: {
      pair: 'Zat Rank vs Sawar Rank in Mansabdari',
      check: 'Zat fixed personal status and salary grade; Sawar indicated the actual number of cavalrymen/horses required—you could NEVER have higher Sawar than Zat normally (exceptions under Jahangir Du-aspa Sih-aspa).',
    },
    mains: {
      paper: 'GS-I · Modern Indian History',
      prompt: 'While the 1857 Revolt failed militarily, it fundamentally altered British administrative, military, and social policy in India. Discuss.',
      intro: 'Highlight the end of Company rule via the Government of India Act 1858 and Queen’s Proclamation.',
      dims: [
        'Political shift: Abandonment of Doctrine of Lapse to win princely rulers as "breakwaters in storm".',
        'Army reorganization (Peel Commission): Increased European ratio & "martial race" divide-and-rule.',
        'Social conservatism: Crown retreated from socio-religious legislative reform out of fear of backlash.',
      ],
      wayForward: 'Link 1858 policy shifts directly to why post-1858 social reform leaned more on indigenous leaders like Phule & Ranade.',
    },
    facts: [
      'Mansabdari system was NOT hereditary (Escheat principle applied on officer’s death).',
      'Brahmo Samaj split: Adi Brahmo Samaj (Debendranath Tagore) vs Brahmo Samaj of India (Keshab Chandra Sen).',
      'Kunwar Singh (Jagdishpur, Bihar) led octogenarian resistance across Shahabad–Azamgarh.',
    ],
    hook: 'Z-R-M = Zamindari (East, Cornwallis), Ryotwari (South/West, Munro), Mahalwari (North-West, Mackenzie).',
    mcq: {
      question: 'Which statement regarding the Mansabdari system under Akbar is accurate?',
      options: [
        'Mansabdars held strictly hereditary military jagirs across generations',
        '"Zat" indicated personal rank and salary while "Sawar" indicated cavalry contingent duty',
        'Mansabdars were exclusively recruited from Rajput chieftains',
        'The system completely replaced cash payments with Permanent Zamindari rights',
      ],
      correctIndex: 1,
      explanation: 'Akbar introduced dual numerical ranks: Zat (personal rank & pay status) and Sawar (cavalrymen to maintain); offices were non-hereditary.',
    },
  },

  gold_his_10: {
    definition:
      'Gandhian mass politics (NCM 1920, CDM 1930, Quit India 1942), revolutionary streams, and GoI Acts 1909–1935 shaped India’s constitutional freedom movement.',
    background:
      'From Champaran–Kheda–Ahmedabad (1917–18) through Rowlatt Satyagraha and Dandi Salt March, Gandhi broadened nationalism from elite petitions to peasants, women, and workers.',
    whyItMatters:
      'High-frequency UPSC Prelims anchor: exact chronology of Swadeshi, Lucknow Pact, NCM/Chauri Chaura, Simon Commission, Karachi 1931, Poona Pact, Cripps, Cabinet Mission.',
    subtopicA: {
      title: 'Three Mass Movements & Revolutionary Streams',
      explanation: 'Satyagraha alternated active struggle phases (Struggle–Truce–Struggle) with constructive village/khadi/anti-untouchability work.',
      points: [
        ['Non-Cooperation (1920–22)', 'Coalesced Khilafat & Punjab wrongs; Nagpur 1920 reorganized Congress on linguistic PCCs; called off after Chauri Chaura (Feb 1922).'],
        ['Civil Disobedience (1930–34)', 'Dandi Salt March broke unjust state monopoly; saw massive women’s participation (Sarojini Naidu at Dharasana), Khan Abdul Ghaffar Khan (Khudai Khidmatgars); paused via Gandhi–Irwin Pact (1931).'],
        ['Quit India (Aug 1942)', 'Gowalia Tank "Do or Die"; leaderless underground radio (Usha Mehta), parallel Pratisharkar governments (Satara, Ballia, Tamluk), alongside Subhas Chandra Bose’s INA.'],
      ],
      refs: ['Karachi Session 1931 (FR & Economic Policy)', 'Poona Pact 1932', 'HSRA (Bhagat Singh & Azad)'],
    },
    subtopicB: {
      title: 'Constitutional Evolution: GoI Acts 1909, 1919 & 1935',
      explanation: 'British statutes conceded incremental legislative space while deepening separate electorates.',
      points: [
        ['1909 Act (Morley–Minto)', 'Introduced separate electorates for Muslims (legalizing communalism); Satyendra Prasad Sinha became first Indian on Viceroy’s Executive Council.'],
        ['1919 Act (Montagu–Chelmsford)', 'Bicameral Centre; Dyarchy in PROVINCES (Transferred vs Reserved subjects); direct elections; Public Service Commission provision.'],
        ['1935 Act (Government of India)', 'Abolished provincial dyarchy (introduced Provincial Autonomy); proposed Centre dyarchy & All-India Federation (never came into force); created Federal Court & RBI.'],
      ],
      refs: ['Simon Commission (1927) & Nehru Report (1928)', 'August Offer (1940)', 'Cabinet Mission (1946)'],
    },
    table: {
      caption: 'Key Constitutional Acts Under British Crown (1909–1935)',
      columns: ['Act', 'Executive Structure', 'Key Franchise / Institutional Milestone'],
      rows: [
        ['GoI Act 1909', 'Executive unaccountable; tiny non-official majority in provinces', 'Separate electorates for Muslims introduced'],
        ['GoI Act 1919', 'PROVINCIAL Dyarchy (Transferred vs Reserved)', 'Bicameral central legislature; Women suffrage first opened in provinces'],
        ['GoI Act 1935', 'Provincial Autonomy; proposed CENTRE Dyarchy', 'Three lists (Federal/Provincial/Concurrent); Federal Court (1937)'],
      ],
    },
    examples: [
      {
        title: 'Satara Prati Sarkar (1943–46) — Nana Patil',
        tag: 'Quit India Parallel Governance',
        narrative: 'Sustained parallel villagers’ Nyayadan Mandals (people’s courts), Gandhi marriages, and library networks for nearly three years during Quit India.',
        takeaway: 'Shows Quit India extended far beyond spontaneous riots into disciplined local self-rule.',
      },
      {
        title: 'Karachi Resolution (1931) — Socio-Economic Blueprint',
        tag: 'Constitutional Ancestry',
        narrative: 'Presided by Sardar Patel, Congress formally adopted Fundamental Rights, religious neutrality, adult suffrage, and living-wage protections.',
        takeaway: 'Direct precursor to Parts III and IV of independent India’s Constitution.',
      },
    ],
    trap: {
      pair: '1919 Provincial Dyarchy vs 1935 Centre Dyarchy',
      check: '1919 put Dyarchy inside PROVINCES; 1935 ABOLISHED provincial dyarchy and proposed moving Dyarchy to the CENTRE!',
    },
    mains: {
      paper: 'GS-I · Freedom Struggle',
      prompt: 'Gandhian "Struggle–Truce–Struggle" strategy and constructive work enabled sustained national mobilization across diverse groups. Analyze.',
      intro: 'Reference Bipan Chandra’s framework explaining why mass movements needed breathing intervals to prevent exhaustion and preserve hegemony.',
      dims: [
        'Mobilization leaps: Linguistic PCCs, salt symbol bridging caste/class, Khudai Khidmatgars in NWFP.',
        'Role of women & depressed classes: Kamaladevi Chattopadhyay, Harijan Sevak Sangh, Poona Pact compromise.',
        'Truce intervals: Swarajist council entry & village constructive programme rebuilding grassroots cadres.',
      ],
      wayForward: 'Combine Gandhian hegemony lens with Subaltern/Revolutionary perspectives for balanced essay depth.',
    },
    facts: [
      'Cripps Mission (1942) offered Dominion Status + right of any province to opt out after WWII.',
      'Cabinet Mission (1946) rejected sovereign Pakistan and proposed 3-tier Grouping (A, B, C) + Constituent Assembly.',
      'Royal Indian Navy (RIN) Mutiny (Feb 1946) on HMIS Talwar signalled end of colonial military reliability.',
    ],
    hook: '1909 = Separate Electorates; 1919 = Province Dyarchy; 1935 = Province Autonomy + 3 Lists + Fed Court.',
    mcq: {
      question: 'Which constitutional statute first introduced "Provincial Autonomy" while abolishing Provincial Dyarchy?',
      options: ['Indian Councils Act, 1909', 'Government of India Act, 1919', 'Government of India Act, 1935', 'Indian Independence Act, 1947'],
      correctIndex: 2,
      explanation: 'The Government of India Act, 1935 abolished provincial dyarchy and introduced responsible provincial autonomy (operationalized in 1937 elections).',
    },
  },

  gold_geo_06: {
    definition:
      'India’s physical framework spans the young fold Himalayas, alluvial Indo-Gangetic-Brahmaputra plains, ancient Peninsular Block, coastal plains, and two Island arcs.',
    background:
      'Northward collision of the Indian Plate with Eurasia uplifted the Tethys geosyncline into three parallel Himalayan arcs while stabilizing the rigid Archean Peninsula.',
    whyItMatters:
      'Maps-heavy UPSC zone: exact North-to-South mountain sequence (Karakoram–Ladakh–Zaskar–Pir Panjal–Shiwalik), Himalayan passes, Western vs Eastern Ghats, and Island channels (8°/9°/10°).',
    subtopicA: {
      title: 'Himalayan Ranges, Passes & Longitudinal Divisions',
      explanation: 'Tectonically active Himalayas exhibit steep syntaxis bends at Nanga Parbat (west) and Namcha Barwa (east).',
      points: [
        ['North-to-South Sequence', 'Trans-Himalaya (Karakoram, Ladakh, Zaskar) → Greater Himalaya (Himadri, ~6000m, granite core) → Lesser Himalaya (Pir Panjal, Dhauladhar, Karewas) → Outer Shiwaliks (Duns).'],
        ['Regional Passes', 'Banihal (Jammu–Srinagar), Zoji La (Srinagar–Leh), Baralacha La & Rohtang (HP), Shipki La (Sutlej entry), Lipulekh (Uttarakhand), Nathu La & Jelep La (Sikkim), Bomdila (Arunachal).'],
        ['Northern Plains Belts', 'Bhabar (coarse pebble porosity; streams disappear) → Terai (marshy re-emergence, Dudhwa) → Bhangar (old kankar alluvium) → Khadar (fertile new flood alluvium).'],
      ],
      refs: ['11th NCERT India Physical Environment Ch. 2', 'Karewas (Saffron beds, J&K)', '10° Channel (Andaman vs Nicobar)'],
    },
    subtopicB: {
      title: 'Peninsular Plateau, Ghats & Island Groups',
      explanation: 'Ancient stable shield fractured into Deccan Traps (basalt), Malwa, Chotanagpur (mineral storehouse), and faulted Western/Eastern Ghats.',
      points: [
        ['Western vs Eastern Ghats', 'Western Ghats (Sahyadri) are continuous escarpment, higher in south (Anaimudi 2695m > Dodabetta), meeting Eastern Ghats at Nilgiris; Eastern Ghats are dissected by rivers (Jindhagada / Mahendragiri).'],
        ['Island Maritime Channels', '10° Channel separates Little Andaman from Car Nicobar; 9° Channel separates Lakshadweep (Kavaratti) from Minicoy; 8° Channel separates Minicoy from Maldives.'],
        ['Duncan Passage & Saddle Peak', 'Duncan Passage lies between South Andaman & Little Andaman; Saddle Peak is in North Andaman; Barren Island is India’s only active volcano.'],
      ],
      refs: ['Nilgiri Tri-Junction', 'Meghalaya Plateau (Malda Fault gap)', 'Narcondam vs Barren Island'],
    },
    table: {
      caption: 'Western Ghats vs Eastern Ghats Physical Geography',
      columns: ['Feature', 'Western Ghats (Sahyadri)', 'Eastern Ghats'],
      rows: [
        ['Continuity', 'Continuous range crossed mainly via passes (Thal, Bhor, Pal)', 'Highly discontinuous, eroded by Mahanadi–Godavari–Krishna–Kaveri'],
        ['Average Elevation', '900–1600 m (increases southward; highest Anaimudi)', '~600 m (dissected hills: Nallamala, Javadi, Shevaroy)'],
        ['Geological Origin', 'Fault scarp facing Arabian Sea along submerged western flank', 'Older folded & eroded residual eastern block hills'],
      ],
    },
    examples: [
      {
        title: 'Karewas of Kashmir & Saffron (Pampore)',
        tag: 'India · Fluvio-Glacial Landform',
        narrative: 'Unconsolidated lacustrine Karewa deposits along Pir Panjal slopes provide unique drained mineral soils ideal for GI-tagged Kashmiri Zafran.',
        takeaway: 'Links geological depositional history directly to high-value horticulture and fragile slope ecology.',
      },
      {
        title: 'Meghalaya Plateau & Garo-Rajmahal (Malda) Gap',
        tag: 'Tectonic Geography',
        narrative: 'Though situated in Northeast India, Garo–Khasi–Jaintia hills are structurally part of the Peninsular Chotanagpur Block separated by Ganga–Brahmaputra alluvium.',
        takeaway: 'Classic UPSC Prelims question: Meghalaya hills belong geologically to the Peninsula, NOT the Himalayas.',
      },
    ],
    trap: {
      pair: 'Andaman–Nicobar (Tectonic/Volcanic) vs Lakshadweep (Coral)',
      check: 'Andaman & Nicobar are emergent peaks of submerged Arakan Yoma fold mountains (+ Barren volcano), whereas Lakshadweep consists purely of coral atolls!',
    },
    mains: {
      paper: 'GS-I · Physical Geography',
      prompt: 'Explain how the Himalayan tectonic uplift shaped not only northern mountain passes and plains, but also India’s monsoon and drainage systems.',
      intro: 'Treat the Himalayas as a climatic, cryospheric, and geomorphic engine rather than a mere border wall.',
      dims: [
        'Climatic barrier: Traps SW monsoon moisture and blocks frigid Siberian winter winds.',
        'Perennial plains: Snowmelt + orographic rain built fertile Bhabar–Terai–Khadar plains.',
        'Fragile hazard profile: Steep gradients, landslides, and GLOFs requiring eco-sensitive highway design.',
      ],
      wayForward: 'Enforce slope-stability audits, carrying-capacity norms, and early GLOF telemetry across Himalayan corridors.',
    },
    facts: [
      'Channels South-to-North: 8° (Minicoy–Maldives) → 9° (Lakshadweep–Minicoy) → 10° (Little Andaman–Car Nicobar).',
      'Bhabar = pebble belt where streams sink underground; Terai = marshy belt where streams re-emerge.',
      'Palakkad (Palghat) Gap breaks the Western Ghats between Nilgiris and Anaimalai Hills.',
    ],
    hook: 'B-T-B-K = Bhabar (Boulders, sink), Terai (Marsh, re-emerge), Bhangar (Old), Khadar (New fertile).',
    mcq: {
      question: 'Which maritime channel separates Little Andaman from Car Nicobar?',
      options: ['8 Degree Channel', '9 Degree Channel', '10 Degree Channel', 'Duncan Passage'],
      correctIndex: 2,
      explanation: 'The 10 Degree Channel separates the Andaman group (Little Andaman) to the north from the Nicobar group (Car Nicobar) to the south.',
    },
  },

  gold_geo_07: {
    definition:
      'India’s drainage divides into perennial Himalayan rivers (Indus, Ganga, Brahmaputra) with deep gorges and seasonal Peninsular rivers governed by Western Ghats tilt and rift valleys.',
    background:
      'Antecedent Himalayan streams carved gorges as mountains rose, whereas east-sloping Deccan rivers built deltas and west-flowing Narmada–Tapi occupy fault troughs forming estuaries.',
    whyItMatters:
      'UPSC Prelims tests left vs right bank tributaries, river-origin matches, Panch Prayag sequence, and why Narmada/Tapi form estuaries instead of deltas.',
    subtopicA: {
      title: 'Indus, Ganga & Brahmaputra Antecedent Basins',
      explanation: 'Snowmelt plus monsoon rainfall sustains perennial flow and meandering/braided floodplains.',
      points: [
        ['Indus & Five Tributaries', 'Originates near Bokhar Chu glacier (Tibet); Jhelum (Verinag), Chenab (largest Indus tributary; Chandra+Bhaga), Ravi, Beas (entirely inside India!), Sutlej (Rakshastal, Shipki La).'],
        ['Ganga & Prayags', 'Bhagirathi (Gangotri) meets Alaknanda (Satopanth) at Devprayag; Yamuna, Son, Punpun are right-bank; Ramganga, Gomti, Ghaghara, Gandak, Kosi, Mahananda are left-bank.'],
        ['Brahmaputra (Tsangpo–Siang–Jamuna)', 'Turns south around Namcha Barwa hair-pin bend; carries high silt creating Majuli river island; Subansiri, Kameng, Manas (right bank), Lohit/Dhansiri (left bank).'],
      ],
      refs: ['Indus Waters Treaty (1960)', 'Devprayag Confluence', 'Namcha Barwa Syntaxis'],
    },
    subtopicB: {
      title: 'Peninsular Drainage: Deltas vs Rift-Valley Estuaries',
      explanation: 'Fixed old valleys, lower gradients, and seasonal rain-fed regimes distinguish Peninsular systems.',
      points: [
        ['East-Flowing Delta Builders', 'Mahanadi (Sihawa), Godavari (Trimbakeshwar — Dakshin Ganga; Pranhita, Indravati, Manjra), Krishna (Mahabaleshwar; Tungabhadra, Bhima, Musi), Kaveri (Brahmagiri; two monsoons!).'],
        ['West-Flowing Estuary Builders', 'Narmada (Amarkantak) & Tapi (Multai) flow through Satpura–Vindhya rift faults over hard rock—less silt load & swift descent form estuaries, not deltas.'],
        ['Inland & Short Western Streams', 'Luni (ephemeral inland into Rann of Kutch), Sabarmati, Mahi (crosses Tropic of Cancer TWICE!), Mandovi–Zuari (Goa), Periyar (Kerala).'],
      ],
      refs: ['Narmada–Tapi Rift Valley', 'Kaveri Twin-Monsoon Regime', 'Mahi River Tropic Crossing'],
    },
    table: {
      caption: 'Himalayan Rivers vs Peninsular Rivers Comparative Matrix',
      columns: ['Dimension', 'Himalayan Rivers', 'Peninsular Rivers'],
      rows: [
        ['Origin & Nature', 'Perennial (Glacial melt + Monsoon)', 'Seasonal (Monsoon-dependent; Kaveri gets NE rain too)'],
        ['Channel Morphology', 'V-shaped gorges, meanders, ox-bow lakes, shifting beds', 'Superimposed, broad graded valleys, fixed non-meandering courses'],
        ['Catchment & Stage', 'Vast basins; youthful erosion & heavy sediment load', 'Smaller basins; mature profile reaching base level'],
      ],
    },
    examples: [
      {
        title: 'Kaveri’s Unusually Steady Flow Compared to Krishna/Godavari',
        tag: 'Hydrology Contrast',
        narrative: 'Kaveri’s upper basin (Karnataka) receives SW monsoon rain while its lower delta (Tamil Nadu) receives NE retreating winter monsoon rain.',
        takeaway: 'Unique twin-monsoon catchment explains Kaveri’s lower seasonal fluctuation.',
      },
      {
        title: 'Ken–Betwa River Linking & Panna Tiger Reserve Trade-Off',
        tag: 'Applied Basin Policy',
        narrative: 'Interlinking surplus Ken water into Betwa balances Bundelkhand drought mitigation against submergence in Panna’s dry-deciduous tiger habitat.',
        takeaway: 'Illustrates hydrological engineering intersecting ecological and federal water-sharing questions.',
      },
    ],
    trap: {
      pair: 'Beas vs Sutlej Indian Territory Origin/Flow',
      check: 'Beas is the ONLY major Indus tributary that originates (Rohtang) AND finishes (joins Sutlej at Harike) ENTIRELY inside India; Sutlej rises in Tibet.',
    },
    mains: {
      paper: 'GS-I · Water & Geography',
      prompt: 'Why do major west-flowing Peninsular rivers like Narmada and Tapi form estuaries rather than broad deltas? Discuss developmental implications.',
      intro: 'Link structural fault tectonics and lithology directly to sediment transport physics.',
      dims: [
        'Rift-trough confinement between Vindhya, Satpura, and Ajanta prevents wide silt fans.',
        'Hard basalt/granite beds yield limited silt, plus steep coastal drop & strong Arabian Sea tides flush mouths.',
        'Implications: Deep-water port potential & hydro dams vs coastal salinity intrusion.',
      ],
      wayForward: 'Prioritize estuary-sensitive environmental flows and coastal aquifer protection.',
    },
    facts: [
      'Panch Prayags (North to South): Vishnu (Dhauliganga) → Nand → Karna (Pindar) → Rudra (Mandakini) → Dev (Bhagirathi).',
      'Mahi River cuts the Tropic of Cancer TWICE in western India.',
      'Godavari is the largest Peninsular basin (~10% of India’s land area); Son joins Ganga directly from the south.',
    ],
    hook: 'Ganga Left-Bank (West-to-East) = Ram-Gomti-Ghaghara-Gandak-Kosi-Mahananda; Mahi cuts Tropic Twice.',
    mcq: {
      question: 'Which river crosses the Tropic of Cancer twice before draining into the Gulf of Khambhat?',
      options: ['Luni', 'Sabarmati', 'Mahi', 'Narmada'],
      correctIndex: 2,
      explanation: 'Rising in Madhya Pradesh, the Mahi River flows north into Rajasthan (crossing the Tropic of Cancer) and loops southwest through Gujarat (crossing it a second time).',
    },
  },

  gold_geo_08: {
    definition:
      'India’s monsoon climate is driven by seasonal solar shifting of the ITCZ, Tibetan Plateau thermal heating, Somali/TEJ jet streams, ENSO, and the Indian Ocean Dipole (IOD).',
    background:
      'Classical land–sea thermal contrast initiates inflow, but upper-air Subtropical Westerly Jet withdrawal, Tropical Easterly Jet (TEJ), and Mascarene High regulate exact burst and breaks.',
    whyItMatters:
      'Core UPSC Prelims & Mains domain: ITCZ shift, Monsoon Break causes, Western Disturbances, Mango Showers/Norwesters, El Nino vs Positive IOD, and Tamil Nadu winter rain.',
    subtopicA: {
      title: 'Monsoon Onset, Burst & Break Dynamics',
      explanation: 'True monsoon "burst" awaits abrupt northward withdrawal of the Subtropical Westerly Jet north of the Himalayas around late May.',
      points: [
        ['Mascarene High & Somali Jet', 'Cross-equatorial Findlater (Somali) low-level jet steers moisture from Mascarene High (SW Indian Ocean) onto Kerala around June 1.'],
        ['ITCZ & Tibetan Low', 'Intense heating over Tibet draws ITCZ to ~20°–25°N (Monsoon Trough), launching the upper-tropospheric Tropical Easterly Jet (TEJ).'],
        ['Monsoon Breaks', 'When Monsoon Trough shifts north to Himalayan foothills, plains dry out while Himalayas experience cloudburst floods and Brahmaputra swelling.'],
      ],
      refs: ['11th NCERT Climate Ch. 4', 'Mascarene High', 'Western Disturbances (Mediterranean)'],
    },
    subtopicB: {
      title: 'ENSO, IOD, Retreating Monsoon & Pre-Monsoon Showers',
      explanation: 'Ocean–atmosphere teleconnections modulate inter-annual rainfall deficits or surpluses across India.',
      points: [
        ['El Nino vs Positive IOD', 'El Nino warms Central/East Pacific suppressing Walker upwelling and often weakening Indian monsoon; Positive IOD warms West Indian Ocean near East Africa—frequently offsetting El Nino!'],
        ['Retreating Monsoon (Oct–Nov)', 'Southward ITCZ shift causes high humidity ("October Heat") and cyclonic moisture pickup over Bay of Bengal hitting Coromandel/Tamil Nadu coast.'],
        ['Local Pre-Monsoon Storms', 'Mango Showers (Kerala/Karnataka), Blossom Showers (coffee), Kalbaisakhi / Bardoli Chheerha (Bengal–Assam evening squalls helping jute/tea/rice).'],
      ],
      refs: ['Coromandel Coast Winter Rain', 'Kalbaisakhi (Norwesters)', 'Madden–Julian Oscillation (MJO)'],
    },
    table: {
      caption: 'El Nino vs La Nina vs Positive Indian Ocean Dipole (IOD)',
      columns: ['Teleconnection', 'Ocean SST Anomaly', 'Typical Indian Monsoon Impact'],
      rows: [
        ['El Nino', 'Warm anomaly in Central/East Equatorial Pacific', 'Weakens Walker circulation; often below-normal SW monsoon'],
        ['La Nina', 'Cool anomaly in Central/East Equatorial Pacific', 'Strengthens trade winds; tends to enhance SW monsoon rain'],
        ['Positive IOD', 'Warmer West Indian Ocean vs cooler East (Sumatra)', 'Boosts Arabian Sea moisture flux; buffers against El Nino drought'],
      ],
    },
    examples: [
      {
        title: '1997 Strong El Nino Neutralized by Positive IOD',
        tag: 'Climate Teleconnection',
        narrative: 'Despite one of the 20th century’s strongest El Nino events in 1997, India recorded near-normal monsoon rainfall (~102% LPA) due to an intensely positive IOD.',
        takeaway: 'Proves UPSC’s core insight: Indian rainfall is multi-factor, never solely dictated by Pacific El Nino.',
      },
      {
        title: 'Western Disturbances Sustaining Rabi Wheat',
        tag: 'Agro-Climatology',
        narrative: 'Extratropical cyclones carried eastward from the Mediterranean by the Subtropical Westerly Jet bring vital winter rainfall to Punjab/Haryana Rabi wheat and Himalayan glaciers.',
        takeaway: 'Links middle-latitude jet mechanics directly to India’s winter food security.',
      },
    ],
    trap: {
      pair: 'Monsoon Trough Foothill Shift Impact',
      check: 'A northward shift of the Monsoon Trough to the Himalayan foothills causes a DRY "break" in the plains, NOT extra rain—while causing heavy floods in the Himalayas!',
    },
    mains: {
      paper: 'GS-I · Climatology',
      prompt: 'Analyze how global warming is altering the spatial and temporal distribution of the Indian monsoon, increasing localized extreme rainfall alongside dry spells.',
      intro: 'Note that while all-India seasonal totals show modest shifts, sub-seasonal extremes and breaks have intensified sharply.',
      dims: [
        'Warming Arabian Sea fuels stronger moisture surges and rapid cyclogenesis (e.g., Tauktae/Biparjoy).',
        'Urban heat islands & weakened land-sea temperature gradient lengthen monsoon break spells.',
        'Orographic cloudbursts in Himalayas and urban flooding in poorly drained metros.',
      ],
      wayForward: 'Scale hyper-local IMD Doppler radar forecasting, sponge-city drainage, and resilient short-duration millet/pulse varieties.',
    },
    facts: [
      'Tamil Nadu receives >50% of annual rainfall during Oct–Dec Northeast Monsoon (rain-shadow during SW season).',
      'Western Disturbances travel WEST-to-EAST driven by Subtropical Westerly Jet Stream.',
      'Tropical Easterly Jet (TEJ) appears ONLY during summer monsoon upper-air circulation.',
    ],
    hook: 'SW Burst = Westerly Jet exits + Easterly Jet enters + Somali Jet blows across Equator.',
    mcq: {
      question: 'Which pair correctly links a regional ocean-atmosphere pattern with enhanced capacity to buffer an El Nino drought in India?',
      options: [
        'Negative Indian Ocean Dipole (cool West Indian Ocean)',
        'Positive Indian Ocean Dipole (warm West Indian Ocean near East Africa)',
        'Weakened Mascarene High pressure cell',
        'Persistently stagnant Subtropical Westerly Jet south of Himalayas in June',
      ],
      correctIndex: 1,
      explanation: 'A Positive IOD warms the western Indian Ocean relative to the east, generating upward convection and moisture inflow that can offset El Nino suppression.',
    },
  },

  gold_geo_09: {
    definition:
      'Indian soils (Alluvial, Black, Red/Yellow, Laterite) and natural vegetation belts (Evergreen to Thorny/Mangrove) mirror India’s bedrock geology and rainfall isohyets.',
    background:
      'From nutrient-rich Indo-Gangetic alluvium and moisture-retentive Deccan Regur to leached tropical laterite, soil formation dictates crop zones and biome resilience.',
    whyItMatters:
      'Regular UPSC Prelims focus: soil nutrient deficiencies (N/P across almost all Indian soils!), Black vs Laterite chemistry, 200 cm evergreen rain line, and Shola/Mangrove ecology.',
    subtopicA: {
      title: 'Major Indian Soil Groups & Nutrient Profiles',
      explanation: 'ICAR recognizes 8 soil categories dominated spatially by Alluvial (~40%+), Red (~18%), and Black (~15%).',
      points: [
        ['Alluvial (Khadar/Bhangar)', 'Depositional plains; rich in POTASH, poor in PHOSPHORUS and Nitrogen/humus.'],
        ['Black / Regur Soil', 'Deccan basalt weathering; clayey & "self-ploughing" (swells when wet, cracks dry); rich in lime, iron, magnesia, alumina—poor in N, P & organic matter; ideal for cotton.'],
        ['Laterite vs Red/Yellow', 'Laterite forms under intense rain + dry heat via silica leaching (rich in iron/aluminium; grows cashew, tea, bricks); Red gets colour from iron diffusion in crystalline gneiss (yellow when hydrated).'],
      ],
      refs: ['11th NCERT Soils Ch. 6', 'Soil Health Card Scheme', 'Deccan Trap Basalt'],
    },
    subtopicB: {
      title: 'Natural Vegetation Belts by Rainfall Thresholds',
      explanation: 'Precipitation dictates forest canopy: >200 cm Evergreen, 70–200 cm Deciduous (Monsoon forests), <50 cm Thorn, plus coastal Mangroves.',
      points: [
        ['Tropical Evergreen (>200 cm)', 'Western Ghats windward, NE India, Andaman–Nicobar; stratified canopy, non-shedding Rosewood, Mahogany, Ebony.'],
        ['Tropical Deciduous (70–200 cm)', 'India’s MOST WIDESPREAD forests! Moist (100–200 cm: Teak, Sal, Shisham, Sandalwood) & Dry (70–100 cm: Tendu, Palas, Amaltas).'],
        ['Mangroves & Shola Montane', 'Vivipary & pneumatophores (breathing roots) in Sundarbans/Bhitarkanika; stunted temperate Shola patches nestled inside Nilgiri grasslands.'],
      ],
      refs: ['ISFR Forest Survey Categories', 'MISHTI Mangrove Initiative', 'Sal & Teak Distribution'],
    },
    table: {
      caption: 'Alluvial vs Black (Regur) vs Laterite Soil Profiles',
      columns: ['Soil Group', 'Parent Origin & Texture', 'Nutrient Strength vs Deficiency'],
      rows: [
        ['Alluvial Soil', 'Himalayan & coastal river silt; sandy loam to clay', 'Adequate Potash; low Nitrogen & Phosphorus'],
        ['Black (Regur) Soil', 'Deccan Trap volcanic basalt; deep self-ploughing clay', 'Rich in Iron, Lime, Ca/Mg; low N, P, organic humus'],
        ['Laterite Soil', 'Intense alternating wet-dry tropical silica leaching', 'Rich in Iron/Al oxides; deficient in N, Potash, Lime, Humus'],
      ],
    },
    examples: [
      {
        title: 'Regur "Self-Ploughing" Advantage in Rain-Fed Vidarbha/Malwa',
        tag: 'Agronomy & Pedology',
        narrative: 'Black soil absorbs early monsoon drops, swells shut to retain subsoil moisture for long durations, and aerates via deep summer desiccation cracks.',
        takeaway: 'Explains why dryland cotton, soybean, and pulses thrive on black soils even with erratic breaks.',
      },
      {
        title: 'Sunderbans Pneumatophores & MISHTI Blue Carbon',
        tag: 'Coastal Ecology',
        narrative: 'Sundari and Rhizophora mangroves tolerate salinity, stabilize cyclone storm surges, and sequester 3–5× more carbon per hectare than inland forests.',
        takeaway: 'Links physical coastal botany directly to India’s climate-adaptation policy.',
      },
    ],
    trap: {
      pair: 'Indian Soil Universal Nutrient Deficiencies vs Laterite Silica Leaching',
      check: 'Almost ALL Indian soils are naturally deficient in NITROGEN (and Phosphorus/humus)—which is why balanced NPK + green manuring/pulses are crucial; Laterite specifically loses SILICA & lime via leaching, leaving iron/aluminium!',
    },
    mains: {
      paper: 'GS-I · Soils & Biogeography',
      prompt: 'India faces growing soil degradation alongside skewed 4:2:1 NPK fertilizer ratios. Analyze causes and sustainable remediation strategies.',
      intro: 'Note that ~30% of India’s geographical area undergoes land degradation (ISRO Desertification Atlas), aggravated by urea overuse.',
      dims: [
        'Chemical imbalance: Heavy urea subsidy skewed N:P:K usage well beyond 4:2:1, depleting micronutrients (Zn, B).',
        'Physical/Salinity erosion: Flood irrigation in Punjab/Haryana & gully ravines in Chambal.',
        'Remedies: Nano-urea/PM-PRANAM, zero-tillage residue retention, contour bunding, and millet rotation.',
      ],
      wayForward: 'Link Soil Health Cards directly to tailored micro-nutrient advisory and diversified crop MSP support.',
    },
    facts: [
      'Tropical Deciduous forests cover the LARGEST forest area in India (NOT Tropical Evergreen).',
      'Khadar = younger fertile flood alluvium; Bhangar = older upland alluvium containing calcareous kankar.',
      'Red soil appears yellow when iron minerals are in hydrated state.',
    ],
    hook: 'Evergreen >200 cm; Moist Deciduous 100–200 (Teak/Sal); Dry 70–100; Most Indian soils lack N & P!',
    mcq: {
      question: 'Why does Laterite soil typically form in high-rainfall tropical regions like the Western Ghats and coastal Odisha?',
      options: [
        'Deposition of wind-blown Himalayan loess across dry plateaus',
        'Intense leaching that washes away silica and lime, leaving iron and aluminium oxides behind',
        'Glacial moraine grinding of ancient granite peaks',
        'Extreme desert evaporation accumulating surface sodium salts',
      ],
      correctIndex: 1,
      explanation: 'Alternating heavy rainfall and high temperatures leach soluble silica and bases downward, concentrating insoluble iron and aluminium oxides.',
    },
  },

  gold_geo_10: {
    definition:
      'India’s mineral belts, Kharif–Rabi–Zaid cropping calendars, Golden Quadrilateral/Sagarmala corridors, and demographic dividend hinge on regional resource distribution.',
    background:
      'Gondwana basins hold >95% of coal, Chotanagpur–Odisha hosts iron-manganese belts, while monsoon-dependent agriculture shifts steadily toward multi-modal logistics.',
    whyItMatters:
      'UPSC Prelims tests mineral-state/belt pairs (Singhbhum, Bailadila, Khetri, Kodarma, Kudremukh), Kharif vs Rabi crops, National Waterways, and Demographic Transition stage.',
    subtopicA: {
      title: 'Mineral Belts & Cropping Seasons (Kharif, Rabi, Zaid)',
      explanation: 'Metallic minerals cluster in igneous/metamorphic Peninsular cratons; fossil fuels align with sedimentary Gondwana & Tertiary basins.',
      points: [
        ['Four Key Mineral Belts', 'NE Plateau (Chotanagpur–Odisha: iron, coal, mica), SW Plateau (Karnataka–Goa: magnetite, bauxite, Kolar gold), NW Belt (Aravalli: copper Khetri, zinc Zawar, marble), Himalayan/Tertiary (Assam–Gujarat oil, lignite Neyveli).'],
        ['Kharif vs Rabi Crops', 'Kharif (June–Oct, monsoon): Rice, Cotton, Jute, Jowar, Bajra, Tur, Groundnut, Soybean; Rabi (Oct–Apr, winter): Wheat, Barley, Gram, Mustard, Peas; Zaid (Mar–June): Watermelon, Cucumber, Fodder.'],
        ['Coal Chemistry', 'Gondwana coal (Damodar–Mahanadi–Godavari) is bituminous (~98% India reserves, older); Tertiary coal (NE states) has high sulphur.'],
      ],
      refs: ['Bailadila & Mayurbhanj (Iron)', 'Khetri (Rajasthan Copper)', 'PM Gati Shakti Corridors'],
    },
    subtopicB: {
      title: 'Transport Corridors & Demographic Dividend Window',
      explanation: 'Multi-modal freight corridors (DFC, Bharatmala, National Waterways) aim to slash logistics costs from ~13–14% toward global ~8% benchmarks.',
      points: [
        ['Dedicated Freight & Waterways', 'Eastern DFC (Ludhiana–Dankuni/Sonnagar) & Western DFC (Dadri–JNPT); NW-1 (Ganga: Prayagraj–Haldia), NW-2 (Brahmaputra: Sadiya–Dhubri), NW-3 (West Coast Canal).'],
        ['Ports Geography', 'Major west coast natural harbours: Mumbai, JNPT, Mormugao, New Mangalore, Kochi; East coast deltas/artificials: Kolkata/Haldia, Paradip, Visakhapatnam (deepest landlocked), Chennai, Ennore, V.O. Chidambaranar.'],
        ['Population Momentum & TFR', 'India’s NFHS-5 TFR dropped to ~2.0 (below 2.1 replacement), yet South/West age earlier while North-Central states drive working-age growth through 2040s.'],
      ],
      refs: ['NFHS-5 TFR 2.0', 'Eastern & Western DFCs', '12th NCERT India People & Economy'],
    },
    table: {
      caption: 'India’s Primary Cropping Calendars: Kharif vs Rabi',
      columns: ['Dimension', 'Kharif Season', 'Rabi Season'],
      rows: [
        ['Sowing & Harvest', 'June–July sowing · Sept–Oct harvest (SW Monsoon)', 'Oct–Nov sowing · March–April harvest (Winter/WD)'],
        ['Major Crops', 'Paddy, Maize, Cotton, Jute, Soybean, Groundnut, Tur', 'Wheat, Gram (Chickpea), Mustard/Rapeseed, Barley, Lentil'],
        ['Water & Climate Need', 'Warm temperatures & abundant water/humidity', 'Cool vegetative growth; warm dry harvest sunshine'],
      ],
    },
    examples: [
      {
        title: 'Western & Eastern Dedicated Freight Corridors (DFC)',
        tag: 'Logistics Transformation',
        narrative: 'Separating heavy double-stack freight from passenger tracks raised average freight speeds from ~25 kmph toward >50 kmph between Dadri/Rewari and JNPT.',
        takeaway: 'Reduces supply-chain time and diesel emissions by shifting modal share back toward rail.',
      },
      {
        title: 'Divergent Demographic Transitions: Kerala vs Bihar/UP',
        tag: 'Population Geography',
        narrative: 'Southern states face rising elderly dependency ratios earlier while northern states remain in the youth bulge window—driving inter-state labour migration.',
        takeaway: 'Demographic dividend is NOT automatic; it requires skilling, female labour participation (FLFPR), and interstate social portability.',
      },
    ],
    trap: {
      pair: 'Kharif vs Rabi Pulses/Oilseeds Misclassification',
      check: 'Tur/Arhar, Moong, Urad, Groundnut & Soybean are primarily KHARIF; Gram (Chana), Masoor, and Mustard/Rapeseed are classic RABI crops!',
    },
    mains: {
      paper: 'GS-I & III · Resource Geography & Demography',
      prompt: 'India’s demographic dividend is geographically uneven across states. Examine how internal migration, skilling, and multi-modal infrastructure can convert it into sustained growth.',
      intro: 'Cite NFHS-5 replacement TFR (2.0) alongside regional fertility divergence between southern and Gangetic states.',
      dims: [
        'Youth bulge concentration in Uttar Pradesh, Bihar, Madhya Pradesh & Rajasthan.',
        'Barriers: Low female workforce participation, informal urban housing, and learning deficits.',
        'Infrastructure enabler: PM Gati Shakti, One Nation One Ration Card, and Skill India alignment.',
      ],
      wayForward: 'Pair state-level manufacturing clusters along DFCs with portable health/housing rights for migrant workers.',
    },
    facts: [
      'NW-1 = Ganga–Bhagirathi–Hooghly (Prayagraj to Haldia, 1620 km, longest National Waterway).',
      'Jharkhand–Odisha–Chhattisgarh belt holds India’s richest hematite iron ore (Singhbhum, Keonjhar, Bailadila).',
      'Visakhapatnam is India’s deepest landlocked natural port protected by Dolphin’s Nose hill.',
    ],
    hook: 'Kharif = Rice, Cotton, Groundnut, Soybean, Tur; Rabi = Wheat, Gram, Mustard, Barley.',
    mcq: {
      question: 'Which pair of crops belongs primarily to India’s RABI agricultural season?',
      options: [
        'Paddy and Groundnut',
        'Cotton and Soybean',
        'Wheat and Mustard',
        'Jute and Tur (Arhar)',
      ],
      correctIndex: 2,
      explanation: 'Wheat, mustard, gram, barley, and peas are sown in October–November and harvested in spring as classic Rabi crops.',
    },
  },

  gold_eco_06: {
    definition:
      'The Union Budget splits into Revenue vs Capital accounts alongside three statutory funds—Consolidated Fund (Art. 266), Contingency Fund (Art. 267), and Public Account.',
    background:
      'Balanced fiscal federalism ensures parliamentary custody over every rupee raised by taxes (Art. 265), audited independently by the CAG (Art. 148) under FRBM targets.',
    whyItMatters:
      'A perpetual UPSC Prelims favourite: identifying Revenue vs Capital expenditure/receipts, Primary Deficit formula, and which funds need prior Parliamentary appropriation.',
    subtopicA: {
      title: 'Revenue vs Capital Budgets & Four Fiscal Deficits',
      explanation: 'Capital flows alter government assets or liabilities; Revenue flows recur without creating assets or reducing debt.',
      points: [
        ['Capital vs Revenue Trap', 'Disinvestment proceeds & borrowings = Capital Receipts; Interest payments, subsidies, grants to States (even if States build assets!) & salaries = Revenue Expenditure; Loan recovery = Capital Receipt!'],
        ['Fiscal Deficit Formula', 'Total Expenditure minus Total Receipts EXCLUDING Borrowings (= total fresh borrowing need of the year).'],
        ['Primary Deficit & Revenue Deficit', 'Primary Deficit = Fiscal Deficit MINUS Interest Payments (measures current-year borrowing net of legacy debt interest); Effective Revenue Deficit subtracts asset-creating grants to States.'],
      ],
      refs: ['FRBM Act (2003) & N.K. Singh Panel', 'Annual Financial Statement (Art. 112)', 'Effective Revenue Deficit'],
    },
    subtopicB: {
      title: 'Three Constitutional Funds of India (Art. 266 & 267)',
      explanation: 'Strict Parliamentary control prevents executive expenditure without legal sanction.',
      points: [
        ['Consolidated Fund of India (Art. 266(1))', 'Holds ALL taxes, loans raised, and loan repayments received; NO money can be withdrawn without an Appropriation Act passed by Parliament!'],
        ['Public Account of India (Art. 266(2))', 'PF deposits, small savings, postal deposits held as banker-custodian; DOES NOT require Parliamentary appropriation (govt must pay back depositors).'],
        ['Contingency Fund (Art. 267)', 'Held by Finance Secretary on behalf of the President as an imprest for unforeseen disasters; Parliament approves replenishment subsequently.'],
      ],
      refs: ['Article 112 (Budget)', 'Article 265 (No Tax Without Law)', 'Article 266 & 267'],
    },
    table: {
      caption: 'Consolidated Fund vs Contingency Fund vs Public Account',
      columns: ['Fund & Article', 'Who Operates Custody?', 'Prior Parliamentary Vote Needed?'],
      rows: [
        ['Consolidated Fund (Art. 266(1))', 'Government with strict Parliamentary custody', 'YES — mandatory Appropriation Act (Charged vs Voted)'],
        ['Contingency Fund (Art. 267)', 'At disposal of President (via Finance Secretary)', 'NO upfront (urgent), YES post-facto replenishment'],
        ['Public Account (Art. 266(2))', 'Government acting purely as custodian/banker', 'NO — belongs to depositors (EPF, PPF, small savings)'],
      ],
    },
    examples: [
      {
        title: 'Capital Expenditure (Capex) Multiplier Post-Pandemic',
        tag: 'Indian Fiscal Policy',
        narrative: 'India sharply expanded Union Capex toward >3% of GDP (highways, railways, 50-year interest-free State Capex loans) rather than open-ended revenue subsidies.',
        takeaway: 'Capital spending crowds in private investment with higher fiscal multiplier than consumption subsidies.',
      },
      {
        title: 'Grants-in-Aid to States Accounting Rule',
        tag: 'Budget Classification',
        narrative: 'Even when Union transfers fund rural roads or school buildings via States, Union accounts treat them as Revenue Expenditure—leading to "Effective Revenue Deficit".',
        takeaway: 'Classic UPSC Prelims detail distinguishing Union ledger classification from physical asset creation.',
      },
    ],
    trap: {
      pair: 'Primary Deficit Zero Meaning & Grant Classification',
      check: 'Zero Primary Deficit means the government borrows SOLELY to pay interest on past debt (zero net fresh borrowing for current non-interest expenditure). Grants to States are Revenue Expenditure in Union accounts!',
    },
    mains: {
      paper: 'GS-III · Indian Economy',
      prompt: 'Distinguish between Revenue Deficit and Fiscal Deficit. Why does shifting Union outlays from revenue spending to capital expenditure accelerate sustainable growth?',
      intro: 'Define Fiscal Deficit as net borrowing requirement while Revenue Deficit captures dissaving on day-to-day consumption.',
      dims: [
        'Crowding-out risk when excessive fiscal deficits finance unproductive revenue subsidies.',
        'Capex multiplier (~2.45x per RBI studies) builds logistics, lowering inflation bottlenecks.',
        'FRBM credibility: Medium-term debt-to-GDP glidepath anchoring sovereign bond yields.',
      ],
      wayForward: 'Maintain high-quality Capex discipline alongside off-budget transparency and GST compliance.',
    },
    facts: [
      'Budget is referred to in the Constitution as "Annual Financial Statement" (Article 112)—never the word "Budget".',
      'Recovery of past loans given by Centre = Capital Receipt (reduces government financial asset).',
      'Interest paid by government = Revenue Expenditure; Interest received by government = Non-Tax Revenue Receipt.',
    ],
    hook: 'Asset/Liability CHANGE = Capital; No Asset/Liability Change = Revenue! (Recovery of loan = Capital Receipt).',
    mcq: {
      question: 'Which item is classified as a Capital Receipt in the Union Government’s Budget?',
      options: [
        'Dividends received from Public Sector Undertakings',
        'Recovery of loans previously granted to State Governments',
        'Goods and Services Tax (GST) collections',
        'Interest receipts on sovereign advances',
      ],
      correctIndex: 1,
      explanation: 'Recovery of loans reduces the government’s financial assets, making it a Capital Receipt; dividends, taxes, and interest receipts are Revenue Receipts.',
    },
  },

  gold_eco_07: {
    definition:
      'Balance of Payments (BoP) records all economic transactions between residents and non-residents across the Current Account (goods, services, transfers) and Capital Account (FDI, FPI, ECBs).',
    background:
      'After the 1991 BoP crisis (<3 weeks import reserves), India adopted market-determined managed float (LERMS 1992–93) and builds large forex cushions to absorb global capital volatility.',
    whyItMatters:
      'Frequent UPSC Prelims anchor: Trade vs Invisible Current Account items, FDI vs FPI differences, REER vs NEER appreciation impact on exports, and Forex Reserve components.',
    subtopicA: {
      title: 'Current Account vs Capital Account & Forex Reserves',
      explanation: 'Any Current Account Deficit (CAD) must be financed by net Capital Account inflows or drawing down RBI reserves.',
      points: [
        ['Current Account Components', 'Merchandise Trade (Visibles: exports - imports) + Invisibles (Services like IT/GCC exports, Primary Income like dividends/interest, Remittances/Transfers).'],
        ['Capital Account Flows', 'FDI (long-term >=10% equity stake & tech transfer, stable) vs FPI (portfolio stocks/bonds <10%, volatile "hot money") + ECBs + NRI deposits.'],
        ['RBI Forex Reserve 4 Pillars', 'Foreign Currency Assets (FCA — largest ~85%+) + Gold + IMF Special Drawing Rights (SDR) + Reserve Tranche Position (RTP) at IMF.'],
      ],
      refs: ['RBI BoP Manual', '1991 LERMS Transition', 'IMF SDR Basket (5 Currencies)'],
    },
    subtopicB: {
      title: 'Exchange Rates: NEER, REER & Currency Appreciation',
      explanation: 'RBI manages volatility without targeting a fixed rate, tracking nominal and inflation-adjusted competitiveness.',
      points: [
        ['NEER vs REER', 'NEER measures weighted average rupee value against trading partners; REER adjusts NEER for relative inflation differentials (REER > 100 implies overvalued rupee hurting export price competitiveness).'],
        ['Depreciation Effects', 'Weakening rupee makes Indian exports cheaper in USD (helps IT/textiles) while making oil/gold imports costlier (imported inflation risk).'],
        ['Convertibility Status', 'India has FULL Current Account convertibility (since 1994, Art. VIII IMF) and calibrated/partial Capital Account convertibility (Tarapore criteria).'],
      ],
      refs: ['Tarapore Committees (1997 & 2006)', 'Masala Bonds (Rupee-denominated)', 'Rupee Vostro Accounts'],
    },
    table: {
      caption: 'Foreign Direct Investment (FDI) vs Foreign Portfolio Investment (FPI)',
      columns: ['Dimension', 'FDI', 'FPI (FIIs)'],
      rows: [
        ['Threshold & Control', '>=10% equity in listed firm (or unlisted); active management voice', '<10% equity/debt stake; passive financial return focus'],
        ['Stability & Exit', 'Long-term sticky physical/productive assets; hard to withdraw overnight', 'Highly liquid secondary market exit ("hot money" volatility)'],
        ['Macro Spillovers', 'Technology, jobs, global value-chain integration', 'Deepens capital markets, equity liquidity & corporate governance'],
      ],
    },
    examples: [
      {
        title: 'India’s Services Surplus Cushioning Oil Trade Deficits',
        tag: 'India · External Sector',
        narrative: 'Despite heavy crude oil and electronics merchandise imports, India’s IT/Global Capability Centres (GCCs) and ~$120B+ diaspora remittances keep CAD comfortably sustainable (~1% GDP).',
        takeaway: 'Explains why distinguishing Trade Balance from overall Current Account Balance is vital for UPSC answers.',
      },
      {
        title: 'Taper Tantrum (2013) vs Well-Buffered 2022–24 Tightening',
        tag: 'Macro Stability',
        narrative: 'Higher forex reserves (>$600B), lower short-term debt ratio, and contained CAD shielded the rupee in 2022–24 unlike 2013 Fragile Five turbulence.',
        takeaway: 'Shows macro resilience built through external-sector discipline and inflation targeting.',
      },
    ],
    trap: {
      pair: 'Remittances & Software Exports Classification',
      check: 'Diaspora remittances and IT software exports are BOTH CURRENT ACCOUNT items (Invisibles), NOT Capital Account—even though they bring foreign exchange into India!',
    },
    mains: {
      paper: 'GS-III · External Sector',
      prompt: 'Examine why India has maintained calibrated rather than full Capital Account Convertibility, even while expanding international rupee settlement.',
      intro: 'Note India’s full Current Account convertibility since 1994 contrasted with cautious capital controls after the 1997 East Asian crisis.',
      dims: [
        'Benefits of full CAC: Lower global borrowing cost and deeper bond markets (JPMorgan Index inclusion).',
        'Risks: Sudden FPI flight during Fed rate hikes, asset bubbles, and exchange-rate shocks.',
        'Tarapore prerequisites: Fiscal deficit <3.5%, low NPA banks, and controlled inflation.',
      ],
      wayForward: 'Broaden domestic bond depth and rupee trade invoicing gradually while preserving macro-prudential safeguards.',
    },
    facts: [
      '4 Components of India’s Forex Reserves: FCA (largest) + Gold + SDR + Reserve Tranche Position (RTP).',
      'IMF SDR basket (5 currencies): US Dollar, Euro, Chinese Yuan (RMB), Japanese Yen, British Pound.',
      'Reinvestment of earnings by foreign firms in India counts as FDI under Capital Account.',
    ],
    hook: '4 Forex Reserves = F-G-S-R (FCA, Gold, SDR, Reserve Tranche); Trade + Invisibles = Current Account!',
    mcq: {
      question: 'Which inflow is recorded under the CURRENT ACCOUNT of India’s Balance of Payments?',
      options: [
        'Foreign Direct Investment in a Gujarat semiconductor fab',
        'External Commercial Borrowing (ECB) raised by an Indian steel firm',
        'Software consulting earnings & diaspora family remittances received in India',
        'Foreign Portfolio Investment inflows into NSE equities',
      ],
      correctIndex: 2,
      explanation: 'Services exports (software) and private transfer receipts (remittances) belong to Invisibles inside the Current Account; FDI, FPI, and ECBs are Capital Account flows.',
    },
  },

  gold_eco_08: {
    definition:
      'Poverty measurement evolved from calorie-expenditure lines (Alagh, Lakdawala, Tendulkar, Rangarajan) toward NITI Aayog’s Multidimensional Poverty Index (MPI) and human capital growth.',
    background:
      'Economic growth reduces income poverty, yet inclusive development requires health, education, nutrition, formal skills, and closing Gini inequality gaps.',
    whyItMatters:
      'UPSC tests poverty committee shifts (calories vs Tendulkar MPCE basket vs Rangarajan), MPI 3 dimensions & 12 Indian indicators, Gini/Lorenz Curve, and Jobless Growth.',
    subtopicA: {
      title: 'Evolution of Poverty Lines & NITI Aayog National MPI',
      explanation: 'Income consumption captures only money spent; multidimensional poverty tracks actual deprivations in living conditions.',
      points: [
        ['Calorie to Consumption Transition', 'Alagh/Lakdawala focused on 2400 (rural)/2100 (urban) kcal; Tendulkar (2009) shifted to uniform Mixed Recall Period basket adding private health/education spending; Rangarajan (2014) restored nutrition + normative non-food benchmarks.'],
        ['NITI National MPI (3 Dimensions)', 'Uses UNDP/OPHI Alkire–Foster method across Health (Nutrition, Child-Adolescent Mortality + Maternal Health), Education (Schooling, Attendance), and Living Standards (Cooking fuel, Sanitation, Water, Electricity, Housing, Assets + Bank Account).'],
        ['Inequality Metrics', 'Lorenz Curve graphs cumulative population % vs cumulative income %; Gini Coefficient = area between diagonal & Lorenz curve (0 = perfect equality, 1 = total monopoly).'],
      ],
      refs: ['Tendulkar (2009) & Rangarajan (2014)', 'NITI National MPI (12 Indicators)', 'Amartya Sen Capability Approach'],
    },
    subtopicB: {
      title: 'Human Capital & Inclusive Growth Architecture',
      explanation: 'Inclusive growth combines productive formal employment with targeted DBT financial inclusion (JAM Trinity).',
      points: [
        ['Human Capital vs Physical Capital', 'Health, schooling, and on-job skilling generate non-linear productivity returns and reduce female labour exit.'],
        ['Growth vs Development', 'Growth measures quantitative GDP output; Development incorporates equity, life expectancy, literacy, and environmental sustainability (HDI / Sen’s freedoms).'],
        ['Structural Challenges', 'Low Female Labour Force Participation Rate (though rising in rural self-employment), high informal sector share (~80%+), and stunting/anaemia persistence.'],
      ],
      refs: ['JAM Trinity (Jan Dhan–Aadhaar–Mobile)', 'NEP 2020 Foundational Literacy', 'PLFS Employment Surveys'],
    },
    table: {
      caption: 'National Multidimensional Poverty Index (MPI) vs Consumption Poverty Line',
      columns: ['Metric', 'Income / MPCE Poverty Line', 'NITI Aayog National MPI'],
      rows: [
        ['What It Measures', 'Monthly Per Capita Consumption Expenditure threshold', 'Direct deprivations across 12 Health/Education/Standard indicators'],
        ['India Specificity', 'Uses NSS Household Consumption Expenditure Surveys (HCES)', 'Adds Maternal Health & Bank Accounts (12 indicators vs Global 10)'],
        ['Policy Utility', 'Benchmark cash transfers & aggregate headcount', 'Pinpoints district/village service gaps (housing, fuel, schooling)'],
      ],
    },
    examples: [
      {
        title: 'JAM Trinity & Ujjwala/Jal Jeevan Impact on MPI Drop',
        tag: 'India · Capability Expansion',
        narrative: 'Expanded LPG (cooking fuel), rural sanitation (SBM), electrification (Saubhagya), and bank accounts sharply accelerated India’s National MPI headcount reduction.',
        takeaway: 'Illustrates targeted public goods delivery lowering non-income poverty rapidly.',
      },
      {
        title: 'Missing Middle in Indian Manufacturing Jobs',
        tag: 'Structural Economics',
        narrative: 'While services led GDP growth, agricultural disguised unemployment persisted because MSMEs struggled to scale into mid-to-large labour-intensive factories.',
        takeaway: 'Clarifies why PLI + labour/skill reforms aim to absorb surplus farm workers.',
      },
    ],
    trap: {
      pair: 'Tendulkar Committee Methodology vs Global/National MPI Indicators',
      check: 'Tendulkar ABANDONED explicit calorie norms (using food + health + education MPCE basket instead); National MPI uses 12 indicators (adding Maternal Health & Bank Account to Global MPI’s 10).',
    },
    mains: {
      paper: 'GS-III · Inclusive Growth',
      prompt: '“Converting GDP growth into inclusive human capital requires tackling nutrition, skilling, and female labour participation simultaneously.” Discuss.',
      intro: 'Note that growth without broad job creation and human capability risks uneven regional and social gains.',
      dims: [
        'Education–skill mismatch: ASER/NEP learning gaps limiting transition to high-value manufacturing & services.',
        'Health & Nutrition: Out-of-pocket medical shocks pushing near-poor families back into poverty.',
        'Women in workforce: Safe transport, creches, and formal industrial roles unlocking GDP upside.',
      ],
      wayForward: 'Pair PM-POSHAN/Ayushman Bharat depth with apprenticeship-linked secondary skilling and urban rental housing.',
    },
    facts: [
      'Gini = 0 means complete income equality; Gini = 1 means one person holds all income (visualized via Lorenz Curve).',
      'Global MPI has 10 indicators across 3 dimensions; India’s NITI National MPI adds 2 (Maternal Health & Bank Account) = 12.',
      'Tendulkar Committee switched from Uniform Reference Period (URP) to Mixed Reference Period (MRP).',
    ],
    hook: 'NITI MPI = 3 Dimensions (Health, Ed, Living) + 12 Indicators (Global 10 + Maternal Health + Bank Account).',
    mcq: {
      question: 'What does a Gini Coefficient value approaching 0 signify on a Lorenz Curve?',
      options: [
        'Extreme concentration of national income in one individual',
        'High inflation exceeding nominal wage growth',
        'Near-perfect equality in income or wealth distribution',
        'High multidimensional deprivation in rural districts',
      ],
      correctIndex: 2,
      explanation: 'A Gini value of 0 indicates the Lorenz curve coincides with the 45-degree line of perfect equality; 1 represents complete inequality.',
    },
  },

  gold_eco_09: {
    definition:
      'India’s farm safety net spans Minimum Support Price (MSP) on CACP recommendations, FCI open-ended procurement, National Food Security Act (NFSA) PDS, and fertilizer/food subsidies.',
    background:
      'Born in the 1960s Green Revolution to ensure grain self-sufficiency, procurement concentrated heavily in rice and wheat across Punjab–Haryana–MP–Telangana.',
    whyItMatters:
      'Classic UPSC zone: CACP recommends vs CCEA approves MSP; 22 mandated + Sugarcane FRP; WTO Amber Box AMS limits & Peace Clause; NFSA entitlements & PDS reform.',
    subtopicA: {
      title: 'MSP Architecture, CACP Formula & Sugarcane FRP',
      explanation: 'CACP evaluates cost concepts (A2, A2+FL, C2) alongside demand–supply and international parity before CCEA fixes prices.',
      points: [
        ['Approval Authority', 'CACP (statutory? No—attached non-statutory advisory office!) RECOMMENDS; Cabinet Committee on Economic Affairs (CCEA) chaired by PM APPROVES MSP.'],
        ['Cost Concepts', 'A2 = actual paid-out cash/kind costs; A2+FL = A2 + imputed value of Unpaid Family Labour (current 1.5x MSP baseline); C2 = A2+FL + imputed rent & interest on owned land/capital.'],
        ['22 MSPs + FRP', '22 crops covered by MSP (14 Kharif + 6 Rabi + 2 Commercial [Copra, Raw Jute]) + Fair & Remunerative Price (FRP) for Sugarcane (legally binding on sugar mills!).'],
      ],
      refs: ['CACP Cost Concepts (A2+FL vs C2)', 'Shanta Kumar Committee (FCI Reforms)', 'Sugarcane FRP Order'],
    },
    subtopicB: {
      title: 'PDS, NFSA (2013) & WTO Amber Box Subsidies',
      explanation: 'NFSA legally entitles up to 75% rural & 50% urban population to subsidized grains, now backed by Aadhaar biometric e-PoS & One Nation One Ration Card.',
      points: [
        ['WTO Subsidy Boxes', 'Green Box (R&D, training, decoupled direct aid — non-distorting, unlimited), Blue Box (production-limiting aid), Amber Box (price support like MSP & input/fertilizer subsidies — capped at 10% production value de minimis for developing countries!).'],
        ['Bali Peace Clause', 'Temporarily shields developing-country foodstocking (like India’s rice/wheat MSP programmes) from Amber Box disputes pending a permanent solution.'],
        ['Subsidy Skew Challenges', 'Rice-wheat MSP focus depleted Punjab groundwater and marginalized millets, pulses, and oilseeds (high edible oil imports).'],
      ],
      refs: ['NFSA 2013 (5 kg/person)', 'One Nation One Ration Card', 'WTO Agreement on Agriculture (AoA)'],
    },
    table: {
      caption: 'WTO Agricultural Subsidy Boxes vs Indian Programmes',
      columns: ['WTO Box', 'Trade Distortion Rule', 'Indian Policy Examples'],
      rows: [
        ['Green Box', 'Minimally/non-trade-distorting; NO upper cap', 'Agri R&D, PM-KISAN decoupled income aid, watershed & extension'],
        ['Blue Box', 'Production-limiting programmes; largely exempt', 'Quotas/set-aside land support (mostly EU/US historically)'],
        ['Amber Box', 'Price/input distorting; 10% de minimis cap (developing)', 'Open-ended MSP procurement, Urea & free irrigation power'],
      ],
    },
    examples: [
      {
        title: 'One Nation One Ration Card (ONORC) During Pandemic Migration',
        tag: 'India · Food Security Tech',
        narrative: 'Portability across state e-PoS outlets enabled inter-state migrant workers in Delhi, Surat, or Bengaluru to draw NFSA rations without losing home-village entitlements.',
        takeaway: 'Demonstrates digital public infrastructure transforming static subsidies into portable welfare.',
      },
      {
        title: 'Bhavantar / Price Deficiency Payments Alternative',
        tag: 'Agri Market Reform',
        narrative: 'Rather than physically buying crops into FCI godowns, paying farmers the gap between MSP and mandi modal price avoids rotting buffer stocks and market distortion.',
        takeaway: 'Explains policy shift toward e-NAM price discovery, FPOs, and deficiency/direct support.',
      },
    ],
    trap: {
      pair: 'CACP Authority vs Cost Formula (A2+FL vs C2)',
      check: 'CACP ONLY RECOMMENDS MSP—final decision belongs to CCEA! And current 1.5× return is computed over A2+FL cost (not Swaminathan’s comprehensive C2 cost).',
    },
    mains: {
      paper: 'GS-III · Agriculture & Food Security',
      prompt: 'India’s MSP–PDS architecture achieved grain self-sufficiency yet triggered ecological stress and buffer imbalances. Suggest balanced reforms.',
      intro: 'Recognize NFSA’s achievement against famine while citing Shanta Kumar Committee findings on procurement geography and water stress.',
      dims: [
        'Crop skew: Heavy rice/wheat bias vs ~60% edible oil import dependence & groundwater depletion.',
        'Procurement access: Concentrated in select states (~6–15% farmers selling directly at MSP nationally).',
        'WTO Amber Box friction vs nutritional need for millets (Shree Anna) and pulses inside PDS.',
      ],
      wayForward: 'Broaden PDS baskets to include pulses/millets locally, strengthen FPO/e-NAM aggregation, and scale micro-irrigation + crop-diversification incentives.',
    },
    facts: [
      'MSP is announced BEFORE sowing season for 22 mandated crops + FRP (legally backed under Essential Commodities Act order) for Sugarcane.',
      'NFSA 2013 covers up to 75% rural and 50% urban population (35 kg/month for Antyodaya AAY households).',
      'PM-KISAN decoupled income transfer generally qualifies under WTO Green Box rather than Amber Box.',
    ],
    hook: '22 MSP + 1 FRP (Sugarcane); A2+FL = Paid costs + Unpaid Family Labour; CCEA approves CACP!',
    mcq: {
      question: 'Which body exercises final approval authority for announcing Minimum Support Prices (MSP) in India?',
      options: [
        'Commission for Agricultural Costs and Prices (CACP)',
        'Food Corporation of India (FCI)',
        'Cabinet Committee on Economic Affairs (CCEA)',
        'NABARD Agricultural Pricing Board',
      ],
      correctIndex: 2,
      explanation: 'CACP conducts cost analysis and submits recommendations, while the Cabinet Committee on Economic Affairs (CCEA) makes the final decision.',
    },
  },

  gold_eco_10: {
    definition:
      'Industrial & financial regulation spans the Index of Industrial Production (IIP Eight Core Industries), PPP models (BOT/EPC/HAM), and specialized watchdogs (RBI, SEBI, CCI, IBC).',
    background:
      'Post-1991 delicensing replaced the License–Permit Raj with independent statutory regulators, Infrastructure PPP corridors, and the 2016 Insolvency & Bankruptcy Code.',
    whyItMatters:
      'Frequent UPSC Prelims topics: exact 8 Core Industries weights (Refinery Products #1!), IIP publisher (NSO), HAM vs EPC vs BOT risk-sharing, and statutory regulator mandates.',
    subtopicA: {
      title: 'IIP, Eight Core Industries & Infrastructure PPP Models',
      explanation: 'Infrastructure requires long-gestation capital balanced through calibrated risk-sharing between NHAI/ministries and private developers.',
      points: [
        ['IIP & 8 Core Industries (~40.27% weight)', 'Published monthly by NSO (MoSPI). Eight Core Industries by descending weight: Refinery Products (28.04% — #1!) > Electricity > Steel > Coal > Crude Oil > Natural Gas > Cement > Fertilizers (#8!).'],
        ['EPC vs BOT (Toll/Annuity)', 'EPC = government bears 100% funding, toll & traffic risk; BOT-Toll = private player builds, finances, collects tolls & bears commercial traffic risk.'],
        ['Hybrid Annuity Model (HAM)', 'Government pays 40% during construction (milestone grants) + remaining 60% as semi-annual annuity over operations—sharing finance & traffic risks fairly.'],
      ],
      refs: ['NSO IIP Index', 'Kelkar Committee on PPP (2015)', 'PM Gati Shakti National Master Plan'],
    },
    subtopicB: {
      title: 'Market & Financial Regulators: SEBI, CCI & IBC (2016)',
      explanation: 'Credible resolution and competition enforcement lower risk premiums across Indian capital and goods markets.',
      points: [
        ['SEBI (Act 1992)', 'Regulates securities, mutual funds, IPOs, and insider trading; appellate tribunal is SAT; merges commodities regulator FMC (2015).'],
        ['Competition Commission (CCI, Act 2002)', 'Prevents anti-competitive cartels, abuse of dominance (not size per se!), and predatory mergers; appellate path goes to NCLAT.'],
        ['Insolvency & Bankruptcy Code (IBC 2016)', 'Time-bound (180+90+60 max 330 days) creditor-driven Corporate Insolvency Resolution Process (CIRP) overseen by IBBI and NCLT/NCLAT.'],
      ],
      refs: ['IBC Creditor-in-Control Model', 'NCLAT Appellate Body', 'PLI Manufacturing Sectors'],
    },
    table: {
      caption: 'Infrastructure Delivery Models: EPC vs BOT-Toll vs HAM',
      columns: ['Dimension', 'EPC (Engineering-Procurement-Construction)', 'HAM (Hybrid Annuity Model)'],
      rows: [
        ['Construction Funding', '100% funded by Government', '40% Government upfront + 60% Private debt/equity'],
        ['Traffic / Revenue Risk', '100% borne by Government', 'Tolling & traffic risk stay with Government (annuity assured)'],
        ['Asset & O&M Quality', 'Private contractor exits post-defect liability', 'Private firm holds 15-year O&M accountability (asset durability)'],
      ],
    },
    examples: [
      {
        title: 'HAM Reviving Stalled NHAI Highway Contracts',
        tag: 'India · Infrastructure Governance',
        narrative: 'After 2011–14 stalled BOT-Toll highway projects froze bank credit, HAM’s 40/60 split with inflation-indexed annuities restored private bidding confidence.',
        takeaway: 'Demonstrates optimal risk allocation: assign traffic risk to the State and construction/O&M efficiency to private builders.',
      },
      {
        title: 'IBC Deterrence Raising Pre-Admission Bank Recoveries',
        tag: 'Financial Hygiene',
        narrative: 'Threat of losing promoter control under Section 29A drove lakhs of crores in pre-NCLT settlements and shortened clean asset reallocation (e.g., Bhushan Steel).',
        takeaway: 'Highlights institutional shift from "Debtor-in-Possession" delays to "Creditor-in-Control" accountability.',
      },
    ],
    trap: {
      pair: 'Eight Core Industries Weight Order vs CCI Dominance Rule',
      check: 'Refinery Products (~28%) is #1 in Core Industries (NOT Electricity or Steel) and Fertilizers is #8! Under CCI Competition Act 2002, mere market dominance is NOT illegal—ONLY "abuse of dominance" is illegal.',
    },
    mains: {
      paper: 'GS-III · Infrastructure & Regulation',
      prompt: 'Evaluate how the Insolvency and Bankruptcy Code (IBC) and Hybrid Annuity Model (HAM) reshaped India’s Twin Balance Sheet problem.',
      intro: 'Contextualize the post-2014 Twin Balance Sheet stress (over-leveraged corporates + high bank NPAs) requiring institutional overhaul.',
      dims: [
        'HAM unclogged stalled highway PPPs by removing commercial traffic risk from private banks.',
        'IBC shifted leverage to creditors via time-bound NCLT bids and promoter disqualification (Sec. 29A).',
        'Persistent gaps: NCLT bench vacancies delaying >330-day timelines & high haircuts on legacy cases.',
      ],
      wayForward: 'Expand NCLT technical benches, pre-packaged insolvency for mid-firms, and municipal bond market deepening.',
    },
    facts: [
      '8 Core Industries weight = ~40.27% of overall IIP; Top 3 = Refinery Products > Electricity > Steel.',
      'NSO (Ministry of Statistics & Programme Implementation — MoSPI) compiles IIP (Base Year 2011–12).',
      'NCLAT hears appeals against BOTH NCLT (IBC/Company) orders AND CCI competition orders.',
    ],
    hook: '8 Core Top-to-Bottom: R-E-S-C-O-G-C-F (Refinery #1, Elec, Steel, Coal, Oil, Gas, Cement, Fertilizer #8).',
    mcq: {
      question: 'Which industry carries the HIGHEST individual weight inside India’s Index of Eight Core Industries?',
      options: ['Electricity', 'Steel', 'Coal', 'Petroleum Refinery Products'],
      correctIndex: 3,
      explanation: 'Petroleum Refinery Products carries the single highest weight (~28.04%) among the Eight Core Industries, followed by Electricity and Steel.',
    },
  },

  gold_env_06: {
    definition:
      'Biogeochemical cycles circulate essential nutrients endlessly between living biota and abiotic spheres via gaseous loops (Carbon, Nitrogen) and sedimentary rock loops (Phosphorus, Sulphur).',
    background:
      'Unlike unidirectional solar energy flow (10% Lindeman rule), matter is strictly conserved and recycled by microbes, fungi, ocean sinks, and tectonic uplift.',
    whyItMatters:
      'High-probability UPSC Prelims concept: Gaseous vs Sedimentary cycles, Biological vs Industrial Nitrogen Fixation bacteria, Nitrification vs Denitrification, and Phosphorus algal blooms.',
    subtopicA: {
      title: 'Gaseous Loops: Carbon & Nitrogen Cycles',
      explanation: 'Atmosphere and oceans serve as rapid global reservoirs for Carbon and Nitrogen.',
      points: [
        ['Carbon Cycle Reservoirs', 'Greatest long-term sinks = deep oceans, carbonate rocks & fossil fuels (soil holds >2× atmospheric C!); ocean acidification rises as CO2 forms carbonic acid.'],
        ['Nitrogen Fixation (N2 → NH3)', 'Atmospheric N2 has triple covalent bond unusable directly by plants; converted by Rhizobium (legume symbiont), Azotobacter (free aerobic), Clostridium (anaerobic), & Cyanobacteria (Anabaena/Nostoc in paddy!).'],
        ['Nitrification vs Denitrification', 'Ammonification → Nitrosomonas (NH3→NO2-) → Nitrobacter (NO2-→NO3-, main plant uptake); Pseudomonas completes cycle by returning NO3- back to N2 gas under anaerobic waterlogging!'],
      ],
      refs: ['12th NCERT Biology Ch. 14', 'Rhizobium & Azolla Paddy Biofertilizer', 'Blue Carbon Mangroves'],
    },
    subtopicB: {
      title: 'Sedimentary Cycle: Phosphorus & Sulphur Dynamics',
      explanation: 'Lacking any significant gaseous phase, Phosphorus cycles glacially through crustal rock weathering and oceanic sedimentation.',
      points: [
        ['No Atmospheric Phase', 'Phosphorus resides mainly in phosphate rocks (guano/apatite); weathering supplies soil phosphates absorbed by plants into DNA/ATP/bones.'],
        ['Human Bottleneck & Runoff', 'Excess mined phosphate fertilizer washing off farms enters lakes—triggering freshwater eutrophication (cyanobacterial blooms).'],
        ['Sulphur Cycle Dual Nature', 'Primarily sedimentary in pyrite/gypsum rocks, with gaseous H2S/SO2 spikes from volcanoes and coal burning (acid rain driver).'],
      ],
      refs: ['Sedimentary Weathering Loop', 'Rock Phosphate Reserves', 'Biological Soil Crusts'],
    },
    table: {
      caption: 'Key Microbes & Steps in the Nitrogen Cycle',
      columns: ['Stage', 'Biochemical Conversion', 'Key Microorganisms'],
      rows: [
        ['Nitrogen Fixation', 'Inert N2 gas → Ammonia (NH3/NH4+)', 'Rhizobium (symbiotic), Azotobacter, Anabaena/Nostoc'],
        ['Nitrification (2-Step)', 'Ammonia → Nitrite (NO2-) → Nitrate (NO3-)', 'Nitrosomonas (step 1) & Nitrobacter (step 2)'],
        ['Denitrification', 'Nitrate (NO3-) → Inert N2 gas (anaerobic)', 'Pseudomonas & Thiobacillus (flooded/anoxic soils)'],
      ],
    },
    examples: [
      {
        title: 'Azolla–Anabaena Fern Symbiosis in Asian Rice Cultivation',
        tag: 'Agro-Ecology & Biofertilizer',
        narrative: 'Floating water fern Azolla hosts nitrogen-fixing cyanobacteria Anabaena azollae, naturally supplying urea-equivalent nitrogen to flooded rice paddies.',
        takeaway: 'Cuts synthetic urea runoff and nitrous oxide (N2O) greenhouse emissions simultaneously.',
      },
      {
        title: 'Phosphorus Rock Depletion & Eutrophication Paradox',
        tag: 'Planetary Boundaries',
        narrative: 'Global agriculture mines non-renewable phosphate rock faster than geological uplift replenishes it, yet loses ~80% along the food chain into coastal dead zones.',
        takeaway: 'Explains why circular urban sewage-struvite phosphorus recovery is emerging policy.',
      },
    ],
    trap: {
      pair: 'Rhizobium vs Nitrosomonas vs Pseudomonas Roles',
      check: 'Rhizobium FIXES atmospheric N2 into ammonia; Nitrosomonas/Nitrobacter OXIDIZE ammonia into plant-ready nitrate; Pseudomonas DESTROYS nitrate back into N2 gas (denitrification)!',
    },
    mains: {
      paper: 'GS-III · Ecology & Environment',
      prompt: 'How has excessive synthetic nitrogen and phosphorus fertilizer use disrupted Earth’s biogeochemical cycles and Indian agricultural sustainability?',
      intro: 'Note that the Haber–Bosch nitrogen disruption and phosphate mining have breached safe planetary boundaries.',
      dims: [
        'Atmospheric harm: Nitrous oxide (N2O) from unused urea acts as a potent long-lived GHG and ozone depleter.',
        'Aquatic harm: Nutrient runoff causes hypoxic dead zones and algal blooms in rivers/estuaries.',
        'Soil degradation: Loss of natural microbial biodiversity (mycorrhizae & Rhizobium) forcing escalating chemical doses.',
      ],
      wayForward: 'Scale Neem-coated/Nano-urea, legume intercropping, Soil Health Card dosing, and treated-wastewater phosphorus recovery.',
    },
    facts: [
      'Phosphorus cycle has NO significant atmospheric/gaseous reservoir (purely sedimentary lithosphere–hydrosphere).',
      'Azotobacter = aerobic free-living fixer; Rhizobium = symbiotic legume root-nodule fixer; Pseudomonas = denitrifier.',
      'Energy flows unidirectionally (lost as heat at each trophic step); Nutrients recycle infinitely.',
    ],
    hook: 'Gaseous = Carbon + Nitrogen; Sedimentary (No Gas!) = Phosphorus! Fix(Rhizo) → Nitri(Monas/Bacter) → Denitri(Pseudo).',
    mcq: {
      question: 'Which biogeochemical cycle lacks a significant gaseous atmospheric reservoir and relies primarily on rock weathering?',
      options: ['Carbon Cycle', 'Nitrogen Cycle', 'Phosphorus Cycle', 'Hydrological Cycle'],
      correctIndex: 2,
      explanation: 'Phosphorus circulates primarily between lithosphere rocks, soil, biota, and aquatic sediments without a significant gaseous phase.',
    },
  },

  gold_env_07: {
    definition:
      'Air pollution spans primary/secondary pollutants, classical vs photochemical smog, acid rain (SO2/NOx), and India’s 8-pollutant National Air Quality Index (NAQI).',
    background:
      'Rapid urbanization, winter Indo-Gangetic thermal inversions, crop-residue burning, and vehicular NOx/VOCs turned Indian airsheds into year-round public-health priorities.',
    whyItMatters:
      'Guaranteed Prelims goldmine: EXACT 8 pollutants inside NAQI (CO2 is NOT in it!), Primary vs Secondary pollutants (Ozone is secondary!), Photochemical vs London Smog, and NCAP/GRAP.',
    subtopicA: {
      title: 'Primary vs Secondary Pollutants, Smog & Acid Rain',
      explanation: 'Secondary pollutants form chemically inside the atmosphere rather than exiting tailpipes or chimneys directly.',
      points: [
        ['Primary vs Secondary', 'Primary = CO, SO2, NOx, PM2.5/PM10, Lead, NH3; Secondary = Tropospheric/Ground-level Ozone (O3), PAN (Peroxyacetyl Nitrate), Sulphuric/Nitric Acid mist.'],
        ['London vs Photochemical Smog', 'London (Classical/Reducing): Cool, humid, winter, Coal SO2 + smoke; Photochemical (Los Angeles/Oxidizing): Warm, sunny UV light acting on NOx + VOCs -> Ground Ozone + PAN (brown haze).'],
        ['Acid Rain (pH < 5.6)', 'SO2 and NOx oxidize with water vapour into H2SO4 and HNO3, leaching Ca/Mg soil nutrients and corroding marble (Taj Trapezium "Marble Cancer").'],
      ],
      refs: ['12th NCERT Chemistry Environmental Ch.', 'Taj Trapezium Zone (TTZ)', 'Tropospheric vs Stratospheric O3'],
    },
    subtopicB: {
      title: 'National Air Quality Index (NAQI) & Policy Tools (NCAP / CAQM)',
      explanation: 'Launched in 2014 ("One Number-One Colour-One Description"), NAQI translates complex monitoring data into 6 health categories.',
      points: [
        ['Exact 8 NAQI Pollutants', 'PM10, PM2.5, NO2, SO2, CO, O3 (Ozone), NH3 (Ammonia), and Pb (Lead) — Notice CO2 and Methane (CH4) are EXCLUSIVELY GHGs, NEVER in NAQI!'],
        ['PM2.5 Danger Mechanics', 'Ultrafine particles (<2.5 microns) bypass nasal cilia directly into lung alveoli and bloodstream, driving cardiovascular & stroke mortality.'],
        ['NCAP & BS-VI Transition', 'National Clean Air Programme (2019) targets 40% PM reduction by 2025–26 across non-attainment cities; BS-VI slashed fuel sulphur to 10 ppm.'],
      ],
      refs: ['CPCB NAQI 8 Pollutants', 'CAQM NCR Airshed Authority', 'SAFAR Monitoring System'],
    },
    table: {
      caption: 'Classical (London) Smog vs Photochemical (Los Angeles) Smog',
      columns: ['Dimension', 'Classical / Sulphurous Smog', 'Photochemical / Oxidizing Smog'],
      rows: [
        ['Dominant Chemistry', 'Coal smoke + fog + SO2 (reducing mixture)', 'Sunlight (UV) + NOx + VOCs → Ozone (O3) & PAN (oxidizing)'],
        ['Weather & Season', 'Cold, damp winter mornings', 'Warm, dry, sunny afternoon conditions'],
        ['Key Health Target', 'Bronchial spasms & coal soot accumulation', 'Eye/lung irritation from ground Ozone & aldehydes'],
      ],
    },
    examples: [
      {
        title: 'Indo-Gangetic Winter Inversion & Stubble + Dust Mixing',
        tag: 'India · Airshed Geography',
        narrative: 'Cold calm November air traps warm chimney, vehicular, construction dust, and paddy stubble smoke beneath a thermal inversion lid across Delhi–Patna.',
        takeaway: 'Explains why air pollution requires whole-airshed coordination (CAQM) rather than city-only bans.',
      },
      {
        title: 'BS-VI Transition & Leapfrogging BS-V (2020)',
        tag: 'Clean Transport Policy',
        narrative: 'India skipped BS-V directly from BS-IV to BS-VI, reducing permissible fuel sulphur by 80% (50 ppm → 10 ppm) to enable Diesel Particulate Filters & SCR.',
        takeaway: 'Demonstrates clean fuel standards directly lowering NOx and PM tailpipe emissions.',
      },
    ],
    trap: {
      pair: 'CO2 Inside NAQI Trap & Stratospheric vs Ground Ozone',
      check: 'CO2 and CH4 are NOT part of India’s 8-pollutant National Air Quality Index (NAQI)! Meanwhile, Stratospheric Ozone = "Good" UV shield; Tropospheric (ground) Ozone = "Bad" toxic secondary pollutant.',
    },
    mains: {
      paper: 'GS-III · Air Pollution Governance',
      prompt: 'Why have city-centric bans struggled to solve Northern India’s winter air crisis? Advocate an Airshed-based governance approach.',
      intro: 'Recognize that PM2.5 plumes travel hundreds of kilometres across municipal and state boundaries.',
      dims: [
        'Multi-source mix: Road dust, transport, thermal power, brick kilns (zig-zag), industrial MSMEs, & stubble.',
        'Seasonal meteorology: Winter inversion & low wind velocity concentrate emissions across the entire IGP basin.',
        'Airshed solutions: CAQM statutory enforcement, coal-plant Flue Gas Desulphurization (FGD), EV buses, & ex-situ paddy bio-CNG/pellets.',
      ],
      wayForward: 'Pair real-time source apportionment with public transit electrification and regional clean-fuel incentives.',
    },
    facts: [
      '8 NAQI Pollutants: PM10, PM2.5, NO2, SO2, CO, O3, NH3, Pb (ZERO CO2!).',
      'Pure rain is naturally mildly acidic (~pH 5.6 due to dissolved CO2); "Acid Rain" refers to pH < 5.6.',
      'BS-VI fuel sulphur ceiling = 10 ppm (down from 50 ppm in BS-IV).',
    ],
    hook: 'NAQI 8 = PM10, PM2.5, NO2, SO2, CO, O3, NH3, Pb (Mnemonic: "2 PMs + 2 Oxides + CO + O3 + NH3 + Lead — NO CO2!").',
    mcq: {
      question: 'Which gas is NOT included among the eight pollutants measured under India’s National Air Quality Index (NAQI)?',
      options: ['Ammonia (NH3)', 'Ground-level Ozone (O3)', 'Carbon Dioxide (CO2)', 'Lead (Pb)'],
      correctIndex: 2,
      explanation: 'India’s NAQI tracks PM10, PM2.5, NO2, SO2, CO, O3, NH3, and Pb—Carbon Dioxide (CO2) is a greenhouse gas, not an NAQI criteria pollutant.',
    },
  },

  gold_env_08: {
    definition:
      'Water degradation stems from organic sewage raising BOD, agricultural eutrophication causing dead zones, toxic heavy-metal bioaccumulation (Mercury/Arsenic/Nitrate), and solid/e-waste leaks.',
    background:
      'Untreated municipal wastewater and nitrate-phosphate farm runoff overload river dissolved oxygen, while heavy metals concentrate upward through aquatic food chains.',
    whyItMatters:
      'Core UPSC Prelims tests: High BOD = High organic pollution (Lower Dissolved Oxygen!); Eutrophication cascade; Bioaccumulation vs Biomagnification; Minamata/Itai-Itai/Blue Baby diseases; E-Waste EPR.',
    subtopicA: {
      title: 'BOD, Eutrophication & Heavy Metal Toxicities',
      explanation: 'Oxygen availability dictates whether aquatic ecosystems thrive or collapse into anaerobic fish kills.',
      points: [
        ['BOD vs COD vs DO', 'Biological Oxygen Demand (BOD) measures oxygen aerobic bacteria need to decompose organic matter (Sewage ↑ = BOD ↑ = Dissolved Oxygen ↓!). COD captures both biodegradable AND non-biodegradable organics (always COD >= BOD).'],
        ['Eutrophication Cascade', 'Nitrate/Phosphate surge → Algal bloom blocks sunlight → Submerged plants die → Bacteria decompose dead algae consuming all DO → Hypoxia / Fish kills.'],
        ['Toxic Contamination Diseases', 'Mercury (methylmercury) → Minamata; Cadmium → Itai-Itai (bone pain); Nitrate (>45 mg/L) → Blue Baby Syndrome (Methemoglobinemia); Arsenic → Blackfoot disease; Fluoride → Dental/Skeletal Fluorosis.'],
      ],
      refs: ['12th NCERT Biology Pollution', 'Biomagnification (DDT / Hg)', 'Bioremediation (Oilzapper)'],
    },
    subtopicB: {
      title: 'Bioaccumulation vs Biomagnification & Solid/E-Waste',
      explanation: 'Persistent fat-soluble pollutants resist excretion and multiply in concentration at apex predators.',
      points: [
        ['Bioaccumulation vs Biomagnification', 'Bioaccumulation = buildup inside ONE organism over its lifetime; Biomagnification = progressive concentration multiplication across higher TROPHIC LEVELS (e.g., DDT from plankton → fish → fish-eating birds thinning eggshells).'],
        ['In-Situ Bioremediation', 'Biochar enriches soil carbon & adsorbs toxins; Bioventing/Oilzapper microbes degrade oil spills cleanly without toxic dispersants.'],
        ['E-Waste & Plastic Rules (EPR)', 'Extended Producer Responsibility obligates manufacturers to finance formal collection and recycling of toxic e-waste (Pb, Hg, Cr, Brominated flame retardants) and ban single-use plastics.'],
      ],
      refs: ['Plastic Waste Rules & EPR', 'Namami Gange STPs', 'E-Waste Management Rules 2022'],
    },
    table: {
      caption: 'Key Water Pollutants & Classic Human Health Disorders',
      columns: ['Water Contaminant', 'Primary Source', 'Associated Health Condition'],
      rows: [
        ['Nitrate (NO3-)', 'Synthetic nitrogen fertilizer & septic leaching', 'Blue Baby Syndrome (Methemoglobinemia)'],
        ['Arsenic (As)', 'Over-pumped Gangetic/Bengal alluvial aquifers', 'Blackfoot disease, hyperkeratosis & skin lesions'],
        ['Mercury (Hg) / Cadmium (Cd)', 'Chlor-alkali effluents / Mining & batteries', 'Minamata (Hg neurotoxicity) / Itai-Itai (Cd bone)'],
      ],
    },
    examples: [
      {
        title: 'Namami Gange & Sewage Treatment Plant (STP) Hybrid Annuity',
        tag: 'India · River Basin Cleanup',
        narrative: 'By linking 15-year STP payments directly to verified treated BOD/coliform water standards rather than concrete construction alone, Namami Gange improved municipal compliance.',
        takeaway: 'Outcome-linked financing prevents STPs from standing idle after ribbon-cutting.',
      },
      {
        title: 'Vulture Collapse from Diclofenac Biomagnification Contrast',
        tag: 'Ecological Toxicology',
        narrative: 'Veterinary diclofenac inside cattle carcasses caused visceral gout renal failure in scavenging Gyps vultures—a non-crop chemical poisoning a keystone trophic guild.',
        takeaway: 'Demonstrates unexpected trophic cascades prompting India’s diclofenac ban and Meloxicam switch.',
      },
    ],
    trap: {
      pair: 'High BOD Meaning vs COD vs BOD Magnitude',
      check: 'HIGH BOD means DIRTY polluted water with LOW Dissolved Oxygen (never clean water!). And COD is always GREATER than or equal to BOD for any water sample.',
    },
    mains: {
      paper: 'GS-III · Water & Waste Management',
      prompt: 'Examine India’s twin urban sanitation gap: inadequate sewage treatment capacity and informal e-waste handling. Outline sustainable circular remedies.',
      intro: 'Note that ~70% of urban sewage historically went untreated into rivers while informal hubs burn electronics for copper/gold.',
      dims: [
        'Sewage gap: Missing last-mile sewer connections & high STP energy cost -> Bio-CNG/treated water reuse in thermal plants.',
        'E-waste hazard: Acid leaching of Pb/Hg/Cd by unequipped informal workers -> Formal-informal aggregator hubs under EPR.',
        'Solid waste: Landfill methane & leachate -> Source segregation into wet compost + RDF/Methane capture.',
      ],
      wayForward: 'Mandate treated municipal water reuse for industry/horticulture and enforce traceable digital EPR certificates.',
    },
    facts: [
      'Clean drinking river water has BOD < 5 ppm; heavily polluted sewage exceeds 17+ ppm.',
      'Bioaccumulation = within ONE organism; Biomagnification = ACROSS trophic levels up the food chain.',
      'Nitrate → Blue Baby; Mercury → Minamata; Cadmium → Itai-Itai; Arsenic → Blackfoot.',
    ],
    hook: 'BOD ↑ = Pollution ↑ = Oxygen ↓! Metals: Hg-Minamata, Cd-Itai, NO3-BlueBaby, As-Blackfoot.',
    mcq: {
      question: 'A sudden spike in the Biochemical Oxygen Demand (BOD) value of a freshwater lake indicates:',
      options: [
        'Peak clarity and exceptionally high dissolved oxygen levels',
        'Heavy organic waste contamination depleting dissolved oxygen',
        'Complete absence of aerobic decomposer bacteria',
        'Immediate geological mineralization into granite',
      ],
      correctIndex: 1,
      explanation: 'High BOD reflects abundant biodegradable organic matter causing microbes to consume large quantities of dissolved oxygen, risking aquatic hypoxia.',
    },
  },

  gold_env_09: {
    definition:
      'Natural Greenhouse Effect warms Earth (~+15°C vs -18°C), whereas anthropogenic GHGs amplify radiative forcing separately from CFC/Halon-driven Stratospheric Ozone depletion.',
    background:
      'Greenhouse warming traps outgoing long-wave terrestrial infrared radiation; ozone thinning destroys UV-B filtering O3 in the stratosphere via catalytic chlorine/bromine free radicals.',
    whyItMatters:
      'Vital UPSC clarity: Ozone depletion does NOT cause global warming directly (distinct phenomena!); exact GWP order (SF6 > N2O > CH4 > CO2); Ozone Hole polar stratospheric cloud chemistry.',
    subtopicA: {
      title: 'Greenhouse Gases, Global Warming Potential (GWP) & Albedo',
      explanation: 'Not all greenhouse gases trap heat equally or persist for identical lifetimes in the atmosphere.',
      points: [
        ['Radiative Mechanism', 'Sun sends short-wave UV/visible radiation (passes easily through GHGs); Earth radiates long-wave INFRARED heat absorbed & re-emitted downward by GHGs.'],
        ['GWP Order (Per Molecule/Mass)', 'CO2 (=1 baseline, centuries lifetime) < Methane CH4 (~28–30× over 100 yrs, ~12 yr life!) < Nitrous Oxide N2O (~273×) < HFCs/PFCs < SF6 (~24,000× — highest!).'],
        ['Positive Feedbacks', 'Arctic sea-ice melt lowers surface albedo (dark ocean absorbs heat instead of white ice reflecting it); permafrost thaw releases trapped CH4 & CO2.'],
      ],
      refs: ['IPCC AR6 Radiative Forcing', 'Global Methane Pledge', 'Albedo Ice Feedback'],
    },
    subtopicB: {
      title: 'Stratospheric Ozone Depletion Chemistry (ODS)',
      explanation: 'Chlorofluorocarbons (CFCs), Halons, Carbon Tetrachloride, and Methyl Bromide drift upward intact until UV cleaves Cl/Br radicals.',
      points: [
        ['Catalytic Destruction', 'One Chlorine radical destroys up to ~100,000 O3 molecules! Stratospheric O3 absorbs harmful UV-B (280–315 nm) preventing skin cancer, cataracts & phytoplankton loss.'],
        ['Why Antarctica (Not Equator)?', 'Intense winter Polar Vortex traps ultra-cold (-78°C) Polar Stratospheric Clouds (PSCs) whose ice crystals unlock chlorine reservoirs instantly at spring sunrise!'],
        ['HFC Paradox', 'HFCs replaced CFCs under Montreal (ZERO Ozone Depletion Potential!), YET turned out to be potent GHGs—solved later by Kigali Amendment (2016)!'],
      ],
      refs: ['Dobson Units (Ozone Thickness)', 'Polar Vortex & PSCs', 'Montreal → Kigali Chain'],
    },
    table: {
      caption: 'Global Warming (Greenhouse Effect) vs Stratospheric Ozone Depletion',
      columns: ['Dimension', 'Anthropogenic Global Warming', 'Stratospheric Ozone Depletion'],
      rows: [
        ['Atmospheric Layer', 'Troposphere (lower atmosphere heat trapping)', 'Stratosphere (15–35 km UV-B shield thinning)'],
        ['Primary Culprits', 'CO2, CH4, N2O, HFCs, PFCs, SF6 (Kyoto 6)', 'CFCs, Halons, CCl4, HCFCs, Methyl Bromide (ODS)'],
        ['Core Treaty Architecture', 'UNFCCC → Kyoto → Paris Agreement (2015)', 'Vienna Convention → Montreal Protocol → Kigali Amendment'],
      ],
    },
    examples: [
      {
        title: 'Antarctic Polar Vortex vs Why Arctic Hole Is Smaller',
        tag: 'Atmospheric Physics',
        narrative: 'Circular Antarctic land-ocean symmetry creates a tighter, colder winter Polar Vortex (-80°C) than the irregular northern hemisphere continents, producing deeper seasonal ozone depletion.',
        takeaway: 'Explains the geography behind the "Ozone Hole" appearing mainly over Antarctica in Sept–Nov.',
      },
      {
        title: 'Short-Lived Methane Cuts Buying Immediate Warming Relief',
        tag: 'Climate Mitigation',
        narrative: 'Because Methane persists only ~12 years vs centuries for CO2, plugging oil/gas pipeline leaks and rice AWD (Alternate Wetting & Drying) cools near-term peak warming fast.',
        takeaway: 'Connects Global Warming Potential math directly to practical agricultural/energy action.',
      },
    ],
    trap: {
      pair: 'HFCs Ozone Depletion Potential vs CO2/O3 Confusion',
      check: 'HFCs do NOT deplete the ozone layer (ODP = 0); they were phased down under the 2016 Kigali Amendment SOLELY because they are potent Greenhouse Gases! Also, incoming sunlight is Shortwave; Earth emission is Longwave Infrared.',
    },
    mains: {
      paper: 'GS-III · Climate Science',
      prompt: 'Distinguish between the climate impacts of CO2 and short-lived climate pollutants like Methane and Black Carbon. How should India balance both?',
      intro: 'Note that CO2 sets the long-term warming ceiling over centuries while methane and soot drive near-term glacial/health warming.',
      dims: [
        'Black Carbon (soot): Not a gas (aerosol!); lowers Himalayan glacier albedo directly when deposited on snow.',
        'Methane: Ruminants, flooded paddy, coal seams, and rotting municipal landfills.',
        'Balanced strategy: Clean cooking (LPG), rice AWD/direct seeding, and SATAT Bio-CNG alongside coal-to-solar grid transition.',
      ],
      wayForward: 'Prioritize co-benefit policies that clean urban PM/soot air while cutting agricultural methane and industrial HFCs.',
    },
    facts: [
      'GWP 100-yr hierarchy: CO2 (1) < CH4 (~28) < N2O (~273) < SF6 (~24,300).',
      'Ozone column thickness is measured in Dobson Units (DU); normal ~300 DU (<220 DU = "Ozone Hole").',
      'Black Carbon is an aerosol (not a GHG) accelerating glacier melt by lowering snow albedo.',
    ],
    hook: 'Warming = Longwave IR trapped in Troposphere; Ozone Hole = Cl/Br radicals on cold Polar Stratospheric Clouds!',
    mcq: {
      question: 'Why did the Kigali Amendment (2016) to the Montreal Protocol schedule a phasedown of Hydrofluorocarbons (HFCs)?',
      options: [
        'HFCs possess the highest Ozone Depletion Potential among industrial gases',
        'HFCs cause severe acid rain across equatorial rainforests',
        'Although ozone-safe (zero ODP), HFCs are extremely potent greenhouse gases',
        'HFCs completely block incoming short-wave solar light',
      ],
      correctIndex: 2,
      explanation: 'HFCs were adopted to replace ozone-destroying CFCs/HCFCs because HFCs contain no chlorine (zero ODP), but proved to have very high Global Warming Potential.',
    },
  },

  gold_env_10: {
    definition:
      'Modern climate diplomacy spans the 1992 Rio Earth Summit (creating UNFCCC, CBD, UNCCD), Kyoto CBDR–RC, Paris 1.5°C/2°C NDCs, and the universal Montreal–Kigali ozone regime.',
    background:
      'Differentiating historical responsibility of developed nations (Annex I) from developing-country poverty eradication needs remains the fulcrum of global climate negotiations.',
    whyItMatters:
      'Guaranteed UPSC Prelims staple: Rio 3 Sisters (UNFCCC/CBD/UNCCD), Paris Rulebook & India’s Panchamrit 2030/Net-Zero 2070, Montreal vs Kyoto bindingness, and Loss & Damage Fund.',
    subtopicA: {
      title: '1992 Rio Earth Summit & UNFCCC Evolution (Kyoto → Paris)',
      explanation: 'Rio 1992 birthed three legally distinct conventions still driving every COP headline today.',
      points: [
        ['Three Rio Conventions', '1) UNFCCC (Climate COPs), 2) CBD (Biodiversity — Cartagena Biosafety & Nagoya ABS/Kunming-Montreal 30×30), 3) UNCCD (Combating Desertification — India hosted COP14 Delhi 2019).'],
        ['Kyoto Protocol (1997)', 'Top-down legally binding emission cuts ONLY for Annex I developed nations; introduced Clean Development Mechanism (CDM), Joint Implementation & Emissions Trading.'],
        ['Paris Agreement (2015, COP21)', 'Bottom-up Nationally Determined Contributions (NDCs) by ALL countries + 5-year Global Stocktake; aims well below 2°C (pursue 1.5°C); India’s updated NDC: 45% emission intensity cut & 50% non-fossil capacity by 2030 (Net Zero 2070).'],
      ],
      refs: ['CBDR-RC Principle', 'Paris Article 6 Carbon Markets', 'Loss & Damage Fund (COP27/28)'],
    },
    subtopicB: {
      title: 'Montreal Protocol (1987) & India’s Global Climate Coalitions',
      explanation: 'Montreal remains humanity’s most successful environmental treaty with 100% UN ratification and phased Multilateral Fund support.',
      points: [
        ['Vienna (1985) & Montreal (1987)', 'Phased out CFCs/Halons; 2016 Kigali Amendment legally binds HFC phasedown (India in Group 2 peaking around 2024–26 with 85% cut by 2047).'],
        ['India’s Co-Founded Alliances', 'International Solar Alliance (ISA, Gurugram HQ), Coalition for Disaster Resilient Infrastructure (CDRI), Global Biofuels Alliance (G20 2023), LeadIT (Industry Transition), & Mission LiFE.'],
        ['CBD Nagoya & 30×30 Target', 'Kunming–Montreal GBF targets conserving 30% of land and oceans by 2030 alongside Digital Sequence Information (DSI) benefit sharing.'],
      ],
      refs: ['ISA (India–France 2015)', 'Mission LiFE (COP26/UNEP)', 'CDRI (Resilient Infra)'],
    },
    table: {
      caption: 'Kyoto Protocol (1997) vs Paris Agreement (2015)',
      columns: ['Dimension', 'Kyoto Protocol', 'Paris Agreement'],
      rows: [
        ['Target Architecture', 'Top-down legally binding emission cuts (Annex I ONLY)', 'Bottom-up voluntary NDCs updated every 5 years (ALL nations)'],
        ['Equity Principle', 'Strict firewall between Annex I vs Non-Annex I', 'Nuanced CBDR-RC in light of national circumstances'],
        ['Market Mechanism', 'Clean Development Mechanism (CDM)', 'Article 6.2/6.4 Internationally Transferred Mitigation Outcomes'],
      ],
    },
    examples: [
      {
        title: 'India’s COP26 Panchamrit & COP28 Nuclear/Renewables Push',
        tag: 'India Climate Diplomacy',
        narrative: 'India met its original 40% non-fossil capacity goal ahead of schedule, raising the 2030 target to 50% cumulative non-fossil electric capacity & 500 GW while anchoring Net Zero at 2070.',
        takeaway: 'Balances ambitious clean-energy deployment with per-capita carbon space equity.',
      },
      {
        title: 'Mission LiFE (Lifestyle for Environment)',
        tag: 'Demand-Side Climate Action',
        narrative: 'Shifts climate dialogue from purely supply-side megawatt targets toward mindful household consumption ("Pro-Planet People"), countering wasteful Western carbon footprints.',
        takeaway: 'Provides an authentic Indian behavioral pillar for GS-III & Essay papers.',
      },
    ],
    trap: {
      pair: 'UNFCCC vs CBD vs Ramsar/CITES Origins',
      check: 'Ramsar (Wetlands, 1971) and CITES (Wildlife Trade, 1973) PREDATE the 1992 Rio Earth Summit—ONLY UNFCCC, CBD, and UNCCD are the "Three Rio Conventions"!',
    },
    mains: {
      paper: 'GS-III · Climate Diplomacy',
      prompt: 'Evaluate India’s transition from a defensive climate negotiator to a proactive Global South coalition builder through ISA, CDRI, and updated NDCs.',
      intro: 'Note India accounts for ~17% of humanity yet <4% of historical cumulative emissions, giving moral weight to CBDR-RC.',
      dims: [
        'Institutional leadership: ISA (solar finance), CDRI (island/infra resilience), and Global Biofuels Alliance.',
        'Domestic credibility: Exceeding solar/renewable NDC intensity milestones while expanding green hydrogen.',
        'Core friction: Unfulfilled $100B+ climate finance & EU CBAM carbon border tax hitting developing exports.',
      ],
      wayForward: 'Channel concessional blended finance via ISA/Green Climate Fund and push fair CBAM transition exemptions.',
    },
    facts: [
      'Three Rio Conventions (1992): UNFCCC (Climate) + CBD (Biodiversity) + UNCCD (Desertification).',
      'India Net Zero target year = 2070; 2030 NDC = 45% GDP emissions-intensity drop vs 2005 & 50% non-fossil power.',
      'Kigali Amendment amends the MONTREAL Protocol (NOT UNFCCC/Paris) to phase down HFCs.',
    ],
    hook: 'Rio 1992 Sisters = UNFCCC + CBD + UNCCD (Ramsar 1971 & CITES 1973 came earlier!).',
    mcq: {
      question: 'Which trio constitutes the three official "Rio Conventions" opened for signature around the 1992 Earth Summit?',
      options: [
        'Ramsar Convention, CITES, and Bonn CMS',
        'UNFCCC, Convention on Biological Diversity (CBD), and UNCCD',
        'Montreal Protocol, Basel Convention, and Kyoto Protocol',
        'Stockholm Convention, Minamata Convention, and Paris Agreement',
      ],
      correctIndex: 1,
      explanation: 'The 1992 Rio Earth Summit originated UNFCCC (climate), CBD (biodiversity), and UNCCD (desertification).',
    },
  },

  gold_sci_06: {
    definition:
      'Modern digital networks rely on Optical Fibre Total Internal Reflection (TIR), 5G millimetre-wave spectrum bands, Cloud computing, and foundation Artificial Intelligence.',
    background:
      'From submarine fibre cables carrying >95% of global internet traffic to India’s indigenous 5G stack and IndiaAI Mission, telecom physics now underpins governance and DPI.',
    whyItMatters:
      'High-yield UPSC Prelims Science & Tech: Optical Fibre working principle (TIR, NOT diffraction!), 5G speed vs range trade-offs (low/mid/mmWave), LLM hallucinations/deepfakes, and BharatNet/DPI.',
    subtopicA: {
      title: 'Optical Fibre Physics (TIR) & 5G Spectrum Trade-Offs',
      explanation: 'Wireless 5G connects the last mile, while optical glass fibres carry high-bandwidth data across continents.',
      points: [
        ['Total Internal Reflection (TIR)', 'Light enters higher-refractive-index glass CORE surrounded by lower-index CLADDING above the critical angle—bouncing with near-zero attenuation.'],
        ['5G Three-Band Architecture', 'Low-band (<1 GHz: wide rural coverage, modest speed); Mid-band (3.3–3.6 GHz: optimal capacity + urban coverage); High mmWave (24+ GHz: multi-Gbps ultra-low <1ms latency, tiny range blocked by walls!).'],
        ['Key 5G Enablers', 'Network Slicing (virtual dedicated lanes for telemedicine/drones), Massive MIMO antennas, and Edge Computing (local processing).'],
      ],
      refs: ['BharatNet Optical Fibre', '5G Spectrum Bands', 'IndiaAI Mission (Compute GPUs)'],
    },
    subtopicB: {
      title: 'Cloud, Edge Computing & AI Governance Risks',
      explanation: 'Generative AI transformers scale predictive pattern recognition while creating accountability challenges.',
      points: [
        ['Cloud Service Tiers', 'IaaS (raw servers/storage), PaaS (developer runtime/OS), SaaS (end-user web apps); MeghRaj serves as India’s National Cloud framework.'],
        ['Edge vs Cloud', 'Edge processes autonomous car braking or ICU vitals directly on-device/tower to eliminate round-trip cloud latency.'],
        ['AI Risks in Governance', 'Algorithmic bias, hallucinated legal citations, synthetic deepfake misinformation in elections, and massive GPU/water footprint—addressed by Digital India Act / watermark advisories.'],
      ],
      refs: ['GPAI (Global Partnership on AI)', 'MeghRaj National Cloud', 'AI Safety & Watermarking'],
    },
    table: {
      caption: '5G Spectrum Tiers: Low-Band vs Mid-Band vs High (mmWave)',
      columns: ['Band Tier', 'Typical Coverage Range', 'Speed & Latency Profile'],
      rows: [
        ['Low-Band (<1 GHz, e.g. 700 MHz)', 'Broad rural/indoor wall penetration', 'Modest jump over 4G (~50–250 Mbps)'],
        ['Mid-Band (3.3–3.6 GHz C-Band)', 'Balanced metro/city tower grid', 'High capacity (400–900 Mbps) + strong reliability'],
        ['High-Band mmWave (26+ GHz)', 'Short hotspot line-of-sight (<few 100m)', 'Peak multi-Gbps + <1–4 ms ultra-low latency'],
      ],
    },
    examples: [
      {
        title: 'BharatNet Connecting 2.5 Lakh Gram Panchayats via Optical Fibre',
        tag: 'India · Digital Infrastructure',
        narrative: 'Extending high-capacity dark optical fibre to rural Gram Panchayats enables remote e-GramSwaraj, telemedicine, and UPI offline/merchant resilience.',
        takeaway: 'Connects TIR optical physics directly to closing the rural-urban digital divide.',
      },
      {
        title: 'Open-Source DPI Stack + Bhashini Multilingual AI',
        tag: 'Sovereign Tech',
        narrative: 'Combining Aadhaar/UPI/ONDC open protocols with Bhashini voice-AI allows non-English citizens to access welfare schemes via voice in local languages.',
        takeaway: 'Showcases "AI for Inclusion" avoiding monopolistic private data silos.',
      },
    ],
    trap: {
      pair: 'Optical Fibre Refractive Index Direction & Refraction vs TIR',
      check: 'Optical fibre requires CORE to have a HIGHER refractive index than CLADDING (never lower!) and operates via Total Internal REFLECTION—NOT diffraction or polarization.',
    },
    mains: {
      paper: 'GS-III · Science & Tech',
      prompt: 'Examine how sovereign compute infrastructure (IndiaAI Mission) and Telecom/DPI can harness AI for governance while mitigating deepfake and privacy risks.',
      intro: 'Recognize AI as a dual-use general-purpose technology shaping agriculture, health triage, and election integrity.',
      dims: [
        'Opportunities: Crop advisory, Bhashini language access, court transcription, & targeted PDS fraud detection.',
        'Risks: Synthetic audio/video deepfakes, copyright disputes, black-box welfare exclusions, and energy/water strain.',
        'Safeguards: DPDP Act (2023) consent guardrails, cryptographic provenance watermarks, & human-in-the-loop review.',
      ],
      wayForward: 'Pair subsidized public GPU compute for startups with algorithmic impact audits for public-sector AI.',
    },
    facts: [
      'Optical Fibre TIR condition: 1) Light travels denser CORE → rarer CLADDING; 2) Incidence angle > Critical Angle.',
      'Higher 5G frequency (mmWave) = Higher data bandwidth, SHORTER range & poorer wall penetration.',
      'Edge computing cuts latency by processing data near the sensor rather than distant central clouds.',
    ],
    hook: 'Core > Cladding index = TIR! Higher 5G GHz = Faster data, Shorter wall reach!',
    mcq: {
      question: 'Which physical condition is essential for Total Internal Reflection inside an optical communication fibre?',
      options: [
        'The inner core must have a lower refractive index than the outer cladding',
        'The inner core must have a higher refractive index than the outer cladding',
        'Light must strike the boundary below the critical angle perpendicular to the wall',
        'The fibre must convert laser photons directly into X-ray wavelengths',
      ],
      correctIndex: 1,
      explanation: 'Total Internal Reflection requires light to travel from an optically denser core (higher refractive index) toward a rarer cladding (lower index) at an angle exceeding the critical angle.',
    },
  },

  gold_sci_07: {
    definition:
      'India’s foreign policy evolved from Nehruvian Non-Alignment & Panchsheel (1954) toward pragmatic Strategic Autonomy, Neighbourhood First, Act East, and Multi-Alignment.',
    background:
      'Post-Cold War multipolarity, China’s Belt and Road rise, and Indo-Pacific maritime salience led India to balance US/Quad ties alongside Russia, Global South, and West Asia.',
    whyItMatters:
      'Core GS-II International Relations foundation: exact 5 Panchsheel principles, Gujral Doctrine (non-reciprocity), Neighbourhood First tensions, Look East → Act East, and Strategic Autonomy.',
    subtopicA: {
      title: 'Panchsheel (1954), NAM & Gujral Doctrine',
      explanation: 'Core principles remain sovereign equality, avoiding entangling military alliances, and constructive regional diplomacy.',
      points: [
        ['Panchsheel 5 Principles (1954)', '1) Mutual respect for sovereignty/integrity, 2) Mutual non-aggression, 3) Non-interference in internal affairs, 4) Equality & mutual benefit, 5) Peaceful co-existence.'],
        ['Non-Alignment ≠ Isolation', 'NAM retained independent judgment on global crises; evolved today into issue-based "Multi-Alignment" (Quad + BRICS/SCO).'],
        ['Gujral Doctrine (1996)', 'India, as South Asia’s giant, offers UNILATERAL (non-reciprocal) good-faith concessions to immediate smaller neighbours (except Pakistan reciprocity nuances), bans territory use against another, and respects sovereignty.'],
      ],
      refs: ['1955 Bandung Afro-Asian Conference', 'Indus & Ganga (1996) Treaties', 'Voice of Global South Summit'],
    },
    subtopicB: {
      title: 'Neighbourhood First, Act East & Indo-Pacific Pivot',
      explanation: 'Connectivity (Chabahar, IMT Highway, BBIN) anchors regional influence against debt-trap geopolitics.',
      points: [
        ['Neighbourhood First & SAGAR', 'Immediate periphery priority (Sri Lanka 2022 bailout, Nepal/Bhutan hydel, Bangladesh rail-port transit); SAGAR (Security and Growth for All in the Region) covers Indian Ocean littoral.'],
        ['Look East → Act East (2014)', 'Upgraded economic ASEAN engagement into strategic, defence, & connectivity integration across Northeast India–Southeast Asia–Indo-Pacific (Japan, Vietnam, Australia).'],
        ['Indo-Pacific Strategy', 'Advocates a free, open, inclusive rules-based order upholding UNCLOS maritime law without rigid anti-anyone military blocs.'],
      ],
      refs: ['UNCLOS Maritime Order', 'BBIN Motor Vehicles Agreement', 'IMEC Corridor'],
    },
    table: {
      caption: 'Evolution of India’s Grand Strategy Eras',
      columns: ['Phase', 'Defining Doctrine', 'Core Strategic Objective'],
      rows: [
        ['1947–1991', 'Non-Alignment (NAM) & Panchsheel', 'Preserve post-colonial autonomy away from US–USSR blocs'],
        ['1991–2014', 'Look East, Gujral Doctrine & US Nuclear Deal', 'Post-Cold War market integration & nuclear normalization'],
        ['2014–Present', 'Multi-Alignment, SAGAR & Global South', 'Bridge West and Global South while balancing China'],
      ],
    },
    examples: [
      {
        title: 'India’s ~$4 Billion Rescue Lifeline to Sri Lanka (2022)',
        tag: 'Neighbourhood First Practice',
        narrative: 'When Colombo faced acute fuel and sovereign default crisis, India stepped in rapidly with credit lines, swaps, and IMF assurances ahead of delayed multilateral aid.',
        takeaway: 'Demonstrates "First Responder" regional credibility over zero-sum prestige.',
      },
      {
        title: 'Balancing Quad Membership with Russian Crude & BRICS+',
        tag: 'Strategic Autonomy in Action',
        narrative: 'India deepened defense/tech pacts (iCET) with Washington and Tokyo while preserving energy security and multi-polar voice inside BRICS.',
        takeaway: 'Illustrates issue-based multi-alignment rather than rigid Cold War bloc loyalty.',
      },
    ],
    trap: {
      pair: 'Gujral Doctrine Non-Reciprocity vs NAM Neutrality',
      check: 'NAM never meant passive "Swiss neutrality"—it meant active independent foreign-policy judgment! And the Gujral Doctrine specifically asks India to give WITHOUT expecting equal reciprocity from smaller immediate neighbours.',
    },
    mains: {
      paper: 'GS-II · International Relations',
      prompt: '“From Non-Alignment to Multi-Alignment: India’s foreign policy has changed in tactics while keeping Strategic Autonomy intact.” Discuss.',
      intro: 'Trace continuity from Bandung-era independence of action to contemporary plurilateral minilaterals (Quad, I2U2, BRICS).',
      dims: [
        'Continuity: Refusal to join treaty military alliances; focus on sovereign decision-making.',
        'Adaptation: Moving from defensive non-bloc posture to proactive rule-shaping ("Vishwa Mitra").',
        'Structural pressures: Managing border tensions with China alongside Neighbourhood regime volatility.',
      ],
      wayForward: 'Pair timely Neighbourhood infrastructure project delivery with domestic manufacturing strength that backs diplomacy.',
    },
    facts: [
      'Panchsheel was formally signed in the 1954 India–China Tibet Agreement (prior to 1955 Bandung).',
      'SAGAR stands for "Security and Growth for All in the Region" (launched 2015, Indian Ocean focus).',
      'India–ASEAN upgraded ties to Comprehensive Strategic Partnership as Act East widened into Indo-Pacific.',
    ],
    hook: 'NAM → Look East → Gujral (Non-reciprocal neighbours) → Act East + SAGAR + Multi-Alignment.',
    mcq: {
      question: 'Which principle lies at the heart of the 1996 Gujral Doctrine in Indian diplomacy?',
      options: [
        'Enforcing strict 1:1 trade reciprocity with all South Asian neighbours',
        'Extending unilateral good-faith concessions to smaller immediate neighbours without demanding reciprocity',
        'Joining formal Cold War-style collective defence treaties in West Asia',
        'Withdrawing completely from Indian Ocean maritime engagements',
      ],
      correctIndex: 1,
      explanation: 'I.K. Gujral proposed that as the largest South Asian power, India should not insist on strict reciprocity from smaller neighbours (Bangladesh, Bhutan, Maldives, Nepal, Sri Lanka).',
    },
  },

  gold_sci_08: {
    definition:
      'Post-WWII global governance rests on the 6 UN Principal Organs (UNSC, UNGA, ICJ, ECOSOC, Secretariat, Trusteeship) and the economic triad: IMF, World Bank, and WTO.',
    background:
      'Designed at Dumbarton Oaks and Bretton Woods (1944–45) under victorious Allied power dynamics, these bodies face severe 21st-century legitimacy and reform demands from the Global South.',
    whyItMatters:
      'Classic UPSC Prelims facts: exact 6 UN Organs, ICJ HQ (The Hague — only one outside NY!), World Bank 5-arm group (IBRD+IDA vs IFC/MIGA/ICSID), IMF SDRs/Quotas, and WTO Appellate crisis.',
    subtopicA: {
      title: 'United Nations Six Principal Organs & UNSC Reform',
      explanation: 'While UNGA represents all 193 states equally ("1 nation, 1 vote"), binding peace enforcement sits inside the 15-member Security Council.',
      points: [
        ['6 Principal Organs', 'UNGA (deliberative, all 193 members), UNSC (5 permanent veto P5 + 10 elected 2-yr non-permanent), ECOSOC (54 members), Secretariat (UNSG), Trusteeship Council (suspended 1994), and ICJ.'],
        ['ICJ Location & Term', 'Headquartered at Peace Palace, THE HAGUE (Netherlands)—only main UN organ NOT in New York! 15 judges elected to 9-year terms by UNGA + UNSC separately.'],
        ['G4 & UNSC Reform', 'India, Japan, Germany, Brazil (G4) campaign for expanded permanent & non-permanent seats; opposed by "Uniting for Consensus" (Coffee Club).'],
      ],
      refs: ['UN Charter Ch. VII', 'G4 Coalition', 'ICJ Kulbhushan Jadhav Case'],
    },
    subtopicB: {
      title: 'Bretton Woods Twins (IMF & World Bank) + WTO Architecture',
      explanation: 'IMF guards short-term macro/BoP stability; World Bank funds long-term poverty & infrastructure development; WTO rules multilateral trade.',
      points: [
        ['IMF Core Functions', 'Quota-weighted voting, BoP crisis bailout loans (EFF/SBA), Article IV macro surveillance, and SDR reserve allocation.'],
        ['World Bank Group (5 Arms)', 'IBRD (middle-income sovereign loans) + IDA (interest-free/concessional soft loans to poorest nations — India graduated from IDA) + IFC (private sector!) + MIGA (political risk insurance!) + ICSID (arbitration — India NOT a member!).'],
        ['WTO Ministerial & Dispute Crisis', 'Ministerial Conference meets ~every 2 yrs; consensus rule + Appellate Body frozen by US blocking judge appointments since 2019.'],
      ],
      refs: ['India NOT in ICSID', 'IMF Quota Formula Reform', 'WTO Public Stockholding'],
    },
    table: {
      caption: 'IMF vs World Bank (IBRD/IDA) vs WTO Institutional Mandate',
      columns: ['Institution (HQ)', 'Primary Global Mandate', 'Key Governance / Structural Issue'],
      rows: [
        ['IMF (Washington, D.C.)', 'Exchange stability, BoP bailouts, macro surveillance', 'Slow quota share shift toward China/India/Global South'],
        ['World Bank (Washington, D.C.)', 'Long-term development, poverty & infra lending', 'US veto weight (>15% on key 85% supermajority votes); ICSID gap'],
        ['WTO (Geneva, Switzerland)', 'Binding trade rules, tariff cuts & dispute settlement', 'Paralyzed Appellate Body & stalled Doha/Agri permanent solution'],
      ],
    },
    examples: [
      {
        title: 'World Bank IFC Green Bonds vs ICSID Non-Membership',
        tag: 'India & Multilateral Law',
        narrative: 'While India actively partners with IBRD and IFC for renewable/metro projects, India declined ICSID arbitration to protect sovereign regulatory autonomy against foreign investor suits.',
        takeaway: 'Essential Prelims nuance: India belongs to 4 of 5 World Bank Group arms—NOT ICSID!',
      },
      {
        title: 'African Union Joining G20 Permanently at New Delhi (2023)',
        tag: 'Reformed Multilateralism',
        narrative: 'India’s G20 Presidency catalyzed permanent G20 membership for the 55-nation African Union, breaking decades-old exclusion.',
        takeaway: 'Demonstrates minilateral & G20 reforms advancing Global South representation while UNSC remains deadlocked.',
      },
    ],
    trap: {
      pair: 'World Bank 5 Arms Membership & ICJ Headquarters',
      check: 'India is a member of IBRD, IDA, IFC, and MIGA—NOT ICSID! And ICJ sits in The Hague (Netherlands), NOT New York or Geneva (WTO sits in Geneva).',
    },
    mains: {
      paper: 'GS-II · Global Institutions',
      prompt: 'Critically assess why 1945 multilateral institutions (UNSC, IMF, WTO) face a crisis of relevance, and examine India’s agenda for "Reformed Multilateralism".',
      intro: 'Contrast today’s multipolar economy and climate/AI transnational shocks with stagnant 1945 veto and quota rules.',
      dims: [
        'UNSC paralysis: P5 veto abuse paralyzing responses to Ukraine, Gaza, and UNPKO mandates.',
        'Bretton Woods deficit: Inadequate IMF/MDB climate adaptation capital (motivating Bridgetown Initiative & NDB).',
        'WTO deadlock: Appellate Body freeze encouraging unilateral tariffs, subsidies & CBAM.',
      ],
      wayForward: 'Reform IMF voting shares, create permanent African/Latin/Indian UNSC representation, and restore two-tier WTO dispute adjudication.',
    },
    facts: [
      'UN Trusteeship Council suspended operations in 1994 after Palau gained independence.',
      'IBRD + IDA together are technically termed "The World Bank" (other 3 join to form "World Bank Group").',
      'IMF = BoP short-term stability; World Bank = long-term structural/infra development.',
    ],
    hook: 'WB Group = IBRD + IDA + IFC + MIGA + [ICSID — India NO!]; Only ICJ is in The Hague!',
    mcq: {
      question: 'India is a member of all of the following World Bank Group institutions EXCEPT:',
      options: [
        'International Finance Corporation (IFC)',
        'Multilateral Investment Guarantee Agency (MIGA)',
        'International Development Association (IDA)',
        'International Centre for Settlement of Investment Disputes (ICSID)',
      ],
      correctIndex: 3,
      explanation: 'India belongs to IBRD, IDA, IFC, and MIGA, but has not joined ICSID due to concerns over investor–state arbitration balance.',
    },
  },

  gold_sci_09: {
    definition:
      'Indian society blends extraordinary linguistic, caste, tribal, and religious diversity ("salad bowl" pluralism) with rapid urbanization, shifting family structures, and a youth demographic window.',
    background:
      'Understanding sociological institutions—caste vs class mobility, tribal Panchsheel integration, regionalism vs sub-nationalism, and secular coexistence—is central to GS-I.',
    whyItMatters:
      'Direct GS-I & Essay backbone: Unity in Diversity, Sanskritization vs Westernization (M.N. Srinivas), Caste politicization (Rajni Kothari), Tribal Panchsheel (Elwin/Nehru), and Urbanization paradoxes.',
    subtopicA: {
      title: 'Diversity, Caste Transformation & Tribal Panchsheel',
      explanation: 'Modernization did not erase caste or community; instead, education, voting, and migration transformed vertical hierarchy into horizontal interest blocs.',
      points: [
        ['Caste–Politics Dialectics', 'M.N. Srinivas explained upward ritual imitation (Sanskritization) & Dominant Castes; Rajni Kothari noted electoral democracy mobilized horizontal caste federations for resource bargaining.'],
        ['Tribal Panchsheel (Nehru–Elwin)', 'Avoids BOTH colonial "isolation museum" AND forced "assimilation"—advocating tribes develop along their own genius, respecting land/forest rights (5th/6th Schedules, FRA 2006).'],
        ['Secular Coexistence vs Communalism', 'Centuries of vernacular syncretism (Bhakti–Sufi, shared crafts & festivals) co-exist with modern electoral polarization needing rule-of-law fairness.'],
      ],
      refs: ['12th NCERT Indian Society', 'M.N. Srinivas (Dominant Caste)', 'Forest Rights Act (2006)'],
    },
    subtopicB: {
      title: 'Gender, Family Transitions & Demographic Dividend',
      explanation: 'Nuclearization, rural-urban circular migration, and delayed marriage coexist with persistent care-work burdens and skewed child sex ratios.',
      points: [
        ['Nuclear Yet Functional Joint Ties', 'Urban jobs create residential nuclear families while festival/elder-care financial ties remain "functionally extended".'],
        ['Women Empowerment Challenges', 'Improvements in female college enrolment & PRIs contrast with low urban FLFPR, unpaid care burden, and safety deficits.'],
        ['Ageing vs Youth Divergence', 'Southern states confront rising silver-economy eldercare early while Northern states must generate mass youth jobs within 20 years.'],
      ],
      refs: ['Beti Bachao Beti Padhao (SRB gain)', 'NFHS-5 Women Agency Metrics', 'Urban Slums & Circular Migrants'],
    },
    table: {
      caption: 'Sociological Approaches to Tribal Policy in India',
      columns: ['Approach', 'Core Philosophy', 'Policy Outcome / Assessment'],
      rows: [
        ['Isolationism (Colonial Excluded Areas)', 'Shield tribes strictly from outside contact', 'Protected culture briefly, yet stalled health & schools'],
        ['Blind Assimilation', 'Merge tribes abruptly into mainstream market culture', 'Caused land alienation, cultural loss & distress migration'],
        ['Tribal Panchsheel (Integration)', 'Empower autonomous development respecting forest/culture', 'Basis of 5th/6th Schedules, PESA 1996 & FRA 2006'],
      ],
    },
    examples: [
      {
        title: 'Kudumbashree Self-Help Groups (Kerala) & Jeevika (Bihar)',
        tag: 'India · Gender & Social Capital',
        narrative: 'Women-led SHG federations evolved from micro-credit circles into municipal waste collectors, community kitchens, and Gram Sabha decision-makers.',
        takeaway: 'Economic agency directly reinforces domestic voice and local civic leadership.',
      },
      {
        title: 'Linguistic States Reorganization (1956) Strengthening Unity',
        tag: 'Plural Federalism',
        narrative: 'Contrary to fears of Balkanization, linguistic states lowered administration barriers, anchored mother-tongue literacy, and neutralized secessionist resentment.',
        takeaway: 'Accommodating cultural identity institutionally deepens national unity ("Holding-Together Federalism").',
      },
    ],
    trap: {
      pair: 'Tribal Isolation vs Assimilation vs Nehru’s Panchsheel Integration',
      check: 'Independent India’s constitutional policy is INTEGRATION along tribes’ own genius (Tribal Panchsheel)—neither forced cultural assimilation nor colonial museum isolation.',
    },
    mains: {
      paper: 'GS-I · Indian Society',
      prompt: '“Urbanization and electoral democracy have weakened traditional caste taboos, yet sharpened caste consciousness as a political identity.” Critically examine.',
      intro: 'Reference Andre Beteille and Rajni Kothari on the shift from ritual purity hierarchy to horizontal resource competition.',
      dims: [
        'Weakening of orthodoxy: Anonymous urban transit, mixed workplaces, and legal protections reducing commensality barriers.',
        'Resilience: Endogamous marriage preferences, caste associations bargaining for quotas, and spatial ghettoization in metros.',
        'Corrective levers: Equitable public education, formal private-sector skilling, and strict SC/ST Act enforcement.',
      ],
      wayForward: 'Combine constitutional anti-discrimination enforcement with broad economic mobility across non-farm jobs.',
    },
    facts: [
      'Nehru’s 5 Tribal Panchsheel principles prioritize protecting tribal land/forests and training tribal own-cadre administrators.',
      '5th Schedule covers 10 mainland states (Advisory Council/PESA); 6th Schedule covers AMTM (Assam, Meghalaya, Tripura, Mizoram Autonomous District Councils).',
      'M.N. Srinivas coined BOTH "Sanskritization" and "Dominant Caste".',
    ],
    hook: '6th Schedule Tribes = A-M-T-M (Assam, Meghalaya, Tripura, Mizoram — NEVER Manipur!). Tribal Policy = Integration!',
    mcq: {
      question: 'Which state is NOT covered under the Autonomous District Council framework of the Sixth Schedule of the Constitution?',
      options: ['Assam', 'Meghalaya', 'Manipur', 'Mizoram'],
      correctIndex: 2,
      explanation: 'The Sixth Schedule covers tribal areas specifically in Assam, Meghalaya, Tripura, and Mizoram (AMTM)—NOT Manipur.',
    },
  },

  gold_sci_10: {
    definition:
      'Foundational GS-IV ethics anchors democratic governance in Constitutional Morality, Weberian political neutrality, Nolan’s Seven Principles of Public Life, and responsive Citizen Charters.',
    background:
      'Since legal codes cannot anticipate every street-level conflict of interest, civil servants rely on ethical competence, empathy for the vulnerable, and impartial accountability.',
    whyItMatters:
      'Core GS-IV Ethics & Essay architecture: Nolan 7 Principles, Gandhi’s 7 Sins & Talisman, Sevottam Citizens’ Charter model, RTI transparency, and Neutrality vs Commitment.',
    subtopicA: {
      title: 'Constitutional Morality, Nolan’s 7 Principles & Neutrality',
      explanation: 'Civil servants swear loyalty to the Constitution rather than partisan regimes, pairing fearless advice with faithful lawful execution.',
      points: [
        ['Nolan Committee (7 Principles)', 'Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership (S-I-O-A-O-H-L).'],
        ['Civil Service Neutrality', 'Impartial execution regardless of ruling party ideology, balanced with fearless objective file noting ("speaking truth to power") AND "committed" loyalty ONLY to constitutional values—never a party!'],
        ['Gandhi’s Talisman & 7 Sins', 'Evaluate policies by impact on the poorest and weakest person; remember 7 Social Sins (Wealth without work, Commerce without morality, Science without humanity, Politics without principles).'],
      ],
      refs: ['2nd ARC 4th Report (Ethics in Governance)', 'Nolan Committee (1995)', 'AIS Conduct Rules'],
    },
    subtopicB: {
      title: 'Citizen-Centric Governance: Sevottam, Charters & RTI',
      explanation: 'Transparency tools close information asymmetry between powerful discretion and ordinary citizens.',
      points: [
        ['Sevottam Framework (2nd ARC)', 'Three pillars: 1) Citizen’s Charter & Service Standards, 2) Public Grievance Redressal Mechanism, 3) Service Delivery Capability building.'],
        ['RTI Act (2005) Ethos', 'Converts official secrecy presumption into citizen transparency right; Section 4 proactive disclosure minimizes discretionary harassment.'],
        ['Accountability vs Anonymity', 'Ministerial responsibility shields honest officers politically while independent Lokpal/CVC and social audits enforce integrity.'],
      ],
      refs: ['RTI Act Sec. 4 Proactive Disclosure', 'Sevottam 3-Module Model', 'Social Audit (MGNREGA/Meghalaya)'],
    },
    table: {
      caption: 'Rule-Bound Bureaucracy vs Ethical Citizen-Centric Administration',
      columns: ['Dimension', 'Rigid Rule-Obsessed Model', 'Constitutional & Compassionate Model'],
      rows: [
        ['Approach to Rules', 'Rules treated as ends in themselves ("Red Tape")', 'Rules treated as means to lawful citizen justice & welfare'],
        ['Vulnerable Citizen Care', 'Turns away illiterate elders for minor document gaps', 'Applies proactive facilitation & Gandhi’s Talisman'],
        ['Policy Advice', 'Sycophantic compliance ("Yes-man") or passive obstruction', 'Fearless objective evidence in writing; loyal implementation'],
      ],
    },
    examples: [
      {
        title: 'Armstrong Pame ("Miracle Man") & People’s Road (Manipur)',
        tag: 'Public Service Leadership',
        narrative: 'Facing zero central budget sanction for a remote 100-km Tamenglong village track, IAS officer Armstrong Pame mobilized transparent crowdfunding and local community labour to connect cut-off villagers.',
        takeaway: 'Illustrates Nolan’s Selflessness and Leadership solving genuine isolation within ethical boundaries.',
      },
      {
        title: 'Meghalaya Social Audit Legislation (First in India)',
        tag: 'Institutional Accountability',
        narrative: 'Institutionalized independent community-led social audits across 20+ welfare schemes rather than leaving audits solely to internal departmental files.',
        takeaway: 'Embeds openness and citizen participation structurally into local governance.',
      },
    ],
    trap: {
      pair: '"Committed Bureaucracy" Abuse vs Constitutional Commitment',
      check: 'Civil servants must be politically NEUTRAL across parties yet passionately COMMITTED to Constitutional values (justice, equality, secularism)—never "committed" to a political party or leader!',
    },
    mains: {
      paper: 'GS-IV · Ethics & Integrity',
      prompt: '“Integrity without compassion turns rigid, while compassion without integrity invites arbitrariness.” Illustrate with civil service examples.',
      intro: 'Anchor the balance in Aristotle’s Golden Mean and Dr. Ambedkar’s Constitutional Morality.',
      dims: [
        'Compassion balanced by Rule of Law: Facilitating missing KYC for an elderly widow rather than illegally bypassing norms.',
        'Integrity balanced by Fearless Advice: Recording written dissent respectfully without becoming vindictive.',
        'Institutional tools: Section 4 RTI transparency, Sevottam grievance timelines, and empathetic field visits.',
      ],
      wayForward: 'Combine 360-degree ethical appraisal, whistleblower safeguards, and regular Citizen’s Charter social audits.',
    },
    facts: [
      'Nolan’s 7 Principles: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.',
      'Sevottam 3 Pillars = Citizen Charter + Grievance Redressal + Service Capability.',
      '2nd ARC 4th Report is titled "Ethics in Governance" and 12th Report is "Citizen Centric Administration".',
    ],
    hook: 'Nolan 7 = S-I-O-A-O-H-L (Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership).',
    mcq: {
      question: 'Which trio constitutes the three foundational pillars of the 2nd ARC’s "Sevottam" model of public service delivery?',
      options: [
        'Privatization, Deregulation, and Disinvestment',
        'Citizen’s Charter, Public Grievance Redressal, and Service Delivery Capability',
        'Confidentiality, Discretionary Power, and Seniority Promotion',
        'Centralized Procurement, Judicial Immunity, and Zero Audits',
      ],
      correctIndex: 1,
      explanation: 'Sevottam assesses public offices on effective Citizen’s Charters, responsive Grievance Redressal, and internal Service Delivery Capability.',
    },
  },
};

export const GROUP_C_ENRICHMENTS: Record<string, AcademyUnitEnrichment> = Object.fromEntries(
  Object.entries(RAW_SPECS).map(([unitId, spec]) => [unitId, buildEnrichment(spec)]),
);

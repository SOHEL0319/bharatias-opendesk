import { AcademyUnitEnrichment } from '../../types/curriculum';

/**
 * Flagship UPSC Academy Enrichments — Group A (Odd Levels 1, 3, 5, 7, 9)
 * Covers Indian Polity, History & Culture, and Geography (gold_*_01..05).
 * Dynamically imported on demand so the initial JS bundle stays lean.
 */
export const GROUP_A_ENRICHMENTS: Record<string, AcademyUnitEnrichment> = {
  gold_pol_01: {
    coreContext: {
      definition:
        'A constitution is the supreme basic legal-moral charter of a polity that constitutes the organs of State, allocates lawmaking authority, and enforces binding checks on arbitrary power.',
      background:
        'Evolved globally from Britain’s Magna Carta (1215) and the US written Constitution (1787) to India’s 1950 social-transformative Constitution drafted after centuries of arbitrary colonial rule under Crown Acts.',
      whyItMatters:
        'UPSC regularly tests the conceptual line between merely having a written constitution and practising genuine "constitutionalism" (limited, accountable State authority).',
    },
    structuredSubtopics: [
      {
        title: 'Four Core Functions of a Constitution (NCERT Class 11 Framework)',
        explanation:
          'Every viable political society relies on a foundational covenant so diverse communities can cooperate peacefully without fearing majoritarian or executive overreach.',
        keyPoints: [
          { lead: '1. Coordination & Assurance', detail: 'Sets predictable public rules so citizens know their rights and others’ duties before disputes arise.' },
          { lead: '2. Specification of Decision-Making', detail: 'Answers who decides law in society—allocating authority to Parliament, State Assemblies, and Cabinet.' },
          { lead: '3. Limitations on Government', detail: 'Enforces substantive boundaries (Part III Fundamental Rights) that no simple legislative majority can violate.' },
          { lead: '4. Enabling Collective Aspirations', detail: 'Empowers the State (Part IV DPSPs) to dismantle caste exclusion, poverty, and illiteracy actively.' },
        ],
        references: ['Article 13 (Judicial Review)', 'Part III (Fundamental Rights)', 'Part IV (DPSPs)'],
      },
      {
        title: 'Constitution vs Constitutionalism',
        explanation:
          'UPSC Prelims repeatedly distinguishes the existence of a written text from an active system of restrained power.',
        keyPoints: [
          { lead: 'Written Text Alone Is Insufficient', detail: 'Authoritarian regimes often publish written constitutions on paper while concentrating unchecked power in one ruler.' },
          { lead: 'Pillars of Constitutionalism', detail: 'Separation of powers, independent judiciary, free press, periodic elections, and enforceable Fundamental Rights.' },
          { lead: 'Indian Anchor — Basic Structure', detail: 'Kesavananda Bharati (1973) ensures even Parliament’s Art. 368 amending power cannot destroy constitutional limits.' },
        ],
        references: ['Kesavananda Bharati v. State of Kerala (1973)', 'I.R. Coelho v. State of Tamil Nadu (2007)'],
      },
    ],
    comparisonTable: {
      caption: 'Written Constitution vs Substantive Constitutionalism',
      columns: ['Dimension', 'Written Constitution (Form)', 'Constitutionalism (Substance)'],
      rows: [
        ['Core Meaning', 'Codified document creating State offices', 'Political philosophy & practice of legally limited government'],
        ['Power Constraint', 'Can exist without real limits (e.g., nominal charters)', 'Actively voids arbitrary laws via independent courts (Art. 13)'],
        ['Example Contrast', 'Colonial GoI Acts or single-party charters', 'India’s Basic Structure Doctrine & Rule of Law'],
      ],
    },
    realWorldExamples: [
      {
        title: 'S.R. Bommai v. Union of India (1994) — Checking Arbitrary Article 356',
        contextTag: 'India · Constitutional Restraint',
        narrative:
          'When Union governments repeatedly dismissed elected State ministries under Article 356 on partisan grounds, a 9-judge Supreme Court bench subjected President’s Rule to judicial review and floor-test verification.',
        takeaway: 'Demonstrates constitutionalism in action: converting an emergency power into a legally accountable trust.',
      },
      {
        title: 'Weimar Constitution vs Nazi Enabling Act (1933)',
        contextTag: 'Global · Form Without Restraint',
        narrative:
          'Germany possessed a formal written democratic constitution in 1919, yet emergency loopholes and the 1933 Enabling Act allowed legal suspension of civil liberties without destroying the paper text.',
        takeaway: 'Explains why UPSC emphasizes that a constitution alone does not guarantee democracy without enforceable institutional checks.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Constitutionalism vs Written Constitution',
        realityCheck: 'Unwritten UK practices strong constitutionalism through Parliamentary conventions & courts, whereas some written constitutions lack real limits.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-II · Indian Polity',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        '“A constitution is not merely a lawyer’s document; it is a vehicle of social transformation and restrained authority.” Examine with Indian examples.',
      introHook:
        'Open by citing Dr. B.R. Ambedkar’s observation alongside the 1950 Constitution’s twin mandate: limiting arbitrary power (Part III) while empowering egalitarian reform (Part IV).',
      bodyDimensions: [
        'Restraint pillar: Art. 13 judicial review, separation of powers, and Basic Structure guardrails.',
        'Transformative pillar: Art. 17 untouchability abolition, 73rd/74th local self-governance, and positive affirmative action.',
        'Living challenges: Criminalization of politics, ordinance route overuse, and pendulum of judicial overreach vs restraint.',
      ],
      wayForward:
        'Strengthen parliamentary committee scrutiny, internal party democracy, and constitutional literacy to keep both text and constitutional morality alive.',
    },
    detailedHierarchy: {
      definitions: [
        'Constitution: Supreme fundamental law constituting organs of State, defining citizen–State relations, and anchoring national values.',
        'Constitutionalism: Principle that governmental authority derives from and is strictly bounded by higher constitutional norms.',
      ],
      causesOrDrivers: [
        'Need for inter-community assurance in diverse, multi-lingual, post-colonial India.',
        'Replacing unchecked colonial executive discretion (Rowlatt/ordinance raj) with rule of law.',
      ],
      coreFeatures: [
        'Four NCERT Functions: Coordination, Decision-Allocation, Substantive Limits, Collective Aspirations.',
        'Balance between rigidity (federal provisions) and flexibility (ordinary statutory adaptability).',
      ],
      significance: [
        'Protects minority/individual dignity against temporary electoral majorities.',
        'Legitimizes democratic transitions and peaceful centre–state power sharing.',
      ],
      challenges: [
        'Gap between formal text and administrative implementation at grassroots level.',
        'Frequent ordinances, anti-defection tensions, and pendency weakening institutional checks.',
      ],
      reformsAndWayForward: [
        'Active parliamentary deliberation rather than hurried voice votes; strengthening Lokpal and autonomous oversight bodies.',
      ],
      keyFactsArticlesDates: [
        'Constitution Adopted: 26 November 1949 • Enforced: 26 January 1950',
        'Art. 13 (Laws inconsistent with FRs void) • Art. 32 (Constitutional Remedies) • Kesavananda Bharati (1973)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Four functions: Coordination, Allocation of decision-power, Limits on State, Aspirations of society.',
        'Constitutionalism = Limited Government (not equal to merely owning a written document).',
        'UK proves unwritten constitutions can uphold constitutionalism; authoritarian states prove written texts can fail it.',
        'Part III acts as negative check on State; Part IV acts as positive welfare compass.',
        'Basic Structure (Kesavananda Bharati, 1973) preserves core identity against Art. 368 misuse.',
      ],
      mustRememberFacts: [
        'NCERT 4 Functions Order: Coordination → Decision-Maker → Limits → Aspirations',
        'Article 13: Pre & post-constitutional laws breaching Part III are void',
        'S.R. Bommai (1994): Federalism & Secularism affirmed as Basic Structure',
      ],
      memoryHook: 'C-A-L-A = Coordination, Authority-allocation, Limits on State, Aspirations (NCERT 4 Functions).',
      quickSelfCheck: {
        question: 'Which statement best reflects the core meaning of "Constitutionalism" in UPSC Polity?',
        options: [
          'Government powers are legally defined and bounded by enforceable higher rules.',
          'A country must necessarily possess a codified single written text.',
          'Parliament enjoys unlimited sovereignty to abolish any judicial review.',
          'Emergency rules always supersede all Fundamental Rights permanently.',
        ],
        correctIndex: 0,
        explanation: 'Constitutionalism means legally limited government—possible even in unwritten democracies like the UK and absent in nominal written autocracies.',
      },
    },
  },

  gold_pol_02: {
    coreContext: {
      definition:
        'India’s Constituent Assembly (1946–1949) was the sovereign representative body constituted under the Cabinet Mission Plan to draft independent India’s Constitution.',
      background:
        'M.N. Roy first proposed the idea in 1934; the INC adopted it officially in 1935, and Britain accepted it in the August Offer (1940) before final formulation in May 1946.',
      whyItMatters:
        'UPSC tests seat distribution (389 vs 299 post-Partition), indirect PR-STV election mechanics, temporary vs permanent presidents, and committee chairpersons.',
    },
    structuredSubtopics: [
      {
        title: 'Cabinet Mission Plan Architecture & Seat Composition',
        explanation:
          'Rather than delaying independence for universal-franchise rolls amid communal tension, Cabinet Mission utilized existing 1945–46 provincial assemblies as electoral colleges.',
        keyPoints: [
          { lead: 'Original Total = 389 Seats', detail: '292 from 11 Governor’s Provinces + 4 from Chief Commissioners’ Provinces (Delhi, Ajmer-Merwara, Coorg, British Baluchistan) + 93 from Princely States.' },
          { lead: 'Post-Partition Strength = 299', detail: 'After Mountbatten Plan & Muslim League withdrawal, total fell to 299 (229 Provinces + 70 Princely States).' },
          { lead: 'Indirect PR-STV Election', detail: 'Provincial MLAs elected members via Proportional Representation with Single Transferable Vote across General, Muslim, and Sikh blocks (~1 seat per million).' },
        ],
        references: ['Cabinet Mission Plan (16 May 1946)', 'Indian Independence Act, 1947 (made Assembly sovereign)'],
      },
      {
        title: 'Key Functionaries, Timeline & Major Committees',
        explanation:
          'Working 2 years, 11 months, and 18 days across 11 sessions, the Assembly relied on specialist committees for consensus building.',
        keyPoints: [
          { lead: 'Inaugural & Permanent Leadership', detail: 'Dec 9, 1946: Dr. Sachchidananda Sinha (oldest member) temporary Chair; Dec 11, 1946: Dr. Rajendra Prasad elected President; H.C. Mukherjee & V.T. Krishnamachari Vice-Presidents.' },
          { lead: 'Drafting & Legal Pillars', detail: 'Sir B.N. Rau served as Constitutional Adviser (not a member); Dr. B.R. Ambedkar chaired the 7-member Drafting Committee formed Aug 29, 1947.' },
          { lead: '8 Major Committees', detail: 'Nehru chaired Union Powers & Union Constitution; Patel chaired Provincial Constitution & Fundamental Rights/Minorities Advisory Committee.' },
        ],
        references: ['11 Sessions (165 sittings)', '284 members signed final copy on Jan 24, 1950'],
      },
    ],
    comparisonTable: {
      caption: 'Constituent Assembly Before & After Partition (1946 vs 1947)',
      columns: ['Feature', 'Cabinet Mission Plan (1946)', 'Post-Independence Act (1947)'],
      rows: [
        ['Total Seats', '389 (296 British India + 93 States)', '299 (229 Provinces + 70 States)'],
        ['Sovereign Status', 'Bounded by Cabinet Mission grouping', 'Fully sovereign; met both as Constitution body & Parliament'],
        ['Dual Chairmanship', 'Constitution drafting focus only', 'Rajendra Prasad (Constitution) & G.V. Mavalankar (Legislative)'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Consensus Without Partisan Majoritarianism',
        contextTag: 'India · Institutional Precedent',
        narrative:
          'Although Congress held ~82% of provincial seats post-Partition, it intentionally inducted non-Congress legal minds—Dr. B.R. Ambedkar, Alladi Krishnaswami Ayyar, N. Gopalaswami Ayyangar, and Syama Prasad Mookerjee—to make the charter national, not partisan.',
        takeaway: 'Explains why Granville Austin described Assembly functioning as "decision by consensus and accommodation".',
      },
      {
        title: '15 Women Members Shaping Rights & Social Equality',
        contextTag: 'India · Inclusive Representation',
        narrative:
          'Leaders like Hansa Mehta (who pushed replacing "all men" with "all human beings" in the Universal Declaration & championed uniform civil/women’s rights), Dakshayani Velayudhan, Begum Aizaz Rasul, and Durgabai Deshmukh actively shaped Part III debates.',
        takeaway: 'Useful factual enrichment for GS-I/GS-II answers on women’s constitutional agency.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'B.N. Rau vs Dr. B.R. Ambedkar',
        realityCheck: 'Sir B.N. Rau was the honorary Constitutional Adviser (civil servant/jurist, NOT a Drafting Committee member); Dr. Ambedkar chaired the 7-member Drafting Committee.',
      },
      {
        confusionPair: 'Direct vs Indirect Election of Members',
        realityCheck: 'Members were NOT directly elected by adult franchise; Provincial Assembly MLAs elected them indirectly via PR-STV, and Princely heads nominated 93 seats.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-II · Constitutional Evolution',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Counter the criticism that India’s Constituent Assembly was an indirectly elected, Congress-dominated body lacking popular legitimacy.',
      introHook:
        'Acknowledge the limited 1935 franchise critique, then argue legitimacy came from broad ideological inclusion, open public deliberation, and immediate adoption of Universal Adult Suffrage (Art. 326).',
      bodyDimensions: [
        'Ideological & Social Breadth: Deliberate inclusion of Ambedkar, Mookerjee, K.M. Munshi, 15 women, and SC/ST/minority voices.',
        'Deliberative Transparency: Clause-by-clause scrutiny (7,635 amendments tabled, 2,473 debated) with press access.',
        'Immediate Universal Suffrage Leap: Validated democratically in the 1951–52 General Election.',
      ],
      wayForward:
        'Preserve this founding culture of evidence-led parliamentary scrutiny and non-partisan consensus in modern legislative practice.',
    },
    detailedHierarchy: {
      definitions: [
        'Constituent Assembly: Indirectly elected + princely-nominated sovereign body (1946–50) that framed India’s Constitution.',
      ],
      causesOrDrivers: [
        'Decolonization negotiations post-WWII and rejection of Cripps (1942) led to the 1946 Cabinet Mission compromise.',
      ],
      coreFeatures: [
        '389 seats (~1:1 million population ratio); partly elected (296) and partly nominated (93).',
        'Worked both as Constitution-maker (Rajendra Prasad) and Dominion Legislature (G.V. Mavalankar) after Aug 15, 1947.',
      ],
      significance: [
        'Delivered the world’s most durable post-colonial constitution in 2 years, 11 months, 18 days.',
      ],
      challenges: [
        'Muslim League boycott, Partition refugee crisis, and integrating 560+ princely states simultaneously.',
      ],
      reformsAndWayForward: [
        'Granville Austin’s triad ("accommodation, consensus, modification") remains a benchmark for committee governance.',
      ],
      keyFactsArticlesDates: [
        'First sitting: Dec 9, 1946 • Drafting Committee: Aug 29, 1947 • National Flag adopted: July 22, 1947 • Final session: Jan 24, 1950',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        '389 seats initially (292 Provinces + 4 Chief Commissioners + 93 Princely States); 299 after Partition.',
        'Provincial representatives elected INDIRECTLY via PR-STV by MLAs (NOT universal adult franchise).',
        'First sitting Dec 9, 1946 (Sachchidananda Sinha temporary Chair); Rajendra Prasad permanent President (Dec 11).',
        'Sir B.N. Rau = Constitutional Adviser; Dr. B.R. Ambedkar = Chairman, 7-member Drafting Committee.',
        'Independence Act 1947 turned the Assembly into a fully sovereign legislature as well (Chaired by G.V. Mavalankar).',
      ],
      mustRememberFacts: [
        'Time taken: 2 Years, 11 Months, 18 Days across 11 Sessions',
        'Prasad = Constituent President | Mavalankar = Legislative Speaker',
        'Drafting Committee (Aug 29, 1947): 7 members led by Dr. Ambedkar',
      ],
      memoryHook: '389 → 299 | 2y-11m-18d | Sinha → Prasad (Chair) + Rau (Adviser) + Ambedkar (Draft).',
      quickSelfCheck: {
        question: 'Which statement regarding the election of India’s Constituent Assembly is strictly accurate?',
        options: [
          'Provincial members were indirectly elected by Provincial MLAs via PR-STV, while Princely States nominated members.',
          'All 389 seats were filled through direct universal adult suffrage in 1946.',
          'Sir B.N. Rau chaired the 7-member Drafting Committee alongside Dr. Ambedkar.',
          'Princely State seats were filled through British parliamentary appointment.',
        ],
        correctIndex: 0,
        explanation: 'Cabinet Mission combined indirect PR-STV election by limited-franchise Provincial Assemblies (296 seats) with Princely State nominations (93 seats).',
      },
    },
  },

  gold_pol_03: {
    coreContext: {
      definition:
        'The Preamble is the introductory philosophical compass of the Constitution declaring the People of India as sovereign and setting out Justice, Liberty, Equality, and Fraternity.',
      background:
        'Directly evolved from Jawaharlal Nehru’s Objectives Resolution moved on December 13, 1946 and adopted unanimously on January 22, 1947.',
      whyItMatters:
        'High-frequency Prelims zone testing exact Preamble sequence, the sole 42nd Amendment (1976) words, and Berubari vs Kesavananda vs LIC judicial reversal.',
    },
    structuredSubtopics: [
      {
        title: 'Four Components of the Preamble & Exact Word Order',
        explanation:
          'Nani Palkhivala called the Preamble the "identity card of the Constitution". UPSC asks exact word sequence and categories.',
        keyPoints: [
          { lead: '1. Source of Authority', detail: '"We, the people of India..." establishes popular sovereignty—the Constitution was NOT gifted by the British Parliament.' },
          { lead: '2. Nature of State (5 Words)', detail: 'Sovereign, Socialist, Secular, Democratic, Republic (Socialist & Secular added in 1976).' },
          { lead: '3. Core Objectives (4 Words)', detail: 'Justice (Social, Economic, Political), Liberty (Thought, Expression, Belief, Faith, Worship), Equality (Status & Opportunity), Fraternity (Dignity & Unity-Integrity).' },
          { lead: '4. Date of Adoption', detail: '26th day of November, 1949 (Constitution Day; partial articles like Citizenship & Election Commission took effect immediately).' },
        ],
        references: ['42nd Constitutional Amendment Act, 1976', 'Objectives Resolution (Dec 13, 1946)'],
      },
      {
        title: 'Judicial Status & Adapted Global Features',
        explanation:
          'Understanding whether the Preamble is part of the Constitution and what India thoughtfully adapted from global systems prevents easy MCQ traps.',
        keyPoints: [
          { lead: 'Judicial Arc', detail: 'Berubari Union (1960): NOT part of Constitution → Kesavananda Bharati (1973) & LIC of India (1995): Integral part, amendable under Art. 368 WITHOUT hurting Basic Structure, yet non-justiciable.' },
          { lead: 'Core Borrowed Skeleton', detail: 'GoI Act 1935 (Federal scheme, Governor, Judiciary, Public Service Commissions, Emergency admin); UK (Parliamentary Govt, Single Citizenship, Writs); USA (FRs, Judicial Review, Impeachment); Ireland (DPSP, President election method); Canada (Strong Centre, Residuary powers Art. 248).' },
        ],
        references: ['Berubari Union (1960)', 'Kesavananda Bharati (1973)', 'S.R. Bommai (1994)'],
      },
    ],
    comparisonTable: {
      caption: '1949 Original Preamble vs 42nd Amendment (1976) & Global Sources',
      columns: ['Category', 'Original / Source', 'Amendment / Indian Adaptation'],
      rows: [
        ['42nd Amendment (1976)', 'Absent in 1949 text', 'Inserted ONLY 3 words: Socialist, Secular, Integrity'],
        ['Justice Trilogy', 'Russian Revolution (1917)', 'Social, Economic, Political Justice (Social & Economic placed first!)'],
        ['Liberty-Equality-Fraternity', 'French Revolution (1789)', 'Balanced individual dignity with national unity and integrity'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Kesavananda Bharati (1973) — Preamble as Interpreter’s Lighthouse',
        contextTag: 'India · Judicial Milestone',
        narrative:
          'When Parliament claimed unlimited amending power via the 24th Amendment, the 13-judge bench read the Preamble’s core vision to articulate the "Basic Structure", saving fundamental rights and secularism from wholesale erasure.',
        takeaway: 'Though non-justiciable independently, courts invoke the Preamble to clarify ambiguous statutory provisions.',
      },
      {
        title: 'Indian Positive Secularism vs French Laïcité',
        contextTag: 'Comparative · Policy Context',
        narrative:
          'Unlike Western rigid separation barring state aid to religious schools, India’s Preamble secularism (Sarva Dharma Sambhava) keeps principled distance while funding minority institutions (Art. 30) and banning untouchability (Art. 17).',
        takeaway: 'Key nuance for GS-I Society and GS-II Polity answers on Indian secularism.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Is the Preamble Enforceable in Court?',
        realityCheck: 'No—like DPSPs, the Preamble is NON-JUSTICIABLE on its own and neither confers power nor prohibits legislative action independently.',
      },
      {
        confusionPair: 'Which words were added in 1976?',
        realityCheck: 'Only "Socialist", "Secular", and "Integrity"—NOT "Democratic" or "Republic" (already present on Nov 26, 1949).',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-II · Constitutional Philosophy',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        'Why did the framers place Social and Economic Justice ahead of Political Justice in the Preamble? Discuss its contemporary relevance.',
      introHook:
        'Quote Ambedkar’s Nov 25, 1949 warning on the "life of contradictions": political equality ("one person, one vote") remains fragile unless paired with social and economic equality.',
      bodyDimensions: [
        'Structural exclusion context: Abolition of untouchability (Art. 17) & zamindari reforms needed state capacity.',
        'Instruments created: Part III civil liberties + Part IV welfare directives (MGNREGA, NFSA, RTE).',
        'Contemporary relevance: Digital divide, Gig economy social security, and shrinking inequality gaps.',
      ],
      wayForward:
        'Anchor growth policies in human-capital investments (health, skilling, legal aid) so political democracy translates into substantive citizen capability.',
    },
    detailedHierarchy: {
      definitions: [
        'Preamble: Philosophical preface rooted in Nehru’s Objectives Resolution summarizing India’s Sovereign, Socialist, Secular, Democratic Republic.',
      ],
      causesOrDrivers: [
        'Need to articulate shared anti-colonial ideals before drafting detailed Articles.',
      ],
      coreFeatures: [
        'Exact order: Justice (S, E, P) → Liberty (T, E, B, F, W) → Equality (S, O) → Fraternity.',
        'Amended once via 42nd Amendment (1976).',
      ],
      significance: [
        'Guides Basic Structure review (Kesavananda Bharati, S.R. Bommai).',
      ],
      challenges: [
        'Balancing economic liberalization with "Socialist" welfare commitments; protecting "Secular" pluralism.',
      ],
      reformsAndWayForward: [
        'Reaffirm "Fraternity assuring dignity of the individual" as the glue binding Liberty and Equality.',
      ],
      keyFactsArticlesDates: [
        'Objectives Resolution moved: Dec 13, 1946; adopted: Jan 22, 1947; 42nd Amendment (1976): Socialist, Secular, Integrity',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Preamble is BASED ON Objectives Resolution (moved Dec 13, 1946, adopted Jan 22, 1947).',
        'Sequence of Nature: Sovereign, Socialist, Secular, Democratic, Republic (S-S-S-D-R).',
        '42nd Amendment (1976) amended Preamble ONLY ONCE: added Socialist, Secular, Integrity.',
        'Justice order: Social → Economic → Political (derived from 1917 Russian Revolution).',
        'Status: Integral part of Constitution (Kesavananda 1973 / LIC 1995), amendable, yet NON-JUSTICIABLE.',
      ],
      mustRememberFacts: [
        'Berubari (1960): Not a part → Kesavananda (1973): Part & Basic Structure',
        'Nov 26, 1949 = Adoption Date (Constitution Day)',
        'Canada = Strong Centre + Residuary Art. 248 | Australia = Joint Sitting Art. 108',
      ],
      memoryHook: 'S-S-S-D-R & S-S-I (42nd Amend added Socialist, Secular, Integrity; Justice = S-E-P).',
      quickSelfCheck: {
        question: 'Which pair of features was NOT added to the Preamble by the 42nd Amendment Act, 1976?',
        options: [
          'Democratic and Republic',
          'Socialist and Secular',
          'Secular and Integrity',
          'Socialist and Integrity',
        ],
        correctIndex: 0,
        explanation: '"Democratic" and "Republic" were part of the original November 26, 1949 Preamble; 42nd Amendment inserted only Socialist, Secular, and Integrity.',
      },
    },
  },

  gold_pol_04: {
    coreContext: {
      definition:
        'Parts I–III (Articles 1–15) establish India as an indestructible "Union of States", regulate citizenship, define "State" for rights enforcement (Art. 12), empower judicial review (Art. 13), and guarantee Equality (Art. 14–15).',
      background:
        'Reorganizing 560+ princely states required flexible internal border adjustment (Art. 3) without secession risk, paired with explicit anti-caste/anti-bias guarantees (Art. 14–15).',
      whyItMatters:
        'Core UPSC Prelims trap zone: Art. 3 vs Art. 368 majority rules, "Union of India" vs "Territory of India", and UK Equality vs US Equal Protection.',
    },
    structuredSubtopics: [
      {
        title: 'Articles 1–4: "Union of States" & Border Reorganization',
        explanation:
          'Dr. Ambedkar explained why "Union of States" replaced "Federation of States": states have no right to secede, yet Parliament can redraw internal maps cleanly.',
        keyPoints: [
          { lead: 'Union vs Territory of India (Art. 1)', detail: '"Union of India" covers ONLY 28 States sharing federal powers; "Territory of India" is WIDER, including UTs and acquired territories.' },
          { lead: 'Art. 2 vs Art. 3', detail: 'Art. 2 admits/establishes NEW states previously outside India (e.g., Sikkim 1975); Art. 3 alters borders/names of EXISTING internal states.' },
          { lead: 'Art. 4 Simple Majority Rule', detail: 'Art. 2 & 3 laws pass by SIMPLE majority and do NOT count as Art. 368 amendments—EXCEPT ceding Indian land to a foreign state (Berubari 1960 / 100th Amend India–Bangladesh LBA).' },
        ],
        references: ['Article 1–4', 'Berubari Union Case (1960)', '100th Constitutional Amendment (2015)'],
      },
      {
        title: 'Articles 12–15: Shield of Equality & Judicial Review',
        explanation:
          'Part III restricts "State" actors cleanly so equality is not merely rhetorical.',
        keyPoints: [
          { lead: 'Art. 12 "State"', detail: 'Includes Union/State governments & legislatures, Panchayats/Municipalities, and statutory/govt-funded bodies (NOT private individuals unless under specific statutory/horizontal duties like Art. 17).' },
          { lead: 'Art. 13 Judicial Review', detail: 'Pre-constitutional laws inconsistent with FRs go dormant (Doctrine of Eclipse); severable bad clauses are struck down (Severability).' },
          { lead: 'Art. 14 Dual Test + Art. 15 Grounds', detail: 'UK "Equality before Law" (negative—no privilege) + US "Equal Protection" (positive—likes treated alike via Intelligible Differentia). Art. 15(1) bars State bias strictly on 5 grounds: Religion, Race, Caste, Sex, Place of Birth.' },
        ],
        references: ['Article 12, 13, 14, 15', 'E.P. Royappa (Arbitrariness test)', '103rd Amendment EWS (Art. 15(6))'],
      },
    ],
    comparisonTable: {
      caption: 'Internal State Reorganization (Art. 3) vs Foreign Territory Cession',
      columns: ['Criterion', 'Art. 3 (New State / Border Change)', 'Ceding Indian Land to Foreign Nation'],
      rows: [
        ['Majority Required', 'Simple majority (>50% present & voting)', 'Art. 368 Special Majority (Berubari ruling)'],
        ['Presidential Nod', 'Mandatory prior recommendation + State Assembly view', 'Constitutional Amendment bill under Art. 368'],
        ['State View Binding?', 'No—Parliament can override State Assembly opinion', 'Parliamentary sovereignty + international treaty'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Telangana Creation (2014) vs 100th Amendment (Bangladesh Enclaves, 2015)',
        contextTag: 'India · Constitutional Process Contrast',
        narrative:
          'Parliament carved Telangana out of Andhra Pradesh using a simple majority under Article 3 despite the AP Assembly opposing the bill; yet exchanging enclaves with Bangladesh in 2015 required the 100th Amendment under Article 368 per Berubari (1960).',
        takeaway: 'Cements the exact Prelims boundary between internal Art. 3 flexibility and external border cession.',
      },
      {
        title: 'Navtej Singh Johar (2018) — Art. 14 Manifest Arbitrariness',
        contextTag: 'India · Equality Jurisprudence',
        narrative:
          'The Supreme Court applied Art. 14’s anti-arbitrariness standard and Art. 15’s sex/gender non-discrimination reading to decriminalize consensual adult intimacy, proving Art. 14 polices irrational laws, not just unequal procedure.',
        takeaway: 'High-impact GS-II citation showing evolution from "reasonable classification" to "non-arbitrariness".',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Residence as a Ground under Art. 15(1)',
        realityCheck: 'Art. 15(1) lists 5 grounds (Religion, Race, Caste, Sex, Place of Birth)—RESIDENCE is NOT listed! Domicile/residence rules appear in Art. 16(3) employment exceptions.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-II · Federalism & Fundamental Rights',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Why did India adopt an "indestructible Union of destructible States"? Assess how Article 3 balances national unity with regional aspirations.',
      introHook:
        'Contrast the US "indestructible Union of indestructible States" with India’s pragmatic Art. 1–4 design created to reorganize linguistic and tribal aspirations peacefully.',
      bodyDimensions: [
        'Prevented Balkanization: Linguistic reorganization (1956) and NE states (Nagaland, Meghalaya) absorbed secessionist pressure.',
        'Judicial & Procedural Check: Presidential referral ensures state voice even if non-binding.',
        'Critique: Abrupt state-to-UT conversion (2019 J&K debate) highlights need for consultative federalism.',
      ],
      wayForward:
        'Adopt transparent State Reorganisation Commission criteria and genuine State Assembly consultation before altering statehood.',
    },
    detailedHierarchy: {
      definitions: [
        'Art. 1: "India, that is Bharat, shall be a Union of States" — wider "Territory of India" encompasses States, UTs, and acquired lands.',
      ],
      causesOrDrivers: [
        'Post-1947 integration of British Provinces + 560+ Princely States required flexible internal borders.',
      ],
      coreFeatures: [
        'Art. 3: Simple majority + President prior nod + non-binding State Legislature referral.',
        'Art. 14: Combines Rule of Law (Dicey) and Reasonable Classification; Art. 15(3–6): Protective discrimination for women, children, SEBCs, EWS.',
      ],
      significance: [
        'Accommodated 14 states (1956) to 28 states today without federal fracture.',
      ],
      challenges: [
        'Sub-regional demands (Vidarbha, Gorkhaland) and disputes over Article 12 status of PPP/private utilities.',
      ],
      reformsAndWayForward: [
        'Clear objective fiscal/administrative viability criteria for new state requests.',
      ],
      keyFactsArticlesDates: [
        'Art. 1 (Union), Art. 3 (Reorg), Art. 4 (Not Art. 368), Art. 11 (Citizenship Act 1955), Art. 12 (State), Art. 13 (Judicial Review), Art. 14–15 (Equality)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        '"Territory of India" is WIDER than "Union of India" (Territory includes UTs & acquired areas).',
        'Art. 2 = Admit NEW external area (Sikkim); Art. 3 = Redraw EXISTING internal states by simple majority.',
        'Settling border DISPUTE needs executive action only; CEDING Indian land needs Art. 368 amendment (Berubari 1960).',
        'Art. 14 merges UK Equality before Law (negative) + US Equal Protection (positive classification).',
        'Art. 15(1) bars bias on ONLY 5 grounds: Religion, Race, Caste, Sex, Place of Birth (NOT Residence!).',
      ],
      mustRememberFacts: [
        '5 Grounds in Art. 15(1): R-R-C-S-P (No Residence/Language)',
        'Single Citizenship: Borrowed from UK; governed by Parliament (Art. 11)',
        'Simple Majority (Art. 4) ≠ Special Majority (Art. 368)',
      ],
      memoryHook: 'R-R-C-S-P = Art. 15(1) 5 Prohibited Grounds (Religion, Race, Caste, Sex, Place of birth).',
      quickSelfCheck: {
        question: 'Which action can Parliament pass by a SIMPLE majority under Article 4 without an Article 368 Amendment?',
        options: [
          'Bifurcating an existing State to create a new State under Article 3',
          'Ceding undisputed Indian territory to a neighbouring country',
          'Abolishing Supreme Court Judicial Review under Article 32',
          'Altering Centre–State legislative lists in the 7th Schedule',
        ],
        correctIndex: 0,
        explanation: 'Internal state reorganization under Art. 3 passes by simple majority (Art. 4); ceding territory to a foreign state requires Art. 368 amendment per Berubari (1960).',
      },
    },
  },

  gold_pol_05: {
    coreContext: {
      definition:
        'Articles 16–24 operationalize substantive liberty: equal public employment (Art. 16), ban on untouchability & titles (Art. 17–18), six citizen freedoms (Art. 19), criminal-justice shields (Art. 20), dignified life & privacy (Art. 21), education (Art. 21A), and anti-exploitation protections (Art. 23–24).',
      background:
        'Shaped by the 1931 Karachi Resolution and bitter colonial Preventive Detention & sedition abuses, the Assembly safeguarded core personal dignity against emergency suspension (44th Amendment, 1978).',
      whyItMatters:
        'Most heavily tested Fundamental Rights cluster in UPSC Prelims (Citizens vs All Persons; Art. 19 vs Art. 21 due process evolution; retrospective criminal vs civil tax law).',
    },
    structuredSubtopics: [
      {
        title: 'Articles 16–19: Opportunity, Social Dignity & Six Freedoms',
        explanation:
          'Balances individual expression and mobility against social order and historical redress.',
        keyPoints: [
          { lead: 'Art. 17 & 18 Absolute Civic Guarantees', detail: 'Art. 17 abolishes Untouchability unconditionally (enforced via PCRA 1955 & SC/ST PoA Act 1989); Art. 18 bars hereditary titles (National Awards permitted—Balaji Raghavan 1996—cannot prefix/suffix names).' },
          { lead: 'Art. 19 Six Freedoms (Citizens ONLY)', detail: '(a) Speech/Expression, (b) Peaceful Assembly (unarmed), (c) Associations/Unions/Cooperatives (97th Amend), (d) Free Movement, (e) Residence/Settlement, (g) Profession/Trade. Right to Property (19(1)(f)) moved to Art. 300A by 44th Amendment (1978).' },
        ],
        references: ['Indra Sawhney (1992 — 50% ceiling & creamy layer)', 'Shreya Singhal (2015 — Sec. 66A struck down)'],
      },
      {
        title: 'Articles 20–24: Unbreakable Life, Privacy & Anti-Exploitation Shields',
        explanation:
          'Applies to ALL persons (citizens + foreigners) and holds firm even during National Emergency.',
        keyPoints: [
          { lead: 'Art. 20 Triple Shield', detail: '(1) No ex-post-facto CRIMINAL law (civil/tax retrospective allowed); (2) No double jeopardy (only judicial courts, NOT departmental inquiries); (3) No compelled self-incrimination (Selvi 2010 bars forced narco-tests, permits DNA/fingerprints).' },
          { lead: 'Art. 21 Golden Triangle & Puttaswamy', detail: 'A.K. Gopalan (1950) "procedure established by law" was overturned by Maneka Gandhi (1978) importing "just, fair, reasonable" due process; Puttaswamy (2017) affirmed Privacy under Art. 21; Art. 20 & 21 NEVER suspended even under Art. 359 (44th Amend).' },
          { lead: 'Art. 21A–24', detail: '86th Amend (2002) added Art. 21A (free schooling ages 6–14, RTE Act 2009); Art. 23 bans trafficking & begar; Art. 24 bans hazardous/all factory child employment below age 14.' },
        ],
        references: ['Maneka Gandhi v. Union of India (1978)', 'K.S. Puttaswamy v. Union of India (2017)'],
      },
    ],
    comparisonTable: {
      caption: 'Citizen-Only Freedoms (Art. 19) vs Universal Human Protections (Art. 20–21)',
      columns: ['Dimension', 'Article 19 (Six Freedoms)', 'Articles 20 & 21 (Criminal Shield & Life)'],
      rows: [
        ['Who Is Protected?', 'Indian Citizens ONLY (not foreigners/companies)', 'ALL Persons (citizens & foreigners alike)'],
        ['Emergency Suspension', 'Auto-suspended under Art. 358 during External/War Emergency', 'CANNOT be suspended even under Art. 359 (44th Amend 1978)'],
        ['Standard of Scrutiny', '8 listed reasonable restriction grounds in Art. 19(2–6)', 'Proportionality, fairness, & Due Process (Maneka / Puttaswamy)'],
      ],
    },
    realWorldExamples: [
      {
        title: 'K.S. Puttaswamy (2017) — Digital Aadhaar & Informational Privacy',
        contextTag: 'India · Digital Rights Landmark',
        narrative:
          'Examining Aadhaar biometric collection, a unanimous 9-judge SC bench rooted Privacy in Art. 21 dignity and set a 3-part test (legality, legitimate State aim, proportionality) now governing DPDP data law & digital surveillance.',
        takeaway: 'Essential GS-II anchor linking foundational Art. 21 rights to AI/digital governance.',
      },
      {
        title: 'Art. 21 Right to Clean Air & Climate Protection (M.K. Ranjitsinh, 2024)',
        contextTag: 'India · Environmental Rights',
        narrative:
          'The Supreme Court read the right to be free from adverse impacts of climate change directly into Articles 14 and 21 while balancing Great Indian Bustard habitat with solar grid lines.',
        takeaway: 'Contemporary proof of Art. 21’s "living tree" expansion across GS-II & GS-III.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Retroactive Civil/Tax Laws vs Criminal Laws (Art. 20(1))',
        realityCheck: 'Art. 20(1) bars ONLY retroactive CRIMINAL liability and heavier penalties—Parliament CAN pass retrospective tax or civil laws!',
      },
      {
        confusionPair: 'Emergency Suspension of Art. 20 & 21',
        realityCheck: 'Under the 44th Amendment (1978), Articles 20 and 21 can NEVER be suspended even during a War or External Aggression Emergency.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-II · Rights & Jurisprudence',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Trace the journey of Article 21 from A.K. Gopalan (1950) to Puttaswamy (2017). How has this expanded citizen dignity without eroding legislative balance?',
      introHook:
        'Contrast Gopalan’s narrow literal reading ("any enacted procedure suffices") with Maneka Gandhi’s "Golden Triangle" linking Articles 14, 19, and 21.',
      bodyDimensions: [
        'Procedural fairness: Substantive due process ("just, fair, non-arbitrary" law).',
        'Socio-economic breadth: Livelihood (Olga Tellis), Shelter, Legal Aid, Clean Environment, Digital Privacy (Puttaswamy).',
        'Balancing test: Proportionality standard preventing policy paralysis while checking State intrusion.',
      ],
      wayForward:
        'Pair judicial expansion with statutory enforcement—like bail reform under Art. 21 ("bail is rule, jail exception") and swift trial infrastructure.',
    },
    detailedHierarchy: {
      definitions: [
        'Art. 19: Six citizen liberties; Art. 20: Protection in criminal conviction; Art. 21: Life & Personal Liberty; Art. 21A: Free Compulsory Education (6–14 yrs).',
      ],
      causesOrDrivers: [
        '1975–77 ADM Jabalpur Emergency shock directly spurred the 44th Amendment (1978) making Art. 20–21 non-suspendable.',
      ],
      coreFeatures: [
        'Citizens-only group = Art. 15, 16, 19, 29, 30; Universal group = Art. 14, 20, 21, 21A, 22, 23, 24, 25–28.',
      ],
      significance: [
        'Transformed Art. 21 into India’s primary repository of unenumerated socio-economic & digital human rights.',
      ],
      challenges: [
        'Overcrowded prisons (high undertrial share testing Art. 21 speedy trial) & child labour persistence in informal domestic/agricultural pockets.',
      ],
      reformsAndWayForward: [
        'Fast-track bail hearings, strict adherence to Arnesh Kumar arrest guidelines, and unified social safety nets.',
      ],
      keyFactsArticlesDates: [
        '44th Amend (1978): Property → Art. 300A; Art. 20–21 non-suspendable | 86th Amend (2002): Art. 21A | 97th Amend (2011): Cooperatives in Art. 19(1)(c)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Citizen-ONLY Rights = Art. 15, 16, 19, 29, 30 (Memory: 15-16-19-29-30).',
        '44th Amend (1978) moved Property to Art. 300A & made Art. 20–21 NEVER suspendable.',
        'Art. 20(1) bars ONLY criminal ex-post-facto laws (tax/civil laws CAN be retrospective).',
        'Art. 21: Gopalan (1950) → Maneka Gandhi (1978 Due Process) → Puttaswamy (2017 Privacy).',
        'Balaji Raghavan (1996): Padma/Bharat Ratna are permitted under Art. 18, NOT titles (no name prefix/suffix).',
      ],
      mustRememberFacts: [
        '6 Freedoms Art. 19(1): Speech, Assembly, Association/Co-op, Movement, Residence, Profession',
        'Art. 20(2): No double jeopardy in judicial court (departmental penalty still allowed)',
        'Art. 21A (6–14 yrs) added via 86th Amendment 2002',
      ],
      memoryHook: '15-16-19-29-30 = Citizens Only | 20–21 Never Suspendable Even in Emergency.',
      quickSelfCheck: {
        question: 'Which statement accurately reflects Article 20 protections in India?',
        options: [
          'It prohibits retrospective criminal penalties and cannot be suspended during Emergency.',
          'It bars Parliament from passing retrospective income tax amendments.',
          'It protects only Indian citizens and excludes foreign nationals.',
          'It forbids government departments from conducting disciplinary inquiries after court acquittal.',
        ],
        correctIndex: 0,
        explanation: 'Art. 20 protects ALL persons, applies strictly to criminal penalties (not civil/tax laws or departmental proceedings), and stays immune from Emergency suspension.',
      },
    },
  },

  gold_his_01: {
    coreContext: {
      definition:
        'The Mature Harappan / Indus Valley Civilization (~2600–1900 BCE) was South Asia’s first bronze-age urban civilization spanning northwest India, Pakistan, and eastern Afghanistan with planned grid cities and standardized crafts.',
      background:
        'Evolved gradually out of Early Harappan farming villages like Mehrgarh (7000 BCE) and Kot Diji, maturing around 2600 BCE across over 1.2 million sq. km.',
      whyItMatters:
        'Highest-yield Ancient History zone for Prelims site–feature matching (Kalibangan ploughed field, Mohenjo-daro Great Bath, Shortughai canals) and craft specializations.',
    },
    structuredSubtopics: [
      {
        title: 'Subsistence Agriculture & Craft Standardization',
        explanation:
          'Urban life rested on surplus winter crops (wheat, barley, chickpeas, sesame) plus earliest Old-World cotton cultivation ("Sindon").',
        keyPoints: [
          { lead: 'Plough & Irrigation Proof', detail: 'Kalibangan (Rajasthan) shows two perpendicular furrow sets (two crops grown simultaneously!); terracotta plough models found at Cholistan & Banawali (Haryana); canal traces at Shortughai (Afghanistan).' },
          { lead: 'Craft Centres (NCERT Themes I)', detail: 'Chanhudaro (tiny settlement devoted strictly to bead-making, seals & metal craft); Nageshwar & Balakot (coastal shell bangles); Lothal/Khetri (copper-carnelian network).' },
        ],
        references: ['NCERT Class 12 Themes Part I Ch. 1', 'ASI Excavations: Rakhigarhi, Kalibangan, Mohenjo-daro'],
      },
      {
        title: 'Civic Grid Architecture & Metrology',
        explanation:
          'Harappan town planners prioritized civic sanitation and uniform weights far ahead of monumental royal palaces or temples.',
        keyPoints: [
          { lead: 'Dual Urban Sectors', detail: 'Elevated walled Citadel (Mohenjo-daro Great Bath bitumen-lined, Granary/Warehouse) separated from sprawling residential Lower Town.' },
          { lead: 'Domestic Drainage & Brick Ratio', detail: 'Every house connected bathrooms along streets laid in a 90° grid into covered inspection-pit drains using standardized 1:2:4 (H:W:L) kiln-burnt bricks.' },
          { lead: 'Script & Chert Weights', detail: 'Standardized cubical chert weights progressed binary (1,2,4,8...) below and decimal above; pictographic boustrophedon script (~375–400 signs) remains undeciphered.' },
        ],
        references: ['Mohenjo-daro Great Bath', 'Harappan 1:2:4 Brick Standard'],
      },
    ],
    comparisonTable: {
      caption: 'Key Mature Harappan Sites & Distinct Archaeological Signatures',
      columns: ['Site (River / Region)', 'Unique Archaeological Feature', 'Primary Economic / Civic Role'],
      rows: [
        ['Mohenjo-daro (Indus, Sindh)', 'Great Bath (bitumen mortar), Dancing Girl, Priest-King', 'Ceremonial & civic metropolis'],
        ['Kalibangan (Ghaggar, Rajasthan)', 'Cross-ploughed field, terracotta fire altars, mud-brick houses', 'Dual-crop agriculture & ritual hub'],
        ['Chanhudaro (Sindh)', 'No Citadel (!); specialized tiny bead & seal drills', 'Dedicated craft manufacturing centre'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Rakhigarhi (Haryana) — Largest Indian IVC Metropolis & DNA Insights',
        contextTag: 'India · Modern Archaeology',
        narrative:
          'Ongoing ASI & Deccan College excavations at Rakhigarhi (largest IVC site in India) uncovered multi-tiered streets, drains, and ancient DNA studies pointing to indigenous South Asian agricultural roots alongside Iranian plateau links.',
        takeaway: 'Links classic NCERT IVC facts directly with modern museum conservation under Union Budget Iconic Sites.',
      },
      {
        title: 'Sponge-Free Covered Sewer Grids vs Modern Smart Cities',
        contextTag: 'India · Civic Engineering Lesson',
        narrative:
          'Mohenjo-daro’s street drains had removable brick covers and soak-pits every few meters for periodic desilting—principles directly cited in Indian urban sanitation planning.',
        takeaway: 'Effective GS-I cultural heritage hook showing Harappan practical civic priority over royal vanity.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Did Harappans Use Iron or Horse-Drawn Chariots?',
        realityCheck: 'NO—IVC was strictly a Bronze/Copper-Stone civilization; Iron (Krishna Ayas) enters India much later around ~1000 BCE (Later Vedic).',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Ancient Urban Heritage',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        '“The urban planning and civic ethos of the Harappan Civilization hold timeless lessons for modern Indian municipal governance.” Discuss.',
      introHook:
        'Highlight that unlike Mesopotamia’s ziggurats or Egypt’s pyramids, Harappan towns invested engineering skill in uniform drains, wells (~700 at Mohenjo-daro), and public baths.',
      bodyDimensions: [
        'Grid streets, slope-engineered covered drains, and soak-pits for greywater.',
        'Standardization: 1:2:4 bricks and uniform weights aiding transparent commerce.',
        'Disaster resilience: Raised mud-brick citadels above Indus floodplains and Dholavira rainwater reservoirs.',
      ],
      wayForward:
        'Adopt Harappan decentralized drainage & rainwater conservation ethos inside AMRUT 2.0 and Smart Cities planning.',
    },
    detailedHierarchy: {
      definitions: [
        'Indus Valley / Harappan Culture (c. 2600–1900 BCE): First South Asian Bronze Age urban civilization named after Harappa (1921).',
      ],
      causesOrDrivers: [
        'Surplus alluvial agriculture in Indus–Ghaggar–Hakra plains plus specialized copper/carnelian craft exchange.',
      ],
      coreFeatures: [
        'Boundaries: Manda (N) – Daimabad (S); Sutkagendor (W) – Alamgirpur (E).',
        'Citadel + Lower Town layout (except Chanhudaro lacking Citadel, Dholavira having 3 tiers).',
      ],
      significance: [
        'World-leading civic sanitation, metrology, and earliest cotton cultivation.',
      ],
      challenges: [
        'Undeciphered script (~400 signs) limits full reconstruction of political/religious organization.',
      ],
      reformsAndWayForward: [
        'Protect endangered rural IVC mounds through geo-tagging and local heritage tourism.',
      ],
      keyFactsArticlesDates: [
        'Discovery: Dayaram Sahni (Harappa, 1921) & R.D. Banerji (Mohenjo-daro, 1922) under John Marshall (1924 announcement)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Four Extremes: Manda (J&K), Daimabad (Maharashtra), Sutkagendor (Makran), Alamgirpur (UP).',
        'Kalibangan = Ploughed double-crop field + fire altars; Shortughai (Afghanistan) = Canal traces.',
        'Chanhudaro = Craft/bead hub with NO Citadel; Banawali = Terracotta plough models.',
        'Standardized 1:2:4 burnt bricks + cubical chert binary weights + undeciphered boustrophedon script.',
        'Metals known: Copper, Tin (Bronze), Gold, Silver — IRON WAS COMPLETELY ABSENT.',
      ],
      mustRememberFacts: [
        'Chanhudaro = Only city without Citadel | Dholavira = 3 Town divisions',
        'Cotton = "Sindon" (earliest cultivated in IVC)',
        'Weights = Chert stone, binary (1,2,4,8...) lower ratios',
      ],
      memoryHook: 'M-D-S-A = Manda(N), Daimabad(S), Sutkagendor(W), Alamgirpur(E) | Zero Iron in IVC.',
      quickSelfCheck: {
        question: 'Which Mature Harappan site lacked a fortified Citadel and specialized heavily in bead-making?',
        options: ['Chanhudaro', 'Kalibangan', 'Mohenjo-daro', 'Banawali'],
        correctIndex: 0,
        explanation: 'Per NCERT Themes I Ch. 1, Chanhudaro (Sindh) had no Citadel and focused almost exclusively on bead, seal, and metal crafts.',
      },
    },
  },

  gold_his_02: {
    coreContext: {
      definition:
        'Mature Harappan maritime trade linked Gujarat ports like Lothal and desert cities like Dholavira directly with Mesopotamia ("Meluhha"), before post-1900 BCE ecological and trade disruptions dissolved uniform urban culture.',
      background:
        'Sargon of Akkad’s cuneiform records (~2350 BCE) explicitly mention ships arriving from Dilmun (Bahrain), Magan (Oman), and Meluhha (Harappa).',
      whyItMatters:
        'High-priority UNESCO Heritage & Prelims hotspot: Dholavira (2021 UNESCO WHS) 3-tier plan, Lothal dockyard, Lost-Wax bronze casting, and Mesopotamian seals.',
    },
    structuredSubtopics: [
      {
        title: 'Dholavira & Lothal: Water Engineering & Maritime Gateways',
        explanation:
          'Unlike mud-brick Sindhu plains cities, Gujarat Harappans innovated in stone water harvesting and tidal docking.',
        keyPoints: [
          { lead: 'Dholavira (Khadir Bet, Kutch — UNESCO WHS)', detail: 'Unique 3-tier stone-walled town (Citadel, Middle Town, Lower Town), colossal rainwater reservoirs fed by Manhar/Mansar streams, and a 10-sign crystal signboard.' },
          { lead: 'Lothal (Bhogava tributary of Sabarmati)', detail: 'World’s earliest known brick tidal dockyard (~214×36 m) with sluice gate, Persian Gulf button seal, bead factory, and rice husk evidence.' },
        ],
        references: ['UNESCO World Heritage List (Dholavira 2021)', 'National Maritime Heritage Complex (Lothal)'],
      },
      {
        title: 'Mesopotamian "Meluhha" Exchange, Metallurgy & Decline',
        explanation:
          'Long-distance trade fetched lapis lazuli (Shortughai), copper (Oman/Khetri), and carnelian across Gulf lanes.',
        keyPoints: [
          { lead: 'Lost-Wax Bronze (Cire-Perdue)', detail: 'Wax figurine coated in clay, heated to drain wax, then filled with molten copper-tin bronze—producing Mohenjo-daro’s famous Dancing Girl.' },
          { lead: 'Gradual Urban Decline (~1900 BCE)', detail: 'Not a single sudden "Aryan massacre" (Wheeler myth debunked)—replaced by localized Late Harappan villages due to prolonged monsoonal aridification, Ghaggar-Hakra drying, and Mesopotamian trade collapse.' },
        ],
        references: ['Themes in Indian History Part I Ch. 1', 'Sargon Akkadian Clay Tablets'],
      },
    ],
    comparisonTable: {
      caption: 'Dholavira vs Lothal — Twin Pillars of Gujarat Harappan Engineering',
      columns: ['Attribute', 'Dholavira (Kutch, Gujarat)', 'Lothal (Gulf of Khambhat, Gujarat)'],
      rows: [
        ['Layout & Material', 'Unique 3-tier city built heavily in dressed sandstone', '2-tier brick port town beside Bhogava river'],
        ['Signature Hydraulic Tech', '16+ interlinked stone rainwater reservoirs & check-dams', 'Brick tidal dockyard with spillway & lock-gate'],
        ['Notable Finds', '10-character giant wooden/gypsum signboard', 'Persian Gulf seal, carnelian beads, rice husk, pair burials'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Dholavira’s Ancient Step-Reservoirs in Drought-Prone Kutch',
        contextTag: 'India · Climate Adaptation Heritage',
        narrative:
          'In an island receiving <300 mm annual rainfall, Dholavira captured seasonal flash floods from two ephemeral streams in rock-cut cascading tanks—supporting ~20,000 residents across centuries.',
        takeaway: 'Ideal example for GS-I & GS-III answers on indigenous rainwater harvesting and arid resilience.',
      },
      {
        title: 'National Maritime Heritage Complex at Lothal',
        contextTag: 'India · Cultural Policy',
        narrative:
          'India is building a premier Maritime Heritage Complex at Lothal recreating its 4,500-year-old Harappan brick dockyard to spotlight India’s pre-colonial Indian Ocean shipping history.',
        takeaway: 'Connects NCERT history straight to current Ministry of Ports & Shipping initiatives.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: '3-Tier Cities vs Standard 2-Tier Cities',
        realityCheck: 'Dholavira is the classic exception with THREE town divisions (Citadel, Middle Town, Lower Town); almost all other major cities had two.',
      },
      {
        confusionPair: 'Steatite vs Sandstone Sculptures',
        realityCheck: 'Harappan square seals and the Bearded Priest-King were carved in soft STEATITE (soapstone); the Dancing Girl used LOST-WAX BRONZE.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Heritage & Craft Traditions',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        'What explains the simultaneous collapse of Mature Harappan urban standardization around 1900 BCE while rural traditions persisted?',
      introHook:
        'Open by clarifying that 1900 BCE marked de-urbanization—loss of seals, writing, and long-distance trade—not complete human extinction.',
      bodyDimensions: [
        'Paleoclimate evidence: Weakening Indian monsoon (~2200–1900 BCE megadrought) & Himalayan/Ghaggar-Hakra river shifts.',
        'Trade shock: Mesopotamian internal crises broke Gulf demand for Meluhha beads/timber.',
        'Cultural continuity: Shift eastward into Ganga/Saurashtra rural Late Harappan settlements.',
      ],
      wayForward:
        'Conserve paleoclimate & coastal heritage sites like Dholavira and Lothal as living classrooms of ecological adaptation.',
    },
    detailedHierarchy: {
      definitions: [
        'Meluhha: Akkadian/Mesopotamian cuneiform name for the Harappan region.',
        'Cire-Perdue: Lost-wax hollow/solid bronze casting technique.',
      ],
      causesOrDrivers: [
        'Demand for Oman copper, Badakhshan lapis, and Bharuch agate propelled maritime infrastructure.',
      ],
      coreFeatures: [
        'Steatite square seals (unicorn, humped bull, Pashupati/Proto-Shiva); Dilmun (Bahrain) & Magan (Oman) entrepôts.',
      ],
      significance: [
        'Established India’s oldest deep-sea maritime identity and unbroken cire-perdue bronze craft lineage (surviving in Bastar/Chola bronzes).',
      ],
      challenges: [
        'Salinity intrusion and coastal erosion around Kutch heritage structures.',
      ],
      reformsAndWayForward: [
        'ASI scientific conservation, UNESCO management plans, and sustainable heritage trails.',
      ],
      keyFactsArticlesDates: [
        'Dholavira UNESCO Status: July 2021 (40th WHS of India) • Lothal excavated by S.R. Rao (1955–62)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Lothal = Brick tidal dockyard on Bhogava river + Persian Gulf seal + rice husk.',
        'Dholavira (UNESCO 2021) = ONLY 3-tier Harappan city + giant stone water reservoirs + signboard.',
        'Mesopotamian tablets call Harappa "Meluhha", Bahrain "Dilmun", Oman "Magan".',
        'Dancing Girl (Mohenjo-daro) = Bronze cire-perdue lost-wax casting; Priest-King = Steatite.',
        'Decline (~1900 BCE) = Gradual climatic/river shift & trade fall (NOT sudden Aryan invasion!).',
      ],
      mustRememberFacts: [
        'Meluhha = Indus | Dilmun = Bahrain | Magan = Oman',
        'Lothal = Dockyard (S.R. Rao) | Dholavira = 3-Tier Water Reservoirs (R.S. Bisht)',
        'Seals made mostly of Steatite (soft soapstone)',
      ],
      memoryHook: 'Di-Ma-Me (Dilmun=Bahrain, Magan=Oman, Meluhha=Harappa) | Dholavira = 3 Tiers & Tank Water.',
      quickSelfCheck: {
        question: 'In Mesopotamian cuneiform records, the regions Dilmun, Magan, and Meluhha correspond respectively to:',
        options: [
          'Bahrain Island, Oman coast, and the Harappan region',
          'Sri Lanka, Maldives, and Bengal coast',
          'Egypt, Anatolia, and Gandhara',
          'Mesopotamia, Persia, and Central Asia',
        ],
        correctIndex: 0,
        explanation: 'Archaeological consensus (NCERT Themes I) links Dilmun to Bahrain, Magan to Oman (copper source), and Meluhha to Harappan ports.',
      },
    },
  },

  gold_his_03: {
    coreContext: {
      definition:
        'The Vedic Age (c. 1500–600 BCE) spans the pastoral Rig Vedic phase in Sapta-Sindhu (1500–1000 BCE) and the settled agrarian, iron-using Later Vedic expansion across the Ganga–Yamuna Doab (1000–600 BCE).',
      background:
        'Composed orally in Sanskrit over centuries, the four Vedas, Brahmanas, Aranyakas, and Upanishads trace India’s transition from clan pastoralism to territorial states (Janapadas).',
      whyItMatters:
        'Classic UPSC Prelims comparison trap: Rig Vedic egalitarian assemblies, cattle economy, and women poets vs Later Vedic iron (PGW), birth-based varna, and compulsory taxes.',
    },
    structuredSubtopics: [
      {
        title: 'Early Rig Vedic Society & Tribal Polity (1500–1000 BCE)',
        explanation:
          'Centered around Sapta-Sindhu (Indus & Punjab rivers), power lay in cattle wealth and consultative clan assemblies.',
        keyPoints: [
          { lead: 'Pastoral Economy & Rig Veda (10 Mandalas)', detail: 'Mandalas 2–7 oldest; Mandala 10 Purushasukta mentions four varnas (flexible/occupational early on); Cattle = wealth ("Gavishti" = war for cows; "Duhitri" = daughter/milker); "Bali" was a voluntary gift.' },
          { lead: 'Assemblies Checking the Rajan', detail: 'Vidatha (oldest inclusive ritual/redistribution assembly), Sabha (elite elders), Samiti (general folk assembly choosing Rajan). Women (Lopamudra, Ghosha, Apala) attended Sabha/Vidatha.' },
        ],
        references: ['Rig Veda (UNESCO Memory of the World Register)', 'Battle of Ten Kings (Dasarajna on Ravi/Parushni)'],
      },
      {
        title: 'Later Vedic Iron Transition & Upanishadic Awakening (1000–600 BCE)',
        explanation:
          'Discovery of iron ("Shyama / Krishna Ayas") cleared dense Gangetic forests, shifting India permanently into settled agriculture.',
        keyPoints: [
          { lead: 'Material & Ceramic Marker', detail: 'Sama, Yajur & Atharva Vedas + Painted Grey Ware (PGW) pottery horizon (~1000–600 BCE) across Kuru–Panchala Doab.' },
          { lead: 'Polity & Social Hardening', detail: 'Tribal Jana consolidated into territorial Janapada; Bali turned compulsory tax (collected by Bhagadugha); Rajasuya/Ashvamedha elevated hereditary kingship; Sabha/Samiti weakened and birth-based Varna + Gotra rigidified.' },
          { lead: 'Upanishads (Vedanta)', detail: 'Philosophy questioned elaborate animal sacrifices—teaching Atman–Brahman unity ("Satyameva Jayate" from Mundaka Upanishad).' },
        ],
        references: ['Mundaka Upanishad', 'Brihadaranyaka Upanishad (Gargi–Yajnavalkya debate)'],
      },
    ],
    comparisonTable: {
      caption: 'Early Rig Vedic (1500–1000 BCE) vs Later Vedic Age (1000–600 BCE)',
      columns: ['Dimension', 'Early Rig Vedic Phase', 'Later Vedic Phase'],
      rows: [
        ['Geography & Metal', 'Sapta-Sindhu; Copper/Bronze ("Ayas"), NO Iron', 'Ganga–Yamuna Doab; Iron ("Shyama Ayas") + PGW'],
        ['Economy & Revenue', 'Semi-nomadic cattle pastoralism; Bali VOLUNTARY', 'Settled plough farming (rice/wheat); Bali COMPULSORY'],
        ['Assemblies & Varna', 'Strong Sabha/Samiti/Vidatha; flexible occupation', 'Assemblies eclipsed; hereditary kingship & birth-based Varna'],
      ],
    },
    realWorldExamples: [
      {
        title: '"Satyameva Jayate" & National Emblem Roots',
        contextTag: 'India · Living Philosophical Heritage',
        narrative:
          'India’s national motto "Satyameva Jayate" (Truth Alone Triumphs) comes directly from the Mundaka Upanishad—reflecting how Upanishadic ethical inquiry superseded mechanical Vedic sacrifice.',
        takeaway: 'Memorable fact for Prelims matching (Mundaka Upanishad) and Ethics/Essay introductions.',
      },
      {
        title: 'Hastinapur & Atranjikhera PGW Archaeological Layers',
        contextTag: 'India · Material Proof',
        narrative:
          'Excavations at Atranjikhera (UP) revealed earliest Northern Gangetic iron slag and charred rice alongside Painted Grey Ware bowls—confirming the ecological shift from Punjab grasslands to wet Gangetic farming.',
        takeaway: 'Connects textual Later Vedic history directly to scientific pottery/iron stratigraphy.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Was Iron Known in the Rig Vedic Period?',
        realityCheck: 'No—"Ayas" in Rig Veda meant copper/bronze; Iron ("Shyama/Krishna Ayas") and PGW belong strictly to the LATER Vedic age (post-1000 BCE).',
      },
      {
        confusionPair: 'Vidatha vs Sabha/Samiti',
        realityCheck: 'Vidatha (oldest early Vedic assembly open to women for redistribution) disappeared in the Later Vedic period, while Sabha/Samiti survived in weakened aristocratic form.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Ancient Polity & Thought',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        'How did the introduction of iron technology around 1000 BCE reshape economy, polity, and society in North India?',
      introHook:
        'Open by linking Atranjikhera iron tools ("Krishna Ayas") to the clearing of monsoon-fed Gangetic jungles between 1000 and 600 BCE.',
      bodyDimensions: [
        'Economy: Settled rice-wheat surplus, specialized guilds, and Painted Grey Ware towns.',
        'Polity: Pastoral chiefs evolved into territorial tax-collecting monarchs backed by Rajasuya rituals.',
        'Ideational Reaction: Ritual excess and rigid varna sparked Upanishadic introspection and 6th-century heterodox sects (Buddhism/Jainism).',
      ],
      wayForward:
        'Note how technology consistently rewires social hierarchy unless moderated by ethical philosophy (Upanishads).',
    },
    detailedHierarchy: {
      definitions: [
        'Vedic Literature: Shruti (Four Vedas, Brahmanas, Aranyakas, Upanishads) vs Smriti (later Vedangas, Sutras, Epics).',
      ],
      causesOrDrivers: [
        'Iron metallurgy + fertile Ganga–Yamuna alluvium + transition from mobile herds to fixed landholdings.',
      ],
      coreFeatures: [
        'Four Officers: Purohita, Senani, Vrajapati (pasture), Gramani → Later added Bhagadugha (tax), Sangrahitri (treasurer).',
      ],
      significance: [
        'Upanishads launched South Asia’s enduring rational-metaphysical debate tradition (Tarka/Shastrartha).',
      ],
      challenges: [
        'Declining status of women in Later Vedic public assemblies (though scholars like Gargi & Maitreyi persisted) and rise of untouchability roots later.',
      ],
      reformsAndWayForward: [
        'Read early assemblies alongside heterodox 6th-century egalitarian movements as a continuing Indian self-corrective tradition.',
      ],
      keyFactsArticlesDates: [
        'Early Vedic: 1500–1000 BCE • Later Vedic: 1000–600 BCE • UNESCO Rig Veda Manuscripts • Mundaka Upanishad ("Satyameva Jayate")',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Rig Veda (1500–1000 BCE): Sapta-Sindhu, cattle = wealth (Gavishti), Bali = voluntary, women joined Sabha/Vidatha.',
        'Later Vedic (1000–600 BCE): Ganga–Yamuna Doab, Iron ("Shyama Ayas") + Painted Grey Ware (PGW), Bali = mandatory tax.',
        'Oldest tribal assembly = Vidatha (vanished in Later Vedic); Sabha (elders) & Samiti (general folk).',
        'Mundaka Upanishad = "Satyameva Jayate"; Katha Upanishad = Nachiketa–Yama dialogue; Brihadaranyaka = Gargi–Yajnavalkya.',
        'Mandalas 2–7 = Oldest "Family Books"; Mandala 9 = Soma; Mandala 10 = Purushasukta (first 4-varna mention).',
      ],
      mustRememberFacts: [
        'Early Vedic "Ayas" = Copper/Bronze | Later Vedic "Shyama Ayas" = Iron',
        'PGW Pottery = Later Vedic | NBPW Pottery = Mahajanapada / Mauryan Age',
        'Dasarajna Battle: Sudas (Bharata) won on Parushni (Ravi) river',
      ],
      memoryHook: 'E-C-V vs L-I-PGW (Early=Cattle+Voluntary Bali | Later=Iron+PGW+Mandatory Tax).',
      quickSelfCheck: {
        question: 'Which pair correctly belongs to the Early Rig Vedic period (1500–1000 BCE) rather than the Later Vedic age?',
        options: [
          'Voluntary Bali offering and participation of women in Vidatha/Sabha',
          'Widespread iron ploughshares ("Shyama Ayas") across Ganga–Yamuna Doab',
          'Painted Grey Ware (PGW) towns and hereditary territorial Janapadas',
          'Mandatory taxation collected by the Bhagadugha across rigid birth varnas',
        ],
        correctIndex: 0,
        explanation: 'In the Early Rig Vedic pastoral phase, Bali was voluntary and women took part in Vidatha/Sabha; iron, PGW, compulsory Bali, and rigid hereditary kingship emerged in the Later Vedic period.',
      },
    },
  },

  gold_his_04: {
    coreContext: {
      definition:
        'Sixth-century BCE heterodox Sramana traditions—chiefly Jainism (Mahavira) and Buddhism (Gautama Buddha)—rejected Vedic animal sacrifice, priestly monopoly, and birth-based hierarchy in everyday languages (Prakrit/Pali).',
      background:
        'Iron-powered agrarian surplus created prosperous Vaishya merchants and rising Kshatriya kingdoms in Magadha who found rigid Vedic varna and cattle slaughter economically and morally restrictive.',
      whyItMatters:
        'Perennial #1 Ancient Culture Prelims subject: Anekantavada/Syadvada, Anatta/Pratityasamutpada, 4 Buddhist Councils, Stupa parts, and Bodhisattva iconography.',
    },
    structuredSubtopics: [
      {
        title: 'Jainism: Five Mahavratas & Multi-Perspective Epistemology',
        explanation:
          '24th Tirthankara Vardhamana Mahavira systematized Parshvanatha’s four vows and added celibacy (Brahmacharya).',
        keyPoints: [
          { lead: 'Triratna & Eternal Jiva', detail: 'Right Faith, Right Knowledge, Right Conduct; affirms eternal individual Jiva (soul) present even in plants, water, and stones—demanding radical Ahimsa.' },
          { lead: 'Anekantavada & Syadvada', detail: 'Reality is many-sided (Anekantavada), hence every human statement holds conditionally ("Syat"—perhaps/from a viewpoint, Syadvada).' },
          { lead: 'Svetambara vs Digambara', detail: 'Famine split under Bhadrabahu (South/Chandragupta Maurya → sky-clad Digambara) vs Sthulabhadra (Magadha → white-clad Svetambara).' },
        ],
        references: ['1st Jain Council: Pataliputra (Sthulabhadra)', '2nd Council: Vallabhi (512 CE — Angas compiled)'],
      },
      {
        title: 'Buddhism: Middle Path, Four Councils & Architecture',
        explanation:
          'Gautama Buddha taught practical cessation of suffering (Dukkha) caused by craving (Tanha) through the Noble Eightfold Path.',
        keyPoints: [
          { lead: 'Core Philosophy', detail: 'Four Noble Truths, Pratityasamutpada (Dependent Origination), Anicca (Impermanence), and Anatta (No-Self—NO permanent unchanging Atman/Soul!).' },
          { lead: '4 Councils Snapshot', detail: '1st Rajagriha (483 BCE, Ajatashatru, Sutta & Vinaya Pitaka); 2nd Vaishali (383 BCE, Kalashoka, Sthaviravada/Mahasanghika); 3rd Pataliputra (250 BCE, Ashoka, Moggaliputta Tissa—Abhidhamma Pitaka); 4th Kundalavana/Kashmir (72 CE, Kanishka, Vasumitra—Hinayana vs Mahayana).' },
          { lead: 'Chaitya, Vihara & Stupa', detail: 'Chaitya = prayer hall housing stupa; Vihara = monastic dwelling; Stupa parts = Medhi base, Anda dome, Harmika sacred square, Yashti shaft with Chhatra umbrellas & Torana gates.' },
        ],
        references: ['Sanchi Stupa (UNESCO)', 'Bharhut, Amaravati & Ajanta Caves'],
      },
    ],
    comparisonTable: {
      caption: 'Jainism vs Buddhism — Exact UPSC Philosophical Distinctions',
      columns: ['Philosophical Point', 'Jainism', 'Buddhism'],
      rows: [
        ['Authority of Vedas & God', 'Rejects Vedas & Creator God (Tirthankaras above gods)', 'Rejects Vedas & Creator God'],
        ['Existence of Eternal Soul', 'AFFIRMS eternal Jiva even in non-mobile nature', 'DENIES permanent unchanging soul (Anatta / Anatmavada)'],
        ['Path to Liberation', 'Extreme asceticism (Sallekhana/Kaivalya)', 'Middle Path (avoiding extreme luxury & self-torture)'],
        ['Language of Early Texts', 'Ardhamagadhi Prakrit (Agamas)', 'Pali (Tripitakas), later Mahayana Sanskrit'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Sanchi Stupa’s "Aniconic" Art (Why Buddha Appears Without a Human Body)',
        contextTag: 'India · UNESCO Art History',
        narrative:
          'Walk around Sanchi Stupa’s Torana gateways (1st BCE): the Buddha is sculpted strictly as symbols—Empty Throne, Bodhi Tree, Dharma Chakra wheel, or Footprints—because early Hinayana/Theravada revered his Nirvana beyond physical form before Gandhara/Mathura sculpted Buddha statues.',
        takeaway: 'Resolves classic UPSC Art & Culture MCQs distinguishing early symbolic stupas from Kushana anthropomorphic statues.',
      },
      {
        title: 'Anekantavada in Pluralist Democratic Dialogue',
        contextTag: 'India · GS-IV Ethics Application',
        narrative:
          'Civil servants resolving contested forest-rights vs infrastructure projects apply Anekantavada’s intellectual humility—listening to tribal, ecological, and engineering standpoints before judging.',
        takeaway: 'High-scoring GS-IV Ethics & Essay quote ("intellectual non-violence").',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Soul (Atman/Jiva) Doctrine',
        realityCheck: 'UPSC loves pairing them: BOTH reject Vedas and accept Karma/rebirth, YET Jainism affirms eternal Jiva while Buddhism teaches Anatta (NO eternal soul)!',
      },
      {
        confusionPair: 'Sautrantika & Sammitiya Sects',
        realityCheck: 'UPSC 2017 asked directly: Sautrantika and Sammitiya were HINAYANA BUDDHIST sects (NOT Jain sects); Sthanakvasi & Terapanthi are Jain Svetambara sub-sects.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Culture & Social Reform',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Why did Buddhism spread rapidly beyond India across Asia while Jainism remained deeply anchored inside India?',
      introHook:
        'Contrast Buddhism’s accessible Middle Path, flexible monastic Vinaya, and royal Ashokan/Kushana outreach with Jainism’s uncompromising Ahimsa vows.',
      bodyDimensions: [
        'Moderate Rule vs Strict Asceticism: Laypersons could practice Buddhism without extreme dietary/agrarian constraints.',
        'Linguistic & Mission Thrust: Pali/Sanskrit texts traveled Silk Road & maritime routes under Ashoka & Kanishka.',
        'Jain Survival Advantage: Close-knit merchant laity preservation saved Jainism in India even when Buddhism waned domestically.',
      ],
      wayForward:
        'Preserve heritage circuits (Bodh Gaya, Sanchi, Shravanabelagola, Nalanda) while promoting Sramana ethical dialogue.',
    },
    detailedHierarchy: {
      definitions: [
        'Jainism (Tirthankaras = Ford-makers) & Buddhism (Siddhartha Gautama, Bodh Gaya enlightenment, Sarnath Dharmachakrapravartana).',
      ],
      causesOrDrivers: [
        '6th century BCE urban merchants opposed Vedic cattle slaughter & social exclusion.',
      ],
      coreFeatures: [
        'Jain Triratna + Syadvada + Anekantavada; Buddhist 4 Noble Truths + 8-Fold Path + 3 Jewels (Buddha, Dhamma, Sangha).',
      ],
      significance: [
        'First monumental rock-cut caves (Barabar, Karle, Ajanta), residential universities (Nalanda, Vikramashila), and vernacular literature.',
      ],
      challenges: [
        'Later sectarian splits, ritualization, and loss of royal patronage in medieval North India.',
      ],
      reformsAndWayForward: [
        'International Buddhist heritage diplomacy & manuscript preservation under National Mission for Manuscripts.',
      ],
      keyFactsArticlesDates: [
        'Buddhist Councils: Rajagriha (483 BCE) → Vaishali (383 BCE) → Pataliputra (250 BCE) → Kashmir (72 CE) | Sthaviravada = Elders; Mahasanghika = Pro-change',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Jainism AFFIRMS eternal Soul (Jiva) & extreme Ahimsa; Buddhism teaches Anatta (NO permanent soul) & Middle Path.',
        'Mahavira added Brahmacharya as 5th vow; 1st Jain = Rishabhanatha, 23rd = Parshvanatha.',
        '4 Buddhist Councils: R-V-P-K (Rajagriha–Vaishali–Pataliputra–Kashmir) under A-K-A-K (Ajatashatru–Kalashoka–Ashoka–Kanishka).',
        '3rd Council (Ashoka) compiled Abhidhamma Pitaka; 4th Council (Kanishka) formalized Hinayana vs Mahayana.',
        'Stupa Parts bottom→top: Medhi (terrace) → Anda (dome) → Harmika (balcony) → Yashti + Chhatra (umbrella).',
      ],
      mustRememberFacts: [
        'Councils Places: R-V-P-K | Rulers: A-K-A-K',
        'Sthanakvasi = Jain (Svetambara) | Sautrantika / Sammitiya = Buddhist (Hinayana)',
        'Bodhisattvas: Avalokiteshvara/Padmapani (Compassion), Manjushri (Wisdom), Maitreya (Future Buddha)',
      ],
      memoryHook: 'R-V-P-K / A-K-A-K (Buddhist Councils) | Jain = Jiva YES, Buddha = Anatta NO-soul.',
      quickSelfCheck: {
        question: 'Which statement accurately contrasts early Jainism and early Buddhism?',
        options: [
          'Jainism affirmed an eternal soul (Jiva) across all beings, whereas Buddhism taught Anatta (no permanent soul).',
          'Buddhism accepted Vedic infallibility while Jainism promoted animal sacrifice.',
          'Both traditions required complete nakedness for lay followers.',
          'The Sautrantika and Sammitiya sects belonged to Digambara Jainism.',
        ],
        correctIndex: 0,
        explanation: 'Both rejected Vedic authority, yet Jainism affirmed eternal Jiva while Buddhism taught Anatta (no-self); Sautrantika/Sammitiya were Buddhist sects.',
      },
    },
  },

  gold_his_05: {
    coreContext: {
      definition:
        'Around 600 BCE, sixteen Mahajanapadas consolidated across North India—culminating in Magadha’s imperial expansion and the Mauryan Empire (322–185 BCE), immortalized by Kautilya’s Arthashastra and Emperor Ashoka’s bilingual stone edicts.',
      background:
        'Fertile mid-Ganga paddy lands, Chotanagpur iron ores, and elephant forests gave Magadha decisive military-economic supremacy over monarchical rivals and clan republics (Gana-Sanghas).',
      whyItMatters:
        'Critical Prelims zone: Monarchies vs Vajji Gana-Sangha, James Prinsep (1837), script/language variations across Ashoka’s edicts, and Maski/Gujarra/Rummindei.',
    },
    structuredSubtopics: [
      {
        title: '16 Mahajanapadas & Why Magadha Prevailed',
        explanation:
          'Buddhist Anguttara Nikaya and Jain Bhagavati Sutra list 16 great states spanning Gandhara to Anga and south to Assaka (Godavari).',
        keyPoints: [
          { lead: 'Monarchies vs Gana-Sanghas', detail: 'Hereditary monarchies (Magadha, Kosala, Avanti, Vatsa) vs oligarchic clan republics (Vajji at Vaishali, Malla) where Rajas ruled collectively by assembly vote (Buddha & Mahavira hailed from Gana-Sangha clans!).' },
          { lead: 'Magadha’s 5 Advantages', detail: 'Rich Rajgir/Singhbhum iron ores, Ganga–Son–Punpun river junction at Pataliputra ("Jaldurga" water fort), war elephants, fertile alluvium, and ambitious Haryanka/Shishunaga/Nanda kings.' },
        ],
        references: ['Anguttara Nikaya (16 Mahajanapadas)', 'NCERT Class 12 Themes Part I Ch. 2'],
      },
      {
        title: 'Mauryan Statecraft & Ashoka’s Edicts (Scripts vs Languages)',
        explanation:
          'Chandragupta Maurya (321 BCE) unified India from Hindukush to Deccan; Ashoka pivoted from conquest (Bherighosha) to ethical civic welfare (Dhammaghosha) after Kalinga (261 BCE).',
        keyPoints: [
          { lead: 'Arthashastra & Indica', detail: 'Kautilya’s Saptanga theory (7 limbs of State) & espionage; Megasthenes’ Indica describes 6 five-member municipal boards in Pataliputra.' },
          { lead: 'Edict Script Trap (Deciphered 1837 by James Prinsep)', detail: 'Language was mostly Prakrit; script across mainland = BRAHMI (left-to-right), EXCEPT NW Shahbazgarhi & Mansehra (Pakistan) in KHAROSTHI (right-to-left), and Kandahar (Afghanistan) in Greek & Aramaic.' },
          { lead: 'Must-Know Specific Edicts', detail: 'Major Rock Edict XIII = Kalinga war remorse; Maski (Karnataka) & Gujarra (MP) = explicitly name "Ashoka" instead of "Devanampiya Piyadassi"; Rummindei Pillar = Lumbini birth site tax cut to 1/8th.' },
        ],
        references: ['James Prinsep (1837)', 'Maski & Gujarra Inscriptions', 'Rock Edict XIII'],
      },
    ],
    comparisonTable: {
      caption: 'Ashokan Inscriptions — Languages & Scripts by Region',
      columns: ['Region / Edict Site', 'Language Used', 'Script Inscribed'],
      rows: [
        ['Mainland India & Nepal (Girnar, Sarnath, Lumbini)', 'Prakrit (regional dialects)', 'Brahmi (left to right)'],
        ['Northwest Frontier (Shahbazgarhi, Mansehra)', 'Prakrit', 'Kharosthi (right to left)'],
        ['Afghanistan (Kandahar Bilingual Edict)', 'Greek & Aramaic', 'Greek & Aramaic alphabets'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Vajji Confederacy’s "Seven Conditions of Welfare" in Buddhist Texts',
        contextTag: 'India · Early Republican Precedent',
        narrative:
          'When Magadha’s Ajatashatru planned to conquer the Vajjis, Buddha told minister Vassakara that Vajjis could not be defeated so long as they held regular public assemblies, respected elders, and protected women and shrines.',
        takeaway: 'Primeval Indian democratic-federal evidence cited in Indian parliamentary history.',
      },
      {
        title: 'Rummindei Pillar (Lumbini) — Ancient Tax Relief Proof',
        contextTag: 'India/Nepal · Epigraphic Governance',
        narrative:
          'Ashoka’s pillar at Lumbini explicitly records exempting the village from "Bali" (tribute) and lowering "Bhaga" (land produce tax) from 1/6th to 1/8th—proving real Mauryan fiscal categories.',
        takeaway: 'Directly helps answer Prelims revenue-term questions distinguishing Bali (tribute) vs Bhaga (crop share).',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Were All Ashokan Edicts in Sanskrit & Brahmi?',
        realityCheck: 'NO—Ashoka did NOT use Sanskrit! He used Prakrit (plus Greek/Aramaic at Kandahar), and NW sites used KHAROSTHI rather than Brahmi.',
      },
      {
        confusionPair: 'What Was Ashoka’s Dhamma?',
        realityCheck: 'It was NOT sectarian Buddhist proselytism—it was a universal civic code (tolerance among sects, kindness to servants/elders, minimal animal killing) supervised by Dhamma-Mahamattas.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Ancient State & Culture',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        '“Ashoka’s Dhamma was neither a new religion nor a weak pacifist surrender, but an imperial policy of civic cohesion.” Critically evaluate.',
      introHook:
        'Note that even in Rock Edict XIII expressing Kalinga remorse, Ashoka sternly warned forest tribes ("Atavikas") against rebellion—proving pragmatic statecraft.',
      bodyDimensions: [
        'Multi-sectarian diversity: Needed ethical glue across Greeks, Tamils, Jains, Ajivikas, and Brahmans.',
        'Welfare statecraft: Roadside trees, wells, veterinary care (Rock Edict II), and humane prison review.',
        'Political realism: Retained army and centralized Mahamatras while pivoting outward prestige to Dhammaghosha.',
      ],
      wayForward:
        'Draw parallels with constitutional fraternity and cultural diplomacy in modern India.',
    },
    detailedHierarchy: {
      definitions: [
        'Mahajanapada (16 great territories, c. 600 BCE); Mauryan Empire (322–185 BCE, founded by Chandragupta, peak under Ashoka).',
      ],
      causesOrDrivers: [
        'Iron plough + paddy transplantation + punch-marked silver coins (Karshapana) + Northern Black Polished Ware (NBPW).',
      ],
      coreFeatures: [
        'Sannidhata (treasurer), Samaharta (collector-general), Dhamma-Mahamattas (Rock Edict V), NBPW urban horizon.',
      ],
      significance: [
        'First pan-Indian administrative unification and stone epigraphic & monolithic pillar art legacy (Sarnath Lion Capital = National Emblem).',
      ],
      challenges: [
        'Huge bureaucratic/army fiscal burden, vast distance communications, and weak later Mauryas led to breakup by 185 BCE (Pushyamitra Shunga).',
      ],
      reformsAndWayForward: [
        'Highlight lessons on fiscal sustainability and decentralized cultural autonomy in large polities.',
      ],
      keyFactsArticlesDates: [
        'Kalinga War: 261 BCE (8th Regnal Year) • Prinsep decipherment: 1837 • Maski (Karnataka) first linked "Devanampiya" to "Ashoka" (1915)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        '16 Mahajanapadas (Anguttara Nikaya): Only southern one = Assaka (Godavari); Gana-Sanghas = Vajji & Malla.',
        'Magadha rose due to Iron ore, Rajgir/Pataliputra water-fort geography, and war elephants.',
        'James Prinsep deciphered Brahmi & Kharosthi in 1837; Ashoka never used Sanskrit in edicts.',
        'Brahmi = Mainland India; Kharosthi (right→left) = Shahbazgarhi & Mansehra; Greek/Aramaic = Kandahar.',
        'Rock Edict XIII = Kalinga war; Maski/Gujarra/Nittur/Udegolam = Personal name "Ashoka"; Rummindei = Bhaga cut to 1/8.',
      ],
      mustRememberFacts: [
        'Only 4 inscriptions name "Ashoka": Maski, Gujarra, Nittur, Udegolam (Rest = Devanampiya Piyadassi)',
        'Bhaga = Land produce tax (1/6th, cut to 1/8th at Lumbini) | Bali = Tribute',
        'Saptanga Theory (Kautilya): Swami, Amatya, Janapada, Durga, Kosha, Danda, Mitra',
      ],
      memoryHook: 'M-G-N-U = Maski, Gujarra, Nittur, Udegolam (Only 4 Edicts Naming "Ashoka").',
      quickSelfCheck: {
        question: 'Which pair of Ashokan inscription site and script is correctly matched?',
        options: [
          'Shahbazgarhi and Mansehra — Kharosthi script (written right-to-left)',
          'Kandahar (Afghanistan) — Sanskrit in Nagari script',
          'Girnar and Sarnath — Kharosthi script',
          'Maski and Gujarra — Greek script',
        ],
        correctIndex: 0,
        explanation: 'Ashoka’s northwestern edicts at Shahbazgarhi and Mansehra used Prakrit in Kharosthi script (right-to-left), Kandahar used Greek/Aramaic, and mainland sites used Brahmi.',
      },
    },
  },

  gold_geo_01: {
    coreContext: {
      definition:
        'Earth’s internal layering (Crust, Mantle, Liquid Outer Core, Solid Inner Core) is mapped indirectly using P and S earthquake seismic shadow zones, while Plate Tectonics rests on Wegener’s Continental Drift and Hess’s Seafloor Spreading.',
      background:
        'No drill has reached past ~12 km (Kola Superdeep Borehole), making earthquake waves and mid-ocean magnetic reversals our primary X-rays of Earth’s 6,371 km radius.',
      whyItMatters:
        'Core Geography UPSC Prelims domain: S-wave vs P-wave shadow zones, CM-R-G-L discontinuities, and direct vs indirect interior sources.',
    },
    structuredSubtopics: [
      {
        title: 'Seismic Wave Physics & Interior Discontinuities',
        explanation:
          'Body waves change speed and bend whenever rock density shifts sharply—creating shadow zones where distant seismographs receive zero direct waves.',
        keyPoints: [
          { lead: 'P-Waves vs S-Waves', detail: 'Primary (compressional, fastest) pass through Solid, Liquid & Gas; Secondary (shear, transverse) pass ONLY through Solids, vanishing completely past 105° because the Outer Core (~2,900–5,150 km) is liquid iron-nickel.' },
          { lead: 'Five Discontinuities (CM-R-G-L)', detail: 'Conrad (Upper/Lower Crust), Mohorovicic/Moho (Crust/Mantle), Repetti (Upper/Lower Mantle), Gutenberg at 2,900 km (Mantle/Liquid Outer Core), Lehmann at 5,150 km (Outer/Solid Inner Core).' },
        ],
        references: ['NCERT Class 11 Fundamentals of Physical Geography Ch. 3 & 4'],
      },
      {
        title: 'From Wegener’s Drift to Hess’s Seafloor Spreading',
        explanation:
          'Wegener (1912) proved Pangaea existed, though he misidentified tidal/pole-fleeing forces; Harry Hess (1961) supplied the missing engine.',
        keyPoints: [
          { lead: 'Wegener’s 5 Evidences', detail: 'Jigsaw shoreline fit (Brazil–W. Africa), identical ancient rock belts across Atlantic, Gondwana glacial Tillite across India/Africa/Australia, Ghana–Brazil gold placers, Mesosaurus freshwater reptile fossils.' },
          { lead: 'Seafloor Spreading Proofs', detail: 'Basalt rock age rises symmetrically away from Mid-Oceanic Ridges (MOR <200 Ma old vs continental cratons >3.5 Ga), mirrored paleomagnetic normal/reverse stripes, and subducting trenches.' },
        ],
        references: ['Alfred Wegener (1912)', 'Harry Hess (1961)'],
      },
    ],
    comparisonTable: {
      caption: 'Seismic P-Waves vs S-Waves & Shadow Zones',
      columns: ['Property', 'P-Waves (Primary / Longitudinal)', 'S-Waves (Secondary / Transverse)'],
      rows: [
        ['Medium Traversed', 'Solid, Liquid & Gas', 'Strictly SOLIDS ONLY (cannot enter fluids)'],
        ['Arrival & Motion', 'Fastest; vibrates parallel to wave direction', 'Slower; vibrates perpendicular (high structural shear)'],
        ['Shadow Zone Arc', 'ONLY 105°–145° (refracted around outer core)', 'ENTIRE arc beyond 105° (much larger shadow zone!)'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Gondwana Tillite in Talcher (Odisha) Proving India’s Polar Past',
        contextTag: 'India · Paleoclimate Evidence',
        narrative:
          'Glacial tillite rocks exposed in Odisha’s Talcher coalfield match identical glacial beds across South Africa, Madagascar, Falklands, and Antarctica—proving peninsular India once rested near the South Pole inside Pangaea before drifting north.',
        takeaway: 'Concrete Indian site proof for GS-I Continental Drift questions.',
      },
      {
        title: '2015 Nepal / 2024 Himalayan Earthquake Early-Warning P-Wave Gap',
        contextTag: 'India/Himalaya · Disaster Tech',
        narrative:
          'Because fast P-waves travel ~1.7× ahead of destructive S and Surface (L) waves, automated seismic networks in Uttarakhand detect P-waves seconds before severe S-wave shaking arrives—triggering rail/dam shutoffs.',
        takeaway: 'Connects NCERT wave physics straight to GS-III Disaster Management.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Which Wave Has the Larger Shadow Zone?',
        realityCheck: 'S-WAVES have a vastly larger shadow zone (entire 105°–180°–105° arc, >40% of Earth’s surface) because they never survive the liquid outer core!',
      },
      {
        confusionPair: 'Age of Ocean Crust vs Continental Crust',
        realityCheck: 'Oceanic basalt crust is NEVER older than ~200 million years because it constantly recycles at trenches, whereas continents hold >3.5 billion-year rocks.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Geomorphology',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        'Explain how ocean-floor paleomagnetism and seismic shadow zones transformed Wegener’s speculative Continental Drift into modern Plate Tectonics.',
      introHook:
        'State Wegener’s brilliance (matched geology across oceans) alongside his fatal flaw (invoking weak tidal forces), then show how 1960s sonar and seismic mapping closed the gap.',
      bodyDimensions: [
        'Seismic tomography mapped ductile Asthenosphere (~80–200 km) letting rigid lithospheric plates glide smoothly.',
        'Vine–Matthews–Morley symmetric magnetic stripes proved new ocean crust creates at ridges and subducts at trenches.',
        'Hotspot/GPS tracking directly measures India moving ~5 cm/yr into Eurasia today.',
      ],
      wayForward:
        'Use real-time GPS crustal strain monitoring across Himalayan seismic gaps to inform resilient building codes.',
    },
    detailedHierarchy: {
      definitions: [
        'Lithosphere = Crust + Uppermost rigid Mantle (~10–200 km) gliding over plastic Asthenosphere.',
      ],
      causesOrDrivers: [
        'Mantle thermal convection driven by primordial heat and radioactive decay in Earth’s interior.',
      ],
      coreFeatures: [
        'Direct Interior Sources: Surface rocks, deep mining/drilling, volcanic magma; Indirect: Gravity anomalies, meteors, seismic waves.',
      ],
      significance: [
        'Explains Indian Himalayan uplift, Deccan volcanism, earthquake belts, and Gondwana coal/mineral distribution.',
      ],
      challenges: [
        'Exact earthquake timing prediction remains impossible despite high-resolution plate mapping.',
      ],
      reformsAndWayForward: [
        'Dense IMD/NCS seismograph coverage and BIS Zone IV–V retrofitting across North India.',
      ],
      keyFactsArticlesDates: [
        'Moho (Crust/Mantle ~30–70 km) • Gutenberg (2,900 km Mantle/Outer Core) • Lehmann (5,150 km) • Shadow Zones: P = 105°–145°, S = >105°',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'P-waves pass Solid+Liquid+Gas (shadow ONLY 105°–145°); S-waves pass SOLID ONLY (shadow ENTIRE arc >105°).',
        'Discontinuities top→bottom (CM-R-G-L): Conrad, Moho, Repetti, Gutenberg (2900 km), Lehmann (5150 km).',
        'Outer Core is LIQUID iron-nickel (blocks S-waves & generates Earth’s geodynamo magnetic field); Inner Core is SOLID.',
        'Seafloor Spreading (Hess 1961): Ocean crust is youngest at Mid-Ocean Ridges & <200 Ma old globally.',
        'Wegener Proof: Brazil–Africa jigsaw, Gondwana Talcher Tillite, Ghana–Brazil placer gold, Mesosaurus fossils.',
      ],
      mustRememberFacts: [
        'CM-R-G-L: Conrad → Moho → Repetti → Gutenberg (2,900 km) → Lehmann (5,150 km)',
        'Largest Shadow Zone = S-Waves (>105°)',
        'Crust = SIAL (lighter granitic continents) / SIMA (denser basaltic oceans)',
      ],
      memoryHook: 'CM-R-G-L (Discontinuities top→down) | S = Solid Only & Shadow >105°.',
      quickSelfCheck: {
        question: 'Which statement accurately explains why S-wave shadow zones cover a wider arc of Earth’s surface than P-wave shadow zones?',
        options: [
          'S-waves cannot propagate through the liquid outer core and vanish completely beyond 105°.',
          'S-waves travel faster than P-waves and reflect off the atmosphere.',
          'P-waves vanish inside the solid mantle above 2,900 km depth.',
          'S-waves travel exclusively inside oceanic basalt crust.',
        ],
        correctIndex: 0,
        explanation: 'Shear S-waves cannot travel through liquids, so Earth’s liquid outer core blocks them completely beyond 105°—creating a shadow zone covering over 40% of Earth.',
      },
    },
  },

  gold_geo_02: {
    coreContext: {
      definition:
        'Plate Tectonics explains crustal creation, mountain building, volcanism, and earthquakes via seven major lithospheric plates interacting along Divergent, Convergent, and Transform boundaries, while weathering and river/karst/glacial agents sculpt surface landforms.',
      background:
        'Peninsular India owes its flat Deccan lava plateaus to the Late Cretaceous Réunion Mantle Plume (~66 Ma), whereas the lofty Himalayas rose from ongoing India–Eurasia Continent–Continent convergence.',
      whyItMatters:
        'Classic UPSC Prelims zone: Continent–Continent vs Ocean–Continent collisions, Batholith/Sill/Dyke magma geometry, and Karst Stalactite vs Stalagmite landforms.',
    },
    structuredSubtopics: [
      {
        title: 'Three Plate Boundaries & Intrusive Igneous Bodies',
        explanation:
          'Volcanism occurs where crust stretches (Divergent ridges) or hydrated oceanic slab subducts (Andes/Japan), NOT where two light continents collide.',
        keyPoints: [
          { lead: 'Plate Margin Outcomes', detail: 'Divergent (MOR, East African Rift — shallow quakes + fissure basalt); Ocean–Continent / Ocean–Ocean Convergent (Trenches + volcanic arcs like Ring of Fire); Continent–Continent (Himalayas/Alps — severe earthquakes, ZERO active volcanic chain); Transform (San Andreas — strike-slip shear).' },
          { lead: 'Intrusive Forms', detail: 'Batholith (massive deep granite dome), Laccolith (mushroom dome pushing overlying layers), Sill (horizontal parallel sheet), Dyke (vertical wall cutting across strata — feeder pipes for Deccan Traps!).' },
        ],
        references: ['NCERT Class 11 Physical Geography Ch. 3, 4 & 7'],
      },
      {
        title: 'Erosional vs Depositional Landforms (Karst, Fluvial, Glacial)',
        explanation:
          'UPSC matches exact geomorphic agents with single terms like Lapies, Polje, Eskers, and Oxbow lakes.',
        keyPoints: [
          { lead: 'Karst (Limestone Groundwater)', detail: 'Erosional: Swallow holes, Sinkholes, Dolines, Uvalas, fluted Lapies. Depositional: Stalactites (hang TIGHT from ceiling), Stalagmites (grow MIGHTY from floor), Pillars.' },
          { lead: 'Glacial & Fluvial', detail: 'Glacial Erosional: Cirque, Tarn lake, Arête, Horns (Matterhorn), U-shaped valley, Hanging valley, Fjords; Glacial Depositional: Moraines, Drumlins ("basket of eggs"), Eskers (sinuous meltwater ridges). Fluvial: Youth V-valley/Potholes → Mature Meanders/Oxbow → Old Levees & Deltas.' },
        ],
        references: ['Deccan Traps (~66 Ma Réunion Hotspot)', 'Borra Caves (Andhra Karst)'],
      },
    ],
    comparisonTable: {
      caption: 'Ocean–Ocean / Ocean–Continent vs Continent–Continent Convergence',
      columns: ['Feature', 'Subduction Margins (Andes / Japan)', 'Continental Collision (Himalayas / Alps)'],
      rows: [
        ['Crust Subduction?', 'YES — dense basaltic oceanic plate sinks deep', 'NO — both buoyant granitic crusts resist deep sinking'],
        ['Active Volcanoes?', 'Frequent explosive volcanoes (Ring of Fire)', 'ABSENT (only ancient granite intrusions, zero active lava chains)'],
        ['Seismic Profile', 'Shallow to ultra-deep focus quakes (Wadati–Benioff)', 'Intense shallow-to-intermediate thrust earthquakes'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Why Barren Island (Andamans) Has India’s Only Active Volcano, While Himalayas Have None',
        contextTag: 'India · Tectonic Contrast',
        narrative:
          'At the Andaman–Sumatra trench, the oceanic Indian plate subducts beneath Burma’s microplate, generating magma that feeds active Barren Island volcano—whereas in Kashmir–Arunachal, two buoyant continental plates lock horizontally without deep subduction melting.',
        takeaway: 'Resolves the exact NCERT tectonic puzzle regularly tested in GS-I.',
      },
      {
        title: 'Borra Caves (Ananthagiri Hills, AP) & Meghalaya Mawmluh Karst Caves',
        contextTag: 'India · Karst Landforms',
        narrative:
          'Mawmluh Cave in Meghalaya’s limestone plateau preserves stalagmite oxygen isotopes used by geologists globally to define the current "Meghalayan Age" (~4,200 years ago) of the Holocene epoch!',
        takeaway: 'Bridges NCERT Karst terminology with global geology recognition right inside India.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Stalactite vs Stalagmite',
        realityCheck: 'StalacTites cling TIGHT to cave ceilings ("C" for Ceiling); StalagMites rise MIGHTY from the cave floor ("G" for Ground).',
      },
      {
        confusionPair: 'Sill vs Dyke',
        realityCheck: 'SILL lies horizontally PARALLEL to sedimentary bedding planes (think window-sill); DYKE slices vertically PERPENDICULAR across layers.',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I / GS-III · Tectonics & Hazard',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Explain why the Himalayan arc faces extreme seismic and landslide vulnerability without active volcanism, and outline structural mitigation.',
      introHook:
        'Note that India continues pressing northward at ~4–5 cm/year along the Main Himalayan Thrust, storing immense elastic strain across locked "seismic gaps".',
      bodyDimensions: [
        'Tectonic mechanism: Continent–continent thrust folding without subducting oceanic magma.',
        'Cascading hazards: Unconsolidated Siwalik/Lesser Himalayan slopes + cloudbursts amplify landslides & GLOFs.',
        'Anthropogenic stress: Unregulated hill road-cutting and hydropower tunnelling destabilize toe slopes.',
      ],
      wayForward:
        'Enforce slope-angle zoning, NDMA landslide sensors, BIS Seismic Zone V norms, and resilient drainage along hill corridors.',
    },
    detailedHierarchy: {
      definitions: [
        'Plate Tectonics: Rigid lithospheric plates interacting at Constructive (Divergent), Destructive (Convergent), and Conservative (Transform) margins.',
      ],
      causesOrDrivers: [
        'Ridge push + slab pull + mantle convection plumes (e.g., Réunion forming Deccan Traps).',
      ],
      coreFeatures: [
        'Intrusive rocks: Batholith, Laccolith, Sill (horizontal), Dyke (vertical). Landforms: Karst, Glacial, Fluvial.',
      ],
      significance: [
        'Explains Deccan black cotton soil fertility (basalt weathering) and Barren Island volcanism.',
      ],
      challenges: [
        'Himalayan Seismic Zones IV–V exposure across dense North Indian plains.',
      ],
      reformsAndWayForward: [
        'Geological impact audits before Himalayan mega-infrastructure clearances.',
      ],
      keyFactsArticlesDates: [
        'Deccan Traps: ~66 Ma (Cretaceous–Paleogene) • Barren Island (India’s ONLY active volcano) • Meghalayan Age (~4,200 ya, Mawmluh Cave)',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Himalayas (Continent–Continent collision) = Intense quakes, ZERO active volcanoes; Ring of Fire = Oceanic subduction.',
        'Barren Island (Andaman Sea) = India’s ONLY active volcano; Deccan Traps = Flood basalt from Réunion Hotspot (~66 Ma).',
        'Sill = Horizontal intrusive sheet; Dyke = Vertical cross-cutting wall.',
        'Karst: Sinkholes/Lapies (erosional); Stalactite (Ceiling "C"), Stalagmite (Ground "G"), Pillars (depositional).',
        'Glacial: Cirque, Arête, Tarn, Hanging Valley (erosional); Moraines, Drumlins, Eskers (depositional).',
      ],
      mustRememberFacts: [
        'StalacTite (Ceiling) | StalagMite (Ground)',
        'Sill (Horizontal like window-sill) | Dyke (Vertical wall)',
        'India’s ONLY Active Volcano = Barren Island (Andamans)',
      ],
      memoryHook: 'StalaC-tite = Ceiling | StalaG-mite = Ground | Sill = horizontal window-sill.',
      quickSelfCheck: {
        question: 'Why does the Himalayan mountain belt lack active volcanoes despite sitting on an active convergent plate boundary?',
        options: [
          'Two buoyant continental crusts collide and thicken horizontally rather than subducting deep to melt into magma arcs.',
          'The Indian plate moves away from Eurasia along a divergent mid-ocean ridge.',
          'Granite rocks in the Himalayas cannot transmit earthquake waves.',
          'Barren Island volcano drains all magma from Tibet.',
        ],
        correctIndex: 0,
        explanation: 'Both Indian and Eurasian crusts are light continental sialic plates; unlike dense oceanic basalt, neither subducts deeply enough to trigger dehydration arc volcanism.',
      },
    },
  },

  gold_geo_03: {
    coreContext: {
      definition:
        'Earth’s atmosphere consists of dry gases dominated by N₂ (78%), O₂ (21%), and Argon (0.93%) layered thermally into Troposphere, Stratosphere, Mesosphere, Thermosphere, and Exosphere—warmed primarily from below by terrestrial long-wave radiation.',
      background:
        'Incoming short-wave insolation loses ~35% immediately via planetary Albedo, while the remaining heat warms Earth’s surface first, which then warms air upward via conduction, convection, and infrared radiation.',
      whyItMatters:
        'Perennial Prelims favorites: Argon > CO₂ share, Equator vs Pole Troposphere height, Ozone warming in Stratosphere, ~35% Albedo, and Winter Temperature Inversion triggers.',
    },
    structuredSubtopics: [
      {
        title: 'Composition & Thermal Architecture (Bottom to Top)',
        explanation:
          'Temperature does not drop uniformly upward—it zig-zags based on what absorbs radiation in each shell.',
        keyPoints: [
          { lead: 'Gas Order Trap', detail: 'N₂ (78.08%) > O₂ (20.95%) > ARGON (0.93% — 3rd!) > CO₂ (~0.04% — 4th!). Water vapour varies 0–4% by latitude and absorbs both solar and terrestrial infrared energy.' },
          { lead: 'Troposphere vs Stratosphere', detail: 'Troposphere (~18 km at Equator vs ~8 km at Poles—thicker at Equator due to fierce thermal convection!) cools at ~6.5°C/km (Normal Lapse Rate) and hosts ALL weather. Stratosphere (to 50 km) holds Ozone (O₃), absorbing UV so temperature RISES upward—ideal jet cruising stability.' },
          { lead: 'Mesosphere & Ionosphere', detail: 'Mesosphere (50–80 km) drops to ~-100°C (coldest layer; burns meteors); Thermosphere/Ionosphere reflects AM radio waves and glows with Auroras.' },
        ],
        references: ['NCERT Class 11 Physical Geography Ch. 8 & 9'],
      },
      {
        title: 'Heat Budget, Albedo (~35%) & Temperature Inversion',
        explanation:
          'Earth stays in long-term radiative balance (~65 units absorbed = 65 emitted), yet winter nights invert local cooling.',
        keyPoints: [
          { lead: 'Earth Albedo (~35%)', detail: '35 of 100 solar units reflect directly back via clouds (~27), snow/ice (~2), and atmospheric scattering (~6) without heating the air.' },
          { lead: 'Surface Temperature Inversion', detail: 'Requires 4 exact conditions: (1) Long winter night, (2) Cloudless clear sky allowing rapid radiative cooling, (3) Calm windless air, (4) Cold dry surface. Also happens in mountains via Katabatic cold-air drainage into valley floors!' },
        ],
        references: ['Normal Lapse Rate (6.5°C/km)', 'Montréal Protocol (Ozone safeguard)'],
      },
    ],
    comparisonTable: {
      caption: 'Troposphere vs Stratosphere — Exact Thermal & Thickness Contrast',
      columns: ['Parameter', 'Troposphere (Lowest Layer)', 'Stratosphere (18–50 km)'],
      rows: [
        ['Height Variation', '~18 km at Equator vs ~8 km at Poles (convection)', 'Extends up to ~50 km globally'],
        ['Temperature Trend', 'DECREASES upward (~6.5°C per 1,000 m lapse rate)', 'INCREASES upward (Ozone absorbs solar UV rays)'],
        ['Weather & Air Travel', 'Contains all clouds, cyclones, & storms', 'Virtually cloud/weather-free; smooth jet flight zone'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Delhi–NCR November–January Smog Trap via Surface Inversion',
        contextTag: 'India · Urban Climate & Pollution',
        narrative:
          'On calm, cloudless winter nights in the Indo-Gangetic Plain, rapid ground cooling creates an inversion lid ~200–300 m up—pinning vehicular exhaust, dust, and crop-residue smoke right at lung level until midday sun breaks the lid.',
        takeaway: 'Classic GS-I + GS-III link explaining why summer winds disperse the same emissions faster than winter nights.',
      },
      {
        title: 'Why Apple Orchards in Himachal Avoid Frost-Prone Valley Floors',
        contextTag: 'India · Air Drainage Inversion',
        narrative:
          'Dense freezing air slides down Himalayan slopes overnight ("katabatic wind") and pools on valley bottoms while slightly warmer air sits mid-slope—so farmers plant frost-sensitive orchards along valley slopes rather than the floor.',
        takeaway: 'Direct NCERT Ch. 9 real-world geography example frequently quoted in UPSC.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: '3rd Most Abundant Dry Atmospheric Gas',
        realityCheck: 'ARGON (0.93%)—NOT Carbon Dioxide (~0.04%)—is the 3rd largest component of dry atmosphere!',
      },
      {
        confusionPair: 'Troposphere Depth: Equator vs Poles',
        realityCheck: 'Troposphere is THICKEST over the Equator (~18 km) because intense tropical heat lifts air higher, and thinnest over the freezing Poles (~8 km).',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I · Climatology & Urban Air',
      marksLabel: '10 Marks · 150 Words',
      questionPrompt:
        'Explain Temperature Inversion and analyze why Indo-Gangetic cities face severe winter air quality emergencies compared to coastal Indian metros.',
      introHook:
        'Define Temperature Inversion cleanly—an atmospheric reversal where warmer air caps cold surface air, halting vertical mixing.',
      bodyDimensions: [
        'Radiative trigger: Clear calm continental winter nights vs Mumbai/Chennai sea-breeze ventilation.',
        'Topographic bowl effect: Himalayan barrier traps stagnant cold pool over Indo-Gangetic plain.',
        'Policy synergy: Fixed emission caps + crop-residue ex-situ/in-situ solutions BEFORE November inversion arrives.',
      ],
      wayForward:
        'Couple IMD winter mixing-height forecasts with dynamic GRAP triggers and regional airshed governance across NCR states.',
    },
    detailedHierarchy: {
      definitions: [
        'Albedo: Percentage of solar insolation reflected unchanged by clouds, ice, and surfaces (~35% planetary mean).',
      ],
      causesOrDrivers: [
        'Atmosphere is relatively transparent to incoming short-wave solar rays, yet absorbs outgoing long-wave infrared strongly (CO₂, H₂O).',
      ],
      coreFeatures: [
        'Gas Order: N₂ > O₂ > Ar > CO₂; Layers: Troposphere → Stratosphere → Mesosphere → Thermosphere → Exosphere.',
      ],
      significance: [
        'Stratospheric ozone screens harmful UV-B; Tropospheric lapse rate drives cloud condensation.',
      ],
      challenges: [
        'Increasing GHG absorption shifts radiative equilibrium upward; Black Carbon on Himalayan snow lowers Albedo and speeds glacier melt.',
      ],
      reformsAndWayForward: [
        'Enforce Kigali HFC phase-down (protecting Stratospheric Ozone & climate) alongside clean urban transport.',
      ],
      keyFactsArticlesDates: [
        'Lapse Rate: 6.5°C / 1,000 m • Planetary Albedo: ~35% • Troposphere height: 18 km (Equator) / 8 km (Poles) • Inversion = Long Night + Clear Sky + Calm Air',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Dry Gas Order: N₂ (78%) → O₂ (21%) → ARGON (0.93%) → CO₂ (0.04%).',
        'Troposphere is THICKER at Equator (~18 km) than Poles (~8 km); cools ~6.5°C/km upward.',
        'Stratosphere warms upward because Ozone absorbs UV; Mesosphere is coldest (-100°C).',
        'Atmosphere is heated mostly FROM BELOW by Earth’s outgoing LONG-WAVE radiation (not direct sunlight!).',
        'Winter Inversion needs: Long night + Clear cloudless sky + Calm windless air (traps smog & creates valley fog).',
      ],
      mustRememberFacts: [
        'N₂ > O₂ > Argon (0.93%) > CO₂ (0.04%)',
        'Troposphere: 18 km Equator vs 8 km Poles',
        'Planetary Albedo: ~35% (fresh snow ~80–90%, forest ~10–15%)',
      ],
      memoryHook: 'N-O-Ar-C (Gas % order) | T-S-M-T-E (Atmospheric shells bottom→top).',
      quickSelfCheck: {
        question: 'Which condition is UNFAVORABLE for forming a strong ground-level winter Temperature Inversion?',
        options: [
          'Cloudy, windy weather keeping surface heat trapped and mixing air vertically',
          'A long calm winter night with clear skies',
          'Snow-covered valley floor radiating heat rapidly',
          'Cold dense air draining down mountain slopes into a calm basin',
        ],
        correctIndex: 0,
        explanation: 'Clouds trap outgoing radiation and strong winds mix cold and warm layers, breaking inversion—clear calm winter nights are essential.',
      },
    },
  },

  gold_geo_04: {
    coreContext: {
      definition:
        'Differential solar heating creates Earth’s planetary pressure cells and wind belts steered by the Coriolis force, driving warm-core Tropical Cyclones (5°–30° oceans ≥27°C) and frontal mid-latitude Temperate Cyclones (35°–65°).',
      background:
        'Hadley, Ferrel, and Polar circulation cells redistribute surplus equatorial heat toward energy-deficit poles across land and sea.',
      whyItMatters:
        'Top UPSC Climatology MCQ magnet: Equator 0° Coriolis absence, Tropical vs Temperate cyclone direction/energy source, and Western Disturbances + local winds.',
    },
    structuredSubtopics: [
      {
        title: 'Coriolis Force, Three Cells & Local Winds',
        explanation:
          'Earth’s rotation deflects moving air without changing its speed—governing cyclone spin direction globally.',
        keyPoints: [
          { lead: 'Coriolis Rules', detail: 'Zero at Equator, maximum at Poles; deflects winds to RIGHT in Northern Hemisphere (anticlockwise cyclones!) and LEFT in Southern Hemisphere (clockwise cyclones!). Directly proportional to wind speed & latitude.' },
          { lead: 'Classic Local Winds', detail: 'Warm/Hot: Loo (N. India plains), Chinook ("snow eater" Rockies), Foehn (Alps). Cold: Mistral (Rhône valley/France), Bora (Adriatic). Harmattan ("Doctor wind" dries humid West African coast).' },
        ],
        references: ['Ferrel’s Law', 'ITCZ (Inter-Tropical Convergence Zone)'],
      },
      {
        title: 'Tropical vs Temperate (Extra-Tropical) Cyclones',
        explanation:
          'Though both bring severe weather, their latitude, energy fuel, path, and land survival behave completely oppositely.',
        keyPoints: [
          { lead: 'Tropical Cyclones (Bay of Bengal / Hurricanes / Typhoons)', detail: 'Form ONLY over warm tropical oceans (≥27°C) between 5°–30° latitude (NEVER at 0° Equator due to zero Coriolis!); powered by latent heat of condensation; travel EAST → WEST; calm clear central "Eye"; collapse swiftly after landfall.' },
          { lead: 'Temperate Cyclones (Mid-Latitude Fronts)', detail: 'Form between 35°–65° where cold polar air meets warm subtropical air along Polar Fronts; form over BOTH land and sea; move WEST → EAST (bringing Mediterranean Western Disturbances into Punjab/Himalayas in winter!); lack a calm cloudless eye.' },
        ],
        references: ['NCERT Class 11 Physical Geography Ch. 10', 'IMD Tropical Cyclone Classification'],
      },
    ],
    comparisonTable: {
      caption: 'Tropical Cyclone vs Temperate Cyclone — Complete UPSC Comparison',
      columns: ['Dimension', 'Tropical Cyclone', 'Temperate (Extra-Tropical) Cyclone'],
      rows: [
        ['Origin & Fuel', 'Strictly warm sea ≥27°C; Latent Heat of condensation', 'Land OR Sea; Frontal collision of Warm & Cold air masses'],
        ['Latitude & Track', '5°–30° (NEVER at 0° Equator); moves East → West', '35°–65°; moves West → East (under Westerlies)'],
        ['Core & Extent', 'Compact (~150–500 km), intense calm "Eye", decays on land', 'Huge (~1,000–2,000 km), NO clear eye, thrives over land'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Why Bay of Bengal Breeds Far More Cyclones Than Arabian Sea (Historically)',
        contextTag: 'India · Cyclone Geography',
        narrative:
          'Ganga–Brahmaputra freshwater keeps Bay of Bengal surface warm (~28–30°C) with low vertical wind shear and leftover Pacific typhoons entering from East—while recent Arabian Sea warming has triggered stronger cyclones like Biparjoy (2023).',
        takeaway: 'Essential GS-I/GS-III nuance connecting sea-surface heat (≥27°C) to India’s east vs west coast vulnerability.',
      },
      {
        title: 'Western Disturbances Sustaining North India’s Rabi Wheat & Snowpack',
        contextTag: 'India · Temperate Cyclone Impact',
        narrative:
          'Originating as temperate depressions over the Mediterranean/Caspian seas, Western Disturbances ride subtropical Westerly jet streams eastward into Northwest India every Dec–Mar—irrigating winter wheat and recharging Himalayan glaciers.',
        takeaway: 'Concrete proof of West→East Temperate Cyclone movement affecting Indian food security directly.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Cyclones Right at the Equator (0°)',
        realityCheck: 'Tropical Cyclones NEVER form within 0°–5° of the Equator because Coriolis deflection is essentially zero—isobars fill directly instead of spinning!',
      },
      {
        confusionPair: 'Northern Hemisphere Spin Direction',
        realityCheck: 'Low-pressure cyclones spin ANTICLOCKWISE in the Northern Hemisphere and CLOCKWISE in the Southern Hemisphere (high-pressure anticyclones spin the opposite).',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I / GS-III · Cyclones & Disaster Resilience',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Why is the Arabian Sea witnessing rapidly intensifying cyclones in recent years? Contrast India’s cyclone mortality success with persistent infrastructure damage.',
      introHook:
        'Note that Bay of Bengal traditionally logged ~4× more cyclones than the Arabian Sea, yet upper-ocean warming (>1.2°C in Arabian Sea) now drives rapid intensification.',
      bodyDimensions: [
        'Physical drivers: Positive IOD warmth + ≥27°C deep thermal layer fueling latent heat engines.',
        'Early warning success: IMD Doppler radar, multi-purpose cyclone shelters, and Odisha/AP last-mile evacuation cut fatalities by >95%.',
        'Residual gap: Underground power lines, coastal mangrove bioshields, and livelihood insurance lag behind evacuation.',
      ],
      wayForward:
        'Scale NCRMP underground cabling, coastal mangrove belts, and impact-based hyperlocal alerts.',
    },
    detailedHierarchy: {
      definitions: [
        'Coriolis Force: Apparent deflection due to Earth’s rotation (Max at Poles, Zero at Equator).',
      ],
      causesOrDrivers: [
        'Latent heat from ≥27°C oceans + low vertical wind shear + pre-existing low pressure + Coriolis spin.',
      ],
      coreFeatures: [
        'Belts: Equatorial Low (Doldrums, 0°), Subtropical High (Horse Latitudes, 30°), Sub-polar Low (60°), Polar High (90°).',
      ],
      significance: [
        'Trade winds steer monsoons/cyclones; Western Disturbances drive Rabi wheat & Himalayan snow.',
      ],
      challenges: [
        'Erratic Western Disturbances (too few in winter or unseasonal hail in March) & rising Arabian Sea rapid intensification.',
      ],
      reformsAndWayForward: [
        'Coastal Regulation Zone enforcement, green mangrove shields, and resilient coastal power/telecom microgrids.',
      ],
      keyFactsArticlesDates: [
        'Tropical Cyclone SST Threshold: ≥27°C • Absent at 0°–5° • NH Spin: Anticlockwise • Horse Latitudes: ~30° Subtropical High',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Coriolis Force = Zero at Equator, Max at Poles; deflects RIGHT in N. Hemisphere (Cyclone = Anticlockwise in North).',
        'Tropical Cyclone: 5°–30° ONLY (never at 0° Equator!), ≥27°C warm ocean, East → West, calm "Eye", dies on land.',
        'Temperate Cyclone: 35°–65° Polar Fronts, forms over land & sea, West → East (Western Disturbances to India!).',
        'Roaring Forties / Furious Fifties / Shrieking Sixties = Unobstructed Southern Hemisphere Westerlies.',
        'Warm Winds: Chinook, Foehn, Loo | Cold Winds: Mistral, Bora | Harmattan = "Doctor Wind" (W. Africa).',
      ],
      mustRememberFacts: [
        'Tropical Cyclone SST ≥ 27°C & Latitude 5°–30° (Zero at Equator)',
        'NH Cyclone = Anticlockwise | SH Cyclone = Clockwise',
        'Western Disturbances = Temperate Cyclones from Mediterranean moving W→E',
      ],
      memoryHook: 'Tropical = Ocean-only E→W ≥27°C | Temperate = Front-driven W→E (Western Disturbances).',
      quickSelfCheck: {
        question: 'Which factor explains why Tropical Cyclones do NOT originate right on the geographical Equator (0°)?',
        options: [
          'The Coriolis force is zero at the Equator, preventing inward winds from spinning cyclonically.',
          'Equatorial ocean temperatures always remain below 20°C.',
          'High atmospheric pressure persists permanently over the Equator.',
          'Trade winds blow strictly from West to East at 0° latitude.',
        ],
        correctIndex: 0,
        explanation: 'Equatorial waters exceed 27°C, yet zero Coriolis deflection at 0° prevents circular rotation around low-pressure troughs.',
      },
    },
  },

  gold_geo_05: {
    coreContext: {
      definition:
        'Oceanography examines seawater salinity controls, lunar–solar Spring & Neap tides, warm vs cold ocean currents shaping world deserts & fisheries, Pacific–Indian Ocean coupled phenomena (ENSO / IOD), and strategic maritime straits.',
      background:
        'Oceans hold 97% of Earth’s water and transport colossal tropical heat poleward via surface gyres and deep thermohaline circulation.',
      whyItMatters:
        'Highest-frequency Physical Geography UPSC zone: Subtropical salinity peak, Cold currents & west-coast deserts, El Niño vs Positive IOD on Indian Monsoon, and Red Sea/Hormuz/Malacca straits.',
    },
    structuredSubtopics: [
      {
        title: 'Ocean Salinity, Spring vs Neap Tides & Currents',
        explanation:
          'Rain, river inflow, and ice melt lower salinity, whereas dry clear skies and enclosed evaporation raise it dramatically.',
        keyPoints: [
          { lead: 'Salinity Distribution', detail: 'Open-ocean salinity peaks in dry SUBTROPICAL HIGH belts (~20°–30° N/S, ~37‰)—NOT at the rainy Equator (~34–35‰)! Enclosed hyper-saline lakes: Lake Van (Turkey), Dead Sea, Great Salt Lake. Bay of Bengal (~Ganga-Brahmaputra rivers + rain) is far LESS saline than the Arabian Sea.' },
          { lead: 'Spring vs Neap Tides', detail: 'Spring Tides (highest high / lowest low) occur at Full & New Moon (Syzygy—Sun, Earth, Moon aligned). Neap Tides (least range) occur at First/Third Quarter when Sun & Moon pull at 90°.' },
          { lead: 'Cold Currents & Desert Belt', detail: 'Cold Currents (Peru/Humboldt, Benguela, Canary, California, W. Australian) chill moist ocean air along 15°–30° western coasts → stable fog without rain → Atacama, Namib, Sahara, Mojave deserts! Where Warm + Cold meet (Oyashio + Kuroshio near Japan; Gulf Stream + Labrador near Newfoundland) → dense fog + rich plankton fisheries.' },
        ],
        references: ['NCERT Class 11 Physical Geography Ch. 13 & 14'],
      },
      {
        title: 'ENSO (El Niño / La Niña), Indian Ocean Dipole & Strategic Straits',
        explanation:
          'Connected ocean temperatures thousands of kilometers away directly steer India’s June–September Southwest Monsoon.',
        keyPoints: [
          { lead: 'El Niño vs La Niña vs Positive IOD', detail: 'El Niño = Abnormal warming of Eastern/Central Tropical Pacific (off Peru) weakening Trade Winds & Walker Cell → suppresses Indian Monsoon rains. La Niña = Unusual Pacific cooling → boosts Indian Monsoon. Positive IOD = Warmer Western Indian Ocean (Arabian Sea/East Africa) vs cooler Eastern Indian Ocean (Sumatra) → can rescue Indian monsoon even during El Niño (e.g., 2023 partial cushion / 1997)!' },
          { lead: 'Critical Straits West → East', detail: 'Strait of Gibraltar (Atlantic ↔ Mediterranean) → Suez Canal & Bab-el-Mandeb (Red Sea ↔ Gulf of Aden) → Strait of Hormuz (Persian Gulf ↔ Gulf of Oman, ~20% global oil!) → Strait of Malacca (Andaman Sea ↔ South China Sea).' },
        ],
        references: ['Walker Circulation', 'IMD Monsoon Forecast Signals'],
      },
    ],
    comparisonTable: {
      caption: 'El Niño vs La Niña vs Positive IOD — Impact on India',
      columns: ['Phenomenon', 'Ocean Temperature Anomaly', 'Usual Impact on Indian SW Monsoon'],
      rows: [
        ['El Niño (Warm ENSO)', 'Abnormal WARMING of Eastern Pacific (Peru coast)', 'Weakens monsoon rains; higher drought risk (e.g., 2002, 2009, 2015)'],
        ['La Niña (Cool ENSO)', 'Abnormal COOLING of Eastern Pacific', 'Strengthens rains; frequent flood years (e.g., 2020–22 triple-dip)'],
        ['Positive IOD', 'Western Indian Ocean WARMER than Eastern Indian Ocean', 'Boosts cross-equatorial moisture toward India, offsetting El Niño'],
      ],
    },
    realWorldExamples: [
      {
        title: 'Why Arabian Sea Is Far Saltier Than the Bay of Bengal',
        contextTag: 'India · Marine Physics',
        narrative:
          'Despite sharing the same tropical latitude, Bay of Bengal receives massive freshwater discharge from Ganga–Brahmaputra, Mahanadi, Godavari, and Krishna plus heavy cyclone rains—making its surface ~30–33‰ vs Arabian Sea’s ~36‰ under dry continental winds.',
        takeaway: 'Repeated UPSC Prelims reasoning question directly answered by NCERT Ch. 13.',
      },
      {
        title: 'Red Sea–Bab-el-Mandeb Shipping Crisis & Strait of Hormuz Security',
        contextTag: 'Global · Geopolitics & Choke Points',
        narrative:
          'Disruptions around Bab-el-Mandeb forced Europe–Asia container ships around Africa’s Cape of Good Hope, adding ~10–14 days and hiking freight costs—highlighting India’s stake in Operation Sankalp & IMEC corridor resilience.',
        takeaway: 'Instant GS-II IR / GS-III Economy linkage tying Strait geography to live maritime trade.',
      },
    ],
    prelimsTrapAlerts: [
      {
        confusionPair: 'Where Is Open-Ocean Surface Salinity Highest?',
        realityCheck: 'SUBTROPICS (20°–30° latitude)—NOT the Equator! Heavy equatorial clouds & rain dilute surface salt, while clear dry subtropical trade winds maximize evaporation.',
      },
      {
        confusionPair: 'Gibraltar vs Hormuz vs Bab-el-Mandeb',
        realityCheck: 'Bab-el-Mandeb links Red Sea to Gulf of Aden; Strait of Hormuz links Persian Gulf to Gulf of Oman (NEVER mix these two!).',
      },
    ],
    mainsAngle: {
      paperTag: 'GS-I / GS-III · Monsoon & Maritime Trade',
      marksLabel: '15 Marks · 250 Words',
      questionPrompt:
        'Explain how coupled ocean-atmosphere systems (ENSO and IOD) govern Indian monsoon variability and examine strategies for drought-resilient agriculture.',
      introHook:
        'Clarify that India’s Southwest Monsoon responds not solely to summer land heating, but to planetary sea-surface temperature dipoles across the Pacific and Indian Oceans.',
      bodyDimensions: [
        'Mechanism: El Niño shifts ascending Pacific convection eastward, triggering subsidence over India; Positive IOD pulls moisture into the Arabian Sea.',
        'Regional ripple: Even weak monsoons hit rainfed Deccan/Marathwada pulses & coarse cereals hardest.',
        'Climate shift: Ocean heat waves alter predictability across both basins.',
      ],
      wayForward:
        'Pair IMD Coupled Forecast models with micro-irrigation (Per Drop More Crop), millets (Shree Anna), and crop insurance.',
    },
    detailedHierarchy: {
      definitions: [
        'Salinity (grams of salt per 1,000 g seawater, ‰); Spring Tide (Syzygy); Cold vs Warm Currents; ENSO & IOD.',
      ],
      causesOrDrivers: [
        'Planetary winds, Earth rotation (Coriolis), coastline deflection, and density (thermohaline) gradients.',
      ],
      coreFeatures: [
        'Deserts sit on subtropical WEST coasts beside Cold Currents (Atacama/Peru, Namib/Benguela); Fog/Fisheries occur where Warm & Cold meet.',
      ],
      significance: [
        'Oceans buffer global heat, fuel Indian agriculture via monsoon predictability, and carry >80% of India’s merchandise trade volume.',
      ],
      challenges: [
        'Marine heatwaves bleaching coral reefs (Lakshadweep/Andamans) & geopolitical bottlenecks in Hormuz/Bab-el-Mandeb.',
      ],
      reformsAndWayForward: [
        'Deep Ocean Mission, Sagarmala coastal port efficiency, and regional Indo-Pacific maritime domain awareness.',
      ],
      keyFactsArticlesDates: [
        'Mean Ocean Salinity: ~35‰ • Spring Tide = Full/New Moon • Neap Tide = Quadrature (90°) • Chokepoints W→E: Gibraltar → Bab-el-Mandeb → Hormuz → Malacca',
      ],
    },
    shortNotesCard: {
      keyTakeaways: [
        'Highest open-ocean salinity = SUBTROPICS (20°–30°), NOT Equator; Arabian Sea > Bay of Bengal.',
        'Spring Tide (Max range) = Sun–Earth–Moon aligned (Full/New Moon); Neap Tide (Min range) = 90° Quadrature.',
        'Cold Currents (Peru, Benguela, Canary, California, W. Australian) create subtropical WEST-coast deserts.',
        'Warm + Cold currents meeting (Gulf Stream+Labrador; Kuroshio+Oyashio) = Dense fog + World’s top fishing banks.',
        'El Niño (Warm E. Pacific) suppresses Indian Monsoon; La Niña & Positive IOD strengthen it.',
      ],
      mustRememberFacts: [
        'Straits W→E: Gibraltar (Med) → Bab-el-Mandeb (Red Sea) → Hormuz (Persian Gulf) → Malacca (SCS)',
        'Spring Tide = Full/New Moon | Neap Tide = First/Third Quarter',
        'Arabian Sea > Bay of Bengal salinity due to Ganga–Brahmaputra freshwater dilution',
      ],
      memoryHook: 'G-B-H-M (Straits W→E: Gibraltar, Bab-el-Mandeb, Hormuz, Malacca) | Cold Current = West Coast Desert.',
      quickSelfCheck: {
        question: 'Which factor primarily causes subtropical western continental coasts (like Atacama and Namib) to stay hyper-arid despite bordering oceans?',
        options: [
          'Cold ocean currents flowing offshore chill lower air, suppressing evaporation and rainfall over land.',
          'Extreme warm equatorial currents trigger nonstop hurricanes year-round.',
          'Continental landmasses block all Trade Winds at 0° Equator.',
          'Spring tides drain coastal groundwater reserves every full moon.',
        ],
        correctIndex: 0,
        explanation: 'Offshore cold currents (Peru/Humboldt, Benguela) stabilize lower air masses and curb moisture uplift, turning adjacent western margins into deserts.',
      },
    },
  },
};

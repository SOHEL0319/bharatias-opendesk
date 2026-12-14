import { SubjectShortNotes } from '../types/curriculum';
import { DIAMOND_UNIT_SEEDS } from './tiers/diamondUnits';
import { GOLD_UNIT_SEEDS } from './tiers/goldUnits';
import { HEROIC_UNIT_SEEDS } from './tiers/heroicUnits';
import { PLATINUM_UNIT_SEEDS } from './tiers/platinumUnits';
import { materializeTierUnit } from './tiers/tierTypes';

const BASE_TOPIC_SHORT_NOTES: Record<string, SubjectShortNotes> = {
  // =========================================================================
  // 1. INDIAN POLITY (16 Units)
  // =========================================================================
  'Need for a Constitution, Coordination & Limits on Government Power': {
    plainEnglishSummary:
      'A constitution is the basic rulebook that lets millions of diverse citizens live together peacefully by establishing shared trust. It decides who holds authority to make laws and simultaneously puts strict legal fences around what that government can do to citizens. It also writes down a nation’s shared moral dreams, like justice and equality.',
    everydayAnalogy:
      'Think of a cricket tournament played by rival neighborhood teams: before the first ball is bowled, everyone agrees on one referee rulebook so neither the strongest captain nor the host can change the boundary rules mid-match.',
    crispRevisionBullets: [
      'First function: Provides basic rules allowing minimal coordination and mutual assurance among diverse social groups.',
      'Second function: Specifies who has decision-making authority (Parliament vs Executive) and how government is constituted.',
      'Third function: Sets clear limits on government power—most visibly via Fundamental Rights that no ordinary law may violate.',
      'Fourth function: Enables government to fulfill societal aspirations and create a just society (e.g., Directive Principles).',
      'Constitutionalism means limited, accountable government bound by higher law—not merely having a written document.',
      'Effectiveness depends on balanced institutional design so no single branch or group hijacks the system.',
    ],
    prelimsTrapNote:
      'UPSC often traps aspirants by saying "Having a written constitution guarantees Constitutionalism." In reality, authoritarian regimes can have written texts; only enforceable limits on power create true constitutionalism.',
    keyTermsGlossary: [
      { term: 'Constitutionalism', meaning: 'Principle that government authority is legally limited and accountable to higher law.' },
      { term: 'Coordination Function', meaning: 'Minimal binding rules enabling diverse groups to cooperate without coercion.' },
      { term: 'Substantive Limits', meaning: 'Protected citizen rights (Part III) that the legislature cannot arbitrarily breach.' },
    ],
  },
  'Cabinet Mission Plan (1946), Composition & Deliberations of Assembly': {
    plainEnglishSummary:
      'The Constituent Assembly of India was formed in 1946 under the British Cabinet Mission Plan to draft free India’s Constitution. Instead of direct adult-franchise voting, members were indirectly elected by provincial legislatures while princely states nominated their own seats. Inside the Assembly, leaders spent nearly three years debating every clause with extraordinary openness.',
    everydayAnalogy:
      'Picture drafting a housing society’s permanent charter: every wing sends delegates chosen by existing block committees, and a technical legal adviser (like B.N. Rau) prepares clean blueprints before the general body votes.',
    crispRevisionBullets: [
      'Cabinet Mission Plan (May 1946) fixed total Assembly strength at 389: 292 British India Provinces + 4 Chief Commissioner Provinces + 93 Princely States.',
      'Seats were allocated roughly in proportion to population (~1 seat per million persons) and divided across General, Muslim, and Sikh communities.',
      'Method of election: Indirect election by Provincial Legislative Assemblies using Single Transferable Vote (PR-STV).',
      'First sitting: December 9, 1946; Dr. Sachchidananda Sinha temporary President; Dr. Rajendra Prasad elected permanent President on Dec 11, 1946.',
      'Sir B.N. Rau served as Constitutional Adviser; Dr. B.R. Ambedkar chaired the 7-member Drafting Committee (appointed Aug 29, 1947).',
      'Principle of Deliberation: Decisions were refined through consensus across 11 sessions spanning 2 years, 11 months, and 18 days.',
    ],
    prelimsTrapNote:
      'Watch out for the trap: "Members of the Constituent Assembly were directly elected on universal adult franchise." Incorrect—they were indirectly elected by Provincial Assemblies (limited franchise under GoI Act 1935).',
    keyTermsGlossary: [
      { term: 'Cabinet Mission (1946)', meaning: 'Three-member British delegation (Pethick-Lawrence, Cripps, Alexander) framing Assembly rules.' },
      { term: 'B.N. Rau', meaning: 'Constitutional Adviser who prepared the initial Draft Constitution for the Drafting Committee.' },
      { term: 'PR-STV', meaning: 'Proportional Representation by Single Transferable Vote used by provincial MLAs to elect delegates.' },
    ],
  },
  'Objectives Resolution, Preamble & Institutional Balance': {
    plainEnglishSummary:
      'Moved by Jawaharlal Nehru in December 1946, the Objectives Resolution acted as India’s mission statement before a single article was written. That vision later became the Preamble, declaring India Sovereign, Democratic, Republic, and later Socialist and Secular. Alongside these values, the Constitution splits power across Parliament, Executive, and Courts so checks and balances hold.',
    everydayAnalogy:
      'Think of the Preamble as the architectural cover-note on a skyscraper blueprint—you cannot build rooms contrary to it, and if two floors disagree on safety, the Supreme Court checks the cover-note.',
    crispRevisionBullets: [
      'Objectives Resolution moved by Jawaharlal Nehru on December 13, 1946; adopted unanimously on January 22, 1947.',
      'Preamble adopts on November 26, 1949; Kesavananda Bharati (1973) held the Preamble is an integral part of the Constitution.',
      '42nd Constitutional Amendment (1976) inserted three words only once: "Socialist", "Secular", and "Integrity".',
      'Preamble is non-justiciable (neither a source of legislative power nor a prohibition), yet guides interpretation of ambiguous Articles.',
      'Institutional Balance: Parliamentary executive responsibility + Independent Judiciary + Independent ECI, CAG, UPSC.',
    ],
    prelimsTrapNote:
      'UPSC frequently flips dates and status: the 42nd Amendment added Socialist, Secular, and Integrity (NOT Democratic/Republic, which were original 1949 words), and the Preamble alone is NOT enforceable in court.',
    keyTermsGlossary: [
      { term: 'Objectives Resolution', meaning: '1946 philosophical charter moved by Nehru that evolved into the Preamble.' },
      { term: 'Republic', meaning: 'Head of State (President) is elected, not a hereditary monarch, and all public offices are open.' },
      { term: 'Non-Justiciable', meaning: 'Not independently enforceable by courts as a standalone right or prohibition.' },
    ],
  },
  'Borrowed Constitutional Provisions Adapted to Indian Diversity': {
    plainEnglishSummary:
      'India’s Constitution makers did not hesitate to borrow proven ideas from across the world, while adapting every feature to India’s vast diversity. Over half of its administrative machinery came straight from the Government of India Act, 1935. Around that backbone, they wove British parliamentary accountability, American Fundamental Rights, Irish DPSPs, and Canadian federal unity.',
    everydayAnalogy:
      'Designing India’s Constitution was like cooking an all-weather thali: using a strong indigenous base pot (GoI Act 1935) while carefully adapting proven spices—rights from the US, cabinet accountability from the UK, welfare goals from Ireland.',
    crispRevisionBullets: [
      'GoI Act 1935: Federal scheme, Office of Governor, Public Service Commissions, Judiciary structure, and Emergency administrative details.',
      'UK (British): Parliamentary government, Rule of Law, Single Citizenship, Cabinet system, Prerogative Writs, Legislative procedure.',
      'USA: Fundamental Rights (Part III), Judicial Review, Independence of Judiciary, Impeachment of President, Vice-President post.',
      'Ireland: Directive Principles of State Policy (Part IV), Presidential election method, Rajya Sabha nominations.',
      'Canada: Federation with a strong Centre, Residuary powers vested in Centre (Art. 248), Governor appointed by Centre.',
      'Australia (Concurrent List, Joint Sitting Art. 108), Weimar Germany (Suspension of FRs during Emergency), South Africa (Amendment procedure).',
    ],
    prelimsTrapNote:
      'Classic confusion pair: "Procedure Established by Law" (Art. 21 literal text) came from Japan (later expanded toward "Due Process" in Maneka Gandhi 1978), whereas Fundamental Rights & Judicial Review came from the USA.',
    keyTermsGlossary: [
      { term: 'Residuary Powers', meaning: 'Law-making authority on unlisted subjects, given to the Union under Article 248 (Canadian model).' },
      { term: 'Joint Sitting (Art. 108)', meaning: 'Mechanism borrowed from Australia to break deadlocks on ordinary/financial bills.' },
      { term: 'Rule of Law', meaning: 'A.V. Dicey concept (UK) ensuring equality before law and supremacy of regular law.' },
    ],
  },
  'Definition of State (Art. 12), Judicial Review (Art. 13) & Equality (Art. 14–18)': {
    plainEnglishSummary:
      'Before citizens can claim Fundamental Rights, Article 12 clarifies who they can claim them against—called "The State", covering Parliament, Ministries, States, Panchayats, and public-funded authorities. Article 13 acts as a legal shield by declaring any law violating Fundamental Rights void. Articles 14 to 18 guarantee equal protection, end untouchability, and abolish aristocratic titles.',
    everydayAnalogy:
      'Article 12 lists every umpire who must obey the rulebook, Article 13 automatically cancels any foul play made by them, and Articles 14–18 ensure every player enters the field with equal dignity regardless of caste or birth.',
    crispRevisionBullets: [
      'Article 12 "State": Union Government & Parliament + State Governments & Legislatures + Local Authorities (Panchayats/Municipalities) + Statutory/Other Authorities (ONGC, LIC, etc.).',
      'Article 13: Pre-constitutional & post-constitutional laws inconsistent with Part III are void; constitutional amendments under Art. 368 can be struck down ONLY if they violate Basic Structure.',
      'Article 14: "Equality before law" (UK, negative equality—no special privilege) + "Equal protection of laws" (USA, positive—likes treated alike, reasonable classification allowed).',
      'Article 15 & 16: Prohibit discrimination on religion, race, caste, sex, or place of birth; support EWS (103rd Amendment) & affirmative reservations.',
      'Article 17: Absolute abolition of Untouchability in any form (Protection of Civil Rights Act 1955).',
      'Article 18: Abolishes hereditary titles (except military/academic); National Awards (Bharat Ratna, Padma) are NOT banned titles (Balaji Raghavan 1996).',
    ],
    prelimsTrapNote:
      'Watch out: "Article 15 forbids discrimination ONLY on religion, race, caste, sex, or place of birth"—citizenship or residence alone is not listed under Art. 15, though Art. 16 includes "descent" and "residence" too!',
    keyTermsGlossary: [
      { term: 'Doctrine of Eclipse', meaning: 'Pre-Constitution law violating Part III is not erased—just shadowed until amended.' },
      { term: 'Reasonable Classification', meaning: 'Art. 14 permits treating groups differently if backed by intelligible differentia and rational nexus.' },
      { term: 'Art. 15(1) Protected Grounds', meaning: 'Five grounds only: Religion, Race, Caste, Sex, Place of Birth.' },
    ],
  },
  'Six Freedoms (Art. 19), Conviction Safeguards (Art. 20) & Life/Privacy (Art. 21)': {
    plainEnglishSummary:
      'Article 19 gives Indian citizens six core civil freedoms—including speech, peaceful assembly, forming associations, movement, residence, and occupation—each balanced by reasonable restrictions. Article 20 protects everyone against retroactive criminal penalties and forced self-incrimination. Article 21 is the heart of liberty: no person’s life, dignity, or privacy can be taken away except by a fair, just law.',
    everydayAnalogy:
      'Think of Article 19 as six essential citizen passes (available only to Indians) with sensible safety boundaries, while Articles 20 and 21 act like emergency hospital protection available to EVERY human being on Indian soil.',
    crispRevisionBullets: [
      'Article 19 covers ONLY citizens (not foreigners or corporations); originally 7 freedoms—Right to Property Art. 19(1)(f) moved to Art. 300A by 44th Amendment (1978).',
      'Cooperative Societies added to Art. 19(1)(c) by 97th Amendment (2011); internet access & peaceful bandh/protest interpretations subject to Art. 19(2) restrictions.',
      'Article 20 applies to citizens & foreigners: No ex-post-facto criminal law (civil/tax laws can be retroactive), No double jeopardy (judicial punishment only), No self-incrimination.',
      'Article 21: Maneka Gandhi (1978) expanded "Procedure Established by Law" into fair, just, and reasonable "Due Process"; Right to Privacy is a Fundamental Right (K.S. Puttaswamy 2017).',
      'Article 21A (86th Amendment, 2002): Free and compulsory education for children aged 6–14 years.',
      'Articles 20 and 21 CANNOT be suspended even during a National Emergency (44th Amendment, 1978).',
    ],
    prelimsTrapNote:
      'High-frequency trap: "Ex-post-facto prohibition under Article 20(1) bars retrospective tax laws." False! Art. 20(1) forbids ONLY retrospective criminal penalties and convictions, not civil or tax legislation.',
    keyTermsGlossary: [
      { term: 'Ex-Post-Facto Law', meaning: 'Criminal law imposing punishment retroactively for an act legal when committed (barred by Art. 20(1)).' },
      { term: 'Double Jeopardy', meaning: 'Being prosecuted and punished twice for the exact same offence before a court (Art. 20(2)).' },
      { term: 'Puttaswamy Verdict (2017)', meaning: 'Nine-judge SC ruling affirming Privacy as intrinsic to Life and Liberty under Art. 21.' },
    ],
  },
  'Preventive Detention (Art. 22), Exploitation (Art. 23–24) & Religious Freedom (Art. 25–28)': {
    plainEnglishSummary:
      'Article 22 sets strict safeguards upon arrest—such as 24-hour magistrate production—while tightly regulating preventive detention before an offence happens. Articles 23 and 24 outlaw human trafficking, forced unpaid labour (begar), and child labour under age 14 in factories/mines. Articles 25 to 28 establish India’s inclusive secularism, protecting both individual conscience and minority educational rights.',
    everydayAnalogy:
      'Article 22 ensures no police lockup holds someone silently without telling a judge within 24 hours; Articles 23–24 ban modern slavery and child labour; Articles 25–28 act like a neutral public square welcoming every faith equally.',
    crispRevisionBullets: [
      'Article 22 (Ordinary arrest): Right to know grounds, consult lawyer, and production before Magistrate within 24 hours (excluding travel time).',
      'Preventive Detention: Cannot exceed 3 months without Advisory Board approval (High Court judges); available to BOTH Parliament (national security) and States (public order).',
      'Article 23: Bans human trafficking and begar (forced labour); enforceable against BOTH State and private individuals; excludes compulsory military/social service without caste bias.',
      'Article 24: Prohibits employing children below 14 years in factories, mines, or hazardous occupations (strengthened by Child Labour Amendment 2016).',
      'Article 25: Freedom of conscience and right to profess, practice, and propagate religion—subject to public order, morality, and health (excludes forcible conversion).',
      'Article 27 vs 28: Art. 27 forbids taxes (NOT secular fees) promoting a particular religion; Art. 28 bars religious instruction in wholly State-funded institutions.',
    ],
    prelimsTrapNote:
      'Classic UPSC distinction: Under Article 27, the State CANNOT levy a "tax" specifically to fund one religion, but it CAN levy a "fee" (e.g., pilgrimage sanitation/crowd management charges) for secular services.',
    keyTermsGlossary: [
      { term: 'Begar', meaning: 'Compulsory unpaid or coerced labour explicitly prohibited under Article 23.' },
      { term: 'Preventive Detention', meaning: 'Detaining a person without trial to prevent an anticipated threat, capped at 3 months initially (Art. 22).' },
      { term: 'Essential Religious Practice', meaning: 'Judicial test determining which core rituals merit Article 25 protection over reform.' },
    ],
  },
  'Right to Constitutional Remedies: Five Writs (Art. 32 vs Art. 226)': {
    plainEnglishSummary:
      'Rights without a court remedy would be empty promises, so Dr. Ambedkar called Article 32 the "heart and soul of the Constitution". Citizens can move the Supreme Court directly under Article 32 for Fundamental Rights, or High Courts under Article 226 for BOTH Fundamental and ordinary legal rights. Five classic writs—Habeas Corpus, Mandamus, Prohibition, Certiorari, and Quo Warranto—keep officials lawful.',
    everydayAnalogy:
      'Article 32 is an exclusive emergency hotline directly to the Supreme Court only when a Fundamental Right is harmed; Article 226 is the High Court’s broader regional helpdesk handling both Fundamental Rights and ordinary statutory grievances.',
    crispRevisionBullets: [
      'Dr. B.R. Ambedkar called Article 32 the "very soul and heart of the Constitution"; Art. 32 is itself a Fundamental Right (SC cannot refuse), whereas Art. 226 is discretionary.',
      'Territorial & Scope Contrast: High Court writ jurisdiction (Art. 226) is WIDER in subject scope (FRs + Legal Rights) than SC (Art. 32, FRs only), though narrower geographically.',
      'Habeas Corpus ("To have the body of"): Guards against illegal detention; can be issued against BOTH State and private individuals.',
      'Mandamus ("We command"): Directs a public official/body to perform a mandatory public duty; CANNOT issue against private individuals, President, or Governors.',
      'Prohibition vs Certiorari: Both apply to judicial/quasi-judicial bodies—Prohibition forbids ongoing excess ("preventive"); Certiorari quashes an order already passed ("curative + preventive").',
      'Quo Warranto ("By what authority"): Challenges illegal usurpation of a substantive public office; any interested citizen (not only aggrieved person) can seek it.',
    ],
    prelimsTrapNote:
      'Repeated UPSC trap: "The Supreme Court has wider writ jurisdiction than High Courts." False! High Courts under Art. 226 can issue writs for ANY legal right as well as Fundamental Rights; SC under Art. 32 acts ONLY for Fundamental Rights.',
    keyTermsGlossary: [
      { term: 'Habeas Corpus', meaning: 'Writ ordering production of a detained person to test legality of confinement.' },
      { term: 'Certiorari', meaning: 'Writ quashing an order passed without jurisdiction or against natural justice.' },
      { term: 'Quo Warranto', meaning: 'Writ inquiring into the legal title of a holder of a permanent public office.' },
    ],
  },
  'Directive Principles of State Policy (Part IV), Fundamental Duties (Art. 51A) & FR–DPSP Balance': {
    plainEnglishSummary:
      'While Fundamental Rights protect what the State cannot do to you, Directive Principles (Articles 36–51) guide what every government ought to build—living wages, uniform civil code, panchayats, and environmental protection. Added in 1976 via the Swaran Singh Committee, Fundamental Duties (Art. 51A) remind citizens of civic responsibility. Courts treat Rights and DPSPs like two wheels of the same chariot.',
    everydayAnalogy:
      'Fundamental Rights are the traffic brakes preventing reckless driving by the State; Directive Principles are the GPS destination telling governments where social welfare must travel.',
    crispRevisionBullets: [
      'Part IV (Art. 36–51): Non-justiciable yet "fundamental in the governance of the country" (Art. 37); classified intellectually into Socialist, Gandhian, and Liberal-Intellectual.',
      'Key Articles: Art. 39A (Free Legal Aid, 42nd Amend), Art. 40 (Village Panchayats), Art. 44 (Uniform Civil Code), Art. 48A (Environment, 42nd Amend), Art. 50 (Separate Judiciary from Executive), Art. 51 (International Peace).',
      '42nd Amendment (1976): Added Art. 39(f), 39A, 43A, 48A; 44th added Art. 38(2); 86th modified Art. 45 (0–6 yrs ECCE); 97th added Art. 43B (Cooperatives).',
      'Minerva Mills (1980): Constitution rests on bedrock harmony and balance between Part III (FRs) and Part IV (DPSPs)—neither can destroy the other.',
      'Part IVA (Art. 51A): 10 Fundamental Duties inserted by 42nd Amendment (1976, Swaran Singh Committee, USSR model); 11th Duty (6–14 yr schooling) added by 86th Amendment (2002).',
    ],
    prelimsTrapNote:
      'Careful on 11th Fundamental Duty vs Right: Article 21A grants free education as a child’s right, whereas Article 51A(k) places a Fundamental Duty upon PARENTS/GUARDIANS (not the State) to provide educational opportunities (6–14 yrs).',
    keyTermsGlossary: [
      { term: 'Art. 39A', meaning: 'Equal justice and free legal aid to the poor (42nd Constitutional Amendment, 1976).' },
      { term: 'Minerva Mills (1980)', meaning: 'SC judgement cementing FR–DPSP balance as part of the Basic Structure.' },
      { term: 'Swaran Singh Committee', meaning: '1976 panel whose recommendations led to Part IVA Fundamental Duties.' },
    ],
  },
  'FPTP vs Proportional Representation, Reserved Constituencies & ECI (Art. 324)': {
    plainEnglishSummary:
      'India uses the simple "First-Past-the-Post" (FPTP) system for Lok Sabha and Vidhan Sabha elections, where the candidate with the highest local vote wins—creating stable single-constituency links. Conversely, the President, Vice-President, and Rajya Sabha use Proportional Representation so minorities and states are fairly balanced. Under Article 324, an independent Election Commission safeguards free and fair polls.',
    everydayAnalogy:
      'FPTP is a 100-metre sprint: whoever crosses the tape first wins, even without 50%+1 votes. Proportional Representation (PR) is sharing pizza slices in exact proportion to votes won.',
    crispRevisionBullets: [
      'FPTP (Lok Sabha & State Assemblies): Plurality winner per territorial constituency; favors stable governments and voter–MP accountability.',
      'PR-STV (Rajya Sabha, State Legislative Councils, President, Vice-President): Prevents waste of votes across proportional quotas.',
      'Reserved Constituencies (Art. 330 & 332): Seats reserved for SCs/STs in Lok Sabha & Assemblies, decided by an independent Delimitation Commission (Art. 82); separate electorates rejected.',
      '61st Constitutional Amendment (1988, effective 1989): Lowered voting age from 21 to 18 years (Art. 326).',
      'Article 324 ECI: Chief Election Commissioner holds security of tenure matching Supreme Court Judges; ECs (since Anoop Baranwal Mar 2023 interim panel [PM + LoP + CJI] replaced by CEC & Other ECs Act 2023 Sec. 7) appointed on Selection Committee advice (PM + LoP Lok Sabha + Union Cabinet Minister; constitutional challenge pending before 5-judge SC Constitution Bench).',
      'Law Commission Report 255: Recommended state funding exploration, paid-news criminalization, and independent Secretariat for ECI.',
    ],
    prelimsTrapNote:
      'Do NOT confuse separate electorates with reserved constituencies: in reserved constituencies ALL voters in that constituency vote together; only the candidate must belong to SC/ST.',
    keyTermsGlossary: [
      { term: 'FPTP', meaning: 'Single-member constituency system where the candidate with the most votes wins regardless of 50% share.' },
      { term: 'Delimitation Commission', meaning: 'Statutory body redrawing constituency boundaries after census; its orders cannot be challenged in court.' },
      { term: 'Art. 324', meaning: 'Vests superintendence, direction, and control of Parliament/State/Presidential polls in ECI.' },
    ],
  },
  'Union Executive: President Election (Art. 54), Veto & Ordinance Power (Art. 123)': {
    plainEnglishSummary:
      'The President of India is the constitutional Head of State elected indirectly by an Electoral College of elected MPs and MLAs so the office represents both Centre and States. Normally bound by the Council of Ministers’ aid and advice (Art. 74), the President exercises key powers over bills (Veto), recess law-making (Ordinance Art. 123), and mercy petitions (Art. 72).',
    everydayAnalogy:
      'If the Prime Minister and Cabinet drive the policy vehicle, the President is the constitutional custodian holding the ignition key—ensuring emergency ordinances and final bill assents follow constitutional procedure.',
    crispRevisionBullets: [
      'Article 54 Electoral College: ONLY elected MPs (LS + RS) + elected MLAs of States + elected MLAs of NCT Delhi & UT Puducherry (70th Amendment 1992); Nominated members & MLCs DO NOT vote. Note: J&K UT MLAs require formal Art. 54 constitutional amendment (132nd Amendment Bill, 2026) with State ratification under Art. 368.',
      'Article 61 Impeachment: For "violation of the Constitution"; can start in EITHER House (1/4th notice + 2/3rd TOTAL membership of each House); here Nominated MPs DO participate, MLAs DO NOT.',
      'Veto Powers (Art. 111): Absolute Veto, Suspensive Veto (cannot be used on Money Bills!), and Pocket Veto (no constitutional time limit—unlike US 10 days).',
      'Constitutional Amendment Bills: Under 24th Amendment (1971), President MUST give assent—NO veto allowed.',
      'Article 123 Ordinance: Issued ONLY when EITHER/BOTH Houses are not in session; maximum life 6 months + 6 weeks; co-extensive with Parliament’s legislative competence (D.C. Wadhwa 1986 forbids re-promulgation).',
      'Article 72 Pardoning Power: Covers Court-Martial & death sentences (unlike Governor Art. 161, who cannot pardon death sentences or court-martial).',
    ],
    prelimsTrapNote:
      'Favorite UPSC contrast: Nominated MPs DO NOT vote in Presidential election (Art. 54), YET they DO vote in Presidential impeachment (Art. 61) AND in Vice-Presidential elections (Art. 66)!',
    keyTermsGlossary: [
      { term: 'Suspensive Veto', meaning: 'Returning an ordinary bill for reconsideration; overridden if Parliament re-passes by simple majority.' },
      { term: 'Art. 123 Ordinance', meaning: 'Temporary law issued during parliamentary recess; expires 6 weeks after Parliament reassembles.' },
      { term: 'Pocket Veto', meaning: 'Indefinite withholding of assent by keeping a bill pending without signing or returning it.' },
    ],
  },
  'Prime Minister, Council of Ministers (Art. 74–75) & Union–State Legislature': {
    plainEnglishSummary:
      'While the President is nominal head, real executive power belongs to the Prime Minister and Council of Ministers, who stay in office only while commanding a Lok Sabha majority. Article 75 enforces Collective Responsibility—ministers swim or sink together—and caps Council strength at 15% of Lok Sabha. Parliament’s two Houses share ordinary legislative duties, while Rajya Sabha holds unique federal powers.',
    everydayAnalogy:
      'Cabinet governance works like a ship’s bridge: the Prime Minister is the captain chosen by the Lok Sabha crew, ministers collectively stand behind every course set, and if Lok Sabha passes No-Confidence, the entire team resigns together.',
    crispRevisionBullets: [
      'Article 74: Council of Ministers headed by PM aids & advises President; 44th Amendment lets President send advice back ONCE for reconsideration.',
      'Article 75(3): Council of Ministers is collectively responsible specifically to the LOK SABHA (not Rajya Sabha or Parliament jointly).',
      '91st Constitutional Amendment (2003): Total Council strength (including PM) cannot exceed 15% of total strength of Lok Sabha (Art. 75(1A)).',
      'A non-MP can serve as Minister/PM for up to 6 consecutive months before winning a seat in either House (Art. 75(5)).',
      'Special Rajya Sabha Powers: Art. 249 (authorize Parliament to legislate on State List for 1 year by 2/3rd present & voting) and Art. 312 (create new All-India Services).',
      'No-Confidence Motion: Needs 50 MPs’ support in Lok Sabha ONLY; does NOT require stating specific reasons.',
    ],
    prelimsTrapNote:
      'Watch this wording carefully: "Council of Ministers is collectively responsible to Parliament." Incorrect! Under Article 75(3), it is collectively responsible strictly to the House of the People (Lok Sabha).',
    keyTermsGlossary: [
      { term: 'Collective Responsibility', meaning: 'All ministers publicly back Cabinet decisions and resign together upon Lok Sabha defeat.' },
      { term: 'Article 249', meaning: 'Rajya Sabha 2/3rd resolution empowering Parliament to make temporary laws on a State List entry.' },
      { term: 'Article 312', meaning: 'Rajya Sabha 2/3rd resolution enabling creation of a new All-India Service.' },
    ],
  },
  'Money Bills (Art. 110), Joint Sitting (Art. 108), Committees & Anti-Defection (10th Sch.)': {
    plainEnglishSummary:
      'Money Bills deal strictly with taxation, government borrowing, and Consolidated Fund spending, and can ONLY start in Lok Sabha after Speaker certification. Because Lok Sabha directly represents taxpayers, Rajya Sabha cannot amend or reject a Money Bill—and no Joint Sitting can be called for it. Parliamentary Committees audit spending calmly, while the Tenth Schedule penalizes floor-crossing.',
    everydayAnalogy:
      'Money Bills act like the household wallet controlled by the directly elected House; if there’s a dispute over an ordinary rulebook, both Houses meet in a Joint Sitting (Art. 108), but the purse strings never go to Joint Sitting.',
    crispRevisionBullets: [
      'Article 110 Money Bill: Introduced ONLY in Lok Sabha with prior Presidential recommendation; Speaker’s certification is final (subject to judicial review against blatant fraud).',
      'Rajya Sabha can hold a Money Bill for at most 14 days and only suggest recommendations (Lok Sabha may reject all).',
      'Article 108 Joint Sitting: Applies ONLY to Ordinary Bills and Financial Bills (not Money Bills, not Constitutional Amendment Bills Art. 368); presided over by Lok Sabha Speaker (never RS Chairman).',
      'Financial Committees: Public Accounts Committee (22 members: 15 LS + 7 RS, Chairman traditionally from Opposition) and Estimates Committee (30 members—ALL from Lok Sabha!).',
      'Tenth Schedule (52nd Amendment 1985; Kihoto Hollohan 1992): Voluntarily giving up party membership OR voting against whip invites disqualification decided by Presiding Officer (subject to judicial review).',
      '91st Amendment (2003): Deleted the 1/3rd "split" protection; only 2/3rd merger with another party is protected.',
    ],
    prelimsTrapNote:
      'Multiple traps here: (1) Estimates Committee has ZERO Rajya Sabha members (30 LS only); (2) Vice-President (RS Chairman) NEVER presides over a Joint Sitting under Art. 108; (3) No Joint Sitting exists for Art. 368 Amendments.',
    keyTermsGlossary: [
      { term: 'Article 110 Money Bill', meaning: 'Bill dealing solely with tax, borrowing, or Consolidated Fund items; Lok Sabha dominates.' },
      { term: 'Estimates Committee', meaning: 'Largest financial committee (30 Lok Sabha MPs only) suggesting budget economies.' },
      { term: 'Tenth Schedule', meaning: 'Anti-Defection provisions enacted by 52nd Amendment (1985), tightened by 91st Amendment.' },
    ],
  },
  'Integrated Judiciary, Collegium, SC Jurisdictions (Art. 131, 136, 143) & PIL': {
    plainEnglishSummary:
      'Unlike the USA where state and federal courts run separate tracks, India has a single integrated judicial pyramid with the Supreme Court at the apex enforcing both Union and State laws. Judges are appointed via the Collegium system upheld in the Judges Cases. Beyond Fundamental Rights, the Supreme Court settles Centre–State disputes (Art. 131), hears Special Leave Appeals (Art. 136), and advises the President (Art. 143).',
    everydayAnalogy:
      'Think of India’s courts as one connected corporate escalation ladder: District Court → High Court → Supreme Court—unlike two separate parallel companies.',
    crispRevisionBullets: [
      'Single Integrated Judiciary: Topped by SC (est. Jan 28, 1950); High Courts supervise subordinate courts under Art. 227.',
      'Collegium Evolution: Three Judges Cases (1981, 1993, 1998) vested primacy in CJI + 4 senior SC judges; 99th Amendment (NJAC) struck down in Fourth Judges Case (2015).',
      'Article 131 Original Exclusive Jurisdiction: Federal disputes ONLY (Centre vs State, or State vs State); excludes private citizens, pre-Constitution treaties, and inter-state water disputes (Art. 262).',
      'Article 136 Special Leave Petition (SLP): Discretionary appellate power against any court/tribunal judgment across India (except Armed Forces Tribunals/military courts).',
      'Article 143 Advisory Jurisdiction: President seeks SC opinion—optional to answer on general public law, MANDATORY to answer on pre-Constitution treaty disputes; opinion is NOT binding.',
      'Public Interest Litigation (PIL): Pioneered by Justice P.N. Bhagwati & V.R. Krishna Iyer relaxing strict locus standi for disadvantaged citizens.',
    ],
    prelimsTrapNote:
      'Watch out on Article 131: Inter-State River Water Disputes CANNOT go to the Supreme Court under Art. 131 Original Jurisdiction—Parliament bars it via Art. 262 & Inter-State River Water Disputes Act.',
    keyTermsGlossary: [
      { term: 'Article 131', meaning: 'Exclusive original jurisdiction of Supreme Court over federal Centre–State legal disputes.' },
      { term: 'Article 136 (SLP)', meaning: 'Discretionary power to grant appeal against almost any court or tribunal order in India.' },
      { term: 'Locus Standi', meaning: 'Traditional requirement that only the directly harmed person may approach a court (relaxed in PIL).' },
    ],
  },
  'Federalism, 7th Schedule, Inter-State Council (Art. 263), Sarkaria/Punchhi & Art. 356': {
    plainEnglishSummary:
      'India’s Constitution creates a "cooperative federation with a strong unitary tilt", dividing subjects across the Union, State, and Concurrent Lists in the Seventh Schedule. To resolve tensions peacefully, Article 263 establishes the Inter-State Council headed by the Prime Minister. Since S.R. Bommai (1994), President’s Rule (Art. 356) is strictly policeable by judicial review.',
    everydayAnalogy:
      'Federalism under the Seventh Schedule is a shared family budget: Defence/Railways sit exclusively with the Union, Police/Agriculture with States, and Education/Forests on the joint Concurrent desk—with Union winning if laws clash.',
    crispRevisionBullets: [
      'Seventh Schedule (Art. 246): Originally 97 Union / 66 State / 47 Concurrent → Currently active working entries ~98 Union, 59 State, and 52 Concurrent (post-42nd & 101st GST Amendments omitting Union 92/92C & State 52/55).',
      '42nd Amendment (1976) shifted 5 State subjects to Concurrent List: Education, Forests, Weights & Measures, Protection of Wild Animals/Birds, Administration of Justice.',
      'Article 248: Residuary powers belong exclusively to Parliament; if Union & State laws conflict on Concurrent List, Union law prevails unless State law got Presidential assent (Art. 254).',
      'Article 263 Inter-State Council: Established permanently in 1990 on Sarkaria Commission recommendation; chaired by Prime Minister (all State CMs + 6 Union Ministers).',
      'Article 356 (President’s Rule): Must be approved by BOTH Houses within 2 months (simple majority), max 3 years (with strict conditions beyond 1 yr); S.R. Bommai (1994) made Presidential satisfaction justiciable.',
      'Fifth Schedule (10 States Tribal Welfare / Tribes Advisory Council) vs Sixth Schedule (Assam, Meghalaya, Tripura, Mizoram Autonomous District Councils).',
    ],
    prelimsTrapNote:
      'Always verify the Sixth Schedule four states ("AMTM"): Assam, Meghalaya, Tripura, Mizoram—UPSC routinely slips in Manipur, Arunachal Pradesh, or Nagaland as traps!',
    keyTermsGlossary: [
      { term: 'Art. 263 Inter-State Council', meaning: 'Constitutional forum for Centre–State policy coordination, set up in 1990 per Sarkaria panel.' },
      { term: 'S.R. Bommai (1994)', meaning: 'Landmark 9-judge verdict curbing misuse of Art. 356 and upholding Secularism & Federalism.' },
      { term: 'Sixth Schedule', meaning: 'Special autonomous tribal district administration strictly for Assam, Meghalaya, Tripura, and Mizoram.' },
    ],
  },
  'Local Governance: 73rd & 74th Amendments, Gram Sabha, PESA 1996 & 3Fs': {
    plainEnglishSummary:
      'Before 1992, local village and city elections were irregular and starved of funds. The 73rd (Panchayats, Part IX) and 74th (Municipalities, Part IXA) Amendments made three-tier rural and urban self-government mandatory every 5 years, reserving at least one-third seats for women. PESA (1996) extends Gram Sabha consent rights to Fifth Schedule tribal areas, though devolution of Funds, Functions, and Functionaries (3Fs) remains uneven.',
    everydayAnalogy:
      'The 73rd/74th Amendments gave every village and town its own constitutionally guaranteed local government board—though many States still keep the cheque-book and staff keys ("3Fs") locked in the State capital.',
    crispRevisionBullets: [
      '73rd Amendment (1992, effective April 24, 1993): Added Part IX (Art. 243–243O) & 11th Schedule (29 subjects); 74th added Part IXA & 12th Schedule (18 subjects).',
      'Compulsory 73rd Rules: Gram Sabha, 3-tier system (skipped ONLY at intermediate level if population < 20 lakh), direct election at all seats, 5-year term (6-month re-election if dissolved), minimum age 21 years to contest (Art. 243F(1)(a) proviso), ≥1/3rd Women & SC/ST reservation, SEC & SFC every 5 years.',
      'Voluntary 73rd Rules: OBC reservation, MLA/MP representation, financial taxation powers, and pace of 11th Schedule functional devolution.',
      'State Finance Commission (Art. 243I) & State Election Commission (Art. 243K): Conducts local elections (ECI does NOT conduct Panchayat polls!).',
      'PESA Act (1996): Extends Part IX to Fifth Schedule areas; empowers Gram Sabha over Minor Forest Produce, minor minerals, land alienation, and money-lending.',
      '2nd ARC 6th Report: Highlighted "3Fs" gap—Functions, Funds, and Functionaries must move together.',
    ],
    prelimsTrapNote:
      'Two classic traps: (1) Elections to Panchayats/Municipalities are conducted by the STATE Election Commission (Art. 243K), NOT ECI! (2) Minimum age to contest Panchayat polls is 21 years (NOT 25).',
    keyTermsGlossary: [
      { term: 'Gram Sabha', meaning: 'Body of all registered adult voters in a village panchayat area (Art. 243A).' },
      { term: 'PESA Act 1996', meaning: 'Law extending self-rule with strong tribal Gram Sabha powers across Fifth Schedule areas.' },
      { term: '3Fs Devolution', meaning: 'Simultaneous transfer of Functions, Funds, and Functionaries to local bodies.' },
    ],
  },

  // =========================================================================
  // 2. HISTORY & CULTURE (10 Units)
  // =========================================================================
  'IVC Extent, Mature Harappan Agriculture & Craft Standardization': {
    plainEnglishSummary:
      'The Indus Valley (Harappan) Civilization (~2600–1900 BCE) was South Asia’s first urban civilization, famous for gridded brick streets and covered house drains. Farmers grew wheat, barley, lentils, and cotton, using ploughed fields found at Kalibangan and canals at Shortughai. Every city enforced standard burnt-brick ratios (1:2:4) and binary stone weights—showing remarkable civic organization without giant royal tombs.',
    everydayAnalogy:
      'Imagine discovering that 4,500 years ago, towns from Gujarat to Haryana used identical LEGO brick ratios, covered neighborhood sewer drains, and identical weight stones at markets—long before smartphones or modern municipalities.',
    crispRevisionBullets: [
      'Extent: Manda (J&K, North) to Daimabad (Maharashtra, South); Sutkagendor (Makran, West) to Alamgirpur (UP, East).',
      'Agricultural evidence: Ploughed field with twin furrow sets at Kalibangan (Rajasthan); terracotta plough models at Banawali (Haryana) & Cholistan; canal traces at Shortughai (Afghanistan).',
      'Urban Planning (Mohenjo-daro): Divided into smaller elevated Citadel (Great Bath, Granary) and larger walled Lower Town with 90-degree streets and gypsum-sealed drains.',
      'Craft & Trade Centers: Chanhudaro specialized in bead-making (carnelian) & shell cutting; Nageshwar & Balakot focused on shell bangles.',
      'Standardization: Burnt bricks had fixed 1 : 2 : 4 (H:W:L) ratio; cubical chert weights rose in binary progression (1, 2, 4, 8... up to 12,800).',
      'Script: Pictographic boustrophedon (right-to-left then left-to-right), ~375–400 signs, remains UNDECIPHERED.',
    ],
    prelimsTrapNote:
      'Iron was completely UNKNOWN to the Indus Valley Civilization (it was a Bronze Age / Chalcolithic urban culture—copper + tin). Also, horse evidence is absent/debated in mainstream Mature Harappan layers.',
    keyTermsGlossary: [
      { term: 'Chert Weights', meaning: 'Cubical stone weights standardized in binary series across all Harappan markets.' },
      { term: 'Kalibangan', meaning: 'Harappan site in Rajasthan famous for its pre-Harappan ploughed field and fire altars.' },
      { term: 'Shortughai', meaning: 'Far-northern Harappan trading outpost in Afghanistan with traces of irrigation canals.' },
    ],
  },
  'IVC Dockyard (Lothal), Dholavira Reservoirs, Trade (Meluhha) & Decline': {
    plainEnglishSummary:
      'Harappan cities were active partners in ancient global trade, sailing from the brick dockyard at Lothal (Gujarat) to Mesopotamia, where texts referred to the Harappan region as "Meluhha". In arid Rann of Kutch, Dholavira engineers built a three-tier town wrapped around massive stone water reservoirs. Around 1900 BCE, river shifts, monsoon weakening, and trade collapse transformed cities back into rural settlements.',
    everydayAnalogy:
      'Think of Dholavira as an ancient desert rainwater-harvesting smart city and Lothal as an ancient container port shipping carnelian beads and ivory to Iraq in exchange for copper and silver.',
    crispRevisionBullets: [
      'Lothal (Bhogava river, Gujarat): World’s earliest known brick-built tidal dockyard with sluice gate; bead factory & rice husk traces.',
      'Dholavira (Khadir Bet, Kutch, UNESCO site): Unique 3-division town (Citadel, Middle Town, Lower Town) + gigantic stone rainwater reservoirs + 10-sign signboard.',
      'Art & Seals: Steatite Pashupati/unicorn seals (used for parcel authentication); Bronze "Dancing Girl" (lost-wax / cire-perdue technique) & Steatite "Priest-King" at Mohenjo-daro.',
      'Mesopotamian Records: Mention "Meluhha" (Harappa) trading carnelian, lapis lazuli, copper, and wood via intermediate hubs Dilmun (Bahrain) & Magan (Oman).',
      'Decline (Post-1900 BCE): No single Aryan invasion proves out; mainstream causes include climate desiccation, Ghaggar-Hakra drying, Indus floods, and trade disruption.',
    ],
    prelimsTrapNote:
      'Spot the layout exception: Most Harappan cities had TWO divisions (Citadel + Lower Town), whereas DHOLAVIRA had THREE divisions (Citadel, Middle Town, Lower Town) and used dressed sandstone extensively alongside mudbrick.',
    keyTermsGlossary: [
      { term: 'Meluhha', meaning: 'Mesopotamian cuneiform name referring to the Harappan trading land.' },
      { term: 'Cire-Perdue', meaning: 'Lost-wax bronze casting method used for the famous Mohenjo-daro Dancing Girl.' },
      { term: 'Dholavira', meaning: 'UNESCO site in Gujarat noted for stone water reservoirs and three-tier city layout.' },
    ],
  },
  'Rig Vedic Pastoral Assemblies (Sabha/Samiti) vs Later Vedic Agrarian Shift': {
    plainEnglishSummary:
      'Early Rig Vedic society (c. 1500–1000 BCE) lived mainly in the Sapta-Sindhu region as semi-nomadic cattle-herders, where the chief (Rajan) consulted tribal assemblies like Sabha and Samiti, and women attended public gatherings. After 1000 BCE, iron axes cleared Gangetic forests, shifting people into settled farming villages, rigid birth-based varna, hereditary kingship, and expensive rituals—which soon sparked protests from Jainism and Buddhism.',
    everydayAnalogy:
      'Early Vedic life resembled a mobile pastoral camp electing a tribal chief for cattle protection; Later Vedic life turned into fixed farmland kingdoms with permanent tax collectors and strict social hierarchies.',
    crispRevisionBullets: [
      'Rig Veda (10 Mandalas): Region centered on Sapta-Sindhu; cattle (Gavishti = war for cows) was primary wealth; voluntary tribute was Bali (not forced tax yet).',
      'Early Assemblies: Vidatha (oldest, religious/redistributive), Sabha (council of elders), Samiti (general tribal assembly electing Rajan); women participated in Sabha/Vidatha.',
      'Later Vedic Shift (~1000–600 BCE): Moved eastward to Ganga-Yamuna Doab (Kuru-Panchala) aided by Iron (Shyama/Krishna Ayas) and Painted Grey Ware (PGW) pottery.',
      'Polity & Society Shift: Bali became mandatory tax; hereditary monarchy grew; women lost assembly participation; Varna shifted from occupation-flexible to birth-determined.',
      'Six Vedangas & Upanishads: Upanishads (philosophical climax of Vedas) shifted focus from bloody external yajnas toward Atman–Brahman knowledge.',
    ],
    prelimsTrapNote:
      'Classic chronology distinction: Iron (Krishna Ayas) and Painted Grey Ware (PGW) belong to the LATER Vedic age (c. 1000–600 BCE)—NOT the Rig Vedic age (Copper/Bronze, OCP/early cattle pastoralism).',
    keyTermsGlossary: [
      { term: 'Gavishti', meaning: 'Rig Vedic term meaning literally "search for cows"—synonymous with tribal battle.' },
      { term: 'Sabha & Samiti', meaning: 'Vedic popular assemblies checking the Rajan’s authority; called "twin daughters of Prajapati" in Atharvaveda.' },
      { term: 'Painted Grey Ware', meaning: 'Distinctive fine grey ceramic culture linked archaeologically with Later Vedic Ganga settlements.' },
    ],
  },
  'Jainism (Anekantavada, Syadvada) & Buddhism (4 Noble Truths, Councils, Stupas)': {
    plainEnglishSummary:
      'In the 6th century BCE, Mahavira and Gautama Buddha challenged rigid birth-based caste rules and animal sacrifices using people’s spoken Prakrits and Pali. Jainism taught strict non-violence (Ahimsa) and many-sided truth (Anekantavada), holding that even rocks possess souls. Buddhism offered the Middle Path through Four Noble Truths and the Eightfold Path, blossoming into great stupas and universities across Asia.',
    everydayAnalogy:
      'Anekantavada is like six blindfolded people touching different parts of an elephant—no single angle owns the whole truth. Buddha’s Middle Path is tuning a sitar string: neither snapped tight (extreme starvation) nor slack (luxury).',
    crispRevisionBullets: [
      'Jainism: 24 Tirthankaras (1st Rishabhanatha, 23rd Parshvanatha, 24th Vardhamana Mahavira); rejects Vedas; accepts soul (Jiva) even in inanimate matter.',
      'Jain Philosophy: 5 Mahavratas (Ahimsa, Satya, Asteya, Aparigraha + Brahmacharya added by Mahavira); Anekantavada (non-absolutism) & Syadvada (conditional truth).',
      'Jain Sects: Digambara (sky-clad, Bhadrabahu) vs Svetambara (white-clad, Sthulabhadra, Valabhi council canon).',
      'Buddhism Core: Four Noble Truths (Dukkha, Samudaya, Nirodha, Magga) & Noble Eightfold Path; rejects BOTH eternal soul (Atman -> Anatta) and permanent creator God.',
      'Four Buddhist Councils: 1st Rajagriha (Ajatashatru/Mahakassapa), 2nd Vaishali (Kalashoka), 3rd Pataliputra (Ashoka/Moggaliputta Tissa—Abhidhamma), 4th Kashmir (Kanishka—Hinayana/Mahayana split).',
      'Hinayana (symbolic worship—Bodhi tree, wheel, stupa; individual Nirvana) vs Mahayana (Bodhisattva compassion; idol worship; Sanskrit).',
    ],
    prelimsTrapNote:
      'Doctrinal trap: BOTH Jainism and Buddhism reject the authority of the Vedas, YET Jainism believes in an eternal conscious Soul (Jiva) in all beings, whereas Buddhism teaches Anatta (No-Self/No-Soul) alongside Karma & Rebirth!',
    keyTermsGlossary: [
      { term: 'Anekantavada', meaning: 'Jain doctrine of many-sidedness asserting reality has infinite viewpoints.' },
      { term: 'Bodhisattva', meaning: 'Mahayana ideal of an enlightened being delaying final Nirvana to help liberate all sentient beings.' },
      { term: 'Chaitya vs Vihara', meaning: 'Chaitya is a Buddhist prayer/worship hall containing a stupa; Vihara is a residential monastery.' },
    ],
  },
  "16 Mahajanapadas, Magadha Ascendancy & Ashoka's Edicts (Prakrit/Brahmi)": {
    plainEnglishSummary:
      'By 600 BCE, sixteen powerful kingdoms and republics—called Mahajanapadas—emerged across North India, with Magadha winning supremacy thanks to fertile Ganga soil, rich Jharkhand iron mines, war elephants, and ambitious kings like Bimbisara and Ajatashatru. Later, Chandragupta Maurya founded India’s first subcontinental empire, and his grandson Ashoka carved ethical messages (Dhamma) onto pillars and rocks in simple Prakrit so ordinary people could read them.',
    everydayAnalogy:
      'Think of Magadha as winning an early industrial race: owning iron tool factories, cheap river highways, and elephant tanks, while Ashoka’s Edicts worked like public digital noticeboards speaking local languages instead of elite court jargon.',
    crispRevisionBullets: [
      '16 Mahajanapadas (Anguttara Nikaya): Monarchies (Magadha, Kosala, Vatsa, Avanti) vs Gana-Sanghas/oligarchic republics (Vajji at Vaishali, Malla).',
      'Magadha Advantage: Fertile alluvium, Rajgir/Singhbhum iron ore, river-fortress Pataliputra, forested elephants, and capable rulers (Haryanka → Shishunaga → Nanda).',
      'Mauryan Sources: Kautilya’s Arthashastra (statecraft/Saptanga), Megasthenes’ Indica (pataliputra 6 municipal committees of 5), Vishakhadatta’s Mudrarakshasa.',
      'Ashoka’s Dhamma: Civic ethic of tolerance, parental respect, non-violence, and Rajukas welfare—NOT sectarian conversion to Buddhism.',
      'Edict Scripts & Languages: Mostly Prakrit in Brahmi script; NW sites (Shahbazgarhi, Mansehra) in Kharosthi script (right-to-left); Kandahar bilingual Greek/Aramaic.',
      'Key Edicts: Major Rock Edict XIII (Kalinga War remorse); Maski & Gujarra name "Ashoka" explicitly; Rummindei Pillar records Lumbini tax cut; Brahmi deciphered by James Prinsep (1837).',
    ],
    prelimsTrapNote:
      'Repeated UPSC check: NOT ALL Ashokan edicts use Brahmi script—Shahbazgarhi & Mansehra (Pakistan) are in KHAROSTHI, and Kandahar (Afghanistan) uses Greek & Aramaic!',
    keyTermsGlossary: [
      { term: 'Gana-Sangha', meaning: 'Non-monarchical oligarchic clan assembly (e.g., Vajjis, Shakyas) deciding policy by council.' },
      { term: 'Kharosthi Script', meaning: 'Right-to-left script used in Ashoka’s northwestern edicts (Shahbazgarhi & Mansehra).' },
      { term: 'Dhamma-Mahamattas', meaning: 'Special welfare officers appointed by Ashoka (Rock Edict V) to promote Dhamma across communities.' },
    ],
  },
  'Gupta Golden Age (Mehrauli Pillar), Sangam Muvendar & Maritime Ports': {
    plainEnglishSummary:
      'In the Deep South, three Tamil crowned kingdoms (Muvendar—Cheras, Cholas, Pandyas) prospered through booming Roman spice and gem trade recorded in Sangam poems and Greek sailing guides like the Periplus. In the North, the Guptas (c. 319–550 CE) presided over brilliant achievements in Aryabhata’s astronomy, Kalidasa’s Sanskrit drama, rust-resistant Mehrauli iron metallurgy, and the earliest structural stone temples.',
    everydayAnalogy:
      'Think of Sangam South India as an ancient maritime export corridor full of Roman gold coins, while the Gupta North resembled an academic Renaissance hub producing timeless literature, decimal maths, and steel engineering.',
    crispRevisionBullets: [
      'Sangam Age Muvendar: Cheras (Karur/Muziris port—pepper), Cholas (Uraiyur/Puhar/Kaveripattinam port—cotton), Pandyas (Madurai/Korkai port—pearls).',
      'Sangam Literary Corpus: Tolkappiyam (Tamil grammar), Ettuthogai & Pattuppattu, Silappadikaram (Ilango Adigal) & Manimekalai (Sattanar); 3 Sangams patronized by Pandyas.',
      'Gupta Rulers: Chandragupta I (Maharajadhiraja), Samudragupta (Prayag Prashasti by Harishena on Ashokan pillar), Chandragupta II (Vikramaditya, Fa-Hien visit, Navaratnas).',
      'Metallurgy & Science: Rustless Mehrauli Iron Pillar (Delhi, Chandragupta II); Aryabhata (Earth’s rotation, zero/decimal system); Varahamihira (Brihat Samhita); Sushruta/Charaka legacies.',
      'Socio-Economic Shift: Proliferation of tax-free land grants (Agrahara/Brahmadeya) began decentralization; Fa-Hien noticed strict segregation of Chandalas alongside rich towns.',
    ],
    prelimsTrapNote:
      'Watch out on Sangam ports vs dynasties: MUZIRIS = Chera (West coast, Kerala); PUHAR / Kaveripattinam = Chola; KORKAI = Pandya (pearl fishery coast). UPSC loves swapping these three!',
    keyTermsGlossary: [
      { term: 'Prayag Prashasti', meaning: 'Allahabad Pillar Sanskrit eulogy composed by Samudragupta’s court poet Harishena.' },
      { term: 'Muvendar', meaning: 'Three Tamil crowned monarchies of the Sangam Age: Chera, Chola, and Pandya.' },
      { term: 'Agrahara', meaning: 'Tax-free land grant donated to Brahmins or religious institutions from Satavahana–Gupta eras onward.' },
    ],
  },
  'Temple Architecture (Nagara vs Dravida), Ajanta–Ellora Caves & Classical Dances': {
    plainEnglishSummary:
      'Indian sacred architecture evolved along two major regional idioms around the core sanctuary (Garbhagriha): North India’s Nagara temples feature curving beehive towers (Shikhara) over a stone platform without boundary walls, whereas South India’s Dravida temples rise in stepped pyramids (Vimana) enclosed inside massive walled courtyards entered through towering Gopurams. Meanwhile, Ajanta showcases Buddhist frescoes while Ellora unites Hindu, Buddhist, and Jain rock-cut marvels.',
    everydayAnalogy:
      'Picture Nagara architecture as a sleek curved mountain spire standing open on a stage, whereas Dravida architecture is a walled sacred campus with a stepped pyramid roof and grand ornate entrance towers.',
    crispRevisionBullets: [
      'Nagara (North): Panchayatan layout, curvilinear Rekha-prasada/Latina Shikhara crowned by ribbed Amalaka + Kalasha; raised Jagati platform; NO outer boundary wall or water tank normally.',
      'Dravida (South): Compound wall, towering entrance Gopuram, stepped pyramidal Vimana over Garbhagriha crowned by octagonal/bell Shikhara, large temple water tank, Dvarapalas.',
      'Vesara (Deccan/Chalukya-Hoysala): Hybrid Nagara+Dravida; stellate/star-shaped soapstone platforms (Halebid/Belur Hoysaleswara).',
      'Ajanta Caves (Waghora River, Maharashtra): 29–30 exclusively BUDDHIST caves (Hinayana & Mahayana); famed for tempera murals & Padmapani Bodhisattva.',
      'Ellora Caves (Maharashtra): 34 caves of ALL THREE faiths—Buddhist (1–12), Hindu (13–29, monolithic Kailashanatha Cave 16 carved top-down by Krishna I), Jain (30–34).',
      '8 Sangeet Natak Akademi Classical Dances: Bharatanatyam (TN), Kathak (North), Kathakali & Mohiniyattam (Kerala), Kuchipudi (AP), Odissi (Odisha), Manipuri (Manipur), Sattriya (Assam). Note: Union Ministry of Culture additionally recognizes Chhau (Mayurbhanj, Seraikella, Purulia) as a 9th form.',
    ],
    prelimsTrapNote:
      'Compare Ajanta vs Ellora carefully: AJANTA is purely BUDDHIST (along Waghora river); ELLORA has Buddhist, Hindu AND Jain caves (home to Kailashanatha Cave 16, carved from single basalt rock top-to-bottom).',
    keyTermsGlossary: [
      { term: 'Amalaka', meaning: 'Fluted disc stone crowning a North Indian Nagara Shikhara beneath the Kalasha.' },
      { term: 'Gopuram vs Vimana', meaning: 'Gopuram is the gateway tower in the outer wall; Vimana is the stepped tower directly over the sanctum.' },
      { term: 'Panchayatan Style', meaning: 'Main central shrine surrounded symmetrically by four subsidiary corner shrines.' },
    ],
  },
  'Chola Sabhas (Uttaramerur), Vijayanagara (Amara-Nayaka) & Mughal Dahsala System': {
    plainEnglishSummary:
      'Medieval Indian states developed remarkably organized local governance and land-revenue institutions. The Imperial Cholas ran self-governing Brahmin village assemblies (Sabhas) chosen by palm-leaf lottery detailed on Uttaramerur temple walls. Later, Vijayanagara tied military chiefs to territories through Amara-Nayaka fiefs, while Akbar’s finance minister Raja Todar Mal stabilized Mughal taxes via the 10-year Dahsala crop-averaging formula.',
    everydayAnalogy:
      'Chola Uttaramerur worked like transparent neighborhood ward elections by lottery; Vijayanagara’s Amara-Nayaka resembled regional military contractors funded by land tax; Akbar’s Dahsala worked like taking a 10-year average yield so farmers weren’t ruined by one bad monsoon.',
    crispRevisionBullets: [
      'Chola Local Self-Govt (Parantaka I inscriptions at Uttaramerur): Ur (general village assembly) vs Sabha (Brahmin village assembly) operating via Variyams (committees).',
      'Kudavolai System: Palm-leaf tickets drawn from a pot to elect committee members—strict property, education, and tax-honesty eligibility rules.',
      'Vijayanagara Empire (Est. 1336, Harihara & Bukka): Krishnadevaraya (Tuluva dynasty, "Andhra Bhoja", wrote Amuktamalyada in Telugu) patronized Ashtadiggajas & Mahanavami Dibba.',
      'Amara-Nayaka System: Military commanders given territories (Amaram) to collect tax, maintain troops/elephants, and pay annual tribute—resembling Delhi Sultanate Iqta.',
      'Mughal Land Revenue (Todar Mal’s Zabti / Dahsala, 1580): Measured land carefully (Polaj, Parauti, Chachar, Banjar), averaged 10 years of prices & yield, fixing 1/3rd State share.',
      'Mansabdari System: Dual rank—Zat (personal status/salary) and Sawar (number of cavalrymen required to maintain).',
    ],
    prelimsTrapNote:
      'Check Krishnadevaraya’s books carefully: He authored "Amuktamalyada" in TELUGU (on statecraft) and "Jambavati Kalyanam" in SANSKRIT—NOT Kannada or Tamil!',
    keyTermsGlossary: [
      { term: 'Kudavolai', meaning: 'Chola palm-leaf lottery system recorded on Uttaramerur walls to select Sabha committee members.' },
      { term: 'Dahsala (Zabti)', meaning: 'Akbar & Todar Mal’s land tax averaging 10 years of local yields and crop prices.' },
      { term: 'Zat & Sawar', meaning: 'Twin numerical ranks in Mughal Mansabdari defining personal status (Zat) and cavalry obligation (Sawar).' },
    ],
  },
  'Revolt of 1857 Centres & 19th-Century Socio-Religious Reform Movements': {
    plainEnglishSummary:
      'The Revolt of 1857 united sepoy mutinies with peasant and royal resentment across North and Central India against British annexation (Doctrine of Lapse) and heavy land taxes. Though suppressed by 1858, it ended East India Company rule and triggered direct British Crown governance. Even earlier, reformers like Raja Ram Mohan Roy, Jyotirao Phule, and Dayananda Saraswati launched India’s social awakening against sati, caste exclusion, and superstition.',
    everydayAnalogy:
      'Think of 1857 as a dry forest stacked with annexation, high taxes, and religious anxiety—greased cartridges were merely the matchstick. Meanwhile, 19th-century social reformers fought the internal battle to heal society from within.',
    crispRevisionBullets: [
      '1857 Major Centres & Leaders: Delhi (Bahadur Shah II & Bakht Khan), Kanpur (Nana Saheb & Tantia Tope), Lucknow (Begum Hazrat Mahal), Jhansi (Rani Lakshmibai), Bareilly (Khan Bahadur), Arrah/Jagdishpur (Kunwar Singh).',
      'Immediate Outcome: Government of India Act 1858 ended Company rule, created Secretary of State for India + Viceroy (Lord Canning), and issued Queen’s Proclamation ending further annexations.',
      'Raja Ram Mohan Roy: Atmiya Sabha (1815), Brahmo Samaj (1828), campaigned for Abolition of Sati (1829, Bentinck), founded Hindu College (1817) & Mirat-ul-Akhbar.',
      'Jyotirao Phule: Founded Satyashodhak Samaj (1873, Pune), authored "Gulamgiri", pioneered girls’ education & lower-caste dignity with Savitribai Phule.',
      'Swami Dayananda Saraswati: Arya Samaj (1875, Bombay), "Back to the Vedas", Shuddhi movement, rejected idol worship and birth-based caste; wrote Satyarth Prakash.',
      'Ishwar Chandra Vidyasagar: Key force behind Hindu Widows’ Remarriage Act (1856).',
    ],
    prelimsTrapNote:
      'Watch out on 1857 geographical spread: South India, Punjab, and Bengal mostly stayed aloof or aided the British; Kunwar Singh (80-year-old zamindar) led in Bihar (Jagdishpur), NOT Odisha or Bengal!',
    keyTermsGlossary: [
      { term: 'Doctrine of Lapse', meaning: 'Dalhousie’s annexation policy seizing princely states without natural male heirs (Satara, Jhansi, Nagpur).' },
      { term: 'Satyashodhak Samaj', meaning: 'Anti-caste reform movement founded in 1873 by Jyotirao Phule in Maharashtra.' },
      { term: 'GoI Act 1858', meaning: 'British statute transferring governance from East India Company directly to the British Crown.' },
    ],
  },
  'Swadeshi (1905), Gandhian Satyagrahas (1917–19), Lahore (1929) & Karachi (1931)': {
    plainEnglishSummary:
      'Curzon’s 1905 Partition of Bengal ignited India’s first mass Swadeshi boycott, creating national schools and indigenous industry—even as Moderates and Extremists split at Surat (1907). Gandhi arrived in 1915 and proved non-violent Satyagraha locally in Champaran, Ahmedabad, and Kheda before leading nationwide struggles. By 1929 (Lahore), Congress declared Purna Swaraj, and at Karachi (1931) promised citizens Fundamental Rights.',
    everydayAnalogy:
      'Think of Champaran, Ahmedabad, and Kheda ("CAK") as Gandhi’s three pilot tests—successfully proving non-violent collective leverage on farmers and mill workers before scaling up nationwide.',
    crispRevisionBullets: [
      'Swadeshi (1905): Sparked by Bengal Partition (effective Oct 16, 1905); promoted Boycott, National Education (Bengal National College), Amar Sonar Bangla (Tagore); Annulled in 1911 Delhi Durbar.',
      'Surat Split (1907): Congress split between Moderates (Rash Behari Ghosh presided) and Extremists (Lal-Bal-Pal) over Swadeshi scope and Presidentship; reunited at Lucknow Pact (1916).',
      'Gandhi’s Three Pilot Satyagrahas ("CAK"): Champaran 1917 (Tinkathia indigo, Civil Disobedience), Ahmedabad Mill Strike 1918 (First Hunger Strike, 35% bonus), Kheda 1918 (First Non-Cooperation).',
      '1919 Watershed: Rowlatt Satyagraha, Jallianwala Bagh (April 13, 1919), and GoI Act 1919 (Montagu–Chelmsford: Provincial Dyarchy, bicameral Centre).',
      'Lahore Session (Dec 1929, Jawaharlal Nehru): Purna Swaraj resolution; Jan 26, 1930 celebrated as First Independence Day; Dandi Salt March (March 12–April 6, 1930).',
      'Karachi Session (1931, Vallabhbhai Patel): Endorsed Gandhi-Irwin Pact AND passed historic Resolutions on Fundamental Rights & National Economic Programme.',
    ],
    prelimsTrapNote:
      'Remember exact "CAK" order & tools: 1917 Champaran (Indigo/Civil Disobedience) → 1918 Ahmedabad (Mill strike / FIRST Hunger Strike) → 1918 Kheda (Tax drought / FIRST Non-Cooperation). Swapping Ahmedabad and Kheda is a favorite UPSC trap!',
    keyTermsGlossary: [
      { term: 'Tinkathia System', meaning: 'Compulsory rule forcing Champaran peasants to grow indigo on 3/20th of their land.' },
      { term: 'Provincial Dyarchy', meaning: 'GoI Act 1919 division of provincial subjects into "Transferred" (ministers) & "Reserved" (Governor).' },
      { term: 'Purna Swaraj (1929)', meaning: 'Complete Independence resolution adopted at Lahore under Jawaharlal Nehru’s presidency.' },
    ],
  },

  // =========================================================================
  // 3. GEOGRAPHY (8 Units)
  // =========================================================================
  'Earth Interior (Seismic P/S Waves), Continental Drift & Seafloor Spreading': {
    plainEnglishSummary:
      'No drill has ever reached Earth’s center, so geologists rely on earthquake waves like medical ultrasounds to "X-ray" Earth’s interior. Primary (P) waves travel through solids and liquids, but Secondary (S) waves vanish at 2,900 km depth—proving the outer core is liquid. Meanwhile, matching continents (Wegener) and symmetric ocean-floor age stripes (Harry Hess) proved Earth’s crust moves steadily.',
    everydayAnalogy:
      'Think of S-waves like shaking a taut skipping rope—you cannot whip a wave through open water! So when S-waves disappear past 105° around the globe, we know for sure the Earth’s outer core is molten liquid.',
    crispRevisionBullets: [
      'P-Waves (Compressional/Fastest): Travel through Solid, Liquid & Gas; S-Waves (Transverse/Slower): Travel ONLY through Solids.',
      'Shadow Zones: S-wave shadow zone covers EVERYTHING beyond 105° (much larger!); P-wave shadow zone lies ONLY between 105° and 145° due to outer-core refraction.',
      'Interior Discontinuities ("CM-R-G-L"): Conrad (Upper/Lower Crust), Mohorovicic (Crust/Mantle), Repetti (Upper/Lower Mantle), Gutenberg (Mantle/Liquid Outer Core at 2900 km), Lehmann (Outer/Solid Inner Core).',
      'Wegener’s Continental Drift (1912) Evidences: Jig-saw fit (S. America–Africa), Tillite glacial rocks, Ghana–Brazil gold placers, Mesosaurus fossils across oceans.',
      'Wegener’s Flaw: Incorrectly blamed tidal & pole-fleeing forces; rejected until Arthur Holmes’ Convection Currents & Harry Hess’s Seafloor Spreading (1961).',
      'Seafloor Spreading Proof: Oceanic crust gets progressively older away from Mid-Oceanic Ridges, with mirrored magnetic reversal stripes on both sides.',
    ],
    prelimsTrapNote:
      'Never flip shadow zones: S-waves have a MUCH LARGER shadow zone (entire arc past 105° on the opposite globe) than P-waves (only 105°–145° ring)!',
    keyTermsGlossary: [
      { term: 'Gutenberg Discontinuity', meaning: 'Boundary at 2,900 km depth separating solid lower mantle from liquid outer core.' },
      { term: 'Tillite', meaning: 'Sedimentary rock formed out of ancient glacial deposits found across Gondwana landmasses.' },
      { term: 'Asthenosphere', meaning: 'Weak, semi-plastic upper mantle layer (~80–200 km) feeding magma and carrying tectonic plates.' },
    ],
  },
  'Plate Tectonics, Volcanism (Deccan Traps) & Geomorphic Karst/Fluvial Landforms': {
    plainEnglishSummary:
      'Earth’s rigid lithosphere is broken into shifting tectonic plates floating atop a ductile asthenosphere, causing earthquakes, mountain belts, and volcanoes where plates collide or pull apart. India’s Deccan Traps formed ~66 million years ago when the Indian plate drifted over the stationary Réunion volcanic hotspot. On land, rainwater dissolves limestone into underground caves (Karst), while rivers carve oxbow lakes and deltas.',
    everydayAnalogy:
      'A mantle hotspot like Réunion works like a blowtorch fixed under a conveyor belt: as the Indian plate slid northward over that fixed torch, flood basalts spilled across Maharashtra layer by layer like stacked pancakes.',
    crispRevisionBullets: [
      'Three Plate Boundaries: Divergent (Mid-Atlantic Ridge, East African Rift—new crust formed), Convergent (Himalayas continent–continent = NO volcanoes, strong quakes; Ring of Fire subduction = violent volcanoes), Transform (San Andreas—no volcanism).',
      'Deccan Traps: Massive flood basalt steps formed ~66 Ma as India moved over the Réunion Mantle Plume (shield-like fissure eruptions, creating Black Regur soil).',
      'Intrusive Volcanic Forms: Batholith (huge deep dome), Laccolith (mushroom dome), Sill (horizontal sheet between strata), Dyke (vertical wall-like intrusion).',
      'Karst (Limestone Groundwater) Landforms: Erosional = Swallow holes, Sinkholes, Dolines, Uvalas, Lapies; Depositional = Stalactites (hang from ceiling), Stalagmites (grow up from floor), Pillars.',
      'Fluvial Landforms: Youthful (V-shaped valleys, gorges, potholes) → Mature/Old (meanders, oxbow lakes, natural levees, braided channels, deltas).',
    ],
    prelimsTrapNote:
      'Important nuance: Continent–Continent convergence (India colliding with Eurasia to form the Himalayas) produces deep folds and mega-earthquakes, NOT active volcanic chains—because neither continental crust subducts smoothly into magma!',
    keyTermsGlossary: [
      { term: 'Mantle Plume', meaning: 'Stationary upwelling column of abnormally hot rock creating volcanic chains (Hawaii, Deccan/Réunion).' },
      { term: 'Stalactite vs Stalagmite', meaning: 'StalacTite clings Tight to the cave Ceiling; StalagMite rises from the ground.' },
      { term: 'Sill vs Dyke', meaning: 'Sills intrude horizontally parallel to rock layers; Dykes cut vertically across layers.' },
    ],
  },
  'Atmosphere Layers, Heat Budget & Surface Temperature Inversion': {
    plainEnglishSummary:
      'Almost all weather, clouds, and storms stay trapped inside the lowest atmospheric layer—the Troposphere—where temperature drops steadily with height (Normal Lapse Rate). Above it sits the dry, calm Stratosphere containing the protective Ozone shield where temperature rises upward. Normally air cools as you climb, but on long clear winter nights, ground heat escapes fast and creates a cold blanket near the ground (Temperature Inversion), trapping winter fog and Delhi smog.',
    everydayAnalogy:
      'A winter Temperature Inversion works like turning off a bedroom heater under a clear skylight: the floor turns ice-cold faster than the ceiling air, so heavy cold smog stays pinned at street level until morning sunlight stirs it up.',
    crispRevisionBullets: [
      'Atmosphere Composition: Nitrogen (~78%), Oxygen (~21%), Argon (~0.93% — 3rd highest!), CO2 (~0.04% — 4th highest!). Water vapour varies 0–4%, decreasing away from Equator & upward.',
      'Troposphere: Taller at Equator (~18 km due to strong convection) and shallower at Poles (~8 km); contains ~90% of mass and ALL weather.',
      'Stratosphere (~18–50 km): Contains Ozone layer absorbing UV rays (temperature INCREASES with height); ideal calm layer for jetliners.',
      'Mesosphere (50–80 km): Coldest layer (down to -100°C), burns meteors; Thermosphere/Ionosphere reflects radio waves & hosts Auroras.',
      'Earth Heat Budget: ~35% Albedo reflected directly back without heating Earth (fresh snow > forest > ocean); Earth heats the atmosphere mostly FROM BELOW via long-wave terrestrial radiation.',
      'Surface Temperature Inversion Requires: (1) Long winter night, (2) Cloudless clear sky, (3) Calm dry air (no wind mixing), (4) Snow/cool ground.',
    ],
    prelimsTrapNote:
      'Never miss two classic facts: (1) Troposphere is THICKER at the Equator (18 km) than at the Poles (8 km); (2) ARGON (0.93%) is MORE abundant in dry air than CO2 (0.04%)!',
    keyTermsGlossary: [
      { term: 'Albedo', meaning: 'Percentage of incoming solar radiation reflected straight back by clouds, ice, or surfaces (~35% average).' },
      { term: 'Normal Lapse Rate', meaning: 'Average drop of ~6.5°C per 1,000 metres rise within the troposphere.' },
      { term: 'Temperature Inversion', meaning: 'Reversal of normal lapse rate where cooler air sits beneath warmer air aloft, trapping fog/pollutants.' },
    ],
  },
  'Tropical vs Temperate Cyclones, El Niño / IOD & Ocean Currents / Straits': {
    plainEnglishSummary:
      'Cyclones are spinning low-pressure weather engines, yet Tropical and Temperate cyclones operate completely differently: Tropical cyclones need warm ocean fuel (≥27°C) and die quickly over land, while Temperate mid-latitude cyclones feed on cold–warm air fronts over both land and sea. Across the Pacific and Indian Oceans, El Niño shifts winds and often weakens Indian monsoons unless rescued by a Positive Indian Ocean Dipole (IOD).',
    everydayAnalogy:
      'A Tropical Cyclone is a steam engine running exclusively on hot tropical ocean water—unplug it from the sea (landfall) and it shuts down; a Temperate Cyclone runs on colliding hot and cold air fronts, so it marches across whole continents.',
    crispRevisionBullets: [
      'Tropical Cyclones: Form ONLY over warm seas (≥27°C) between 5°–30° latitude (NEVER within 0°–5° Equator because Coriolis force is zero!); have calm warm-core Eye; move East → West; zero fronts; dissipate fast on land.',
      'Temperate (Extratropical) Cyclones: 35°–65° latitude; driven by frontal conflict (Cold + Warm air masses); form over BOTH land & sea; move West → East (Westerlies); bring winter Western Disturbances to NW India.',
      'Coriolis Force: Zero at Equator, maximum at Poles; deflects winds RIGHT in Northern Hemisphere and LEFT in Southern Hemisphere.',
      'El Niño vs La Niña: El Niño = anomalous warming of Eastern/Central Equatorial Pacific (Peru coast), suppressing Indian monsoon; La Niña boosts Indian rains. Positive IOD (Western Indian Ocean warmer than Eastern) offsets El Niño.',
      'Warm Currents (Kuroshio, Gulf Stream, Agulhas, Brazil) vs Cold Currents (Humboldt/Peru, Benguela, Canary, Labrador, Oyashio)—coastal deserts (Atacama, Namib, Sahara) border cold currents!',
      'Chokepoints (W→E): Strait of Gibraltar → Bab-el-Mandeb → Strait of Hormuz → Malacca Strait.',
    ],
    prelimsTrapNote:
      'Favorite UPSC question: Why do Tropical Cyclones NEVER form right at the Equator (0°)? Because Coriolis force is ZERO at the Equator, preventing air from spinning into a cyclone!',
    keyTermsGlossary: [
      { term: 'Positive IOD', meaning: 'Warmer Western Indian Ocean relative to Eastern Indian Ocean—enhances moisture flow toward India.' },
      { term: 'Western Disturbances', meaning: 'Extratropical Mediterranean storms travelling east to bring crucial winter rabi rain & Himalayan snow.' },
      { term: 'Coriolis Effect', meaning: 'Apparent deflection caused by Earth’s rotation, zero at Equator and proportional to wind speed.' },
    ],
  },
  'Indian Physiography: Himalayan Ranges (N→S Order) & Strategic Passes': {
    plainEnglishSummary:
      'Northern India’s Himalayan wall was pushed skyward when the Indian plate slammed into Eurasia, creating parallel mountain arcs descending like giant steps toward the Ganga plains. Knowing their exact North-to-South order and key mountain passes unlocks dozens of UPSC map questions—from Karakoram glaciers in Ladakh down through Zanskar and Pir Panjal, and eastward across Sikkim and Arunachal Pradesh.',
    everydayAnalogy:
      'Recall the Northern Ranges North-to-South with "Ka-La Za-Pir" (Karakoram → Ladakh → Zanskar → Pir Panjal), descending like four giant parallel bleachers overlooking the Kashmir Valley and Punjab plains.',
    crispRevisionBullets: [
      'Trans-Himalayas & Main Himalayas (North → South): Karakoram (K2, Siachen) → Ladakh (Leh, Khardung La) → Zanskar → Greater Himalaya (Himadri: Everest, Kanchenjunga) → Lesser/Middle Himalaya (Pir Panjal, Dhauladhar) → Shiwalik.',
      'Sikkim–Darjeeling Anomaly: Note Shiwaliks are ABSENT here and replaced by "Duar formations" (ideal for tea gardens).',
      'Kashmir Karewas: Thick lacustrine glacial-clay deposits ideal for Zafran (Saffron) & almond cultivation.',
      'Key Strategic Passes (West → East): Burzil/Zoji La (Srinagar–Kargil/Leh, Great Himalaya), Banihal (Jawahar Tunnel, Pir Panjal), Bara Lacha La & Rohtang/Atal Tunnel (HP), Shipki La (Sutlej enters India, HP).',
      'Eastern Passes: Lipulekh (Uttarakhand tri-junction), Nathu La & Jelep La (Sikkim Chumbi trade route), Bomdi La & Diphu Pass (Arunachal).',
      'Peninsular Peaks: Anamudi (2,695m, Western Ghats/Anamalai, highest in Peninsula), Doddabetta (Nilgiris), Mahendragiri / Jindhagada (Eastern Ghats).',
    ],
    prelimsTrapNote:
      'Watch out for Pir Panjal vs Zanskar: Kashmir Valley (Srinagar) sits BETWEEN Greater Himalaya (North) and Pir Panjal (South), while Indus flows BETWEEN Ladakh and Zanskar ranges!',
    keyTermsGlossary: [
      { term: 'Karewas', meaning: 'Elevated lake-bed deposits in the Kashmir Valley uniquely famous for saffron cultivation.' },
      { term: 'Duns / Duars', meaning: 'Longitudinal valleys between Lesser Himalaya and Shiwaliks (Dehradun); flood-plains in Sikkim/Bhutan foothills (Duars).' },
      { term: 'Zoji La', meaning: 'High pass in the Greater Himalayas linking Srinagar with Kargil and Leh.' },
    ],
  },
  'Indian Drainage: Indus Treaty Rivers, Ganga Right/Left Tributaries & Rift Estuaries': {
    plainEnglishSummary:
      'India’s rivers split into two personalities: young, snow-and-rain-fed Himalayan rivers carrying giant silt loads year-round, and older seasonal Peninsular rivers. Under the 1960 Indus Waters Treaty, India received full rights over the Eastern three (Ravi, Beas, Sutlej) while Western three flow to Pakistan. Down south, most rivers run eastward into deltas, except Narmada and Tapi flowing west inside ancient rift valleys to form estuaries.',
    everydayAnalogy:
      'Think of Peninsular India as a tilted tabletop sloping toward the Bay of Bengal—almost all rivers roll east to build deltas, EXCEPT Narmada and Tapi which roll west inside deep fault gutters (rift valleys) straight into narrow estuaries.',
    crispRevisionBullets: [
      'Indus Rivers (N→S): Indus → Jhelum → Chenab (largest tributary) → Ravi → Beas (ONLY one entirely inside India!) → Sutlej (Rakastal/Tibet origin via Shipki La).',
      'Indus Waters Treaty (1960, World Bank): Eastern (Ravi, Beas, Sutlej) allocated to India; Western (Indus, Jhelum, Chenab) allocated to Pakistan with non-consumptive Indian use.',
      'Ganga Left-Bank Tributaries (W→E): Ramganga → Gomti (plains origin at Gomat Taal, Pilibhit) → Ghaghara → Gandak → Kosi → Mahananda (Himalayan tributaries).',
      'Ganga Right-Bank Tributaries: Yamuna (with Chambal, Sind, Betwa, Ken from Vindhyan plateau) and Son (Amarkantak origin).',
      'Brahmaputra (Tsangpo in Tibet, Siang/Dihang in Arunachal): Enters via Namcha Barwa syntaxial bend; left tributaries Dibang, Lohit; right tributaries Subansiri, Kameng, Manas, Sankosh, Teesta.',
      'West-Flowing Rift Rivers: Narmada (Amarkantak, between Vindhya & Satpura) and Tapi (Multai/Satpura, between Satpura & Ajanta)—form ESTUARIES, not deltas.',
    ],
    prelimsTrapNote:
      'Verify EVERY word of these two classics: (1) BEAS is the ONLY Indus-system river that flows completely within India before meeting Sutlej at Harike; (2) SON originates at Amarkantak and flows north into Ganga, NOT Yamuna!',
    keyTermsGlossary: [
      { term: 'Antecedent River', meaning: 'River (Indus, Sutlej, Brahmaputra, Kosi) older than Himalayas that kept cutting deep gorges as mountains rose.' },
      { term: 'Rift Valley', meaning: 'Sunken fault trough between parallel hill ranges (Narmada flows between Vindhya & Satpura).' },
      { term: 'Estuary vs Delta', meaning: 'Funnel-shaped deep tidal mouth without silt fan (Narmada/Tapi) vs fan-shaped alluvial plain (Ganga/Godavari).' },
    ],
  },
  'Indian Monsoon (ITCZ & NE Tamil Nadu Rain) + Soils (Regur Black & Laterite)': {
    plainEnglishSummary:
      'India’s Southwest Monsoon is driven by intense summer heating over the Tibetan Plateau and northward migration of the low-pressure ITCZ belt, pulling moist Southeast Trade Winds across the Equator—which bend rightward into India. While most regions dry out by October, the retreating Northeast Monsoon picks up moisture over the Bay of Bengal to drench Tamil Nadu in winter. Meanwhile, climate and rock determine India’s soils: volcanic Regur swells and cracks to self-plough, while intense tropical rain leaches nutrients to leave acidic Laterite.',
    everydayAnalogy:
      'Summer India acts like an open chimney pulling cool ocean breeze inward; Black Regur soil acts like a dark clay sponge swelling in rain and cracking open for oxygen in summer—literally ploughing itself!',
    crispRevisionBullets: [
      'SW Monsoon Mechanism: Tibetan Plateau thermal heating + Subtropical Westerly Jet shifting north of Himalayas + Mascarene High + northward ITCZ shift + Tropical Easterly Jet (TEJ).',
      'Tamil Nadu Winter Rain: Lies in Western Ghats rain-shadow during SW Monsoon; receives >50% annual rain in Oct–Dec from Retreating / Northeast Monsoon crossing Bay of Bengal.',
      'Alluvial Soil (~40%+ area): Rich in Potash, poor in Nitrogen/Phosphorus; Khadar (fertile new flood alluvium) vs Bhangar (older terrace with kankar nodules).',
      'Black Cotton / Regur Soil (Deccan basalt): High clay & moisture retention; swells when wet, cracks deeply when dry ("Self-Ploughing"); rich in Iron, Lime, Alumina—poor in Nitrogen/Phosphorus/Organic matter.',
      'Laterite Soil (High rain + high temp): Intense LEACHING washes away silica & lime, leaving iron/aluminium oxides; great for cashew, tea, coffee & brick-making once manured.',
      'Red/Yellow Soil: Red from diffused iron in crystalline rocks; appears yellow when hydrated.',
    ],
    prelimsTrapNote:
      'Almost EVERY Indian soil (Alluvial, Black, Red, Laterite, Arid) is naturally DEFICIENT in Nitrogen, Phosphorus, and Humus/Organic Matter—so if a UPSC statement says "Black Regur soil is rich in Nitrogen and Phosphorus", mark it FALSE!',
    keyTermsGlossary: [
      { term: 'ITCZ', meaning: 'Inter-Tropical Convergence Zone—low-pressure belt where trade winds meet, shifting over Ganga plain in July.' },
      { term: 'Self-Ploughing Soil', meaning: 'Characteristic of Black Regur clay which develops wide summer aeration cracks.' },
      { term: 'Leaching', meaning: 'Downward washing of soluble silica and lime by heavy tropical rain forming Laterite soils.' },
    ],
  },
  'Biosphere Reserves (UNESCO MAB), Natural Hazards & NDMA Act 2005': {
    plainEnglishSummary:
      'Biosphere Reserves protect whole ecosystems—not just one animal—using three concentric rings: a strictly untouched Core Zone, a regulated Buffer Zone for research, and an outer Transition Zone where local communities farm sustainably. Of India’s 18 nationally notified Biosphere Reserves, 13 belong to UNESCO’s World Network of Biosphere Reserves (MAB). For disasters, the 2005 Disaster Management Act shifted India from post-disaster relief to proactive preparedness under the Prime Minister-chaired NDMA.',
    everydayAnalogy:
      'A Biosphere Reserve works like an onion with three protective skins: a locked Core sanctuary inside, a study-only Buffer ring around it, and a shared Transition outer neighborhood where people and nature coexist sustainably.',
    crispRevisionBullets: [
      'Three Zones: Core (zero human intrusion, often NP/Sanctuary), Buffer (limited eco-tourism, research), Transition (outer sustainable human settlements).',
      '18 National Biosphere Reserves (Kachchh ~12,454 sq km largest; Dibru-Saikhowa ~765 sq km smallest); 13 recognized under UNESCO World Network / MAB (Nilgiri FIRST in 2000, Panna 12th in 2020, Cold Desert HP 13th in Sept 2025—note Kachchh, Dibru-Saikhowa, Manas, Dihang-Dibang & Seshachalam are NOT in UNESCO WNBR).',
      'Other UNESCO MAB Sites: Gulf of Mannar, Sundarbans, Nanda Devi, Nokrek, Pachmarhi, Similipal, Achanakmar-Amarkantak, Great Nicobar, Agasthyamalai, Khangchendzonga.',
      'NDMA (Disaster Management Act, 2005 — under MHA/PM): Apex national body headed EX-OFFICIO by the Prime Minister (NOT Home Minister!), with 3-tier NDMA → SDMA (CM chairs) → DDMA (District Magistrate chairs).',
      'NDRF & SDRF: Specialized response force; Sendai Framework (2015–2030) guides global DRR targets.',
    ],
    prelimsTrapNote:
      'Check the Chairpersons carefully: NDMA is chaired ex-officio by the PRIME MINISTER (9 other max members), whereas NDRF operates operationally under the Ministry of Home Affairs, and SDMA is chaired by Chief Ministers.',
    keyTermsGlossary: [
      { term: 'UNESCO MAB Network', meaning: 'Man and the Biosphere global list recognizing 13 of India’s 18 National Biosphere Reserves (including Cold Desert, 2025).' },
      { term: 'DDMA', meaning: 'District Disaster Management Authority co-chaired by District Collector/Magistrate and Zila Parishad Chair.' },
      { term: 'Khangchendzonga', meaning: 'India’s first Mixed World Heritage Site AND a UNESCO MAB Biosphere Reserve in Sikkim.' },
    ],
  },

  // =========================================================================
  // 4. INDIAN ECONOMY (5 Units)
  // =========================================================================
  '1950–1990 Planning, 1991 LPG Reforms & NITI Aayog National MPI': {
    plainEnglishSummary:
      'After Independence, India used Five-Year Plans prioritizing heavy public-sector industries (Mahalanobis model) and strict business licensing ("Licence Raj") alongside the Green Revolution to end food shortages. By 1991, foreign currency reserves fell to barely two weeks of imports, sparking sweeping LPG (Liberalisation, Privatisation, Globalisation) reforms that ended industrial licensing and opened markets. Today, NITI Aayog replaces central planning and tracks Multidimensional Poverty across health, education, and living standards.',
    everydayAnalogy:
      'Before 1991, businesses needed government permits just to expand factory output or import spare parts. The 1991 LPG reforms unlocked the factory gates, kept crucial traffic regulators (like SEBI/RBI), and let Indian firms compete globally.',
    crispRevisionBullets: [
      'Early Planning: 1st FYP (1951–56, Harrod-Domar, Agriculture); 2nd FYP (1956–61, P.C. Mahalanobis model, Heavy Industry); Green Revolution (mid-1960s, M.S. Swaminathan, HYV wheat/rice).',
      '1991 BoP Crisis Trigger: Foreign exchange dipped near $1 billion (~2 weeks imports); IMF conditionalities + Narasimha Rao–Manmohan Singh reforms.',
      'LPG Pillars: Industrial delicensing (except ~18→now ~4/5 hazardous/strategic items), Rupee devaluation, MRTP threshold scrapped, Tariff reduction, SEBI given statutory teeth (1992).',
      'NITI Aayog (Jan 1, 2015, Executive Resolution—non-constitutional & non-statutory): Cooperative federalism replacing Planning Commission; PM ex-officio Chair.',
      'NITI National Multidimensional Poverty Index (MPI): Tracks 3 equally weighted dimensions (1/3 each)—Health, Education, Standard of Living—across 12 indicators (including Maternal Health & Bank Account added over global Alkire-Foster 10).',
    ],
    prelimsTrapNote:
      'NITI Aayog is NEITHER constitutional NOR statutory—it was created by a Union Cabinet Executive Resolution (just like the old Planning Commission), and does NOT allocate discretionary plan grants to States!',
    keyTermsGlossary: [
      { term: 'Mahalanobis Model', meaning: '2nd Five-Year Plan strategy prioritizing capital goods and heavy public-sector industry.' },
      { term: 'LPG Reforms (1991)', meaning: 'Structural shift toward Liberalisation, Privatisation, and Globalisation removing Licence Raj.' },
      { term: 'National MPI', meaning: 'NITI Aayog’s poverty measure spanning 3 equal dimensions (Health, Education, Living Standards) & 12 indicators.' },
    ],
  },
  'National Income (GDP vs GVA at Basic Prices) & CPI vs WPI Inflation': {
    plainEnglishSummary:
      'GDP measures the final market value of everything produced INSIDE India’s borders—whether by Indian or foreign companies—whereas GNP adjusts for citizens’ income earned abroad. Since 2015, India measures GDP at Market Prices alongside GVA at Basic Prices (excluding net product taxes). For prices, CPI-Combined tracks everyday household retail costs (goods + services) and guides RBI’s 4% ± 2% inflation target, while WPI tracks wholesale goods only.',
    everydayAnalogy:
      'GVA is the factory-gate price tag before GST and subsidies; GDP at Market Prices is the final bill printed on the shop receipt! Similarly, CPI feels what households pay at the grocery store and doctor’s clinic, while WPI sees only wholesale factory trucks.',
    crispRevisionBullets: [
      'GDP vs GNP: GNP = GDP + Net Factor Income from Abroad (NFIA); India’s NFIA is typically negative, so GDP > GNP.',
      '2015 Base-Year Revision (2011–12 base): Headline growth measured by Real GDP at Constant Market Prices; sector-wise output reported as GVA at Basic Prices.',
      'Core Formula: GDP at Market Prices = GVA at Basic Prices + Product Taxes − Product Subsidies.',
      'Real vs Nominal GDP: GDP Deflator = (Nominal GDP / Real GDP) × 100 — widest inflation gauge covering all domestic goods & services (including imported goods excluded!).',
      'CPI-Combined (NSO, MoSPI): Covers Goods AND Services (Food ~45.86% weight); official Nominal Anchor for RBI Monetary Policy (4% ± 2%, i.e., 2%–6% band).',
      'WPI (Office of Economic Adviser, DPIIT, Ministry of Commerce): Covers GOODS ONLY (Zero services!; Manufacturing ~64.2% weight).',
    ],
    prelimsTrapNote:
      'Gold-standard UPSC trap: WPI includes ZERO services (no education, health, transport fares) and is published by Ministry of Commerce (DPIIT), whereas CPI-Combined includes BOTH goods and services and is published by NSO (MoSPI)!',
    keyTermsGlossary: [
      { term: 'GVA at Basic Prices', meaning: 'Value added by producers before adding net product taxes (GST minus product subsidies).' },
      { term: 'GDP Deflator', meaning: 'Ratio of Nominal to Real GDP capturing price changes across all domestically produced output.' },
      { term: 'CPI-Combined', meaning: 'Retail consumer inflation index (MoSPI) targeted at 4% ± 2% by RBI’s MPC.' },
    ],
  },
  'RBI Monetary Policy Tools (Repo, SDF Floor, CRR/SLR, OMOs) & IBC 2016': {
    plainEnglishSummary:
      'The 6-member Monetary Policy Committee (MPC) sets the Repo Rate—the rate at which RBI lends overnight against government bonds—to balance inflation against growth. Since 2022, RBI replaced Reverse Repo with the collateral-free Standing Deposit Facility (SDF) as the overnight corridor floor. Alongside cash reserve rules (CRR/SLR) and bond buy/sells (OMOs), the Insolvency and Bankruptcy Code (IBC 2016) forces time-bound recovery of bad corporate loans.',
    everydayAnalogy:
      'Think of RBI’s LAF Corridor as an overnight interest hallway: MSF is the higher ceiling emergency door when banks borrow extra, Repo sits in the center, and SDF is the lower floor window where banks park surplus cash without needing collateral.',
    crispRevisionBullets: [
      'MPC (RBI Act 1934 Sec. 45ZB, Urjit Patel Panel): 6 members (3 RBI led by Governor + 3 Government appointees); RBI Governor exercises casting vote on ties; Target: 4% CPI ± 2%.',
      'LAF Corridor Order (Low → High): SDF (Floor, collateral-free!) < Policy Repo Rate < MSF & Bank Rate (Ceiling, penal rate above Repo).',
      'CRR (Cash only, kept with RBI, earns ZERO interest) vs SLR (Cash, Gold, or Approved Govt Securities kept by bank itself, earns yield).',
      'Open Market Operations (OMOs): RBI buys G-Secs to inject durable liquidity; sells G-Secs to absorb excess liquidity.',
      'Quantitative Tools (General volume: Repo, CRR, SLR, OMO) vs Qualitative Tools (Selective direction: Margin requirements, moral suasion, PSL norms).',
      'IBC 2016: Unified insolvency law regulated by IBBI; adjudicated by NCLT (companies) & DRT (individuals); Creditor-in-control resolution overseen by Committee of Creditors (CoC).',
    ],
    prelimsTrapNote:
      'Crucial post-2022 update: Standing Deposit Facility (SDF) requires ZERO collateral from RBI to absorb bank liquidity (unlike old Fixed Reverse Repo which locked RBI’s G-Secs) and forms the true FLOOR of the LAF corridor!',
    keyTermsGlossary: [
      { term: 'SDF (Standing Deposit Facility)', meaning: 'Collateral-free liquidity absorption tool serving as the floor of RBI’s policy rate corridor.' },
      { term: 'CRR vs SLR', meaning: 'CRR is idle cash deposited at RBI; SLR is liquid reserves (cash/gold/G-Secs) held by banks themselves.' },
      { term: 'NCLT & IBBI', meaning: 'Corporate adjudicating tribunal (NCLT) and regulator (IBBI) enforcing IBC 2016 resolution timelines.' },
    ],
  },
  'Government Budget (Primary Deficit), FRBM Debt Anchor & GST Council (Art. 279A)': {
    plainEnglishSummary:
      'Under Article 112, India’s Annual Financial Statement separates day-to-day Revenue expenditures (salaries, subsidies, interest) from long-term Capital creation (highways, railways, loans). Fiscal Deficit measures total government borrowing needed in a year, while Primary Deficit removes past interest bills to show current-year discipline. Meanwhile, the GST Council (Article 279A) brings Centre and States around one shared tax table with weighted voting.',
    everydayAnalogy:
      'Fiscal Deficit is your total loan needed this year including EMI payments on old debt; Primary Deficit is what you would borrow ONLY for today’s spending if old EMIs disappeared!',
    crispRevisionBullets: [
      'Revenue Deficit = Revenue Expenditure − Revenue Receipts; Effective Revenue Deficit excludes grants to States creating Capital Assets.',
      'Fiscal Deficit = Total Expenditure − Total Non-Debt Receipts (indicates total government borrowing requirement).',
      'Primary Deficit = Fiscal Deficit − Interest Payments (if Primary Deficit = 0, fresh borrowing goes solely to pay past interest!).',
      'Capital Receipts include Borrowings (debt-creating) + Loan Recoveries + PSU Disinvestment proceeds (non-debt-creating!).',
      'FRBM Review (N.K. Singh Panel, 2018 Amendment): Targeted General Govt Debt at 60% of GDP (40% Centre + 20% States) using Fiscal Deficit as operational target.',
      'GST Council (Art. 279A, 101st Amendment): Chaired by Union Finance Minister; Decisions need 3/4th weighted majority (Centre = 1/3rd weight, ALL States combined = 2/3rd weight; Centre alone cannot pass, nor States without Centre!).',
    ],
    prelimsTrapNote:
      'Repeated Budget classification trap: PSU Disinvestment proceeds & loan recoveries are CAPITAL RECEIPTS (not Revenue Receipts!), even though they are non-debt-creating!',
    keyTermsGlossary: [
      { term: 'Primary Deficit', meaning: 'Fiscal Deficit minus Interest Payments, revealing current-year fiscal borrowing excluding legacy debt.' },
      { term: '101st Amendment (Art. 279A)', meaning: 'Constitutional amendment establishing the federal GST Council with 1/3 Centre + 2/3 States vote weight.' },
      { term: 'Effective Revenue Deficit', meaning: 'Revenue Deficit minus grants given to States for creation of capital assets.' },
    ],
  },
  'Balance of Payments (Current vs Capital), MSP (C2+50%) & Digital Public Infrastructure': {
    plainEnglishSummary:
      'Balance of Payments (BoP) tracks every rupee crossing India’s borders: the Current Account covers visible goods trade, services (IT/BPO), and diaspora remittances, while the Capital Account records long-term FDI, foreign stock money (FPI), and loans. On farms, CACP recommends Minimum Support Prices (MSP) for 22 crops to protect farmers from price crashes. Globally, India’s Digital Public Infrastructure (UPI, Aadhaar, ONDC) delivers low-cost open rails.',
    everydayAnalogy:
      'Current Account is India’s annual international salary-and-bills ledger (exports, IT earnings, remittances vs oil imports); Capital Account is long-term investments and loans (factories built or shares bought) settling the net gap.',
    crispRevisionBullets: [
      'Current Account = Merchandise Trade (Goods, typically deficit) + Invisibles (Services exports, NRI Remittances, Investment Income—often surplus).',
      'Capital Account = FDI (long-term ownership/stable ≥10% stake), FPI (volatile portfolio equities/bonds), External Commercial Borrowings (ECB), NRI Deposits.',
      'BoP Identity: Current + Capital Account Surplus/Deficit settles via RBI Foreign Exchange Reserves (BoP always balances in accounting terms!).',
      'MSP Governance: CACP recommends MSP for 22 mandated crops (+ FRP for sugarcane); approved by CCEA; Union Budgets use 1.5× A2+FL cost formula (Swaminathan Panel recommended broader C2+50% including imputed land rent/interest).',
      'DPI ("India Stack"): Aadhaar (Identity), UPI (Interoperable Real-Time Payments by NPCI), DigiLocker & ONDC (Open unbundled e-commerce network).',
    ],
    prelimsTrapNote:
      'Know the exact CACP vs Swaminathan cost trap: Current official MSP guarantees at least 1.5× "A2+FL" (paid-out + family labour costs), whereas Dr. M.S. Swaminathan’s NCF recommended 1.5× "C2" (which also adds imputed rent & interest on owned land/capital)!',
    keyTermsGlossary: [
      { term: 'FDI vs FPI', meaning: 'FDI builds lasting productive stakes/control; FPI buys tradable financial assets and exits rapidly.' },
      { term: 'A2+FL vs C2 Cost', meaning: 'A2+FL covers cash inputs plus unpaid family labour; C2 adds imputed rent and interest on owned land.' },
      { term: 'DPI (India Stack)', meaning: 'Open, interoperable population-scale digital layers (Aadhaar, UPI, Account Aggregator, ONDC).' },
    ],
  },

  // =========================================================================
  // 5. ENVIRONMENT & ECOLOGY (4 Units)
  // =========================================================================
  'Wildlife Protection Act 1972 (NP vs Sanctuary), NTCA, WCCB & NBA': {
    plainEnglishSummary:
      'India’s flagship conservation law—the Wildlife (Protection) Act, 1972—creates protected habitats with escalating strictness: Wildlife Sanctuaries allow regulated grazing/local rights, whereas National Parks protect entire ecosystems with strict bans on livestock grazing and private land rights. The Act also anchors statutory bodies like the National Tiger Conservation Authority (NTCA) and Wildlife Crime Control Bureau (WCCB), while the Biodiversity Act (2002) created the NBA.',
    everydayAnalogy:
      'A Wildlife Sanctuary is like a protected neighborhood where long-time traditional residents keep regulated access; a National Park is a strict zero-disturbance vault where no private grazing or alteration is permitted without statutory approval.',
    crispRevisionBullets: [
      'National Park vs Sanctuary (WPA 1972): Sanctuary allows certain traditional grazing/rights regulated by Collector/Chief Wildlife Warden; National Park prohibits grazing and private rights; boundaries of BOTH need National Board for Wildlife (NBWL) recommendation (Sanctuary/NP boundary alteration rules tightened).',
      'Conservation Reserves (State-owned buffer land around NPs) & Community Reserves (private/community-owned land voluntarily conserved) added by WPA 2002 Amendment.',
      'WPA 2022 Amendment: Streamlined Schedules from 6 down to 4 (Schedule I highest protection, II lesser, III Plants, IV CITES specimens); dropped old Vermin Schedule V!',
      'Statutory Bodies under WPA 1972: NBWL (PM Chair), NTCA (2006 amendment, Environment Minister Chair—Project Tiger), CZA (Central Zoo Authority), WCCB (wildlife crime intelligence).',
      'Biological Diversity Act 2002: Three-tier structure—NBA (Chennai HQ), State Biodiversity Boards (SBB), and local Biodiversity Management Committees (BMCs preparing People’s Biodiversity Registers).',
    ],
    prelimsTrapNote:
      'Big post-2022 legislative update: The Wildlife (Protection) Amendment Act, 2022 reduced WPA schedules from 6 to 4—removing the separate "Vermin" Schedule V—and integrated CITES Appendix species directly into Schedule IV!',
    keyTermsGlossary: [
      { term: 'NTCA', meaning: 'Statutory authority (under WPA 1972, Chaired by MoEFCC Minister) overseeing Tiger Reserves.' },
      { term: 'People’s Biodiversity Register', meaning: 'Local ecological knowledge inventory maintained by village Biodiversity Management Committees (BDA 2002).' },
      { term: 'Community Reserve', meaning: 'Private or community-managed conservation land notified under WPA 1972 (2002 amendment).' },
    ],
  },
  'Ramsar Wetlands (Chilika & Keoladeo 1981), 4 Indian Hotspots & Eutrophication': {
    plainEnglishSummary:
      'Wetlands act as Earth’s kidneys by filtering pollutants, recharging groundwater, and sheltering migratory birds—protected globally under the 1971 Ramsar Convention (Iran), where Chilika Lake and Keoladeo became India’s first sites in 1981. Ecologically, excess fertilizer or sewage runoff triggers Eutrophication: exploding surface algae block sunlight and consume all dissolved oxygen (raising BOD), suffocating fish. India also hosts four globally recognized Biodiversity Hotspots.',
    everydayAnalogy:
      'Eutrophication is like overfeeding a fishbowl until green slime blankets the top: algae die, bacteria feast on the rot, and the fish suffocate because bacteria steal every bubble of dissolved oxygen.',
    crispRevisionBullets: [
      'Ramsar Convention (signed Feb 2, 1971 in Ramsar, Iran; only global treaty for ONE specific ecosystem): Chilika (Odisha) & Keoladeo (Rajasthan) were India’s first two sites (1981).',
      'Montreux Record: Ramsar register of wetlands facing urgent ecological change—currently includes Keoladeo National Park & Loktak Lake (Chilika was removed after successful restoration!).',
      'India’s 4 Biodiversity Hotspots (Norman Myers criteria: ≥1,500 endemic vascular plants AND ≥70% primary habitat lost): Himalaya, Western Ghats (& Sri Lanka), Indo-Burma, Sundaland (Nicobar Islands).',
      'Eutrophication Cascade: Excess Nitrates/Phosphates → Algal Bloom → Sunlight blocked → Dead algae decomposed by aerobic bacteria → High BOD → Dissolved Oxygen crashes → Fish kill.',
      'BOD vs COD: Higher Biological Oxygen Demand (BOD) directly indicates heavier organic biodegradable sewage pollution.',
    ],
    prelimsTrapNote:
      'Check two perennial traps: (1) On India’s Montreux Record today, ONLY Keoladeo and Loktak remain—CHILIKA Lake was removed after siltation restoration! (2) SUNDALAND hotspot includes the NICOBAR Islands, NOT the Andamans (Andamans fall under Indo-Burma)!',
    keyTermsGlossary: [
      { term: 'Montreux Record', meaning: 'Ramsar register flagging wetlands under severe human/technological threat (Loktak & Keoladeo in India).' },
      { term: 'High BOD', meaning: 'High Biological Oxygen Demand signalling heavy organic sewage load consuming dissolved aquatic oxygen.' },
      { term: 'Biodiversity Hotspot', meaning: 'Biogeographic region holding ≥1,500 endemic plant species and having lost ≥70% original habitat.' },
    ],
  },
  'Forest Rights Act 2006 (Gram Sabha) & Gadgil vs Kasturirangan Western Ghats': {
    plainEnglishSummary:
      'The Forest Rights Act (FRA 2006, implemented by Ministry of Tribal Affairs) corrects "historical injustice" by empowering the village Gram Sabha to recognize individual land titles and community forest rights (including bamboo/tendu Minor Forest Produce) for Scheduled Tribes and 75-year-resident forest dwellers. Meanwhile, safeguarding the Western Ghats saw two rival panels: Gadgil’s all-inclusive 100% Ecologically Sensitive Area plan versus Kasturirangan’s more moderate ~37% "natural landscape" compromise.',
    everydayAnalogy:
      'FRA 2006 made the village Gram Sabha—not a distant forest office—the primary verifier of forest livelihoods, recognizing bamboo and forest produce as community assets.',
    crispRevisionBullets: [
      'FRA 2006 (Nodal Ministry = Ministry of Tribal Affairs, NOT MoEFCC!): Covers Forest-Dwelling Scheduled Tribes (FDSTs) & Other Traditional Forest Dwellers (OTFDs with 3 generations = 75 yrs residence prior to Dec 13, 2005).',
      'Critical Rights: Individual Forest Rights (up to 4 hectares actually occupied), Community Forest Resource (CFR) management, and ownership of Minor Forest Produce (MFP—includes Bamboo & Tendu!).',
      'Gram Sabha Primacy: Initiates verification of claims AND must grant Prior Informed Consent before diversion or Critical Wildlife Habitat relocation.',
      'Madhav Gadgil Panel (WGEEP, 2011): Classified ENTIRE Western Ghats (~100%) as ESA split into ESZ-1, ESZ-2, ESZ-3; favored bottom-up Gram Sabha vetoes & strict mining bans.',
      'K. Kasturirangan Panel (HLWG, 2013): Excluded settled farms/plantations ("Cultural Landscape", ~63%) and marked ~37% ("Natural Landscape") as ESA banning red-category industries & mining.',
    ],
    prelimsTrapNote:
      'Top Ministry Trap: Forest Rights Act (FRA 2006) is administered by the MINISTRY OF TRIBAL AFFAIRS (MoTA)—NOT MoEFCC! Also, bamboo & cane count as Minor Forest Produce under FRA 2006.',
    keyTermsGlossary: [
      { term: 'OTFD (75-Year Rule)', meaning: 'Non-ST traditional forest dwellers needing proof of 3 generations (75 years) residence before Dec 13, 2005.' },
      { term: 'Minor Forest Produce', meaning: 'Non-timber botanical yields (bamboo, brushwood, tendu, honey, lac) owned by Gram Sabhas under FRA.' },
      { term: 'Cultural vs Natural Landscape', meaning: 'Kasturirangan distinction excluding inhabited plantations (~63%) while protecting ~37% Western Ghats.' },
    ],
  },
  "India's Panchamrit (COP26), Montreal Protocol & Kigali HFC Amendment": {
    plainEnglishSummary:
      'At COP26 (Glasgow), India unveiled its five-part Panchamrit climate pledge—balancing rapid clean-power expansion with its 2070 Net-Zero target and Common But Differentiated Responsibilities (CBDR). Globally, the 1987 Montreal Protocol remains humanity’s most successful environmental treaty, phasing out ozone-eating CFCs. However, their replacement—HFCs—spared ozone while super-heating the climate, prompting the 2016 Kigali Amendment to phase down HFCs.',
    everydayAnalogy:
      'Switching from ozone-destroying CFCs (Montreal) to HFCs fixed a hole in the umbrella while turning the room into an oven—so the Kigali Amendment stepped in to swap out those heat-trapping HFCs too.',
    crispRevisionBullets: [
      'COP26 Panchamrit (5 Pledges): (1) 500 GW non-fossil capacity by 2030; (2) 50% energy from renewables by 2030; (3) Cut 1 billion tonnes projected CO2 by 2030; (4) Cut GDP emissions intensity by 45%; (5) Net-Zero 2070. Formal Updated UNFCCC NDC (Aug 2022) codified strictly: 45% GDP emissions intensity cut (vs 2005), ~50% cumulative non-fossil electric power capacity by 2030, and 2.5–3.0 BT CO2eq forest/tree carbon sink + Mission LiFE.',
      'Vienna Convention (1985) & Montreal Protocol (1987): LEGALLY BINDING universal treaty phasing out Ozone-Depleting Substances (CFCs, Halons, HCFCs).',
      'Kigali Amendment (2016, effective 2019): Amends Montreal Protocol to phase DOWN Hydrofluorocarbons (HFCs)—NOT ozone-depleting, yet ultra-high Global Warming Potential (GWP) GHGs!',
      'India’s Kigali Schedule (Group 2 Developing): Freeze HFCs by 2028, 85% phasedown by 2047.',
      'UNFCCC Mechanisms: Kyoto Protocol (CBDR Annex I binding cuts) → Paris Agreement (Bottom-up Nationally Determined Contributions, limit warming well below 2°C / pursue 1.5°C).',
    ],
    prelimsTrapNote:
      'Essential chemistry nuance: HFCs (regulated by Kigali Amendment) DO NOT deplete the Ozone Layer—they are phased down strictly because they are potent Greenhouse Gases with huge Global Warming Potential!',
    keyTermsGlossary: [
      { term: 'Emissions Intensity', meaning: 'Greenhouse gas emitted per unit of GDP (India pledges 45% reduction vs 2005 levels by 2030).' },
      { term: 'Kigali Amendment (2016)', meaning: 'Legally binding Montreal Protocol amendment phasing down potent GHG hydrofluorocarbons (HFCs).' },
      { term: 'CBDR-RC', meaning: 'Common But Differentiated Responsibilities and Respective Capabilities—equity bedrock of climate treaties.' },
    ],
  },

  // =========================================================================
  // 6. SCIENCE, IR & ETHICS (4 Units)
  // =========================================================================
  'ISRO Launch Vehicles (PSLV vs LVM3 Cryogenic), Aditya-L1 & National Quantum Mission': {
    plainEnglishSummary:
      'ISRO’s rockets match specific orbital missions: the reliable 4-stage PSLV (alternating Solid–Liquid–Solid–Liquid stages) excels at placing Earth-observation satellites into Polar Sun-Synchronous Orbits, whereas the heavy 3-stage LVM3 (GSLV Mk-III) uses a super-cold Liquid Hydrogen/Oxygen C25 Cryogenic upper stage to lift Chandrayaan-3 and 4-tonne geostationary payloads. Meanwhile, Aditya-L1 studies solar storms from the Sun–Earth L1 vantage point 1.5 million km away, and India’s National Quantum Mission builds 50–1,000 qubit quantum computers.',
    everydayAnalogy:
      'PSLV is ISRO’s trusty mountain SUV carrying precise payloads to polar tracks; LVM3 is the heavy cargo carrier powered by an ultra-cold (-253°C) cryogenic liquid rocket engine for deep Moon and high geostationary orbits.',
    crispRevisionBullets: [
      'PSLV (Workhorse): 4 alternating stages — Stage 1 Solid (S139) → Stage 2 Liquid (Vikas) → Stage 3 Solid → Stage 4 Liquid (PS4); ideal for Polar Sun-Synchronous Orbits (SSO) & Mars Orbiter/Aditya-L1.',
      'LVM3 (GSLV Mk-III): 3 stages — Dual Solid Strap-ons (S200) → Liquid Core (L110, twin Vikas) → Indigenous C25 Cryogenic Upper Stage (Liquid Hydrogen -253°C fuel + Liquid Oxygen -183°C oxidizer).',
      'SSLV: Small Satellite Launch Vehicle (3 solid stages + liquid Velocity Trimming Module) for rapid on-demand mini-satellites (<500 kg LEO).',
      'Aditya-L1: Placed in a Halo Orbit around Sun–Earth Lagrange Point L1 (~1.5 million km from Earth—~1% of Earth-Sun distance); observes solar corona/CMEs continuously with ZERO eclipses.',
      'National Quantum Mission (2023–2031, ₹6,003 cr, DST): Target 50–1,000 physical qubits across superconducting & photonic platforms, 2,000 km satellite/fiber Quantum Key Distribution (QKD).',
    ],
    prelimsTrapNote:
      'Don’t miss two physics details: (1) Aditya-L1 orbits LAGRANGE POINT L1 (~1.5 million km away)—it does NOT touch or orbit the Sun directly; (2) Cryogenic fuel burns Liquid HYDROGEN (fuel) + Liquid OXYGEN (oxidizer), NOT kerosene!',
    keyTermsGlossary: [
      { term: 'Cryogenic Stage', meaning: 'High-efficiency rocket stage storing propellants at ultra-low temperatures (LOX -183°C, LH2 -253°C).' },
      { term: 'Lagrange Point L1', meaning: 'Gravitational balance spot between Earth and Sun offering uninterrupted solar observation.' },
      { term: 'Sun-Synchronous Orbit', meaning: 'Polar orbit passing over any given Earth latitude at the exact same local solar time daily.' },
    ],
  },
  'Biotech (CRISPR-Cas9), DPDP Act 2023 (Srikrishna) & BNS Sec. 152 (Law Comm 279)': {
    plainEnglishSummary:
      'Modern science and digital law intersect closely in UPSC Prelims. CRISPR-Cas9 acts like programmable genetic scissors—a guide RNA steers the Cas9 enzyme to edit exact DNA bases cleanly. In governance, India’s Digital Personal Data Protection (DPDP) Act 2023 empowers Data Principals with explicit consent and sets up the Data Protection Board, while Bharatiya Nyaya Sanhita (BNS) replaced British-era sedition (124A) with Section 152 targeting acts endangering sovereignty.',
    everydayAnalogy:
      'CRISPR-Cas9 works like your document editor’s "Find & Replace": guide RNA acts as Ctrl+F locating the exact DNA typo, and Cas9 acts as the cursor making a precise genetic edit.',
    crispRevisionBullets: [
      'CRISPR-Cas9: Adapted from bacterial immune defense; uses custom Guide RNA (gRNA) + Cas9 endonuclease enzyme (near PAM site) to cut/edit exact DNA sequences.',
      'mRNA Vaccines vs DNA: Messenger RNA delivers temporary genetic blueprints to ribosomes in the cytoplasm—NEVER enters the cell nucleus or alters human genome DNA.',
      'DPDP Act 2023 (rooted in Puttaswamy 2017 & Justice B.N. Srikrishna Committee): Covers digitized personal data in India; mandates clear notice & revocable consent via Consent Managers; enforces Data Protection Board of India (DPBI); penalties up to ₹250 cr.',
      'BNS Sec. 152 vs IPC Sec. 124A: IPC 124A (Sedition) put in abeyance (S.G. Vombatkere 2022) & replaced in BNS by Sec. 152 ("Acts endangering sovereignty, unity and integrity of India") post Law Commission 279th Report.',
      'Border Forces (MHA): BSF (Pakistan & Bangladesh), ITBP (China LAC), SSB (Nepal & Bhutan), Assam Rifles (Indo-Myanmar, dual MHA admin / Army op control).',
    ],
    prelimsTrapNote:
      'Check India’s exact Border Forces pairing: ASSAM RIFLES guards Indo-MYANMAR (with Army operational control + MHA administrative control), SSB guards NEPAL & BHUTAN, and ITBP guards the CHINA border!',
    keyTermsGlossary: [
      { term: 'CRISPR-Cas9', meaning: 'RNA-guided gene-editing system enabling targeted cleavage and modification of DNA sequences.' },
      { term: 'Data Fiduciary', meaning: 'Entity under DPDP Act 2023 determining purpose and means of processing a Data Principal’s personal data.' },
      { term: 'BNS Section 152', meaning: 'New criminal provision targeting acts endangering India’s sovereignty, replacing colonial-era Sec. 124A.' },
    ],
  },
  'India Foreign Policy: Chabahar, INSTC, IMEC, Quad, SCO, ASEAN & BIMSTEC': {
    plainEnglishSummary:
      'India’s foreign policy pairs multi-aligned connectivity corridors with regional groupings across Asia and the Indo-Pacific. Westward, Chabahar Port (Iran) and the North–South Corridor (INSTC) link India to Central Asia and Russia bypassing Pakistan, while the G20-launched IMEC links Mumbai across the Gulf to Europe. Regionally, India anchors Quad, SCO, ASEAN-led forums, and Bay of Bengal neighbor BIMSTEC.',
    everydayAnalogy:
      'India’s connectivity strategy builds multiple diversified highways: Chabahar & INSTC open the northern door to Central Asia/Russia, while IMEC builds a clean rail-sea expressway from West India through the UAE and Saudi Arabia into Europe.',
    crispRevisionBullets: [
      'Chabahar Port (Iran, Shahid Beheshti terminal operated by India): Strategic Indian Ocean access to Afghanistan & Central Asia bypassing Pakistan’s Gwadar.',
      'INSTC (2000, India–Iran–Russia, 13+ members): Multi-modal 7,200 km corridor linking Mumbai → Bandar Abbas → Caspian Sea → Astrakhan → Moscow/St. Petersburg.',
      'IMEC (2023 G20 New Delhi): India–Middle East–Europe Economic Corridor (India, UAE, Saudi Arabia, Jordan, Israel, EU, US) combining ship + rail + clean hydrogen/optical cables.',
      'BIMSTEC (1997 Bangkok Declaration, HQ Dhaka, 7 members): Bangladesh, Bhutan, India, Myanmar, Nepal, Sri Lanka, Thailand (NOTE: Maldives & Pakistan are NOT members!).',
      'Quad (India, US, Japan, Australia): Free, Open & Inclusive Indo-Pacific; non-military maritime/HADR/critical-tech cooperation (distinct from AUKUS nuclear subs!).',
      'SCO (India full member 2017; Iran 2023; Belarus 2024; China/Russia/Central Asia excluding Turkmenistan) vs ASEAN (10 SE Asian states; India is Comprehensive Strategic Partner, NOT a member!).',
    ],
    prelimsTrapNote:
      'Never slip on regional memberships: (1) MALDIVES is NOT in BIMSTEC (Thailand & Myanmar ARE!); (2) TURKMENISTAN is NOT in SCO (unlike the other 4 Central Asian Republics); (3) India is NOT a member of ASEAN or APEC!',
    keyTermsGlossary: [
      { term: 'INSTC', meaning: 'International North–South Transport Corridor linking Mumbai to Eurasia via Iran and Caspian Sea.' },
      { term: 'IMEC', meaning: 'G20 2023 multi-modal corridor linking India via Arabian Gulf rail-port routes to Europe.' },
      { term: 'BIMSTEC', meaning: '7-nation Bay of Bengal economic-technical grouping HQ’d in Dhaka (excluding Pakistan & Maldives).' },
    ],
  },
  'GS-IV Ethics: 2nd ARC Code of Ethics, Sevottam, Nolan 7 Principles, Rawls & EI': {
    plainEnglishSummary:
      'Public administration demands more than legal compliance—it requires ethical integrity, empathy toward the vulnerable, and transparent service delivery. The 2nd ARC’s 4th Report contrasts enforceable "Code of Conduct" rules with aspirational "Code of Ethics" values, drawing on Lord Nolan’s Seven Principles of Public Life. Meanwhile, the 12th Report’s Sevottam framework improves citizen services, John Rawls’ "Veil of Ignorance" tests fairness, and Emotional Intelligence sustains calm officer judgment.',
    everydayAnalogy:
      'John Rawls’ "Veil of Ignorance" asks policymakers to design society’s rules BEFORE knowing whether they will be born rich, poor, disabled, or marginalized—naturally ensuring fair protections for the weakest citizen.',
    crispRevisionBullets: [
      'Nolan’s 7 Principles of Public Life: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.',
      '2nd ARC 4th Report ("Ethics in Governance"): Distinguishes prescriptive legal Code of Conduct (what NOT to do) from value-driven Code of Ethics (civil service ethos, conflict-of-interest norms).',
      '2nd ARC 12th Report ("Citizen-Centric Administration"): Sevottam = 3 pillars: (1) Citizen’s Charter Implementation, (2) Public Grievance Redressal, (3) Service Delivery Capability.',
      'Rawls’ Justice as Fairness: Behind the "Veil of Ignorance", rational framers adopt the Difference Principle—inequalities are fair ONLY if they benefit the least advantaged.',
      'Emotional Intelligence (Daniel Goleman): Self-Awareness, Self-Regulation, Motivation, Empathy, and Social Skills—crucial during district law-and-order crises.',
      'Empathy vs Sympathy: Sympathy feels pity from a distance ("I feel sorry for you"); Empathy steps inside the citizen’s perspective to act constructively without prejudice.',
    ],
    prelimsTrapNote:
      'Careful on 2nd ARC Report pairings & Sevottam: "Ethics in Governance" is the 4th Report, whereas "Citizen-Centric Administration" (featuring the 3-pillar Sevottam model) is the 12th Report!',
    keyTermsGlossary: [
      { term: 'Sevottam Model', meaning: 'DARPG/2nd ARC 3-module excellence standard: Citizen Charter, Grievance Redressal, Service Capability.' },
      { term: 'Veil of Ignorance', meaning: 'John Rawls’ thought experiment ensuring unbiased policy fairness for the most disadvantaged.' },
      { term: 'Nolan Principles', meaning: 'Seven foundational public-service values: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.' },
    ],
  },
};

const TOPIC_SHORT_NOTES: Record<string, SubjectShortNotes> = {
  ...BASE_TOPIC_SHORT_NOTES,
};

for (const seed of [
  ...GOLD_UNIT_SEEDS,
  ...PLATINUM_UNIT_SEEDS,
  ...DIAMOND_UNIT_SEEDS,
  ...HEROIC_UNIT_SEEDS,
]) {
  TOPIC_SHORT_NOTES[seed.topicFocus] = materializeTierUnit(seed).shortNotes;
}

export const TOPIC_SHORT_NOTES_COUNT = Object.keys(TOPIC_SHORT_NOTES).length;

export function HAS_TOPIC_SHORT_NOTE(topicFocus: string): boolean {
  return Boolean(TOPIC_SHORT_NOTES[topicFocus]);
}

export function getTopicShortNotes(input: {
  topicFocus: string;
  subject: string;
  freeBookChapter: string;
  subheadings: string[];
}): SubjectShortNotes {
  const exact = TOPIC_SHORT_NOTES[input.topicFocus];
  if (exact) return exact;

  const sh1 = input.subheadings[0] ?? input.topicFocus;
  const sh2 = input.subheadings[1] ?? input.freeBookChapter;

  return {
    plainEnglishSummary: `${input.topicFocus} is a foundational ${input.subject} module anchored in ${input.freeBookChapter}. It focuses on ${sh1} alongside ${sh2}, equipping aspirants with clear conceptual boundaries before Prelims statement practice.`,
    everydayAnalogy: `Approach "${input.topicFocus}" like reading an operational manual before stepping into a district review: trace who holds authority, what exceptions apply, and how ${sh1} connects to real-world administration.`,
    crispRevisionBullets: [
      `Primary Textbook Source: ${input.freeBookChapter}.`,
      `Core Dimension 1: ${sh1}.`,
      `Core Dimension 2: ${sh2}.`,
      ...(input.subheadings[2] ? [`Core Dimension 3: ${input.subheadings[2]}.`] : []),
      `Keep exact constitutional Articles, statutory provisos, and geographical/empirical exceptions underlined for UPSC Prelims elimination.`,
    ],
    prelimsTrapNote: `Beware extreme UPSC qualifiers ("always", "only", "exclusively") when statements test boundary conditions of ${input.topicFocus}.`,
    keyTermsGlossary: [
      { term: input.subject, meaning: `Core discipline framing ${input.topicFocus}.` },
      { term: 'Primary Focus', meaning: sh1 },
      { term: 'Secondary Link', meaning: sh2 },
    ],
  };
}

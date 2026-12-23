export interface LibraryBookThreeTierPackage {
  bookId: string;
  fullTextbook: {
    coreConcept: string;
    constitutionalOrLegalAnchors: string[];
    realWorldIndianCase: string;
    structuredModules: Array<{
      heading: string;
      explanation: string;
      keyPoints: string[];
    }>;
  };
  detailedNotes: {
    definitionsAndScope: string[];
    keyProvisionsAndMechanisms: string[];
    significanceAndImpact: string[];
    challengesAndWayForward: string[];
  };
  shortNotes: {
    keyTakeaways: string[];
    mustRememberArticlesOrFacts: string[];
    memoryHook: string;
    quickSelfCheck: {
      question: string;
      options: [string, string, string, string];
      correctIndex: 0 | 1 | 2 | 3;
      explanation: string;
    };
  };
}

/**
 * Dynamically imported 3-tier (Full Textbook / Detailed Notes / Short Notes) packages
 * for the 8 core IAS / IPS / SI / Police / State PSC Open Library pillars.
 */
export const LIBRARY_CORE_THREE_TIERS: Record<string, LibraryBookThreeTierPackage> = {
  'pillar-constitution-rights': {
    bookId: 'pillar-constitution-rights',
    fullTextbook: {
      coreConcept:
        'Articles 12–51A form the moral and legal heart of the Indian Republic—balancing enforceable Fundamental Rights (Part III) against aspirational socio-economic Directive Principles (Part IV) and civic Fundamental Duties (Part IVA), shielded permanently by the Basic Structure Doctrine.',
      constitutionalOrLegalAnchors: [
        'Part III (Arts. 12–35): Fundamental Rights enforceable via Art. 32 (SC) & Art. 226 (HC).',
        'Part IV (Arts. 36–51): Gandhian, Socialist & Liberal-Intellectual DPSPs guiding legislation.',
        'Part IVA (Art. 51A): 11 Fundamental Duties (10 added by 42nd Amend 1976; 11th by 86th Amend 2002).',
        'Kesavananda Bharati (1973) & Minerva Mills (1980): Harmony between FRs and DPSPs forms Basic Structure.',
      ],
      realWorldIndianCase:
        'In K.S. Puttaswamy (2017), a 9-judge bench rooted informational Privacy inside Article 21 while balancing state welfare benefits (Aadhaar), crafting the 3-part Proportionality Test governing digital laws today.',
      structuredModules: [
        {
          heading: 'Six Fundamental Right Clusters & Citizens-Only Shield',
          explanation: 'Art. 15, 16, 19, 29, 30 protect Indian Citizens exclusively; Art. 14, 20, 21, 21A, 22, 23, 24, 25–28 apply to ALL persons.',
          keyPoints: [
            'Art. 13 empowers Judicial Review; Art. 14 blends UK Rule of Law + US Equal Protection.',
            'Art. 20 & 21 can NEVER be suspended even during National Emergency (44th Amendment 1978).',
          ],
        },
        {
          heading: 'Five Constitutional Writs (Art. 32 vs Art. 226)',
          explanation: 'High Courts (Art. 226) enjoy WIDER territorial writ power (both FRs + ordinary legal rights) than Supreme Court (Art. 32 — FRs ONLY, though Art. 32 itself is a Fundamental Right!).',
          keyPoints: [
            'Habeas Corpus (against both State & private illegal detention), Mandamus (public duty), Prohibition & Certiorari (judicial/quasi-judicial excess), Quo Warranto (public office legality).',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Art. 12 "State": Union/State Executives & Legislatures, Panchayats/Municipalities, and statutory/govt-controlled bodies.',
        'Art. 32 ("Heart and Soul" — Ambedkar): Guaranteed Fundamental Right to move Supreme Court directly.',
      ],
      keyProvisionsAndMechanisms: [
        'Writs: Habeas Corpus (body), Mandamus (we command), Certiorari (quash decided error), Prohibition (halt pending excess), Quo Warranto (by what authority).',
        'Fundamental Duties (Swaran Singh Committee → 42nd Amend 1976): Non-enforceable directly yet aid statutory interpretation.',
      ],
      significanceAndImpact: [
        'Minerva Mills (1980) held that Indian Constitution rests on bedrock balance between Part III Liberty and Part IV Welfare.',
      ],
      challengesAndWayForward: [
        'Speedy Art. 21 trial backlogs & PIL frivolity vs widening legal-aid access under Art. 39A (NALSA).',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'Citizen-Only FRs: 15, 16, 19, 29, 30 | Non-suspendable in Emergency: Art. 20 & 21.',
        'Art. 226 (HC Writs) is WIDER than Art. 32 (SC Writs), though Art. 32 cannot be refused by SC.',
        'Quo Warranto can be filed by ANY interested citizen; Habeas Corpus runs against private persons too.',
        '11 Fundamental Duties (Art. 51A): 1–10 via 42nd Amend (1976); 11th (parental school duty 6–14 yrs) via 86th Amend (2002).',
        'Basic Structure (Kesavananda Bharati 1973) limits Parliament’s Art. 368 amending power.',
      ],
      mustRememberArticlesOrFacts: [
        'Citizen FRs = 15-16-19-29-30',
        '5 Writs = H-M-P-C-Q',
        '86th Amend (2002) touched 3 Parts: Art. 21A (III), Art. 45 (IV), Art. 51A(k) (IVA)',
      ],
      memoryHook: '15-16-19-29-30 = Citizens Only | H-M-P-C-Q = 5 Writs | 86th touched III, IV & IVA.',
      quickSelfCheck: {
        question: 'Which constitutional writ can be issued against PRIVATE individuals (not solely public authorities)?',
        options: ['Habeas Corpus', 'Mandamus', 'Quo Warranto', 'Certiorari'],
        correctIndex: 0,
        explanation: 'Habeas Corpus guards personal liberty against illegal confinement by both State officials and private individuals; Mandamus, Quo Warranto, and Certiorari target public/judicial bodies.',
      },
    },
  },

  'pillar-criminal-law-policing': {
    bookId: 'pillar-criminal-law-policing',
    fullTextbook: {
      coreConcept:
        'Effective July 1, 2024, India modernized its colonial criminal codes via Bharatiya Nyaya Sanhita (BNS, replacing IPC 1860), Bharatiya Nagarik Suraksha Sanhita (BNSS, replacing CrPC 1973), and Bharatiya Sakshya Adhiniyam (BSA, replacing Evidence Act 1872)—embedding Zero FIR, digital evidence, mandatory forensics, and constitutional arrest safeguards.',
      constitutionalOrLegalAnchors: [
        'BNS 2023 (Substantive crimes), BNSS 2023 (Procedure), BSA 2023 (Admissibility of digital/electronic records).',
        'Articles 20(3), 21 & 22(1–2): 24-hour Magistrate production rule & Right to Counsel.',
        'Lalita Kumari (2013) Zero FIR, D.K. Basu (1997) Arrest Memo & Arnesh Kumar (2014) Notice safeguards.',
      ],
      realWorldIndianCase:
        'Mandatory forensic videography for offences carrying ≥7 years imprisonment under BNSS Sec. 176 reduces reliance on forced confessions—addressing historical low conviction rates in violent crime trials.',
      structuredModules: [
        {
          heading: 'FIR, Zero FIR, e-FIR & Arrest/Bail Safeguards',
          explanation: 'Police stations CANNOT refuse cognizable offence registration citing territorial jurisdiction.',
          keyPoints: [
            'BNSS Sec. 173 codifies statutory Zero FIR nationwide and electronic e-FIR (signed within 3 days).',
            'Arnesh Kumar Rule / BNSS Sec. 35: For offences punishable up to 7 years, issue appearance notice first rather than routine mechanical arrest.',
          ],
        },
        {
          heading: 'Community Policing & Victim-Centric Shifts',
          explanation: 'Moves policing from colonial coercion ("Dand-Vidhan") toward citizen trust ("Nyaya-Vidhan").',
          keyPoints: [
            'BNS introduces Community Service for specified minor offences and defines organized crime/cyber-enabled fraud cleanly.',
            'Mandatory audio-video recording of search & seizure protects both citizens and honest field Sub-Inspectors against false allegations.',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Cognizable Offence: Police can register FIR & arrest without prior Magistrate warrant (e.g., robbery, murder); Non-Cognizable: Requires Magistrate permission.',
        'Zero FIR: FIR registered at ANY police station regardless of crime spot jurisdiction, then transferred via CCTNS.',
      ],
      keyProvisionsAndMechanisms: [
        'BNS 2023 (358 sections vs 511 IPC); BNSS 2023 (531 sections vs 484 CrPC); BSA 2023 (170 sections vs 167 IEA).',
        'Forensic mandate: Compulsory forensic visit for all crimes ≥7 years sentence; electronic/server logs recognized as primary evidence (BSA Sec. 63).',
      ],
      significanceAndImpact: [
        'Timelines: 90-day medical report/charge-sheet targets, 30–45 day judgment deadlines & victim right to be heard before case withdrawal.',
      ],
      challengesAndWayForward: [
        'Need trained State FSL forensic vans at every district police HQ + continuous SHO/SI training on CCTNS & privacy.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'Codes effective July 1, 2024: BNS (←IPC), BNSS (←CrPC), BSA (←Evidence Act).',
        'Zero FIR (BNSS Sec. 173): Any police station MUST register cognizable crime regardless of boundary.',
        'Mandatory Forensic team visit for offences ≥7 years imprisonment + audio-video seizure recording.',
        'Arrest <7 years sentence follows Arnesh Kumar notice safeguards (no arbitrary handcuff/jail).',
        '24-Hour Rule (Art. 22(2)): Every arrested person MUST appear before nearest Magistrate within 24h (excl. journey).',
      ],
      mustRememberArticlesOrFacts: [
        'IPC→BNS | CrPC→BNSS | Evidence→BSA (July 1, 2024)',
        'Forensic Mandatory Threshold: ≥ 7 Years Sentence',
        'Art. 22(2) = 24-Hour Magistrate Production Rule',
      ],
      memoryHook: 'Zero FIR (Anywhere) + 24h Magistrate + ≥7yr Mandatory Forensics + Video Seizure.',
      quickSelfCheck: {
        question: 'Under BNSS (effective July 1, 2024), when is a forensic expert inspection at the crime scene mandatory?',
        options: [
          'For offences punishable with imprisonment of 7 years or more',
          'Exclusively for traffic petty fines below ₹500',
          'Only when the suspect demands a private lawyer',
          'Solely inside Union Territories excluding States',
        ],
        correctIndex: 0,
        explanation: 'BNSS Section 176 mandates forensic team inspection and videography for all offences punishable with 7 years imprisonment or more.',
      },
    },
  },

  'pillar-federalism-local-gov': {
    bookId: 'pillar-federalism-local-gov',
    fullTextbook: {
      coreConcept:
        'India’s three-tier cooperative federalism divides legislative powers across the 7th Schedule (Union, State, Concurrent Lists) while empowering rural Panchayats (73rd Amendment) and urban Municipalities (74th Amendment) alongside fiscal equalization via the Article 280 Finance Commission.',
      constitutionalOrLegalAnchors: [
        '7th Schedule (Art. 246): Union (100), State (61), Concurrent (52) Lists; Residuary to Centre (Art. 248).',
        '73rd Amend (1992): Part IX, Art. 243–243O, 11th Schedule (29 subjects); 74th Amend: Part IXA, 12th Schedule (18 subjects).',
        'Art. 263 Inter-State Council • Art. 279A GST Council • Art. 280 Finance Commission.',
      ],
      realWorldIndianCase:
        'Kerala’s People’s Plan Campaign transferred ~35–40% of State plan funds directly to Panchayats with clear Activity Mapping of the 3Fs (Funds, Functions, Functionaries)—delivering resilient village flood relief and palliative clinics.',
      structuredModules: [
        {
          heading: 'Centre–State Relations & Constitutional Safeguards',
          explanation: 'Asymmetric unitary tilt in emergencies balanced by GST Council & judicial federalism.',
          keyPoints: [
            'Sarkaria (1988) & Punchhi (2010) Commissions called for non-partisan Governors and floor-test restraint under Art. 356 (S.R. Bommai 1994).',
            'Art. 280 Finance Commission corrects vertical & horizontal fiscal imbalances (16th FC chaired by Arvind Panagariya for 2026–31).',
          ],
        },
        {
          heading: '73rd & 74th Amendments + PESA Act 1996',
          explanation: 'Mandated regular 5-year polls via State Election Commissions and 1/3rd minimum women seats (many States raise to 50%).',
          keyPoints: [
            'PESA Act (1996) empowers Fifth Schedule tribal Gram Sabhas over minor forest produce & land consent.',
            'Gap: Weak municipal own-source revenue (property tax) and stalled District Planning Committees (Art. 243ZD).',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Cooperative Federalism: Union and States collaborate as equal institutional partners (e.g., GST Council 2/3rd State weightage!).',
      ],
      keyProvisionsAndMechanisms: [
        'Union Law prevails over Concurrent List conflicts UNLESS State law received prior Presidential assent (Art. 254(2)).',
        'Mandatory State bodies: State Election Commission (Art. 243K) + State Finance Commission every 5 years (Art. 243I).',
      ],
      significanceAndImpact: [
        'Brought ~32 lakh elected grassroots representatives (over 14 lakh women!) into Indian local governance.',
      ],
      challengesAndWayForward: [
        'Devolve real "3Fs" (Funds, Functions, Functionaries), curb proxy "Sarpanch-Pati" practices & empower Mayors with direct 5-year executive terms.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        '7th Schedule Residuary Powers = Union Parliament (Art. 248 — borrowed from Canada!).',
        '73rd Amend = 11th Schedule (29 Panchayat items); 74th Amend = 12th Schedule (18 Municipal items).',
        'GST Council (Art. 279A) decisions need 3/4th weighted majority (Centre = 1/3rd weight, States = 2/3rd weight).',
        'Finance Commission (Art. 280) is quasi-judicial & advisory; 16th FC period = 2026–31.',
        'PESA (1996) protects Gram Sabha consent in 5th Schedule tribal belts.',
      ],
      mustRememberArticlesOrFacts: [
        '11th Sched = 29 items (Panchayat) | 12th Sched = 18 items (ULB)',
        'GST Council = Art. 279A (1/3 Centre + 2/3 States)',
        'Inter-State Council = Art. 263 | Finance Commission = Art. 280',
      ],
      memoryHook: '3Fs = Funds, Functions, Functionaries | 73rd(29) & 74th(18) | GST = 1/3 + 2/3 ≥ 3/4.',
      quickSelfCheck: {
        question: 'Inside the GST Council (Article 279A), what share of total weighted vote is held collectively by the States?',
        options: ['Two-thirds (2/3rd) of total votes cast', 'One-third (1/3rd)', 'Exactly 50%', 'Zero voting weight'],
        correctIndex: 0,
        explanation: 'Under Art. 279A(9), the Union holds 1/3rd weightage and States hold 2/3rd weightage, requiring a 3/4th majority of weighted votes—making consensus indispensable.',
      },
    },
  },

  'pillar-modern-freedom': {
    bookId: 'pillar-modern-freedom',
    fullTextbook: {
      coreConcept:
        'India’s freedom struggle (1857–1947) evolved from localized resistance and Dadabhai Naoroji’s economic drain critique into Gandhian mass satyagraha (Champaran, Non-Cooperation, Dandi Civil Disobedience, Quit India) and parallel revolutionary & INA currents, mirrored by British Constitutional Acts from 1858 to 1947.',
      constitutionalOrLegalAnchors: [
        'GoI Act 1858 (Crown rule) → 1909 (Separate Electorates) → 1919 (Provincial Dyarchy) → 1935 (All-India Federation & Provincial Autonomy).',
        'INC Milestone Sessions: 1885 Bombay, 1907 Surat Split, 1916 Lucknow Pact, 1929 Lahore (Purna Swaraj), 1931 Karachi (Fundamental Rights & Economic Policy).',
      ],
      realWorldIndianCase:
        'Gandhi’s 1930 Dandi Salt Satyagraha picked an everyday kitchen commodity taxed across all castes and religions—turning simple sea-salt boiling into a mass nationwide civil-disobedience wave mobilizing millions of women like Kamaladevi Chattopadhyay and Sarojini Naidu.',
      structuredModules: [
        {
          heading: 'Three Mass Phases + Social Reform Currents',
          explanation: 'Political nationalism marched alongside anti-caste, women’s education, and peasant/tribal movements.',
          keyPoints: [
            'Social Reformers: Raja Ram Mohan Roy (Brahmo Samaj), Jyotirao Phule (Satyashodhak Samaj), Narayana Guru ("One Caste, One Religion, One God"), Dr. B.R. Ambedkar (Mahad Satyagraha, Poona Pact 1932).',
            'Revolutionary Streams: Ghadar, HSRA (Bhagat Singh & Batukeshwar Dutt), Surya Sen Chittagong, Subhas Chandra Bose’s Azad Hind Fauj (INA).',
          ],
        },
        {
          heading: 'Key Constitutional Acts Trajectory (1909–1947)',
          explanation: 'Understanding Dyarchy vs Provincial Autonomy resolves perennial Prelims chronologies.',
          keyPoints: [
            '1909 Morley–Minto: Separate Muslim electorates; Satyendra Prasad Sinha first Indian in Viceroy Exec Council.',
            '1919 Montagu–Chelmsford: Dyarchy in PROVINCES (Transferred vs Reserved) + Bicameral Centre.',
            '1935 GoI Act: Abolished Provincial Dyarchy (introduced Provincial Autonomy), proposed Centre Dyarchy, Federal Court (1937) & RBI.',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Drain of Wealth (Naoroji — Poverty & Un-British Rule): Home Charges, unrequited exports, and guaranteed railway returns draining Indian capital.',
      ],
      keyProvisionsAndMechanisms: [
        '1920 NCM (Khilafat + Swaraj; halted 1922 Chauri Chaura); 1930 CDM (Salt March + Gandhi–Irwin Pact); 1942 Quit India ("Do or Die", underground radio Usha Mehta, Parallel Govts in Ballia/Tamluk/Satara).',
      ],
      significanceAndImpact: [
        'Karachi 1931 Resolution directly inspired Fundamental Rights & secular democratic socialism in the 1950 Constitution.',
      ],
      challengesAndWayForward: [
        'Communal partition tragedy despite unity strides (1946 RIN Mutiny, Cabinet Mission deadlock).',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        '1909 = Separate Electorates | 1919 = Provincial Dyarchy + Bicameral Centre | 1935 = Provincial Autonomy + Proposed Centre Dyarchy.',
        'Gandhi Chronology: Champaran (1917 Indigo) → Ahmedabad Mill (1918 1st Hunger Strike) → Kheda (1918 Non-Coop).',
        '1929 Lahore (Nehru Pres): Purna Swaraj (Jan 26, 1930); 1931 Karachi (Patel Pres): FRs & Economic Resolution.',
        '1942 Parallel Govts (Prati Sarkar): Ballia (Chittu Pandey), Tamluk (Jatiya Sarkar), Satara (Nana Patil — longest!).',
        'Poona Pact (1932) swapped separate Depressed Class electorates for doubled reserved seats in general electorate.',
      ],
      mustRememberArticlesOrFacts: [
        'Acts: 1919 = Provincial Dyarchy | 1935 = Provincial Autonomy',
        'C-A-K (1917–18): Champaran → Ahmedabad → Kheda',
        'Quit India Parallel Govts: Ballia, Tamluk, Satara',
      ],
      memoryHook: '1919=Prov Dyarchy | 1935=Prov Autonomy | C-A-K (1917–18) | Lahore(1929)→Karachi(1931).',
      quickSelfCheck: {
        question: 'Which Government of India Act abolished Dyarchy inside the Provinces and introduced Provincial Autonomy?',
        options: [
          'Government of India Act, 1935',
          'Indian Councils Act, 1909',
          'Government of India Act, 1919',
          'Charter Act, 1853',
        ],
        correctIndex: 0,
        explanation: 'The 1919 Act introduced Dyarchy in Provinces, whereas the Government of India Act, 1935 replaced it with Provincial Autonomy while proposing Dyarchy at the Centre.',
      },
    },
  },

  'pillar-macro-budget-fiscal': {
    bookId: 'pillar-macro-budget-fiscal',
    fullTextbook: {
      coreConcept:
        'Macroeconomic governance links real output tracking (GDP / GVA at 2011–12 Base Prices), RBI Monetary Policy (4% ± 2% CPI-Combined inflation targeting via Repo/SDF/CRR/SLR), Fiscal Consolidation (FRBM Deficits & Capex Quality), and India’s unified indirect tax (GST Council, Art. 279A).',
      constitutionalOrLegalAnchors: [
        'Art. 112 Annual Financial Statement (Union Budget); Art. 266 Consolidated Fund; Art. 267 Contingency Fund.',
        'FRBM Act 2003 (N.K. Singh Committee 3% fiscal deficit / 40% Union + 20% State debt anchors).',
        'RBI Act 1934 Sec. 45ZA (6-Member Monetary Policy Committee) & 101st Amend Art. 279A (GST Council).',
      ],
      realWorldIndianCase:
        'Post-pandemic Union Budgets pivoted deliberately from consumption revenue spending toward Capital Expenditure (roads, rail corridors, PM Gati Shakti)—leveraging RBI’s Capex Multiplier (~2.5× GDP lift) while gliding Fiscal Deficit back down toward <4.5% of GDP.',
      structuredModules: [
        {
          heading: 'Three Core Budget Deficits & FRBM Escape Clause',
          explanation: 'UPSC tests Revenue Deficit vs Effective Revenue Deficit vs Fiscal Deficit vs Primary Deficit formulas.',
          keyPoints: [
            'Fiscal Deficit = Total Expenditure − Total Non-Debt Receipts (equals net government BORROWING need!).',
            'Primary Deficit = Fiscal Deficit MINUS Interest Payments (tracks current-year fiscal prudence minus past debt burden!).',
          ],
        },
        {
          heading: 'RBI Monetary Tools & Inflation Anchor',
          explanation: 'Monetary Policy Committee (3 RBI + 3 Govt, Governor has casting vote) sets Repo Rate to keep CPI-C inside 2%–6%.',
          keyPoints: [
            'Repo/SDF raise cools excess demand; CRR sits interest-free at RBI while SLR earns G-Sec coupon with banks.',
            'WPI (Commerce Min.) tracks Goods ONLY; CPI-Combined (MoSPI) covers Goods + Services.',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Capital Expenditure: Builds long-term assets or cuts debt (high multiplier ~2.5×); Revenue Expenditure: Recurring wages, pensions, interest & subsidies.',
      ],
      keyProvisionsAndMechanisms: [
        'Primary Deficit ≈ 0 implies borrowing solely covers past interest; Monetized Deficit occurs when RBI prints money directly for govt (curbed since 1997!).',
        'GST (Destination-based consumption tax): CGST + SGST + IGST (Art. 269A inter-state).',
      ],
      significanceAndImpact: [
        'Inflation targeting + GST formalization + Capex drive lifted sovereign macro resilience despite global rate hikes.',
      ],
      challengesAndWayForward: [
        'Narrow personal income tax base, off-budget borrowing discipline, and bringing excluded petroleum/electricity inside GST gradually.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'Fiscal Deficit = Net Borrowing requirement | Primary Deficit = Fiscal Deficit − Interest Payments.',
        'CPI-Combined (MoSPI, Goods+Services) = RBI policy target (4%±2%); WPI (DPIIT, Goods ONLY).',
        'MPC = 6 members (3 RBI + 3 Govt); RBI Governor casts tie-breaker vote ONLY (no veto).',
        'Capital Expenditure multiplier (~2.5×) vastly beats Revenue Subsidy multiplier (<1×).',
        'GST = Destination-based indirect tax governed by Art. 279A Council.',
      ],
      mustRememberArticlesOrFacts: [
        'Primary Deficit = Fiscal Deficit − Interest',
        'CPI = MoSPI (Goods+Services) | WPI = DPIIT (Goods ONLY)',
        'Budget Article = Art. 112 (word "Budget" NOT in Constitution!)',
      ],
      memoryHook: 'Primary = Fiscal − Interest | Capex > Revex Multiplier | WPI = Zero Services.',
      quickSelfCheck: {
        question: 'If a government’s Primary Deficit turns zero while Fiscal Deficit remains positive, what does it signify?',
        options: [
          'The government is borrowing strictly to meet interest obligations on past accumulated debt.',
          'All tax revenues have dropped to zero.',
          'Capital expenditure exceeds total GDP.',
          'The RBI has eliminated CRR and SLR requirements completely.',
        ],
        correctIndex: 0,
        explanation: 'Primary Deficit = Fiscal Deficit minus Interest Payments; when it equals zero, current-year net borrowing matches historical interest dues exactly.',
      },
    },
  },

  'pillar-geography-disaster': {
    bookId: 'pillar-geography-disaster',
    fullTextbook: {
      coreConcept:
        'Indian geography combines Himalayan–Peninsular river systems and complex ITCZ/Somali Jet/ENSO monsoon mechanics with acute multi-hazard exposure (cyclones, floods, Himalayan landslides, heatwaves)—managed legally under the Disaster Management Act, 2005 (NDMA, SDMA, DM-chaired DDMA, NDRF/SDRF).',
      constitutionalOrLegalAnchors: [
        'Disaster Management Act, 2005: NDMA (PM Chair), SDMA (CM Chair), DDMA (District Collector/DM Chair).',
        'Sendai Framework (2015–30) 4 Priorities + PM 10-Point Agenda on Disaster Risk Reduction.',
        '15th/16th Finance Commission NDRF/SDRF Mitigation Funds (shifting from relief-only to pre-disaster mitigation).',
      ],
      realWorldIndianCase:
        'Odisha’s post-1999 transformation—building multi-purpose cyclone shelters, coastal mangrove shields, early IMD Doppler sirens, and practiced Gram Panchayat evacuations—cut Super Cyclone fatalities from ~10,000 (1999) down to near-zero during Cyclones Phailin, Fani & Dana.',
      structuredModules: [
        {
          heading: 'Indian Monsoon & Himalayan vs Peninsular Rivers',
          explanation: 'SW Monsoon feeds on Mascarene High, ITCZ northward shift, Tibetan Plateau heating, Tropical Easterly Jet & Positive IOD.',
          keyPoints: [
            'Himalayan rivers (Indus, Ganga, Brahmaputra): Perennial snow+rain fed, young eroding meanders; Peninsular (Godavari, Krishna, Cauvery; W-flowing Narmada/Tapi in rift valleys): Seasonal rain-fed.',
            'Winter rains: Western Disturbances in NW India (Rabi wheat); Retreating NE Monsoon in Tamil Nadu Coast.',
          ],
        },
        {
          heading: 'NDMA 3-Phase Disaster Architecture',
          explanation: 'Shifted India from reactive post-calamity relief checks toward proactive mitigation.',
          keyPoints: [
            'NDMA (Policy) → NDRF (Specialized Force) → NIDM (Training) → Coalition for Disaster Resilient Infrastructure (CDRI, New Delhi HQ).',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Narmada & Tapi flow WESTWARD through fault/rift valleys without deltas (forming Estuaries instead!); Mahanadi/Godavari/Krishna/Cauvery flow EAST into fertile Bay deltas.',
      ],
      keyProvisionsAndMechanisms: [
        'DDMA chaired by District Magistrate/Collector coordinates IRS (Incident Response System) across police, health, PWD & SDRF.',
        'Heat Action Plans (Ahmedabad model): Colour alerts, ORS booths, adjusted noon labour hours.',
      ],
      significanceAndImpact: [
        'Cut mass cyclone mortality by >95% across East Coast states & pioneered global CDRI resilient infra norms.',
      ],
      challengesAndWayForward: [
        'Urban flash flooding (Bengaluru/Chennai lake encroachments), Himalayan GLOFs (glacial lake outburst floods) & seismic Zone IV–V non-compliance.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'West-flowing Rift Rivers (No Delta, Estuaries): Narmada & Tapi (Satpura sits cleanly BETWEEN them!).',
        'El Niño weakens Indian SW Monsoon; La Niña & Positive IOD strengthen it.',
        'Tamil Nadu coast gets main rains Oct–Dec via NE Retreating Monsoon; NW India gets winter Rabi rains via Western Disturbances.',
        'DM Act 2005 Heads: NDMA = Prime Minister | SDMA = Chief Minister | DDMA = District Collector.',
        'CDRI (Coalition for Disaster Resilient Infrastructure) is India-championed with HQ in New Delhi.',
      ],
      mustRememberArticlesOrFacts: [
        'Vindhya → Narmada → Satpura → Tapi (N→S Order)',
        'DM Act Heads: PM (NDMA) | CM (SDMA) | Collector/DM (DDMA)',
        'TN Winter Rain = NE Monsoon | Punjab Winter Rain = Western Disturbances',
      ],
      memoryHook: 'Vi-Na-Sa-Ta (N→S: Vindhya, Narmada, Satpura, Tapi) | DM Act = PM-CM-DM.',
      quickSelfCheck: {
        question: 'Which pair of Indian rivers flows WESTWARD through structural rift valleys into the Arabian Sea without forming large deltas?',
        options: ['Narmada and Tapi', 'Godavari and Krishna', 'Mahanadi and Cauvery', 'Brahmaputra and Subarnarekha'],
        correctIndex: 0,
        explanation: 'Narmada (north of Satpura) and Tapi (south of Satpura) flow westward through fault/rift valleys and enter the Arabian Sea via estuaries.',
      },
    },
  },

  'pillar-environment-climate': {
    bookId: 'pillar-environment-climate',
    fullTextbook: {
      coreConcept:
        'India balances rapid developmental needs with strict ecological protection across 4 Biodiversity Hotspots, statutory regimes (WPA 1972, EPA 1986, FCA 1980, FRA 2006), EIA clearance safeguards, and global multilateral commitments (Paris NDCs, Panchamrit 2030/2070, Ramsar, CITES & CBD 30×30).',
      constitutionalOrLegalAnchors: [
        'Art. 48A (DPSP environmental safeguard) & Art. 51A(g) (Citizen Duty); Art. 21 Clean Environment (MC Mehta & MK Ranjitsinh 2024).',
        'Statutes: Wildlife Protection Act 1972 (4 Schedules post-2022), Water Act 1974, Forest Conservation Act 1980, Air Act 1981, EPA 1986 (umbrella act post-Bhopal!), Biological Diversity Act 2002, NGT Act 2010.',
      ],
      realWorldIndianCase:
        'Chilika Lake (Odisha) was added to the Ramsar Montreux Record (1993) due to siltation choking salinity, then triumphantly REMOVED in 2002 after scientific sea-mouth restoration revived seagrass & Irrawaddy dolphins—leaving only Keoladeo and Loktak on India’s Montreux list.',
      structuredModules: [
        {
          heading: 'Protected Areas & Environmental Impact Assessment (EIA)',
          explanation: 'Every major linear/industrial project requires baseline Screening → Scoping → Public Hearing → Appraisal under EPA 1986.',
          keyPoints: [
            'National Park (strict no-grazing) vs Sanctuary (regulated grazing) vs Conservation/Community Reserves (2002 corridors) vs Biosphere Reserves (Core–Buffer–Transition under UNESCO MAB).',
            'NTCA manages Project Tiger (1973); CPCB statutory under Water Act 1974 (later also Air Act 1981!).',
          ],
        },
        {
          heading: 'Global Climate & Biodiversity Summits',
          explanation: 'India champions CBDR-RC Climate Justice: <4% historical emissions despite ~17% global population.',
          keyPoints: [
            'Panchamrit 2030: 500 GW non-fossil, ~50% capacity non-fossil, −1B tonnes CO₂, −45% GDP emissions intensity; 2070 Net Zero.',
            'CBD Kunming–Montreal 30×30; Stockholm POPs; Basel (e-waste); Minamata (Mercury); Kigali (HFCs).',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Umbrella Act: Environment (Protection) Act, 1986 enacted post-1984 Bhopal Gas Tragedy (EIA Notifications, CRZ Rules, Eco-Sensitive Zones derive from EPA 1986!).',
      ],
      keyProvisionsAndMechanisms: [
        'NGT Act 2010 adjudicates 7 civil env laws (NOTE: excludes Wildlife Protection Act 1972 & Indian Forest Act 1927!).',
        '4 Indian Hotspots: Himalaya, W. Ghats, Indo-Burma (Andaman), Sundaland (NICOBAR ONLY!).',
      ],
      significanceAndImpact: [
        'India surpassed >80 Ramsar wetlands, doubled wild Tiger count & leads ISA/CDRI/Global Biofuels Alliance.',
      ],
      challengesAndWayForward: [
        'Linear road fragmentation, CAMPA monocultures, urban air PM2.5 inversion & EIA public-hearing dilution concerns.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'NGT covers 7 civil laws (Water, Air, Forest Cons, EPA, BioDiv) — does NOT cover Wildlife Act 1972 or IFA 1927!',
        'CPCB was created under WATER Act 1974 (not EPA 1986!). EPA 1986 = post-Bhopal Umbrella Act (EIA/ESZ).',
        'Montreux Record India NOW: ONLY Keoladeo (RJ) & Loktak (MN) — Chilika removed in 2002.',
        'Sundaland Hotspot covers NICOBAR (not Andamans → Indo-Burma).',
        'Panchamrit: 500 GW & −45% intensity by 2030; Net-Zero by 2070.',
      ],
      mustRememberArticlesOrFacts: [
        'NGT Excludes = WPA 1972 + IFA 1927',
        'CPCB Origin = Water Act 1974 | EIA/ESZ Origin = EPA 1986',
        'Montreux India = Keoladeo + Loktak (Chilika Cleared)',
      ],
      memoryHook: 'NGT drops WPA/IFA | CPCB = Water 1974 | EPA = 1986 Umbrella | Montreux = K+L.',
      quickSelfCheck: {
        question: 'Which pair of environmental statutes is OUTSIDE the jurisdiction of the National Green Tribunal (NGT)?',
        options: [
          'Wildlife (Protection) Act, 1972 and Indian Forest Act, 1927',
          'Water (Prevention and Control of Pollution) Act, 1974 and Air Act, 1981',
          'Environment (Protection) Act, 1986 and Forest (Conservation) Act, 1980',
          'Biological Diversity Act, 2002 and Public Liability Insurance Act, 1991',
        ],
        correctIndex: 0,
        explanation: 'NGT Schedule I explicitly excludes both the Wildlife (Protection) Act, 1972 and Indian Forest Act, 1927.',
      },
    },
  },

  'pillar-pubad-ethics': {
    bookId: 'pillar-pubad-ethics',
    fullTextbook: {
      coreConcept:
        'Ethical public administration demands pairing technical competence with Nolan’s Seven Principles of Public Life, statutory transparency (RTI Act 2005), time-bound Citizen Charters (Sevottam), Civil Service Political Neutrality (AIS Conduct Rules 1968), and moral reasoning in GS-IV dilemmas.',
      constitutionalOrLegalAnchors: [
        'Articles 309–312 (All India Services & Civil Service Safeguards under Art. 311).',
        'RTI Act 2005 (Sec. 4 Proactive Disclosure, Sec. 8(2) Public Interest Override); Prevention of Corruption Act 1988 (2018 Amend).',
        '2nd ARC 4th Report (Ethics in Governance) & 12th Report (Sevottam Citizen-Centric Administration).',
      ],
      realWorldIndianCase:
        'Meghalaya’s pioneering Community Participation and Public Services Social Audit Act made independent village-level Social Audits mandatory across health, education, and rural works—institutionalizing Gandhian Trusteeship and bottom-up accountability beyond paper audits.',
      structuredModules: [
        {
          heading: 'Nolan Principles, Code of Ethics vs Conduct & EI',
          explanation: 'AIS Conduct Rules list "don’ts" (no gifts, political neutrality); a Code of Ethics guides positive discretionary choices.',
          keyPoints: [
            'Nolan’s 7 Principles: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.',
            'Emotional Intelligence (Daniel Goleman): Self-awareness, Self-regulation, Motivation, Empathy & Social Skill during hostile mob/disaster triage.',
          ],
        },
        {
          heading: 'Sevottam Citizen Charters & Probity Tools',
          explanation: 'Combines Citizen Charter standards + Public Grievance Redressal (CPGRAMS) + Frontline Capability.',
          keyPoints: [
            'Right to Public Services Acts fix legally accountable timelines (e.g., 7-day caste/birth certificate issuance) with small compensatory penalty.',
            'Civil Service Neutrality + Anonymity: Bold frank advice on file ("fearlessly"), loyal lawful execution once Minister decides democratically.',
          ],
        },
      ],
    },
    detailedNotes: {
      definitionsAndScope: [
        'Code of Conduct (specific legally enforceable dos/don’ts) vs Code of Ethics (broad aspirational moral values guiding grey zones); Objectivity (decision by merit/evidence) vs Empathy (feeling marginalized citizen distress).',
      ],
      keyProvisionsAndMechanisms: [
        'Sevottam Triad (DARPG 2006): Citizen Charter + Grievance Redress + Service Capability.',
        '2nd ARC 4th Report: Criminalize collusive bribery, protect honest bona fide decisions (Sec. 17A PC Act), enact Whistleblower safeguards.',
      ],
      significanceAndImpact: [
        'Mission Karmayogi (NPCSCB) shifts civil service capacity building from rigid rule-worship toward ethical role-competency & citizen outcomes.',
      ],
      challengesAndWayForward: [
        'Political transfer pressures (need Civil Services Board per T.S.R. Subramanian 2013), Citizen Charter toothlessness & digital divide exclusion.',
      ],
    },
    shortNotes: {
      keyTakeaways: [
        'Nolan 7 Principles (SOLO-HIA): Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership.',
        'Sevottam = (1) Citizen Charter + (2) Public Grievance (CPGRAMS) + (3) Service Delivery Capability.',
        'Conduct Rules = Specific enforceable Rules (gifts/neutrality); Code of Ethics = Moral compass for grey zones.',
        'Gandhi’s Talisman = Recall the poorest helpless face before any administrative decision (Antyodaya!).',
        'T.S.R. Subramanian (2013): Act strictly on WRITTEN recorded instructions; fixed minimum tenure via Civil Services Board.',
      ],
      mustRememberArticlesOrFacts: [
        'Nolan 7: Selflessness, Integrity, Objectivity, Accountability, Openness, Honesty, Leadership',
        'Sevottam = Citizen Charter + Grievance Redress + Service Capability',
        'Art. 311 = Reasonable Inquiry Opportunity before Dismissal/Removal',
      ],
      memoryHook: 'Sevottam = Charter + Grievance + Capability | Nolan = I-S-O-A-O-H-L | Gandhi Talisman = Poorest Citizen.',
      quickSelfCheck: {
        question: 'Which three components constitute DARPG’s "Sevottam" Citizen-Centric Service Excellence Model?',
        options: [
          'Citizen’s Charter Implementation, Public Grievance Redressal Mechanism, and Service Delivery Capability',
          'Secretariat Hierarchy, Classified Budgets, and Preventive Detention',
          'Privatisation, Tariff Cuts, and Sovereign Bond Borrowing',
          'Electoral Funding, Whip Enforcement, and Zero Question Hour',
        ],
        correctIndex: 0,
        explanation: 'Sevottam (Seva + Uttam) integrates Citizen’s Charter standards, effective Public Grievance Redressal, and institutional Service Delivery Capability.',
      },
    },
  },
};

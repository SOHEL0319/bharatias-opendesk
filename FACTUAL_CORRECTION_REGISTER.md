# BharatIAS OpenDesk — Academic Fact Correction Register (`FV-01` to `FV-08`)

> **Stage 4 Deliverable:** Primary-source legal, constitutional, and governmental verification of every factual concern identified in V2 Audit (`src/data/topicShortNotes.ts`).  
> **Strict Status:** Proposal register only — zero existing source files altered.

---

## 1. Confirmed Factual Errors (Require Mandatory Remediation)

### `FV-01` [HIGH] — Article 54 Presidential Electoral College & Jammu & Kashmir UT MLAs
- **Current Text ([topicShortNotes.ts:221](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L221)):**  
  `"Article 54 Electoral College: ONLY elected MPs (LS + RS) + elected MLAs of States + elected MLAs of Delhi, Puducherry & J&K; Nominated members & MLCs DO NOT vote."`
- **Primary Source Findings:**
  1. **Constitution of India, Article 54 (as amended by Constitution 70th Amendment Act, 1992):** The Explanation to Article 54 defines *"State"* strictly to include *"the National Capital Territory of Delhi and the Union territory of Puducherry"*.
  2. Following the **Jammu and Kashmir Reorganisation Act, 2019**, J&K UT obtained a Legislative Assembly under Article 239A pattern, **without automatically amending Article 54**.
  3. **Parliament / Sansad (`sansad.in`) — Constitution (132nd Amendment) Bill, 2026:** Specifically moved in Parliament to amend Article 54's Explanation to add the **Union Territory of Jammu and Kashmir**, which under **Article 368(2) proviso** requires both special parliamentary majority and ratification by at least half of all State Legislatures before taking constitutional effect.
- **Classification:** **Confirmed Factual Misstatement** (presents pending/2026 constitutional amendment status as settled existing Article 54 text).
- **Proposed Replacement Wording (Pending Owner Approval):**  
  `"Article 54 Electoral College: ONLY elected MPs (LS + RS) + elected MLAs of States + elected MLAs of NCT Delhi & UT Puducherry (70th Amendment 1992); Nominated members & MLCs DO NOT vote. Note: J&K UT MLAs require formal Art. 54 constitutional amendment (132nd Amendment Bill, 2026) with State ratification."`

---

### `FV-02` [HIGH] — 73rd Amendment Minimum Qualifying Age (`21 Years`) Misclassified as Voluntary
- **Current Text ([topicShortNotes.ts:328](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L328)):**  
  `"Voluntary 73rd Rules: Minimum age 21 (NOT 25—though 21 is constitutional minimum!), OBC reservation, MLA/MP representation, financial taxation powers."`
- **Primary Source Findings:**
  - **Constitution of India (India Code / Legislative Dept), Article 243F(1)(a) Proviso (73rd Amendment Act, 1992):**  
    *"Provided that no person shall be disqualified on the ground that he is less than twenty-five years of age, if he has attained the age of twenty-one years."*
  - Standard UPSC jurisprudence and administrative classifications (*M. Laxmikant* / Ministry of Panchayati Raj conformity guidelines) classify **21 years minimum age** as a **COMPULSORY / MANDATORY** constitutional provision across all State Panchayati Raj Acts—never voluntary.
- **Classification:** **Confirmed Classification Error**.
- **Proposed Replacement Wording (Pending Owner Approval):**  
  Move `21 years minimum age to contest (Art. 243F(1)(a))` cleanly into line `327` (`Compulsory 73rd Rules`) and keep `Voluntary 73rd Rules` strictly limited to: `"OBC reservation, MLA/MP representation, financial taxation & 11th Schedule functional devolution pace."`

---

### `FV-03` [HIGH] — India's 18 Biosphere Reserves vs. UNESCO WNBR Count & Nested List Ambiguity
- **Current Text ([topicShortNotes.ts:709](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L709)):**  
  `"18 Indian Biosphere Reserves total; 12 recognized under UNESCO World Network (Nilgiri was FIRST in 2000; Panna added in 2020 as 12th; Kachchh is largest in area, Dibru-Saikhowa smallest)."`
- **Primary Source Findings (MoEFCC & UNESCO MAB WNBR):**
  1. **Total Notified National Biosphere Reserves:** **18** (verified stable under MoEFCC Biosphere Reserve Programme).
  2. **UNESCO MAB World Network (WNBR) Count:** Updated in **September 2025** with the inscription of **Cold Desert Biosphere Reserve (Himachal Pradesh)**—bringing India's UNESCO WNBR count from **12 to 13** (5 remaining non-UNESCO sites: *Manas, Dibru-Saikhowa, Dihang-Dibang, Kachchh, Seshachalam Hills*).
  3. **Nested Parenthetical Error:** Placing `Kachchh` (~12,454 sq km, largest national BR) and `Dibru-Saikhowa` (~765 sq km, smallest national BR) inside the UNESCO sentence misleads learners into believing both are UNESCO WNBR sites.
- **Classification:** **Confirmed Outdated Count (12 → 13 in Sept 2025) + Structural Grouping Error**.
- **Proposed Replacement Wording (Pending Owner Approval):**  
  `"18 National Biosphere Reserves (Kachchh ~12,454 sq km largest; Dibru-Saikhowa ~765 sq km smallest); 13 recognized under UNESCO World Network / MAB (Nilgiri FIRST in 2000, Panna 12th in 2020, Cold Desert 13th in Sept 2025—note Kachchh & Dibru-Saikhowa are NOT in UNESCO WNBR)."`

---

## 2. Precision Gaps & Disputed / Context-Sensitive Findings

### `FV-04` [MEDIUM] — COP26 Panchamrit vs. Official Updated UNFCCC NDC (August 2022)
- **Current Text ([topicShortNotes.ts:899](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L899)):**  
  Groups all 5 Panchamrit targets (including `500 GW` and `1 billion tonnes CO2 reduction`) under `"India's 5 Panchamrit Pledges (COP26) & Updated 2030 NDC"`.
- **Primary Source Findings (UNFCCC NDC Registry & PIB):**
  - India's formal **Updated First NDC (Aug 2022)** codified: (1) **45% reduction in GDP emissions intensity by 2030 vs. 2005 levels**, (2) **~50% cumulative electric power installed capacity from non-fossil resources by 2030**, (3) continuation of **2.5–3.0 billion tonnes CO2eq additional forest/tree carbon sink** by 2030, and (4) **LiFE** ethos—anchored to **Net-Zero 2070** Long-Term Low Emission Strategy. `500 GW` & `1 BT` remained COP26 Panchamrit policy declarations rather than quantified UNFCCC NDC paragraphs. (PIB also reports India achieved >50% non-fossil installed electricity capacity ahead of schedule.)
- **Proposed Remediation:** Separate the 5 *Panchamrit* pledges cleanly from the exact quantified 2022 UNFCCC *Updated NDC* commitments.

### `FV-05` [MEDIUM] — CEC & Other ECs Act, 2023 Selection Panel Composition & SC Bench Status
- **Current Text ([topicShortNotes.ts:204](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L204)):**  
  Mentions `"since Anoop Baranwal 2023 & CEC Act 2023) appointed by President on Selection Committee advice"` without naming the panel contrast.
- **Primary Source Findings:**
  - *Anoop Baranwal v. Union of India* (Mar 2023) prescribed an interim committee of **PM + LoP (Lok Sabha) + CJI**.
  - **Section 7 of CEC & Other ECs Act, 2023** replaced CJI with a **Union Cabinet Minister nominated by the PM** (`PM + LoP + Union Cabinet Minister`).
  - **Disputed / Sub-judice Status:** Constitutional challenges (*ADR* / *Lok Prahari*) to Section 7 are currently before a **5-judge Supreme Court Constitution Bench** headed by Justice M.M. Sundresh.
- **Proposed Remediation:** Explicitly contrast *Anoop Baranwal* (`PM + LoP + CJI`) vs. *CEC Act 2023 Sec. 7* (`PM + LoP + Union Cabinet Minister`, matter sub-judice before SC Constitution Bench).

### `FV-06` [LOW] — Leaked Author Note Inside Indian Drainage Bullet
- **Current Text ([topicShortNotes.ts:668](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L668)):** `"...(note: Gomti & Yamuna/Son nuances!)"`.
- **Proposed Remediation:** Replace with concrete NCERT geographical fact: `"(note: Gomti originates in plains at Pilibhit's Gomat Taal rather than Himalayas; Yamuna & Son are Right-Bank Ganga tributaries)"`.

### `FV-07` [LOW] — Seventh Schedule Entry Count Notation (`97→98/100`, `66→59/61`)
- **Current Text ([topicShortNotes.ts:305](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L305)):** `"Union List (97→98/100 subjects), State List (66→59/61 subjects), Concurrent List (47→52 subjects)"`.
- **Primary Source Findings (`legislative.gov.in` Seventh Schedule):** Post-101st GST Amendment (omitting Union Entries 92 & 92C; State Entries 52 & 55), **active functional working entries** are **Union 98** (numbered up to 97 with insertions), **State 59**, and **Concurrent 52** (from original `97 / 66 / 47`).
- **Proposed Remediation:** State explicitly: `"Originally 97/66/47 → Currently active working entries ~98 Union, 59 State, 52 Concurrent (post-42nd & 101st GST Amendments)"`.

### `FV-08` [LOW] — Sangeet Natak Akademi (`8`) vs. Ministry of Culture (`9`) Classical Dances
- **Current Text ([topicShortNotes.ts:479](file:///e:/IAS%20Preparation/IAS%20Website/src/data/topicShortNotes.ts#L479)):** Lists Sangeet Natak Akademi's 8 classical dances accurately (`Bharatanatyam, Kathak, Kathakali, Mohiniyattam, Kuchipudi, Odissi, Manipuri, Sattriya`).
- **Primary Source Nuance:** Ministry of Culture additionally includes **Chhau** (Mayurbhanj, Seraikella, Purulia) as the 9th classical dance form in official cultural recognition schemes.
- **Proposed Remediation:** Add brief parenthetical: `"(Note: Ministry of Culture additionally recognizes Chhau—Mayurbhanj/Seraikella/Purulia—as a 9th form)"`.

---

## 3. Unverified Recent Claims Requiring Periodic Live Checks (During Implementation)

1. **Supreme Court Judgments on BNS Section 152 & CEC Act 2023** (sub-judice proceedings evolving in 2026–2027).
2. **MoSPI CPI (Base 2012) & DPIIT WPI (Base 2011–12) Basket Weights** if a new Consumer Expenditure Survey base revision is notified.
3. **DPDP Rules 2023 Enforcement Dates & Final Board Notifications** under MeitY.
4. **Live Reachability & Chapter Anchoring of All `freeSourceUrl` & YouTube Timestamps** across expanded tiers.

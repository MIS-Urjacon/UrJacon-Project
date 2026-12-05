# Sheet to Supabase migration: field mapping (draft, 2026-11-30)

**Status 2026-11-30: migrated.** Old cases / leads / issues deleted first (JSON backup of all 50 tables in
`c:\tmp\urjacon-backup-20261130`; users, masters, assignee defaults and `suggestion_data` were kept). Then imported:
994 cases (workflow_version 1, so finished cases stay Completed), 343 leads (243 Deal lost = Lost, 100 Deal on Hold = open),
11,223 step visits, page detail rows, 288 new master values. Owner decisions: lost / hold deals become leads (their step
history is not kept, only name, BP SC, village, branch, dealer, route, deal amount and the Bitrix remark in `extra`).
Rules used: one case per BP SC (the row with most progress wins); the Login sheet's Cash / Loan decides when a BP SC is in
both Loan and Cash; sheet times are IST; Loan Issue step only for loan cases that had an issue; steps the sheets do not
have (Agreement, JanSamarth, Cash Receipt, Bill & DCR, Portal, JE, closure steps) are not invented. Case id C-0001.. by
Timestamp, lead id L-0001.. The build script is `c:\tmp\urjacon-migration\build.py`.

**Lead decision changed (2026-12-02, owner):** the sheets have no lead system, so data starts at Document Receive, not at a lead.
The 343 old-sheet leads were reviewed: 332 had at least one step done in the sheets and became **cases C-0995..C-1326**
(Document Receive done, plus the sheet's step history, same rules as above; their lead rows were removed). Only the 11
"Deal lost" rows with no step in any sheet stay as lost leads (L-0318, 0319, 0331, 0333..0336, 0339..0342). The system has no
lost status on a case, so converted "Deal lost" / "Deal on Hold" cases wait at the step where the sheet stopped. The original
Bitrix stage is kept in `cases.extra.migration`. Also, the 47 cases that were pending at Document Verification with no documents
in the system (Name Check not done in the sheet) now wait at **Document Receive** (their Name Check visit is closed, like the app
does when a case leaves a page; 18 had a Document Receive marked done only by the migration, reopened). Backup before this change:
`c:\tmp\urjacon-backup-20261202` (all tables the app login can read).

**Cleared for a new migration (2026-12-02, owner):** all pipeline data was deleted (cases, leads, all step / page rows,
issue_tracker, issues, assign work, call tracker, quotation, attachments) so a new sheet can be migrated. Kept: `login_mis`
(1,156 uploaded MIS rows), `masters`, `users`, `suggestion_data`, `page_default_assignees`, `steps`, `hold_codes`. Full backup of
the data before the clear: `c:\tmp\urjacon-backup-20261202b`. The notes below describe the earlier migration that is now deleted.

**Document Receive migrated from `Transfter Data.xlsx` (2026-12-02).** Tab "Document Received" (1,360 rows) became **1,342 cases
C-0001..C-1342** (workflow_version 1, stage Document Receive, one open Document Receive visit, nothing marked done: the tab has only
an arrival Timestamp) and **11 lost leads** (Deal lost with no step in any sheet). Skipped: 2 invalid rows (empty row 1017, row 1250
"sc number pending"); 5 duplicate BP SC kept once (last row). Checked against the Login FMS sheet: every timestamp matches after
fixing the **265 Excel date cells whose day and month were swapped** (a d/m text read as m/d, e.g. 2025-01-08 is 1 Aug 2025; rule:
datetime cell with day <= 12 -> swap), and name, village, branch, product code, route and deal amount (within Rs 1) match. Two
customer names differ in the Loan sheet (1004765411, 1003243438): the Transfer file's name is used. Masters: 3 dealers added (Shasti,
Sameer rana, Bhojraj Nayak); typos mapped (Ofiice -> Office, Saranagrh -> Sarangarh). Bitrix stage / remark / responsible are kept in
`cases.extra.migration`. Still to migrate from the file: tab "Login" (planned / actual / status) and later pages.

**Page by page from the Google Sheet `135WhRS5DyBpHq6Y3hARquOQ5hLbGrytE9Uz55EXEW9A` and `Transfter Data.xlsx` (2026-12-02).** Only rows
that are Done in the sheet move on; the rest stay pending. Planned Date = Timestamp on every visit for now (temporary, until data
comes through the normal flow). Excel date cells have day and month swapped (swap when day <= 12); a sheet date earlier than the
case's arrival at that page is set to the arrival time.
- Document Receive: all 1,342 done (actual = sheet Timestamp). Document Verification: all 1,342 done (actual = tab "Name Check"
  Actual; 83 cases absent from the tab use the arrival time; Yes = four documents ticked Verified; No = done with a remark).
- Login PMSG (tab "Login" of Transfter Data): 1,260 Done, 82 pending. Done cases are on Payment Work Start and Survey List.
- Payment Work Start (tab "Payment Work Start"; its column order is BP SC, Cash or Loan, Planned, Actual, Status, Time Delay,
  Corridor): 912 Done (727 Loan -> JanSamarth, 185 Cash -> Ask 90% Payment), 348 pending; VIP corridor = Special.
- Name Correction: the 186 BP SC with Name Check = No were moved back to Name Correction (124 pending) and the 62 whose "Get Name Correct"
  is Done went on to Make Agreement (Name Correction done, actual = sheet date). These 186 cases got workflow_version 3
  (Login -> Name Correction -> Agreement -> Survey / Payment); their earlier done visits stay as history.

- Make Agreement: the 62 cases that finished Name Correction were marked done (no agreement data in the sheets: actual = arrival
  time) and sent on: 50 Loan -> JanSamarth and 3 Cash -> Ask 90% Payment (their Payment Work Start is Done in the sheet), 9 ->
  Payment Work Start. Rule agreed with the owner: only Name Check = Yes, or No -> Name Correction (Get Name Correct Done) -> Make
  Agreement, may show on later pages. The 82 BP SC missing from the "Name Check" tab and 1 with a blank Yes / No went back to
  Document Verification (pending); the 124 whose Get Name Correct is not done wait at Name Correction.

**Issues sheet (2026-12-02):** `issue_tracker` holds all 49 sheet rows (46 imported on 2026-11-30, 3 new + 1 assignment
added on 2026-12-02, matched on the sheet's Key). Row `k1796043040798` (BP SC 1003944562) is pending at assign: the sheet shows its
resolution Done before it was reported and with no assignment, so that date was not imported. A recheck of the 5 process sheets
on 2026-12-02 found the database identical to the build output; the sheets have new data since the build (16 new BP SC in Login,
~28 step dates, a few branch / deal edits) that is not synced yet.

Source: the 6 Google Sheets (Login PMSG, Site Survey PMSG, Loan & Dispatch, Cash & Dispatch, Installation PMSG,
PMSG Issues and Problems), read as xlsx exports on 2026-11-30. Nothing was written to the database yet.

## 1. BP SC Number is the key

| Sheet | Rows with BP SC | Unique | Duplicates | Notes |
| --- | --- | --- | --- | --- |
| Login FMS (master list) | 1343 | 1338 | 5 | 873 ten-digit (Chhattisgarh), 469 twelve-digit (Odisha), 1 text "sc number pending" |
| Survey FMS | 403 | 401 | 2 | all inside Login |
| Loan FMS | 1134 | 1114 | 20 | 1 `#VALUE!`, 5 not in Login |
| Cash FMS | 227 | 224 | 3 | 1 not in Login; 6 BP SC are in both Loan and Cash |
| Install FMS | 735 | 734 | 1 | 1 not in Loan or Cash |

- Login FMS is the master: every other sheet's BP SC is in it, except 5 (Loan) + 1 (Cash).
- Excel stores the number as `1006613785.0`: strip `.0`, keep as text (never a number). State = 12 digits means Odisha.
- `cases.bp_sc_number` is unique, so duplicates must be merged: one case per BP SC; the later row is a re-visit.
- Conflict to decide: 6 BP SC are in both Loan and Cash (payment mode changed). Login's "Cash or Loan" column decides.

## 2. What we bring

### cases (one per BP SC)
| Sheet column | Supabase | Mandatory? | Note |
| --- | --- | --- | --- |
| BP SC Number | `bp_sc_number` | yes, unique | cleaned text |
| Customer Name | `customer_name` | yes | trim |
| Village | `village` | no | |
| Timestamp | `timestamp` | yes (default now) | |
| Product Code | `product_code` | no | 153 different values, messy ("3kw Tata", "CG 3 KW"): keep raw text, do not add to masters |
| Branch | `branch` (FK to masters) | no | 6 codes SPL / PDM / RGH / SGH / BGH / RPR: add to masters first |
| Dealer | `dealer` (FK to masters) | no | 312 spellings of the same names: clean first or put in `extra` |
| Liaisoning | `liaisoning` (FK) | no | only 230 filled; Office / office / OFFICE to one value |
| Route | `route` (FK) | no | 24 values, typos (Saranagrh, Jharbandh / Jharband) |
| Deal Amount | `deal_amount` | no | 1308 filled |
| Cash or Loan | `preferred_payment_mode` + Payment Work Start | no | |
| Bitrix Stage / Remarks / Responsible Bitrix | `extra` only | no | Bitrix is removed from the system; kept only to decide the stage and lost / hold |
| mobile, address, kW, subsidy, lead source | empty | no | not in any sheet |

### Step history (case_steps + page detail tables)
Every FMS step has Planned / Actual / Status / Time Delay. Mapping: Planned to `planned_date`, Actual to `actual_date`,
Status Done to a finished visit, Time Delay is not stored (it is computed from planned and actual).

| Sheet | Pages filled | Page fields available |
| --- | --- | --- |
| Login FMS | Document Receive (Timestamp), Document Verification (Name Check Yes / No), Login PMSG, Name Correction, Payment Work Start | Login Check Yes / No, Cash or Loan, Corridor (Regular / VIP) |
| Survey FMS | Survey List | Surveyor (Arun etc.), planned / actual only. **The survey report answers do not exist in the sheet** |
| Loan FMS | Bank File Ready, Loan Issue Resolution, File Submission, First Installment, Receive DP, Dispatch | Bank, Branch, Bank Quotation, Responsible Person, Issue text, Amount, DP Amount |
| Cash FMS | Ask 90%, 90% Received, Check for Approval, Cash Dispatch | Yes / No, SN - Approver |
| Install FMS | Assign Installer, Inspection File, Meter Installation, Generation & Wifi, Tariff Check | Installer Name, Working Remarks |

### Sheets we do not migrate
`Product details` (346 products: the system has no products table yet), `VIP`, `Manual`, `Sheet4`, `Config`, `Holidays`,
`Form responses` tabs (only a copy of BP SC + product code; the Login one has location photo links, optional).

## 3. Fields the sheets do not have (cannot be filled by migration)
These stay empty for migrated cases. They are not mandatory in the database, but the page forms treat them as
mandatory, so an old case that is opened and re-submitted must fill them:
mobile, address, email, state (derived from BP SC length), kW, subsidy, document files (Aadhaar, PAN, Passbook, Bijli Bill),
survey report answers and photos, agreement, receipt number / amount / signed file, dispatch material list, DCR files.
Database NOT NULL columns are only `bp_sc_number` and `customer_name`, so the insert itself works.

## 4. Stage of a migrated case
Derived, in this order: Bitrix Stage "Deal lost" (246) or "Deal on Hold" (100) = not an active case (needs an owner decision:
the system has no lost / hold status on cases); otherwise the first step whose Actual is empty in the sheets, in the order
Login, Survey (parallel), Payment Work Start, Loan or Cash steps, Dispatch, Installation steps, then Closure; "Archive Done" /
"Warranty" = Completed.

## 5. PMSG Issues and Problems: what the sheet really does
The sheet is a separate tracker, not a send-back-to-Document-Receive flow:

| Sheet | Meaning |
| --- | --- |
| Date | when the issue was reported (from a Google Form) |
| Consumer Number | the BP SC Number (the key) |
| Customer Name, Issue, Remarks (from form), Attachment | the report; the form also has Bank, Branch, Dealer |
| Step 1: Assign to Responsible Person (Khushboo, check daily, 8 working hours) | Responsible Person, Working Remark, Planned / Actual / Status |
| Step 2: Resolution (Responsible Person, 40 working hours) | Planned / Actual / Status |
| Key | form timestamp key |

Today the app opens an issue from any step and moves the case to Document Receive. The sheet's logic is: report issue ->
assign a responsible person (TAT 8 h) -> resolution (TAT 40 h), the case does not move. 46 issues in the sheet.
Proposed: keep the current send-back for document / login problems, and add the sheet's flow as the "Issues and Problems"
page (reported date, BP SC, issue, remarks, attachment, responsible person, assign step, resolution step, working remark).
Needs the owner's decision (see the questions in the chat).

## 6. Master values to add before import
Branch codes (SPL, PDM, RGH, SGH, BGH, RPR), the real dealer, route, liaisoning names (cleaned), banks (SBI, PNB, BOB, CRGB,
IDBI, IOB, CBI ...), installers and responsible persons. Without them the foreign keys reject the rows.

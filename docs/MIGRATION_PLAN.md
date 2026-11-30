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

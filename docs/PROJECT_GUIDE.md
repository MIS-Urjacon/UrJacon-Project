# Urjacon Process System: Project Guide

The rules, design standards and conventions for this project. Read this before
changing anything. Keep it updated whenever a rule changes.

## 1. What this project is

A dummy of the Urjacon PM Surya Ghar process system. A customer starts as a
**lead**. Only a confirmed lead with the core document packet becomes a
rooftop-solar **case**, which then moves through a fixed pipeline of **steps**.
Each case step has its own page, popup form, and Pending / History tabs. The full business flow is in
`Urjacon_Process_System_Design_Reference_5.html` (31 steps, 7 stages). We build
it one step at a time, in the order the owner provides.

The signed-in home page is `/dashboard`, an operational command center built
from the same lead and case records. It is read-only and does not duplicate data.

Decisions already made by the owner:

- **Bitrix stage is removed.** It does not exist in this system.
- Replies to the owner are in Hinglish (Hindi in English letters).
- **Do not change existing output when adding something new.** Only touch what
  the request is about.

## 2. Tech stack

- Next.js 16 (App Router), React 19, **JavaScript** (no TypeScript)
- Tailwind CSS 4, `lucide-react` icons
- Storage: Supabase when configured, otherwise a local JSON file + upload folder
  (dev). See section 8.

Next.js 16 differences that already caused errors here:

- Do **not** `export const dynamic = ...` in route files (`cacheComponents` is on).
- Route `params` is a Promise: `const { id } = await params`.
- Do not call `new Date()` during render in a prerendered component. Set it in
  `useEffect`.
- Read `node_modules/next/dist/docs/` before using an API you are unsure about.

## 3. The pipeline

### Current reference-aligned flow (authoritative)

The live workflow is defined only in `lib/workflow.js`; route components must
not hard-code the next step. The current sequence is:

1. **Intake:** Lead -> Lead Tracker -> Quotation & Documents.
2. **Verification:** Document Verification & Name Check -> Login PMSG -> Site
   Survey -> Payment Work Start. A correction keeps the case and its data on
   Document Verification; Login is opened only after every required document
   is marked Proper.
3. **Payment branch:**
   - **Loan:** Agreement -> JanSamarth -> Bank File Ready -> Bank Submission ->
     Loan Issue Resolution -> First Installment -> DP -> Accounts Cash Receipt
     -> Dispatch.
   - **Cash:** Ask 90% -> Payment Received check -> conditional Director
     Approval -> Accounts Cash Receipt -> Cash Dispatch.
   - **Subsidy Cheque (Odisha only):** Subsidy Cheque Documents -> Accounts
     Cash Receipt -> Cash Dispatch.
4. **Installation and inspection:** Assign Installer -> Installation Pending -> Bill & DCR -> Portal Installation Submission, then by
   state (2026-12-14, `installPath` in `lib/workflow.js`): **Chhattisgarh** Meter Installation -> JE Site Inspection -> Plant
   Commissioning; **Odisha** Inspection Pending -> Plant Commissioning. After commissioning **Loan** goes straight to Final 30%;
   **Cash / Subsidy Cheque** continue to Portal Inspection Approval. Cash then completes Tariff Check; Subsidy Cheque goes
   directly to Subsidy Redeem.
5. **Closure:** Loan first completes Final Bank File and Final Bank Payment, then Subsidy Redeem -> Subsidy Disbursal ->
   Balance Clearance. Cash must complete Balance Clearance before Subsidy Redeem -> Subsidy Disbursal. Subsidy Cheque runs
   Subsidy Redeem -> Subsidy Disbursal -> Cheque Deposit -> Balance Clearance. Every route ends at Warranty & Handover -> Completed.

Site Survey is deliberately before Payment Work Start, and its material/report
data is carried forward to Dispatch. The payment, dispatch, installation,
inspection and closure gates follow the design reference business rules. (The Process Reference and Reports pages were removed
from the system; the rules stay in this guide and in `lib/workflow.js`.)

### Latest flow decisions (override older text below where they differ)

- **Lead Tracker is not linked to Quotation.** Responses: Call back later, Visit required, **Document given**
  (the lead goes straight to Document Receive; no quotation, product code or kW needed), Not interested. No
  quotation pill / button there.
- **Lead Tracker shows a quotation icon once a quotation was sent** (read only): the **Quotation** column has just an icon that
  opens the latest quotation (its Sent status is inside the popup); nothing is shown for a lead that has no sent quotation. It never moves
  the lead or changes the response options. The Lead Tracker popup shows the same status ("Quotation sent (R1)" or "Quotation not sent", the sent date and the icon).
- **Quotation is standalone** (`/quotation`): choose a BP SC Number, fill the 11-page proposal (UrjaCon Proposal
  Studio format: `components/leads/ProposalBuilder.js` + `ProposalFrame.js`, engine in `lib/proposal/engine.js`),
  Submit sends it. It never changes the lead's stage, outcome or follow-ups. **BP SC Number is optional on a lead** (owner decision, 2026-12-07: the real number often arrives with the documents).
  Add Lead / Update lead and the Lead Tracker handover leave it empty if unknown; it is then **mandatory at Document Receive**
  (an input always shown in the popup, pre-filled when the lead had it, required and editable, with the same consumer-data suggestions as the Lead form (`components/leads/BpScField.js`, picking one fills only the number); `documentReceive` validator in `lib/validate.js`; `/api/cases/[id]/submit` saves it on
  the case, rejects a number already on another case). Quotation > "Lead with BP SC Number" lists only leads that have one (a lead
  without it can use "New client").
- **The case price is set at Document Receive** with plain inputs (`components/steps/DocumentPricing.js`): System
  Size (kW), System Price incl. GST, Central / State subsidy, Product Code, System Type, Panel, Brand. The server
  cleans them (`pricingFromInput` in `lib/proposal/lead.js`, called by the `documentReceive` validator) and writes
  `dealAmount`, subsidy, `kwWanted`, `productCode` on the case in `/api/cases/[id]/submit`. Later steps keep reading
  those case fields. Quotation prices are not used for cases.

- **Login -> corrections -> Agreement -> Survey / Payment (workflow version 3, all new cases).** The Login PMSG
  popup has Submit, Name Correction, Owner Change and Cancel. Submit sends the case to the **Agreement** page
  (`agreementUpload`, now in the main flow for every payment mode). Name Correction / Owner Change (`/name-correction`,
  `/owner-change`, `nameCorrection` / `ownerChange` in `PROCESS_CONFIG`) need a remark on Login, and after them the case
  goes to the Agreement. **Survey List opens as soon as Login PMSG is done** (owner decision, 2026-12-08; `surveyOpen` in `lib/workflow.js`, the same rule in
`lib/pipelineQueries.js`) and runs in parallel with the corrections, the Agreement and Payment Work Start; it sits right after Login PMSG in the sidebar. Payment
Work Start still follows the Agreement, and Dispatch stays blocked until the Survey List is done. The Survey List table and popup show the **Login Remark**.
  Loan cases then start at JanSamarth (no second agreement). Cases made before this keep the old order
  (`agreementFirst(row)` in `lib/workflow.js`); a case that has not logged in yet is upgraded when Login is submitted.

- **Survey List popup** also asks the owner's survey Google Form questions (`lib/surveyFields.js`, used by
  `components/steps/SiteSurveyForm.js` and the `siteSurvey` validator): Electrical system (Phase Type, Connection
  Category, Meter Type), Roof evaluation (type, mounting, structure size, orientation, Cement/Gitti/Balu, condition,
  age, usable area, shading, access), Cable distances (panel-inverter, inverter-DB, ventilation, earthing, Wi-Fi/LAN),
  Site logistics (vehicle access, ladder, storage, obstacles, tentative install date) and the Photo checklist with a
  required survey photos (one PDF or up to 5 images, each max 5 MB, the upload limit) and Surveyor Remarks. BP SC number, address, system, panels etc.
  are not asked again: they are in the "Important details" block.

- **No Status dropdown in Loan, Cash, Installation and Closure popups.** Submitting the popup completes the step
  (`simpleStep` in `lib/validate.js` always saves `workStatus: Done`; configured steps get `noStatus` in `lib/processConfig.js`).
  Still there on purpose: Accounts Cash Receipt's **Receipt Status**, the Yes / No answer of 90% Payment Received, the
  **Balance Status** in Warranty, and the Name Correction / Owner Change pages. **Bank File Ready** now holds Bank, Branch,
  Bank Quotation and Responsible Person (`EXTRA_FIELDS.bankFileReady`); **File Submission in Bank** only asks for the
  submitted file (`submissionFiles`). Bank columns read Bank File Ready first, then File Submission for older cases.

- **Loan money and dispatch.** PHS & Loan Decision has only Loan Decision (no home visit date). Bank 70% asks
  "Bank 70% Amount Received" and Down Payment asks "Down Payment Received"; the Down Payment popup shows the bank 70%
  already collected and the balance after it. Dispatch (Loan) has no TPWODL / meter-charge fields; Dispatch (Cash / Subsidy
  Cheque) keeps only the TPWODL Reference for Odisha. The **Material List** with quantities is built by `lib/materials.js`
  from the system (panels, inverter) and the Survey List answers (structure, DC / AC / earthing cable metres), shown as a
  table in the Dispatch popups and used as the editable Material List text.

- **Login PMSG > Upload MIS tab** (`components/steps/LoginMisTab.js`, file reading in `lib/misFile.js`, tab hook `extraTab`
  in `StepPage`): **Export Template** downloads `login-mis-template.csv` (the portal MIS header: Application Number, Discom Name,
  Circle Name, Division Name, Sub Division Name, **Consumer Number (= the BP SC Number)**, Consumer Name, Mobile No., Proposed Capacity
  (kWp), Status, Submitted On, Reverification, Duplicate Sr. No.; headers are found by name, the old "BP SC Number" header still
  works); the user uploads that file as .csv or .xlsx (no library: CSV is parsed in the page, .xlsx with the browser's
  DecompressionStream; old .xls is not supported). Each Consumer Number is matched with the cases and shown as Logged in /
  Not logged in / Not in the system, with the system's own login status and a Check column, plus the cases pending at Login that
  the file does not mention. No case is changed. **The uploaded rows are also saved** in table **`login_mis`** (migrations
  `20261202100000_login_mis` + `20261202110000_login_mis_portal_columns`, model `LoginMis`, `lib/loginMis.js`, `POST /api/login-mis`; needs the database; Login PMSG page access):
  one row per BP SC Number (every column of the MIS above as text, `logged_in` from Status, file name, uploaded by, first / last
  upload, `upload_count`). Every later upload is checked against the saved rows: **New** (inserted), **Changed** (values differ:
  updated, `upload_count` + 1; the tooltip shows the earlier values) or **Already saved** (same values: not written). The tab shows
  these in a **Saved MIS** column and a summary line; if saving fails the check still shows. A BP SC repeated in one file keeps
  its last row.
  Below the upload result the tab always shows the **Saved MIS** table (`components/steps/SavedMisTable.js`): every saved row with
  every MIS column, the matching case (customer, case ID) and its System Status, **server-side pagination** (100 / 500 / 1000 rows,
  `GET /api/login-mis?list=1&page=&pageSize=&q=&group=all|in|out`, `listMis` in `lib/loginMis.js`), search over the MIS columns and
  the customer, filters All / In the system / Not in the system, phone cards. It reads again after each upload. The portal's Status
  is the stage of an application that already exists ("Installation (Pending)", "Subsidy Disbursal (Disbursed)" ...), so
  `misLoggedIn` counts any status as logged in unless it clearly says not logged in / rejected / cancelled; `login_mis.logged_in`
  follows the same rule.

- **Short choice lists are tick boxes, long ones stay dropdowns.** The shared `components/Select.js` (`DropSelect`, used by every
  popup form) shows a field with 2 to 4 options as round **radio buttons** (one answer only; real checkboxes stay square) and keeps
  the dropdown for 5 or more options or a single option. Pass `variant="dropdown"` to keep a dropdown whatever the number
  (the BP SC Number picker on Quotation does).

- **Consumer data import (Leads > Import) and BP SC Number suggestions.** The **Import** button next to Add lead
  (`components/leads/ConsumerImport.js`) takes a DISCOM Excel such as `BWED JULY Data.xlsx` (.xlsx or .csv) and saves it
  in table **`suggestion_data`** (migrations `20261127070000_discom_consumers`, renamed by `20261127090000_rename_to_suggestion_data`): **SCNO -> bp_sc_number, NAME ->
  customer_name, ADDRESS_1 -> village, MOBILE_NO -> mobile_number (all four required; mobile since migration
  `20261127080000_consumer_mobile_required`)**; the BWED Billing file's optional columns are kept too (owner decision, 2026-12-08;
  migration `20261208110000_suggestion_data_section_ph_cd_arrears`): **SECTION_NAME (file col B) -> section_name, Ph (H) -> ph, CD (N) -> cd,
  TPWODL_ARR_<month> (Z) -> tpwodl_arrear, PRE_VESTING_ARR_<month> (X, the Wesco arrear) -> wesco_arrear**. They are optional (a file without them
  still imports; the month in the header does not matter, it is found by its prefix), are part of the Export template (after the four required
  columns) and show as a second line under each BP SC Number suggestion (section, phase, CD, TPWODL and Wesco arrears). A row without them keeps the
  values saved earlier; importing the file again fills them for existing rows. Nothing else is kept
  for now. In the popup: choose the file (and the sheet when it has several), **View** shows the first 100 rows of that
  file as they will be imported (rows that will be skipped in red, the empty column marked), **Import** saves it with a
  progress line, then New / Updated / Unchanged / Skipped counts. Columns are found by header name, so their position does not matter: either the DISCOM header (SCNO, NAME,
  MOBILE_NO, ADDRESS_1) or the table column name (bp_sc_number, customer_name, mobile_number, village), in .xlsx or .csv
  (comma, semicolon or tab). The popup lists the sheets that have them. Its **Export** button downloads
  `suggestion_data_template.xlsx` (`lib/xlsxWrite.js`, no library): one bold header row with the table column names, the
  BP SC Number and mobile columns formatted as Text so Excel keeps 12-digit numbers exactly; fill it and import it. The file is read in the browser as a stream (`lib/xlsxStream.js`, ~2 lakh rows in seconds, no library) and sent
  in parts of 2000 rows to `POST /api/consumers/import`, which checks every row again (`lib/consumers.js`) and upserts on
  the SCNO (importing again updates changed rows only). Rows with SCNO, NAME, ADDRESS_1 or MOBILE_NO empty are skipped
  and counted (July BWED sheet: ~57,000 of 2,01,252 rows; 53,071 have no MOBILE_NO, ~4,000 no ADDRESS_1, whose village
  is in ADDRESS_2). In Add lead / Update lead the BP SC Number
  field lists matching SCNOs after 3 digits, the full number too (`GET /api/consumers?q=`); click, or arrows + Enter, picks
  one and fills Customer Name, Mobile Number and Village from it (still editable). Import and suggestions need a
  lead-writer role; the table has RLS and no audit trigger.
  Its prefix index (`text_pattern_ops`) is on the primary-key column, which `prisma migrate diff` wrongly reports as
  missing: ignore that line (`prisma migrate deploy` is not affected).
- **Leads > Import has two imports (owner decision, 2026-12-18).** The **Import** button opens one popup (`components/leads/ImportDialog.js`) with two options, each labelled by what it does: **Lead import** ("Creates leads": new leads for Leads > Open) and **BP SC Number suggestions** ("Creates no lead": the DISCOM consumer data of the note above, `ConsumerImport`, unchanged). Both stay mounted, so a running import continues when the other option is looked at. **Lead import** (`components/leads/LeadImport.js`, rules and columns in `lib/leadImport.js`, used by the browser and again by `POST /api/leads/import`, `sqlInsertImportedLeads` / `sqlOpenLeadMobiles` in `lib/sql.js`; needs the database and a lead-writer role): .xlsx or .csv, read in the browser and sent in parts of 500 rows. **Required in every row:** `customer_name`, `mobile_number`, `lead_source` (Field Visit / Office / Incoming Call), `village` (the same four as Add lead). **Optional:** `state` (Odisha / Chhattisgarh), `email`, `address`, `bp_sc_number` (digits; 12 for Odisha, 10 for Chhattisgarh when State is given), `product_type` (On-grid / Hybrid), `connection_type` (Domestic / Commercial), `system_size_kw`, `monthly_bill`, `branch` (must be in Settings > System Masters > Branch), `lead_temperature` (empty = Follow up Required), `remark`, `lead_date` (dd/mm/yyyy or yyyy-mm-dd, India time, not in the future; empty = import time). Headers are found by column name, label or alias (case, spaces and "_" do not matter). **Export template** (`buildWorkbook` in `lib/xlsxWrite.js`, additive; `buildXlsx` is unchanged) downloads `leads_import_template.xlsx`: sheet **Leads** (required headers yellow, optional grey, Text format for mobile / BP SC / date) and sheet **Instructions** (every column: Required / Optional, what to enter, allowed values, example, and the rules). The popup also lists the same columns, with a **View** of every row (invalid rows red with the reason). Every imported lead is made like Add lead makes one: `open`, stage `new`, `created_by` / `agent` = the signed-in user, **no assignment**, no WhatsApp; `extra.leadImport` = {at, by, file} marks which import made it. **Not imported (counted and downloadable as "skipped rows"):** an invalid row, a mobile number that already has an **open** lead (last 10 digits, so +91 variants match too), and a mobile number repeated earlier in the file. A part that fails to save saves nothing of that part; importing the file again does not duplicate leads (their mobile numbers are then open leads). To undo an import: delete the leads whose `extra->'leadImport'->>'file'` is that file name and `created_by` is the importer.
- **Lead import opens an editable review table right after the file is chosen (2026-12-18).** The column guide is shown only before a file is chosen (toggle "Show column guide" afterwards). Every row of the file (up to 20,000) opens in an editable grid (`components/leads/LeadImport.js`): required columns carry a red `*` in the header, each cell is an input (a dropdown for Lead Source, State, Product / Connection Type, Branch master, Temperature), a wrong cell has a red ring, and a **Check** column says OK or the reason. Tabs **All / Needs fixing / Ready**, pagination, a remove button per row. Rows are re-checked live with the same rules as the server (`cleanLeadRow`, which now also returns `fields` = the wrong column keys; a mobile repeated in the file is flagged); open-lead mobiles are checked by `POST /api/leads/import` with `dryRun: true` (nothing saved) right after upload and when the mobile is edited. **Import N leads** sends only the ready rows (parts of 500); imported rows leave the table, the rest stay to be corrected and imported again; "Download the rows not imported" still exists.
- **Excel import is a permission (owner decision, 2026-12-18).** The Import button of Leads (both options: Lead import and BP SC Number suggestions) is shown, and `POST /api/leads/import` and `POST /api/consumers/import` accept the call, only for **admin, PC** and users the admin gave **Excel import (Leads page)** in Settings > Users > Edit user (below Page access). It is the extra key `leads-import` (`IMPORT_PERMISSION`, `canImportLeads` in `lib/access.js`, `requireLeadImporter` in `lib/session.js`) kept in the user's `pages` list (no migration); a role default never includes it, so everyone else loses the button and gets 403 "You do not have permission to import". The user also needs a lead page (Leads) to write leads. `GET /api/consumers` (the BP SC suggestions in Add lead) is unchanged. Upload MIS and System Masters import keep their own rules.
- **Record numbers of 5 or more digits (2026-12-18).** `next_record_id` (migration `20261218100000_record_id_five_digits`) padded with `lpad(n, 4, '0')`, and `lpad` CUTS a longer text: number 10000 became `L-1000` (already used), so after `L-9999` every new lead / case / user failed with "could not find a free lead number". Numbers of 10000 or more are now written as they are (`L-10000`, `C-10000`); below that the 4-digit format is unchanged. A script that tests the function must restore the sequence afterwards (`setval`): sequences are not rolled back with a transaction.
- **Lead form rules (owner decision, 2026-12-08).** **Village is required** (form + `POST` / `PUT /api/leads`; a direct quotation is exempt). **Lead Source** has only **Field Visit, Office, Incoming Call** (an older lead keeps its old value selectable). **Agent / Field Staff is hidden** in the popup: the server still saves the signed-in user as `agent`, and every lead table shows it in the **Submitted By** column. **BP SC Number length follows the State**: Odisha 12 digits, Chhattisgarh 10 digits (optional, checked only when filled; `LeadForm` and `validateLead` in `lib/leads.js`). The **Leads** table has a **Details** column right after Action (`renderDetails` in `components/leads/LeadTable.js`): the eye button opens a popup with every column of that row. The same **eye Details column** (right after Action, before Customer) is now on **every table page**: case step pages (`StepPage`, Pending and History), Lead Tracker / Quotation (`LeadPipelinePage`) and Issues & Problems; the button and popup are `components/RowDetails.js` (`DetailsButton`, `DetailsModal`). The popup lists every column of that row. Assign Work and the Login PMSG > Saved MIS table have it too (first columns). The eye makes **no request**: the popup is built only for the clicked row from the data the page already loaded (one server page at a time), nothing is computed for the other rows.
- **Lead form: Village comes from the BP SC Number suggestion**, not from the live location (owner decision,
  2026-11-28). **Capture Live Location** only saves latitude / longitude / accuracy and opens the site-photo camera.
  The old location-to-village lookup (`/api/village`, Google / OpenStreetMap / VoiceOfVillage, `VILLAGE_API_KEY`,
  `GOOGLE_MAPS_API_KEY`) was removed.

- **Lead Tracker has a Planned Date column** (`app/call-tracker/page.js`): it is the lead's next follow-up (the created date for a new lead), so it moves whenever the follow-up date changes.

- **Lead Tracker "Document given" has no document tick boxes** (Aadhaar, PAN, ...): Document Receive receives and checks them. The handover asks BP SC Number (optional), Branch, Dealer, Liaisoning, Route (+ Ownership Document for Odisha), state (required) and email (optional, 2026-12-08: the Add lead form has it optional, so the handover must not demand it).

- **Quotation without a BP SC Number (new client).** The Quotation page has two choices: **Lead with BP SC Number** (as before) and **New client (no BP SC Number)**. The second one opens the same proposal builder with nothing chosen; customer name, mobile and address are typed in the proposal, and Submit calls `POST /api/leads/quick-quotation`, which keeps the record with `status: "quotation"` (source "Direct quotation") and then sends it like any quotation. Because its status is not `open`, it never shows in Leads, Lead Tracker, Dashboard or Reports; it appears only in Quotation > History, where View and Revise work as usual (the send, revise and update routes accept status `quotation`). Mobile is optional for it.

- **Document Receive has an optional Remark** (saved as the step's `remark`, shown in its History and in the Document Verification popup).
  **Received documents can be seen, downloaded and printed** (`components/steps/CaseDocuments.js`): pictures of Aadhaar, PAN, Passbook,
  Bijli Bill, the terrace photo and the Ownership Doc / Salary Slip (new optional upload in the Document Receive popup, up to 3 files,
  saved as `ownershipFiles`) are shown as **icons only**: click the icon to open the file, with Download and Print beside it, plus
  Print all (one picture per page; a PDF opens in its own tab). Document Verification shows it open; Login PMSG, Name Correction, Owner Change, Make Agreement, JanSamarth, Bank File Ready and File
  Submission show it collapsed under Important details (`DOCUMENT_STEPS`). Nothing appears for a case with no documents.
- **Name Correction / Owner Change** (owner decision, 2026-12-08): the popup (`components/steps/CorrectionFileForm.js`) first prepares the file
  (corrected name / new owner, document, remark) and **Mark File Ready**: only the status becomes "File Ready" and the case stays on the page
  (`row.correctionFile`, action `file-ready` of `/api/cases/[id]/submit`). Then **Assign** on the list shows **every active employee** (the
  normal dialog); assigning does **not** move the case: it stays in Pending for admin and the chosen employee ("Assigned for Completion"),
  who opens it and presses **Complete & Send to Make Agreement** (action `submit`; allowed for the assigned employee or admin / management, only
  after an assignment made after File Ready). Only then the case moves to Make Agreement and this page's History.
- **Owner Change renames the case** (owner decision, 2026-12-08): when it is completed, `cases.customer_name` becomes the **new owner's name**
  (every page shows it) and the earlier name is kept: `owner_change.previous_owner_name` (History columns **Old Owner Name** / **New Owner Name**)
  and the case's `previousCustomerNames` (in `extra`). Popups show "Old name: ..." under the Customer in the summary strip, tables show it
  as a tooltip on the customer name (one value per column). Migration `20261208100000_owner_change_previous_name`.
- **Document Receive popup** hides **Product Code** in its top summary strip (`CaseSummary hide={["Product Code"]}`; other popups keep it):
  the code is picked in the pricing block of the same popup (`DocumentPricing`, shown there only when the lead did not already have one).
- **Lead Tracker "Visit required" asks the Office** (owner decision, 2026-12-07): an **Office Code** dropdown and a read-only **Office Address**.
  The list is **Settings > System Masters > Office** (code + address; add, edit, remove; table `offices`, `lib/offices.js`,
  `GET / POST / DELETE /api/offices`, `components/settings/OfficesPanel.js`; migration `20261207110000_offices_and_visit_office`). The choice
  is kept with that interaction (`call_tracker.office_code` / `office_address`, follow-up keys `officeCode` / `officeAddress`; the server takes
  the address from the master) and shown in the interaction history and, when any visit has one, an Office column in Visit history.
  Required only while at least one office exists.

- Lead Tracker's "Document given" **Branch, Dealer, Liaisoning and Route are real dropdowns** (System Masters lists, `Pick` in `components/leads/DocumentPacket.js`); the Document Receive popup's Lead details also shows **Liaisoning**.

- A Document Receive case saved with a document correction shows the status **Need correction** (red) instead of "On hold"; other pages keep "On hold".

- The **Assign work** popup has a search box (name or role) above the employee list.

- **Lead decisions are taken in Lead Tracker.** The Update popup on the Leads page only edits the lead's details (no Keep active /
  Mark as lost). Marking a lead lost is Lead Tracker's "Not interested". The one exception is a lost lead, whose Update popup still
  offers **Reopen lead**.

- **Loan / installation popup updates.** Assign Installer: Installer Name is a dropdown (Installer master) and the date is
  labelled **Installation Date**; Installation Pending pre-fills that date and the Installer (editable dropdown). Inspection
  Filing has **Route Lead Time (days)**. Meter Installation shows Lead Source and Lead Date (read only; older cases use the case date) and asks a Geotag Image
  (pre-filled from Installation Pending). Plant Commissioning no longer asks a Configuration Date. The Agreement step is named
  **Make Agreement** (page title and sidebar; route unchanged). Bank File Ready uses Bank Name, Branch Name, Quotation Amount,
  Route, Office and shows the assignee in the popup; File Submission shows Bank Name / Branch Name. PHS & Loan Decision:
  Sanctioned (needs Sanctioned Amount) or Rejected (needs Rejection Reason; the case stays on hold, H08).

- **JE Site Inspection.** No JE Visit Date input: the server saves the submit day. JE Approval is Approved or Rejected.
  Rejected needs a remark and works like Login Hold: the case goes to Document Receive with an issue ("Site / technical issue",
  the JE remark as description). After Document Receive and Verification it returns to JE Site Inspection, which shows the
  earlier rejection and asks the result again.

- **Portal Inspection Approval.** Reverification and Duplicate Serial No. are removed. Status is Approved (needs the Portal Approval
  Date) or Revert (needs a remark): Revert sends the case to Document Receive as an issue ("Portal / DISCOM issue"), exactly like a
  JE rejection, and it returns to Portal Inspection Approval after Document Verification.

### Lead management (before the case process)

Stage A is split into three operational pages. Leads are stored separately from
cases in `data/leads.json` because they may be open or lost without ever
receiving a BP / SC Number or entering operations.

- **Lead (`/leads`, Step 1):** Customer Name, Mobile Number and Lead Source are
  required. It captures the source/customer details, browser live location
  (latitude, longitude, accuracy and capture time) and initial requirement.
  Agent / Field Staff is not typed by the user; the API stores the signed-in
  user's name from the authenticated session.
- **Lead Tracker (`/call-tracker`, Step 2):** Each Call / Visit / WhatsApp entry
  records customer response, remark, user, temperature and next call time.
  Call-back stays here; an interested customer moves to Quotation. Document
  receipt is not decided here. **Visit required** needs the visit date and **Visit By** (an active
  employee, `GET /api/staff`); the lead stays in Lead Tracker Pending and opens next time with
  Contact Type = Visit. Every interaction (call back, visit required with who went, visit
  result, quotation sent) is kept in the lead's interaction history, shown in full in the popup.
  In Supabase the per-interaction Visit By is kept in the lead `extra` (`followUpVisitBy`).
- **Quotation Sent (`/quotation`, Step 3):** Captures quotation reference,
  entity, system type, DCR/NDCR, On-grid/Hybrid, kW, price and subsidy. The
  system generates a printable quotation preview from these fields; supporting
  images/PDFs are optional Storage attachments. The quotation is saved and sent in one step (Submit). The printed quotation follows the owner's
  format (sample URJ/Q/26-27/0107): `lib/quotationFormat.js` (fields, defaults, payment terms
  per mode, styles) and `components/leads/QuotationSummary.js` (the document). Header with
  Ref / Date / Valid till, Prepared for / by, System (capacity, panels, inverter, included,
  meter), Price (price incl. GST, central and state subsidy, cost after subsidy), payment terms
  and signatures. Empty inverter / meter / panel count / included / terms use the defaults. A sent quotation can be revised only after recording a
  reason; the original and every sent R1/R2 version remain in revision history.
  `POST
/api/leads/[id]/send-quotation` is the delivery integration point: it records
  manual delivery now and will send the WhatsApp message when that integration
  is connected. **The Quotation page is only for making quotations.** Call
  Tracker has no "Send quotation" response. Quotation > Pending has no table: the
  quotation format is always shown (greyed out until a lead is chosen). The user selects
  a **BP SC Number** and that lead's details (customer, contact, source, brand, system)
  fill the quotation (`components/leads/QuotationWorkspace.js`); leads that are open,
  have a BP SC Number and no sent quotation (or a draft / revision) can be chosen. There is
  no Save Draft: **Submit** saves and sends the quotation in one step; after Submit the lead
  returns to Lead Tracker (stage `contacted`, quotation sent) and shows the latest
  quotation there. The customer response is taken only in Lead Tracker: **Call back
  later**, **Document given** (handover packet, then the case starts at Document
  Verification & Name Check) or **Not interested**. To change a sent quotation, click **Revise** on its
  row in Quotation > History: the Pending tab opens with that lead's quotation filled
  in and a required Revision Reason. On Submit the sent version is archived (R1/R2),
  the corrected one is sent, and Lead Tracker and every page show the latest version.
  Cancel leaves the sent quotation unchanged. Every sent version stays in revision history.
- **Lost:** A reason is compulsory. Lost leads stay in history and can be
  reopened.
- **Handover to Document Verification & Name Check:** Quotation reference and Cash/Loan mode
  are compulsory (BP / SC Number is optional until Document Receive). The handover document checkboxes (Aadhaar, PAN, Passbook, Electricity Bill, Terrace Geotag) are optional; Document Receive collects them. Handover links
  a new case through `leadId`; the case starts at Name Check. The expected
  payment mode is carried as a preference and pre-selected at Payment Work
  Start, where it can still be corrected.
- The Leads page has Open / Converted / Lost tabs, search and pagination.
- Direct case creation is disabled. The Name Check page no longer has an
  **Add case** button; every new operational case must come from a confirmed lead.

Defined in `lib/workflow.js` (`FLOW`). A case is in exactly one **stage**.

| #       | Step key                                 | Page (route)          | Popup fields                                                                                                                                                                                                                                                                              | Moves on when                                                                                                                                                                                             | Next                                                                            |
| ------- | ---------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 4–6     | `nameCheck`                              | `/name-check`         | Received Aadhaar, PAN, Passbook and Bijli Bill files; name and Proper/Correction Required check on each; Tata/Non-Tata; correction type and reason                                                                                                                                        | All 4 documents are saved, names match and every document is marked Proper; otherwise correction hold                                                                                                     | Login PMSG                                                                      |
| 7       | `login`                                  | `/login-pmsg`         | Login Check in PMSG (Login Done / Login Hold), hold reason (H02 / H03, full text), retry date, remark (no image upload)                                                                                                                                                                   | Login Done. **Login Hold sends the case back to Document Receive** (an issue is opened with the hold reason; Document Receive's default assignee gets it) and, once re-verified, it returns to Login PMSG | Site Survey                                                                     |
| 8       | `siteSurvey` (page name **Survey List**) | `/site-survey`        | Customer Name, Contact Number, Village (address), Survey Date, Surveyor Name (dropdown of employees, `GET /api/staff`), Smart Meter, Material Needed; the popup also shows the important case details (address, route, system, panels, inverter, payment mode, application no., map link) | Valid submit                                                                                                                                                                                              | Payment Work Start                                                              |
| After 8 | `paymentWorkStart`                       | `/payment-work-start` | Cash or Loan, Status (Done / Not Done), Corridor (Regular / Special)                                                                                                                                                                                                                      | Status = Done                                                                                                                                                                                             | **Loan** goes to Bank File Ready. **Cash** goes to Ask 90% Payment for Dispatch |

The core handoff is **Document Verification → Login PMSG**; once Login is done the case is on
**both Site Survey and Payment Work Start** (parallel: the case stage moves to Payment Work Start and the
survey stays open on its own page, `surveyOpen(row)` in `lib/workflow.js`; the survey owner sees it through
`lib/assign.js`). The survey can be filled any time before Dispatch, but **Loan Dispatch and Cash Dispatch are
blocked until the Site Survey is done** (`lib/validate.js`; the dispatch popup shows a red notice). The Site Survey address, contact number,
surveyor and survey date remain attached to the case and are displayed on both
Loan Dispatch and Cash Dispatch pages.

### Loan process (after Payment Work Start = Loan)

Defined in `LOAN_FLOW` in `lib/workflow.js`. Sidebar group "LOAN PROCESS".
The step names come from the owner's Google Sheet. That sheet was private, so
the popup fields below are **placeholders** until the owner gives the real
columns.

| #   | Step key                                       | Page (route)             | Popup fields (placeholder)                                                                                                              |
| --- | ---------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `bankFileReady`                                | `/bank-file-ready`       | Status, Remark                                                                                                                          |
| 2   | `loanIssue` (Loan Issue Cases Resolution)      | `/loan-issue-resolution` | Status, Remark                                                                                                                          |
| 3   | `fileSubmission` (File Submission in Bank)     | `/file-submission`       | Status, Bank (text), Branch (text), Bank Quotation (amount), Responsible Person (dropdown: Alok, Kishan, Pankaj, Mahesh, Akash), Remark |
| 4   | `firstInstallment` (Receive First Installment) | `/first-installment`     | Status, Amount Received, Remark                                                                                                         |
| 5   | `receiveDp` (Receive DP)                       | `/receive-dp`            | Status, Amount Received, Remark                                                                                                         |
| 6   | `dispatch`                                     | `/dispatch`              | Status, Remark                                                                                                                          |

- Status is Done / Not Done. **Not Done** needs a Remark and keeps the case in
  Pending (hold). **Done** moves it to the next loan step; after Dispatch the
  case goes to Assign Installer (Installation process). Amount Received is required when Status is Done.
- Extra fields per loan step live in `lib/loanFields.js` (`EXTRA_FIELDS`), used by
  both the form and the validator. They are required when Status is Done.
  File Submission in Bank is the only step with extras so far. The Responsible
  Person list is the banking team from the design reference; confirm it with the
  owner.
- All six use one shared form (`components/steps/SimpleStepForm.js`,
  `makeSimpleForm`), one shared page (`components/LoanStepPage.js`) and one
  shared validator (`simpleStep` in `lib/validate.js`). To give a step its own
  fields, write a dedicated form and validator for that step only.
- Routing is in `nextStage(step, row)` and `stepPath(row)` in `lib/workflow.js`.
  Never hard-code "next step" anywhere else.

### Installation process (after Loan Dispatch or Cash Dispatch)

Defined in `INSTALL_FLOW` in `lib/workflow.js`. Sidebar group "INSTALLATION".
From the owner's Installation Google Sheet (tab "FMS"; its Config tab says
working hours 10:00-18:00, Sunday off). Both Loan and Cash cases enter here after
their Dispatch; after Tariff Code Check they move to Closure.

| #   | Step key                                       | Page (route)                | Who        | How                                             | When (sheet) | Popup fields                            |
| --- | ---------------------------------------------- | --------------------------- | ---------- | ----------------------------------------------- | ------------ | --------------------------------------- |
| 1   | `assignInstaller`                              | `/assign-installer`         | Manoj      | WhatsApp in Daily Group                         | 24           | Installer Name, Status, Working Remarks |
| 2   | `inspectionFile` (Submit Inspection File)      | `/submit-inspection-file`   | Soniya     | Geotag, DCR, Work Completion, Inspection Report | 14           | Status, Remark                          |
| 3   | `meterInspection` (Meter Install & Inspection) | `/meter-install-inspection` | Satyakumar | Follow open sites & JEs daily                   | 96           | Status, Working Remarks                 |
| 4   | `generationWifi` (Generation & Wifi)           | `/generation-wifi`          | Arun       | Site visit & configuration                      | 24           | Status, Working Remarks                 |
| 5   | `tariffCheck` (Tariff Code Check, CG Only)     | `/tariff-code-check`        | Soniya     | CSPDCL portal                                   | 32           | Status, Remark                          |

- Status Done / Not Done like the loan steps (Not Done needs a Remark and keeps
  the case in Pending). Shared form `makeSimpleForm`, page `components/InstallStepPage.js`.
- "(CG Only)": the sheet shows this step Done for Odisha cases as well (12-digit
  consumer numbers, branches PDM/BGH), so it runs for **all** cases. Ask the
  owner if Odisha cases should skip it; the place to change is `stepPath` /
  `nextStage` in `lib/workflow.js`.
- The sheet's "Responsible Bitrix" and "Stage Bitrix" columns are not built.
  The "Form responses 1" tab (BP SC Number + Product Code) and "Sheet3" were
  not used.
- The "When" numbers are **working hours** (confirmed by the Config tab). TAT
  is still not applied (`TAT_DAYS` all 0).

### Closure (after Tariff Code Check)

Defined in `CLOSURE_FLOW` in `lib/workflow.js`. Sidebar group "CLOSURE".

| #   | Step key                         | Page (route) | Moves on when                                                      | Next      |
| --- | -------------------------------- | ------------ | ------------------------------------------------------------------ | --------- |
| 31  | `warranty` (Warranty & Handover) | `/warranty`  | Balance cleared, warranty complete and customer handover kit given | Completed |

- Balance Status is Cleared / Pending. Pending requires a remark, blocks
  warranty/document handover and keeps the case on hold.
- Balance Clearance shows the case Deal Amount as the total collectible amount.
  The user records the total received amount and the system calculates the
  remaining balance. Any remaining amount automatically saves H22 and keeps the
  case at Balance Clearance; only zero remaining balance opens Warranty.
- Warranty Type is Tata / Non-Tata. Tata requires a Tata Warranty Reference.
  Non-Tata requires Panel Warranty through DCR and Inverter Online Registration
  to both be Done.
- Warranty Date cannot be in the future. Customer Handover Kit Given must be
  Yes; the kit contains warranty documents, invoice and consumer-vendor agreement.
- Existing cases that reached Completed before this step was added move to
  Warranty Pending through the normal `lib/store.js` normalization rule.

### Cash process (after Payment Work Start = Cash)

Defined in `CASH_FLOW` in `lib/workflow.js`. Sidebar group "CASH PROCESS". Taken
from the owner's Cash Google Sheet (tab "FMS", readable once shared as "anyone
with the link"). The sheet has Who / How / When per step:

| #   | Step key                                        | Page (route)             | Who          | How                                                                  | When (sheet)    | Popup fields                             |
| --- | ----------------------------------------------- | ------------------------ | ------------ | -------------------------------------------------------------------- | --------------- | ---------------------------------------- |
| 1   | `cashAskPayment` (Ask 90% Payment for Dispatch) | `/cash-ask-payment`      | Ankita Ahuja | Call                                                                 | Whenever needed | Status, Remark (placeholder)             |
| 2   | `cashPaymentReceived` (90% Payment Received?)   | `/cash-payment-received` | Ankita       | Message in Finance Group                                             | 40              | 90% Payment Received? (Yes / No), Remark |
| 3   | `cashApproval` (Check for Approval)             | `/cash-approval`         | Chaitan      | Get Director approval, register signed, for dispatch without payment | 16              | SN - Approver (text), Status, Remark     |
| 4   | `cashDispatch` (Dispatch)                       | `/cash-dispatch`         | Manoj        | Dispatch Form                                                        | 24              | Status, Remark (placeholder)             |

- **Ask 90% Payment popup**: Status is only "Send For Approval" (no Done / Not Done) and there is a
  **Send payment details to customer** button (`POST /api/cases/[id]/send-payment-details`,
  `components/steps/SendPaymentDetails.js`, message text in `lib/caseDetails.js`). It records each send on the
  case (`paymentDetailsSent`, in `extra`) and opens WhatsApp with the message ready; it is the integration point
  for direct WhatsApp delivery later.
- **Customer Payment Date at Ask 90% (2026-12-14).** The Ask 90% Payment popup has an optional **Customer Payment Date** (the date the customer gave to pay; `paymentDate` in the `cashAskPayment` step data, kept in the page table's `extra`, checked by the `cashAskPayment` validator). Submit still moves the case to 90% Payment Received, which shows the date and the **Ask Payment Remark** in its Important details and table (`importantDetails`, `CARRY.cashPaymentReceived`); the date is also a column of Ask 90% History.
- **Important details** (`components/steps/CaseDetails.js`, content from `importantDetails(row, stepKey)` in
  `lib/caseDetails.js`) are shown at the top of the step popups (simple steps, configured steps, Login,
  90% Received, Balance Clearance, Warranty, plus the Document Receive / Survey List / Payment Work Start popups).
- **Accounts Cash Receipt** (`cashReceipt`) has no Status / Hold Reason Code. A **Receipt Status** dropdown
  (`RECEIPT_STATUS` in `lib/processConfig.js`) decides the result: **90% Cash Received** = proper, moves to
  Dispatch; **Cash Below 90%** = hold (H11), stays in Pending (remark required); **Dispatch Without Cash or
  Down Payment** = moves to Dispatch (H21), remark required (who approved, when the money is expected).
  Fields: receipt no., amount, date, signed by, signed receipt, optional invoice.
- **Branching**: step 2 answer **Yes** goes straight to step 4. **No** goes to
  step 3 first, then step 4. Yes/No is an answer, never a hold. Steps 1, 3, 4
  use Status Done / Not Done like the loan steps (Not Done needs a Remark and
  keeps the case in Pending).
- Routing is in `nextStage` / `stepPath` (`lib/workflow.js`). For a "Yes" case
  `cashApproval` is not on its path and is never shown for it.
- The sheet's "Responsible Bitrix" column is **not built** (Bitrix is removed
  from this system). Ask the owner if a responsible-person field is wanted.
- The sheet's "When" numbers (40, 16, 24) look like **working hours**
  (8 hours = 1 working day, Sunday off: sample rows match 40h = 5 working days,
  24h = 3). They are not applied: `TAT_DAYS` is still 0 for every step. Confirm
  the unit with the owner before turning TAT on.
- Cash step 3/4 use the same shared form as the loan steps
  (`makeSimpleForm`); `cashApproval` extra field is in `lib/loanFields.js`.
  Cash step 2 has its own form (`components/steps/PaymentReceivedForm.js`).
  Cash pages use `components/CashStepPage.js`.

- Order follows the approved operating sequence: verify documents, complete
  portal login, perform Site Survey, and then select/start the payment process.
  `nextStage` skips main steps already done, and `lib/store.js` moves older
  cases that were in Login/Name Check to the first unfinished step.
- New cases are created only by confirming a lead and start at `nameCheck`.
- **Hold**: a submit can be saved without moving on (Login Hold, name mismatch,
  Status Not Done). The case stays in that step's Pending tab with an "On hold"
  pill.
- Final stage name is `done` (label "Completed"): after Warranty & Handover.
- Workflow version 2 cases follow all newly added steps. Historical completed
  cases remain completed so a deployment does not unexpectedly reopen them.

### Document Receive (before Document Verification)

- A confirmed lead (Lead Tracker "Document given") creates a case at `documentReceive`
  (`/document-receive`, before Document Verification). It is not part of `FLOW`;
  `INTAKE_STEP` / `nextStage` in `lib/workflow.js` send it to Name Check.
- **Document Receive does the document work**: receive and upload Aadhaar, PAN, Passbook and
  Bijli Bill, name on each, Proper / Correction Required, Tata or Non-Tata, correction type,
  Received Through and Received Date. It also has **Payment Mode (Cash / Loan / Subsidy Cheque for
  Odisha)**, an optional **Terrace geotag photo** upload, and a read-only "Lead & quotation details"
  panel (pricing, subsidy, system, brand, dealer, route, contact; older cases read it from their lead).
  Payment Work Start keeps its own Payment Mode field and pre-fills it from Document Receive. A correction keeps the case here on hold; only all
  proper documents move on. The data is saved under `steps.documentReceive`; use
  `docData(row)` (older cases saved it under `nameCheck`) to read it.
- **Document Verification (`nameCheck`) only verifies**: the verifier sees the received
  documents (names, files, Proper tag) and ticks Verified on each. All verified = Login PMSG;
  otherwise hold with a remark. A Quote icon in both popups opens the quotation on demand
  (`components/steps/QuoteButton.js`).

### Issue Report (every step after Document Verification)

- Every step page after Document Verification (not Document Receive / Verification) has a
  checkbox in the Pending Action column; ticking rows shows **Report Issue (N)** in the
  table toolbar (next to Assign for admin / management), which opens
  `components/steps/IssueReportForm.js` for all ticked cases. Update stays its own button.
  Fields: Issue Type (`lib/issues.js`), Issue Details, optional files.
- `POST /api/cases/[id]/issue` stores `row.issue` (latest) and `row.issues` (history) in
  the case `extra` jsonb (no new column), moves the case to `documentReceive` and resets its
  schedule. The Document Receive page shows an **Issue Report** column and a banner in the
  popup. `lib/store.js` does not auto-advance a case that has an open issue.
- After the fix the case goes Document Receive -> Document Verification as usual;
  verifying it as Done resolves the issue and returns the case to the step it was
  reported from (`issue.fromStep`), not to Login.

### Issues & Problems (`/issues-problems`, common page)

Built from the owner's "PMSG Issues and Problems" sheet. It is a **separate tracker** from Report Issue above: the case does
not move and Document Receive is not involved (Report Issue / Login Hold / JE / Portal send-backs are unchanged).

- **Report** (any signed-in user, **Report issue** button): BP SC Number (digits, the key; a matching case fills customer,
  branch and dealer, but a number with no case is allowed), Customer Name, **Issue** (required), Remarks, Bank, Branch, Dealer,
  up to 5 attachments (folder `Issues`). The date and the reporter are the server's time and the signed-in user.
- **Step 1, assign the Responsible Person** (admin / management): planned = reported + **8 working hours**; the person is an
  active employee (`/api/staff`); Working Remark optional. Done sets the assign actual date.
- **Step 2, resolution** (the responsible person, or admin / management): planned = step 1 actual + **40 working hours**; the
  Resolution Remark is required. Done moves the issue to History.
- Working hours = the sheets' Config: **09:00-18:00 India time, Sunday off** (`lib/workingHours.js`, `addWorkingHours`).
  Holidays are not applied (the sheet's Holidays tab is empty).
- Pending / History tabs, search and pagination follow the table rules in section 5. Pending shows the planned date of the
  step it waits at and an **Overdue** pill once that date has passed; the Actual date (resolved) is in History only.
- Table **`issue_tracker`** (migration `20261130080000_issue_tracker`, model `IssueTracker`): `reported_at`, `reported_by`,
  `bp_sc_number` (text, not unique: one consumer can have several issues), `case_id` (optional FK, SET NULL), `customer_name`,
  `issue`, `remarks`, `files` (jsonb `[{url, name}]`), `bank`, `branch`, `dealer` (plain text, no masters), `responsible_person`,
  `assign_planned_at` / `assigned_at` / `assigned_by` / `working_remark` (step 1), `resolve_planned_at` / `resolved_at` /
  `resolved_by` / `resolution_remark` (step 2), `source_key` (the sheet's Key column, unique, for migrated rows). Status is
  derived: no `assigned_at` = waiting to assign; `assigned_at` only = waiting for resolution; `resolved_at` = History. A
  resolution without an assignment is rejected by a CHECK. Version, audit and RLS triggers like every table. Code:
  `lib/issueTracker.js`, `app/api/issue-tracker/` (GET list / `?bp=` lookup, POST report, `[id]` PUT `assign` / `resolve`).
  It needs the database (no JSON fallback).

### Assign work (every lead and case page)

- Admin and management see a **checkbox** in the Action column of every Pending table
  (Leads Open tab, Lead Tracker, Quotation, every case step page) with a select-all
  checkbox in the header. Tick one or many rows and use **Assign (N)** in the toolbar
  (`components/BulkAssign.js`, `components/AssignDialog.js`) to pick an active employee, or
  "Unassigned". Other roles see no checkboxes. Every table has an **Assigned To** column.
- `POST /api/assign` stores `assignedTo` (user id), `assignedToName`, `assignedBy`,
  `assignedAt` on the lead / case (`extra` jsonb, no new column). `GET /api/assignees`
  lists employees (admin / management only).
- **Authorization rule (owner decision, 2026-12-04): admin has full authority; a user sees only the pages given to them
  (role / Settings > Users > Page access) and, on those pages, only the work assigned to them.** Work with no explicit or
  default assignee is seen by admin / management only (the "Assigned To" column shows —) until someone assigns it. Exception: a lead
  a user just added stays visible to its creator while it is still on the Leads page. (The old "every employee with page
  access sees unassigned work / Auto · page access" rule was removed.) Management keeps its full visibility and assign right.
- **Default assignees** (Settings > Assignees, admin only): each page can have default employees
  (`lib/defaultAssignees.js`, `/api/assignee-defaults`, stored in `urjacon_masters` as type
  `assignee:<page slug>`, no new table). Work with no explicit assignee that is on such a page belongs
  to them however it got there (new, next step, or back from an issue); only they, admin and management
  see it. No default = nobody but admin / management sees it. Changing the tab applies at once. Inactive users are ignored.
- **Explicit assignment**: admin / management can tick **one or several** employees in the
  Assign dialog (`assignedToIds`). Only those employees, admin and management see the work.
  Ticking nobody returns to the page's default assignees. When the work moves to its next step (step submit,
  Report Issue, lead stage change, quotation send / revise) the explicit assignment is cleared
  and the page's default assignees apply again. A converted lead's case starts unassigned.
- **Visibility** (`lib/assign.js`: `canAssign`, `canSee`, `withAssignees`): admin and management
  see everything. Enforced in `GET /api/cases`, `GET /api/leads` (so the Dashboard
  follows) and in the step submit, issue and lead write routes.

- **Assignees get the page (owner decision, 2026-12-08).** A **default assignee** (Settings > Assignees) sees all the work of that page and can use the Assign button on it to give a piece to another employee, who then sees **only that piece**. Page access is given **only from Settings > Assignees** (owner decision, 2026-12-08): a user made a default assignee there is **given access to that page** if their role / page list lacks it (`grantPageAccess` in `lib/pageGrant.js`, called only by `PUT /api/assignee-defaults`; the Assign button never grants access, so a user without the page cannot see work assigned to them; it adds the page to `users.pages`, never removes one), otherwise the work could never be opened.

- **Assigned To / Assignment columns (owner decision, 2026-12-08).** **Assigned To** sits before Lead ID / Case ID on every table (`ASSIGN_COLUMNS` in `components/leads/LeadTable.js`, `StepPage`) and shows the explicit assignee, or the page's default assignee when nobody was assigned. **Assignment** stays in its old place (before Planned Date / in the lead tail) and shows how it was given ("By <who>, date", "Default assignee", "Auto · page access"). The default assignees of a page are changed **only in Settings > Assignees (admin, `PUT /api/assignee-defaults`)**; no page's Assign button can change them.

- **Lead Tracker popup (2026-12-08).** The summary strip also shows Mobile, Village, State, Email, Source and Brand. When no quotation is sent, an **Ask for quotation** button opens the quotation form (`QuotationForm`) as a popup on the Lead Tracker page itself (`quoteLead` in `LeadPipelinePage`); Submit sends it like the Quotation page and the list reloads. **Assigned To** lists the temporary assignee first and the page's default assignee(s) after it in a quieter colour (`defaultAssigneesLabel`, `lib/assign.js`).

- **Login MIS keeps six columns (owner decision, 2026-12-08).** The table `login_mis` (migrations `20261208120000_login_mis_six_columns`, `20261208130000_login_mis_db_names`) has only **`bp_sc_number`, `customer_name`, `mobile_number`, `discom_name`, `sub_division_name`, `proposed_capacity`, `status`** (migration `20261208140000_login_mis_status`) plus `id`, `version`, `updated_at` (the upload book-keeping columns were removed; "Last uploaded" shows `updated_at`). The Export Template headers are exactly these column names (`discom_name, sub_division_name, bp_sc_number, customer_name, mobile_number, proposed_capacity, status`); the older portal headers (Consumer Number, Consumer Name, Mobile No., Proposed Capacity (kWp)) are still read from an uploaded file. The Status decides logged in / not logged in (any status counts as logged in unless it clearly says not logged in / rejected / cancelled; `misLoggedIn`). The table was emptied on 2026-12-08 to upload again. The older description of the 13 MIS columns above is replaced by this one.

- **Upload MIS is its own page (owner decision, 2026-12-08).** `/upload-mis` (`app/upload-mis/page.js`, sidebar link right below Dashboard, icon FileSpreadsheet) now holds what was the **Login PMSG > Upload MIS tab** (same `LoginMisTab` and Saved MIS table; the tab was removed from Login PMSG). Access follows Login PMSG (`canAccessPage` in `lib/access.js` maps `upload-mis` to `login-pmsg`, like the `/api/login-mis` guard). Wherever this guide says "Login PMSG > Upload MIS tab" it now means this page.

- **Visit By auto-assigns; Quotation Sent page (2026-12-08).** In Lead Tracker, choosing **Visit required** with a **Visit By** person makes that employee the **temporary assignee** of the lead (`PUT /api/leads/[id]`, `assignedVia: "visit"`, logged in Assign Work as a temporary assignment, page Lead Tracker). The next interaction that is not a new visit takes the automatic assignment back; a manual Assign clears the marker. The person still needs access to the Lead Tracker page (given in Settings > Assignees) to see it. The **Quotation & Documents** page is now named **Quotation Sent** (route and slug `quotation` unchanged). Its **History** tab tracks how many times a quotation went to each customer (`quotationSends` in `lib/quotation.js`, from the sent versions): columns **Times Sent**, **Last Sent**, **Last Sent By**, and the View popup lists every send (number, revision, date, by, amount).

- **Separate quotations for one customer (2026-12-08).** A customer can get several quotations, for example 3 kW once and 5 kW another time, each kept as its own record. Quotation Sent > History has a **New quotation** button next to View / Revise, size, price cleared) and Submit calls `POST /api/leads/[id]/revise-quotation` with `kind: "new"` (no reason needed), which archives the earlier quotation and starts a new **series** (`quotationSeries`, `quotationSeriesStart` in the lead `extra`; the version counter / `quotation.revision` keeps counting, R1 / R2 count from the series start: `quotationRevNo` in `lib/quotation.js`). **Revise** stays a correction of the same quotation. History columns: **Quotations Made**, **kW Quoted**, Times Sent, Last Sent, Last Sent By; the View popup lists every quotation (kW, price, ref) with each send under it (`quotationRecords`, `quotationSends`).

- **Lead handover details are mandatory (2026-12-08).** When Document given is chosen in Lead Tracker, every field of the **Lead handover details** is required: BP SC Number (10 digits for Chhattisgarh, 12 for Odisha), Branch, Dealer, Liaisoning, Route and the Ownership Document **only when the Branch is BFH, BGH or PDM** (otherwise optional and shown for every state; `ownershipRequired` in `lib/leadConstants.js`) (`validatePacket` in `components/leads/DocumentPacket.js`, checked again in `POST /api/leads/[id]/convert`). This replaces the earlier "BP SC Number optional at handover" note for this step; State is still required and Email stays optional.

- **Connection Type and Product Type (2026-12-08).** The lead popup has **Connection Type: Commercial / Domestic** (new column `leads.connection_type`, migration `20261208150000_lead_connection_type`, `connectionType` in the lead, the case record, Lead Tracker's columns and the Document Receive lead panel) and **Product Type: On-grid / Hybrid** (the existing `product_interested`, relabelled from Product Interested; "Commercial" is no longer allowed there: the CHECK was tightened and any lead that held it moved to Connection Type). Both are optional.

- **Direct Document and camera (2026-12-08).** **Document Receive > Direct Document** (button at the right of the page title, `headerAction` of `StepPage`, `components/steps/DirectDocumentButton.js`): for a customer who comes with the documents themselves. One popup holds the whole Add lead form (`LeadForm` with its `extra` slot) plus the **Lead handover details** of Lead Tracker's Document given (`DocumentPacket`, `hideBp` because the lead form already has the BP SC Number). `POST /api/leads/direct-document` validates (`validateLead` + `handoverError` in `lib/handover.js`, same rules as Document given), saves the lead as already confirmed (follow-up "Direct" / outcome Document given), and creates its case at Document Receive with `convertLead` (`lib/convertLead.js`, now shared with `POST /api/leads/[id]/convert`); if the case cannot be made the lead is removed again. Allowed for Document Receive or lead page access. A customer with an open lead (same mobile) is refused: continue it from Lead Tracker. **Camera:** every image upload (`FileUpload`, Quotation builder pictures) shows a Camera button on phones, tablets and any narrow screen (`useCameraDevice` in `lib/useTouch.js`: coarse pointer, width up to 767px, or touch points); it opens the camera directly and the photo is compressed before upload.

- **BP SC Number is mandatory at Document Receive (2026-12-08, repeated by the owner).** The Document Receive popup and the `documentReceive` validator require it (digits only) and, when it is new or changed, its length follows the case's state (Odisha 12, Chhattisgarh 10); an older case keeps its number without a length check. The **Direct Document** popup shows BP SC Number as required (not "optional") and cannot be submitted without it.

- **Document Receive has no issue columns / tab; the Issues & Problems popup shows the data to fix (2026-12-08).** Document Receive no longer shows Product Code, Issue, Issue Type or Reported From, and has no **Issue data** tab: every reported issue is handled from Issues & Problems. A case sent back with an open issue stays in **Pending** (so its Update popup, with the issue banner, still works) and out of History (`issueTabs=pending` / `issuesInPending` in `StepPage`, `lib/pipelineQueries.js`, `/api/cases`; the sidebar count now includes it). The **Issues & Problems Update popup** (wider) shows the issue (no., page / customer issue, files) and, for an issue that has a case, the data needed to fix it (`components/issues/IssueContext.js`, `GET /api/issue-tracker/[id]/context`): always the case details; a **document** problem (page Document Receive / Verification or words like document, Aadhaar, PAN, name, mismatch) shows each document with the name on it, Proper / Correction Required, the files and the correction reason, with **Fix at Document Receive**; a **login** problem (page Login PMSG or words like login, PMSG, OTP, application, portal, hold) shows the Login PMSG result (check, application no., hold reason, retry date, remark) with **Fix at Login PMSG**. The Fix buttons only show for pages the user can open.

- **Issues & Problems has a default assignee (2026-12-08).** The page is configurable in **Settings > Assignees** (default: **Ankita**, `PAGE_OWNERS["issues-problems"]`). Admin, management and the default assignee **see every issue and assign the responsible person** (Step 1; she can also resolve); everyone else sees **only the issues assigned to them** (responsible person) **and the ones they reported** (`lib/issueAccess.js`: `issueScope`, `issueVisible`; list, counts, sidebar count, Update and the context endpoint all follow it). `GET /api/issue-tracker` returns `canAssign` for the signed-in user. The table has an **Assigned To** column (first after the pinned ones: the responsible person, or the default assignee while nobody is assigned) and an **Assignment** column ("By <who>, date" or "Default assignee"); `GET /api/issue-tracker` also returns `defaultAssignees`. Pending rows waiting for a responsible person have a checkbox (select-all in the Action header) and the toolbar shows **Assign (N)**, which gives one responsible person to every ticked issue (admin, management and the default assignee only).

- **Document Receive pricing has no subsidy inputs (2026-12-08).** The popup's System & price block (`DocumentPricing`) no longer shows **Central Subsidy, State Subsidy or Cost After Subsidy**. The submit still sends the saved values, so a case that already had a subsidy keeps it; a new case gets none from this popup.

- **Documents by payment mode (2026-12-08).** The documents asked at Document Receive (and verified at Document Verification) follow the payment mode chosen in the popup (`docsForMode` in `lib/workflow.js`): **Cash** = Aadhaar, Bank Passbook, Electricity Bill; **Loan** = those plus the PAN Card; **Subsidy Cheque** = the Cash documents plus **Cheque 1** and **Cheque 2** (new document rows with name, file and check like the others, kept in the step data / `case_steps.extra`). With no mode chosen the usual four are asked. The Terrace geotag photo and the Ownership Doc stay optional uploads in every mode. The `documentReceive` and `nameCheck` validators, the Document Receive and Document Verification popups, the received-documents viewer (`RECEIVE_DOCS`) and the Issues popup follow the same list; a document of another mode is not required and not saved.

- **Document Receive remark at Dispatch; correction goes to Soniya (2026-12-08).** The remark typed at Document Receive is shown in the Dispatch popups' Important details as **Document Receive Remark** (`importantDetails` in `lib/caseDetails.js`, Loan Dispatch and Cash / Subsidy Cheque Dispatch; nothing is shown when there is no remark). When a Document Receive submit marks any document **Needs correction** (the case stays on hold there), the task is **temporarily assigned to Soniya** (`/api/cases/[id]/submit`: explicit assignment, `assignedVia: "correction"`, logged in Assign Work as a temporary assignment for Document Receive); it is cleared automatically when the case moves to the next step. Soniya must have the Document Receive page (Settings > Assignees / Page access) to see it.

- **Settings > System Masters > Import (2026-12-08).** The **Import** button (top of the masters list, `components/settings/MastersImport.js`) opens a popup with **one template** (`system_masters_template.xlsx`, Export template): a column for every master (Branch, Dealer, Liaisoning, Product Code, Bank, Responsible Person, Installer, Route, Brand) plus **Office Code** and **Office Address**. Fill any column, leave the others empty; the file (.xlsx or .csv, headers by label or key, `lib/mastersImport.js`) is read in the browser, the popup shows how many values each column has, and **Import** sends them to `POST /api/masters/import` (admin only, up to 5000 values), which adds the new values to the masters in the database (a value that exists in any letter case is left alone; empty or over 80 characters is skipped) and saves offices (a code that exists gets its address updated) with the same rules as the Office panel. The result shows added / already there / skipped per master.

- **UrjaCon logo (2026-12-08).** `public/urjacon-logo.png` is the owner's logo as given; `public/urjacon-logo.png` is the same picture with the empty margin cut off, and it is the one shown in the **sidebar** header (links to the Dashboard) and on the **login page** (replacing the Sun icon + "Urjacon" text). The picture has a white background, so it sits on a white plate that stays white in dark mode.

- **Upload MIS keeps a status history (owner decision, 2026-12-18).** `login_mis` is unchanged: one row per BP SC Number, an upload still inserts a new BP SC Number, skips a row with every value the same ("Already saved") and overwrites a row with any changed column ("Changed"). New table **`login_mis_history`** (migration `20261218110000_login_mis_status_history`, model `LoginMisHistory`, insert-only for the app login, no foreign key so the history outlives a row): `saveMis` (`lib/loginMis.js`, called by `POST /api/login-mis`, which passes the signed-in user) writes **one row only when the Status of an already saved BP SC Number changes** (BP SC Number, old status, new status, time, who). A new BP SC Number, an upload with the same status or a change of another column (name, mobile, dates) writes no history row. The upload answer has `counts.statusChanged` and `statusChanged: true` on those results. `GET /api/login-mis?history=<BP SC>` (Upload MIS page access, `listMisHistory`) lists a BP SC Number's changes, newest first; **Saved MIS > Details** shows them as **Status history** (`components/steps/MisStatusHistory.js`, loaded when the popup opens). Statuses before this date have no history (the earlier changes are only in `audit_log`).
- **Upload MIS page has two tabs (2026-12-08).** `/upload-mis` shows **Upload MIS** (Export Template, file upload and the check, with a one-line description) and **Saved MIS** (`SavedMisTable`, every saved row); the Saved MIS list is read again after an upload (`onUploaded` of `LoginMisTab`). The Saved MIS table also has a **Current page in system** column (the page the case is on right now, as a link, or "Not in the system"), so the portal's Status (for example Installation (Pending)) can be compared with where the case really is.

- **Portal check in the Update popups (2026-12-08).** Every step page's Update popup shows, above the form, whether the case is **In portal** (its BP SC Number is a row of the saved MIS) with the portal's own step (the MIS Status, e.g. Installation (Pending)) and the date of the MIS, or **Not in portal** (`components/steps/PortalCheck.js` in `StepPage`; `GET /api/login-mis?bp=` for any signed-in user, `portalLookup` in `lib/loginMis.js`). Nothing is blocked; it only informs. Nothing is shown until a MIS has been uploaded, so "not in portal" is never claimed without data. The Upload MIS tabs keep their own wording (a MIS row with no case here is "Not in the system").

- **Revert (2026-12-09).** Issues & Problems > Report issue has an **Issue Type**: **Issue** (the old flow, unchanged) or **Revert**. With Revert, the BP SC Number finds the case and **Revert to page** lists the pages of its path before its current page (not the parallel Survey List); a reason is required. Revert is **immediate** (`POST /api/issue-tracker/revert`, `GET ?bp=` for the targets, `lib/revert.js`): the data of the chosen page and of every page after it up to the current one is **hard deleted** (`row.steps` / `schedule` and the `case_steps` visits, whose detail and file rows cascade; the uploaded files stay in storage), the case goes to the chosen page with a fresh schedule and no assignment, and a **Revert row** (`issue_tracker.issue_type = 'Revert'`, `revert_from_step`, `revert_to_step`, migration `20261209100000_issue_tracker_revert`; the case keeps `row.revert` in `extra`) shows in Pending with Source Revert and the Reverted from / to columns. The case then goes **forward step by step**, every deleted page entered again; it never jumps back to the page it was reverted from. When it reaches that page (or passes it / completes), the Revert row **moves to History by itself** (`revertReached` in `/api/cases/[id]/submit`). Reverting again before it gets back keeps the same row and the original page. **Who:** admin, management, the default assignee of the page the case is on, or the person it is assigned to. **Not allowed:** a Completed case, a case with an open page issue. Migration `20261209110000_runtime_delete_case_steps` gives the app login DELETE on `case_steps` (it had none).

- **Revert clears the chosen page and everything after it (2026-12-10).** On Revert the data of the chosen page and of **every page after it on the case's path** is hard deleted (before: only up to the current page, so an older / synced case kept done pages past its current one), `applyRevert` in `lib/revert.js`. The target list offers only pages the case really went through (saved data or a done date): a page it never visited (e.g. Make Agreement on a migrated case) is not offered. Issue status of a Revert row is unchanged: it starts as "assigned" (waiting for resolution = Pending) and goes to History by itself when the case reaches the page it was reverted from.

- **Quotation: automatic reference, new-client checks, payment mode radios (2026-12-09).** The **Ref. No.** is made by the system and is read-only: `URJ/Q/26-27/0107` = financial year (April to March) and a running number (`nextQuotationRef` in `lib/quotationRef.js`, `GET /api/quotation-ref`); a quotation that already has one (revision, correction) keeps it, a new quotation or a **New quotation** series asks for the next. **New client**: customer name, **mobile**, **address** and the **product** (a list product or Custom) are required (red `*`, checked in `QuotationForm` and again in `POST /api/leads/quick-quotation`, which no longer accepts a missing mobile). **Payment mode** is a radio group: **Loan / Cash / Subsidy Cheque for Odisha, Loan / Cash for Chhattisgarh** (Subsidy Cheque stays Odisha-only in the form, the validators and the DB CHECK). With **Loan** or **Subsidy Cheque** an **optional Additional Cash Receipt** amount box right after the payment mode, in the same row (a cash amount, e.g. a loan of 2 lakh and the rest in cash on a large bill, so the loan stays small) appears; it is kept in the proposal (`addCash`, `addCashAmt`) and written as a line of the payment terms.

- **Additional Cash Receipt at Document Receive (2026-12-09).** With payment mode **Loan** or **Subsidy Cheque** the Document Receive popup shows an optional **Additional Cash Receipt ₹** box right after the payment mode, in the same row (cash received on top of the loan, e.g. a loan of 2 lakh and the rest in cash on a large bill). It is saved as `steps.documentReceive.additionalCash` (checked by the `documentReceive` validator: Loan / Subsidy Cheque only, not above the system price; kept in `case_steps.extra`) and shown as **Additional Cash Receipt** in the Important details of Accounts Cash Receipt and the Dispatch popups.

- **Document Receive only receives; Document Verification checks (2026-12-09).** The Document Receive popup now only asks to **upload** each document and write the **name printed on it** (plus received details, payment mode, price, Additional Cash Receipt, optional Ownership Doc, remark); it has **no Proper / Needs correction check and no correction block**, and its submit **always moves the case to Document Verification** (`documentReceive` validator, `hold: false`). The **Terrace geotag photo is mandatory** for Chhattisgarh and Odisha. **Document Verification** (`NameCheckForm`, `nameCheck` validator) shows each document with its name, a name-match flag and its files, and marks it **Proper / Needs correction** (a name different from the customer is a correction); a correction needs a **Correction Type** and **Reason**. **All proper: the case goes to Login PMSG. Any correction: the case goes back to Document Receive** (`/api/cases/[id]/submit`: new schedule there, status **Need correction**, and the task is temporarily assigned to Soniya), where the flagged rows are marked with the verifier's note; submitting again returns it to Document Verification for a fresh check. The result lives in the `nameCheck` step data (`documentReviews`, `verified`, `verificationResult`, `correctionType`, `correctionReason`, `correctionDocuments`); Login / History columns read it from there (an older case keeps the check in its received-documents data and is still read). This replaces the earlier \"documents checked at Document Receive\" rules above.

- **Document Receive: one document list (2026-12-09).** The **Terrace Geotag Photo** (required) and the **Ownership Doc / Salary Slip** (optional, up to 3 files) are now rows of the same Documents list, file only (no printed name), after the named documents. With payment mode **Subsidy Cheque** a **Payment Agreement** image row (required, `paymentAgreementFiles` in the step data, `RECEIVE_DOCS` / `CaseDocuments` / the Issues popup show it) comes right after **Cheque 1** and **Cheque 2**; `documentReceive` validator: \"Upload the Payment Agreement image\". The \"n of m uploaded\" counter counts the named documents, the geotag photo and the agreement. The popup is compact (36px fields, 12px labels kept on one line, Received Through is a dropdown) and the red `*` sits on each mandatory row (every named document, the geotag photo, the agreement), not on the column titles.

- **One popup size; the customer name is never cut (2026-12-09).** The main popup of every page uses the same width, `POPUP_WIDTH` (`max-w-5xl`) from `lib/popup.js`: all step pages (`StepPage`, the per-page `modalWidth` is gone, so Document Verification and Warranty are no longer narrow), Issues & Problems' Update popup, and Leads / Lead Tracker / Direct Document which already used it. Small helper dialogs (Assign, Import, Details, Report issue) and the Quotation builder keep their own sizes. In `CaseSummary` the **Customer** value wraps instead of being truncated.

- **Correction type decides where the case goes (2026-12-09, replaces the Login PMSG name / owner buttons).** At Document Verification a correction needs a **Correction Type** (**Document Correction, Name Correction, Owner Change**; **New PAN was removed**) and a reason: **Document Correction** goes back to Document Receive and returns to Document Verification after it is submitted. **Name Correction / Owner Change go to Login PMSG first**: the case stays on Login (`row.pendingCorrection`, set by `/api/cases/[id]/submit`) and Login's status column shows the choice as a blue pill ("Name Correction" / "Owner Change"), with a banner and the reason in the popup. After a **successful Login Done** the choice becomes the login route (`steps.login.route`), so the case goes to the Name Correction / Owner Change page, and after its "Complete" to **Make Agreement** (`nextStage`: login -> route, correction -> `agreementUpload`; `mainPath` order Login, corrections, Agreement). The verification itself is finished for these two types (no second verification). The **Login PMSG popup has no Name Correction / Owner Change buttons** (the `login` validator refuses `route`; only the server sets it). **The correction reason is kept** in `row.correctionHistory` and shown on the pages that follow: the Important details of Login PMSG, Name Correction, Owner Change and Make Agreement (**Correction Reason**, Type, Documents) and the same columns in their tables (`C.correction`, `lastCorrection` in `components/stepColumns.js`).
- **Revert confirmation is an in-app popup (2026-12-09).** Issues & Problems > Report issue > Revert no longer uses the browser alert box: a small popup (`max-w-md`, Cancel / Yes, revert) opens on the page (`ask` / `confirmRevert` in `app/issues-problems/page.js`).
- **Survey List opens with Login PMSG (2026-12-09, replaces "opens as soon as Login PMSG is done").** When Document Verification is submitted (all proper, or a Name Correction / Owner Change: the verification is finished) the case appears at **Login PMSG and Survey List at the same time** (`surveyOpen` in `lib/workflow.js` = verification done or login done; the same rule in the SQL gate of `lib/pipelineQueries.js`; the survey schedule is created by `/api/cases/[id]/submit` and `lib/store.js`). A Document Correction (back to Document Receive) does not open it. Survey List has an **Office** column right after Assigned To (`afterAssigned` prop of `StepPage`): the Office Code + Address chosen at Lead Tracker "Visit required", copied onto the case when the lead is confirmed (`officeCode` / `officeAddress` in `lib/caseRecord.js`; cases made before this have none until they are backfilled).
- **Portal replaces the Case ID column in every step page table (owner decision, 2026-12-18; replaces the History-only Portal column of the note below).** In `StepPage` (Pending and History, every case step page) the **Case ID** column is hidden and the **Portal** status (green "In portal" + the MIS status such as Installation (Pending), red "Not in portal", "—" until a MIS is uploaded) is shown in its place, right after Assigned To; the History-only Portal column near Assignment is gone (it would repeat). Same lookup as before: one `GET /api/login-mis?bps=` request per page of rows, now for both tabs. Only the table column is hidden: the Case ID is still in the eye Details popup, in the mobile card's sub-line, in Update popups and in search. The mobile card lists Portal as a field in both tabs. Other tables (Monitoring, Lost Deals, Saved MIS, Leads) are unchanged.
- **Portal status in History + Login Acknowledgement (2026-12-09).** Every step page's **History** tab has a **Portal** column (right before Assignment): green "In portal" with the MIS status, or red "Not in portal"; empty until a MIS has been uploaded. One request per page of rows: `GET /api/login-mis?bps=a,b,c` (`portalLookupMany` in `lib/loginMis.js`). The **Login PMSG popup** has an **mandatory Acknowledgement** upload (1 to 5 images / PDF, red `*`; error "Upload the Acknowledgement image") when the result is Login Done (`acknowledgementFiles` in the login step data, kept in `case_steps.extra`; History column **Acknowledgement**).

- **Installation Submission / Inspection Pending popups and the payment day counter (2026-12-10).** **Installation Submission** (`portalInstallation`) no longer asks the PMSG Application No. or the Portal Submission Date: it asks a required **Portal Submission Image** (`portalFiles`, up to 5 images, new column `portal_submission.portal_files`, migration `20261210110000_portal_submission_image`); the server copies the application no. from Login PMSG and saves the submit day as the submission date (`validate.js`). **Inspection Pending** (`inspectionFile`) no longer asks Filed Date, Route Lead Time or Filed By: the filed date is the submit day and the person is `submittedBy`. Old rows keep their values. **Payment day counter** (`lib/paymentCounter.js`, shown by `importantDetails`): for **Loan** it starts when Bank 70% is received (First Installment done), for **Cash** when 90% Payment Received is answered **Yes**. Every later page's Important details shows **Payment Received** (source and date) and **Days Since Payment**: the day the money came is "Received today (Day 0)", the next calendar day (India time) is "Day 1", and so on. Subsidy Cheque cases and cash cases approved by the Director have no counter. The same counter is a **Days Since Payment** column in the Pending and History tables of every page after the payment page ("Today", "Day 1", ...; hover shows the source and date; `StepPage`, `showsPaymentCounter` / `paymentCounterCell`), also in the mobile card and the eye Details popup; a case with no payment shows —.

- **Inspection File is shown in sections (2026-12-10).** The Inspection Pending popup shows the Inspection File as a compact list of four labelled rows (label + source hint on the left, file chips and a small Upload button on the right, `FileUpload compact`): **DCR** and **Work Completion** (from Bill & DCR), **Plant Geotag** (from Installation Pending) and **Additional Files** (`groups` of the field in `lib/processConfig.js`, `GroupedFiles` in `ReferenceStepForm`). A file goes to the block of the page it came from, anything else to Additional Files; each row has its own upload, with the 5-file limit counted over all rows. The saved value is still the single `inspectionFiles` list, so nothing else changes.

- **One Dispatch page for Loan, Cash and Subsidy Cheque (2026-12-10).** The `cashDispatch` step was merged into **`dispatch`** (route `/dispatch`, sidebar "Dispatch" in the Payment gate group; `/cash-dispatch` redirects to it). `cashReceipt` always goes to Dispatch (Loan after the Down Payment step as before; Cash after Accounts Cash Receipt; Subsidy Cheque after Accounts Cash Receipt) and Dispatch goes to Assign Installer. One popup and one validator (`PROCESS_CONFIG.dispatch`): Dispatch Date, Material List, Dispatched By, Delivered By and the **TPWODL Reference (Odisha)**, which is asked only for Cash / Subsidy Cheque (`notForLoan`, required for Odisha, empty for Loan); the Loan Down Payment check and the "Accounts Cash Receipt first" check follow the case's payment mode. The Important details of the popup show the values of the case's mode: Loan (bank, Bank Quotation, Bank 70% Received, Down Payment), Cash (90% Amount, Balance, 90% Received, Payment Details Sent) and Subsidy Cheque (Central / State Cheque No., Balance Received); the table shows the loan and cash values side by side (— where a case has none). Holds: H10, H11, H12, H21. Data (migration `20261210120000_merge_cash_dispatch_into_dispatch`): `dispatch.tpwodl_reference` added; every `cashDispatch` visit (166) and waiting case (2) moved to `dispatch` and marked `case_steps.extra -> _db -> mergedFrom = "cashDispatch"` so it can be undone; the old `cash_dispatch` rows were left in place. Dashboard: a case at Dispatch counts under Loan or Cash by its payment mode. A user who had the Cash Dispatch page keeps access to Dispatch (`canAccessPage`); default assignees of Dispatch now apply to all modes (Settings > Assignees). Assign Installer / Installation Pending show one **Dispatch Date / Dispatched By** pair.

- **Material List (BOM) is back in Dispatch (2026-12-14).** The `materialList` field was taken out of `PROCESS_CONFIG.dispatch` by the 2026-12-10 merge; it is in again (required, `materials` type, `defaultCalculation: "materialList"`): the Dispatch popup shows the basic BOM as an editable item / quantity table pre-filled by `lib/materials.js` (panels, inverter, structure and cables from the Survey List, ACDB, DCDB, lightning arrester, earthing kit). The column `dispatch.material_list` already existed. Dispatch dispatches done before this have no list.
- **Make Reference (Odisha only, 2026-12-14).** New page `/make-reference` (step key `makeReference`, sidebar group Installation right after Assign Installer, owner **Soniya** = `PAGE_OWNERS["make-reference"]`, changeable in Settings > Assignees). It **opens when an Odisha case's Dispatch is submitted** (that submit creates `schedule.makeReference`) and runs **in parallel with Assign Installer**: the case's stage does not change when it is submitted (`PARALLEL_STEPS`, `referenceOpen` in `lib/workflow.js`; same rule in `referenceOpenSql` of `lib/pipelineQueries.js`; `/api/cases/[id]/submit` accepts it while the case is at another page, like Survey List). It blocks nothing later. Odisha only: the validator refuses another state, and a case whose Dispatch was done before this page existed has no schedule for it, so it never opens (old cases do not flood the list). The popup (`PROCESS_CONFIG.makeReference`, `ReferenceStepPage` / `ReferenceStepForm`) has the button **Open the Make Reference sheet** (`sheetLink`: https://docs.google.com/spreadsheets/d/1TLt0rNYzEl3UDJskveOjVFdAN5PG-xWu0epZb2Khf5Q/edit?pli=1&gid=0#gid=0) where she tracks and makes the references, and an optional Remark; **Submit completes it** (no other fields yet: add one to `fields` if a Reference No. is wanted). Pending / History follow the usual table rules; the Dispatch date, Dispatched By and TPWODL Reference are carried into the table. Visibility: admin, management and the page's default assignees only (`canSee` in `lib/assign.js`); the page has **no Assign button and no Report Issue** (they would act on the case's own page), and the Assigned To column shows the default assignees. Sidebar count: `make-reference` in `queryPendingCounts`. Data: table **`make_reference`** (visit columns only, like Tariff Code Check), a `steps` row (`makeReference`, slug `make-reference`) and the extra branch of the `case_visits` view, migration `20261214120000_make_reference_page` (**must be applied with `prisma migrate deploy` before the page is used**), model `MakeReference`, line in `STEP_DETAIL` (`lib/sql.js`). WhatsApp: no template for this step.
- **Inspection, Commissioning and Final 30% (owner decision, 2026-12-14).** (1) **Inspection Pending** has two sub-sections (buttons under the tabs, `subSections` in `PROCESS_CONFIG.inspectionFile` / `StepPage`; they send `filter.state`, a server filter column added to `CASE_FILTERS` and the JSON fallback): **Chhattisgarh (CG)** (first) and **Odisha**. Routing is by state (`nextStage`, `installPath`): after Installation Submission a **CG** case goes to **Meter Installation -> JE Site Inspection** (Inspection Pending is not on its first pass), an **Odisha** case goes to **Inspection Pending** and Soniya's **Move to Commissioning** (the submit button of that popup for Odisha) sends it to **Plant Commissioning**, skipping Meter / JE. **JE Rejected (CG)** no longer goes to Document Receive: `applyJeRejection` (`lib/jeRejection.js`, called by the submit route) sends the case back to **Inspection Pending** like a Revert: the data of Inspection Pending, Meter Installation and JE Site Inspection is hard deleted (their rows in the same transaction), a fresh schedule, no assignment, and the case walks Inspection Pending -> Meter -> JE again; the remark is kept in `row.jeRejections` and shown as **JE Correction Remark** / **JE Rejected By** in the Important details of those pages. The target is one constant, `JE_REJECT_TARGET` (`lib/workflow.js`); the owner's text said "Installation Pending" once and "Inspection Pending" when clarified: Inspection Pending is used, change the constant if it must be Installation Pending (add that page to `JE_RESTART_PAGES` too). Portal revert still goes to Document Receive as an issue. Cases already past these pages keep going where they were (the generic `INSTALL_FLOW` fallbacks in `nextStage`). (2) **Plant Commissioning** (`generationWifi`) now asks five required entries: **Inverter Company, Inverter ID, Inverter Password, Wi-Fi Available (Yes / No), Installation Rating (kW, pre-filled from the system size)**; the old Login Shared / Plant Switched On fields and the bidirectional-meter check are gone (old rows keep their values; new fields are kept in the page table's `extra`, no migration). On submit the WhatsApp event **`inverter_details`** sends the customer the inverter company, ID and password (template `inverter_details`, variables in order: {{1}} customer name, {{2}} inverter company, {{3}} inverter ID, {{4}} password; to be created in Meta by the owner, until approved the send is logged as failed and the step still completes). (3) **Loan goes from Plant Commissioning straight to Final 30% Bank File** (no Portal Inspection Approval / Tariff Check); Cash / Subsidy Cheque keep the old order. Final 30% shows its files in sections: **Plant Geotag** (uploaded by the installer at Installation Pending), **DCR** and **Invoice** (uploaded at Bill & DCR), plus Additional Files (field `finalBankFiles`, max 10, pre-filled from those sources).
- **Handover stage, Reject Deal / Lost Deals, Inform Customer, Monitoring (owner decision, 2026-12-15).** (1) **Warranty and Handover are two stages**: Warranty (`warranty`, no "Customer Handover Kit Given" any more) is followed by **Handover** (`handover`, `/handover`, sidebar Closure, default assignees Arun / Khusboo, owner Service Team; `PROCESS_CONFIG.handover`) whose submit completes the case. Its three **mandatory files** are **Receipt** (pre-filled from Accounts Cash Receipt), **Warranty Documents** and **Consumer Agreement** (pre-filled from Make Agreement), up to 5 / 10 / 5 files. Table `handover` (visit columns + `receipt_files`, `warranty_files`, `consumer_agreement_files`), a `steps` row and a `case_visits` branch: migration `20261215100000_handover_page`; the files also show in the Documents column / Customer Documents. A case already at Warranty goes to Handover next; completed cases stay completed. (2) **Reject Deal** (Issues & Problems > Update popup, `components/issues/IssueActions.js`; admin, management and the page's default assignee = Ankita only; issues that have a case whose documents were received): needs a reason, `POST /api/issue-tracker/[id]/reject-deal` (`rejectDeal` in `lib/lostDeals.js`) puts the case at the stage **`lostDeal`** ("Lost Deals", `LOST_STAGE` in `lib/workflow.js`, a `steps` row, on no path) and keeps `row.lostDeal` ({at, by, reason, fromStage}) in `extra`; nothing is deleted, the case leaves every page, the Survey List / Make Reference gates (`surveyOpen`, `referenceOpen`, their SQL) and the Dashboard's active count, and the case's open Issues & Problems rows close with "Deal rejected: <reason>". The **Lost Deals** tab of Issues & Problems (same people only; `GET /api/issue-tracker/lost-deals`, `components/issues/LostDealsTable.js`, count in `GET /api/issue-tracker` as `lostDeals`) lists them read-only. There is no un-reject button yet. (3) **Inform Customer** (every issue, the same popup): **manual only**. It loads the customer's mobile (the case, else consumer data) and a message to edit (`GET /api/issue-tracker/[id]/inform`); **Open WhatsApp** records the send on the issue (`issue_tracker.customer_informs` = [{at, by, message, mobile}], shown as "Informed N×") and opens `wa.me` with the text, the person presses send. Nothing is sent by the system and no Meta template is used. (4) **Monitoring** (`/monitoring`, sidebar Information, grantable page `monitoring`; admin, management and `user` have it, Service team by default): every case whose Plant Commissioning is done with **Wi-Fi Available = Yes** is listed (`lib/monitoring.js`, `GET /api/monitoring`); the popup (`components/monitoring/ReadingModal.js`) adds one **daily reading** per case (date, generation kWh, status Normal / Low generation / Offline / Fault, remark required unless Normal; saving the same day again corrects it) in table `inverter_readings` (migration `20261215110000_lost_deals_inform_monitoring`, one row per case + day). Cases with a bad last status or no recent reading are listed first and there is a "Needs attention only" filter. **Not built yet:** automatic inverter data (no inverter API / portal is connected: readings are typed) and the notification to the service in-charge (owner has not decided who).
- **Page rename (2026-12-08):** the page formerly called Call Tracker is now **Lead Tracker** everywhere it is shown (sidebar, title, messages). Only the name changed: the route stays `/call-tracker`, the slug `call-tracker`, the table `call_tracker` and the `CallTrackerForm` file.

- **Field Visit leads (owner decision, 2026-12-08).** A lead whose Lead Source is **Field Visit** is visible to the user who submitted it (`createdBy`) as well as to the page's default assignee, at every lead stage while it is open (`isFieldVisitOf` in `lib/assign.js`, and the same rule in the SQL `visibility` of `lib/pipelineQueries.js`); the submitter's name is listed next to the default assignee in Assigned To. Other sources are seen by the default assignee only (a user who just added a lead still sees it on the Leads page, as before).

- **Assignment log + message.** Every assign (and every take-back) is logged in table `urjacon_assignments`
  (`supabase/add_assignments.sql`, also in `schema.sql`; dev without Supabase uses `data/assignments.json`): one row per
  assignee with the record, page, assigned by, **assign date** (the day it is assigned), `assigned_at` and `seen_at`. `lib/assignments.js` writes it from `POST /api/assign`; a failed log never blocks
  the assignment. The assignee gets the message in the **bell** (red count = unread; opening it marks read;
  `GET /api/assignments?mine=1`). `logAssignments` is where a WhatsApp / SMS message can be added later.
- **Temporary vs permanent assignment.** The **Assign button on any page** is **temporary** (`kind = temporary`): only
  the chosen people (plus admin / management) get that one piece of work, until it moves to its next step. **Settings >
  Assignees** is **permanent** (`kind = permanent`): those people get all work that arrives on that page, now and in
  future, until the admin changes it. Saving it logs who got the page (and who lost it) with the assign date and sends the
  bell message. The assign date is simply the day it is assigned (set by the server, no date input in the dialogs). The Assign Work page shows the Type of every row.

- **Assign Work page** (`/assign-work`, common page like the Dashboard): Active / History tabs with Assign Date, Assigned At,
  customer, BP SC number, page, assigned to / by, Read status and Active / Closed / Removed. Admin and management see
  all; everyone else sees only the work assigned to them. Active = the record still carries that assignment.

BP SC Number remains unique across all cases. `cases.bp_sc_number` is nullable (a case without one stores NULL; migration
`20261207100000_case_bp_optional_and_sequence_fix`). That migration also moved `case_number_seq` past the highest migrated case
(C-1342): it had been left at 999, so confirming a lead tried to create the existing C-1000 and failed with a duplicate key.
`nextRecordId` (`lib/sql.js`) now also skips any number that already exists, and the convert route always answers with JSON. `columnMeta()` (`lib/pg.js`) renews its column cache every minute: a server started before a migration kept
the old `NOT NULL` rule and wrote `''` into `cases.bp_sc_number` ("cases_bp_sc_chk" error "Could not create the case").

## 4. Dates: Timestamp, Planned Date, Actual Date

Every step page shows these three, per case, for **that step**:

| Field        | Meaning                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Timestamp    | When the case arrived at this step (the previous step's submit time; for Name Check, when the case was added) |
| Planned Date | Timestamp + that step's TAT in days                                                                           |
| Actual Date  | When this step was submitted as done. Empty while pending or on hold                                          |

- TAT lives in `TAT_DAYS` in `lib/workflow.js`. All are `0` for now, so Planned
  Date equals Timestamp. When a TAT is decided, change the number there. It only
  affects cases that arrive at the step afterwards.
- **TAT is set in Settings > TAT (admin)** as rules: **Add TAT rule** opens a popup (System name, Page / section, TAT type,
  Start from = previous stage completed, TAT value, live preview); each rule has Edit and Remove (Remove = no TAT).
  `TAT_DAYS` is only the default for a page with no rule. The engine is `lib/tat.js` (`plannedDateFor`);
  `newSchedule(step, timestamp, tat)` takes the config from `readTatConfig()` (`lib/tatConfig.js`, `GET/PUT /api/tat`).
  Three types (minutes were removed): **TAT in Days** (calendar days), **TAT in Hours (timestamp inside the working hours)**
  and **TAT in Hours (timestamp outside the working hours)**. Hours count working time only, so under both hours types a
  case that arrives at night or on a Sunday starts at the next opening. Working hours (default 09:00-18:00 India time,
  Sunday off) are set on the same tab. Value 0 = no TAT (Planned Date = Timestamp, no overdue alert, `hasTat`). A rule applies
  to cases that reach the page afterwards (submit, Report Issue, convert). Storage: `steps.tat_unit` / `tat_mode` /
  `tat_value` + table `working_hours` (migrations `20261205100000_tat_settings` and `20261205110000_tat_steps_write_access`, which lets the
  runtime login UPDATE only those three `steps` columns; both applied). Dev without a database:
  `data/tat-config.json`. The legacy repair in `lib/store.js` still uses the defaults. Issues & Problems keeps its own
  fixed 8 / 40 working hours.
- Stored per case in `schedule[stepKey] = { timestamp, plannedDate, actualDate }`.
- Planned vs Actual difference (delay) is computed from these two fields.
- **Planned Date is in both tabs; Actual Date and Delay are in the History tab only** (owner decision, 2026-12-05: a pending
  case has no actual date, so Pending shows neither). `lib/tatTiming.js` (`scheduleTiming`, `formatDelay`, hook `lib/useTat.js`): a waiting case's Planned Date is
  worked out live from its Timestamp and the page's current TAT rule; a finished page keeps the Planned Date saved then.
  **Delay** (History) = Actual Date minus Planned Date: red
  "Delayed 3h 5m", blue "Early 1h 20m", green "On time" (within a minute), muted "No TAT" when the page has no rule. A page
  finished before its rule existed is compared with the current rule applied to its Timestamp. Hours rules count only
  working time, days rules calendar time. The Dashboard's
  overdue alert uses the same live Planned Date.

## 5. Table rules (every step page)

Built by the shared `components/StepPage.js`. Do not hand-roll a step table.

- **Pending tab** columns: **Action**, **Customer**, **Case ID**, **Timestamp**, the page's columns,
  **Assigned To**, **Assignment**, **Planned Date**, **Status**.
- **History tab** columns: **Customer**, **Case ID**, **Timestamp**, the page's columns, **this step's own
  submitted data**, **Assigned To**, **Assignment**, **Planned Date**, **Actual Date**, **Delay**, **Status**. History has
  **no Action column** and no popup.
- Action (the **Update** button, quiet outline) exists only in Pending. It is the first column.
  Action and Customer are pinned on the left and the header row is pinned on top: the table
  scrolls inside its card both ways (`components/tableStyles.js`).
- Customer and Case ID are drawn by `StepPage` itself; a page column labelled "Customer" is ignored.
- **Data shown in the tables** is defined in `components/stepColumns.js`:
  - `OUT[stepKey]`: what this step submitted. Shown in its own History tab.
  - `CARRY[stepKey]`: important data from earlier steps. Shown on this step's
    page in **both** tabs, so the person doing the step sees what they need
    (e.g. Receive DP shows Bank, Quotation and First Installment).
  - Whatever a step submits should be visible in its History and, if the next
    steps need it, listed in `CARRY` for those steps.
  - `StepPage` takes `columns` (base + `CARRY`) and `historyColumns` (`OUT`).
- Tabs are always **Pending** and **History** with counts.
- Table has search, pagination (10 per page), loading skeleton and an empty
  state.
- Each page passes only its own `columns` (label + `cell(row)`); optional
  `mono: true` for IDs, `num: true` for amounts and counts (right-aligned, tabular digits),
  `tone: "amber" | "red"` for warning text. The case's own fields are ready-made in `BASE`
  (`components/stepColumns.js`).
- No stat cards: the page is the title, the subtitle and the Pending / History table only.
- Dates use `DateCell` on **one line**: `28 Nov 26, 10:15` (the time quieter).
- **One value per column (owner decision, 2026-11-28).** Never stack two values in one cell
  (no "Village / Branch", "Bank / Branch", "Contact / Surveyor"): each gets its own column with a
  clear header. Related columns are written as an array in `C` / `C2` and flattened in `OUT` /
  `CARRY`; `fieldCols(stepKey, [[label, key, kind]])` makes one column per field. A wide table
  scrolls sideways; long text is cut on one line with the full text on hover.
- Headers are sentence case, 12px, no uppercase or letter spacing. Empty cells show a muted `—`.
- Lead tables (Leads, Lead Tracker, Quotation history) use `components/leads/LeadTable.js` with the
  same rules (Customer pinned, Lead ID / Mobile / Source / Agent ... in their own columns).

## 6. Design rules

Light theme is the default (`color-scheme: light`); **dark mode** is optional (owner decision, 2026-12-08). Clean, professional dashboard look.

- **Dark mode**: a Moon / Sun button in the top bar (`lib/useTheme.js`) toggles the `dark` class on `<html>`, saved in `localStorage`
  key `urjacon-theme` and applied before first paint by the inline script in `app/layout.js`. It is done in `app/globals.css`
  (`@media screen { html.dark { ... } }`): the Tailwind `slate` and amber / emerald / red / rose / sky / orange tint scales are
  re-mapped, `bg-white` becomes `--surface`, `.field` / selects / skeleton get dark values. Components need no `dark:` classes: keep
  using the slate / tint classes and `bg-white`. Printing stays light (screen only). A new hard-coded hex colour needs its own
  `html.dark` override.

- **Brand teal**: `bg-brand` `#2fa89a`, `brand-dark` `#1f8579`, `brand-50`,
  `brand-100`. Defined in `app/globals.css`. Page background `#f5f7f9`. The teal is used
  rarely: primary buttons (`brand-dark`, so white text passes contrast), the active tab and
  selection. Chrome stays slate grey. No gradients, glows or coloured shadows anywhere.
- Type: weights 400 / 500 (600 at most), no bold headings, no uppercase tracked labels in the
  shell or tables. Page title 22px semibold, subtitle slate-500. IDs (Case ID, BP SC, lead ID,
  application no.) and the sidebar step numbers are mono: the file-register look of this app.
- Table pages: card `rounded-xl border border-slate-200 bg-white`, no shadow. Shared classes in
  `components/tableStyles.js` (card, tabs, toolbar, search, table, row button).
- Cards: `rounded-2xl border border-slate-200/80 bg-white` with a very light
  shadow. Popups: `rounded-2xl`, solid dim backdrop (no blur, so it never lags while scrolling), pop-in animation; the page behind is locked and the popup body uses `overscroll-contain`.
- Inputs use the shared `.field` class (40px high, rounded, teal focus ring).
  Do not invent new input styles. (The Google-Forms look for Site Survey was
  rejected: all popups use the same system style.)
- Popup layout: title + `Customer name · BP SC` subtitle, a `CaseSummary`
  strip (BP SC Number, Customer, Village, Product Code), fields in a 2-column
  grid (3 for short forms), grouped sections with small uppercase legends,
  actions at the bottom: Cancel (ghost) + primary button.
- Required fields have a red `*`. Errors show in red next to the buttons.
- Status pills: green = completed, amber = pending, red = on hold, blue = info.
  Always use `Pill`.
- After a save show a `Toast` (bottom right).
- Reusable pieces, use them instead of rewriting:
  `components/ui.js` (StatCard, HighlightCard, Pill, Avatar, Button, Toast,
  DateCell, CustomerCell, RoutePill, CaseSummary),
  `components/Modal.js`, `components/FileUpload.js`,
  `components/steps/shared.js` (FormActions, Label), `components/StepPage.js`.
- Sidebar order = pipeline order, numbered, in groups (LEAD MANAGEMENT, PROCESS
  STEPS, LOAN PROCESS, CASH PROCESS, INSTALLATION; shown in sentence case, e.g. "Loan process").
  Rows are 32px, active row = light grey with the icon in teal. **Settings** is at the bottom of the sidebar
  (admin only). The top bar has **no breadcrumb/path**: only the date, bell, the
  signed-in user and a log out button.
- Dropdowns are used only where the owner asked for fixed choices
  (Login Check, Cash or Loan, Status, Corridor). Route is free text on purpose.

## 6b. Dashboard

- `/dashboard` is the default route after sign-in (`/` is redirected to it by `redirects()` in `next.config.mjs`; there is no
  `app/page.js`, because `redirect()` there threw NEXT_REDIRECT during prerender and the dev server logged an "instant" error) and appears above the numbered
  workflow in the sidebar. Leads remain workflow item 01.
- KPI cards show Open Leads, Active Cases, Needs Attention and Completed Cases.
- Operational pipeline groups live work into Lead Qualification, Core Process,
  Loan, Cash, Installation and Closure using each record's current stage.
- **Balance collection** (pending balance total + the 6 largest cases, from Balance Clearance) and **State workload** (active cases by state) sit above Recent activity; both come from `GET /api/dashboard` (`balance`, `stateCounts`). The Operational pipeline has no "Required core handoff" strip.
- Priority Queue combines due lead follow-ups, cases saved on hold and cases
  past their planned date. A case is considered overdue only when that step has
  a non-zero configured TAT; the current placeholder `TAT_DAYS = 0` does not
  create false overdue alerts.
- Lead Health shows Interested / Follow up Required / Not Interested open leads (the Lead Temperature dropdown values). Payment Mode shows cases whose
  Cash/Loan decision is known. Delivery Health shows conversion, completion,
  installation workload, holds and overdue work.
- Recent Activity is derived from lead `updatedAt` and case step `submittedAt`;
  links open the relevant operational page.
- Refresh reloads `GET /api/dashboard`, which now returns only the **counts** (`lib/dashboardSummary.js`, `summarizeDashboard`:
  open leads, active / completed cases, hold, overdue, loan / cash, pipeline groups, lead stages, lead temperature, conversion),
  the top 6 Priority queue rows (with the total in `attentionCount`) and the 8 Recent activity rows: about 3 KB, was about 317 KB
  (one record per lead and case). The slice each count is made from (`lib/dashboardData.js`; from the database by `queryDashboard`
  in `lib/pipelineQueries.js`, from the JSON files in dev) stays on the server. Same visibility rules as the pages; rows carry
  `stage` and the page turns it into a link. `app/dashboard/page.js` only shows the numbers. No separate dashboard storage or
  manually maintained numbers exist.
- DB connections: the Supabase session pooler allows ~15 connections for the whole project. `lib/pg.js` keeps `max` 3 per
  Vercel instance (5 locally, `DB_POOL_MAX` overrides) and `idle_timeout` 10 s. `EMAXCONNSESSION` in a log means every
  slot is taken (dev server + test servers + Vercel instances): stop extra servers or raise the pool size in Supabase >
  Database > Connection pooling. The transaction pooler (port 6543) hung on parallel queries here, so it is not used.

## 6c. Login, users and Settings

- **Sign in** is `/login` (no sidebar). Dummy account: username `admin`, password
  `admin123` (seeded into `data/users.json` on first run, stored as a salted
  scrypt hash). Change it for anything real.
- **Login tokens: access token + refresh token** (`lib/auth.js`, `lib/refreshTokens.js`, `lib/authCookies.js`, `lib/authFetch.js`).
  - **Access token** = signed HttpOnly cookie `urjacon_session`, life **`ACCESS_TOKEN_TTL_MINUTES` (15)**. `proxy.js` and
    the routes read who the user is from it. Signed with `ACCESS_TOKEN_SECRET` (`AUTH_SECRET` is the older name and is
    only read when it is empty).
  - **Refresh token** = random 256-bit value in the HttpOnly cookie `urjacon_refresh` (sent only to `/api/auth`), life
    **`REFRESH_TOKEN_TTL_DAYS` (7)**. The database (table **`refresh_tokens`**, migration `20261204100000_refresh_tokens`,
    model `RefreshToken`) keeps only its HMAC, keyed with `REFRESH_TOKEN_SECRET`. Every refresh **rotates** it (old row
    `rotated_at`; a 30 s grace covers two tabs). Using a rotated token after the grace = copied token: all tokens of that
    user are revoked. Logout, a password change, and the admin deactivating / deleting / changing the password of a user
    revoke the tokens (`revoked_at`), so the session really ends. Local dev without a database uses `data/refreshTokens.json`.
  - **How it runs**: `POST /api/auth/login` sets both cookies. When the access token is missing / expired,
    `proxy.js` sends a **page** through `GET /api/auth/refresh?next=<page>` (new tokens, back to the page, or `/login`) and
    answers an **API call** with 401 `{ code: "token_expired" }`; `lib/authFetch.js` (installed by `components/Shell.js`)
    then calls `POST /api/auth/refresh` once and repeats the call, so the person never notices. `/api/auth/login`,
    `/refresh` and `/logout` are public in `proxy.js`; `/api/auth/me` only re-issues the access token (same expiry) when
    the role or page access changed.
  - **Values live in `.env`** (never in code; same names in Vercel > Environment Variables; see `.env.example`):
    `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_TTL_DAYS`. Generate a secret with
    `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. In production the app refuses to sign
    or read tokens when a secret is missing; only local dev falls back to a dummy secret.
- **Change password** lives only in **Settings > Users > Edit user** (admin only; there is no key icon in the top bar and
  no "current password", because a user who forgot it could never give it). The popup's *Change password* panel (New +
  Confirm) calls `POST /api/users/[id]/password` `{ password }`. Rule (`lib/passwordPolicy.js`, owner decision 2026-12-08): **any password is allowed** (no length, letter / number or username rule; only empty or over 128 characters is refused); the hash protects it. The hash is saved and every session of that user ends (refresh tokens
  revoked). When the admin changes their own password, other devices are signed out but this browser gets a fresh token pair.
- **`proxy.js`** (Next 16 name for middleware) sends every page to refresh / `/login` and
  returns 401 for every API call without a valid access token. Only `/login`, `/api/auth/login`, `/api/auth/refresh` and
  `/api/auth/logout` are public. `/settings` is admin-only. Route handlers
  re-check the user from the file (`lib/session.js`: `getSession`,
  `requireAdmin`), so a deactivated or deleted user loses access immediately.
- **Roles and page access** (`lib/access.js`): `admin` (all pages + Settings), `user`
  (all process pages, no Settings: the old behaviour) and one role per team:
  `management` (all pages), `marketing`, `crm`,
  `processing`, `login`, `documentation`, `banking`, `accounts`, `dispatch`, `service`,
  `discom` (own pages only; Dashboard, Assign Work and Issues & Problems are common).
  **Custom page access**: Settings > Users > Page access shows every page as a checkbox,
  pre-ticked from the role; the admin can tick/untick to give one user more or less than
  the role. Stored in `urjacon_users.pages` (jsonb, NULL = follow the role; run
  `supabase/add_user_pages.sql` once on an existing database). `canAccessPage(user, slug)`
  takes `{ role, pages }`. `/api/auth/me` re-issues the access token (same expiry) when the role / pages changed, so changes reach `proxy.js`.
  Enforced in `proxy.js` (pages), the Sidebar (menu), `/api/cases/[id]/submit` (step) and
  the lead write APIs (`requireLeadWriter`). To change who sees what, edit `TEAMS` there.
  Team logins are created by `node --env-file=.env scripts/seed-team-users.mjs`
  (re-runnable; username = first name, password = `Name@2026`; change them for real use).
- **Roles (older note)**: `admin` (steps + Settings) and `user` (steps only). Guards: you cannot
  delete, deactivate or demote yourself, and at least one active admin must
  remain.
- **Settings** (`/settings`, admin only):
  - _User Management_: add, edit (name, role, password, active) and delete users.
    Passwords are stored hashed, so nobody can read them. A user who forgot theirs gets a new one through *Change password*
    in this popup (no temporary-password feature, owner decision 2026-12-04). The Password field exists only when adding a user.
    **Mobile and email (2026-12-10):** each user has an optional **Mobile number** (10 digits) and **Email** (`users.mobile_number`,
    `users.email`, migration `20261210100000_user_mobile_email`, rules in `lib/userContact.js`, checked in the form and in
    `POST /api/users` / `PUT /api/users/[id]`). An email can belong to one user only. Both show as columns in the Users table.
  - _System Masters_: lists of values: Branch, Dealer, Liaisoning, Product Code,
    Bank, Responsible Person, Installer (`lib/masterTypes.js`, stored in
    `data/masters.json`). Branch, Dealer, Liaisoning and Product Code feed the
    **Lead** form suggestions.
    The Responsible Person dropdown on File Submission now reads this master
    (`master: "responsiblePerson"` in `lib/loanFields.js`). **Not wired yet**: other dropdowns.
    The Assign dialog lists real users from the database (`/api/assignees`), never a fixed list.
- Step submits record the signed-in user's name in `submittedBy`.
- The app frame (sidebar + top bar) is `components/Shell.js`; the login page is
  shown without it.

## 7. How to add a new step (checklist)

1. `lib/workflow.js`: add the key to `FLOW` (main) or `LOAN_FLOW` (loan), and
   to `STAGE_LABEL`, `STAGE_COLOR`, `TAT_DAYS`. Branching rules go in
   `nextStage` / `stepPath`.
2. `lib/validate.js`: add a validator under the same key. Return
   `{ error }` or `{ data, hold }`. Never trust the client.
3. `lib/steps.js`: add the sidebar entry (group, slug, label, title, icon).
   The group heading shows above the first step of each group.
4. `components/steps/<Name>Form.js`: the popup form. Props:
   `{ row, readOnly, onSubmit, onCancel }`. `onSubmit(data)` returns an error
   string or `null`. Pre-fill from `row.steps[stepKey]`. Disable inputs when
   `readOnly`. Use `CaseSummary`, `Label`, `FormActions`.
5. `components/stepColumns.js`: add the step's `OUT` (submitted data columns)
   and its `CARRY` (earlier data it needs), and any new column in `C`.
6. `app/<slug>/page.js`: a `"use client"` page rendering `StepPage` with
   `stepKey`, `title`, `subtitle` ("Step N · ..."), `columns` (base + `CARRY`),
   `historyColumns` (`OUT`), `Form`, `modalTitle`. (Loan steps use
   `LoanStepPage`, which reads `OUT` / `CARRY` itself.)
7. Update the pipeline table in this guide and the subtitle step numbers.
8. Run `npm run build`, then test the flow end to end (section 10).

No other file should need to change. If it does, the structure is wrong.

## 8. Data and storage (dummy)

- `data/cases.json`: all cases (array). Read/write only through `lib/store.js`.
- `data/leads.json`: all leads (array). Read/write only through `lib/leads.js`.
- `data/uploads/`: uploaded files (random names). Served by
  `GET /api/files/[...path]`. Git-ignored.
- A case looks like:

```json
{
  "id": "C-0001",
  "timestamp": "ISO date (when added)",
  "bpScNumber": "",
  "customerName": "",
  "village": "",
  "productCode": "",
  "branch": "",
  "dealer": "",
  "liaisoning": "",
  "route": "",
  "dealAmount": 0,
  "stage": "login | nameCheck | siteSurvey | paymentWorkStart | bankFileReady | loanIssue | fileSubmission | firstInstallment | receiveDp | dispatch | cashAskPayment | cashPaymentReceived | cashApproval | cashDispatch | assignInstaller | inspectionFile | meterInspection | generationWifi | tariffCheck | warranty | done",
  "steps": {
    "<stepKey>": {
      "...step fields": "",
      "status": "done | hold",
      "submittedAt": "ISO",
      "submittedBy": ""
    }
  },
  "schedule": {
    "<stepKey>": { "timestamp": "", "plannedDate": "", "actualDate": null }
  }
}
```

- In `steps[key]` the field `status` is the pipeline result (`done`/`hold`).
  Do not name a form field `status` (Payment Work Start uses `workStatus`).
- **Storage** (env vars in `.env.example`):
  - **Records: Postgres tables of `prisma/schema.prisma`**. For the app, set **`APP_DATABASE_URL`** to the
    Supabase session pooler (port 5432), with username `urjacon_runtime.<project-ref>`. Migrations create the
    role and its grants. Set a dedicated password for this role outside migrations, for example with
    `\password urjacon_runtime` in an owner `psql` session. URL-encode the password when building the
    connection string. Keep owner credentials in the migration environment.
    Idle transactions end after 60 s, queries after 30 s.
    `lib/sql.js` maps tables to the API's existing record shapes (checked on
    2026-11-27: the old project's 39 cases, 45 leads, 21 users, masters and default assignees read back identical).
    Rule: a value goes to its column / `attachments` when it fits; anything else (empty text, other type, a key with no
    column) stays exactly in the row's `extra` jsonb, with book-keeping in `extra._db`. A save writes only the parts
    that changed (a step submit touches its page visit only); an unchanged save writes nothing and logs nothing.
    Every write runs in one transaction and records the signed-in user for `audit_log`.
  - **Uploads**: private bucket `Urjacon PMSG` (env `SUPABASE_URL` + key, `SUPABASE_BUCKET`), one folder per type (`Leads`, `Quotations`, `Documents`, `Site-Survey`, `Issues`, `Others`; the caller passes `folder` to `/api/upload`, `FileUpload` has a `folder` prop; unknown folder = `Others`). With only the anon key run `supabase/add_pmsg_bucket_policy.sql` once. The old `urjacon-uploads` bucket is still read.
  - **Local JSON files** in `/data` (all three database URLs empty): dev only. On Vercel the disk is
    read-only, so the database vars are **required** there.
- Code entry points: `lib/pg.js` (connection, transactions), `lib/sql.js` (table mapping), `lib/db.js` (JSON
  fallback, uploads), `lib/store.js` (`readCases/getCase/saveCase/removeCase`), `lib/leads.js`, `lib/users.js`,
  `lib/masters.js`, `lib/assignments.js`. Routes call `saveCase(row)` etc., never "write the whole list".
  A new step field: add its column to that page's detail model in `prisma/schema.prisma` (new migration) and the field
  to `STEP_DETAIL` in `lib/sql.js`; until then the field is kept in `case_steps.extra`.
- The old `urjacon_*` tables and their SQL files (`supabase/schema.sql`, `add_assignments.sql`, `add_user_pages.sql`,
  `revoke_anon_access.sql`) are no longer used and were removed from the code.
- Two people saving the same record at once: `version` (raised by a trigger on a real change) is in the tables, but
  the app does not check it yet.

- **One table per page; `case_steps` is gone (2026-12-11).** The visit columns of `case_steps` (`case_id`, `attempt`, `timestamp` = arrived, `planned_date`, `actual_date`, `closed_at`, `hold_code`, `hold_reason`, `retry_date`, `work_status`, `remark`, `submitted_by`, `extra`, `version`) now live **in each page's own table**, next to the page's fields (`login_pmsg`, `bank_file_ready`, `dispatch`, ... 37 tables; Ask 90% Payment and Tariff Code Check got their own tables `ask_90_percent_payment`, `tariff_code_check`). A visit of a case to a page is one row `(case_id, attempt)` of that table (unique, FK to `cases` with ON DELETE CASCADE, the same CHECKs, version / audit / hold triggers; the hold guard is `check_page_hold('<step key>')`). Migrations `20261211100000_page_tables_replace_case_steps` and `20261211110000_runtime_delete_page_tables`. The old table was renamed `case_steps_legacy_20261211` and then **dropped** (migration `20261211120000_drop_case_steps_legacy`, 2026-12-11; no table or view uses `case_steps` any more; the only copy is the backup below); `cash_dispatch` (merged into `dispatch` on 2026-12-10) was dropped; backup `c:/tmp/urjacon-backup-20261210/pages_before_restructure.json`. Code: `lib/sql.js` (`STEP_DETAIL` maps a step key to its table; `pageTable(key)`; `readPageRows` reads the pages; a save updates / inserts the page row with visit + fields together), `lib/pipelineQueries.js` and `lib/loginMis.js` (read the view **`case_visits`**: a `UNION ALL` of the visit columns of every page table with a constant `step_key`, `security_invoker`; a query for one page is pruned to that page's table), `app/api/issue-tracker/revert/route.js` (deletes the rows of the reverted pages from their own tables). The case object, the API output and every form are unchanged. A new page needs its own table with the visit columns (copy any page table of the migration), a runtime RLS policy `urjacon_runtime_access` and grants (SELECT, INSERT, UPDATE, DELETE), and a line in `STEP_DETAIL` and in the `case_visits` view.

- **Old document images migrated into the bucket (2026-12-11).** The owner's folder `Downloads\Bucket Images` (Bitrix document download, named `<BP SC>_<Document>[_1/_2].<ext>`) was uploaded to the `Urjacon PMSG` bucket, folder `Documents/<bp>-<type>-<n>-<hash8>.<ext>` and linked by BP SC Number to the **latest** row of the case (`[{url, name, type}]`): Adhar Card -> `document_receive.aadhaar_files` (918 cases, 1,610 files), Pan Card -> `pan_files` (817 / 1,069), Bank Passbook -> `passbook_files` (879 / 1,025), Bijli Bill -> `bill_files` (1,160 / 1,382), Tally Invoice -> `accounts_cash_receipt.invoice_files` (154 cases that already have a done Accounts Cash Receipt row, 156 files). Jansamarth Approval Letter -> `jansamarth.bank_file_files` (the JanSamarth page's **Digital Approval** field; 303 cases that have a done JanSamarth row, 311 files; added later the same day). Only BP SC Numbers that exist as a case were taken; identical files (same BP + type + content) were stored once; files over 5 MB, `.mht` and `.docx` were skipped. Not migrated yet: Warranty Doc, Quotation, Insurance Doc (no file field exists), 524 invoices whose case has no Accounts Cash Receipt row, 38 files over 5 MB. Script and undo log: `c:/tmp/urjacon-bucket-migration/` (`bucketmig.mjs`, `bucketmig_done.jsonl`). The written rows have `audit_log` user "Bucket image migration".

- **WhatsApp Cloud API keys in `.env` (2026-12-11).** Names (values are secret, never in code or in this guide): `WHATSAPP_ACCESS_TOKEN` (Meta System User permanent token, scopes `whatsapp_business_messaging` and `whatsapp_business_management`), `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID` and `WHATSAPP_APP_SECRET` (the 32-character Meta app secret, for webhook signature checks). They were renamed from `ACCESS_TOKEN`, `PHONE_NUMBER_ID`, `WABA_ID`, `WHATSAPP_SECRET_KEY` (a bare `ACCESS_TOKEN` was easy to mix up with the login tokens `ACCESS_TOKEN_SECRET` / `ACCESS_TOKEN_TTL_MINUTES`). Checked with Meta on 2026-12-11: the number is verified (Cloud API, quality GREEN), the WABA is approved and owns that number, the token is valid and never expires. **No code reads these keys yet**: `POST /api/leads/[id]/send-quotation` and `POST /api/cases/[id]/send-payment-details` still only record the send (the integration points); also needed for incoming messages: a verify token for the webhook (not set).

- **WhatsApp messages are live (2026-12-11, owner asked to start on all pages).** `lib/whatsapp/templates.js` = the 25 approved templates (name, who gets it, variable order, source of each value; variable counts checked against Meta's text), `lib/whatsapp/events.js` = which step submit sends which message (`notifyAfterSubmit`, called by `/api/cases/[id]/submit` after the save; `notifySurveyAssigned`, called by `/api/assign` when a surveyor is chosen by hand on Survey List), `lib/whatsapp/send.js` (`notify`) = the Graph API call + log in table **`whatsapp_messages`** (migration `20261211130000_whatsapp_messages`; status sent / failed / skipped / dry_run; unique per case + event + key so a message goes once; the app login has no DELETE on it). Triggers: Document Receive submit -> doc_received; Document Verification correction (to Document Receive) -> doc_correction, all proper -> doc_verified; Login hold H03 -> login_pending, H02 -> other_vendor, Login Done -> login_done; case arrives at Name Correction / Owner Change -> name_correction / owner_change (the correction text from `correctionHistory`), their completion -> bill_corrected; arrives at Make Agreement -> agreement_sign; Survey List surveyor assigned by hand -> survey_due (customer) + survey_assigned_surveyor (to the surveyor's `users.mobile_number`; skipped and logged when missing), Survey submit -> survey_done; JanSamarth -> jansamarth_approved; Bank File Ready -> bank_file_ready; File Submission -> file_submitted; PHS Loan Decision Sanctioned -> loan_approved, Rejected -> loan_issue; Bank 70% -> bank_first_installment; arrives at Receive DP with Down Payment Required = Yes and a balance (deal - bank 70%) -> down_payment_due, Receive DP submit -> down_payment_received; arrives at Ask 90% -> cash_90_due, 90% Received = Yes -> cash_received (both: 90% of the deal amount); arrives at Subsidy Cheque Documents -> subsidy_cheque_docs (deal - central - state subsidy); Dispatch -> material_dispatched. Repeating events (corrections, login holds, loan issue) are sent once per submit, the others once per case. Empty brand / product type go as "-". **`.env`: `WHATSAPP_ENABLED=true` really sends (anything else is a dry run); `WHATSAPP_GO_LIVE_FROM` (ISO time) = cases made before it are never messaged (the migrated cases, which now have a mobile from the Bitrix MIS).** A case without a valid mobile is skipped and logged. A failed send is logged as failed and does not stop the step; there is no retry yet. Quotation has no template (only recorded). Owner rule: never message a real customer outside this flow without asking.

- **Mobile and address from Bitrix MIS (2026-12-11).** `Downloads\Bitrix MIS.xlsx` (tab Bitrix Deals, 2,507 deals) was matched to the cases by BP SC Number (1,382 of 1,414 found). Only blank fields were filled: **`cases.mobile` for 1,380 cases** (Contact: Work Phone, valid 10-digit, from the latest deal of that BP; 47 BPs have different mobiles on different deals) and **`cases.address` for 1,317 cases**. Nothing existing was overwritten and `village` was not touched; 32 cases have no BP in the file and were left. Audit user "Bitrix MIS import". Undo list (old values): `c:/tmp/urjacon-bitrix-mobile/undo_plan.json`. Not imported yet (owner has not asked): Surveyor, Installer, Dealer, Product Code, Payment Method, installments. **Because the old cases now have a mobile, the WhatsApp go-live needs a cutoff (only events after go-live) before `WHATSAPP_ENABLED` is turned on.**

- **Serial numbers are made by the database (2026-12-11).** Lead / case / user ids (L-0001, C-1415, U-0032) come from the function `public.next_record_id(kind)` and the quotation Ref. No. (URJ/Q/26-27/0107) from `public.next_quotation_ref(fy)` (migration `20261211140000_db_generated_serials`, SECURITY DEFINER, executable by `urjacon_runtime`). `nextRecordId` (`lib/sql.js`) and `nextQuotationRef` (`lib/quotationRef.js`) only call them. `nextval` is atomic, so users saving at the same time always get different numbers (tested: 30 parallel calls, 30 distinct); a number already used by an imported row is skipped, and if the sequence is far behind the table the function moves it forward itself (this was the Direct Document 500 "Could not find a free case number": `case_number_seq` was at 1363 while cases went up to C-1414). The quotation number is reserved when the quotation form opens (counter table `quotation_ref_counter`, one row per financial year, seeded from the highest reference already used), so an abandoned form leaves a gap but a number is never given twice. Never compute a number as max + 1 in the app.

- **JanSamarth submit failed with an empty response (2026-12-11).** The popup's **Quotation Image** (`quotationFiles`) is saved in `jansamarth.quotation_files`, a column the page-table restructure never created, so the save failed with `column "quotation_files" of relation "jansamarth" does not exist` (500, empty body). Migration `20261211150000_jansamarth_quotation_files` adds it (jsonb array, default `[]`) and the Prisma model has it. A check of all 37 page tables against `STEP_DETAIL` found no other missing column. `StepPage.submit` now shows "The server could not save this (error N)" in the popup when the answer has no JSON body.

- **A sent quotation is kept as a PDF in the bucket (2026-12-11).** Before, a sent quotation was drawn again from the lead's live data, so editing the lead (or the database) changed what History showed. Now **Submit** draws the 11-page document in a hidden frame (`renderProposalHtml`, `components/leads/ProposalFrame.js`, without the preview padding that adds blank pages) and posts it to `POST /api/leads/[id]/send-quotation` (`snapshotHtml`, max 6 MB). The server (`lib/quotationSent.js`) makes the **PDF with headless Chrome** (`lib/quotationPdf.js`, `puppeteer-core`; on Vercel / AWS the Chromium of `@sparticuz/chromium`, on a computer the installed Chrome / Edge or `CHROME_PATH`; both packages are in `serverExternalPackages` in `next.config.mjs`; the route has `maxDuration = 60`), stores it in the bucket as `Quotations/<uuid>.pdf` and saves one row in table **`quotation_sent`** (its `pdf_url` is a full signed Supabase link, valid 5 years, that opens in any browser without signing in and can be sent to the customer; without Supabase it is the app's `/api/files/...` link) (migrations `20261211160000_quotation_sent_copies`, `20261211170000_quotation_sent_pdf_link`): lead, sent at / by, reference, number, series, revision, customer, mobile, kW, price, payment mode, **`pdf_url`**, `sha256`, size. This happens **before** the lead is marked sent: if the PDF cannot be made or kept, the quotation is not sent. One row per send (first send, each revision, each new quotation). **Insert-only**: the app login has only SELECT / INSERT and a trigger refuses any UPDATE (even by the owner login). `GET /api/quotation-sent?lead=` lists a lead's PDFs; in the quotation popup's send history each send has a **PDF** link, and the kW / price on that line are the ones that went out. A 11-page proposal is about 0.3 MB and takes about 3 s. Not changed yet: the "Latest Quotation" preview inside the popup is still drawn from the lead's data. Quotations sent before this change have no PDF (the database had none).

- **Pictures in the quotation PDF (2026-12-11).** The proposal points at its pictures with addresses of this site (`/proposal/img/*.png` from `public/`, user uploads `/api/files/...` from the bucket). Headless Chrome has no site address and no login, so the first PDFs had no pictures. `htmlToPdf` (`lib/quotationPdf.js`) now first puts every such picture into the document itself as a data URI (`embedLocalImages`: public files from disk, uploads through `loadUpload`; pictures already `data:` or on another site, like the map tiles and the font, are left) and waits until all images are drawn before printing. `outputFileTracingIncludes` in `next.config.mjs` ships `public/proposal/**` with the `send-quotation` route on Vercel. Tested: logo, cover photo, icons, the default map and an uploaded picture all appear in the 11 pages (about 1 MB). A PDF made before this fix cannot be repaired (the document is not kept): send the quotation again.

- **File links opened in a tab refresh the session (2026-12-11).** A link such as `/api/files/...` opened in a new tab, frame or picture after the 15-minute access token had expired got `401 token_expired` JSON (only fetch calls could refresh). `proxy.js` now sends a GET API request whose `Sec-Fetch-Dest` is document / iframe / embed / object / image through `/api/auth/refresh?next=` like a page; fetch calls keep the JSON 401. A path stored in the database as `/api/files/...` is relative and login-only: for files meant for the customer (the quotation PDF) store a signed link (`signedUploadUrl` in `lib/db.js`).

- **Documents column in every case table (2026-12-11).** Every case step page (`StepPage`, Pending and History, and the mobile card as its last field) has a **Documents** column in the middle of the table (after the page's own columns, before Portal / Assignment; owner decision, 2026-12-11): one small icon per file of the case (image or PDF icon, tooltip = document name), click opens the file; the cell shows 4 icons and a **+N** button that opens a popup with the full list (open, Download, Print, Print all). The files are every file column of the page tables (Aadhaar, PAN, Passbook, Electricity Bill, Terrace photo, Ownership doc, Signed Agreement, JanSamarth Digital Approval, Bank Submission file, Director Approval, Signed Receipt, Invoice, DCR, Work Completion, Portal Submission, Inspection File, geotags, serials, meter images, Final Bank File, correction / owner files, Survey Photos). They come from **one read-only query per page of rows** (`attachDocuments` in `lib/caseDocumentsQuery.js`, called by `queryCasePage`; `row.documents = [{label, name, url}]`, latest visit of each source, the same url shown once); a failure of that query leaves the table as it was. Nothing is saved back to the case, and the case object / forms are unchanged. Component: `components/steps/RowDocuments.js` (uses `IMAGE` / `printFiles` exported from `CaseDocuments.js`). **Opening the files:** `GET /api/files/...` (`app/api/files/[...path]/route.js`) now also accepts the migrated names `Documents/<bp>-<document>[-<n>]-<hash8>.<ext>` and `.jpeg` (it only served `<uuid>.ext` before, so these links answered 404). **Mobile card:** the Documents icons sit right under the customer / case line (`documents` prop of `MobileCard`), not behind "Show all details". **Known gap:** the older document viewer (`CaseDocuments` in the Document Verification / Login popups) reads `steps.documentReceive.<doc>.files`, which `lib/sql.js` only builds when the printed name `<doc>_name` is filled, so the images migrated from the bucket (their names are empty) show in the table column but not yet in that popup viewer.

- **Relational schema (core + detail design, used by the app).** `prisma/schema.prisma` (Prisma 7,
  `prisma7.config.ts`) in the `.env` Supabase project. Apply changes with `prisma migrate deploy --config prisma7.config.ts`
  using `DIRECT_URL` (see `prisma/migrations/`). Tables:
  - `steps` (master of the 38 case pages + `done`: label, sidebar group, order, **`tat_days`**, **`can_hold`**) and
    `hold_codes` (H01..H22). `cases.stage`, `case_steps.step_key`, `issues.from_step` and `case_steps.hold_code` are
    foreign keys to them.
  - **`case_steps`**: one row per **visit** of a case to a page (`attempt` 1, 2, ...): `timestamp` (arrived),
    `planned_date` (= timestamp + steps.tat_days), `actual_date` (done), `closed_at` (left without being done: issue,
    JE reject, portal revert), `hold_code` / `hold_reason`, `retry_date`, `work_status`, `remark`, `submitted_by`, `extra`.
    A case coming back to a page gets a **new** row, so history is never overwritten. No status column: done =
    `actual_date`; sent back = `closed_at`; hold = `hold_reason`; pending = otherwise. A trigger allows a hold only on a page
    with `can_hold` (Document Receive, Document Verification, Login PMSG, PHS & Loan Decision, Accounts Cash Receipt, JE,
    Portal Approval, Balance Clearance, Warranty). TAT / delay of every page comes from this one table.
  - **Page detail tables** (34, named after the sidebar labels: `document_receive`, `survey_list`, `bank_70_percent`, ...):
    only the page's own fields, `case_step_id` 1:1 with the visit. Ask 90% Payment, File Submission in Bank, Meter
    Installation and Tariff Code Check have no own field, so no detail table.
  - **`attachments`**: every uploaded file as one row (owner lead / case / case step / quotation / issue, `kind` = the
    form field such as `aadhaarFiles`, `position`, `path` = `/api/files/...`).
  - `leads`, `call_tracker`, `quotation`, `cases`, `issues`, `payment_details_sent`, `assign_work`, `users`, `masters`,
    `page_default_assignees` as before. `leads`, `quotation` and `issues` keep their own business `status`.
  - **Strong rules**: all times `timestamptz` (UTC); dropdown fields (branch, dealer, liaisoning, route on leads / cases;
    responsible person and route on Bank File Ready; installer on Assign Installer / Installation Pending) have a
    `(type, value)` foreign key to `masters` (only a listed value saves; renaming a master value updates every row; a used
    value cannot be deleted: set `masters.active = false`); CHECK constraints for every fixed choice, non-negative amounts,
    dates in order and Subsidy Cheque only for Odisha; `version` on leads / cases / case_steps is raised by a trigger on
    every update (optimistic lock: update `WHERE id = ? AND version = ?`); `audit_log` gets a row for every insert / update /
    delete on every table (password hashes left out; `changed_by` = `SELECT set_config('app.user', '<name>', true)` in the
    app's transaction); RLS on every table with no policies.
  - `extra` jsonb still holds older / unmapped values (nothing was lost). Data: the old project's `urjacon_*` data
    (39 cases, 45 leads, 21 users, 329 files, ...) copied on 2026-11-27; the C-0027 / C-0028 earlier visits were rebuilt
    as attempt 1. `Route 1` and `Ravi Installer Team` were added to the masters because cases already used them.
  - The app reads and writes these tables through `lib/sql.js` (see Storage above). Uploaded files are still in the
    old project's bucket.

## 9. API

| Method                    | Route                                 | Purpose                                                              |
| ------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
| GET                       | `/api/leads`                          | All leads                                                            |
| POST                      | `/api/leads`                          | Add an open lead                                                     |
| PUT / DELETE              | `/api/leads/[id]`                     | Update/reopen/lose a lead; admin-only cleanup delete                 |
| POST                      | `/api/leads/[id]/send-quotation`      | Mark quotation sent; future WhatsApp delivery integration point      |
| POST                      | `/api/leads/[id]/convert`             | Confirm a qualified lead and create its linked case                  |
| GET                       | `/api/cases`                          | All cases                                                            |
| POST                      | `/api/cases`                          | Disabled: returns an error directing the user to confirm a lead      |
| PUT / DELETE              | `/api/cases/[id]`                     | Edit / delete a case (no UI uses these right now)                    |
| POST                      | `/api/cases/[id]/submit`              | Submit a step: `{ step, data }`. 409 if the case is not at that step |
| POST                      | `/api/auth/login`                     | Sign in: sets the access + refresh cookies (public)                  |
| POST / GET                | `/api/auth/refresh`                   | New access + refresh token from the refresh cookie (public)          |
| POST                      | `/api/auth/logout`                    | Revoke the refresh token, clear both cookies (public)                |
| POST                      | `/api/users/[id]/password`            | Admin: set a user's password (no current password); user signed out |
| GET                       | `/api/auth/me`                        | Signed-in user (401 if the session ended)                            |
| GET / POST / PUT / DELETE | `/api/users`, `/api/users/[id]`       | User management (admin only)                                         |
| GET                       | `/api/masters`                        | All masters (any signed-in user)                                     |
| POST / DELETE             | `/api/masters`                        | Add / remove a master value (admin only)                             |
| POST                      | `/api/upload`                         | Upload a file (JPG/PNG/WEBP/GIF/PDF, max 5 MB)                       |
| GET                       | `/api/files/[...path]`                | Serve an uploaded file                                               |

Validation always happens on the server (`lib/validate.js`), even if the form
also checks.

## 10. Working rules and testing

- Make the smallest change that does the request. Do not restyle or move other
  things.
- After a change: `npm run build`. For UI work, look at it in a browser
  (screenshot at 1440x900) before saying it is done.
- Test the API flow with a temporary case: create, submit each step, check
  `stage` and `schedule`, then **delete the temporary case** and any uploads.
  Never leave test data in `data/cases.json`. Real test cases the owner added
  (e.g. C-0001 to C-0004) must not be deleted.
- **Demo data**: `node scripts/seed-demo-data.mjs <app url>` adds one record to every page
  (5 leads for the lead pages and one case per workflow stage) through the real API, so
  every validator runs. Ids it created are in `scripts/.demo-seed-ids.json`; delete those
  records to remove the demo data. Customers are dummy; BP/SC numbers start with 10 / 30.
- Do not kill the owner's running dev server. If the UI looks broken (dark
  background, missing buttons), the dev server has stale CSS: stop it, delete
  `.next`, run `npm run dev` again.
- **The dev page reloads many times (dev server only).** Seen after a restart with a tab still open: the log in
  `.next/dev/logs/next-development.log` showed a full page load every ~0.4 s, each followed by "Compiled in Nms". The login /
  refresh-token flow is not the cause (checked in real Chrome: an expired access token plus a valid refresh cookie gives one
  navigation to `/dashboard`). `next.config.mjs` now sets `experimental.turbopackFileSystemCacheForDev: false` (no saved
  Turbopack dev cache restored on start: the first compile after `npm run dev` is a little slower). Production does not use
  the dev server, so it cannot do this. If it ever repeats: stop `npm run dev`, delete `.next`, start again, and do not run
  `npm run build` while the dev server is running.
- The "server caches disabled" warning in dev is harmless (browser DevTools
  "Disable cache" is on).
- Shell scripts on Windows: Python prints `\r\n`, so IDs read in a `while read`
  loop carry a hidden `\r` and DELETE silently does nothing. Strip it, then
  check the data file after cleaning up.
- Google Sheets/Drive links the owner shares may be private and unreadable. If
  so, say it plainly and ask for the column names instead of guessing silently.
- Open items: Edit/Delete of a case from the UI was removed along with the old
  Document Collection page; a "Delay" column (Planned vs Actual) is not built yet.

### Issues & Problems linked with the case issue flow

- A case issue (Report Issue on a step page, Login Hold, JE rejected, Portal revert) is also written to `issue_tracker`
  (`linkCaseIssue` in `lib/issueTracker.js`): Source "Step issue", `page_key` = the page it came from, linked `case_id`
  (column Case links to the case's current page). Fixing it in Document Receive / Verification closes the linked row
  (`resolveLinkedCaseIssue`). The Document Receive issue popup has **Open in Issues & Problems** (`?q=<case id>`).
- Two kinds of issue: a **page issue** (the case issue above) shows in Document Receive > Issue data **and** in Issues &
  Problems (Source "Page issue"); a **customer issue** reported with the Issues & Problems form shows **only** there
  (Source "Customer issue", no page, the case does not move, never in Document Receive). The form refuses the same open
  issue for the same BP SC twice (409). Migration `20261130090000_issue_tracker_links` (page_key, case_issue_at,
  one tracker row per case issue).

### Mobile view (below the `md` breakpoint, 768px)

- The sidebar becomes a drawer (menu button in the top bar, closes on navigation); the top bar hides the date.
- Every data table shows **one card per row** instead of the table (`components/MobileCards.js`: title = customer, sub = case /
  lead id, status pill, first 6 fields, **Show all details** for the rest, the Update / row action at the bottom). The table is
  hidden there (`hidden md:table`) and the card list is `md:hidden`, so the desktop layout is unchanged. Used by `StepPage`,
  `LeadTable` (Leads, Lead Tracker, Quotation), Issues & Problems and Assign Work. A new table page should add its cards the same way.
- The sidebar shows the Pending count of each page (`GET /api/sidebar-counts`), not the step number (not for Quotation).

- **Quotation builder: site location (2026-12-11).** Section 2 of `ProposalBuilder` has, besides the place / Maps link box, **Latitude** and **Longitude** boxes (paste "lat, long" or a Maps link into either and both fill; `setCoord`) and **Use current location** (browser geolocation, then the map is built). **Find & add map** saves the coordinates in the proposal as `locLink = "lat, lng"`; `leadFieldsFrom` (`lib/proposal/lead.js`) also copies them to the lead's `latitude` / `longitude` **only when the lead has none** (a live-captured location is never overwritten). Section 8 shows **Make map from lat, lng** when coordinates exist and warns when the 3D link does not start with http(s). Known: a 3D link without a 3D screenshot is not shown in the document (the link button sits on the image).
- **Project Location follows the site location (2026-12-11).** The quotation's Project Location heading now shows the coordinates (or place text) of the builder's **Site location** field (`locLink`, engine `renderDocument`); with it empty it still shows the customer address. The QR / Maps link already came from the same field. Pasting "lat, long" or a Maps link into the Latitude / Longitude boxes also rebuilds the location map from those coordinates.

- **Runo CRM webhook, step 1 (2026-12-11).** `POST /api/runo/webhook` (public in `proxy.js`, `app/api/runo/webhook/route.js`) only **stores** every call Runo makes in table `runo_webhook_events` (migration `20261211180000_runo_webhook_events`: headers without cookie / authorization, JSON payload or raw body, `verified`) and always answers 200; it changes no lead or case yet. `verified` = the shared secret `RUNO_WEBHOOK_SECRET` (`.env`) came as header `x-runo-secret` / `x-webhook-secret`, `Authorization: Bearer` or `?secret=`. URL on Vercel: `https://urjaconproject.vercel.app/api/runo/webhook`. Next steps (after Runo's real payload is seen): `runo_mappings`, `call_logs`, `lead_activities`, `runo_sync_logs`, sending leads to Runo (`RUNO_API_KEY`).

- **WhatsApp goes to old and new cases (2026-12-11, owner decision; replaces the go-live cutoff above).** `WHATSAPP_GO_LIVE_FROM` was removed from `.env`, `.env.example` and `lib/whatsapp/send.js`: every case with a valid mobile (migrated ones too, mobile from the Bitrix MIS) gets the message of an event when that event happens (a step submit / assignment). Nothing is sent in bulk and nothing is sent for steps that were done before; each case + event is still sent once (`whatsapp_messages` dedupe). `WHATSAPP_ENABLED=true` is the only switch.

- **Runo webhook, step 2: call_logs (2026-12-12).** Runo's real payloads (its "Webhook payload details" PDF): a **call event** `{callId, callerId, calledBy, name, customerId, phoneNumber, startTime, duration, type incoming|outgoing|missed, tag null|unanswered, createdAt, userPhone, processId}` (times are epoch seconds; an unanswered outgoing call is `type outgoing, tag unanswered, duration 0`) and a separate **recording event** `{callId, recordingUrl}` (a link in an AWS S3 bucket). `POST /api/runo/webhook` still stores every call in `runo_webhook_events`, and a **verified** one (secret matched) is also upserted into table **`call_logs`** (migration `20261212100000_runo_call_logs`, model `CallLog`, one row per `call_id`; the recording event fills `recording_url` in any order; the call is matched to a case and a lead by the last 10 digits of the phone: `case_id` / `lead_id`, empty when none). An unverified call is kept only in the raw table. The secret goes in the URL because Runo's webhook has no header / signature: `https://urjaconproject.vercel.app/api/runo/webhook?secret=<RUNO_WEBHOOK_SECRET>`. **Recordings are not downloaded yet**: Runo can only write to an AWS S3 bucket (no custom endpoint, so Supabase Storage does not work for it), so `recording_url` is just stored until the bucket question is settled (Runo's own link vs an AWS bucket, owner has no card for AWS yet). Runo API (not used yet): base `https://api.runo.in/v1`, header `Auth-Key`, `POST /crm/allocation` (send a lead), `GET /call/logs?date=&pageNo=` (past dates only, backup sync), limit 10 requests / 10 s.

- **Pictures open in a viewer on the page, not a new tab (2026-12-14).** Clicking a picture icon of the Documents column (`RowDocuments`) or of the document list (`CaseDocuments`: Document Verification, Login PMSG, ... popups) opens `components/steps/FileViewer.js`, a full-screen viewer (portal, above popups): zoom - / + (double tap / double click = 2.5x), swipe or arrows to the next / previous picture of that case, Download, Print and Open in a new tab, Escape closes only the viewer. **PDFs keep opening in their own tab** (phones do not show a PDF inside a frame), and a ctrl / cmd / shift click or middle click still opens the file in a tab. Only the picture on screen is requested (no preloading of the neighbours) from the same `/api/files/...` URL (`Cache-Control: private, max-age=3600`), so the bandwidth used is the same as before. Printing (`printFiles`) is unchanged.
- **Every picture link opens in the viewer (2026-12-14, extends the note above).** `components/steps/PictureLinks.js`, mounted once in `components/Shell.js`, listens for clicks on any link to an uploaded picture (`/api/files/...jpg|jpeg|png|webp|gif`): the file chips of every upload (`FileUpload`), the Document Verification and Issues popups, table cells, Issues & Problems and Quotation lists. It opens `FileViewer` on the page with the other pictures of the same cell / list / section, so nothing else needed changing. It leaves alone a link a component already handled (`defaultPrevented`), ctrl / cmd / shift / alt / middle clicks, `download` links and PDFs, which keep opening in a tab as before. A new link to an uploaded picture needs no extra code to get this.
- **Rows per page is 25 / 100 / 500 (2026-12-14, 1000 removed).** `TABLE_PAGE_SIZES` in `lib/tablePagination.js` is the one list: the shared `components/TablePagination.js` dropdown on every table page and `readTableQuery` on the server (a `pageSize` outside the list falls back to `DEFAULT_PAGE_SIZE` = 25; every table page starts at 25, owner decision 2026-12-15; all lists are paginated in SQL with limit / offset, and Issues & Problems now uses the same list instead of its own 1-200 range) both read it, so a request for 1000 is no longer accepted anywhere (Leads, Lead Tracker, Quotation, every step page, Assign Work, Saved MIS).
- **Customer Documents page (2026-12-14).** `/customer-documents` (`app/customer-documents/page.js`, sidebar group **Information**, after Issues & Problems, icon FolderOpen): search a customer (name, BP SC Number, mobile, village, Case ID), the table shows Case ID, BP SC Number, mobile, village, the page the case is on and how many files it has; **View** opens `components/steps/CustomerDocumentsModal.js` with **every file uploaded for that customer, grouped by the page it came from** (`groupDocuments` in `lib/documentGroups.js`, in pipeline order), each with Download and Print, pictures opening in the page viewer; **Download all (ZIP)** makes one `<Customer>_documents.zip` in the browser (`lib/zipWrite.js`, folders per page, stored uncompressed; each file is fetched once, so the bandwidth equals downloading them one by one) and **Print all**. Only files that exist are shown (no empty placeholder for a document not uploaded) and a new upload appears by itself: the files are read live from the same query as the Documents column (`attachDocuments`, `lib/caseDocumentsQuery.js`), no copy is stored. `GET /api/customer-documents?q=&page=&pageSize=` (customers with file counts, server-side pagination 25 / 100 / 500) and `?case=<id>` (the files of one case), code in `lib/customerDocuments.js`; database needed. **Access:** the slug `customer-documents` is a grantable page (`GRANTABLE_PAGES`): admin, management and role `user` have it, a team (or a user with a custom page list) only when the admin ticks it under Information in Settings > Users > Page access; a user who has it sees **every** customer (the "only my assigned work" rule does not apply to this page). It is not offered as a page for default assignees (Settings > Assignees). Not included: files that live on leads / quotations (lead site photo, quotation PDF) and survey photos of the individual checklist items. Adding a new file column to a page table means adding it to `SOURCES` in `lib/caseDocumentsQuery.js` (and its label to `lib/documentGroups.js`).

- **Customer Documents page removed (owner decision, 2026-12-16; replaces the Customer Documents page note above and its universal-search links).** The separate `/customer-documents` page, sidebar entry, dedicated API/modal and ZIP download were removed because every workflow page already shows its document count and files in the **Documents** column. Existing uploads and the shared per-page document query (`attachDocuments`, `RowDocuments`) are unchanged. Completed cases no longer link to a separate documents page from global search.

- **Reverted cases first, issue cases coloured (2026-12-14).** On every case step page's **Pending** tab a case that is waiting there after a Revert (`row.revert.open`) is listed **first** (`top` in `pageRows`, `revert_open` in `queryCasePage`, `lib/pipelineQueries.js`; the rest keeps the newest-first order) and has a **red dot** in front of the customer name (table and mobile card, `customerCell` in `StepPage`). A case that has an **open row in Issues & Problems** (a customer issue does not move the case; `attachOpenIssues` sets `trackerIssueOpen`, read-only, Revert rows excluded) gets the same rose row colour as a case with an open page issue. History tabs and every other output are unchanged.

- **TAT page stays as it was (owner decision, 2026-12-14).** A bigger TAT version (seven types, weekly offs, state-wise holidays, Time left / Time taken, new Delay rule) was built and then **taken out again**: the TAT page, `lib/tat.js` and `StepPage` are exactly the deployed version (3 types, Sunday off, Delay as in section 4). The database keeps the extra columns of migration `20261214100000_tat_types_week_off_holidays` (`steps.tat_time / tat_days_after / tat_cutoff`, `working_hours.week_off`, table `holidays`); they are additive and **no code reads them**. Do not add TAT features unless the owner asks.
- **Portal approval and subsidy are MIS-driven (owner decision, 2026-12-14).** Upload MIS keeps the seven required portal columns and adds five optional columns: `portal_approval_date`, `subsidy_redeem_date`, `subsidy_reference`, `central_disbursal_date`, `state_disbursal_date`. `login_mis.status_changed_at` is system-generated and changes only when Status changes. A matching case at Portal Inspection Approval is completed when Status moves beyond Inspection to `Subsidy Request (...)` or `Subsidy Disbursal (...)`; `Subsidy Request (Redeemed)` / any Disbursal status completes Subsidy Redeem, and `Subsidy Disbursal (Disbursed)` completes Subsidy Disbursal. Missing optional dates/reference stay blank; no portal value is invented. The detailed Vendor Applications export is also accepted: `Inspection Date`, `Subsidy Redeem Date` and `Subsidy Disbursed Date` map to the corresponding optional fields. Every automatic page row says `MIS Auto Update` and keeps the MIS status in its audit data. A re-upload checks automation even if the row itself is unchanged. **Routing:** Cash goes Portal Approval -> Tariff Check -> Balance Clearance -> Subsidy Redeem (server validation also blocks redeem before clearance); Subsidy Cheque goes directly Portal Approval -> Subsidy Redeem -> Disbursal -> Cheque Deposit -> Balance Clearance; Loan keeps Final 30% before subsidy. Migration `20261214150000_portal_mis_subsidy_automation` adds the MIS columns and moves existing uncleared Cash cases from Subsidy Redeem back to Balance Clearance.

- **Loan rejected: the case goes back to JanSamarth (owner decision, 2026-12-14; replaces "the case stays on hold, H08" for PHS & Loan Decision).** When PHS & Loan Decision is saved as **Rejected** (reason required, as before), `/api/cases/[id]/submit` calls `applyLoanRejection` (`lib/loanRejection.js`): the case goes to **JanSamarth** with a fresh schedule and no assignment, and the data of **JanSamarth, Bank File Ready, File Submission in Bank and PHS & Loan Decision** is hard deleted (the page tables' visits are deleted in the same transaction that saves the case, like Revert; uploaded files stay in storage). The case then walks the loan path again, step by step. Nothing is lost: `row.loanRejections` (in `extra`; reason, bank, branch, who, when and the deleted pages' data as `previous`) is kept, and the JanSamarth popup shows **Loan Rejection Reason** and **Rejected By Bank** in its Important details (`importantDetails` in `lib/caseDetails.js`). A second rejection adds another entry. The customer still gets the `loan_issue` WhatsApp message (once per rejection). No Revert row is made in Issues & Problems. A case whose path has no JanSamarth / PHS page keeps the old behaviour (hold H08). Nothing else changed: the validator (`loanIssue`), the hold code and every other page are as before.

- **Survey with no smart meter no longer holds (owner decision, 2026-12-15; replaces "Smart Meter Present? = No stays in Pending").** Whatever the answer, a submitted Survey List is complete (`siteSurvey` validator `hold: false`) and Dispatch is open. For a **Chhattisgarh** case with **Smart Meter Present = No** the WhatsApp event **`smart_meter_needed`** goes to **Satyam** (`lib/whatsapp/events.js`, recipient type `staff`; his mobile is the `mobile_number` of the active user whose name starts with "Satyam", else `SMART_METER_WHATSAPP_MOBILE` in `.env`; no number = logged as skipped; once per case). Template `smart_meter_needed` (to be created in Meta, en_US), variables: {{1}} customer name, {{2}} BP SC number, {{3}} state (always "Chhattisgarh"); suggested body: "Smart meter lagwana hai. Customer name: {{1}} BP SC number: {{2}} State: {{3}}". Needs migration `20261215120000_whatsapp_staff_recipient` (widens the `recipient_type` CHECK). A survey that was already saved on hold with "No" before this change still shows "Smart meter needed" until it is resubmitted.

- **Installation Pending: serial photos + geotag are back; location errors are explained (2026-12-15).** The popup asks again for the required **Panel Serial Photos** (up to 20), **Inverter Serial Photo** (up to 2) and **Plant Geotag Photo** (up to 2) (`PROCESS_CONFIG.installationComplete`; they had been taken out on 2026-12-10, the columns / `STEP_DETAIL` mapping never went away, and Inspection Pending / Final 30% read the geotag from here) beside the date, installer and **Capture Live Location**. A refused or failed capture now shows the reason right under the button (`locationError` in `ReferenceStepForm`): blocked for the site, blocked because the page is inside another site's frame (an embedded copy shows **Open in a new tab**: the browser gives no pop-up unless that site's iframe has `allow="geolocation"`), timeout (30 s) or GPS off.

- **Tariff Check runs beside Final 30% for Chhattisgarh Loan cases (owner decision, 2026-12-15).** When **Plant Commissioning** of a **Chhattisgarh Loan** case is submitted, `/api/cases/[id]/submit` marks the case `tariffParallel: true` (kept in `cases.extra`, no migration) and creates `schedule.tariffCheck`: the case goes to **Final 30% Bank File** as before **and** appears on **Tariff Code Check** at the same time. The case walks Final 30% File -> Final 30% Received -> Subsidy Redeem -> Subsidy Disbursal -> Balance Clearance -> Warranty -> Handover step by step; Tariff Check is not on its path any more (`closurePath` leaves it out when `tariffParallel(row)`), does not move the case's stage when submitted (`tariffOpen` in `lib/workflow.js`, `tariffOpenSql` in `lib/pipelineQueries.js`, the same pattern as Make Reference / Survey List: Pending on the page = stage is Tariff Check **or** `tariff_open`, History = done) and can be completed **at any time** (the validator skips the Balance Clearance requirement for `tariffParallel`). It only blocks **Warranty**, which still needs Tariff Check done for Chhattisgarh. **Unchanged:** Odisha Loan cases (no Tariff Check), Cash and Subsidy Cheque cases (Tariff in the path as before), and every Chhattisgarh Loan case that finished Plant Commissioning before this change (no marker: Tariff stays on their serial path after Balance Clearance). Visibility: admin, management and the Tariff Code Check page's default assignees / page access see the parallel rows; the sidebar count includes them (`out["tariff-code-check"]`).
- **Tariff Check beside Final 30%: assignment and the Warranty gate (2026-12-15, extends the note above).** Tariff Check stays **required before Warranty** (like Survey before Dispatch): the Warranty popup shows a red notice while a Chhattisgarh case's Tariff Check is not done (the server check is unchanged). A parallel Tariff Check row has **its own assignment**: the Assign button on Tariff Code Check stores `tariffAssignedTo` / `tariffAssignedToIds` (+ `tariffAssignedBy / At`, in `cases.extra`) for a `tariffParallel` case and does **not** touch the assignment of the case's own page (`tariffBesideStage`, `tariffAssigneeIds` in `lib/assign.js`; `POST /api/assign`). The row is visible to **the people it was assigned to, the page's default assignees, admin and management** (`canSee`, the `tariff_assignees` column in `lib/pipelineQueries.js`); the Assigned To / Assignment columns of that page show the tariff assignment (`tariffAssigneesLabel`). Anyone else does not see it.

- **Universal search in the top bar (2026-12-16).** `components/GlobalSearch.js` (in `Topbar`, left of the date; full width on phones): type a **customer name, BP SC Number, mobile or Case / Lead ID** (2+ characters, 350 ms debounce). `GET /api/search?q=` (`lib/globalSearch.js`, database needed) answers how many customers match (cases in process + open leads, "+" when more than shown), and for the latest 15 of each: name, BP SC, Case ID, mobile, village, state and **the page(s) the customer is on now** (`pagesOf`: the case's own page plus Survey List / Make Reference / Tariff Check when they run beside it; a completed case offers Customer Documents). Each page is a button to `/<page>?q=<BP SC or ID>`; **Step pages, Leads, Lead Tracker / Quotation and Customer Documents read `?q=`** and start their own search with it (as Issues & Problems already did). Visibility is the normal rule (`canSee`): admin, PC and management see every customer (exact count by SQL), others only what is assigned to them (counted among the latest 60 matches); **a page the user cannot open is not listed, and a customer that is on none of the user's pages is left out of the results and the count** (2026-12-16). Read-only; nothing is stored.

- **PDFs open inside the viewer too (2026-12-16).** `components/steps/FileViewer.js` now shows a PDF page by page inside the page (also on phones), rendered by pdf.js (`pdfjs-dist`, legacy build, lazy-loaded) in `components/steps/PdfPages.js` (canvases drawn only when near the screen, zoom - / + works). `VIEWABLE` (`CaseDocuments.js`) = pictures + PDF: the Documents column, the document lists and `PictureLinks` use it, so any `/api/files/...pdf` link opens in the viewer. Download / Print / Open in a new tab stay in the viewer's bar; **Print** of a PDF still opens it in its own tab. If a PDF cannot be drawn the viewer says "Could not load this file." and Open in a new tab still works.

- **Final 30% Bank File: Plant Geotag, DCR and Invoice are download-only (2026-12-16).** Those three rows of the popup (`groups` of `finalBankFiles`, `locked: true` in `lib/processConfig.js`) have no upload button any more: the files already uploaded at Installation Pending and Bill & DCR come in by themselves and each has a **Download** link (`showDownload` + `downloadAll` of `FileUpload`, PDFs included). **Additional Files** still allows an upload. The saved value is the same single `finalBankFiles` list; Inspection Pending is unchanged.
- **Final 30% Bank File files are optional (2026-12-16).** `finalBankFiles` is no longer required (owner decision): a case whose geotag / DCR / invoice were never uploaded, and no Additional Files, still submits.
- **Documents column also lists JanSamarth Quotation Image, Issue Attachments and Quotation PDFs (2026-12-16).** `attachDocuments` (`lib/caseDocumentsQuery.js`) now also reads `jansamarth.quotation_files`, the files of the case's `issue_tracker` rows ("Issue Attachment") and the `quotation_sent.pdf_url` PDFs of the case's lead ("Quotation PDF"). Every file column of every page table was already listed; a case shows only what was really uploaded (checked 2026-12-16: most migrated cases have only Document Receive / JanSamarth files, later-page files exist only on newer cases).
- **Migrated documents show in the popup viewer (2026-12-16; closes the "Known gap" of the Documents column note).** `lib/sql.js` now builds `steps.documentReceive.<doc>` when the document has files even if its printed name is empty (name `""`), so the images migrated from Bitrix appear in Document Verification / Login and the other document viewers, not only in the Documents column. Found with case C-1291 (BP 512322070105).
- **Handover is download-only; Warranty Documents are uploaded at Warranty (owner decision, 2026-12-16; replaces the Handover file rules of 2026-12-15).** The **Warranty** popup has a required **Warranty Documents** upload (up to 10; `warrantyFiles`, checked in the `warranty` validator, kept in `warranty_handover.extra`, no migration). The **Handover** popup (`PROCESS_CONFIG.handover`) now shows **Invoice** (Bill & DCR / Accounts Cash Receipt), **Receipt** (Accounts Cash Receipt), **Warranty Documents** (Warranty page) and **Consumer Agreement** (Make Agreement) as `locked` fields: filled by themselves, **Download** only, no upload, none required (a case missing one still completes). The Documents column also lists the warranty files (`warranty_handover` `extra->'warrantyFiles'`). A case that is already at Warranty must upload the documents there before it can be completed.
- **Document Receive uploads are not compressed; Issues & Problems rows can be removed (owner decision, 2026-12-16).** `FileUpload` has a `keepOriginal` prop used by every upload of the Document Receive popup (customer documents are already low resolution): the file is sent as it is, and only a file over the 5 MB upload limit is shrunk (max side 4000 px, quality 0.92). Every other upload (survey photos, Issues, ...) still compresses as before (`lib/imageCompress.js`). There is **no Remove / delete for issues** (tried and taken back at the owner's request, 2026-12-16): unwanted issues are handled with **Reject** in the Update popup.
- **Reject Issue (owner decision, 2026-12-16, replaces the removed Remove button).** Issues & Problems > Update popup has **Reject Issue** next to Reject Deal for admin, management and the page's default assignee, on **every issue** (with or without a case, any step) except a Revert row. It needs a reason, `POST /api/issue-tracker/[id]/reject-issue` (`rejectIssue` in `lib/issueTracker.js`) closes the row (resolution remark "Issue rejected: <reason>", who / when) and it moves to **History**; nothing is deleted and the case is not touched. **Reject Deal** is unchanged (case to Lost Deals).
- **Long dropdowns get a search box by themselves (2026-12-16).** `components/Select.js` (`DropSelect`): a dropdown with **more than 10 real options** (the empty "Select" row is not counted) shows a **Search...** box at the top of its list (type to filter, arrows + Enter pick, Escape closes). A parent that passes its own `searchable` (Dealer, BP SC / customer filters) keeps control; lists of 10 or fewer, and the radio buttons for 2 to 4 options, are unchanged. Native `<select>` elements, if any, are not covered.
- **Dark mode fixes (2026-12-16).** Found with a contrast audit in headless Edge (every main page and popups in dark mode). `app/dark-mode.css` now also: gives `bg-slate-900` / `bg-slate-800` real dark values (the Toast, the quotation price box and the file remove dot had white text on a near-white box, so they were invisible); keeps popup / mobile-menu backdrops (`bg-slate-900/50`, `/70`) dark (they had turned light); lifts the very faint `text-slate-300` (empty "—", counts of 0); sets one readable colour for every input / textarea placeholder (top-bar search included); uses the darker teal behind white text on filled brand chips / buttons. New components should not use `bg-slate-900` / `bg-slate-800` for a dark box without these overrides.
- **No sub-heading under the page title (owner decision, 2026-12-16).** Every page shows only its title (`h1`): the grey description line was removed from `StepPage` (all case pages), `LeadPipelinePage` (Lead Tracker, Quotation), Leads, Issues & Problems, Assign Work, Upload MIS, Monitoring, Dashboard and Settings. The `subtitle` props are still passed by the pages but are not drawn; the sign-in page keeps its own text. Where this guide says a page "subtitle" it is not shown any more.

- **Issue Type "Fix document" (owner decision, 2026-12-19).** Issues & Problems > Report issue > **Issue Type** has a third option, **Fix document**, next to Issue and Revert. It asks the BP SC Number (must be a case in the system), **Document to fix** (`lib/fixDocuments.js`: Aadhaar, PAN, Passbook, Electricity Bill, Terrace Geotag Photo, Ownership Doc / Salary Slip = the file columns of `document_receive`) and **What is wrong with the document**; `POST /api/issue-tracker` saves a normal Pending issue with `issue_tracker.issue_type = 'Fix document'` and `fix_document` (migration `20261219100000_issue_fix_document`: new column, `issue_tracker_type_chk` widened, `issue_tracker_fixdoc_chk`). Source column shows "Fix document · <document>". Its **Update popup** has an **Upload <document> again** block (`components/issues/FixDocument.js`, `POST /api/issue-tracker/[id]/fix-document`, anyone who can see the issue): the new files (max 5, not compressed) **replace that document's files on the case's latest Document Receive row**; the case does not move, the old files stay in storage and the change is written in the issue's remarks. The issue is then closed with the usual assign / Mark resolved steps. Issue and Revert behave exactly as before. Cheque 1 / 2 and Payment Agreement are not in the list yet.
- **"Fix document" is also in the step pages' Report Issue popup (2026-12-19).** The **Report issue** popup of every case step page (`IssueReportForm`, `allowFixDocument`, opened with ticked rows) has **Fix document** as the last Issue Type; it shows **Document to fix** and, on submit, creates an Issues & Problems issue of that type for each ticked case (`StepPage.reportIssue` -> `POST /api/issue-tracker`). **The case does not move** (the other types still send it to Document Receive, unchanged); the document is uploaded again from the issue's Update popup. Lead Tracker / Quotation's Report issue popup is unchanged.
- **"Fix document" lists every document; files can be removed and uploaded again (owner decision, 2026-12-19, replaces the "Document to fix" dropdown of the two notes above).** Both Report issue popups (Issues & Problems and the step pages) have **no document dropdown**: choosing Issue Type **Fix document** only needs the BP SC Number of a case and the description (`issue_tracker.issue_type = 'Fix document'`; migration `20261219110000_issue_fix_document_all` removed the `fix_document` column and its CHECK). The issue's **Update popup** (`components/issues/FixDocument.js`) lists **every document of the case** (Aadhaar, PAN, Passbook, Electricity Bill, Terrace Geotag Photo, Ownership Doc; Cheque 1 / 2 and Payment Agreement when the case has them) with its files: **x removes a file, Upload adds one** (max 5, not compressed), **Save documents** replaces only the changed documents (`GET` / `POST /api/issue-tracker/[id]/fix-document`, `caseDocumentFiles` / `replaceIssueDocuments` in `lib/issueTracker.js`, list in `lib/fixDocuments.js`): the file column of the case's latest Document Receive row and, for older saves, the copy kept in its `extra`. A document must keep at least one file. The case does not move; old files stay in storage; the change is written in the issue's remarks. Tested end to end on 2026-12-19 (report, list, empty refused, replace, restore, issue deleted).

- **Upload MIS shows what is required and lets blank values be fixed on the page (owner decision, 2026-12-19).** Before a file is chosen the page lists the **required** columns (red `*`: `bp_sc_number, discom_name, sub_division_name, customer_name, mobile_number, proposed_capacity, status`) and the optional ones (`MisColumnGuide`). A file with every required value filled uploads as before. A file with a blank required value is no longer refused: it opens an **editable review table** (`components/steps/MisReview.js`, like Lead import): blank cells have a red ring, the **Check** column says what to fill, tabs Needs fixing / Ready / All, a remove button per row, and **Upload N ready rows** saves only the complete rows (the others stay to be corrected). `readMisRows` (`lib/misFile.js`) reads without the blank check; `readMisFile` keeps the old all-or-nothing check; the rules are `MIS_REQUIRED` / `misRowMissing`. The server rules and the saved data are unchanged.

- **Case Timeline: Case page + journey (owner decision, 2026-12-21).** New page `/case-timeline` (sidebar group **Information**, label **Case Timeline**, icon History; `app/case-timeline/page.js`). Search by customer name, BP SC Number, mobile or Case ID, open a case (`?case=C-0982` opens it directly): the **Case page** shows the case's details, **Pages so far** (every page visit with Done / Pending / On hold / Sent back and the time spent there) and the **Timeline**, newest first, grouped by day with filter chips All / Steps / Assignments / Issues / WhatsApp / Calls / Lead & quotation. **Read-only, nothing is stored**: `lib/caseTimeline.js` reads what the system already keeps (`case_visits` = every page visit incl. holds and sent-back, `assign_work`, `issue_tracker` incl. Revert rows, `whatsapp_messages`, `call_logs`, the lead's `call_tracker` follow-ups and `quotation_sent`, case created); `GET /api/case-timeline?q=` (search) and `?case=<id>` (`app/api/case-timeline/route.js`; needs the database). **Access:** the slug is a common page (`COMMON_PAGES`, like Dashboard), but the data follows the normal visibility rule (`canSee`): admin / PC / management see every case, everyone else only cases assigned to them, others get 403 "This case is not assigned to you". The comment box (like Bitrix: write, @tag, file, edit / delete) is **not built yet**: it is the next step and will add its entries to this same timeline.
- **Case Timeline fixes (2026-12-21).** Opening the page (empty search) gave a 500 because an empty list of search conditions is not valid SQL; it now lists the latest cases (`searchCases`). The journey leaves out unfinished placeholder visits of migrated cases (same time on every page) on pages the case is not waiting at; it shows the **Lost Deals** rejection (who, when, reason) and no longer repeats the same text twice in an issue entry.
- **Case Timeline moved into the case (owner decision, 2026-12-21; replaces the Information sidebar link of the notes above).** The sidebar link is gone. The journey (`components/CaseJourney.js`: Pages so far + Timeline with filters, read-only) is now opened from two places: (1) the **eye Details popup** (`DetailsModal` in `components/RowDetails.js`, new optional `caseId` prop): for a case it shows two tabs, **Details** (unchanged, the default) and **Journey** (loaded only when the tab is opened); used by every case step page (`StepPage`), Issues & Problems (when the issue has a case), Assign Work (when the record is a case, `C-...`) and Saved MIS (when the row has a case); Leads / Lead Tracker / Quotation have no case, so no tab; (2) the **top-bar search**: every case result has a **Timeline** button that opens the journey in a popup (`components/GlobalSearch.js`; leads have none). `/case-timeline` and `GET /api/case-timeline` stay (direct link `/case-timeline?case=C-0982`, same visibility rule).

- **Journey popup made simple (owner decision, 2026-12-21).** `components/CaseJourney.js` no longer has filter chips or the "Pages so far" chips. It shows a **Right now** box (the page the case is at and how long it has been waiting, steps done so far) and **one list**, newest first: a coloured dot (green done, orange waiting, red problem, grey side note), a plain title ("Login PMSG done", "Bank File Ready: waiting here", "WhatsApp sent: login done", "Incoming call"), then date · who · "took 18 min", and the remark under it. WhatsApp, call and assignment lines are lighter than real steps. The **Details / Journey** switch in `DetailsModal` is a small pill switch. The titles come from `lib/caseTimeline.js`; the data and the visibility rule are unchanged.
- **Journey looks like an infographic timeline (owner decision, 2026-12-21; replaces the plain list of the note above).** `components/CaseJourney.js`: a dotted centre line with a ring node per entry and round-cornered cards that **alternate right / left** (one column on a phone). Each card has a coloured circle with **the same icon as that page in the sidebar** (`STEPS` icon of the page, `STEP_PAGE` maps the step key to the page; side notes use the icons of Assign Work / Issues & Problems / Leads / Quotation, WhatsApp and calls MessageCircle / Phone), the title, date · who · "took ...", and the remark. Colour = tone (green done, amber waiting, red problem, blue lead / quotation, grey side note); WhatsApp / call / assignment cards have a dashed border. In the popup the list **scrolls inside itself** (`max-h-[60vh]`, the switch and the Right now box stay on top); on the `/case-timeline` page it is not limited (`scroll` prop). The styles are the `.jt-*` classes in the `JOURNEY_CSS` string of `components/CaseJourney.js` (rendered as a `<style>` with the component, with their `html.dark` values), so light and dark both follow the theme (checked in both). They are **not** in `app/globals.css` on purpose: a server still serving an old stylesheet left the cards unstyled (plain text, no line, no colours).

- **Case comments (owner decision, 2026-12-21; requirement 4 of the team's list).** The case **Journey** (Details popup > Journey, top-bar Timeline, `/case-timeline`) has a **comment box** above the timeline: text (max 2000 characters) and up to 5 files (`components/CaseJourney.js`, `CommentBox`). Anyone who can see the case (`canSee`) can read and write; only the **author or admin** can **Edit** / **Delete** (`lib/caseComments.js`, `POST / PUT / DELETE /api/case-comments`). Comments are entries of the same timeline (`kind: "comment"`, blue card, "edited" mark, file chips) in all stages, since the journey shows the whole case. Table **`case_comments`** (migration `20261221100000_case_comments`, model `CaseComment`; delete = `deleted_at` / `deleted_by`, the app login has no DELETE). **Not built yet:** @tag of a user and notification to the tagged person. (Migration history note: `20261218110000_login_mis_status_history` and the two `20261219` Fix document migrations had been applied by hand, so they were marked applied with `prisma migrate resolve --applied` before `migrate deploy`.)

- **"Fix deal" and issue Category (owner decision, 2026-12-21; requirements 5 and 6 of the team's list; replaces the name "Fix document" in every note above).** Issues & Problems and the step pages' Report issue popup now offer the type **Fix deal** (`issue_tracker.issue_type = 'Fix deal'`; migration `20261221110000_fix_deal_and_issue_category` renamed the old rows and the CHECK; the route `/fix-document` and `lib/fixDocuments.js` keep their names). Its Update popup has two blocks: **Fix deal details** (`components/issues/FixDealDetails.js`, `GET / POST /api/issue-tracker/[id]/fix-details`, `fixDealDetails` in `lib/issueTracker.js`: **Customer Name, Mobile Number, Village, Address, BP SC Number** of the case; BP SC length follows the state and it must not be used by another case; the old name is added to the case's `previousCustomerNames`; the change is written in the issue's remarks; **state, payment mode and price are not editable** because they decide the case's path; the case does not move) and **Documents** (remove / upload again, as before). **Category** (`issue_tracker.category`: '' / Major / Minor, `components/issues/IssueCategory.js`, choosing a radio button is **local only (no request)**: the category travels with the popup's own submit, `{ action: "assign" | "resolve", ..., category }` of `PUT /api/issue-tracker/[id]`; `{ action: "category" }` still exists) is set **by the person handling the issue** (admin, management, default assignee or the responsible person), never by the reporter; every open issue's Update popup has it. The table has a **Category** column: Major (red), Minor (amber), **Deal lost** (issue closed by Reject Deal) and **Resolved** (closed) come from the issue itself; the Pending tab has an **All categories / Major / Minor / Not set** filter (`?category=`).

- **A case on an open issue leaves the working lists (owner decision, 2026-12-21; requirement 2 of the team's list; replaces "an open Issues & Problems row only colours the case").** A case that has an open row in Issues & Problems (a **customer issue** or a **Fix deal**) is **not listed in the Pending tab** of any step page (including Survey List / Make Reference / Tariff Check) and is not in the sidebar number; it is handled only from Issues & Problems and **comes back by itself when the issue is closed** (resolved or rejected). Nothing moves: the case keeps its stage, data and assignment (`trackerIssueSql` in `lib/pipelineQueries.js`, column `tracker_issue` in `queryCasePage` and `queryPendingCounts`). **Not hidden:** a **Revert** row (the case must be worked on at the page it was sent back to) and a **page issue** (Report Issue / Login Hold / JE / Portal send-backs, `case_issue_at` set: the case waits at Document Receive for its fix). **Breakup:** each Pending tab shows `Pending 25/91` inside the count badge, the issue part in red (`counts.onIssue` of the page request) and the sidebar shows `25/91` with the issue part in red (`<slug>~issues` keys of `GET /api/sidebar-counts`, `issues` prop of `NavLink`). History, the Dashboard, search, Case Timeline and the server's step submit are unchanged: the submit route does **not** refuse a case on an issue (it simply cannot be opened from the list). At the time of this change 138 cases had such an open issue, mostly migrated from the issues sheet (91 at Payment Work Start, 16 at File Submission, 12 at Login PMSG ...).
- **Issues & Problems shows which page a hidden case is on (2026-12-21).** The table has a **Case is at page** column right after Case (`casePage` in `app/issues-problems/page.js`, from the case's current stage): the page the case is hidden from while its issue is open and where it returns when the issue is closed; it links to that page filtered to the case (`/<page>?q=<Case ID>`). The existing **Page** column is unchanged (it is the page a step issue was reported from, empty for a customer issue). Empty for an issue with no case. A case that is hidden from a parallel page only (Survey List, Make Reference, Tariff Check) shows its own stage here.

- **More filters on every case step page (owner decision, 2026-12-21; requirement 3 of the team's list).** Besides BP SC Number and Customer Name, the toolbar of `StepPage` (Pending and History) keeps Search, BP SC Number and Customer Name and has a **Filters** button (count badge of the active ones) that opens a panel of labelled fields (`FilterPanel` in `components/TableFilters.js`; `InlineFilters` is unchanged for the other pages) with **State** (Chhattisgarh / Odisha), **Branch, Dealer, Route** (the System Masters lists, `GET /api/masters`), **Payment Mode** (Cash / Loan / Subsidy Cheque: the mode of Payment Work Start, else of Document Receive, else the lead's preference; `payment_mode` column of the page query) and a **Date range** (From / To; India time; the day the case arrived at that page in Pending, the day it was done in History). They are server filters like the old ones (`filter.<key>` parameters, `CASE_FILTERS` and `dateWhere` in `lib/pipelineQueries.js`; the tab counts do not change with them), several can be combined and **Clear** resets all. Inspection Pending has no State dropdown: its Chhattisgarh / Odisha sub-sections already use that parameter. `components/TableFilters.js` now supports a def with fixed `options` and `type: "date"`. **Not included:** an Assigned To filter (a case with no explicit assignee belongs to the page's default assignees, so a person filter would need its own rule; ask if wanted).
- **Issues & Problems tabs (2026-12-21).** **Pending** | **History** | **Lost Deals** (Lost Deals only for admin / management / the default assignee). **History** lists every issue closed by **Mark resolved** (green Completed pill) or **Reject Issue** (red Rejected pill, "Issue rejected: ..."). A **Reject Deal** also closes the case's open issues with "Deal rejected: <reason>"; those rows are **not** in History (they are the same event as the Lost Deals case and were counted twice: History showed 984, 956 of them deal rejections); the deal is shown only in the Lost Deals tab (`listIssues` in `lib/issueTracker.js`, `?tab=pending|history`, `rejected` flag of a row). Revert rows closed by reaching their page stay in History.

- **Undo Reject Deal and the Revert red dot (owner decision, 2026-12-21; requirements 6b and 7 of the team's list).** (1) **Undo:** the **Lost Deals** tab of Issues & Problems has a checkbox column, an **Undo** button per row and **Undo (N)** for the ticked rows (in-app confirmation popup; `components/issues/LostDealsTable.js`, `POST /api/issue-tracker/lost-deals/restore { ids }`, up to 200, same people as Reject Deal: admin, management and the page's default assignee). `restoreDeal` (`lib/lostDeals.js`) sends the case back to **the page it was rejected from** (`lostDeal.fromStage`): its data and earlier pages are untouched, its schedule there is kept when it was still waiting (else a new one starts now), assignment stays cleared (the page's default assignees see it), `row.lostDeal` is removed and the rejection is kept in `row.lostDealHistory` ({..., restoredAt, restoredBy}). The issues closed by the rejection stay closed (hidden from History, see the tabs note); nothing is sent to the customer. The Case Timeline shows "Deal rejected" and "Deal restored" for it. A case whose `fromStage` is unknown or `done` is refused with a message. (2) **Red dot:** a reverted case has the red dot, and is listed first, **only while it waits at the page it was reverted to** (`revert.toStep`); once it is processed to a further page the dot is gone (`revert_open` in `lib/pipelineQueries.js`, `revertDot` in `StepPage`). The Revert row in Issues & Problems still closes when the case reaches the page it was reverted from, and the Revert Remark column / "Reverted" pill are unchanged.

- **WhatsApp: smart_meter_needed v2 and issue_inform (owner decision, 2026-12-21; replaces "Inform Customer is manual only" for issues that have a case).** `smart_meter_needed` now has 4 variables: {{1}} staff name (the `name` of the user whose mobile is used, "Team" for the `SMART_METER_WHATSAPP_MOBILE` fallback), {{2}} customer, {{3}} BP SC Number, {{4}} "Chhattisgarh". New template **`issue_inform`** ({{1}} customer, {{2}} BP SC Number, {{3}} one-line issue detail, max 300 characters). Issues & Problems > Inform Customer: for an issue **with a case** the button is **Send to customer** and `POST /api/issue-tracker/[id]/inform` sends `issue_inform` through `notify` (logged in `whatsapp_messages`, one row per press; the person edits only the {{3}} line; "Informed N×" is recorded); for an issue **with no case** the old manual wa.me message stays. The template text itself lives in Meta; the variable count must match.

- **New sign-in page design "Editorial" (owner choice, 2026-12-23; replaces the white card of the login page), in the app's own look.** `/login` (`app/login/page.js`) is a two-column page in **Geist** (the app font, no other font) with the app colours (`#f5f7f9` / `#1b2430`, the slate scale, brand teal; dark: `#0e1319` / `#161c24`, teal `#4fc7b8`). Left: a header line (UrjaCon · PM Surya Ghar · Rooftop solar · today's date), the headline "Apni bijli, apna control." (the second line in brand teal), a line drawing of the sun path (hour ticks 06-18, four solar panels, two detailed trees with teal-tinted leaves) with the **sun placed at the current time** (worked out after mount, moved every 5 minutes; the sun keeps the logo's warm yellow) and three plain facts (Odisha & Chhattisgarh, PM Surya Ghar, Lead to handover; no invented numbers). Right (white panel): the same form as before, built from the app's `.field` inputs and `Button` (logo, "PM Surya Ghar process", Sign in, Username / Password with the eye button, the rose error box), so it matches every popup and follows `dark-mode.css`. **Light and dark** follow the app's `dark` class (`lib/useTheme.js`; the same sun / moon button as the top bar sits at the top right); in dark the moon and stars show instead of the sun. **Phone** (up to 900px): one screen, not two sections: the headline at the top, the sun path and trees as the page background, and the form floating over them on a frosted-glass (blur) card; the header line and the three facts are hidden there. **Desktop hover glow:** the form sits in an invisible card; while the mouse is over the right half, a brand-teal edge light and soft shadow glow on the side the mouse is on (`.lg-card`; mouse only, not on phones or touch screens). The sign-in logic (`/api/auth/login`, the `/api/auth/me` cookie check, the redirect to `/dashboard`, the messages) is unchanged. The left half's styles are the `.lg-*` classes in the page's own `LOGIN_CSS` string (like the Journey), not in `app/globals.css`. The drawing is a fixed SVG string in `app/login/sunPathArt.js`, made from a fixed seed by `scripts/gen-login-art.mjs` (so the server and the browser draw the same).

- **Issue Type "Service Issue" and filters on Issues & Problems (the popup and filter parts below were replaced the same day, see the next note) (owner decision, 2026-12-23).** Report issue > **Issue Type** (required) also offers **Service Issue** (`issue_tracker.issue_type = 'Service Issue'`, migration `20261223100000_issue_type_service`): it works like a normal Issue (same fields, assign then resolve, no case needed), and like any open customer issue it hides its case from the step pages' Pending lists until closed. The list has an **Issue Type** filter always in the toolbar (All / Issue / Service Issue / Fix deal / Revert / Page issue, `ISSUE_KINDS`) on Pending and History, and a **Filters** panel: Responsible person, Reported by, Branch, Dealer, Reported date From / To (India time). They are server filters (`listIssues`); options are the values of the issues the user can see (`issueFilterOptions`); tab counts do not change with them. The Lost Deals tab has no filters. The dark-mode `select.field` chevron no longer repeats.

- **One Report Issue popup (owner decision, 2026-12-23; replaces the Report issue popup and the Issue Type filter list above).** Issues & Problems > Report issue has **Report Type: Issue / Revert** and BP SC Number. **Issue** shows the step pages' popup itself (`IssueReportForm`): **Issue Type** = Fix deal, Service Issue and the page types (`ISSUE_TYPES`), Issue Details, attachments (3). Step pages' popup has the same list (Lead Tracker's is unchanged). **Fix deal / Service Issue**: Issues & Problems row only, the case does not move (Service Issue needs no case). **A page type**: `POST /api/cases/[id]/issue`, exactly as from a step page (the case goes to Document Receive; needs a case past Document Verification, the reporter's access to that page and case). The old free fields (Customer Name, Remarks, Bank, Branch, Dealer) are gone from the popup; old rows keep them. The list's Issue Type filter lists `ISSUE_KINDS` (`lib/issues.js`): the same types plus Revert and Customer issue (saved rows with no type).

- **Lead Tracker: Submitted leads (owner decision, 2026-12-23).** A worked lead no longer jumps back to the top of Pending. It stays in the **same Pending list, after all the leads still to be worked on**, with a **Submitted** column (Yes / No) and a **Submitted** filter (Submitted / Not submitted, `filter.submitted`), on desktop and phone; it is found by BP SC Number / customer name search. No separate section. Submitted = a call / visit entry or a sent quotation **today**, or a next follow-up **after today** (India days; `submittedSql` in `lib/pipelineQueries.js`). On the follow-up day it is normal Pending again; an open reported issue keeps it so. The Pending tab count and the sidebar number leave submitted leads out; the list total includes them. Quotation Sent is unchanged.

- **Report issue from Lost Deals, and Report Type "Technical Issue" (owner decision, 2026-12-24).** Each **Lost Deals** row has a **Report issue** button (the same popup, BP SC Number filled; disabled without one). Report Type is now **Issue / Revert / Technical Issue**. **Technical Issue** (`issue_type = 'Technical Issue'`, migration `20261224100000_issue_type_technical`): Issue Details + attachments, tracked in Issues & Problems only, the case does not move, no case needed; not in the step pages' dropdown. For a case in Lost Deals: Fix deal / Service / Technical Issue leave it there. A **page issue type** first restores it (same as Undo), then reports it, so it goes to Document Receive and later returns to the page it was rejected from. **Revert** offers the pages **before** the rejected-from page and takes it out of Lost Deals in one step (`unreject` in `lib/lostDeals.js`); it never moves a case forward. Bringing a deal back is allowed to admin, management and the Issues page default assignee.
- **Sidebar: Issues & Problems sits right below Dashboard (owner decision, 2026-12-24)**, above Upload MIS; it is no longer listed in the Information group. Only the sidebar place changed (`components/Sidebar.js`; `lib/steps.js`, access and counts are as before).
- **Report Issue no longer moves the case (owner decision, 2026-12-24; replaces every older "Report Issue sends the case to Document Receive" rule above).** For the page Issue Types (Login / PMSG problem, ... Other), from a step page or Issues & Problems, `POST /api/cases/[id]/issue` changes nothing on the case: it stays on its page in **Pending** (coloured) and a **Page issue** row is added to Issues & Problems (`linkCaseIssue(..., { stays: true })`), where it is assigned and resolved. No `row.issue` flag is set, so the step can still be submitted and the case moves on as usual (the issue stays open until closed in Issues & Problems). From Lost Deals the case is first restored to the page it was rejected from and stays there. The same open issue text on the same page is refused. **Unchanged:** Login Hold, Portal revert (still to Document Receive), JE rejection, and cases already sent to Document Receive with an open issue (they finish the old way). The Dashboard's "Open issue" queue lists only those old-style flags.
- **Issue Type "CRM issue" (owner decision, 2026-12-24).** Customer not picking up the phone, documents needed from the customer, a payment problem. A normal page Issue Type (`ISSUE_TYPES`, `lib/issues.js`): the case stays on its page, listed there and in Issues & Problems. The other types are unchanged.
- **Page Issue Types are allowed on Document Receive and Document Verification too (owner decision, 2026-12-24)**, from Issues & Problems > Report issue (the case does not move, so the old "only after Document Verification" rule was removed; Completed cases are still refused). Those two step pages still have no Report Issue button of their own.
- **Quotation price can be typed by hand (owner decision, 2026-12-24).** The proposal builder has a **Price ₹ (GST included)** box right under the price summary. With a price-list product it is optional (blank = list rate; a typed value is the system price, extras such as earthing / AC cable still add on top; picking another product clears it); with Custom it is the final amount. It replaces the NDCR-only manual price field.
- **Quotation product search and village (owner decision, 2026-12-24).** **Search code / name** suggests from the **whole price list** (all product codes, whatever the filters; click or arrows + Enter); picking one sets Category, System type, State (for a state-specific product), Panel and price list to match it. **Village is mandatory on every quotation** (new client too): the builder has a **Village** box (Customer & site), filled from the lead, typed there when the lead has none, and saved on the lead at Submit.
- **The previous page's remark travels to the next page (owner decision, 2026-12-24).** Every case step page shows the remark of the page each case came from: a table column named after that page ("Document Receive Remark", "Name Correction Remark" ...; one column per source page among the rows shown, in the middle of the table, also in the eye Details popup and mobile card) and the same line in the popup's Important details. One rule for all pages: `lib/previousRemark.js` (`previousStep` = the latest page submitted up to the time the case arrived; Survey List uses the Surveyor Remarks, Document Verification falls back to the correction reason). A new page needs nothing extra.
- **Quotation "Product code" dropdown (owner decision, 2026-12-24; replaces the "Search code / name" box).** A dropdown with its own search box lists the whole price list with prices; the closed field shows the picked code and its list price. The price is changed only in the **Price ₹** box. **Lead Tracker** popup asks **Village** (required) when the lead has none.
- **Comments are visible on the tables and the bell (owner decision, 2026-12-24).** Every case step page has a **Comments** column in the middle of the table (before Documents; mobile card too): icon with the count, a red dot while there is a comment I have not read, and the newest comment with who and when (the case's current update; a comment never moves the case, remarks are written only when a step is submitted); a click opens the comments popup (`components/CommentsModal.js`: read, write, attach, edit / delete own). The **bell** lists new comments (last 30 days) on cases that are assigned to me (or mine by default on their current page) or that I have commented on; a click opens that case's comments. Read state: table `case_comment_reads` (migration `20261224110000_case_comment_reads`), cleared by opening the comments (popup or Journey).

- **Call Back Later and Visit Required pages (owner decision, 2026-12-26).** `/call-back` and `/visit-required` (sidebar, right after Lead Tracker). An open lead whose **last response** is "Call back later" / "Visit required" is listed there and **not** in Lead Tracker; the popup is the same, and its next response moves it (Document given -> Document Receive, Not interested -> lost, the other one -> the other page). No stage, data or table changed: the list is picked by `leads.outcome` (`FOLLOW_UP_PAGES` in `lib/leadConstants.js`, `queryLeadPage`). Access, Assign, default assignees and visibility are Lead Tracker's (`canAccessPage` maps both slugs to `call-tracker`). These two pages have no Submitted column and their sidebar number counts every lead on them. The table of all three is `components/leads/LeadTrackerView.js`. More conditions for these pages will come from the owner.
  A "Document given" whose case cannot be created keeps the lead on the page it was on (the popup puts the earlier response back).

- **One customer popup; no Action / Details columns (owner decision, 2026-12-26; replaces the Update button and eye Details column of every note above for case step pages and lead tables).** Clicking the **customer name** (table and mobile card) opens `components/CustomerPopup.js` with tabs **Update** (the page's form; only where there is something to do, so not in a case page's History; "View" for read-only lead rows) · **Details** · **Journey** (case timeline; a lead that is not a case shows its own follow-ups, `components/LeadJourney.js`) · **WhatsApp** (`components/WhatsAppLog.js`, `GET /api/whatsapp-messages?case=|lead=`, `lib/whatsapp/history.js`: the `whatsapp_messages` log of the case with status, plus the hand-sent payment details; a lead has messages only once it is a case; "Sent" = accepted by WhatsApp, delivery is not tracked). Only a slim tick-box column remains, where rows can be ticked for Assign / Report issue. Quotation History's Revise / New quotation are in the popup's View tab. Issues & Problems, Assign Work and Saved MIS keep their own columns.
- **Compact Portal column (2026-12-26).** The Portal cell is two small lines: "In portal" / "Not in portal" with the MIS status under it (cut with the full text on hover), fixed narrow width; the row does not get taller.

- **FIFO order and more filters (owner decision, 2026-12-26; replaces "newest first" above).** Case step pages (both tabs), lead tables and Issues & Problems list the **oldest Timestamp first** (`order_at` in `lib/pipelineQueries.js`: a case = the day it arrived at that page, a lead = created, an issue = reported). Rows that come first by rule stay first (reverted cases; Lead Tracker's not-yet-submitted leads). Filters: case pages' **Filters** panel adds **Assigned To** (explicit, else the page's default assignees, or Unassigned), **Portal** (only In portal / Not in portal) and **Bank Branch** (pages with that column); lead tables add **Assigned To**, and the Leads page also **Branch** (only Converted / Lost leads have one; Lead Tracker and Quotation show none, their open leads have no branch). Server: `lib/tableFilterSql.js`; choices: `GET /api/table-filters`.
- **One filter row; no Payment Mode / date filters (owner decision, 2026-12-26; replaces the "Filters" button and panel above).** No page filters by Payment Mode or by a date range. Every table's filters sit in **one row** under the search box (`InlineFilters`, `components/TableFilters.js`; on a phone they wrap); Issues & Problems' Issue Type and Category are in the same row.
- **Google Map in Direct Document (owner decision, 2026-12-26).** The Direct Document popup has a **Google Map Location** box (`components/leads/MapPicker.js`, `mapOption` of `LeadForm`): **Open Google Maps** (searches the typed address / village), paste a Maps link or "lat, long" (`lib/mapLink.js`; short maps.app.goo.gl links cannot be read) and the pin shows in an embedded map (no API key). It fills the same latitude / longitude as Capture Live Location. Add lead is unchanged.
- **Fewer table columns, one Documents icon (owner decision, 2026-12-26).** No table (or phone card) shows **Deal Amount, Quotation Ref., Preferred Payment or Assignment** (`HIDDEN_COLUMNS` in `components/tableStyles.js`); the customer popup's Details tab still lists them. The **Documents** column is one icon that opens the popup with all the case's files (replaces the four icons + "+N").
- **Latitude / Longitude, Survey PDF, Credit Approval, shorter issue types (owner decision, 2026-12-26).** (1) The Direct Document map box also has **Latitude** and **Longitude** inputs. (2) The Survey List popup has an optional **Survey PDF** (one, max **10 MB**; `components/steps/SurveyPdfUpload.js`, stored in `survey_list.photo_files`, shown in the Documents popup); it is sent straight to storage through `/api/upload/survey-pdf` because a Vercel function takes only 4.5 MB. Every other upload stays 5 MB. (3) The page **Check for Approval** is named **Credit Approval** (route `/cash-approval`, step key unchanged; older text in this guide uses the old name). (4) Issue Types **Service Issue, Document or name mismatch, Customer not responding, Payment issue** were removed from every dropdown and **Portal / DISCOM issue** is now **DISCOM** (old saved issues keep their text; the DISCOM filter finds both).
- **Agreement Maker button (owner decision, 2026-12-26).** The Make Agreement popup has an **Agreement Maker** button that opens the agreement Google Sheet in a new tab (`sheetLink` of `PROCESS_CONFIG.agreementUpload`). Nothing else on the page changed.
- **Dashboard has two tabs with per-person work (owner decision, 2026-12-26; replaces section 6b's page layout).** `/dashboard` = **Leads** | **Deals (Process steps)** (`?tab=`), one period choice for both (Today / Last 7 days / Last 30 days / This month, India days). `GET /api/dashboard/team?tab=&period=` (`lib/dashboardTeam.js`, database needed), page parts in `components/dashboard/`; `GET /api/dashboard` still gives the case totals, stage / state counts and balance.
  **Deals > Team work**, per person: Pending now, Overdue now, Completed, On time, Delayed, Average delay, No TAT set, Typical time (median, arrival to submit); a click on the person shows it page by page. **Leads > Team work**: Pending, Follow-ups due, Calls & visits, each response, Quotations sent, Late follow-ups.
  Rules: **pending** follows the Assigned To column (explicit assignees, else the page's default assignees; shared work counts for each person) and per page equals the sidebar number (a case on an open customer issue is left out); **completed** follows `submitted_by` (imports and MIS Auto Update are not people); **delay** is the History tab's Delay, so it exists only for pages with a TAT rule. Two users with the same name share one row (records keep only the name). Admin, PC and management see everyone, others only their own work.
- **Dashboard: no Refresh button, mixed charts (owner decision, 2026-12-26).** The numbers load when the page opens and when the tab or period changes. Shares are rings (`Donut`, at most 4 slices, the rest folded into Other), the on-time share is a half ring (`Gauge`), deal stages and per-day counts are vertical columns, new leads per day is a line; long ranked lists (pending by page, reasons) stay horizontal bars because of their long names (`components/dashboard/charts.js`, `parts.js`).
- **Planned Date is in front and red when passed (owner decision, 2026-12-26; replaces its old place near the end).** Case step pages: right after **Village** (after BP SC Number on a page without Village). Lead Tracker, Call Back Later, Visit Required: **Village** and **Planned Date** right after Mobile. Issues & Problems: right after Assigned To. In Pending it is **red** when its day is before today (India day; `isBeforeToday`, `late` of `DateCell` in `components/ui.js`), and on a page with a TAT also as soon as the planned hour has passed. History is never red (it has the Delay column). A page with no TAT has Planned Date = Timestamp, so its rows turn red the next day.
- **Upload MIS takes the portal's own downloads (owner decision, 2026-12-26).** Both files are uploaded as they are, no template needed (the template still works): **My Applications List** (.xlsx: Consumer Number, Discom Name, Sub Division Name, Consumer Name, Mobile No., Proposed Capacity (kWp), Status) and **Vendor My Applications List** (.csv: the same plus Current Status of Application, Inspection Date, Subsidy Redeem Date, Subsidy Disbursed Date). Columns are found by heading (`readMisRows`, `lib/misFile.js`); Consumer Number = `bp_sc_number`. The CSV has only the stage, so its status is completed from its own dates, in the browser and again on the server (`vendorStatus`), so a Status is never saved without its bracket ("Subsidy Disbursal" + a disbursed date = "(Disbursed)", "Subsidy Request" + a redeem date = "(Redeemed)", ...); its Inspection Date counts as the approval date only when Inspection Status is Approved, and a redeem date on an application sent back to Installation / Inspection is ignored. An upload never wipes saved data the file does not have (`keepSaved`, `lib/loginMis.js`): a **missing** date / reference column keeps the saved value while the status still fits it, a masked mobile (`******4134`) never replaces a full number, and "Subsidy Request (Return)" is kept when the CSV cannot tell it from Redeemed. A column that is in the file but blank still clears the saved value, as before.
- **Website form leads (owner decision, 2026-12-28).** Every form of www.urjacon.com posts to one PHP handler, `contact-urjacon.html` on Hostinger (table `contact_us`, then Bitrix24). After those it now also sends the lead to **`POST /api/website-lead`** (public in `proxy.js`, header `x-website-secret` = env **`WEBSITE_LEAD_SECRET`**, needed in Vercel too; `lib/websiteLead.js`). The lead is made like Add lead makes it: open, Lead Source / Submitted By **"Website"**, no assignment, no WhatsApp, the form's message as the remark, Monthly Bill read from that message (the form starts with ₹2000 filled in). **Village stays empty** (the form has none; Lead Tracker asks it). State is set only when the visitor picked one in the home page calculator (branch Padampur = Odisha, Saraipali = Chhattisgarh). A mobile number that already has an open lead makes no second lead. If this system is down the website still works, but that lead is only in `contact_us` / Bitrix24 (no retry). "Website" is also a Lead Source in the lead form and in Lead import.
- **IMS (Stock) page (owner decision, 2026-12-28).** `/ims` (sidebar Information, slug `ims`, a grantable page: admin, PC, management, `user` and the Dispatch team have it by default). **Stock = opening + purchase + return - other out - dispatched.** "Dispatched" is **read live from the Material List of the Dispatch page** by the database (function `stock_key`, views `stock_dispatches` / `stock_lines`; each Material List is read **once** into `stock_parsed` by `stock_sync()`, which the IMS page calls before reading: no trigger on the dispatch table; all sums, filters and paging are SQL, the browser calculates nothing; the top numbers are asked once, not on every search or page); a dispatch submit writes nothing here, so the case flow is unchanged, Dispatch is **never blocked by low stock** (stock may go negative, shown red) and a **Revert** of a dispatch gives its material back by itself. Only the latest submitted dispatch of a case counts, and only from the item's **"Minus dispatches from"** date (`start_date`, the day its opening stock was counted), compared with the Dispatch Date.
  Tabs: **Stock** (click an item: details + register), **Entries** (Purchase / Opening stock / Return / Other out; one entry can hold several items; a wrong entry is **cancelled** by its author or admin / PC / management, never deleted), **Dispatched**, **To match** (a Material List name that is no stock item, or a quantity / unit that cannot be read: choose the item, enter the quantity, or "Not a stock item"; "Do the same for every dispatch with this name" is remembered, off by default for inverters because the brand differs). A name equal to the item's name (case and signs ignored; DC / AC cable without its bracket) matches by itself. The unit of an item with entries is locked; a renamed item keeps its old dispatches.
  Tables `stock_items`, `stock_entries`, `stock_matches` (migration `20261228100000_ims_stock`, **must be applied before the page is used**; it adds 7 basic items: DC / AC / Earthing cable, ACDB, DCDB, Lightning arrester, Earthing kit). API `GET / POST /api/ims`.

- **PDF and image on every upload (owner decision, 2026-12-28).** Every file upload takes both PDF and pictures (JPG, PNG, WEBP, GIF): the Quotation Image (JanSamarth), Work Completion (Bill & DCR) and Portal Submission Image fields are no longer picture-only; the Survey List file (now "Survey PDF / Image", max 10 MB) takes a picture too; a PDF chosen for the quotation's map / 3D design is turned into a picture of its first page (`pdfFirstPageImage`, the document can only draw pictures). Not changed: the Excel / CSV imports (Upload MIS, Lead, consumer data, masters), which read rows, and the Add lead site photo, which is taken with the camera.
- **Accounts Cash Receipt: Receipt Status is optional for Loan and Subsidy Cheque cases (owner decision, 2026-12-28).** With none chosen the step is completed and the case goes to Dispatch; a chosen status works as before (Cash Below 90% still holds). Cash cases must still choose one (`receiptStatusRequired`, `lib/processConfig.js`). Invoice stays required.
- **Dashboard tab "Runo Calls" (owner decision, 2026-12-28).** A third tab beside Leads and Deals (`?tab=runo`, same period choice; `lib/dashboardCalls.js`, `components/dashboard/CallsTab.js`), read from `call_logs`: total, attended / not picked (outgoing), received / missed (incoming), call back done / pending (per customer number: done when it was called or talked to after its latest missed call), talk time, a per-person table, a status ring, calls per day and the pending call-back list. Admin, PC and management see everyone; others only calls under their own name. A warning shows while Runo calls sit in `runo_webhook_events` without being in `call_logs` (secret mismatch).
- **Runo Calls page (owner decision, 2026-12-28).** `/runo` (sidebar Information, slug `runo`, grantable page: admin, PC, management, `user`, Field Marketing and CRM have it by default). Read-only view of `call_logs` (`lib/runoCalls.js`, `GET /api/runo/calls`): tab **By number** (one row per person + customer number: total, attended, not picked, received, missed, talk time, last call, lead / case; click the customer for every call with that number), tab **All calls** (with the recording link when Runo sends one); search, Person, Status and Period filters, server-side pagination. Non-admin users see only calls under their own name.
- **ChatApp page (owner decision, 2026-12-30).** `/chatapp` (sidebar Information, slug `chatapp`, grantable page: admin, PC, management, `user`, Field Marketing and CRM by default). **Read-only, nothing stored, no message sent, no lead created** (leads from it come later, after the owner has checked the page). WhatsApp chats of the ChatApp line (+91 88811 45000, `grWhatsApp`; the system's own Meta number +91 90390 84800 is a different one and its incoming messages are not captured yet) are read live from ChatApp (`lib/chatapp.js`, `GET /api/chatapp`): 50 chats at a time (older with `lastTime`), groups left out, a chat's messages 30 at a time (older with `nextPage`), each number marked as case / open lead / new (last 10 digits). Tabs All / New numbers / Already in system and the search work on the loaded chats; a full mobile number not loaded can be opened directly. Columns follow the lead's fields: Customer, Mobile, In system, Lead source (WhatsApp), Remark (the chat's last message, fetched after the list, 10 chats a request), Village, State, BP SC Number (from our case / lead; WhatsApp has none of the three), last message times, Unread. Keys (also needed in Vercel): `CHATAPP_EMAIL`, `CHATAPP_PASSWORD`, `CHATAPP_APP_ID`, `CHATAPP_LICENSE_ID`, `CHATAPP_MESSENGER_TYPE`.
- **WhatsApp files at Document Receive (owner decision, 2026-12-30).** The Document Receive popup shows **Files from WhatsApp**: photos / PDFs the customer sent to the ChatApp number (matched by the case's mobile, latest 90 messages of that chat, fetched when the popup opens). Nothing is saved by itself: the user picks **Add as** (Aadhaar front / back, PAN, Passbook, Electricity Bill, cheques, Terrace photo, Ownership doc ...), the server copies that one file into our storage (`Documents/`, max 5 MB; the address comes from ChatApp by message id) and puts it in that document row; **Submit is still needed**, the case flow is unchanged. Code: `components/steps/WhatsAppFiles.js`, `GET / POST /api/chatapp/case-files` (Document Receive page access and the case must be visible to the user), `customerFiles` / `copyCustomerFile` in `lib/chatapp.js`. Files sent to the Meta number are not included.
- **ChatApp: Add to Lead (owner decision, 2026-12-30; replaces "no lead created / read-only" of the ChatApp page note).** A new number (or one whose lead is closed) has **Add to Lead** in the In system column; several can be ticked and added together (max 50). The popup asks **Customer Name** (pre-filled from the chat) and an optional Remark (blank = the customer's latest message). `POST /api/chatapp/leads` (`lib/chatappLeads.js`; ChatApp page access and lead writer) makes the lead like Add lead: open, **Lead Source "WhatsApp"** (also in the lead form and Lead import), created by the signed-in user, no assignment, no WhatsApp; Village, State and BP SC Number stay empty (Lead Tracker asks Village). A number with an open lead or a case is refused; only Indian mobiles. Nothing is made automatically (no ChatApp webhook).
- **ChatApp page layout (owner decision, 2026-12-30; replaces its table and message popup).** Two panes like a chat app: left = search, Select (tick new numbers, Add N to Lead), Refresh, chips All / New numbers / In system and the chat list (profile photo, name, time, last message, unread, case / lead id or "New number"); right = the open chat (header with number, record link and Add to Lead; a line with Lead source, Village, State, BP SC Number; messages by day), or "Select a chat". On a phone one pane at a time with a back button. App theme, light and dark.
- **Customer popup: WhatsApp is one chat, Details lists documents (owner decision, 2026-12-30).** The **WhatsApp** tab shows one chat (`components/WhatsAppLog.js`, `components/ChatThread.js`): the ChatApp chat of the customer's mobile (both sides, `GET /api/chatapp/customer?case=|lead=`, older on request; anyone who can see the case / lead) with the system's messages (`/api/whatsapp-messages`) as our bubbles with their status. Replies to the Meta system number are not captured. Asked only when the tab is opened. The **Details** tab also lists every file of the case below the fields (`DocumentList` of `RowDocuments`, the same list as the Documents column; `row.documents`, no extra request).
- **Dashboard tab ChatApp (owner decision, 2026-12-30).** `?tab=chatapp` (users with the ChatApp page), same period choice (`lib/dashboardChats.js`, `components/dashboard/ChatTab.js`): active chats, customers who wrote, waiting for our reply (the last message is theirs), unread, replied after a system message, leads added with source WhatsApp; who wrote (new number / lead / case), chats by day, two customer lists that open `/chatapp?chat=<number>`. Read from ChatApp (`chatsSince`, up to 1,000 chats, kept 3 minutes per server); nothing is stored.
- **Office-only login (owner decision, 2026-12-31).** Settings > Users has an **Office Wi-Fi** box (office public IPs or IPv4 ranges, "Add my current network"; table `office_networks`, `GET / POST / DELETE /api/office-networks`, admin only) and each user a tick **Login only from office Wi-Fi** (`users.office_only`, migration `20261231100000_office_only_login`, **apply before deploying**). A ticked user outside those networks cannot sign in and an open session stops working (`lib/officeIp.js`: the access token carries the networks and `proxy.js` checks every page / API request; login, refresh and `getSession` check too). **Admin is never restricted**, and with no network saved the tick does nothing. Nobody is ticked by default. The office needs a static public IP. A new tick on someone already signed in applies to their pages within 15 minutes (the access token life). Webhooks and the website form are not affected. A refused sign-in (wrong password or office rule) shows the person's public IP on the login page; a ticked user outside the office gets the office message before the password is checked.
- **Name Correction / Owner Change come before Login (owner decision, 2026-12-31; workflow version 4, replaces the order in "Correction type decides where the case goes" and the "Survey List opens with Login PMSG" note).** Document Verification -> **Name Correction** or **Owner Change** (when chosen) -> **Login PMSG** -> **Make Agreement**, with the **Survey List opening at Login Done** (in parallel). With no correction: Verification -> Login -> Make Agreement + Survey. A case gets version 4 when Document Verification is submitted and it has not logged in yet (`loginAfterCorrection`, `lib/workflow.js`; same gate in `lib/pipelineQueries.js`). Cases verified before this keep the old order (Login first, then correction; Survey open from verification). The sidebar follows the new order: Name Correction and Owner Change sit between Document Verification and Login PMSG.
- **Source filter lists every source (2026-12-31).** On the lead pages the Source dropdown shows all sources present in the chosen tab (a `distinct` query in `queryLeadPage`), not only those among the first rows.
- **Sign-in page sun and moon (2026-12-31).** The sun is a shaded 2D disc with slowly turning rays, placed by the clock (06:00 left, 18:00 right), in front of the arc and behind the trees. In dark mode the moon is the **real** one for that moment (`app/login/moon.js`, computed for Raipur): its place between rise and set on the same arc and its lit phase; it is not drawn while it is below the horizon.

- **Long text wraps in case tables (owner decision, 2027-01-01; replaces "long text is cut on one line" in section 5).** On case step pages long text columns (remarks, previous page's remark, addresses and the like) and the **Comments** preview wrap to **two lines** in a narrow column; the full text is on hover. Other cells stay on one line.

- **Table loading skeleton (2027-01-01).** Every data table uses `components/TableSkeleton.js` while it loads: `<TableSkeleton cols={n} />` inside `<tbody>` (one block per column, 15 rows); phones use `MobileCardSkeleton`. A new table page uses the same two.

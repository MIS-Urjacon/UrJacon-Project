import postgres from "postgres";
import fs from "fs";
const env = Object.fromEntries(fs.readFileSync(".env","utf8").split(/\r?\n/).filter(l=>l.includes("=")&&!l.startsWith("#")).map(l=>{const i=l.indexOf("=");return [l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^["']|["']$/g,"")]}));
const sql = postgres(env.DIRECT_URL,{max:1});
const VISIT = new Set(["id","case_id","attempt","timestamp","planned_date","actual_date","closed_at","hold_code","hold_reason","retry_date","work_status","remark","submitted_by","extra","version","created_at","updated_at"]);
const tables = "90_percent_payment_received,accounts_cash_receipt,ask_90_percent_payment,assign_installer,balance_clearance,bank_70_percent,bank_file_ready,bill_dcr,check_for_approval,cheque_deposit,dispatch,document_receive,document_verification,down_payment,file_submission,final_30_percent_file,final_30_percent_received,inspection_filing,installation_pending,jansamarth,je_site_inspection,login_pmsg,make_agreement,meter_installation,name_correction,owner_change,payment_work_start,phs_loan_decision,plant_commissioning,portal_approval,portal_submission,subsidy_cheque_docs,subsidy_disbursal,subsidy_redeem,survey_list,tariff_code_check,warranty_handover".split(",");
const out = [];
for (const t of tables) {
  const cols = (await sql`select column_name from information_schema.columns where table_schema='public' and table_name=${t}`).map(r=>r.column_name);
  const own = cols.filter(c=>!VISIT.has(c));
  const emptyOwn = own.length ? own.map(c=>`"${c}" is null`).join(" and ") : "true";
  const q = `"${t}"`;
  const r = (await sql.unsafe(`select count(*)::int total,
    count(*) filter (where actual_date is not null)::int done,
    count(*) filter (where actual_date is not null and coalesce(submitted_by,'')='')::int nosub,
    count(*) filter (where actual_date is not null and ${emptyOwn})::int empty_fields,
    count(*) filter (where actual_date is not null and coalesce(submitted_by,'')='' and remark is null and ${emptyOwn})::int blank
    from ${q}`))[0];
  out.push({t, own: own.length, ...r});
}
console.table(out);
console.log("sum", Object.fromEntries(["total","done","nosub","empty_fields","blank"].map(k=>[k,out.reduce((a,b)=>a+b[k],0)])));
await sql.end();

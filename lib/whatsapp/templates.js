// WhatsApp templates (Meta Cloud API, all approved, en_US, positional variables {{1}}, {{2}} ...).
// One place for: template name, who gets it, the order of the variables and where each value comes from.
// params(row, ctx): row = the case, ctx = extra values of that event (amounts, bank, surveyor ...). Add an event here and
// fire it from lib/whatsapp/events.js.

export const dash = (v) => (String(v ?? "").trim() || "-");
export const money = (n) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const dateText = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? dash(v) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
};

const name = (r) => dash(r.customerName);
const kw = (r) => dash(Number(r.kwWanted) ? Number(r.kwWanted) : "");
const toCustomer = { to: "customer" };

// Village + the live location link when the lead captured one.
export function addressText(r) {
  const place = String(r.address || r.village || "").trim();
  const link = r.latitude && r.longitude ? `https://maps.google.com/?q=${r.latitude},${r.longitude}` : "";
  return dash([place, link].filter(Boolean).join(" "));
}

export const TEMPLATES = {
  // 1 Document Receive submitted
  doc_received: { ...toCustomer, template: "doc_received", params: (r) => [
    name(r), kw(r), dash(r.productInterested || r.quotationGridType), dash(r.brand || r.quotationPanelBrand),
    money(r.dealAmount), dash(r.steps?.documentReceive?.paymentMode || r.preferredPaymentMode), dash(r.dealer),
  ] },
  // 2 / 3 Document Verification
  doc_correction: { ...toCustomer, template: "doc_correction", params: (r, c) => [name(r), dash(c.detail)] },
  doc_verified: { ...toCustomer, template: "doc_verified", params: (r) => [name(r)] },
  // 4 / 5 / 6 Login PMSG
  login_pending: { ...toCustomer, template: "login_pending", params: (r) => [name(r)] },
  other_vendor: { ...toCustomer, template: "other_vendor", params: (r) => [name(r)] },
  login_done: { ...toCustomer, template: "login_done", params: (r) => [name(r)] },
  // 7 / 8 / 9 corrections
  name_correction: { ...toCustomer, template: "name_correction", params: (r, c) => [name(r), dash(c.detail)] },
  owner_change: { ...toCustomer, template: "owner_change", params: (r, c) => [name(r), dash(c.detail)] },
  bill_corrected: { ...toCustomer, template: "bill_corrected", params: (r) => [name(r)] },
  // 10 Make Agreement
  agreement_sign: { ...toCustomer, template: "agreement_sign", params: (r) => [name(r)] },
  // 11 customer / 12 surveyor, when a surveyor is explicitly assigned on Survey List
  survey_due: { ...toCustomer, template: "survey_due", params: (r, c) => [name(r), dash(c.surveyorName), dash(c.surveyorMobile)] },
  survey_assigned_surveyor: { to: "surveyor", template: "survey_assigned_surveyor", params: (r, c) => [
    dash(c.surveyorName), name(r), dash(r.mobile), addressText(r), dash(r.bpScNumber), kw(r),
  ] },
  // Survey submitted with Smart Meter Present = No (Chhattisgarh only): goes to the staff member who arranges the meter (Satyam).
  // Variables: {{1}} staff name (c.staffName, the user whose mobile is used), {{2}} customer, {{3}} BP SC number, {{4}} state.
  smart_meter_needed: { to: "staff", template: "smart_meter_needed", params: (r, c) => [dash(c.staffName), name(r), dash(r.bpScNumber), "Chhattisgarh"] },
  // Issues & Problems > Inform Customer (a case issue): {{1}} customer, {{2}} BP SC number, {{3}} one-line issue detail (c.detail).
  issue_inform: { ...toCustomer, template: "issue_inform", params: (r, c) => [name(r), dash(r.bpScNumber), dash(c.detail)] },
  // 13 Survey submitted
  survey_done: { ...toCustomer, template: "survey_done", params: (r) => [name(r)] },
  // 14-19 loan
  jansamarth_approved: { ...toCustomer, template: "jansamarth_approved", params: (r) => [name(r)] },
  bank_file_ready: { ...toCustomer, template: "bank_file_ready", params: (r, c) => [name(r), dash(c.bank), dash(c.branch)] },
  file_submitted: { ...toCustomer, template: "file_submitted", params: (r, c) => [name(r), dash(c.bank), dash(c.branch)] },
  loan_approved: { ...toCustomer, template: "loan_approved", params: (r) => [name(r)] },
  loan_issue: { ...toCustomer, template: "loan_issue", params: (r) => [name(r)] },
  bank_first_installment: { ...toCustomer, template: "bank_first_installment", params: (r, c) => [name(r), money(c.amount)] },
  // 20 / 21 down payment
  down_payment_due: { ...toCustomer, template: "down_payment_due", params: (r, c) => [name(r), money(c.amount)] },
  down_payment_received: { ...toCustomer, template: "down_payment_received", params: (r, c) => [name(r), money(c.amount)] },
  // 22 / 23 / 24 cash and subsidy cheque
  cash_90_due: { ...toCustomer, template: "cash_90_due", params: (r, c) => [name(r), money(c.amount)] },
  cash_received: { ...toCustomer, template: "cash_received", params: (r, c) => [name(r), money(c.amount)] },
  subsidy_cheque_docs: { ...toCustomer, template: "subsidy_cheque_docs", params: (r, c) => [name(r), money(c.amount)] },
  // 25 Dispatch
  // Plant Commissioning submitted: the inverter login for the customer. The template is created in Meta by the owner (name + body in the guide);
  // until it is approved the send is logged as failed and the step still completes.
  inverter_details: { ...toCustomer, template: "inverter_detail", params: (r, c) => [name(r), dash(c.company), dash(c.inverterId), dash(c.password)] },
  material_dispatched: { ...toCustomer, template: "material_dispatched", params: (r, c) => [name(r), kw(r), dateText(c.dispatchDate)] },
};

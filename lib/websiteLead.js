// A lead from the call-back / contact form of www.urjacon.com (owner decision, 2026-12-28), sent by the site's own PHP handler
// (contact-urjacon.html) to POST /api/website-lead. Turns the form's fields into the input of lib/leads.js.
//   { name, phone_no, email, branch, message, bill? }
// The form has no Village, so such a lead starts without one (Lead Tracker asks it).

export const WEBSITE_SOURCE = "Website";

const text = (v, max) => String(v ?? "").replace(/\u0000/g, "").trim().slice(0, max);

// The site puts the bill inside the message: "... Monthly bill: ₹2000. Calculator: 3 kW, Odisha."
function billOf(body) {
  const given = text(body.bill, 20) || (/Monthly bill:\s*(?:₹|Rs\.?)?\s*([\d,]+)/i.exec(String(body.message ?? ""))?.[1] ?? "");
  const n = Number(given.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n <= 10000000 ? n : 0;
}

// The home page changes `branch` only when the visitor picks a state in the calculator. The state written in the message is
// not used: the calculator always starts on Chhattisgarh, so it is often not the visitor's choice.
const STATE_OF_BRANCH = { padampur: "Odisha", saraipali: "Chhattisgarh" };

export function websiteLeadInput(body = {}) {
  const customerName = text(body.name, 120);
  const mobile = text(body.phone_no, 30).replace(/\D/g, "").slice(-10);
  if (customerName.length < 2) return { error: "Name is required" };
  if (!/^[6-9]\d{9}$/.test(mobile)) return { error: "Enter a valid mobile number" };
  return {
    input: {
      customerName,
      mobile,
      email: text(body.email, 160),
      state: STATE_OF_BRANCH[text(body.branch, 80).toLowerCase()] ?? "",
      monthlyBill: billOf(body),
      source: WEBSITE_SOURCE,
      remark: text(body.message, 1000),
    },
  };
}

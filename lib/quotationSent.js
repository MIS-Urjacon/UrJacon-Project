import { createHash, randomUUID } from "node:crypto";
import { db, useDb } from "@/lib/pg";
import { saveUpload, signedUploadUrl } from "@/lib/db";
import { htmlToPdf } from "@/lib/quotationPdf";
import { quotationSnapshot, quotationRevNo, quotationSeries } from "@/lib/quotation";

// Every quotation that is sent is kept as a PDF file in the bucket (folder Quotations); table quotation_sent holds its link
// (insert-only for the app). What the customer received is opened from there, never rebuilt from the lead's data.
export const MAX_DOC_HTML = 6 * 1024 * 1024; // bytes of the document text the browser sends

// Makes the PDF from the document HTML, stores it, saves the link. Throws a short message the route can show.
export async function recordSentQuotation(lead, html, { sentAt, sentBy }) {
  const text = typeof html === "string" ? html : "";
  if (text.length < 500 || !/<html/i.test(text)) throw new Error("The PDF of the quotation could not be prepared. Please try again.");
  if (Buffer.byteLength(text, "utf8") > MAX_DOC_HTML) throw new Error("The quotation document is too large (over 6 MB). Use smaller pictures.");
  let pdf;
  try { pdf = await htmlToPdf(text); } catch (error) { console.error("quotation pdf failed:", error); throw new Error("The PDF of the quotation could not be made. Please try again."); }
  const name = `Quotations/${randomUUID()}.pdf`;
  await saveUpload(name, pdf, "application/pdf");
  // The link kept in the database is a full address that opens in any browser (no login), so it can also be sent to the customer.
  // Without Supabase (local files) it stays the app's own /api/files link.
  const pdfUrl = (await signedUploadUrl(name)) || `/api/files/${name}`;
  if (!useDb) return { pdfUrl };
  const sql = db();
  const [row] = await sql`
    insert into quotation_sent (lead_id, sent_at, sent_by, reference, number, series, revision_no, customer_name, mobile, kw_wanted, price,
      payment_mode, pdf_url, sha256, size_bytes)
    values (${lead.id}, ${sentAt}, ${sentBy}, ${lead.quotationReference ?? ""}, ${quotationSnapshot(lead).number ?? ""}, ${quotationSeries(lead)}, ${quotationRevNo(lead)},
      ${lead.customerName ?? ""}, ${lead.mobile ?? ""}, ${Number(lead.kwWanted) || 0}, ${Number(lead.dealAmount) || 0}, ${lead.paymentMode ?? ""},
      ${pdfUrl}, ${createHash("sha256").update(pdf).digest("hex")}, ${pdf.length})
    returning id`;
  return { id: row.id, pdfUrl };
}

// What the Quotation pages list: every sent PDF of a lead.
export async function listSentQuotations(leadId) {
  if (!useDb) return [];
  return db()`select id, sent_at "sentAt", sent_by "sentBy", reference, number, series, revision_no "revisionNo",
    kw_wanted::float "kw", price::float price, payment_mode "paymentMode", pdf_url "pdfUrl"
    from quotation_sent where lead_id = ${leadId} order by sent_at`;
}

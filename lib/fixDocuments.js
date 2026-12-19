// Issue Type "Fix document" (Issues & Problems): the documents that can be uploaded again = the file columns of the Document
// Receive page. key -> [label, column of document_receive]. Pure data: used by the browser and the server.
export const FIX_DOCUMENTS = {
  aadhaar: ["Aadhaar Card", "aadhaar_files"],
  pan: ["PAN Card", "pan_files"],
  passbook: ["Bank Passbook", "passbook_files"],
  bill: ["Electricity Bill", "bill_files"],
  terracePhoto: ["Terrace Geotag Photo", "terrace_photo_files"],
  ownership: ["Ownership Doc / Salary Slip", "ownership_files"],
};

// Issue Type "Fix document" (Issues & Problems): every customer document of the Document Receive page can be removed / uploaded again.
// key -> { label, col: file column of document_receive (null when the page keeps it only in `extra`), obj: key of the {name, files} object
// in `extra` (older saves), extraKey: key of a plain files list in `extra`, onlyIfPresent: listed only when the case has it }.
// Pure data: used by the browser and the server.
export const FIX_DOCUMENTS = {
  aadhaar: { label: "Aadhaar Card", col: "aadhaar_files", obj: "aadhaar", extraKey: "aadhaarFiles" },
  pan: { label: "PAN Card", col: "pan_files", obj: "pan", extraKey: "panFiles" },
  passbook: { label: "Bank Passbook", col: "passbook_files", obj: "passbook", extraKey: "passbookFiles" },
  bill: { label: "Electricity Bill", col: "bill_files", obj: "bill", extraKey: "billFiles" },
  terracePhoto: { label: "Terrace Geotag Photo", col: "terrace_photo_files", extraKey: "terracePhotoFiles" },
  ownership: { label: "Ownership Doc / Salary Slip", col: "ownership_files", extraKey: "ownershipFiles" },
  cheque1: { label: "Cheque 1", col: null, obj: "cheque1", onlyIfPresent: true },
  cheque2: { label: "Cheque 2", col: null, obj: "cheque2", onlyIfPresent: true },
  paymentAgreement: { label: "Payment Agreement", col: null, extraKey: "paymentAgreementFiles", onlyIfPresent: true },
};

import { newSchedule } from "@/lib/workflow";

export function buildCaseRecord(cases, body, options = {}) {
  // The BP SC Number is optional on a lead; a case without one gets it at Document Receive (required there).
  const bpScNumber = body.bpScNumber?.trim() ?? "";
  const customerName = body.customerName?.trim();
  if (!customerName) {
    return { error: "Customer Name is required", status: 400 };
  }
  if (bpScNumber && cases?.some((row) => row.bpScNumber === bpScNumber)) {
    return { error: "This BP SC Number already exists", status: 409 };
  }

  const next = cases ? Math.max(0, ...cases.map((row) => Number(row.id?.split("-")[1]) || 0)) + 1 : null;
  const now = options.now ?? new Date().toISOString();
  return {
    record: {
      ...(next === null ? {} : { id: `C-${String(next).padStart(4, "0")}` }),
      timestamp: now,
      leadId: options.leadId ?? null,
      bpScNumber,
      customerName,
      village: body.village?.trim() ?? "",
      productCode: body.productCode?.trim() ?? "",
      branch: body.branch?.trim() ?? "",
      dealer: body.dealer?.trim() ?? "",
      liaisoning: body.liaisoning?.trim() ?? "",
      route: body.route?.trim() ?? "",
      dealAmount: Number(body.dealAmount) || 0,
      preferredPaymentMode: ["Cash", "Loan", "Subsidy Cheque"].includes(body.paymentMode)
        ? body.paymentMode
        : "",
      leadSource: body.source?.trim() ?? "",
      leadDate: (body.timestamp ?? "").toString().slice(0, 40), // when the lead was added (shown on Meter Installation)
      // The office chosen at Lead Tracker "Visit required" (the latest visit that has one), shown on Survey List.
      officeCode: [...(body.followUps ?? [])].reverse().find((f) => f?.officeCode)?.officeCode ?? "",
      officeAddress: [...(body.followUps ?? [])].reverse().find((f) => f?.officeCode)?.officeAddress ?? "",
      mobile: body.mobile?.trim() ?? "",
      address: body.address?.trim() ?? "",
      latitude: body.latitude == null || body.latitude === "" ? null : Number(body.latitude),
      longitude: body.longitude == null || body.longitude === "" ? null : Number(body.longitude),
      locationAccuracy: body.locationAccuracy == null || body.locationAccuracy === "" ? null : Number(body.locationAccuracy),
      locationCapturedAt: body.locationCapturedAt?.trim() ?? "",
      fieldStaff: body.agent?.trim() ?? "",
      kwWanted: Number(body.kwWanted) || 0,
      quotationReference: body.quotationReference?.trim() ?? "",
      quotationEntity: body.quotationEntity?.trim() ?? "",
      quotationSystemType: body.quotationSystemType?.trim() ?? "",
      quotationDcrType: body.quotationDcrType?.trim() ?? "",
      quotationGridType: body.quotationGridType?.trim() ?? "",
      quotationSubsidy: Number(body.quotationSubsidy) || 0,
      quotationCentralSubsidy: Number(body.quotationCentralSubsidy) || 0,
      quotationStateSubsidy: Number(body.quotationStateSubsidy) || 0,
      quotationPanelCount: Number(body.quotationPanelCount) || 0,
      quotationPanelWp: Number(body.quotationPanelWp) || 0,
      quotationPanelBrand: body.quotationPanelBrand?.trim() ?? "",
      quotationInverter: body.quotationInverter?.trim() ?? "",
      quotationIncluded: body.quotationIncluded?.trim() ?? "",
      quotationMeter: body.quotationMeter?.trim() ?? "",
      quotationPreparedBy: body.quotationPreparedBy?.trim() ?? "",
      quotationPreparedByRole: body.quotationPreparedByRole?.trim() ?? "",
      quotationValidityDays: Number(body.quotationValidityDays) || 15,
      quotationTerms: body.quotationTerms?.trim() ?? "",
      paymentMode: body.paymentMode?.trim() ?? "",
      pricing: body.pricing?.trim() ?? "",
      brand: body.brand?.trim() ?? "",
      productInterested: body.productInterested?.trim() ?? "",
      connectionType: body.connectionType?.trim() ?? "",
      remark: body.remark?.trim() ?? "",
      quotationStatus: body.quotationStatus?.trim() ?? "",
      quotationCreatedAt: body.quotationCreatedAt?.trim() ?? "",
      quotationSentAt: body.quotationSentAt?.trim() ?? "",
      quotationSentBy: body.quotationSentBy?.trim() ?? "",
      quotationChannel: body.quotationChannel?.trim() ?? "",
      quotationFiles: Array.isArray(body.quotationFiles) ? body.quotationFiles.slice(0, 1) : [],
      ownershipDocument: Array.isArray(body.ownershipDocument) ? body.ownershipDocument.slice(0, 1) : [],
      commission: Number(body.commission) || 0,
      state: ["Chhattisgarh", "Odisha"].includes(body.state) ? body.state : "Chhattisgarh",
      email: body.email?.trim() ?? "",
      workflowVersion: 3,
      stage: "documentReceive",
      steps: {},
      schedule: { documentReceive: newSchedule("documentReceive", now, options.tat) },
    },
  };
}

const value = (input) => (input ?? "").toString().trim();

export function quotationVersion(lead) {
  return Math.max(0, Number(lead?.quotationRevision) || 0);
}

// A customer can get several separate quotations (for example 3 kW once and 5 kW another time). Each one is a
// "series" (quotationSeries 1, 2, ...); the version counter above keeps counting across them (it is the database key),
// so the R1 / R2 of a series is the version counted from where that series started (quotationSeriesStart).
export function quotationSeries(lead) {
  return Math.max(1, Number(lead?.quotationSeries) || 1);
}

export function quotationRevNo(lead) {
  return Math.max(0, quotationVersion(lead) - Math.max(0, Number(lead?.quotationSeriesStart) || 0));
}

export function quotationNumber(lead) {
  const base = value(lead?.quotationReference);
  const revision = quotationRevNo(lead);
  return revision > 0 ? `${base}/R${revision}` : base;
}

export function quotationSnapshot(lead, overrides = {}) {
  const revision = quotationVersion(lead);
  return {
    revision,
    series: quotationSeries(lead),
    revisionNo: quotationRevNo(lead),
    number: quotationNumber(lead),
    reference: value(lead.quotationReference),
    revisionReason: value(lead.quotationRevisionReason),
    status: overrides.status ?? lead.quotationStatus ?? "draft",
    createdAt: lead.quotationCreatedAt ?? "",
    sentAt: overrides.sentAt ?? lead.quotationSentAt ?? "",
    sentBy: overrides.sentBy ?? lead.quotationSentBy ?? "",
    customerName: value(lead.customerName),
    mobile: value(lead.mobile),
    email: value(lead.email),
    address: value(lead.address),
    village: value(lead.village),
    branch: value(lead.branch),
    state: value(lead.state),
    entity: value(lead.quotationEntity),
    systemType: value(lead.quotationSystemType),
    dcrType: value(lead.quotationDcrType),
    gridType: value(lead.quotationGridType),
    kwWanted: Number(lead.kwWanted) || 0,
    price: Number(lead.dealAmount) || 0,
    subsidy: Number(lead.quotationSubsidy) || 0,
    centralSubsidy: Number(lead.quotationCentralSubsidy) || 0,
    stateSubsidy: Number(lead.quotationStateSubsidy) || 0,
    panelCount: Number(lead.quotationPanelCount) || 0,
    panelWp: Number(lead.quotationPanelWp) || 0,
    panelBrand: value(lead.quotationPanelBrand || lead.brand),
    inverter: value(lead.quotationInverter),
    included: value(lead.quotationIncluded),
    meter: value(lead.quotationMeter),
    preparedBy: value(lead.quotationPreparedBy || lead.dealer || lead.agent),
    preparedByRole: value(lead.quotationPreparedByRole),
    productCode: value(lead.productCode),
    paymentMode: value(lead.paymentMode),
    validityDays: Math.max(1, Number(lead.quotationValidityDays) || 15),
    notes: value(lead.quotationNotes),
    terms: value(lead.quotationTerms),
    files: Array.isArray(lead.quotationFiles) ? lead.quotationFiles.slice(0, 3) : [],
    proposal: lead.quotationProposal ?? null,
  };
}

export function withQuotationSnapshot(lead, overrides = {}) {
  const snapshot = quotationSnapshot(lead, overrides);
  const revisions = Array.isArray(lead.quotationRevisions) ? lead.quotationRevisions : [];
  return [
    ...revisions.filter((item) => Number(item?.revision) !== snapshot.revision),
    snapshot,
  ].sort((a, b) => Number(a.revision) - Number(b.revision));
}

// Every time a quotation was sent to the customer (first send, each revision and each new quotation), oldest first:
// [{ series, revisionNo, number, reference, kw, price, sentAt, sentBy }]. A send is one sentAt time; an older lead
// sent before versions were kept still counts once.
export function quotationSends(lead) {
  const seen = new Map();
  for (const item of Array.isArray(lead?.quotationRevisions) ? lead.quotationRevisions : []) {
    if (item?.sentAt && !seen.has(item.sentAt)) {
      seen.set(item.sentAt, {
        series: Number(item.series) || 1, revisionNo: item.revisionNo ?? (Number(item.revision) || 0), number: item.number || "",
        reference: item.reference || "", kw: Number(item.kwWanted) || 0, price: Number(item.price) || 0, sentAt: item.sentAt, sentBy: item.sentBy || "",
      });
    }
  }
  if (lead?.quotationStatus === "sent" && lead.quotationSentAt && !seen.has(lead.quotationSentAt)) {
    seen.set(lead.quotationSentAt, {
      series: quotationSeries(lead), revisionNo: quotationRevNo(lead), number: quotationNumber(lead), reference: value(lead.quotationReference),
      kw: Number(lead.kwWanted) || 0, price: Number(lead.dealAmount) || 0, sentAt: lead.quotationSentAt, sentBy: lead.quotationSentBy || "",
    });
  }
  return [...seen.values()].sort((a, b) => String(a.sentAt).localeCompare(String(b.sentAt)));
}

// The separate quotations made for this customer (one per series, e.g. 3 kW and 5 kW), oldest first:
// [{ series, reference, kw, price, sends: [...] }] (the kW / price / reference of the latest send of that series).
export function quotationRecords(lead) {
  const bySeries = new Map();
  for (const send of quotationSends(lead)) {
    const record = bySeries.get(send.series) ?? { series: send.series, sends: [] };
    record.sends.push(send);
    Object.assign(record, { reference: send.reference, kw: send.kw, price: send.price });
    bySeries.set(send.series, record);
  }
  return [...bySeries.values()].sort((a, b) => a.series - b.series);
}

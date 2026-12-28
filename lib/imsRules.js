// IMS (stock): the fixed lists, safe on the client. The reading of a dispatch's Material List and the stock sums are done in the
// database (function stock_key, views stock_dispatches / stock_lines of migration 20261228100000_ims_stock).
export const STOCK_UNITS = ["nos", "set", "m", "kg"];
export const STOCK_CATEGORIES = ["Panel", "Inverter", "Structure", "Cable", "Electrical", "Other"];
export const ENTRY_KINDS = { purchase: "Purchase", opening: "Opening stock", return: "Return", out: "Other out" };

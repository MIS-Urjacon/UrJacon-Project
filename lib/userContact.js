// Mobile number and email of a user (Settings > Users). Both are optional; when filled they are checked here,
// on the server and in the form.

export const cleanMobile = (v) => String(v ?? "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
export const cleanEmail = (v) => String(v ?? "").trim().toLowerCase();

// Returns an error text, or "" when the value is empty or valid.
export const mobileProblem = (v) => (v && !/^[0-9]{10}$/.test(v) ? "Mobile number must be 10 digits" : "");
export const emailProblem = (v) =>
  v && (v.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) ? "Enter a valid email address" : "";

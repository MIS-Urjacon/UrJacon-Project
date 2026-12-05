// Rule for a new password set in Settings > Users > Edit user (shared by the popup and POST /api/users/[id]/password).
// Returns a readable problem, or "" when the password is fine.
export function passwordProblem(password, current = "", username = "") {
  if (password.length < 8) return "The new password must have at least 8 characters";
  if (password.length > 128) return "The new password is too long (128 characters at most)";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "The new password needs at least one letter and one number";
  if (current && password === current) return "The new password must be different from the current one";
  if (username && password.toLowerCase().includes(String(username).toLowerCase())) return "The new password must not contain the username";
  return "";
}

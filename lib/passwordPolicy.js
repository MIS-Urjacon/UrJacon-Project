// Rule for a new password set in Settings > Users > Edit user (shared by the popup and POST /api/users/[id]/password).
// Returns a readable problem, or "" when the password is fine.
// Owner decision (2026-12-08): any password is allowed (no length / letter / number / username rule); the hash keeps it safe.
// Only an empty or absurdly long value is refused. The extra arguments are kept so the callers do not change.
export function passwordProblem(password) {
  if (!password) return "Enter the new password";
  if (password.length > 128) return "The new password is too long (128 characters at most)";
  return "";
}

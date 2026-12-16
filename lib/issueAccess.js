import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { hasFullDataAccess } from "@/lib/access";

// Issues & Problems: who sees what (owner decision, 2026-12-08). Admin, management and the page's default assignee
// (Settings > Assignees > Issues & Problems, Ankita Ahuja by default) see every issue and assign the responsible person.
// Everyone else sees only the issues assigned to them (responsible person) and the ones they reported themselves.
export const ISSUES_PAGE = "issues-problems";
const same = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

export async function issueScope(user) {
  const manager = hasFullDataAccess(user);
  const isDefault = !manager && ((await readAssigneeDefaults())[ISSUES_PAGE] ?? []).includes(user?.id);
  const all = manager || isDefault;
  return { all, canAssign: all, name: String(user?.name ?? "").trim().toLowerCase() };
}

// Can this scope see the issue row (shape() output)?
export const issueVisible = (scope, issue) => scope.all || same(issue.responsiblePerson, scope.name) || same(issue.reportedBy, scope.name);

import { GRANTABLE_PAGES, canAccessPage, defaultPages } from "@/lib/access";
import { saveUser } from "@/lib/users";

// Whoever is made an assignee of a page (Settings > Assignees, or the Assign button) must be able to open that
// page, otherwise the work assigned to them could never be seen. A user who lacks the page gets it added to their
// custom page list (Settings > Users > Page access); nothing is ever taken away here. `users` = readUsers().
export async function grantPageAccess(users, userIds, slug) {
  if (!GRANTABLE_PAGES.includes(slug)) return;
  for (const id of new Set(userIds)) {
    const user = users.find((u) => u.id === id);
    if (!user || user.role === "admin" || canAccessPage(user, slug)) continue;
    const pages = Array.isArray(user.pages) ? user.pages : defaultPages(user.role);
    await saveUser({ ...user, pages: [...pages, slug] });
  }
}

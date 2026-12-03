/** What a page needs before it is worth loading. Pages not listed are open to everyone. */
const PAGE_PERMISSIONS: Record<string, string> = {
  "/attendance": "attendance.view",
  "/progress": "progress.view",
  "/assessments": "assessments.view",
  "/students": "students.view",
  "/classes": "classes.view",
  "/catalogs": "catalogs.view",
  "/stats": "stats.view",
  "/users": "users.view",
  "/import": "import.run",
  "/rbac": "rbac.manage",
};

export function pagePermission(pathname: string): string | null {
  const root = `/${pathname.split("/")[1] ?? ""}`;
  return PAGE_PERMISSIONS[root] ?? null;
}

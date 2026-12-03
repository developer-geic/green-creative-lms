"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Bell, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SearchField } from "@/components/SearchField";
import { PageAccess } from "@/components/PageAccess";
import { clearMe, refreshMe, usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/utils";
import { lmsApi } from "@/lib/api";
import { menuIcon } from "@/lib/menu-icons";
import type { LmsMenuItem } from "@/types/lms";

/** Open to everyone, so shown until the real menu arrives. */
const FALLBACK_MENU: LmsMenuItem[] = [
  { id: 1, label: "Tổng quan", href: "/dashboard", icon: "LayoutDashboard", placement: "sidebar", sort_order: 10 },
  { id: 2, label: "Thông báo", href: "/announcements", icon: "Bell", placement: "bottom", sort_order: 10 },
  { id: 3, label: "Cài đặt & Hồ sơ", href: "/profile", icon: "UserCircle", placement: "bottom", sort_order: 20 },
];

function NavItem({
  href,
  label,
  icon: Icon,
  pathname,
  badge,
  alsoActiveFor,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  pathname: string;
  badge?: number;
  alsoActiveFor?: readonly string[];
}) {
  const active =
    pathname === href ||
    pathname.startsWith(href + "/") ||
    (alsoActiveFor || []).some(
      (p) => pathname === p || pathname.startsWith(p + "/"),
    );
  return (
    <Link href={href} className={cn("nav-link", active && "nav-link-active")}>
      <Icon className="h-5 w-5 shrink-0" />
      <span className="flex-1">{label}</span>
      {badge != null && badge > 0 ? (
        <span className="rounded-full bg-danger-container px-1.5 py-0.5 text-[11px] font-semibold text-[#93000a]">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { user, menus, can } = usePermissions();
  const roleName = user?.role_detail?.name || "Chưa có vai trò";
  const userName =
    (session?.user as { name?: string } | undefined)?.name ||
    (session?.user as { email?: string } | undefined)?.email ||
    "Người dùng";
  const [unread, setUnread] = useState(0);
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    void refreshMe();
    lmsApi
      .unreadCount()
      .then((res) => setUnread(res.data?.count || 0))
      .catch(() => setUnread(0));
  }, [pathname]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileNavOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  const { sidebar, bottom } = useMemo(() => {
    const source = menus.length ? menus : FALLBACK_MENU;
    return {
      sidebar: source
        .filter((m) => m.placement !== "bottom")
        .sort((a, b) => a.sort_order - b.sort_order),
      bottom: source
        .filter((m) => m.placement === "bottom")
        .sort((a, b) => a.sort_order - b.sort_order),
    };
  }, [menus]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Đóng menu"
          className="fixed inset-0 z-40 bg-[#213145]/40 backdrop-blur-sm md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-full w-64 flex-col justify-between bg-surface shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-transform duration-200 ease-out",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full",
          "md:translate-x-0",
        )}
      >
        <div className="flex flex-col overflow-hidden">
          <div className="flex h-16 items-center justify-between gap-2 px-4 md:px-6">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.jpg"
                alt="Sáng Tạo Xanh"
                className="h-9 w-9 shrink-0 rounded-lg object-contain"
              />
              <div className="flex flex-col">
                <span className="text-base font-semibold leading-tight text-primary">
                  Sáng Tạo Xanh
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Enterprise LMS
                </span>
              </div>
            </div>
            <button
              type="button"
              className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-low md:hidden"
              aria-label="Đóng menu"
              onClick={() => setMobileNavOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex max-h-[calc(100vh-140px)] flex-col gap-1 overflow-y-auto px-4 py-2">
            {sidebar.map((item) => {
              const Icon = menuIcon(item.icon);
              return (
                <NavItem
                  key={`${item.id}-${item.href}`}
                  href={item.href}
                  label={item.label}
                  icon={Icon}
                  pathname={pathname}
                  alsoActiveFor={item.also_active_for}
                />
              );
            })}
            {bottom.length ? <div className="mx-2 my-1 h-px bg-surface-high" /> : null}
            {bottom.map((item) => {
              const Icon = menuIcon(item.icon);
              return (
                <NavItem
                  key={`${item.id}-${item.href}`}
                  href={item.href}
                  label={item.label}
                  icon={Icon}
                  pathname={pathname}
                  badge={item.href === "/announcements" ? unread : undefined}
                  alsoActiveFor={item.also_active_for}
                />
              );
            })}
          </nav>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between rounded-lg bg-surface-low p-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-xs font-bold text-on-primary">
                {userName.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-semibold text-foreground">{userName}</span>
                <span className="text-[11px] text-on-surface-variant">
                  {roleName}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="rounded p-1 text-on-surface-variant transition-colors hover:text-foreground"
              title="Đăng xuất"
              onClick={() => {
                clearMe();
                void lmsApi
                  .logout()
                  .catch(() => undefined)
                  .finally(() => {
                    void signOut({ callbackUrl: "/login" });
                  });
              }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col pl-0 md:pl-64">
        <header className="fixed left-0 right-0 top-0 z-40 flex h-16 items-center justify-between gap-2 bg-surface/90 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl md:left-64 md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-4">
            <button
              type="button"
              className="shrink-0 rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-low md:hidden"
              aria-label="Mở menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-1 text-xs font-semibold text-on-surface-variant sm:flex">
              <span>LMS</span>
              <span className="text-outline">/</span>
              <span className="text-foreground">Hệ thống Quản trị</span>
            </div>
            {can("students.view") ? (
              <form
                className="min-w-0 max-w-sm flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (search.trim()) {
                    window.location.href = `/students?q=${encodeURIComponent(search.trim())}`;
                  }
                }}
              >
                <SearchField
                  placeholder="Tra cứu học viên..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full"
                  wrapperClassName="w-full"
                />
              </form>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            <Link
              href="/announcements"
              className="relative rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-low hover:text-foreground"
            >
              <Bell className="h-5 w-5" />
              {unread > 0 ? (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" />
              ) : null}
            </Link>
            <div className="hidden h-6 w-px bg-surface-high lg:block" />
            <div className="flex items-center gap-2">
              <div className="hidden flex-col text-right lg:flex">
                <span className="text-xs font-semibold text-foreground">{userName}</span>
                <span className="text-[11px] font-medium text-primary">
                  {roleName}
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-xs font-bold text-on-primary">
                {userName.slice(0, 1).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 bg-background px-4 pb-6 pt-20 md:px-6"><PageAccess>{children}</PageAccess></main>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { AvatarThumb } from "@/components/AvatarEditor";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Pagination } from "@/components/Pagination";
import { RoleSelect } from "@/components/RoleSelect";
import { SearchField } from "@/components/SearchField";
import { SelectField } from "@/components/SelectField";
import { usePagedList } from "@/hooks/usePagedList";
import { usePermissions } from "@/hooks/usePermissions";
import { lmsApi } from "@/lib/api";
import { buildQuery, cn } from "@/lib/utils";
import type { LmsRbacRole } from "@/types/lms";
import {
  userStatusLabel,
  userStatusPillClass,
} from "./[id]/user-detail-fields";

type UserRow = {
  id: number;
  name?: string;
  email: string;
  lms_role_id?: number | null;
  role_detail?: { name: string } | null;
  status: string;
  avatar?: string | null;
};

type PendingConfirm =
  | { type: "disable"; user: UserRow }
  | { type: "enable"; user: UserRow }
  | { type: "reset"; user: UserRow }
  | null;

/** People waiting for approval have their own block above the list. */
const LISTED_STATUSES = ["approved", "disabled"];

function UsersContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { can } = usePermissions();
  const canManage = can("users.manage");
  const { items, total, paging, loading, load: loadList, reload, goTo, topRef } = usePagedList<UserRow>(
    "/users",
    (query) => {
      // Without a status filter the list means everyone already let in.
      const all = new URLSearchParams(query).has("status[]") ? "" : buildQuery({ status: LISTED_STATUSES });
      return lmsApi.users(query + all.replace("?", "&"));
    },
  );
  const [waiting, setWaiting] = useState<UserRow[]>([]);
  const [waitingTotal, setWaitingTotal] = useState(0);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [roleFilter, setRoleFilter] = useState(searchParams.get("lms_role_id") || "");
  const [statusFilter, setStatusFilter] = useState(
    LISTED_STATUSES.find((s) => s === searchParams.get("status[]")) || "",
  );
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [roles, setRoles] = useState<LmsRbacRole[]>([]);
  const [roleId, setRoleId] = useState("");
  const [pendingRoles, setPendingRoles] = useState<Record<number, string>>({});
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [actionPending, startAction] = useTransition();

  function loadWaiting() {
    lmsApi
      .users("?status=pending&limit=100")
      .then((res) => {
        setWaiting(res.data || []);
        setWaitingTotal(res.meta?.total ?? 0);
      })
      .catch(() => setWaiting([]));
  }

  function search(next: { role?: string; status?: string } = {}, at?: typeof paging) {
    const status = next.status ?? statusFilter;
    void loadList(
      { q: q.trim(), lms_role_id: next.role ?? roleFilter, status: status ? [status] : [] },
      at,
    );
  }

  function load() {
    void reload();
    loadWaiting();
  }

  useEffect(() => {
    search({}, paging);
    loadWaiting();
    lmsApi
      .rbacRoleOptions()
      .then((res) => {
        const list = (res.data || []) as LmsRbacRole[];
        setRoles(list);
        setRoleId(String(list.find((r) => r.code === "teacher")?.id ?? ""));
      })
      .catch(() => setRoles([]));
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!roleId) {
      toast.error("Chọn vai trò cho người dùng mới");
      return;
    }
    try {
      await lmsApi.createUser({ email, name, lms_role_id: Number(roleId) });
      toast.success("Đã thêm tài khoản");
      setEmail("");
      setName("");
      load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Lỗi tạo tài khoản");
    }
  }

  async function approve(id: number) {
    try {
      await lmsApi.approveUser(id, Number(pendingRoles[id] || roleId));
      toast.success("Đã duyệt");
      load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Lỗi duyệt");
    }
  }

  function runConfirm() {
    if (!pendingConfirm) return;
    const { type, user } = pendingConfirm;
    startAction(async () => {
      try {
        if (type === "disable") {
          await lmsApi.updateUser(user.id, { status: "disabled" });
          toast.success("Đã vô hiệu hóa tài khoản");
        } else if (type === "reset") {
          await lmsApi.resetUserPassword(user.id);
          toast.success("Đã reset mật khẩu");
        } else {
          await lmsApi.updateUser(user.id, { status: "approved" });
          toast.success("Đã kích hoạt lại tài khoản");
        }
        setPendingConfirm(null);
        load();
      } catch (e: unknown) {
        toast.error(
          e instanceof Error
            ? e.message
            : (e as { message?: string })?.message || "Không cập nhật được trạng thái",
        );
      }
    });
  }

  const sessionUserId = session?.user?.id;

  return (
    <div className="flex w-full flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Người dùng
        </h1>
      </div>

      {canManage ? (
        <form onSubmit={create} className="card flex flex-wrap gap-3 !p-4">
          <input
            className="input w-full sm:max-w-xs"
            required
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="input w-full sm:max-w-xs"
            placeholder="Họ tên"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <RoleSelect
            className="w-full sm:w-56"
            roles={roles}
            value={roleId}
            onChange={setRoleId}
          />
          <button className="btn btn-primary w-full sm:w-auto">+ Tạo người dùng mới</button>
        </form>
      ) : null}

      {waiting.length > 0 && canManage ? (
        <div className="card">
          <h2 className="mb-3 text-lg font-bold">Chờ duyệt ({waitingTotal})</h2>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {waiting.map((u) => (
              <div
                key={u.id}
                className="flex flex-col justify-between rounded-xl border border-surface-high p-4"
              >
                <div className="flex items-center gap-3">
                  <AvatarThumb path={u.avatar} name={u.name || u.email} size="sm" />
                  <div>
                    <div className="font-bold text-foreground">{u.name || "—"}</div>
                    <div className="text-xs text-on-surface-variant">{u.email}</div>
                  </div>
                </div>
                <RoleSelect
                  className="mt-4"
                  roles={roles}
                  value={pendingRoles[u.id] || roleId}
                  onChange={(v) => setPendingRoles((prev) => ({ ...prev, [u.id]: v }))}
                />
                <button
                  type="button"
                  className="btn btn-primary mt-2 w-full"
                  disabled={!(pendingRoles[u.id] || roleId)}
                  onClick={() => approve(u.id)}
                >
                  Duyệt tài khoản
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div
        ref={topRef}
        className="scroll-mt-20 overflow-hidden rounded-xl bg-surface shadow-[0_1px_8px_rgba(0,0,0,0.04)]"
      >
        <div className="flex flex-wrap gap-2 p-4">
          <SearchField
            type="text"
            className="w-full"
            wrapperClassName="min-w-[12rem] flex-1 basis-[14rem]"
            placeholder="Tìm tên hoặc email, nhấn Enter"
            aria-label="Tìm tên hoặc email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
          />
          <SelectField
            aria-label="Lọc theo vai trò"
            className="min-w-[10rem] flex-1 sm:w-52 sm:flex-none"
            value={roleFilter}
            options={[
              { value: "", label: "Tất cả vai trò" },
              ...roles.map((r) => ({ value: String(r.id), label: r.name })),
            ]}
            onChange={(v) => {
              setRoleFilter(v);
              search({ role: v });
            }}
          />
          <SelectField
            aria-label="Lọc theo trạng thái"
            className="min-w-[10rem] flex-1 sm:w-44 sm:flex-none"
            value={statusFilter}
            options={[
              { value: "", label: "Tất cả trạng thái" },
              ...LISTED_STATUSES.map((s) => ({ value: s, label: userStatusLabel(s) })),
            ]}
            onChange={(v) => {
              setStatusFilter(v);
              search({ status: v });
            }}
          />
        </div>
        <div className={cn("overflow-x-auto transition-opacity", loading && "opacity-50")} aria-busy={loading}>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-low text-left text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                <th className="px-4 py-3.5">Người dùng & Email</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-low/60">
              {items.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-surface-low/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <AvatarThumb path={u.avatar} name={u.name || u.email} size="sm" />
                      <div>
                        <Link
                          className="font-semibold hover:text-primary"
                          href={`/users/${u.id}`}
                        >
                          {u.name || "—"}
                        </Link>
                        <div className="text-xs text-on-surface-variant">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={u.role_detail ? "pill pill-good" : "pill pill-warn"}>
                      {u.role_detail?.name ?? "Chưa có vai trò"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={userStatusPillClass(u.status)}>
                      {userStatusLabel(u.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {canManage &&
                      u.status !== "pending" &&
                      Number(sessionUserId) !== u.id ? (
                        <button
                          type="button"
                          className="text-xs font-semibold text-on-surface-variant hover:underline"
                          onClick={() => setPendingConfirm({ type: "reset", user: u })}
                        >
                          Reset MK
                        </button>
                      ) : null}
                      {canManage && u.status === "approved" ? (
                        <button
                          type="button"
                          className="text-xs font-semibold text-amber-800 hover:underline"
                          onClick={() => setPendingConfirm({ type: "disable", user: u })}
                        >
                          Vô hiệu
                        </button>
                      ) : null}
                      {canManage && u.status === "disabled" ? (
                        <button
                          type="button"
                          className="text-xs font-semibold text-primary hover:underline"
                          onClick={() => setPendingConfirm({ type: "enable", user: u })}
                        >
                          Kích hoạt
                        </button>
                      ) : null}
                      <Link
                        href={`/users/${u.id}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Chi tiết
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !items.length ? (
          <p className="px-4 py-10 text-center text-sm text-on-surface-variant">
            Không có người dùng nào khớp bộ lọc.
          </p>
        ) : null}
        <Pagination
          {...paging}
          total={total}
          unit="người dùng"
          onChange={goTo}
          className="border-t border-surface-low px-4 py-3"
        />
      </div>

      {pendingConfirm ? (
        <ConfirmDialog
          open
          title={
            pendingConfirm.type === "disable"
              ? "Vô hiệu hóa tài khoản?"
              : pendingConfirm.type === "reset"
                ? "Reset mật khẩu?"
                : "Kích hoạt lại tài khoản?"
          }
          description={
            pendingConfirm.type === "disable"
              ? `Tài khoản ${pendingConfirm.user.email} sẽ không đăng nhập được và phiên hiện tại bị thu hồi ngay.`
              : pendingConfirm.type === "reset"
                ? `Tài khoản ${pendingConfirm.user.email} sẽ bị đăng xuất ngay và phải đặt mật khẩu mới ở bước đăng nhập.`
                : `Tài khoản ${pendingConfirm.user.email} sẽ được phép đăng nhập lại.`
          }
          confirmLabel={
            pendingConfirm.type === "disable"
              ? "Vô hiệu hóa"
              : pendingConfirm.type === "reset"
                ? "Reset mật khẩu"
                : "Kích hoạt"
          }
          variant={pendingConfirm.type === "enable" ? "primary" : "danger"}
          pending={actionPending}
          onCancel={() => {
            if (!actionPending) setPendingConfirm(null);
          }}
          onConfirm={() => runConfirm()}
        />
      ) : null}
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface-low" />}>
      <UsersContent />
    </Suspense>
  );
}

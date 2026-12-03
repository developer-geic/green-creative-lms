"use client";

import { useEffect, useMemo, useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { MenuPreview } from "@/components/rbac/MenuPreview";
import { NewRoleDialog } from "@/components/rbac/NewRoleDialog";
import { PermissionTable } from "@/components/rbac/PermissionTable";
import { SelectField } from "@/components/SelectField";
import { refreshMe, usePermissions } from "@/hooks/usePermissions";
import { lmsApi } from "@/lib/api";
import { togglePermission } from "@/lib/role-permissions";
import { cn } from "@/lib/utils";
import type { LmsMenuItem, LmsRbacPermission, LmsRbacRole } from "@/types/lms";

type Props = {
  roles: LmsRbacRole[];
  permissions: LmsRbacPermission[];
  menus: LmsMenuItem[];
  onChanged: () => Promise<void>;
};

type Draft = { name: string; description: string; codes: string[] };

function draftOf(role: LmsRbacRole): Draft {
  return { name: role.name, description: role.description || "", codes: role.permission_codes };
}

function describeChange(added: number, removed: number, renamed: boolean, people: number) {
  const parts = [];
  if (added) parts.push(`thêm ${added} quyền`);
  if (removed) parts.push(`bỏ ${removed} quyền`);
  if (renamed) parts.push("sửa tên hoặc mô tả");
  const text = parts.join(", ");
  const who = people ? ` Áp dụng cho ${people} người đang giữ vai trò này.` : "";
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.${who}`;
}

export function RolesPanel({ roles, permissions, menus, onChanged }: Props) {
  const { can } = usePermissions();
  const [selectedId, setSelectedId] = useState(() => (roles.find((r) => !r.is_admin) ?? roles[0])?.id);
  const role = roles.find((r) => r.id === selectedId) ?? roles[0];
  const [draft, setDraft] = useState<Draft>(() => draftOf(role));
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [leavingTo, setLeavingTo] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const { added, removed, renamed } = useMemo(
    () => ({
      added: draft.codes.filter((c) => !role.permission_codes.includes(c)),
      removed: role.permission_codes.filter((c) => !draft.codes.includes(c)),
      renamed: draft.name !== role.name || draft.description !== (role.description || ""),
    }),
    [draft, role],
  );
  const dirty = added.length > 0 || removed.length > 0 || renamed;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function open(id: number) {
    const next = roles.find((r) => r.id === id);
    if (!next) return;
    setSelectedId(id);
    setDraft(draftOf(next));
  }

  function requestOpen(id: number) {
    if (id === role.id) return;
    if (dirty) setLeavingTo(id);
    else open(id);
  }

  async function save() {
    setBusy(true);
    try {
      const res = await lmsApi.updateRbacRole(role.id, {
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        permission_codes: draft.codes,
      });
      await onChanged();
      setDraft(draftOf(res.data as LmsRbacRole));
      void refreshMe();
      toast.success("Đã lưu thay đổi");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Không lưu được");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await lmsApi.deleteRbacRole(role.id);
      const next = roles.find((r) => r.id !== role.id && !r.is_admin) ?? roles[0];
      open(next.id);
      await onChanged();
      toast.success(`Đã xóa vai trò ${role.name}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Không xóa được");
    } finally {
      setBusy(false);
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="grid overflow-hidden rounded-xl bg-surface lg:grid-cols-[13rem_minmax(0,1fr)] 2xl:grid-cols-[14rem_minmax(0,1fr)_15rem]">
        <div className="border-b border-surface-high p-4 lg:border-b-0 lg:border-r lg:p-3">
          <div className="flex gap-2 lg:hidden">
            <SelectField
              className="min-w-0 flex-1"
              aria-label="Chọn vai trò"
              value={String(role.id)}
              options={roles.map((r) => ({ value: String(r.id), label: `${r.name} (${r.users_count} người)` }))}
              onChange={(v) => requestOpen(Number(v))}
            />
          </div>
          <nav aria-label="Danh sách vai trò" className="hidden flex-col gap-0.5 lg:flex">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-current={r.id === role.id}
                className={cn(
                  "flex flex-col rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  r.id === role.id ? "bg-primary text-white" : "hover:bg-surface-low",
                )}
                onClick={() => requestOpen(r.id)}
              >
                <span className="text-sm font-semibold">{r.name}</span>
                <span className={cn("text-xs", r.id === role.id ? "text-white/85" : "text-on-surface-variant")}>
                  {r.users_count ? `${r.users_count} người` : "Chưa ai giữ"}
                </span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="btn btn-ghost mt-3 w-full"
            onClick={() => setCreating(true)}
            disabled={dirty}
            title={dirty ? "Lưu hoặc hoàn tác thay đổi trước" : undefined}
          >
            <Plus className="h-4 w-4" />
            Thêm vai trò
          </button>
        </div>

        <div className="min-w-0 p-4 md:p-6">
          {role.is_admin ? (
            <div className="mb-5 flex items-start gap-3 rounded-lg bg-surface-low p-4">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden />
              <p className="text-sm text-on-surface-variant">
                <b className="text-foreground">Admin luôn có đủ mọi quyền</b> và không chỉnh sửa được, để hệ thống
                không bao giờ bị khóa khỏi phần cài đặt.
              </p>
            </div>
          ) : (
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex flex-col gap-1.5 sm:w-56">
                <span className="text-xs font-semibold text-on-surface-variant">Tên vai trò</span>
                <input
                  className="input"
                  value={draft.name}
                  maxLength={255}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                />
              </label>
              <label className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">Mô tả</span>
                <input
                  className="input"
                  value={draft.description}
                  maxLength={255}
                  placeholder="Vai trò này dành cho ai"
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                />
              </label>
              {!role.is_system ? (
                <button type="button" className="btn btn-ghost h-10 !text-danger" onClick={() => setDeleting(true)}>
                  <Trash2 className="h-4 w-4" />
                  Xóa
                </button>
              ) : null}
            </div>
          )}

          <PermissionTable
            permissions={permissions}
            selected={draft.codes}
            locked={role.is_admin}
            canGrant={can}
            onToggle={(code) =>
              setDraft((d) => ({ ...d, codes: togglePermission(permissions, d.codes, code) }))
            }
          />
        </div>

        <MenuPreview menus={menus} codes={draft.codes} savedCodes={role.permission_codes} />
      </div>

      {dirty ? (
        <div
          role="status"
          className="sticky bottom-4 z-30 flex flex-col gap-3 rounded-xl bg-foreground px-5 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm">{describeChange(added.length, removed.length, renamed, role.users_count)}</p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              className="btn text-white hover:bg-white/10"
              onClick={() => setDraft(draftOf(role))}
              disabled={busy}
            >
              Hoàn tác
            </button>
            <button
              type="button"
              className="btn bg-primary-soft text-primary-dark hover:bg-white"
              onClick={save}
              disabled={busy || !draft.name.trim()}
            >
              {busy ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          </div>
        </div>
      ) : null}

      {creating ? (
        <NewRoleDialog
          roles={roles}
          canGrant={can}
          onClose={() => setCreating(false)}
          onCreated={async (created) => {
            await onChanged();
            setSelectedId(created.id);
            setDraft(draftOf(created));
            setCreating(false);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={deleting}
        title={`Xóa vai trò ${role.name}?`}
        description={
          role.users_count
            ? `Còn ${role.users_count} người đang giữ vai trò này. Hãy vào Quản trị Người dùng chuyển họ sang vai trò khác rồi quay lại xóa.`
            : "Chưa ai giữ vai trò này. Xóa rồi không khôi phục được."
        }
        confirmLabel={role.users_count ? "Đã hiểu" : "Xóa vai trò"}
        variant={role.users_count ? "primary" : "danger"}
        pending={busy}
        onCancel={() => setDeleting(false)}
        onConfirm={() => (role.users_count ? setDeleting(false) : void remove())}
      />
      <ConfirmDialog
        open={leavingTo !== null}
        title="Bỏ các thay đổi chưa lưu?"
        description={`Bạn đang sửa vai trò ${role.name} và chưa lưu.`}
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Ở lại sửa tiếp"
        variant="danger"
        onCancel={() => setLeavingTo(null)}
        onConfirm={() => {
          if (leavingTo !== null) open(leavingTo);
          setLeavingTo(null);
        }}
      />
    </>
  );
}

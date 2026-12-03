"use client";

import { useState, type FormEvent } from "react";
import { EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SelectField } from "@/components/SelectField";
import { refreshMe } from "@/hooks/usePermissions";
import { lmsApi } from "@/lib/api";
import { MENU_ICONS, menuIcon } from "@/lib/menu-icons";
import { cn } from "@/lib/utils";
import type { LmsMenuItem, LmsRbacPermission } from "@/types/lms";

type Props = { menus: LmsMenuItem[]; permissions: LmsRbacPermission[]; onChanged: () => Promise<void> };

const NEW_ITEM: LmsMenuItem = {
  id: 0,
  label: "",
  href: "/",
  icon: "LayoutDashboard",
  permission_code: null,
  placement: "sidebar",
  sort_order: 100,
  is_active: true,
};

const SECTIONS = [
  { placement: "sidebar", title: "Phần trên" },
  { placement: "bottom", title: "Phần dưới" },
];

export function MenuPanel({ menus, permissions, onChanged }: Props) {
  const [editing, setEditing] = useState<LmsMenuItem | null>(null);
  const [deleting, setDeleting] = useState<LmsMenuItem | null>(null);
  const [busy, setBusy] = useState(false);
  const permissionName = (code?: string | null) =>
    code ? (permissions.find((p) => p.code === code)?.name ?? code) : null;

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await lmsApi.deleteRbacMenu(deleting.id);
      await onChanged();
      void refreshMe();
      toast.success(`Đã xóa mục ${deleting.label}`);
      setDeleting(null);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Không xóa được");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-5 rounded-xl bg-surface p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[52ch] text-sm text-on-surface-variant">
          Đổi tên, thứ tự hoặc ẩn mục trên menu. Ẩn mục không lấy đi quyền mở trang đó.
        </p>
        <button type="button" className="btn btn-ghost self-start" onClick={() => setEditing(NEW_ITEM)}>
          <Plus className="h-4 w-4" />
          Thêm mục
        </button>
      </div>

      {SECTIONS.map(({ placement, title }) => (
        <section key={placement}>
          <h2 className="mb-1 text-sm font-bold text-foreground">{title}</h2>
          <ul className="divide-y divide-surface-high border-y border-surface-high">
            {menus
              .filter((m) => (m.placement === "bottom" ? "bottom" : "sidebar") === placement)
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((m) => {
                const Icon = menuIcon(m.icon);
                const hidden = m.is_active === false;
                return (
                  <li key={m.id} className="flex items-center gap-3 py-2.5">
                    <Icon className={cn("h-5 w-5 shrink-0 text-primary", hidden && "opacity-40")} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <div className={cn("text-sm font-semibold", hidden && "text-on-surface-variant")}>{m.label}</div>
                      <div className="text-xs text-on-surface-variant">
                        {permissionName(m.permission_code)
                          ? `Cần quyền ${permissionName(m.permission_code)}`
                          : "Ai cũng thấy"}
                      </div>
                    </div>
                    {hidden ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant">
                        <EyeOff className="h-3.5 w-3.5" aria-hidden />
                        Đang ẩn
                      </span>
                    ) : null}
                    <button
                      type="button"
                      className="rounded-md p-2 text-on-surface-variant hover:bg-surface-low"
                      aria-label={`Sửa mục ${m.label}`}
                      onClick={() => setEditing(m)}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="rounded-md p-2 text-danger hover:bg-danger-container"
                      aria-label={`Xóa mục ${m.label}`}
                      onClick={() => setDeleting(m)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}

      {editing ? (
        <MenuDialog
          menu={editing}
          permissions={permissions}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await onChanged();
            void refreshMe();
            setEditing(null);
          }}
        />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        title={`Xóa mục ${deleting?.label ?? ""} khỏi menu?`}
        description="Trang vẫn còn, chỉ mất đường dẫn trên menu. Nếu chỉ muốn tạm ẩn, hãy sửa mục và bỏ chọn Hiện trên menu."
        confirmLabel="Xóa mục"
        variant="danger"
        pending={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}

function MenuDialog({
  menu,
  permissions,
  onClose,
  onSaved,
}: {
  menu: LmsMenuItem;
  permissions: LmsRbacPermission[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    label: menu.label,
    href: menu.href,
    icon: menu.icon || "LayoutDashboard",
    permission_code: menu.permission_code || "",
    placement: menu.placement === "bottom" ? "bottom" : "sidebar",
    sort_order: String(menu.sort_order ?? 0),
    is_active: menu.is_active !== false,
  });
  const [saving, setSaving] = useState(false);
  const isNew = !menu.id;
  const patch = (next: Partial<typeof form>) => setForm((f) => ({ ...f, ...next }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      ...form,
      permission_code: form.permission_code || null,
      sort_order: Number(form.sort_order) || 0,
    };
    try {
      if (isNew) await lmsApi.createRbacMenu(body);
      else await lmsApi.updateRbacMenu(menu.id, body);
      toast.success(isNew ? "Đã thêm mục" : "Đã lưu mục");
      await onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không lưu được");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#213145]/40 p-4">
      <form
        onSubmit={save}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-dialog-title"
        className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl"
      >
        <h2 id="menu-dialog-title" className="text-lg font-semibold text-foreground">
          {isNew ? "Thêm mục menu" : `Sửa mục ${menu.label}`}
        </h2>
        <Field label="Tên hiển thị">
          <input className="input" value={form.label} required onChange={(e) => patch({ label: e.target.value })} />
        </Field>
        <Field label="Trang mở ra" hint="Đường dẫn trong LMS, ví dụ /attendance">
          <input className="input" value={form.href} required onChange={(e) => patch({ href: e.target.value })} />
        </Field>
        <Field label="Ai thấy mục này">
          <SelectField
            aria-label="Ai thấy mục này"
            value={form.permission_code}
            options={[
              { value: "", label: "Tất cả mọi người" },
              ...permissions.map((p) => ({ value: p.code, label: `Người có quyền ${p.name}` })),
            ]}
            onChange={(v) => patch({ permission_code: v })}
          />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-xs font-semibold text-on-surface-variant">Biểu tượng</legend>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(MENU_ICONS).map(([key, { icon: Icon, label }]) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={form.icon === key}
                className={cn(
                  "rounded-lg p-2.5 outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  form.icon === key ? "bg-primary text-white" : "bg-surface-low text-on-surface-variant hover:bg-surface-high",
                )}
                onClick={() => patch({ icon: key })}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vị trí">
            <SelectField
              aria-label="Vị trí"
              value={form.placement}
              options={SECTIONS.map((s) => ({ value: s.placement, label: s.title }))}
              onChange={(v) => patch({ placement: v })}
            />
          </Field>
          <Field label="Thứ tự" hint="Số nhỏ đứng trước">
            <input
              className="input"
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => patch({ sort_order: e.target.value })}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--primary)]"
            checked={form.is_active}
            onChange={(e) => patch({ is_active: e.target.checked })}
          />
          Hiện trên menu
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Đang lưu…" : isNew ? "Thêm mục" : "Lưu mục"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-on-surface-variant">{label}</span>
      {children}
      {hint ? <span className="text-xs text-on-surface-variant">{hint}</span> : null}
    </label>
  );
}

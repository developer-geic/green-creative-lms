"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/SelectField";
import { lmsApi } from "@/lib/api";
import type { LmsRbacRole } from "@/types/lms";

type Props = {
  roles: LmsRbacRole[];
  canGrant: (code: string) => boolean;
  onClose: () => void;
  onCreated: (role: LmsRbacRole) => Promise<void>;
};

export function NewRoleDialog({ roles, canGrant, onClose, onCreated }: Props) {
  const sources = roles.filter((r) => !r.is_admin);
  const [name, setName] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const source = sources.find((r) => String(r.id) === sourceId);
      const res = await lmsApi.createRbacRole({
        name: name.trim(),
        permission_codes: (source?.permission_codes ?? []).filter(canGrant),
      });
      toast.success(`Đã thêm vai trò ${name.trim()}`);
      await onCreated(res.data as LmsRbacRole);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Không thêm được vai trò");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#213145]/40 p-4">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-role-title"
        className="flex w-full max-w-md flex-col gap-5 rounded-2xl bg-surface p-6 shadow-xl"
      >
        <h2 id="new-role-title" className="text-lg font-semibold text-foreground">
          Thêm vai trò
        </h2>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">Tên vai trò</span>
          <input
            ref={nameRef}
            className="input"
            value={name}
            required
            maxLength={255}
            placeholder="Ví dụ: Tư vấn tuyển sinh"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">Bắt đầu từ</span>
          <SelectField
            aria-label="Bắt đầu từ"
            value={sourceId}
            options={[
              { value: "", label: "Chưa có quyền nào" },
              ...sources.map((r) => ({ value: String(r.id), label: `Giống ${r.name}` })),
            ]}
            onChange={setSourceId}
          />
          <p className="text-xs text-on-surface-variant">Thêm xong bạn vẫn chỉnh được từng quyền.</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
            {saving ? "Đang thêm…" : "Thêm vai trò"}
          </button>
        </div>
      </form>
    </div>
  );
}

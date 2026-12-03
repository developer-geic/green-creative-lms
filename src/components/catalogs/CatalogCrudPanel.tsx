"use client";

import { FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { Pagination } from "@/components/Pagination";
import { lmsApi } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, slicePage, type PageState } from "@/lib/pagination";
import { invalidateCatalogCache } from "@/hooks/useCatalog";
import type { LmsCatalogItem } from "@/types/lms";

type Mode = "programs" | "courses" | "statuses" | "absorption";

const API = {
  programs: {
    create: lmsApi.createCatalogProgram,
    update: lmsApi.updateCatalogProgram,
    remove: lmsApi.deleteCatalogProgram,
    cache: "programs" as const,
  },
  courses: {
    create: lmsApi.createCatalogCourse,
    update: lmsApi.updateCatalogCourse,
    remove: lmsApi.deleteCatalogCourse,
    cache: "courses" as const,
  },
  statuses: {
    create: lmsApi.createCatalogStatus,
    update: lmsApi.updateCatalogStatus,
    remove: lmsApi.deleteCatalogStatus,
    cache: "student-statuses" as const,
  },
  absorption: {
    create: lmsApi.createCatalogAbsorption,
    update: lmsApi.updateCatalogAbsorption,
    remove: lmsApi.deleteCatalogAbsorption,
    cache: "absorption-levels" as const,
  },
};

export function CatalogCrudPanel({
  mode,
  items,
  loading,
  programs,
  onChanged,
  canCreate = true,
  canUpdate = true,
  canDelete = true,
}: {
  mode: Mode;
  items: LmsCatalogItem[];
  loading: boolean;
  programs?: LmsCatalogItem[];
  onChanged: () => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [paging, setPaging] = useState<PageState>({ page: 1, limit: DEFAULT_PAGE_SIZE });
  const shown = slicePage(items, paging);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [programId, setProgramId] = useState("");
  const [color, setColor] = useState("");
  const [editing, setEditing] = useState<LmsCatalogItem | null>(null);
  const showColor = mode === "statuses" || mode === "programs";
  const codeLocked = !!(editing?.is_system);

  function resetForm() {
    setCode("");
    setName("");
    setProgramId("");
    setColor("");
    setEditing(null);
  }

  function startEdit(item: LmsCatalogItem) {
    setEditing(item);
    setCode(item.code || "");
    setName(item.name);
    setProgramId(item.program_id ? String(item.program_id) : "");
    setColor(item.color || "");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const body: Record<string, unknown> = {
          name,
          is_active: true,
        };
        const trimmedCode = code.trim();
        if (trimmedCode && !codeLocked) {
          body.code = trimmedCode;
        }
        if (mode === "courses") {
          body.program_id = programId ? Number(programId) : null;
        }
        if (showColor) {
          body.color = color.trim() || null;
        }
        const api = API[mode];
        if (editing) {
          await api.update(editing.id, body);
          toast.success("Đã cập nhật");
        } else {
          await api.create(body);
          toast.success("Đã thêm");
        }
        invalidateCatalogCache(api.cache);
        resetForm();
        onChanged();
      } catch (err: any) {
        toast.error(err.message);
      }
    });
  }

  function remove(item: LmsCatalogItem) {
    if (item.is_system) return;
    if (!confirm(`Xóa "${item.name}"?`)) return;
    startTransition(async () => {
      try {
        await API[mode].remove(item.id);
        invalidateCatalogCache(API[mode].cache);
        toast.success("Đã xóa");
        onChanged();
      } catch (err: any) {
        toast.error(err.message);
      }
    });
  }

  async function toggleActive(item: LmsCatalogItem) {
    startTransition(async () => {
      try {
        await API[mode].update(item.id, { is_active: !item.is_active });
        invalidateCatalogCache(API[mode].cache);
        onChanged();
      } catch (err: any) {
        toast.error(err.message);
      }
    });
  }

  return (
    <div className="space-y-4">
      {canCreate || (editing && canUpdate) ? (
      <form onSubmit={submit} className="card grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1 md:col-span-2">
          <label className="text-xs font-semibold text-on-surface-variant">
            Mã {codeLocked ? "(hệ thống — không đổi)" : "(tuỳ chọn)"}
          </label>
          <input
            className="input font-mono text-xs"
            placeholder="Để trống sẽ tự tạo từ tên"
            value={code}
            disabled={codeLocked}
            readOnly={codeLocked}
            onChange={(e) => setCode(e.target.value)}
          />
          {!codeLocked ? (
            <p className="text-[11px] text-on-surface-variant">
              Không bắt buộc khi thêm — để trống hệ thống tự sinh từ tên hiển thị.
            </p>
          ) : null}
        </div>
        <input
          className="input md:col-span-2"
          required
          placeholder="Tên hiển thị"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {mode === "courses" && (
          <select
            className="input md:col-span-2"
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
          >
            <option value="">— Chương trình (tuỳ chọn) —</option>
            {(programs || []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {showColor && (
          <input
            className="input md:col-span-2"
            placeholder="Màu (tuỳ chọn, vd. #16a34a)"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        )}
        <div className="flex gap-2 md:col-span-2">
          <button className="btn btn-primary" disabled={pending}>
            {editing ? "Lưu" : "Thêm"}
          </button>
          {editing && (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              Huỷ
            </button>
          )}
        </div>
      </form>
      ) : null}

      <div className="card">
        <div className="overflow-x-auto">
        {loading ? (
          <div className="space-y-2 py-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-slate-500">
                <th className="py-2">Mã</th>
                <th>Tên</th>
                {mode === "courses" && <th>Chương trình</th>}
                {showColor && <th>Màu</th>}
                <th>TT</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.rows.map((item) => (
                <tr key={item.id} className="border-b border-border/70">
                  <td className="py-2 font-mono text-xs">{item.code}</td>
                  <td className="font-medium">{item.name}</td>
                  {mode === "courses" && (
                    <td>{item.program?.name || "—"}</td>
                  )}
                  {showColor && (
                    <td>
                      {item.color ? (
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <span
                            className="inline-block h-3 w-3 rounded-sm border border-border"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.color}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  )}
                  <td>
                    {canUpdate ? (
                      <button
                        type="button"
                        className={`pill ${item.is_active ? "pill-good" : "pill-neutral"}`}
                        onClick={() => toggleActive(item)}
                      >
                        {item.is_active ? "Active" : "Off"}
                      </button>
                    ) : (
                      <span className={`pill ${item.is_active ? "pill-good" : "pill-neutral"}`}>
                        {item.is_active ? "Active" : "Off"}
                      </span>
                    )}
                  </td>
                  <td className="space-x-2 text-right">
                    {canUpdate ? (
                      <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => startEdit(item)}>
                        Sửa
                      </button>
                    ) : null}
                    {canDelete && !item.is_system ? (
                      <button
                        type="button"
                        className="btn btn-danger !px-2 !py-1 text-xs"
                        onClick={() => remove(item)}
                      >
                        Xóa
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && !items.length && (
          <p className="py-6 text-center text-sm text-slate-500">Chưa có mục nào. Thêm ở form phía trên.</p>
        )}
        </div>
        <Pagination page={shown.page} limit={paging.limit} total={items.length} unit="mục" onChange={setPaging} className="pt-4" />
      </div>
    </div>
  );
}

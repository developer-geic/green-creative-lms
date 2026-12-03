"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, Copy, Lock } from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import type { ForbiddenInfo } from "@/lib/auth-events";
import type { PermissionInfo } from "@/types/lms";

function MissingList({ missing }: { missing: PermissionInfo[] }) {
  return (
    <ul className="divide-y divide-surface-high rounded-lg border border-surface-high text-left">
      {missing.map((p) => (
        <li key={p.code} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
          <span className="text-sm font-semibold text-foreground">{p.name}</span>
          <span className="shrink-0 text-xs text-on-surface-variant">{p.group}</span>
        </li>
      ))}
    </ul>
  );
}

/** Puts a ready-to-send message for the admin on the clipboard. */
function CopyRequestButton({ missing }: { missing: PermissionInfo[] }) {
  const pathname = usePathname();
  const { user } = usePermissions();
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = [
      "Nhờ Admin cấp thêm quyền LMS giúp tôi:",
      ...missing.map((p) => `- ${p.name} (${p.group})`),
      `Tài khoản: ${[user?.name, user?.email].filter(Boolean).join(", ")}`,
      `Vai trò hiện tại: ${user?.role_detail?.name || "chưa có"}`,
      `Trang: ${window.location.origin}${pathname}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      toast.error("Trình duyệt không cho sao chép. Hãy chụp màn hình gửi Admin.");
    }
  }

  return (
    <button type="button" className="btn btn-primary" onClick={copy}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Đã sao chép, gửi cho Admin nhé" : "Sao chép yêu cầu gửi Admin"}
    </button>
  );
}

/** Stands in for a page the user may not open. The menu and address stay as they were. */
export function ForbiddenPage({ info }: { info: Omit<ForbiddenInfo, "kind"> }) {
  const pathname = usePathname();
  const hasMissing = info.missing.length > 0;
  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-5 py-10 md:py-16">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-high text-secondary">
        <Lock className="h-5 w-5" aria-hidden />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {hasMissing ? "Bạn chưa mở được trang này" : "Không xem được nội dung này"}
        </h1>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          {hasMissing ? "Vai trò của bạn còn thiếu:" : info.message}
        </p>
      </div>
      {hasMissing ? (
        <>
          <MissingList missing={info.missing} />
          <div>
            <CopyRequestButton missing={info.missing} />
          </div>
        </>
      ) : (
        <div>
          <a href={`/${pathname.split("/")[1] ?? ""}`} className="btn btn-primary">
            Quay lại danh sách của bạn
          </a>
        </div>
      )}
    </section>
  );
}

/** Explains a refused save or delete without leaving the form. */
export function ForbiddenDialog({ info, onClose }: { info: ForbiddenInfo; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const hasMissing = info.missing.length > 0;

  useEffect(() => {
    closeRef.current?.focus();
    // Pages also toast the error they catch; this dialog already says it, in full.
    const timer = setTimeout(() => toast.dismiss(), 0);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [info, onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#213145]/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="forbidden-title"
        aria-describedby="forbidden-desc"
        className="flex max-h-[85dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h2 id="forbidden-title" className="text-lg font-semibold text-foreground">
            {hasMissing ? "Thao tác này cần thêm quyền" : "Chưa thực hiện được"}
          </h2>
          <p id="forbidden-desc" className="text-sm leading-relaxed text-on-surface-variant">
            {hasMissing && info.message.startsWith("Bạn chưa có quyền") ? null : `${info.message.replace(/:.*$|\.$/, "")}. `}
            Chưa có gì thay đổi, nội dung bạn đang nhập vẫn còn.
          </p>
        </div>
        {hasMissing ? <MissingList missing={info.missing} /> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button ref={closeRef} type="button" className="btn btn-ghost" onClick={onClose}>
            Đóng
          </button>
          {hasMissing ? <CopyRequestButton missing={info.missing} /> : null}
        </div>
      </div>
    </div>
  );
}

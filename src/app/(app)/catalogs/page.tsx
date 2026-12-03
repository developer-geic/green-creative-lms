"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CatalogTabNav } from "@/components/catalogs/CatalogTabNav";
import { CATALOG_TABS, type CatalogTab } from "@/components/catalogs/catalogTabs";
import { useCatalog } from "@/hooks/useCatalog";
import { usePermissions } from "@/hooks/usePermissions";

const CatalogCrudPanel = dynamic(
  () =>
    import("@/components/catalogs/CatalogCrudPanel").then((m) => m.CatalogCrudPanel),
  { loading: () => <PanelSkeleton /> },
);

function PanelSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded bg-muted" />
      ))}
    </div>
  );
}

function CatalogsContent() {
  const searchParams = useSearchParams();
  const { can } = usePermissions();
  const canManage = can("catalogs.manage");

  const tabParam = searchParams.get("tab");
  const active: CatalogTab = CATALOG_TABS.find((tab) => tab.id === tabParam)?.id ?? "programs";

  const programs = useCatalog("programs", {
    includeInactive: true,
    enabled: active === "programs" || active === "courses",
  });
  const courses = useCatalog("courses", {
    includeInactive: true,
    enabled: active === "courses",
  });
  const statuses = useCatalog("student-statuses", {
    includeInactive: true,
    enabled: active === "statuses",
  });
  const absorption = useCatalog("absorption-levels", {
    includeInactive: true,
    enabled: active === "absorption",
  });

  const panelProps = {
    canCreate: canManage,
    canUpdate: canManage,
    canDelete: canManage,
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Danh mục</h1>
        <p className="text-sm text-slate-500">
          Quản lý chương trình, khóa học, trạng thái học viên và mức tiếp thu.
        </p>
      </div>

      <CatalogTabNav active={active} tabs={CATALOG_TABS} />

      {active === "programs" && (
        <CatalogCrudPanel
          mode="programs"
          items={programs.items}
          loading={programs.loading}
          onChanged={programs.reload}
          {...panelProps}
        />
      )}
      {active === "courses" && (
        <CatalogCrudPanel
          mode="courses"
          items={courses.items}
          loading={courses.loading}
          programs={programs.items}
          onChanged={courses.reload}
          {...panelProps}
        />
      )}
      {active === "statuses" && (
        <CatalogCrudPanel
          mode="statuses"
          items={statuses.items}
          loading={statuses.loading}
          onChanged={statuses.reload}
          {...panelProps}
        />
      )}
      {active === "absorption" && (
        <CatalogCrudPanel
          mode="absorption"
          items={absorption.items}
          loading={absorption.loading}
          onChanged={absorption.reload}
          {...panelProps}
        />
      )}
    </div>
  );
}

export default function CatalogsPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <CatalogsContent />
    </Suspense>
  );
}

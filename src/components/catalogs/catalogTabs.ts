export type CatalogTab = "programs" | "courses" | "statuses" | "absorption";

export const CATALOG_TABS: Array<{ id: CatalogTab; label: string }> = [
  { id: "programs", label: "Chương trình" },
  { id: "courses", label: "Khóa học" },
  { id: "statuses", label: "Trạng thái HV" },
  { id: "absorption", label: "Mức tiếp thu" },
];

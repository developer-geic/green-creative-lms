import {
  Bell,
  BookOpen,
  CalendarCheck,
  ChartColumn,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Library,
  ShieldCheck,
  Upload,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Icons a menu item can use, with the name shown in the picker. */
export const MENU_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  LayoutDashboard: { icon: LayoutDashboard, label: "Bảng điều khiển" },
  CalendarCheck: { icon: CalendarCheck, label: "Lịch có dấu tích" },
  ClipboardList: { icon: ClipboardList, label: "Bảng ghi" },
  GraduationCap: { icon: GraduationCap, label: "Mũ tốt nghiệp" },
  BookOpen: { icon: BookOpen, label: "Sách mở" },
  Library: { icon: Library, label: "Kệ sách" },
  ShieldCheck: { icon: ShieldCheck, label: "Khiên bảo vệ" },
  Users: { icon: Users, label: "Nhóm người" },
  ChartColumn: { icon: ChartColumn, label: "Biểu đồ cột" },
  Upload: { icon: Upload, label: "Tải lên" },
  Bell: { icon: Bell, label: "Chuông" },
  UserCircle: { icon: UserCircle, label: "Chân dung" },
};

export function menuIcon(name?: string | null): LucideIcon {
  return MENU_ICONS[name || ""]?.icon ?? LayoutDashboard;
}

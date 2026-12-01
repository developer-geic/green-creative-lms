# AGENTS.md — LMS Sáng Tạo Xanh (green-creative-lms)

Rule cho AI agent khi sửa LMS. Rule mô tả **code hiện tại**; thấy code lệch thì báo lại, không tự refactor. Hướng dẫn người dùng: [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

---

## 1. Ranh giới sản phẩm

- LMS **nội bộ**, tách khỏi website public / CMS.
- User và bảng riêng: `lms_users`, `lms_*`; guard `lms`; API `/api/v1/lms`.
- Domain: `lms.sangtaoxanh.edu.vn`; API `api.sangtaoxanh.edu.vn`.
- BE nằm ở repo `green-creative-be`: [`backend/app/Lms`](../green-creative-be/backend/app/Lms), routes [`backend/routes/v1/lms.php`](../green-creative-be/backend/routes/v1/lms.php).
- **Không có:** billing, portal phụ huynh, nộp bài tập, export Excel, chat (chỉ field `zalo_url` trên lớp).

---

## 2. Stack và lệnh

Next.js 15.5 (App Router), React 19, TypeScript, Tailwind 4, NextAuth 4, lucide-react, recharts, sonner. Dùng **npm**.

| Việc | Lệnh |
|------|------|
| Dev (port 3001) | `npm run dev` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Build | `npm run build` |

Env local ở `.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:8880/api/v1`, `NEXTAUTH_URL=http://localhost:3001`, `NEXTAUTH_SECRET`.

**Repo này không dùng** Redux, React Hook Form, Zod, next-intl, shadcn/ui hay phân cấp L1→L4 (đó là quy ước của website). Không thêm các thư viện này nếu chưa được yêu cầu.

---

## 3. Quy ước code

- Trang chủ yếu là **client component** (LMS không cần SEO).
- Gọi API chỉ qua `lmsApi` trong [`src/lib/api.ts`](src/lib/api.ts); thêm endpoint mới vào đó. `lmsFetch` ném `ApiError` khi lỗi và không cache.
- Ngoại lệ: [`src/auth.ts`](src/auth.ts) gọi `fetch` trực tiếp cho login / refresh.
- 401 → đăng xuất về `/login`. 403 → `/forbidden`, giữ session.
- Types ở [`src/types/lms.ts`](src/types/lms.ts).
- Component đặt phẳng trong `src/components/` (nhóm con: `catalogs/`, `stats/`). Dùng lại `ConfirmDialog`, `SelectField`, `SearchField`, `ActionMenu`, `Tooltip` trước khi viết mới.
- Style: Tailwind với token màu trong `src/app/globals.css`. Class ghép bằng `cn` từ `src/lib/utils.ts`.
- Giao diện tiếng Việt, viết trực tiếp trong component. Thông báo bằng `toast` của sonner.

---

## 4. Mô hình miền

```mermaid
flowchart LR
  Program --> Course
  Course --> Class
  User --> ClassTeacher
  ClassTeacher --> Class
  Student --> Enrollment
  Enrollment --> Class
  Enrollment --> StudentStatus
  Class --> Session
  Session --> Attendance
  Session --> Progress
  Progress --> Absorption
  Class --> Assessment
```

### Invariants (bắt buộc giữ)

| Rule | Chi tiết |
|------|----------|
| Master student | HV là hồ sơ dùng chung nhiều lớp; thuộc lớp qua **enrollment**. |
| Status theo enrollment | `status_id` gắn enrollment, **không** gắn master student. |
| Không enroll trùng | Một HV chỉ enroll một lần trong một lớp (soft-delete thì restore). |
| Lớp khóa | `inactive` / `ended` → `is_locked`: không sửa nội dung, không enroll / điểm danh / tiến độ / đánh giá. |
| Sĩ số | Theo `min_class_size` / `max_class_size` của lớp, mặc định **5 / 15**. Dưới min chỉ cảnh báo (`below_min_size`); đủ max thì BE chặn enroll (không tính `dropped`). |
| Mã khi tạo | `code` để trống thì server tự sinh. Lớp: `{course_slug}-{NN}` (cần chọn khóa học). Danh mục: slug từ tên, trùng thì thêm `_n`. |
| Mã khi cập nhật | Server **bỏ qua** `code` (lớp và danh mục). |

---

## 5. Vai trò và quyền

| | Giá trị |
|---|---|
| Role | `admin` \| `teacher` (`null` khi pending) |
| User status | `pending` → `approved` \| `disabled` |
| Vai trò trong lớp (`lms_class_teachers.role`) | `teacher` \| `ta` |

### RBAC

- Ngoài `role` còn có **role RBAC** (`lms_role_id`, `role_detail`), permission dạng `<resource>.<action>` và menu, quản lý tại `/rbac`.
- FE kiểm tra bằng `usePermissions()` ([`src/hooks/usePermissions.ts`](src/hooks/usePermissions.ts)): `can("rbac.create")`. Chờ `ready` trước khi redirect. Admin luôn `true`.
- Hook có cache: gọi `invalidateMeCache()` sau khi đổi quyền hoặc đăng xuất.
- Ẩn nút ở FE không thay cho chặn ở BE.
- Users / import / rbac / duyệt hồ sơ còn yêu cầu `role = admin` ở BE, dù role RBAC có permission. Thống kê chỉ cần `stats.view`; không phải Admin thì chỉ thấy lớp được gán.

### Cờ danh mục (`CatalogPermissions`, cách cũ vẫn hiệu lực)

| Flag | Quyền |
|------|--------|
| `manage_programs` | CRUD chương trình |
| `manage_courses` | CRUD khóa học |
| `manage_students` | CRUD master HV + thêm HV mới khi enroll |
| `manage_student_statuses` | CRUD trạng thái HV |
| `manage_absorption_levels` | CRUD mức tiếp thu |
| `manage_classes` | Quản lý lớp được gán: sửa metadata, kết thúc lớp (không tạo lớp) |

- BE gộp cờ này với permission của role RBAC.
- Gán tại [`CatalogPermissionEditor.tsx`](src/components/catalogs/CatalogPermissionEditor.tsx) / `PUT /lms/users/{id}/catalog-permissions`.
- `manage_classes` **không** mở tab Danh mục ([`catalogTabs.ts`](src/components/catalogs/catalogTabs.ts)).

### Phạm vi

Role seed sẵn: `teacher` (điểm danh / tiến độ / tra cứu) và `catalog_manager` (thêm quản lý lớp, danh mục, HV; có `classes.viewall`, `classes.create`, `classes.delete`).

- **Không phải Admin:** chỉ lớp được gán, trừ khi có `classes.viewall`.
- **Admin:** mọi lớp; gán GV, đổi status lớp, users, thống kê toàn bộ, import, duyệt hồ sơ, thu hồi thông báo bất kỳ lúc nào.
- **Tạo lớp:** UI chỉ cho Admin thực hiện; BE chỉ kiểm `classes.create` (xem mục 10).

---

## 6. Điều hướng

- Menu lấy từ API (`me().data.menus`), cấu hình trong DB và seeder [`LmsRbacSeeder.php`](../green-creative-be/backend/database/seeders/LmsRbacSeeder.php).
- [`AppShell.tsx`](src/components/AppShell.tsx) chỉ giữ menu dự phòng khi API không trả về.

**Thêm trang mới:**
1. Tạo trong `src/app/(app)/<route>/page.tsx`.
2. Thêm vào `matcher` của [`src/middleware.ts`](src/middleware.ts), nếu không trang sẽ không bị chặn đăng nhập.
3. Thêm menu và permission vào `LmsRbacSeeder.php`.
4. Icon mới thì thêm vào `ICON_MAP` trong `AppShell.tsx`.

---

## 7. Nghiệp vụ theo module

### 7.1 Auth / onboard
Lookup email → login / set-password / request-access / pending / disabled.
FE: [`(auth)/login`](src/app/(auth)/login/page.tsx). BE: `AuthController`.

### 7.2 Danh mục
Program → Course; StudentStatus (system: `active` / `reserved` / `dropped`); AbsorptionLevel.
`is_system` không xóa; tắt mềm bằng `is_active`.
FE: [`/catalogs`](src/app/(app)/catalogs/page.tsx), [`useCatalog.ts`](src/hooks/useCatalog.ts). BE: `CatalogController`.

### 7.3 Lớp học
Tạo lớp cần `classes.create`, bắt buộc `teachers[]` ≥ 1. Sửa metadata và `POST .../end` cần `classes.update` + quyền quản lý lớp, trên lớp chưa khóa. Xóa cần `classes.delete`. Chỉ Admin: `PUT .../status`, đổi `teachers`.
`days[]` (0–6) sinh buổi điểm danh theo tháng.
FE: [`/classes`](src/app/(app)/classes/page.tsx), [`/classes/[id]`](src/app/(app)/classes/[id]/page.tsx). BE: `ClassController`, `ClassAccessService`.

### 7.4 Học viên + enrollment
Enroll HV có sẵn hoặc tạo HV mới (cần quyền tạo HV). Status mặc định `active`.
FE: [`/students`](src/app/(app)/students/page.tsx). BE: `StudentController`, `EnrollmentController`.

### 7.5 Điểm danh
Grid lớp + tháng/năm. Chấm `present` / `excused` / `unexcused` (null = xóa ô). Ngày phải nằm trong khai giảng – kết thúc.
Tỷ lệ có mặt = present / số ô **đã chấm**.
FE: [`/attendance`](src/app/(app)/attendance/page.tsx). BE: `AttendanceController`.

### 7.6 Tiến độ học
Theo buổi: BTVN `done` / `missing` + mức tiếp thu (`quarter` 25%, `needs_focus` 50%, `fair` 75%, `good` 100%).
FE: [`/progress`](src/app/(app)/progress/page.tsx). BE: `ProgressController`.

### 7.7 Đánh giá
Unique: `class + student + year + month + period` (`mid` \| `final`). Điểm in_class, homework, L/S/R/W + nhận xét, `test_link` (chỉ http/https). Biểu đồ so sánh theo năm dương lịch dùng `studentDetail` ([`StudentProgressChart.tsx`](src/components/StudentProgressChart.tsx)).
FE: [`/assessments`](src/app/(app)/assessments/page.tsx). BE: `AssessmentController`.

### 7.8 Tổng quan / tra cứu / thống kê
FE: [`/dashboard`](src/app/(app)/dashboard/page.tsx), [`/reports`](src/app/(app)/reports/page.tsx), [`/stats`](src/app/(app)/stats/page.tsx). BE: `StatsController`.

### 7.9 Thông báo
Gửi, đánh dấu đã đọc, badge chưa đọc. Tác giả thu hồi trong **2 giờ**; Admin mọi lúc.
FE: [`/announcements`](src/app/(app)/announcements/page.tsx). BE: `AnnouncementController`.

### 7.10 Hồ sơ giáo viên
Lần đầu sửa thẳng (`direct_edit_used`); từ lần 2 tạo change-request chờ Admin duyệt. Avatar áp dụng ngay.
FE: [`/profile`](src/app/(app)/profile/page.tsx), [`/users/[id]`](src/app/(app)/users/[id]/page.tsx). BE: `TeacherProfileController`.

### 7.11 Users
Duyệt `pending` + gán role; tạo, vô hiệu, reset mật khẩu; gán cờ danh mục.
Không đổi role chính mình; không vô hiệu / xóa **admin cuối cùng**.
FE: [`/users`](src/app/(app)/users/page.tsx). BE: `UserController`.

### 7.12 Import Excel
`POST /lms/import/excel`. Sheets: `ATT_CONFIG`, `01_CLASS` … `05_LOG_NHANXET`. Upsert lớp theo **code**.
FE: [`/import`](src/app/(app)/import/page.tsx). BE: `ImportController`.

### 7.13 RBAC
CRUD permission, role, menu.
FE: [`/rbac`](src/app/(app)/rbac/page.tsx). BE: `RbacPermissionController`, `RbacRoleController`, `RbacMenuController`.

---

## 8. Build và deploy

- **Push hoặc merge vào `main` là tự deploy production** (`.github/workflows/cd.yaml`). Không push `main` khi chưa được yêu cầu. Repo không có CI kiểm tra trước và chưa có test: tự chạy lint, type check, build.
- `NEXT_PUBLIC_API_URL` được nhúng lúc **Docker build** (ARG trong `Dockerfile`, `build-args` trong `cd.yaml`). Chỉ đổi `.env` lúc runtime không tác dụng với trình duyệt.
- Origin LMS phải có trong `CORS_ALLOWED_ORIGINS` của BE.
- Production chạy 2 replica, Nginx cân bằng tải (mẫu: `deploy/nginx-lms.example.conf`).
- Không commit `.env.local`.

---

## 9. MUST NOT

- Không bắt buộc nhập mã lớp / mã danh mục (ô mã là tùy chọn); không tự sinh mã ở FE.
- Không gắn status HV lên master học viên.
- Không cho teacher sửa lớp khóa.
- Không trộn `lms_users` với `users` của CMS.
- Không gọi API ngoài `/lms/*`.
- Đổi nghiệp vụ thì cập nhật **AGENTS.md** và **docs/USER_GUIDE.md**.

---

## 10. Chênh lệch đã biết (chỉ để biết, không tự sửa)

- Form sửa lớp và form sửa danh mục ([`CatalogCrudPanel.tsx`](src/components/catalogs/CatalogCrudPanel.tsx)) cho sửa mã, nhưng server bỏ qua mã khi cập nhật. `docs/USER_GUIDE.md` cũng ghi là sửa được.
- Role `catalog_manager` có `classes.create` nên BE cho tạo lớp qua API, trong khi `createClassNow` ở FE chặn mọi user không phải Admin.
- `AppShell.tsx` còn menu dự phòng viết cứng, có thể lệch menu trong DB.

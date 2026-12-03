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
- 401 → đăng xuất về `/login`. 403 → giải thích tại chỗ (mục 5), giữ session.
- Danh sách dài: dùng [`usePagedList`](src/hooks/usePagedList.ts) + [`Pagination`](src/components/Pagination.tsx) (trang và bộ lọc nằm trên URL). Không gọi `?limit=100` để lấy "tất cả". Ô chọn lớp dùng `lmsApi.classOptions()`. Dữ liệu đã tải đủ thì `slicePage`.
- `SelectField` tự có ô tìm khi danh sách trên 15 mục.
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
| Mã khi cập nhật | Sửa được, phải là duy nhất. |

---

## 5. Vai trò và quyền

- Mỗi người dùng giữ **một vai trò** (`lms_role_id`, `role_detail`). Quyền chỉ đến từ vai trò; không kiểm tra theo tên vai trò.
- User status: `pending` → `approved` \| `disabled`. Vai trò **trong từng lớp** (`lms_class_teachers.role`): `teacher` \| `ta`, không liên quan phân quyền.

| Nhóm | Quyền |
|------|-------|
| Điểm danh, Tiến độ, Đánh giá | `attendance` / `progress` / `assessments` `.view` `.manage` |
| Học viên, Danh mục, Người dùng | `students` / `catalogs` / `users` `.view` `.manage` |
| Lớp học | `classes.view`, `classes.manage`, `classes.viewall` (mọi lớp, học viên, thống kê), `classes.assign` (chọn GV, đổi trạng thái) |
| Thông báo | `announcements.create`, `announcements.manage` |
| Khác | `stats.view`, `import.run`, `rbac.manage` |

- Nguồn: `PermissionCatalog.php` ở BE. Ai đăng nhập cũng có Tổng quan, đọc thông báo, hồ sơ.
- Kiểm tra bằng `usePermissions().can(code)` ([`usePermissions.ts`](src/hooks/usePermissions.ts)) hoặc [`IfCan`](src/components/IfCan.tsx). Đổi quyền xong gọi `refreshMe()`; đăng xuất gọi `clearMe()`.
- Trang cần quyền gì khai báo ở [`page-permissions.ts`](src/lib/page-permissions.ts). [`PageAccess`](src/components/PageAccess.tsx) tự chặn và nêu quyền còn thiếu, trang **không** tự redirect.
- API trả 403: `GET` thì thay nội dung trang, thao tác ghi thì mở hộp thoại và giữ nguyên form. Vì vậy đừng gọi `GET` phụ mà người xem có thể không có quyền; kiểm tra `can()` trước.
- Ẩn nút ở FE không thay cho chặn ở BE.
- Vai trò có sẵn: `admin` (đủ quyền, khóa), `teacher` (điểm danh, tiến độ, đánh giá, xem học viên, thống kê), `catalog_manager`.

---

## 6. Điều hướng

- Menu lấy từ API (`me().data.menus`), cấu hình trong DB và seeder [`LmsRbacSeeder.php`](../green-creative-be/backend/database/seeders/LmsRbacSeeder.php).
- [`AppShell.tsx`](src/components/AppShell.tsx) chỉ giữ menu dự phòng khi API không trả về.

**Thêm trang mới:**
1. Tạo trong `src/app/(app)/<route>/page.tsx`.
2. Thêm vào `matcher` của [`src/middleware.ts`](src/middleware.ts), nếu không trang sẽ không bị chặn đăng nhập.
3. Thêm quyền vào `page-permissions.ts`, và vào `PermissionCatalog.php` + migration ở BE nếu là quyền mới. Thêm menu ở trang Quyền & Vai trò và `LmsRbacSeeder.php`.
4. Icon mới thì thêm vào [`menu-icons.ts`](src/lib/menu-icons.ts).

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
Tạo, sửa, kết thúc, xóa cần `classes.manage`, trên lớp chưa khóa. `PUT .../status` và đổi `teachers` cần `classes.assign`. Lớp luôn có ít nhất 1 giáo viên: có `classes.assign` thì chọn, không thì người tạo tự được gán.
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
Gửi, đánh dấu đã đọc, badge chưa đọc. Tác giả thu hồi trong **2 giờ**; người có `announcements.manage` mọi lúc.
FE: [`/announcements`](src/app/(app)/announcements/page.tsx). BE: `AnnouncementController`.

### 7.10 Hồ sơ giáo viên
Lần đầu sửa thẳng (`direct_edit_used`); từ lần 2 tạo change-request chờ Admin duyệt. Avatar áp dụng ngay.
FE: [`/profile`](src/app/(app)/profile/page.tsx), [`/users/[id]`](src/app/(app)/users/[id]/page.tsx). BE: `TeacherProfileController`.

### 7.11 Users
Tạo và duyệt đều chọn vai trò; vô hiệu, reset mật khẩu. Không gán vai trò hay sửa tài khoản có quyền cao hơn mình.
Không đổi role chính mình; không vô hiệu / xóa **admin cuối cùng**.
FE: [`/users`](src/app/(app)/users/page.tsx). BE: `UserController`.

### 7.12 Import Excel
`POST /lms/import/excel`. Sheets: `ATT_CONFIG`, `01_CLASS` … `05_LOG_NHANXET`. Upsert lớp theo **code**.
FE: [`/import`](src/app/(app)/import/page.tsx). BE: `ImportController`.

### 7.13 RBAC
Vai trò (bảng quyền, xem trước menu) và menu. Danh sách quyền cố định trong code.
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

- `AppShell.tsx` còn menu dự phòng viết cứng, có thể lệch menu trong DB.

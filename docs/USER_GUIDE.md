# Hướng dẫn sử dụng LMS Sáng Tạo Xanh

LMS nội bộ dùng để quản lý lớp, học viên, điểm danh, tiến độ và đánh giá.

- **Địa chỉ local:** http://localhost:3001  
- **Địa chỉ production (dự kiến):** https://lms.sangtaoxanh.edu.vn  

**Phân quyền:** mỗi người giữ một **vai trò**. Vai trò quyết định họ mở được trang nào và làm được gì. Chỉnh tại **Quyền & Vai trò**.

---

## 1. Đăng nhập & xin quyền truy cập

### Tài khoản đã có mật khẩu
1. Vào trang Đăng nhập.
2. Nhập email + mật khẩu.
3. Hệ thống chuyển vào **Tổng quan** (nếu có `dashboard.view`).

### Tài khoản mới (chưa có quyền)
1. Ở màn đăng nhập, chọn **Xin quyền truy cập**.
2. Điền họ tên + email.
3. Tài khoản ở trạng thái **Chờ duyệt** — chờ Admin duyệt và gán **vai trò LMS**.
4. Sau khi được duyệt:
   - Nếu chưa có mật khẩu → đặt mật khẩu lần đầu rồi đăng nhập.
   - Nếu Admin đã tạo sẵn mật khẩu → đăng nhập trực tiếp.

### Trạng thái tài khoản
| Status | Ý nghĩa |
|--------|---------|
| `pending` | Chờ Admin duyệt — chưa đăng nhập được |
| `approved` | Đã duyệt — đăng nhập bình thường |
| `disabled` | Bị khóa (vô hiệu hóa) — không đăng nhập được; phiên hiện tại bị **thu hồi ngay** |

**Xóa tài khoản** là xóa vĩnh viễn, kèm thông báo đã đăng và phân công lớp. Nhân sự nghỉ việc nên dùng **Vô hiệu**.

### Phiên đăng nhập hết hạn
- Access token được làm mới tự động (khoảng mỗi phút / khi quay lại tab).
- Nếu refresh thất bại hoặc API trả **401**, hệ thống **tự đăng xuất** và đưa về trang Đăng nhập.
- Admin **vô hiệu hóa** hoặc **xóa** user → token Passport bị thu hồi → request tiếp theo **401** → về Đăng nhập.
- Thiếu quyền: LMS nói rõ **còn thiếu những quyền nào** và có nút **Sao chép yêu cầu gửi Admin**. Nội dung đang nhập không bị mất.
- URL không tồn tại → trang **404**. Lỗi render nghiêm trọng → trang **500** (có nút Thử lại).

> **Sau khi đổi quyền:** người dùng chuyển sang trang khác là menu và nút tự cập nhật, không cần đăng nhập lại.

---

## 2. Các quyền

| Nhóm | Quyền | Làm được gì |
|------|-------|-------------|
| Điểm danh | Xem điểm danh | Xem bảng điểm danh |
| | Ghi điểm danh | Chấm có mặt, vắng |
| Tiến độ | Xem tiến độ | Xem bài tập về nhà, mức tiếp thu |
| | Ghi tiến độ | Ghi bài tập về nhà, mức tiếp thu |
| Đánh giá | Xem đánh giá | Xem điểm và nhận xét |
| | Quản lý đánh giá | Thêm, sửa, xóa điểm và nhận xét |
| Học viên | Xem học viên | Tra cứu hồ sơ và kết quả |
| | Quản lý học viên | Thêm, sửa, xóa hồ sơ |
| Lớp học | Xem lớp học | Mở trang Lớp học |
| | Quản lý lớp học | Tạo, sửa, kết thúc, xóa lớp |
| | Xem tất cả lớp | Thấy mọi lớp, học viên và thống kê; không có thì chỉ lớp mình phụ trách |
| | Phân công lớp | Chọn giáo viên, trợ giảng; đổi trạng thái, mở khóa lớp |
| Thống kê | Xem thống kê | Mở trang Thống kê |
| Thông báo | Đăng thông báo | Đăng, tự thu hồi trong 2 giờ |
| | Quản lý thông báo | Sửa, xóa, thu hồi của mọi người |
| Danh mục | Xem / Quản lý danh mục | Chương trình, khóa học, trạng thái, mức tiếp thu |
| Người dùng | Xem / Quản lý người dùng | Tạo, duyệt, khóa tài khoản; đổi vai trò; duyệt hồ sơ |
| Nhập dữ liệu | Nhập từ Excel | Nhập lớp, học viên, điểm danh |
| Phân quyền | Quản lý vai trò | Tạo vai trò, đổi quyền, chỉnh menu |

- Quyền Quản lý (Ghi) luôn kèm quyền Xem.
- Ai cũng có: Tổng quan, đọc thông báo, hồ sơ cá nhân. Giáo viên, trợ giảng tự xếp học viên trong lớp mình phụ trách.

**Vai trò có sẵn**
- **Admin:** đủ mọi quyền, không chỉnh sửa được.
- **Giáo viên:** điểm danh, tiến độ, đánh giá, xem học viên, xem thống kê, trong lớp mình phụ trách.
- **Quản lý đào tạo** (hệ thống cũ: Quản lý danh mục): thêm quản lý lớp, học viên, danh mục và xem tất cả lớp.

---

## 3. Cài đặt quyền

**Chỉnh vai trò**
1. Mở **Quyền & Vai trò**, chọn vai trò bên trái.
2. Tick quyền. Cột **Người này sẽ thấy** cho xem trước menu của họ.
3. Bấm **Lưu thay đổi**. Dòng cuối trang nói rõ thay đổi áp dụng cho bao nhiêu người.

**Thêm vai trò:** bấm **Thêm vai trò**, đặt tên, chọn bắt đầu giống một vai trò có sẵn.

**Gán vai trò:** chọn vai trò khi tạo hoặc duyệt tài khoản; đổi sau ở trang chi tiết người dùng.

**Giới hạn an toàn:** không cấp được quyền mình không có; không sửa được tài khoản có quyền cao hơn mình; không tự đổi vai trò của mình; luôn còn ít nhất một Admin.

**Trên máy chủ:** migration tự chạy khi deploy. `LmsRbacSeeder` chạy lại được nhiều lần, không ghi đè vai trò và menu đã chỉnh.

---

## 4. Vai trò Giáo viên / nhân viên (theo quyền được cấp)

Menu và nút hiện **đúng theo quyền** trên vai trò LMS — không còn “teacher luôn thấy hết”.

Trên màn hình nhỏ (dưới 768px), menu nằm trong **ngăn kéo (drawer)** — bấm nút menu góc trên trái để mở.

### Danh sách dài
- Lớp học, học viên, người dùng, thông báo, danh mục và thống kê giáo viên chia theo trang. Chọn 10 / 20 / 50 / 100 dòng ở cuối bảng.
- Các ô số liệu trên trang Lớp học tính cho **toàn bộ** kết quả lọc, không chỉ trang đang xem.
- Ô chọn lớp, giáo viên có ô **Tìm nhanh**, gõ không dấu cũng được.

### Tổng quan
*(Cần `dashboard.view`)*
- Số lớp đang hoạt động, học viên, buổi học hôm nay (theo phạm vi lớp được phép xem).
- Tỷ lệ có mặt trong tháng (tính trên các ô **đã chấm**).
- Danh sách học viên nghỉ không phép gần đây.

### Lớp học
*(Cần `classes.view`; phạm vi: gán hoặc mọi lớp nếu có `classes.viewall`)*

**Tạo lớp** cần quyền Quản lý lớp học. Nếu không có quyền Phân công lớp, bạn tự động là giáo viên của lớp:
1. Bấm **Thêm lớp**.
2. Chọn **Chương trình** và **Khóa học** từ danh mục (cascade), lịch, giờ, phòng. **Mã lớp** tuỳ chọn — để trống sẽ tự tạo từ tên khóa học + số thứ tự (vd. `scratch_jr-01`); có thể sửa mã sau khi tạo.
3. Chọn **ngày trong tuần** (CN–T7) — dùng để sinh buổi điểm danh.
4. Chọn **ít nhất một giáo viên** (hoặc trợ giảng TA) phụ trách lớp.
5. Lưu → lớp **Đang học**.

**Trạng thái lớp**
| Status | Ý nghĩa | Sửa nội dung? |
|--------|---------|----------------|
| `active` | Đang học | Có (nếu có quyền update tương ứng) |
| `inactive` | Chờ khai giảng / tuyển sinh (thường chỉ Admin đặt) | Không |
| `ended` | Đã kết thúc | Không |

- **Sửa / Kết thúc / Xóa lớp:** cần quyền Quản lý lớp học.
- Đổi status qua dropdown / đặt `inactive`: thường dành Admin.
- Đổi giáo viên phụ trách, đổi trạng thái, mở khóa lớp: cần quyền Phân công lớp.
- Lớp khóa (`inactive` / `ended`): không thêm/sửa HV, điểm danh, tiến độ, đánh giá.
- **Sĩ số:** tối thiểu khuyến nghị 5, tối đa 15 học viên / lớp.

### Học viên / Tra cứu HV
*(Cần `students.view`)*
- Học viên là **master** (dùng chung nhiều lớp). Tìm, lọc theo lớp; bấm **Chi tiết** xem hồ sơ + điểm danh / tiến độ / đánh giá.
- **Thêm / Sửa / Xóa** hồ sơ: cần quyền Quản lý học viên; thiếu quyền thì nút ẩn.
- Hồ sơ master: họ tên, tên EN, ngày sinh (hiển thị tuổi), giới tính, trường, dân tộc, tôn giáo, nơi sinh; địa chỉ; SĐT; thông tin phụ huynh; ghi chú; ảnh đại diện.
- Trong lớp: enroll HV có sẵn hoặc **Thêm HV mới** (cần quyền Quản lý học viên).
- Trạng thái theo enrollment: `active` / `reserved` / `dropped` (và mục danh mục tương ứng).
- Không enroll trùng cùng HV trong một lớp.

### Danh mục
*(Cần `catalogs.view` + quyền từng tab)*
- Tab: Chương trình · Khóa học · Trạng thái HV · Mức tiếp thu — mỗi tab gắn `programs.*` / `courses.*` / …
- Nút Thêm / Sửa / Xóa cần quyền Quản lý danh mục, áp dụng cho cả bốn tab.
- **Mã** tuỳ chọn khi thêm (để trống → tự sinh từ tên); có thể sửa sau khi tạo (mã mục hệ thống `is_system` không đổi được).
- **Chương trình** có thể gán **màu** (hiển thị chip trên danh sách lớp).
- Mục hệ thống (`is_system`) không xóa được; có thể soft-disable `is_active`.

### Điểm danh
*(Cần quyền Xem điểm danh; chấm cần Ghi điểm danh)*
1. Chọn lớp + tháng/năm.
2. Hệ thống tạo buổi theo `days[]` của lớp.
3. Chấm: **Có mặt** / **Có phép** / **Không phép**.
4. Tỷ lệ có mặt = số **có mặt** / số ô **đã chấm**.

### Tiến độ học
*(Cần quyền Xem tiến độ; ghi cần Ghi tiến độ)*
- Theo buổi: bài tập (`done` / `missing`), mức tiếp thu từ danh mục (mặc định 25% · 50% · 75% · 100%; dữ liệu cũ: Tốt = 100%, Khá = 75%, Cần tập trung = 50%).

### Đánh giá (mid / final)
*(Cần quyền Xem đánh giá; lưu và xóa cần Quản lý đánh giá)*
- Theo lớp + học viên + tháng/năm + kỳ (`mid` / `final`).
- 4 kỹ năng + nhận xét.
- **Link nộp bài test** (tuỳ chọn, theo từng kỳ): dán link `http(s)://…`; link hiện ở thẻ đánh giá, lịch sử và Tra cứu học viên.
- **Tiến bộ qua các năm** (cần thêm `students.view`): so sánh điểm trung bình theo năm dương lịch, gồm mọi lớp học viên đã học.

### Thông báo
*(Ai cũng đọc được; viết cần quyền Đăng thông báo)*
- Xem, đánh dấu đã đọc.
- Viết thông báo (nếu có quyền Đăng thông báo).
- **Thu hồi:** tác giả trong **2 giờ**; Admin / người có quyền quản lý thông báo thu hồi linh hoạt hơn.

### Hồ sơ cá nhân
- **Lần 1:** sửa hồ sơ GV trực tiếp.
- **Từ lần 2:** gửi yêu cầu → Admin duyệt / từ chối.
- Avatar áp dụng ngay.

---

## 5. Vai trò Admin (`admin`)

Admin **bypass** mọi check quyền (không phụ thuộc tick trên role).

### Menu admin thường dùng thêm
**Quyền & Vai trò** · **Người dùng** · **Thống kê** · **Import Excel** · **Danh mục** (đầy đủ)

### Lớp học
- Xem **mọi lớp**, tạo lớp, gán giáo viên, kết thúc / đặt `inactive` / xóa / mở lại.

### Người dùng
1. Duyệt tài khoản chờ: chọn **vai trò** rồi bấm Duyệt.
2. Tạo user; **vô hiệu hóa** (`disabled`) hoặc **kích hoạt lại** (`approved`) từ danh sách / chi tiết — thu hồi phiên ngay.
3. **Reset mật khẩu**: xóa mật khẩu hiện tại, thu hồi phiên ngay. Lần đăng nhập sau, user đặt mật khẩu mới. Không reset chính mình (đổi mật khẩu ở hồ sơ cá nhân).
4. Nhân sự nghỉ việc: dùng **Vô hiệu** để giữ lịch sử. **Xóa tài khoản** (trang chi tiết) là xóa vĩnh viễn, kèm thông báo đã đăng, phân công lớp và hồ sơ.
5. Click tên / Chi tiết → hồ sơ; gắn role LMS (teacher).
6. Duyệt yêu cầu đổi hồ sơ GV (từ lần sửa thứ 2).

> Không vô hiệu hóa / xóa **chính mình** hoặc **admin cuối cùng**.

### Thống kê / Import
- Ai có quyền Xem thống kê đều vào được; chỉ thấy lớp mình phụ trách, trừ khi có Xem tất cả lớp.
- Thống kê: lọc GV, năm, tháng; KPI lớp / HV. Chọn giáo viên → xem ngay thống kê từng lớp của GV đó.
- Import workbook sheet prototype (`01_CLASS` …) khi đưa dữ liệu cũ vào LMS.

### Thông báo
- Thu hồi bất kỳ thông báo nào, không giới hạn 2 giờ.

---

## 6. So sánh nhanh (vai trò có sẵn)

| Chức năng | Giáo viên | Quản lý đào tạo | Admin |
|-----------|:---------:|:---------------:|:-----:|
| Điểm danh / Tiến độ / Đánh giá | ✅ lớp mình | ✅ mọi lớp | ✅ |
| Tra cứu học viên | ✅ lớp mình | ✅ mọi lớp | ✅ |
| Thống kê | ✅ lớp mình | ✅ mọi lớp | ✅ |
| Thêm / sửa / xóa học viên | ❌ | ✅ | ✅ |
| Tạo / sửa / xóa lớp, danh mục | ❌ | ✅ | ✅ |
| Phân công giáo viên, đổi trạng thái lớp | ❌ | ❌ | ✅ |
| Đăng thông báo | ❌ | ❌ | ✅ |
| Người dùng / Vai trò / Nhập Excel | ❌ | ❌ | ✅ |

---

## 7. Gợi ý quy trình hàng ngày (Giáo viên)

1. **Tổng quan** — lớp hôm nay, HV nghỉ không phép.
2. **Điểm danh** — chọn lớp + tháng, chấm buổi.
3. **Tiến độ** — BT về nhà / tiếp thu.
4. **Đánh giá** — mid/final theo tháng.
5. **Thông báo** — đọc / gửi (nếu được cấp).

## 8. Gợi ý quy trình Admin khi onboard GV mới

1. GV xin quyền → **Người dùng** duyệt.
2. Gán **vai trò LMS**:
   - Chỉ dạy / điểm danh / tra cứu → `teacher`
   - Cần quản lớp + danh mục + sửa HV → `catalog_manager`
   - Hoặc tạo role riêng trên **Quyền & Vai trò** rồi gán.
3. GV đặt mật khẩu (nếu cần) → đăng nhập lại.
4. Admin **tạo lớp** và **gán giáo viên** (hoặc Import Excel).
5. (Tuỳ chọn) Chỉnh quyền của vai trò tại **Quyền & Vai trò**.
6. Theo dõi **Thống kê** theo tháng.

---

## 9. Tài khoản mẫu (môi trường dev)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@lms.local` | `admin123` |
| Teacher | `teacher@lms.local` | `teacher123` |

> Chỉ dùng trên local/staging. Đổi mật khẩu khi deploy thật.

---

## 10. Lưu ý kỹ thuật ngắn (vận hành)

- LMS **tách** website public/CMS: tài khoản `lms_users`, không dùng `users` Spatie.
- Menu lấy từ API (`permission_code` = `*.view`); nút CRUD check `can('resource.action')` trên FE và assert lại trên BE.
- Lớp `inactive`/`ended` khóa sửa nội dung.
- Filter trên URL (F5 không mất bộ lọc trang).
- CORS chỉ cho phép origin FE LMS.
- Seed quyền trên VPS: xem **mục 3 — Bước 1**.

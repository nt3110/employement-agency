# Verda Jobs: Mô tả ERD (bản cuối, 15 bảng, chuẩn 3NF)

Bản dùng để bắt đầu code. Khớp với 20 Use case trong [use-case-dac-ta.md](../use-case-dac-ta.md) và file tạo bảng [schema-3nf.sql](schema-3nf.sql).

- Tên bảng, tên cột giữ tiếng Anh (đúng như trong code và SQL); mô tả bằng tiếng Việt.
- **PK** khóa chính · **FK** khóa ngoại · **UK** duy nhất · **NN** bắt buộc (NOT NULL).
- 4 cột audit `created_at`, `updated_at`, `created_by`, `updated_by` có ở các bảng chính theo yêu cầu môn học.

## Mục lục

1. [users](#1-users) – Mọi tài khoản đăng nhập (ứng viên, nhà tuyển dụng, admin)
2. [candidate_profiles](#2-candidateprofiles) – Thông tin chỉ ứng viên mới có
3. [companies](#3-companies) – Công ty của nhà tuyển dụng
4. [company_members](#4-companymembers) – Gắn tài khoản nhà tuyển dụng với công ty
5. [categories](#5-categories) – Danh mục ngành nghề và địa điểm, dùng cho bộ lọc tìm việc, form đăng tin, địa điểm ứng viên
6. [skills](#6-skills) – Danh sách kỹ năng dùng chung cho tin tuyển dụng và CV
7. [jobs](#7-jobs) – Tin tuyển dụng do NTD đăng (UC14), Admin duyệt (UC18), mọi người tìm và xem (UC04, UC05)
8. [job_skills](#8-jobskills) – Bảng nối: một tin yêu cầu nhiều kỹ năng, một kỹ năng thuộc nhiều tin
9. [cvs](#9-cvs) – CV của ứng viên (UC08)
10. [cv_skills](#10-cvskills) – Bảng nối: một CV có nhiều kỹ năng
11. [saved_jobs](#11-savedjobs) – Bảng nối: tin ứng viên đã lưu (UC13)
12. [applications](#12-applications) – Đơn ứng tuyển (UC10), ứng viên theo dõi / rút (UC11, UC12), NTD xử lý (UC15–UC17)
13. [interviews](#13-interviews) – Lịch phỏng vấn NTD đặt cho một đơn (UC17), ứng viên xem ở UC11
14. [notifications](#14-notifications) – Thông báo trong web cho ứng viên và NTD (UC06)
15. [audit_logs](#15-auditlogs) – Nhật ký các thao tác quan trọng: đăng nhập, duyệt, xác minh, khóa, đặt lịch

## Tổng quan

| | |
|---|---|
| Số bảng | 15 (12 bảng chính + 3 bảng nối: `job_skills`, `cv_skills`, `saved_jobs`) |
| Số cột | 121 |
| CSDL | MySQL 8, InnoDB, utf8mb4 |

## 1. users

**Tài khoản** · Use case: UC01-03, UC07, UC20

Mọi tài khoản đăng nhập (ứng viên, nhà tuyển dụng, admin). Chỉ giữ thông tin chung cho cả 3 vai trò.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã tài khoản, tự tăng |
| `email` | VARCHAR(255) | UK · NN | Email đăng nhập, không trùng |
| `password_hash` | VARCHAR(255) | NN | Mật khẩu đã băm BCrypt, không lưu mật khẩu gốc |
| `full_name` | VARCHAR(150) | NN | Họ và tên |
| `phone` | VARCHAR(20) |  | Số điện thoại |
| `role` | ENUM | NN | Vai trò, cố định từ lúc đăng ký — giá trị: `candidate` (Ứng viên), `employer` (Nhà tuyển dụng), `admin` (Quản trị viên) |
| `status` | ENUM | NN | Trạng thái tài khoản, Admin khóa / mở khóa — giá trị: `active` (Hoạt động), `locked` (Đã khóa) |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 2. candidate_profiles

**Hồ sơ ứng viên (1-1 với users)** · Use case: UC07

Thông tin chỉ ứng viên mới có. Tạo cùng lúc với tài khoản ứng viên ở UC01.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `user_id` | BIGINT | PK · FK → `users.id` | Trùng với users.id của ứng viên (quan hệ 1-1) |
| `location_id` | INT | FK → `categories.id` | Địa điểm của ứng viên, trỏ tới categories (type = location) |
| `is_searchable` | BOOLEAN | NN | Bật = cho nhà tuyển dụng tìm thấy hồ sơ |
| `ai_consent_at` | DATETIME |  | Thời điểm đồng ý dùng AI; NULL = chưa đồng ý |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 3. companies

**Công ty** · Use case: UC01, UC14, UC19

Công ty của nhà tuyển dụng. Tạo ở UC01 với trạng thái chờ xác minh; Admin xác minh ở UC19.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã công ty |
| `name` | VARCHAR(200) | NN | Tên công ty, nhập khi NTD đăng ký |
| `status` | ENUM | NN | Trạng thái xác minh — giá trị: `pending` (Chờ xác minh), `verified` (Đã xác minh), `rejected` (Bị từ chối) |
| `reject_reason` | VARCHAR(500) |  | Lý do từ chối, bắt buộc khi status = rejected |
| `reviewed_by` | BIGINT | FK → `users.id` | Admin đã xác minh / từ chối |
| `reviewed_at` | DATETIME |  | Thời điểm xác minh / từ chối |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 4. company_members

**NTD thuộc công ty** · Use case: UC01, UC14-17

Gắn tài khoản nhà tuyển dụng với công ty. Tạo ở UC01.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `user_id` | BIGINT | PK · FK → `users.id` | Tài khoản NTD (mỗi NTD thuộc đúng 1 công ty) |
| `company_id` | BIGINT | FK → `companies.id` · NN | Công ty mà NTD thuộc về |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |

## 5. categories

**Danh mục: ngành nghề, địa điểm** · Use case: UC04, UC07, UC14

Danh mục ngành nghề và địa điểm, dùng cho bộ lọc tìm việc, form đăng tin, địa điểm ứng viên. Dữ liệu nạp sẵn (seed).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | INT | PK | Mã danh mục |
| `type` | ENUM | NN | Loại danh mục — giá trị: `industry` (Ngành nghề), `location` (Địa điểm) |
| `name` | VARCHAR(100) | NN | Tên hiển thị (vd: Công nghệ thông tin, Hà Nội) |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

Ràng buộc thêm: UNIQUE (`type`, `name`).

## 6. skills

**Kỹ năng** · Use case: UC08, UC14

Danh sách kỹ năng dùng chung cho tin tuyển dụng và CV. Dữ liệu nạp sẵn (seed).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | INT | PK | Mã kỹ năng |
| `name` | VARCHAR(80) | UK · NN | Tên kỹ năng (vd: Java, Figma), không trùng |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 7. jobs

**Tin tuyển dụng** · Use case: UC04, UC05, UC14, UC18

Tin tuyển dụng do NTD đăng (UC14), Admin duyệt (UC18), mọi người tìm và xem (UC04, UC05).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã tin |
| `company_id` | BIGINT | FK → `companies.id` · NN | Công ty đăng tin |
| `industry_id` | INT | FK → `categories.id` | Ngành nghề (categories, type = industry) |
| `location_id` | INT | FK → `categories.id` | Địa điểm (categories, type = location) |
| `title` | VARCHAR(200) | NN | Tiêu đề vị trí |
| `description` | TEXT | NN | Mô tả công việc |
| `requirements` | TEXT |  | Yêu cầu ứng viên |
| `benefits` | TEXT |  | Quyền lợi |
| `job_type` | ENUM | NN | Hình thức làm việc — giá trị: `full_time` (Toàn thời gian), `part_time` (Bán thời gian), `remote` (Từ xa (Remote)), `freelance` (Freelance), `internship` (Thực tập) |
| `job_level` | ENUM | NN | Cấp bậc — giá trị: `intern` (Thực tập sinh), `fresher` (Fresher), `junior` (Junior), `middle` (Middle), `senior` (Senior), `manager` (Quản lý) |
| `headcount` | SMALLINT | NN | Số lượng cần tuyển, >= 1 |
| `salary_min` | INT |  | Lương tối thiểu (VND / tháng) |
| `salary_max` | INT |  | Lương tối đa, >= salary_min |
| `is_negotiable` | BOOLEAN | NN | TRUE = lương thỏa thuận (khi đó được để trống lương) |
| `deadline` | DATE |  | Hạn nộp hồ sơ; quá hạn thì không ứng tuyển được |
| `status` | ENUM | NN | Trạng thái duyệt tin — giá trị: `pending` (Chờ duyệt), `published` (Đang mở), `rejected` (Bị từ chối) |
| `reject_reason` | VARCHAR(500) |  | Lý do từ chối, bắt buộc khi status = rejected |
| `reviewed_by` | BIGINT | FK → `users.id` | Admin đã duyệt / từ chối |
| `reviewed_at` | DATETIME |  | Thời điểm duyệt / từ chối |
| `published_at` | DATETIME |  | Thời điểm tin được duyệt, dùng để sắp xếp "Mới nhất" |
| `view_count` | INT | NN | Lượt xem, tăng khi mở chi tiết tin, dùng để sắp xếp "Nhiều lượt xem" |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` · NN | NTD đăng tin (phải thuộc company_id) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

Ràng buộc thêm: CHECK `salary_max >= salary_min`; CHECK lương phải có nếu không thỏa thuận; CHECK `headcount >= 1`; FULLTEXT (`title`, `description`, `requirements`) cho tìm kiếm; INDEX (`status`, `published_at`).

## 8. job_skills

**Bảng nối tin - kỹ năng** · Use case: UC14

Bảng nối: một tin yêu cầu nhiều kỹ năng, một kỹ năng thuộc nhiều tin.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `job_id` | BIGINT | PK · FK → `jobs.id` | Tin tuyển dụng |
| `skill_id` | INT | PK · FK → `skills.id` | Kỹ năng yêu cầu |

Ràng buộc thêm: PK ghép (`job_id`, `skill_id`).

## 9. cvs

**CV** · Use case: UC08, UC09, UC10

CV của ứng viên (UC08). Một ứng viên có nhiều CV.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã CV |
| `candidate_id` | BIGINT | FK → `candidate_profiles.user_id` · NN | Ứng viên sở hữu CV |
| `title` | VARCHAR(150) | NN | Tên CV |
| `template_code` | VARCHAR(50) | NN | Mẫu trình bày: sage_clean, modern_split, minimal_pro, classic_serif |
| `summary` | TEXT |  | Tóm tắt bản thân, có thể chèn từ gợi ý AI |
| `is_default` | BOOLEAN | NN | CV mặc định (CV đầu tiên tự là mặc định; tối đa 1 / ứng viên) |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 10. cv_skills

**Bảng nối CV - kỹ năng** · Use case: UC08

Bảng nối: một CV có nhiều kỹ năng.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `cv_id` | BIGINT | PK · FK → `cvs.id` | CV |
| `skill_id` | INT | PK · FK → `skills.id` | Kỹ năng ghi trong CV |

Ràng buộc thêm: PK ghép (`cv_id`, `skill_id`).

## 11. saved_jobs

**Bảng nối ứng viên - tin đã lưu** · Use case: UC13

Bảng nối: tin ứng viên đã lưu (UC13).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `candidate_id` | BIGINT | PK · FK → `candidate_profiles.user_id` | Ứng viên lưu tin |
| `job_id` | BIGINT | PK · FK → `jobs.id` | Tin được lưu |
| `saved_at` | DATETIME | NN | Thời điểm lưu |

Ràng buộc thêm: PK ghép (`candidate_id`, `job_id`).

## 12. applications

**Đơn ứng tuyển** · Use case: UC10-12, UC15-17

Đơn ứng tuyển (UC10), ứng viên theo dõi / rút (UC11, UC12), NTD xử lý (UC15–UC17).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã đơn |
| `job_id` | BIGINT | FK → `jobs.id` · NN | Tin được ứng tuyển |
| `cv_id` | BIGINT | FK → `cvs.id` · NN | CV dùng để nộp; ứng viên suy ra qua cvs.candidate_id |
| `cover_letter` | TEXT | NN | Thư giới thiệu, tối thiểu 20 ký tự |
| `cv_snapshot` | JSON | NN | Bản chụp nội dung CV lúc nộp (JSON), không đổi khi CV gốc bị sửa |
| `status` | ENUM | NN | Trạng thái xử lý đơn — giá trị: `submitted` (Đã nộp), `screening` (Sàng lọc), `interview` (Phỏng vấn), `offer` (Đề nghị (Offer)), `hired` (Trúng tuyển), `rejected` (Từ chối), `withdrawn` (Đã rút) |
| `match_score` | DECIMAL(5,2) |  | Điểm phù hợp 0-100, hệ thống tính lúc nộp (kỹ năng CV so với kỹ năng tin) |
| `hr_rating` | TINYINT |  | Số sao NTD chấm, 1-5 |
| `applied_at` | DATETIME | NN | Thời điểm nộp |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

Ràng buộc thêm: CHECK `hr_rating` 1–5, `match_score` 0–100, độ dài `cover_letter` >= 20; INDEX (`job_id`, `status`).

## 13. interviews

**Lịch phỏng vấn** · Use case: UC11, UC17

Lịch phỏng vấn NTD đặt cho một đơn (UC17), ứng viên xem ở UC11.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã lịch |
| `application_id` | BIGINT | FK → `applications.id` · NN | Đơn được hẹn phỏng vấn |
| `scheduled_at` | DATETIME | NN | Ngày giờ phỏng vấn, phải ở tương lai |
| `mode` | ENUM | NN | Hình thức — giá trị: `online` (Online), `onsite` (Trực tiếp) |
| `location_or_link` | VARCHAR(500) | NN | Link họp (online, bắt đầu bằng http/https) hoặc địa chỉ (trực tiếp) |
| `note` | TEXT |  | Ghi chú cho ứng viên |
| `created_at` | DATETIME | NN | Thời điểm tạo (audit) |
| `updated_at` | DATETIME | NN | Thời điểm sửa gần nhất (audit) |
| `created_by` | BIGINT | FK → `users.id` | Người tạo, FK users (audit) |
| `updated_by` | BIGINT | FK → `users.id` | Người sửa gần nhất, FK users (audit) |

## 14. notifications

**Thông báo** · Use case: UC06

Thông báo trong web cho ứng viên và NTD (UC06).

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã thông báo |
| `user_id` | BIGINT | FK → `users.id` · NN | Người nhận |
| `title` | VARCHAR(180) | NN | Tiêu đề |
| `message` | VARCHAR(500) | NN | Nội dung |
| `link_url` | VARCHAR(255) |  | Trang liên quan, mở khi bấm thông báo |
| `is_read` | BOOLEAN | NN | Đã đọc chưa |
| `created_at` | DATETIME | NN | Thời điểm tạo |

Ràng buộc thêm: INDEX (`user_id`, `is_read`, `created_at`).

## 15. audit_logs

**Nhật ký hoạt động** · Use case: UC02, UC17-20

Nhật ký các thao tác quan trọng: đăng nhập, duyệt, xác minh, khóa, đặt lịch. Chỉ ghi thêm, không sửa.

| Cột | Kiểu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | BIGINT | PK | Mã dòng nhật ký |
| `actor_id` | BIGINT | FK → `users.id` | Người thực hiện (NULL nếu là hệ thống) |
| `action` | VARCHAR(80) | NN | Hành động: LOGIN, APPROVE_JOB, REJECT_JOB, VERIFY_COMPANY, REJECT_COMPANY, LOCK_USER, UNLOCK_USER, SCHEDULE_INTERVIEW |
| `entity_type` | VARCHAR(50) | NN | Loại đối tượng: user, company, job, application |
| `entity_id` | BIGINT |  | Mã đối tượng |
| `detail` | VARCHAR(500) |  | Mô tả ngắn |
| `ip_address` | VARCHAR(45) |  | IP người thực hiện |
| `created_at` | DATETIME | NN | Thời điểm |

Ràng buộc thêm: INDEX (`entity_type`, `entity_id`).

## Quan hệ và lực lượng (cardinality)

| Bảng cha | Bảng con | Khóa ngoại | Lực lượng | Ghi chú |
|---|---|---|---|---|
| users | candidate_profiles | `user_id` | 1 – 0..1 |  |
| categories | candidate_profiles | `location_id` | 0..1 – 0..N |  |
| users | companies | `reviewed_by` | 0..1 – 0..N | Admin duyệt |
| users | company_members | `user_id` | 1 – 0..1 |  |
| companies | company_members | `company_id` | 1 – 0..N |  |
| companies | jobs | `company_id` | 1 – 0..N |  |
| categories | jobs | `industry_id` | 0..1 – 0..N |  |
| categories | jobs | `location_id` | 0..1 – 0..N |  |
| users | jobs | `reviewed_by` | 0..1 – 0..N | Admin duyệt |
| users | jobs | `created_by` | 1 – 0..N | Người đăng |
| jobs | job_skills | `job_id` | 1 – 0..N |  |
| skills | job_skills | `skill_id` | 1 – 0..N |  |
| candidate_profiles | cvs | `candidate_id` | 1 – 0..N |  |
| cvs | cv_skills | `cv_id` | 1 – 0..N |  |
| skills | cv_skills | `skill_id` | 1 – 0..N |  |
| candidate_profiles | saved_jobs | `candidate_id` | 1 – 0..N |  |
| jobs | saved_jobs | `job_id` | 1 – 0..N |  |
| jobs | applications | `job_id` | 1 – 0..N |  |
| cvs | applications | `cv_id` | 1 – 0..N |  |
| applications | interviews | `application_id` | 1 – 0..N |  |
| users | notifications | `user_id` | 1 – 0..N |  |
| users | audit_logs | `actor_id` | 0..1 – 0..N | Có thể NULL (hệ thống) |

Các cột `created_by`, `updated_by` của mọi bảng đều là FK tới `users` (0..1 – 0..N). Sơ đồ ẩn các đường này cho đỡ rối.

Quan hệ nhiều – nhiều được tách qua bảng nối: `jobs` ↔ `skills` (job_skills), `cvs` ↔ `skills` (cv_skills), `candidate_profiles` ↔ `jobs` (saved_jobs).

## Danh sách giá trị ENUM

| Bảng.cột | Giá trị (nhãn hiển thị) |
|---|---|
| `users.role` | `candidate` = Ứng viên, `employer` = Nhà tuyển dụng, `admin` = Quản trị viên |
| `users.status` | `active` = Hoạt động, `locked` = Đã khóa |
| `companies.status` | `pending` = Chờ xác minh, `verified` = Đã xác minh, `rejected` = Bị từ chối |
| `categories.type` | `industry` = Ngành nghề, `location` = Địa điểm |
| `jobs.job_type` | `full_time` = Toàn thời gian, `part_time` = Bán thời gian, `remote` = Từ xa (Remote), `freelance` = Freelance, `internship` = Thực tập |
| `jobs.job_level` | `intern` = Thực tập sinh, `fresher` = Fresher, `junior` = Junior, `middle` = Middle, `senior` = Senior, `manager` = Quản lý |
| `jobs.status` | `pending` = Chờ duyệt, `published` = Đang mở, `rejected` = Bị từ chối |
| `applications.status` | `submitted` = Đã nộp, `screening` = Sàng lọc, `interview` = Phỏng vấn, `offer` = Đề nghị (Offer), `hired` = Trúng tuyển, `rejected` = Từ chối, `withdrawn` = Đã rút |
| `interviews.mode` | `online` = Online, `onsite` = Trực tiếp |

Ngoài ENUM: `cvs.template_code` nhận 4 giá trị cố định trong code: `sage_clean` (Thanh lịch), `modern_split` (Hai cột), `minimal_pro` (Tối giản), `classic_serif` (Cổ điển).

**Luồng trạng thái đơn ứng tuyển:**

- UC10 tạo đơn với `submitted`.
- UC16: NTD chuyển tiến (không lùi) theo thứ tự `submitted → screening → interview → offer → hired`, hoặc sang `rejected` từ bất kỳ bước nào chưa kết thúc.
- UC17: đặt lịch phỏng vấn thì đơn tự chuyển sang `interview` nếu đang ở `submitted` hoặc `screening`.
- UC12: ứng viên rút đơn → `withdrawn`.
- Trạng thái cuối, không đổi được nữa: `hired`, `rejected`, `withdrawn`.

**Luồng trạng thái tin:** `pending` (UC14) → `published` hoặc `rejected` kèm lý do (UC18). Tin quá `deadline` vẫn là `published` nhưng không nhận đơn.

**Luồng trạng thái công ty:** `pending` (UC01) → `verified` hoặc `rejected` kèm lý do (UC19). Chỉ `verified` mới đăng tin được (UC14).

## Use case dùng bảng nào

| Use case | Đọc | Ghi |
|---|---|---|
| UC01 Đăng ký | users | users, candidate_profiles hoặc companies + company_members |
| UC02 Đăng nhập | users | audit_logs |
| UC03 Đăng xuất | – | – (chỉ hủy phiên) |
| UC04 Tìm kiếm việc làm | jobs, categories, companies | – |
| UC05 Xem chi tiết tin | jobs, job_skills, skills, companies, categories | jobs.view_count |
| UC06 Xem thông báo | notifications | notifications.is_read |
| UC07 Cập nhật hồ sơ | users, candidate_profiles, categories | users, candidate_profiles |
| UC08 Tạo CV | skills | cvs, cv_skills |
| UC09 Gợi ý tóm tắt AI | candidate_profiles.ai_consent_at, cvs, cv_skills | – (chỉ chèn vào form) |
| UC10 Ứng tuyển | cvs, cv_skills, jobs, job_skills | applications, notifications |
| UC11 Xem trạng thái đơn | applications, jobs, companies, interviews | – |
| UC12 Rút đơn | applications | applications.status, notifications |
| UC13 Lưu tin | saved_jobs | saved_jobs |
| UC14 Đăng tin | company_members, companies, categories, skills | jobs, job_skills |
| UC15 Xem danh sách hồ sơ | applications, cvs, users, jobs, interviews | – |
| UC16 Cập nhật trạng thái hồ sơ | applications | applications (status, hr_rating), notifications |
| UC17 Đặt lịch phỏng vấn | applications | interviews, applications.status, notifications, audit_logs |
| UC18 Duyệt tin | jobs | jobs, notifications, audit_logs |
| UC19 Xác minh công ty | companies | companies, notifications, audit_logs |
| UC20 Khóa / mở khóa | users | users.status, audit_logs |

## Chuẩn hóa 3NF

**Phụ thuộc hàm chính** (vế trái là khóa):

- users: `id → email, password_hash, full_name, phone, role, status`; `email → id`.
- candidate_profiles: `user_id → location_id, is_searchable, ai_consent_at`.
- companies: `id → name, status, reject_reason, reviewed_by, reviewed_at`.
- company_members: `user_id → company_id`.
- categories: `id → type, name`; `(type, name) → id`.  skills: `id → name`; `name → id`.
- jobs: `id → company_id, industry_id, location_id, title, description, requirements, benefits, job_type, job_level, headcount, salary_min, salary_max, is_negotiable, deadline, status, reject_reason, reviewed_by, reviewed_at, published_at, view_count, created_by`.
- cvs: `id → candidate_id, title, template_code, summary, is_default`.
- applications: `id → job_id, cv_id, cover_letter, cv_snapshot, status, match_score, hr_rating, applied_at`.
- interviews: `id → application_id, scheduled_at, mode, location_or_link, note`.
- notifications: `id → user_id, title, message, link_url, is_read, created_at`.
- audit_logs: `id → actor_id, action, entity_type, entity_id, detail, ip_address, created_at`.
- saved_jobs: `(candidate_id, job_id) → saved_at`. job_skills, cv_skills: chỉ có khóa.

**1NF:** mọi cột là giá trị đơn. Kỹ năng không lưu dạng danh sách trong một ô mà tách ra `job_skills`, `cv_skills`.

**2NF:** chỉ 3 bảng nối có khóa ghép; cột duy nhất không phải khóa là `saved_jobs.saved_at`, phụ thuộc vào cả cặp khóa.

**3NF:** không cột không khóa nào phụ thuộc vào một cột không khóa khác:
- Thông tin riêng của ứng viên ở `candidate_profiles`; quan hệ NTD – công ty ở `company_members`. `users` không có cột chỉ đúng cho một vai trò.
- `applications` không lưu `candidate_id` vì `cv_id → candidate_id` sẽ là phụ thuộc bắc cầu; ứng viên lấy qua `cvs`.
- Tin chỉ lưu `industry_id`, `location_id`; tên ngành, tên địa điểm ở `categories`.
- Tin không lưu tên công ty; lấy qua `company_id`.

**Ngoại lệ có chủ đích:** `applications.cv_snapshot` là bản chụp lịch sử tại lúc nộp (CV gốc có thể đổi sau), nên không phải dữ liệu thừa. `jobs.view_count` là bộ đếm, không suy ra từ bảng khác.

## Ràng buộc kiểm tra trong code (không thể hiện bằng khóa)

- Mỗi ứng viên chỉ nộp 1 đơn cho 1 tin (kiểm tra qua `cvs.candidate_id` trước khi tạo đơn).
- Mỗi ứng viên tối đa 1 CV `is_default = TRUE`; CV đầu tiên tự là mặc định.
- Chỉ công ty `verified` mới đăng tin; `jobs.created_by` phải thuộc `company_members` của `jobs.company_id`.
- Bước chuyển trạng thái đơn hợp lệ theo luồng ở trên; NTD chỉ sửa đơn thuộc tin của công ty mình.
- `interviews.scheduled_at` ở tương lai; `location_or_link` là URL http/https khi `mode = online`.
- Admin không tự khóa chính mình. Từ chối tin / công ty phải có lý do.
- Giới hạn 5 lần đăng nhập sai và 10 lượt AI / 10 phút được giữ trong bộ nhớ server, không cần bảng.

## Nhập ERD vào draw.io

Mở draw.io → menu **Arrange → Insert → Advanced → Mermaid** (bản mới: nút **+** → **Advanced → Mermaid**), dán toàn bộ nội dung [erd-3nf.mmd](erd-3nf.mmd), bấm **Insert**. Sơ đồ có đủ 15 bảng, kiểu, PK/FK/UK, ghi chú NOT NULL và các quan hệ.

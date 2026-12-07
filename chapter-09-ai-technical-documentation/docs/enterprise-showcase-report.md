# RMS-AI — Báo cáo Enterprise Showcase Data & Final Product Polish

## 1. Phạm vi và môi trường xác minh

- **Nhánh hiện tại:** `main` (commit gốc `e7a6230`, đã kiểm tra không có thao tác commit/push/merge tự động).
- **Môi trường local cô lập:**
  - Frontend (Vite dev server): `http://127.0.0.1:5173/`
  - Backend (NestJS API): `http://127.0.0.1:3000/`
  - AI Service (FastAPI `synthetic-logreg-v1`): `http://127.0.0.1:8001/`
  - Database: MariaDB `10.4.32-MariaDB` tại `127.0.0.1:3307`, schema `rms_ai_showcase_008_local`, datadir `.local/showcase-db/`
- **Bản sao lưu trước triển khai:** `.local/backups/rms_ai_showcase_008_local_pre_enterprise.sql` (ngoài Git).
- **Cam kết bảo toàn:** Không sửa backend logic, database schema, migration, RBAC/Auth, API contract hoặc mô hình AI; toàn bộ dữ liệu được tạo qua cơ chế chính thức (`AccountOperations.issue`, HR/PM/DEV REST APIs và FastAPI inference thật). Không lưu mật khẩu/secret vào tài liệu hoặc source code.

---

## 2. Số lượng dữ liệu trước và sau (tổng hợp thực tế từ SQL/Verify)

| Hạng mục | Trước Enterprise Seed | Sau hoàn tất & kiểm thử | Ghi chú kiểm chứng |
| :--- | :---: | :---: | :--- |
| Tài khoản `PM` | 2 | **4** | `pm`, `pm-other`, `pm-enterprise`, `pm-platform` |
| Tài khoản `HR` | 1 | **2** | `hr`, `hr-ops` |
| Tài khoản `DEV` | 1 | **24** | Liên kết 1-1 tới `Employee` qua `AccountOperations.issue` |
| Hồ sơ `Employee` | 12 | **30** | Tên tiếng Việt đa dạng + giữ nguyên 12 nhân sự gốc |
| `Skill` | 10 | **31** | Đủ 25/25 kỹ năng theo 5 nhóm + giữ 6 domain skill gốc |
| `EmployeeSkill` | 35 | **165** | Tổ hợp 3–7 kỹ năng sát vai trò cho từng nhân sự |
| Bản ghi quỹ giờ 4 tuần (`employee_availability`) | 57 | **127** | Bao phủ đủ 4 tuần `W0..W+3` theo giờ VN + thập phân `.25`/`.5` |
| `Project` | 7 | **20** | Phân quyền: `pm` (12), `pm-enterprise` (3), `pm-other` (3), `pm-platform` (2) |
| `Sprint` | 14 | **73** | Bao gồm `2` Sprint trống chưa có Task |
| `Task` | 50 | **360** | Tên nghiệp vụ thực tế (`224` đã giao cho 24 DEV, `7` quá hạn mở, `2` thiếu hạn) |
| `Risk Assessment` (FastAPI thật) | 21 | **106** | `97 scored`, `4 missing_deadlines`, `5 no_tasks_due_in_window` (`PROPOSED DEMO · synthetic-logreg-v1`) |
| `PM Decision` | 14 | **124** | `96 ACCEPT (APPLIED)`, `9 ACCEPT (NOT_APPLIED)`, `19 REJECT` |
| `Allocation` (`project_allocations`) | 13 | **96** | Sinh từ `Optimization`, `Recommendation`, `What-if` → `ACCEPT` → `Apply` |

### Phân bố trạng thái `Task` (360 Task)

- `TODO` (Chưa làm): **94**
- `IN_PROGRESS` (Đang làm): **102**
- `BLOCKED` (Bị chặn): **21**
- `DONE` (Hoàn thành): **143**

### Phân bố trạng thái Risk & Freshness trên Portfolio PM chính (12 Project)

- **Đã chấm điểm (`scored`, hiển thị đúng xác suất phần trăm theo `PROPOSED DEMO`, không áp ngưỡng phân tầng chưa duyệt `TBD-02`):** `SmartCommerce Platform` (`100%`), `Digital Banking System` (`100%`), `Hệ thống cổng thanh toán` (`99,99%`), `Cổng hỗ trợ khách hàng` (`99,99%`), `Kho dữ liệu vận hành` (`95,47%`), `Cloud Resource Management` (`62,53%`), `Ứng dụng quản lý hợp đồng` (`26,76%`), `Data Analytics Dashboard` (`11,82%`).
- **Cần đánh giá lại (`needs_reassessment`):** `Nền tảng tra cứu đơn hàng`, `SmartCommerce Platform`, `Cổng hỗ trợ khách hàng`.
- **Chưa chấm điểm (`missing_deadlines` / `no_tasks_due_in_window`):** `Cổng đối tác bán lẻ` (`Thiếu hạn Task`), `AI Recommendation Platform` (`Không có Task mở đến hạn`).
- **Chưa đánh giá (`never_assessed`):** `AI Document Processing`.

### Đối chiếu toàn vẹn quỹ giờ sau Allocation

- Kiểm tra SQL từ `scripts/showcase/seed-enterprise.mjs --verify-only`:
  - `overAllocatedRows`: **0** (không phát sinh dòng phân bổ vượt quá quỹ giờ khai báo).
  - `unbackedAllocations`: **0** (mọi phân bổ đều có bản ghi khai báo tuần tương ứng).
  - Bảo toàn giá trị thập phân chính xác (vd. `345e-1` = `34,5g`, `2825e-2` = `28,25g`, `185e-1` = `18,5g`, `625e-2` = `6,25g`).

---

## 3. Bộ script showcase tái sử dụng (`scripts/showcase/`)

- [scripts/showcase/enterprise-fixture.json](../../scripts/showcase/enterprise-fixture.json): Fixture tách biệt khỏi thông tin đăng nhập (không chứa mật khẩu/token).
- [scripts/showcase/seed-enterprise.mjs](../../scripts/showcase/seed-enterprise.mjs): Runner idempotent:
  - Khóa an toàn chỉ chạy trên schema `rms_ai_showcase_008_*` ở loopback (`validateShowcaseTarget`), đối chiếu đủ 11 migration và health check NestJS/FastAPI trước khi ghi.
  - Phát hiện bản ghi hiện có theo email/tên/kỹ năng/tuần/snapshot để chạy lại an toàn (`--verify-only` để chỉ kiểm toán; chạy lại liên tiếp đạt `0` bản ghi trùng lặp).
  - Không tự động xóa hoặc reset database.
- [scripts/showcase/README.md](../../scripts/showcase/README.md): Hướng dẫn vận hành và chính sách an toàn.

---

## 4. Các cải tiến UI/UX Frontend cho dữ liệu quy mô lớn

- [frontend/src/layout/calendarUrgency.ts](../../frontend/src/layout/calendarUrgency.ts): Helper tính hạn công việc theo ngày Việt Nam (`Quá hạn`, `Sắp hạn`, `Thiếu hạn`).
- [frontend/src/components/ui/DataDisplay.tsx](../../frontend/src/components/ui/DataDisplay.tsx) & [frontend/src/styles/components.css](../../frontend/src/styles/components.css): Bổ sung `stickyHeader` cho `DataTable`, xử lý wrap badge không cắt chữ trên bảng mobile (`<= 680px`) và sửa wrap `.page-heading__actions` để cụm nút tiêu đề không tràn ở `390×844`.
- [frontend/src/projects/PortfolioOverview.tsx](../../frontend/src/projects/PortfolioOverview.tsx), [frontend/src/projects/ProjectsView.tsx](../../frontend/src/projects/ProjectsView.tsx), [frontend/src/projects/ProjectDetailView.tsx](../../frontend/src/projects/ProjectDetailView.tsx), [frontend/src/projects/ProjectRiskHistory.tsx](../../frontend/src/projects/ProjectRiskHistory.tsx), [frontend/src/projects/riskHistory.ts](../../frontend/src/projects/riskHistory.ts), [frontend/src/projects/projects.css](../../frontend/src/projects/projects.css), [frontend/src/projects/risk-intelligence.css](../../frontend/src/projects/risk-intelligence.css): Toolbar lọc/tìm kiếm/sắp xếp theo trang hiện hành trên Portfolio & Projects (thêm lọc `Chưa chấm điểm`), các chip sức khỏe Risk tương tác (`Chưa đánh giá`, `Cần đánh giá lại`, `Chưa chấm điểm`) lọc bảng trực tiếp, **Quick Project Switcher** (`Chuyển nhanh dự án`, tự động co giãn `100%` ở mobile `390px`) chuyển thẳng giữa các dự án thuộc PM ngay trên tab đang mở, biểu đồ xu hướng Risk giữ đúng trục chuẩn `011`/`TBD-02` (`0%` / `50%` / `100%`, không tự bịa ngưỡng `40%`/`70%` hay phân tầng `Thấp`/`Trung bình`/`Cao`), thanh inspecting điểm đang chọn và nút mở nhanh XAI hỗ trợ bàn phím (`Enter`/`Space`), giữ min-width cột tên dự án trên tablet và xếp dọc toolbar gọn trên mobile.
- [frontend/src/projects/SprintTasksWorkspace.tsx](../../frontend/src/projects/SprintTasksWorkspace.tsx) & [frontend/src/projects/project-detail.css](../../frontend/src/projects/project-detail.css): Badge `Quá hạn`/`Sắp hạn`/`Thiếu hạn` trên Bảng & Kanban, kéo thả Kanban, sắp xếp Task, cuộn cột Kanban độc lập và responsive `project-switcher-select` + toolbar mobile.
- [frontend/src/projects/ProjectDecisionHistory.tsx](../../frontend/src/projects/ProjectDecisionHistory.tsx) & [frontend/src/projects/ProjectAllocationHistory.tsx](../../frontend/src/projects/ProjectAllocationHistory.tsx): Hiển thị tên kỹ năng dễ đọc từ `/api/skills` và nhãn lọc quyết định theo trang không gây nhầm tỷ lệ.
- [frontend/src/employees/EmployeesView.tsx](../../frontend/src/employees/EmployeesView.tsx), [frontend/src/employees/ResourcePlanningSummary.tsx](../../frontend/src/employees/ResourcePlanningSummary.tsx), [frontend/src/employees/employees.css](../../frontend/src/employees/employees.css): Sắp xếp nhân sự theo tên/giờ còn/số kỹ năng, gom hiển thị pill kỹ năng gọn (`<= 4` + `+N`), heatmap mật độ tuần + các badge trạng thái (`còn giờ`, `thiếu`, `hết`, `vượt`) có thể bấm để bật/tắt lọc trực tiếp tuần & nhân sự tương ứng, cùng sticky header cho bảng/ma trận 4 tuần.
- [frontend/src/dev-workspace/DevTasks.tsx](../../frontend/src/dev-workspace/DevTasks.tsx), [frontend/src/dev-workspace/dev-tasks.ts](../../frontend/src/dev-workspace/dev-tasks.ts) & [frontend/src/dev-workspace/DevAllocations.tsx](../../frontend/src/dev-workspace/DevAllocations.tsx): Tìm kiếm, lọc trạng thái, sắp xếp theo hạn, helper `formatDevTasksCountLabel` hiển thị rõ phạm vi trang (`Trang 1: 1–20 / 23 công việc`, khi lọc hiển thị `Khớp 2 trên trang 1 (1–20 / 23)` tránh hiểu nhầm `2 / 20`) và badge hạn cho DEV.
- [frontend/src/layout/app-shell.css](../../frontend/src/layout/app-shell.css): Ngăn thanh sidebar ẩn ở chế độ mobile/tablet (`<= 768px`) trượt đè hoặc nhận tiêu điểm ngoài màn hình khi thay đổi kích thước viewport.

---

## 5. Kết quả kiểm thử & xác minh trình duyệt

- **Hồi quy tự động (chạy sau mọi chỉnh sửa mã nguồn, CSS và test cuối cùng):**
  - `frontend`: `tsc -b && vite build`, `oxlint` (`0` cảnh báo / `0` lỗi trên `97` file), và `npm test` (**75/75** PASS, gồm test mới trong [portfolio-overview.test.mjs](../../frontend/test/portfolio-overview.test.mjs) cho `RISK_TREND_AXIS_TICKS` + `taskDeadlineBadge` và trong [dev-workspace.test.mjs](../../frontend/test/dev-workspace.test.mjs) cho `formatDevTasksCountLabel`).
  - `ai-service`: `unittest discover` (**15/15** PASS; `git diff e7a6230 -- ai-service/` trống).
  - `backend`: `nest build`, `oxlint` (`0` cảnh báo / `0` lỗi trên `184` file), `vitest` unit (**223/223** PASS), `vitest` E2E (**55/55** PASS). Tổng cộng **368/368 PASS** (`+4` test so với baseline `364/364` của Milestone `012`).
- **Kiểm thử luồng ghi & bảo mật trên dữ liệu kiểm thử riêng (đã sao lưu & khôi phục sạch sau kiểm thử):**
  - Toàn bộ luồng ghi **HR** (tạo Employee, tạo Skill, gắn Skill, cập nhật 4 tuần `W0..W+3`), **PM** (tạo Project/Sprint/Task, sửa Task, giao việc DEV, đổi trạng thái & kéo thả Kanban, chạy AI Risk `91,16%`, Recommendation + What-if + `REJECT`, Optimization + What-if + `ACCEPT` tách riêng bước `Apply Allocation` 8 giờ), và **DEV → PM** (cập nhật Task + reload + xem Allocation nhiều tuần + PM nhận trạng thái `Cần đánh giá lại` `TASK_INPUT_CHANGED`) đều PASS qua trình duyệt thực tế (`0` lỗi console, `0` HTTP `>= 500`).
  - Xác minh kiểm soát bảo mật & đồng thời: cách ly Cross-PM (`403`/`404`), chặn HR/DEV trái quyền (`403`), chặn DEV sửa Task người khác (`403`/`404`), chặn Origin sai/phiên chưa đăng nhập/sau logout (`401`/`403`), bắt stale revision (`409`) cho HR Availability & Task, chặn Apply vượt quỹ giờ (`409`), What-if và ACCEPT không làm biến đổi `project_allocations` trước khi Apply.
- **Browser Visual & Responsive Review trên 16 màn hình tại 5 độ phân giải (`1920×1080`, `1440×900`, `1366×768`, `768×900`, `390×844`):**
  - Đã kiểm tra Login, PM Portfolio, Project Workspace, Task Table, Kanban, AI Risk, XAI, Risk History (trục `0%`/`50%`/`100%`, phím `Enter` mở Drawer XAI), Optimization, What-if, Decision History, HR Workspace, Multi-week Planning & Ma trận 4 tuần, DEV Dashboard, Personal Tasks (`Khớp 2 trên trang 1 (1–20 / 23)`), Personal Allocations, và xác minh sửa lỗi wrap nút `+ Tạo Sprint` ở `390×844` với `0` lỗi console, `0` HTTP `>= 500`, `0` tràn ngang (`html`/`body` `<= viewport.width`).
  - Ảnh bằng chứng trình duyệt lưu cục bộ ngoài Git trong thư mục session screenshots (`80b764aa...`, `254d8b76...`).

---

## 6. Giới hạn, Hướng dẫn cài đặt & Đăng nhập trải nghiệm

- **Giới hạn hiện tại (bắt buộc giữ nguyên phạm vi):**
  - **AI Risk (`PROPOSED DEMO`):** Mô hình vẫn chạy `synthetic-logreg-v1` (ước lượng tín hiệu Task mở đến hạn `D+1–D+7` trên dữ liệu tổng hợp), **chưa được huấn luyện hoặc kiểm chứng trên dữ liệu doanh nghiệp thật**; dự báo bàn giao toàn dự án (`AC-US-01-01`) vẫn **OPEN** theo Constitution IX/XIII và chưa đưa lên môi trường production.
  - **Ngưỡng phân loại rủi ro (`TBD-02`):** Biểu đồ xu hướng Risk giữ đúng trục chuẩn `0% / 50% / 100%` của Milestone `011`; chưa áp dụng phân tầng ngưỡng rủi ro (`P1/deferred`).
  - **Phạm vi bộ lọc DEV:** Bộ lọc từ khóa và trạng thái ở màn `DEV Công việc của tôi` hiện hoạt động trên **trang dữ liệu đang được tải** (`20` công việc mỗi trang theo phân trang API `GET /api/auth/me/tasks`); chuyển sang trang kế tiếp để lọc phần dữ liệu còn lại.
  - Không thay đổi nghiệp vụ backend, AI model, Auth/RBAC hoặc database schema.
- **Hướng dẫn cài đặt, tạo tài khoản & nạp dữ liệu showcase trên máy khác:**
  1. Cài đặt dependency: `cd backend && npm ci --engine-strict && npm run build`, `cd frontend && npm ci --engine-strict`, và tạo venv Python 3.12 trong `ai-service/` cài từ [ai-service/requirements.txt](../../ai-service/requirements.txt).
  2. Khởi tạo schema `rms_ai_showcase_008_*` trên MariaDB loopback theo [product-walkthrough.md](product-walkthrough.md) và tạo tệp cấu hình local ngoài Git dựa theo [backend/.env.example](../../backend/.env.example) (bổ sung `SHOWCASE_PM_PASSWORD`, `SHOWCASE_OTHER_PM_PASSWORD`, `SHOWCASE_HR_PASSWORD`, `SHOWCASE_DEV_PASSWORD`).
  3. Chạy TypeORM migration (`11` migration) + `node --env-file=... dist/database/seed-showcase.js --schema ...`, khởi động FastAPI (`uvicorn`) và NestJS (`dist/main.js`), rồi chạy `node scripts/showcase/seed-enterprise.mjs --env-file ...` để cấp các tài khoản showcase qua `AccountOperations.issue` và nạp idempotent toàn bộ bộ dữ liệu Enterprise (xem chi tiết tại [scripts/showcase/README.md](../../scripts/showcase/README.md)).
- **Đăng nhập trải nghiệm tại `http://127.0.0.1:5173/`:** Sử dụng danh sách email showcase (`pm@showcase.rms-ai.invalid`, `pm-other@showcase.rms-ai.invalid`, `pm-enterprise@showcase.rms-ai.invalid`, `pm-platform@showcase.rms-ai.invalid`, `hr@showcase.rms-ai.invalid`, `hr-ops@showcase.rms-ai.invalid`, `dev@showcase.rms-ai.invalid`, `dev-02`..`dev-24@showcase.rms-ai.invalid`) kết hợp với mật khẩu cấu hình trong tệp local `backend/.env.showcase.local` (tệp bị bỏ qua bởi Git).

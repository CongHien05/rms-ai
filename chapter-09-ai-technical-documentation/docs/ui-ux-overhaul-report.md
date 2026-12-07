# RMS-AI — Báo cáo Cải tổ Giao diện & Trải nghiệm Người dùng (Frontend UI/UX Overhaul)

## 1. Thông tin tổng quan

- **Nhánh và commit nền**: `main` · `e7a623051e105c58b0ce1ebcca58428c332d11b2` (Milestone **012 — Multi-week Resource Planning**).
- **Trạng thái nghiệm thu tài liệu**: **Chờ người phụ trách / Technical Lead review** (không tự đánh dấu phê duyệt; chỉ thay đổi mã nguồn tầng `frontend/` và tài liệu liên quan).
- **Mục tiêu**: Nâng cấp toàn bộ giao diện `frontend/` (React 19, TypeScript, Vite) lên chuẩn Enterprise SaaS (tối giản kiểu Linear kết hợp hệ thống quản trị công việc hiện đại), sửa triệt để các lỗi bố cục/hiển thị thực tế, đồng bộ hệ thống Design Tokens và UI Primitives, đồng thời **bảo toàn toàn bộ nghiệp vụ, hợp đồng API `CONFIRMED`, phạm vi Auth/RBAC, đường dẫn hash routing (`#overview`, `#projects`, `#project/:id`, `#prototype`), dữ liệu thật trên Backend/MySQL/FastAPI và toàn bộ ca kiểm thử hiện hành**.
- **Tham chiếu liên quan**: [README hệ thống](../../README.md) · [Chỉ mục tiến độ](../../COURSE_PROGRESS.md) · [Hướng dẫn khởi động](product-walkthrough.md) · [Release notes 012](milestone-012-release-notes.md) · [Chapter 4](../../chapter-04-ai-for-product-design/README.md).

---

## 2. Phát hiện từ Audit giao diện trước cải tổ (Before)

Quá trình rà soát toàn bộ `frontend/src/` và kiểm thử trực tiếp trên trình duyệt (`1366×768` desktop và `390×844` mobile) đã ghi nhận các vấn đề chính sau:

1. **Lỗi Console & Dữ liệu hiển thị**:
   - `ProjectRiskHistory.tsx` phát sinh cảnh báo React trùng `key` (`0`) giữa nhóm lưới trục Y và nhóm đoạn xu hướng khi hiển thị biểu đồ.
   - Khi chuyển rời tab `Rủi ro AI` rồi quay lại, phần giải thích đóng góp `XAI` bị mất vì endpoint danh sách lịch sử không kèm `explanation` đầy đủ và UI chưa tự tải chi tiết bản ghi `/:assessmentId`.
   - Liên kết từ `#overview` vào chi tiết dự án điều hướng thẳng sang tab `risk` thay vì `overview` theo luồng rõ ràng.
2. **Lỗi Shell & Điều hướng**:
   - Thông báo `forbidden` toàn cục chèn phía trên khiến `.app-sidebar` (`height: 100dvh`) bị đẩy vượt khung nhìn, làm nút đăng xuất ở cuối thanh bên bị cắt trên màn hình ngắn.
   - Thanh bên `DEV` dùng trùng biểu tượng giữa các mục điều hướng; nhãn nhóm `WORKSPACE` chưa thống nhất tiếng Việt; màn hình nhỏ thiếu ngăn kéo điều hướng trượt.
3. **Lỗi Bố cục, Responsive & Thao tác (`1366×768` và `390×844`)**:
   - Thẻ tóm tắt 4 tuần của HR (`.resource-planning__weeks`) rớt hàng `3+1` ở `1366×768` và tràn ngang ở `390×844` (đến ~1108 px ở bản trước).
   - Ô bảng trong `Sprint & Task` và `Nhân sự` bọc chữ khó đọc (`Sửa`, `Cập / nhật`, `3,5 giờ`, `Đã phân / bổ`).
   - Form chỉnh sửa nhân sự HR mở inline ở phía trên bảng khiến người dùng phải cuộn lên mới thấy; khu vực `What-if` / `Quyết định` / `Áp dụng` thiếu stepper trực quan dẫn hướng quy trình PM.
   - Khu vực `DEV` bị rớt `4+1` ở dải KPI công việc; màn hình `Đăng nhập` thiếu thẻ thông tin giá trị sản phẩm và nút ẩn/hiện mật khẩu.

---

## 3. Hệ thống Design Tokens & Thư viện UI tái sử dụng (`PROPOSED UI`)

Đã chuẩn hóa tầng giao diện tại `frontend/index.html` (nạp font `Inter` và tiêu đề chuẩn tiếng Việt) cùng bộ CSS và thư viện component dùng chung:

- **Design Tokens (`frontend/src/styles/tokens.css`, `base.css`, `components.css`)**:
  - Bảng màu Enterprise Indigo (`--color-primary: #4f46e5`, nền phụ `--color-bg: #f8fafc`, bề mặt `--color-surface: #ffffff`, thanh bên tối `--color-sidebar: #0f172a`).
  - Thang màu ngữ nghĩa (`success`, `warning`, `danger`, `info`), typography `tabular-nums` cho giờ/tỷ lệ/số lượng Task, khoảng cách `--space-1`..`--space-8`, bo góc `--radius-sm`..`--radius-full`, đổ bóng `--shadow-xs`..`--shadow-lg`.
  - Hỗ trợ focus ring dễ quan sát (`:focus-visible`) và bảng dữ liệu chuyển thẻ trên màn hình nhỏ.
- **Thư viện Primitives (`frontend/src/components/ui/`)**:
  - `Icon.tsx`: Export `Icon`, `BrandMark`, `IconName` với bộ icon SVG thống nhất cho điều hướng, dự án, AI Risk, XAI, Kanban, lịch tuần, drawer/modal (giữ re-export tương thích tại `frontend/src/layout/Icon.tsx`).
  - `Button.tsx`: `Button`, `IconButton` với các biến thể `primary`, `secondary`, `ghost`, `quiet`, `danger`, `danger-solid` và trạng thái `loading`/`disabled`.
  - `FormControls.tsx`: `Field`, `Input`, `Select`, `SearchInput`, `DatePicker`.
  - `Badge.tsx`, `Avatar.tsx`, `Card.tsx`: `Badge`, `StatusBadge`, `Avatar`, `AvatarGroup`, `Card`, `CardHeader`, `CardBody`, `KpiCard`.
  - `Feedback.tsx`, `Overlays.tsx`, `DataDisplay.tsx`: `ProgressBar`, `Skeleton`, `EmptyState`, `ErrorState`, `Tooltip`, `Modal`, `ConfirmDialog`, `Drawer` (ngăn trượt phải), `Dropdown`, `DataTable`, `Tabs`, `Breadcrumb`.
  - `Toast.tsx`, `useToast.ts`: `ToastProvider` và `useToast` thông báo trạng thái lưu/cập nhật không chặn thao tác.

---

## 4. Kiến trúc màn hình & Trải nghiệm theo vai trò

Toàn bộ bố cục dưới đây là **PROPOSED UI** tiêu thụ dữ liệu từ hợp đồng API **CONFIRMED** của Backend và FastAPI; các nhãn và ràng buộc nghiệp vụ giữ nguyên **CONFIRMED** / **PROPOSED DEMO** / **TBD**:

1. **Shell ứng dụng (`AppShell.tsx`, `app-shell.css`) & Đăng nhập (`LoginView.tsx`, `login.css`)**:
   - Shell dùng dark slate sidebar thu gọn được (`data-collapsed`), breadcrumb ngữ cảnh ở topbar, pill nhận diện vai trò (`PM`, `HR`, `DEV`), chân trang phiên gọn và drawer trượt cho mobile (`<= 768px`).
   - Màn `Đăng nhập` dạng split-screen với nền lưới chấm kiến trúc (`.auth-identity::after`) giới thiệu năng lực hệ thống (AI Risk & XAI, Hoạch định đa tuần, What-if độc lập) và thẻ biểu mẫu có nút ẩn/hiện mật khẩu, thông báo lỗi rõ ràng khi 401/429. Không thêm chức năng giả ngoài phạm vi (`Quên mật khẩu`, `Đăng ký`, OAuth).
2. **Không gian PM (`PortfolioOverview.tsx`, `ProjectsView.tsx`, `ProjectDetailView.tsx`)**:
   - **Tổng quan điều hành PM (`#overview`)**: 4 KPI card ngang (`Dự án đang quản lý`, `Tổng công việc`, `Tiến độ danh mục`, `Dự án cần chú ý Risk`), biểu đồ Donut SVG tương tác `Phân bố trạng thái công việc` (hover giữa lát cắt SVG và chú giải đồng bộ cập nhật chỉ số trung tâm cho `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` từ `portfolioOverviewData.ts`), thẻ `Tình trạng đánh giá Risk` giữ nguyên cảnh báo **PROPOSED DEMO · synthetic** với viền nhấn ngữ nghĩa, và bảng chỉ số danh mục có nút mở chi tiết dự án hoặc đánh giá Risk nhanh.
   - **Danh sách dự án (`#projects`) & Bản minh họa (`#prototype`)**: Chuyển đổi chế độ `Bảng` / `Thẻ`, tìm kiếm tiếng Việt có dấu/không dấu, lọc độ mới Risk, sắp xếp, modal `Tạo dự án mới` và lối vào riêng `#prototype` (`RolePreview`, `OperationsOverview`, `ProjectRiskOverview`, `ProjectRiskDetail`, `ResourceRecommendationView`, `WhatIfSimulationView`, `WhatIfSimulationPanels`) cũng được đồng bộ bằng `<Card>`, `<Button>`, `<Badge>`, `<StatusBadge>`, `<BrandMark>`.
   - **Chi tiết dự án (`#project/:id`, 6 tab)**:
     - `Tổng quan dự án`: Tóm tắt tiến độ Sprint đang chọn và đường dẫn sang `Rủi ro AI` / `Nguồn lực`.
     - `Sprint & Task` (`SprintTasksWorkspace.tsx`, `TaskDetailDrawer.tsx`, `TaskAssignmentForm.tsx`): 4 KPI Sprint, cảnh báo công việc bị chặn, lọc trạng thái/người phụ trách, chuyển đổi `Bảng` và `Kanban` 4 cột (`TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` với viền màu trạng thái trên đỉnh cột, huy hiệu đếm và thẻ nâng tương tác), phân công nhanh và ngăn chi tiết `Drawer` cập nhật trạng thái, hạn hoàn thành, giờ ước tính, người phụ trách.
     - `Rủi ro AI` (`ProjectRiskAssessment.tsx`, `ProjectRiskHistory.tsx`): Giữ nguyên phạm vi **PROPOSED DEMO · synthetic** của mô hình `synthetic-logreg-v1` (ước lượng rủi ro có ít nhất một Task mở đến hạn `D+1–D+7` chưa hoàn tất — không tự chế ngưỡng thấp/trung/cao hay gán thành xác suất bàn giao toàn dự án), vòng tròn xác suất, biểu đồ phân kỳ `XAI` (chủ động nạp chi tiết `/:assessmentId` để không mất XAI khi đổi tab, làm nổi bật yếu tố chính bằng badge `Tác động nổi bật`), biểu đồ xu hướng SVG có vùng tô chuyển sắc (`<polygon className="risk-trend-area">` khi có từ 2 điểm hợp lệ trở lên, lưới nét đứt và đã sửa lỗi trùng React key) cùng drawer `Chi tiết` + so sánh 2 lượt cùng model.
     - `Nguồn lực`, `What-if và quyết định`, `Lịch sử` (`WeekSelectorBar.tsx`, `ProjectResourceRecommendations.tsx`, `ProjectResourceOptimization.tsx`, `ProjectWhatIfSimulation.tsx`, `ProjectDecisionControls.tsx`, `ProjectAllocationControls.tsx`, `ProjectDecisionHistory.tsx`, `ProjectAllocationHistory.tsx`): Stepper 4 bước (`Đề xuất/Tối ưu` → `What-if` → `ACCEPT/REJECT` → `Apply`), giữ ranh giới nghiêm ngặt giữa Mô phỏng giả định, Quyết định ký số `ACCEPT`/`REJECT` và `Apply` phân bổ (kèm `ConfirmDialog`).
3. **Không gian HR (`HrWorkspaceViews.tsx`, `EmployeesView.tsx`, `ResourcePlanningSummary.tsx`, `HrMaintenanceForms.tsx`, `HrReadStatus.tsx`)**:
   - **Tổng quan nguồn lực**: 4 KPI card (tổng nhân sự, giờ khai báo tuần hiện tại, số người thiếu khai báo, tổng kỹ năng) và lối tắt vào `Hoạch định nhân sự`, `Danh mục kỹ năng`.
   - **Nhân sự & Kế hoạch nguồn lực**: 4 thẻ tổng hợp `W0..W+3` xếp đều 1 hàng ngang trên desktop (`1366×768`) với ngày tuần 1 dòng và lưới trạng thái `2×2` cân đối; thanh công cụ gộp gọn **1 hàng bộ lọc + chuyển chế độ** (`Tuần đang chọn` ↔ `Ma trận 4 tuần`) kèm dải ngữ cảnh tuần chứa lịch chọn Thứ Hai ngay phía dưới giúp bảng nhân sự hiện rõ phía trên nếp gấp `768px`, phân trang (`Pagination`), và `Drawer` bên phải cập nhật giờ khai báo exact + gắn/lọc kỹ năng chưa gắn.
   - **Danh mục kỹ năng**: Tìm kiếm, lưới kỹ năng, thêm kỹ năng mới.
4. **Không gian DEV (`DevWorkspaceViews.tsx`, `DevTasks.tsx`, `DevAllocations.tsx`)**:
   - **Tổng quan cá nhân**: Hồ sơ nhân sự liên kết (`Avatar`, vai trò, số kỹ năng), thẻ `Kỹ năng cá nhân`, thẻ `Quỹ giờ cá nhân theo tuần` (hiển thị giờ khai báo, đã phân bổ thực tế, còn lại kèm thanh tiến độ) và dải 5 KPI công việc gọn 1 hàng ngang trên `1366×768`.
   - **Công việc**: Chuyển `Danh sách` (thẻ viền trái theo trạng thái) / `Kanban` 4 cột đồng bộ, cập nhật trạng thái trực tiếp theo ma trận chuyển trạng thái hợp lệ đã duyệt (lưu qua `PATCH /api/auth/me/tasks/:id/status` với `expectedRevision`).
   - **Phân bổ của tôi** & **Kỹ năng**: Chọn nhanh tuần kế hoạch (`WeekSelectorBar`) hoặc nhập Thứ Hai bất kỳ để xem quỹ giờ và bảng phân bổ đã Apply theo tuần (chỉ xem).

---

## 5. Danh sách file đã sửa và tạo mới

Chỉ thay đổi trong `frontend/` và tài liệu chapter; không chỉnh sửa `backend/`, `ai-service/`, schema database hay hợp đồng API.

### 5.1. Tạo mới (`frontend/`)
- `frontend/src/styles/tokens.css`, `frontend/src/styles/base.css`, `frontend/src/styles/components.css`
- `frontend/src/components/ui/index.ts`, `Icon.tsx`, `Button.tsx`, `FormControls.tsx`, `Badge.tsx`, `Avatar.tsx`, `Card.tsx`, `Feedback.tsx`, `Overlays.tsx`, `DataDisplay.tsx`, `Toast.tsx`, `useToast.ts`
- `frontend/src/projects/portfolioOverviewData.ts`
- `frontend/src/projects/SprintTasksWorkspace.tsx`
- `frontend/src/projects/TaskDetailDrawer.tsx`
- `frontend/src/projects/WeekSelectorBar.tsx`
- `frontend/test/portfolio-overview.test.mjs`

### 5.2. Chỉnh sửa (`frontend/`)
- `frontend/index.html`, `frontend/package.json`, `frontend/src/index.css`, `frontend/src/App.css`, `frontend/src/App.tsx`
- `frontend/src/auth/LoginView.tsx`, `frontend/src/auth/login.css`
- `frontend/src/layout/AppShell.tsx`, `frontend/src/layout/Icon.tsx`, `frontend/src/layout/PageHeading.tsx`, `frontend/src/layout/Pagination.tsx`, `frontend/src/layout/app-shell.css`
- `frontend/src/projects/PortfolioOverview.tsx`, `frontend/src/projects/ProjectsView.tsx`, `frontend/src/projects/ProjectDetailView.tsx`, `frontend/src/projects/TaskAssignmentForm.tsx`, `frontend/src/projects/ProjectRiskAssessment.tsx`, `frontend/src/projects/ProjectRiskHistory.tsx`, `frontend/src/projects/ProjectResourceRecommendations.tsx`, `frontend/src/projects/ProjectResourceOptimization.tsx`, `frontend/src/projects/ProjectWhatIfSimulation.tsx`, `frontend/src/projects/ProjectDecisionControls.tsx`, `frontend/src/projects/ProjectAllocationControls.tsx`, `frontend/src/projects/ProjectDecisionHistory.tsx`, `frontend/src/projects/ProjectAllocationHistory.tsx`, `frontend/src/projects/projects.css`, `frontend/src/projects/project-detail.css`, `frontend/src/projects/project-workspace.css`, `frontend/src/projects/risk-intelligence.css`
- `frontend/src/employees/EmployeesView.tsx`, `frontend/src/employees/ResourcePlanningSummary.tsx`, `frontend/src/employees/employees.css`
- `frontend/src/hr-workspace/HrWorkspaceViews.tsx`, `frontend/src/hr-workspace/HrMaintenanceForms.tsx`, `frontend/src/hr-workspace/HrReadStatus.tsx`, `frontend/src/hr-workspace/hr-maintenance.css`
- `frontend/src/dev-workspace/DevWorkspaceViews.tsx`, `frontend/src/dev-workspace/DevTasks.tsx`, `frontend/src/dev-workspace/DevAllocations.tsx`, `frontend/src/dev-workspace/dev-allocations.css`
- `frontend/src/operations-overview/OperationsOverview.tsx`, `frontend/src/project-risk/ProjectRiskOverview.tsx`, `frontend/src/project-risk/ProjectRiskDetail.tsx`, `frontend/src/resource-recommendation/ResourceRecommendationView.tsx`, `frontend/src/resource-recommendation/WhatIfSimulationView.tsx`, `frontend/src/resource-recommendation/WhatIfSimulationPanels.tsx`, `frontend/src/role-preview/RolePreview.tsx`

### 5.3. Tài liệu và chỉ mục
- [Báo cáo UI/UX Overhaul (file này)](ui-ux-overhaul-report.md)
- [Chapter 4 — Cập nhật Post-012](../../chapter-04-ai-for-product-design/README.md)
- [Chapter 9 — Bàn giao UI/UX Overhaul](../../chapter-09-ai-technical-documentation/README.md)
- [Chỉ mục tiến độ toàn đồ án](../../COURSE_PROGRESS.md)

---

## 6. Kết quả kiểm thử tự động & Browser E2E thực tế

### 6.1. Kiểm thử tự động sau lần chỉnh sửa cuối (`366/366` test đạt)

| Hạng mục | Lệnh chạy thực tế | Kết quả xác minh |
| --- | --- | --- |
| Frontend Build | `npm run build` (`tsc -b && vite build`) | **PASS** (99 module, `632ms`, `0` lỗi TypeScript/Vite) |
| Frontend Lint | `npm run lint` (`oxlint`) | **PASS** (`0` warning, `0` error trên 96 file) |
| Frontend Unit Tests | `npm test` (`node --test ...`) | **73/73 PASS** (71 ca baseline 012 + 2 ca mới ở `portfolio-overview.test.mjs`) |
| Backend Lint | `npm run lint` (`oxlint src/ test/`) | **PASS** (`0` warning, `0` error trên 184 file) |
| Backend Unit Tests | `node node_modules/vitest/vitest.mjs run --maxWorkers=3` | **223/223 PASS** (26 test file) |
| Backend HTTP E2E | `node node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts --maxWorkers=3` | **55/55 PASS** (12 test file) |
| AI Service Tests | `.venv/Scripts/python.exe -B -m unittest discover -v` | **15/15 PASS** |

### 6.2. Kiểm thử Browser E2E trên stack thật (`http://127.0.0.1:5173`)

Môi trường chạy thực tế gồm MariaDB `10.4.32` cô lập trên `127.0.0.1:3307` (schema `rms_ai_showcase_008_local` đã áp dụng đủ 11 migration và seed showcase), NestJS Backend (`http://127.0.0.1:3000`) và FastAPI AI Service (`http://127.0.0.1:8001`):

1. **Đăng nhập & Shell (`1366×768`)**: Kiểm tra split-screen với nền chấm kiến trúc, placeholder `name@company.com`, toggle ẩn/hiện mật khẩu, từ chối sai mật khẩu (`HTTP 401` kèm thông báo lỗi rõ), zero tràn ngang (`html`/`body` `1366px`), `0` console error và `0` HTTP 5xx.
2. **Không gian PM (`pm@showcase.rms-ai.invalid`) & Tuyến `#prototype`**:
   - `#overview`: 4 KPI (`6` dự án, `18` công việc, `27,78%` tiến độ, `3` dự án cần chú ý Risk trước lượt đánh giá hoặc `2` chưa đánh giá sau khi đã chấm `Hệ thống cổng thanh toán`), biểu đồ Donut tương tác cập nhật động trung tâm khi hover chú giải (`18 / Task` ↔ `5 / Hoàn thành · 28%` / `4 / Đang làm · 22%`), các chip sức khỏe Risk theo ngữ nghĩa (`230.09 × 49px`), 3 thẻ `.workspace-shortcut-card` (`324.78 × 135.5px`), bảng 6 dự án, kiểm responsive `1920/1440/1366/1024/768/390px` và drawer mobile `390×844`.
   - `#projects` & `#prototype`: thanh công cụ lọc 1 hàng (`70.5px` ở `1366×768`, cả `SearchInput`, `Lọc theo độ mới Risk` `198×38px`, `Sắp xếp` `165×38px` không xuống dòng), chuyển `Bảng`/`Thẻ`, kiểm `OperationsOverview` và `ProjectRiskOverview` trên tuyến `#prototype` hiển thị sạch bằng `<Card>`/`<Button>`/`<Badge>` với `0` console error và `0` phần tử `.panel` cũ.
   - `#project/:id`: `Tổng quan dự án` hiển thị 5 bước `.overview-flow-steps` trên 1 hàng; `Sprint & Task` thanh công cụ 2 tầng (`sprint-toolbar__header` `65.5px` + `sprint-toolbar__filters` `59px`, kiểm nút `Xóa lọc`, `Bảng`/`Kanban` 4 cột); `Rủi ro AI` (chấm điểm thật `98%` → `99,09%` từ FastAPI `synthetic-logreg-v1`, biểu đồ XAI giữ nguyên khi chuyển tab và hiển thị `2` badge `Tác động nổi bật`, `RiskTrend` render `<polygon class="risk-trend-area">` trên `2` điểm hợp lệ, DOM chỉ có đúng `1` tab `[aria-selected="true"]` ở topbar và sidebar); `Nguồn lực` (`.week-selector-bar` xếp chip tuần và DatePicker trên 1 hàng `64.5px`) → `What-if` (cột `Thay đổi` tô màu ngữ nghĩa `-4 giờ` xanh lá / `-4 giờ` xanh dương) → `ACCEPT` → `Apply` (`POST .../apply` → `201`) → `Lịch sử` (dải `.timeline-list` có thanh dọc + dot marker + `.timeline-item__chevron` + 4 UUID `.mono-id`), phân công `Xác minh callback cổng thanh toán` bền vững sau reload.
3. **Không gian HR (`hr@showcase.rms-ai.invalid`)**:
   - `Tổng quan nguồn lực`: `12` nhân sự, `141` giờ khai báo tuần `30/11/2026`, `1` thiếu khai báo, `10` kỹ năng (và phản ánh `8 giờ` đã phân bổ / tỷ lệ `5,67%` sau khi PM Apply).
   - `Nhân sự`: 4 thẻ tóm tắt `W0..W+3` xếp đều 1 hàng (`248.09 × 369.11px`), ngày W0 1 dòng (`17.55px` đồng nhất), lưới 4 badge trạng thái `2×2` cân đối, thanh công cụ 1 hàng ngang gọn (`66.5px`, gồm ô tìm kiếm `268px`, 2 bộ lọc và chuyển chế độ `Tuần đang chọn | Ma trận 4 tuần`) + dải tuần inline bên dưới (`60px`) giúp hàng nhân sự đầu tiên (`Bùi Khánh Chi`, `y = 731.11px`) hiện ngay phía trên nếp gấp `768px`, bảng `Tuần đang chọn` vừa khung (`1038.38px <= 1038.38px`), phân trang `Trang 1 / 2` ↔ `Trang 2 / 2`, `Ma trận 4 tuần`, `Drawer` sửa giờ `Trần Gia Huy` W+1 (`14 -> 16` giờ, bền vững sau reload, loại trừ 3 kỹ năng đã gắn), tìm kiếm `Kỹ năng`, responsive `768×1024` và `390×844` với `0` console error / `0` HTTP 5xx.
4. **Không gian DEV (`dev@showcase.rms-ai.invalid`)**:
   - `Tổng quan cá nhân`: hai thẻ hồ sơ (`Nguyễn Minh Anh`) và `Kỹ năng cá nhân` cân bằng chiều cao tuyệt đối (`512.19 × 131.19px`), 4 pill kỹ năng xếp gọn trên 1 hàng (`470.19px`), quỹ giờ tuần (kiểm cả tuần `30/11/2026` có `24 giờ / 8 giờ / 16 giờ` và tuần `07/12/2026`) và dải 5 KPI công việc thẳng 1 hàng ngang (`Tổng số 1`, `Chưa làm 0`, `Đang làm 1`, `Bị chặn 0`, `Hoàn thành 0`).
   - `Phân bổ của tôi`: đối chiếu chính xác `8 giờ` dự án `Hệ thống cổng thanh toán` (`Thanh toán`, tuần `30/11/2026`) và chuyển tuần `Tuần +1` / `Tuần này`.
   - `Kỹ năng` & `Công việc`: kiểm `Danh sách` (`.dev-task-card[data-status="IN_PROGRESS"]` viền nhấn xanh) và `Kanban` 4 cột đồng bộ, chuyển trạng thái `Xác minh callback cổng thanh toán` (`Đang làm` → `Bị chặn`, `PATCH 200`, reload giữ `Bị chặn`, rồi trả lại `Đang làm`, `PATCH 200`), mobile `390×844` drawer hoạt động, `0` console error / `0` HTTP 5xx.

### 6.3. Ảnh đối chiếu Before / After (lưu cục bộ ngoài Git)
- Before (`1366×768`):
  - `.local/ui-overhaul/before/01-login.png`
  - `.local/ui-overhaul/before/02-pm-before.png`
  - `.local/ui-overhaul/before/03-hr-employees.png`
  - `.local/ui-overhaul/before/04-dev-overview.png`
- After (chụp ở trạng thái settled sau các đợt nâng cấp cuối, `1366×768`):
  - `.local/ui-overhaul/after/01-login.png`
  - `.local/ui-overhaul/after/02-pm-overview.png`
  - `.local/ui-overhaul/after/02-pm-risk.png`
  - `.local/ui-overhaul/after/02-pm-history.png`
  - `.local/ui-overhaul/after/03-hr-employees.png`
  - `.local/ui-overhaul/after/04-dev-workspace.png`

---

## 7. Giới hạn bảo toàn và điểm lưu ý kỹ thuật

1. **Giới hạn nghiệp vụ & AI (giữ nguyên từ baseline 012)**:
   - Mô hình AI Risk (`synthetic-logreg-v1`) thuộc phạm vi **PROPOSED DEMO**, chỉ ước lượng tín hiệu Task mở đến hạn `D+1–D+7` bằng dữ liệu tổng hợp; chưa kiểm chứng hoặc hiệu chuẩn trên dữ liệu thật và chưa dự báo bàn giao toàn dự án (`AC-US-01-01` tiếp tục **OPEN**).
   - Bộ tối ưu chỉ chạy một tuần mỗi lượt; HR rename/unlink skill vẫn giữ **deferred**.
   - Các giả định trình bày thiết kế mới giữ nhãn **PROPOSED UI** tiêu thụ hợp đồng API hiện hành; không thêm chức năng ngoài scope.
2. **Lưu ý môi trường test trình duyệt**:
   - Backend áp dụng rate limit đăng nhập theo bộ nhớ (`LoginRateLimiter`), do đó khi kiểm thử nhiều vai trò liên tiếp trên cùng origin cần chờ hoặc thực hiện tuần tự trên một tab để tránh ghi đè cookie phiên hoặc chạm ngưỡng giới hạn.

---

## 8. Lệnh chạy lại nhanh trên môi trường local

Tham chiếu cấu hình chi tiết tại [product-walkthrough.md](product-walkthrough.md) và `backend/.env.example`:

```powershell
# 1. Build và kiểm tra Frontend / Backend / AI Service
cd d:\rms\rms-ai\frontend; npm run build; npm run lint; npm test
cd d:\rms\rms-ai\backend; npm run lint; node node_modules/vitest/vitest.mjs run --maxWorkers=3; node node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts --maxWorkers=3
cd d:\rms\rms-ai\ai-service; .\.venv\Scripts\python.exe -B -m unittest discover -v

# 2. Chạy stack demo local (sau khi khởi động MariaDB cô lập, chạy migration & seed showcase)
# Terminal AI Service (127.0.0.1:8001 — nạp RISK_SERVICE_TOKEN khớp với backend/.env.showcase.local)
$env:RISK_SERVICE_TOKEN = "<token-43-ky-tu-base64url>"
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8001
# Terminal Backend (127.0.0.1:3000)
node --env-file=".env.showcase.local" dist/main.js
# Terminal Frontend (127.0.0.1:5173)
$env:BACKEND_URL = "http://127.0.0.1:3000"; npx vite --host 127.0.0.1 --port 5173 --strictPort
```

# Chapter 4 — AI trong Thiết kế Sản phẩm

## Cải tổ UI/UX Frontend trên nền 012 (2026-12-06 — Chờ review)

- **Mục tiêu**: Nâng cấp giao diện `frontend/` lên chuẩn Enterprise SaaS, khắc phục các lỗi bố cục desktop (`1366×768`) và mobile (`390×844`), biểu đồ XAI/Risk history, drawer chỉnh sửa và sự nhất quán giữa các vai trò trên baseline Milestone `012` (`e7a623051e105c58b0ce1ebcca58428c332d11b2`).
- **Vai trò AI & Quyết định giữ nguyên**: AI hỗ trợ audit thực trạng UI qua trình duyệt thật, thiết kế hệ thống token CSS (`frontend/src/styles/`) và primitives (`frontend/src/components/ui/`), refactor toàn bộ màn hình Auth, PM, HR, DEV. Giữ nguyên phân tách **CONFIRMED** (API/dữ liệu thực), **PROPOSED UI** (thiết kế trình bày giao diện), **PROPOSED DEMO** (phạm vi `synthetic-logreg-v1` ở Risk AI) và **TBD** (quy tắc chưa chốt); không thay đổi `backend/`, `ai-service/`, DB schema hay Auth/RBAC.
- **Bằng chứng kiểm tra thực tế**: `frontend` `npm run build` PASS, `oxlint` `0` cảnh báo/lỗi, `npm test` đạt `73/73` (thêm 2 ca cho `portfolioOverviewData.ts`); `backend` `223/223` unit + `55/55` E2E + lint sạch; `ai-service` `15/15` unittest đạt; đã kiểm Browser E2E luồng thật qua NestJS/MariaDB/FastAPI cho cả Login, PM, HR, DEV và đối chiếu ảnh Before/After tại `.local/ui-overhaul/`.
- **Phần còn chờ review**: Cần người phụ trách / Technical Lead review nghiệm thu bản giao diện sau cải tổ và đối chiếu [Báo cáo chi tiết UI/UX Overhaul](../chapter-09-ai-technical-documentation/docs/ui-ux-overhaul-report.md).

## Milestone 008 — Giao diện quản trị nguồn lực

Người phụ trách đã review và yêu cầu Revision V3. SVG tham chiếu dẫn bố cục Sprint & Task gồm sidebar hai cấp, bốn chỉ số của Sprint, thanh tiến độ và bảng công việc. Codex dùng các trường API có thật khi áp dụng bố cục cho các màn hình còn lại. [Revision V3](../specs/008-professional-ui-ux/visual-revision-v3.md).

Technical Lead yêu cầu V4 tập trung vào vùng nhìn 1366×768. Codex tinh chỉnh hai màn Tổng quan, mẫu số của thanh đáp ứng và thứ tự hiển thị sau ACCEPT. Chờ duyệt ảnh V4. [Đối chiếu V4](../specs/008-professional-ui-ux/visual-refinement-v4.md).

Người phụ trách chốt hướng Enterprise Professional và Minimal SaaS. Codex dùng concept thị giác để triển khai shell chung, màn đăng nhập, danh sách dự án, Project Workspace sáu tab và màn HR/DEV. Bố cục **PROPOSED UI** dùng dữ liệu từ hợp đồng đã **CONFIRMED**. Risk giữ **PROPOSED DEMO** và phạm vi Task. Ngưỡng phân loại và dự báo bàn giao Project tiếp tục là **TBD**. [Đặc tả và truy vết](../specs/008-professional-ui-ux/spec.md) · [Kiểm chứng giao diện](../specs/008-professional-ui-ux/verification.md).

## Điều hướng MVP 007

PM mặc định mở Dự án thật. Bản minh họa có lối vào riêng và ghi rõ lựa chọn chỉ hiển thị trong phiên. Chrome kiểm đường Project, back/forward, reload và đối chiếu prototype bằng network/SQL. Giữ lịch sử wireframe và quyết định Human Design Review ở các mục phía dưới. [Kiểm chứng 007](../chapter-08-ai-software-testing/README.md#milestone-007--kiểm-chứng-gate-3).

## 1. Mục tiêu theo đề cương

Sử dụng AI để hỗ trợ xây dựng luồng người dùng, UI độ trung thực thấp, các trạng
thái giao diện và vòng lặp rà soát thiết kế có truy vết yêu cầu.

## 2. RMS-AI áp dụng chương này như thế nào

RMS-AI mô hình hóa trải nghiệm PM theo chuỗi Đánh giá rủi ro → Đề xuất nhân sự →
Mô phỏng giả định → Quyết định của PM. UI hiện tại là bản mẫu phục vụ rà soát,
không phải bằng chứng của công cụ dự báo AI, ghép nối nhân sự hay mô phỏng thật.

## 3. Tài liệu hiện có

- [Thiết kế không gian làm việc cho 3 vai trò RMS-AI](docs/three-role-workspace-ui-design.md)
- [Thiết kế UI mô phỏng giả định và quyết định của PM](docs/what-if-simulation-ui-design.md)
- [Thiết kế UI tổng quan vận hành](docs/operations-overview-ui-design.md)
- [Hồ sơ Human Design Review](docs/human-design-review.md)
- [Sổ quyết định Human Review](docs/human-review-decision-register.md)
- [Ma trận truy vết Human Review](docs/human-review-traceability.md)
- [Thiết kế UI đánh giá rủi ro dự án](../chapter-03-ai-for-requirements-product-analysis/docs/pm-risk-ui-design.md)
- [Thiết kế UI đề xuất nhân sự](../chapter-03-ai-for-requirements-product-analysis/docs/resource-recommendation-ui-design.md)
- [Prompt thiết kế mô phỏng giả định](prompts/generate-simulation-ui.prompt.md)
- [Hướng dẫn Chapter 4](GUIDELINE.md)
- [Bản mẫu Frontend](../frontend/README.md)

Hai tài liệu UI đầu tiên đã được tạo trước khi cấu trúc theo dõi theo chapter
được bổ sung và được giữ nguyên tại vị trí hiện có.

## 4. Tiến độ

- [x] Mô tả luồng và wireframe cho các bước chính của PM.
- [x] Ghi nhận các trạng thái rỗng, không hợp lệ, đang tải và thiếu dữ liệu quan trọng.
- [x] Truy vết các quyết định UI về PRD, User Stories và Acceptance Criteria.
- [x] Xây dựng bản mẫu Frontend theo phạm vi thiết kế hiện tại.
- [x] Bổ sung thiết kế và bản mẫu không gian làm việc PM, HR, DEV ở mức trình bày; xác
  thực và phân quyền kỹ thuật vẫn là TBD.
- [x] Hoàn tất rà soát của con người: 20 `GIAO DIỆN ĐỀ XUẤT` được Approved và
  12 câu hỏi `TBD` được chủ động giữ lại với lý do/phạm vi đã ghi.

Trạng thái Chapter 4: **Ready with retained TBDs**. Close-out này xác nhận sản
phẩm thiết kế và bằng chứng review, không xác nhận AI/ML, API, database,
Auth/RBAC, matching, simulation hoặc allocation production đã hoàn thành.

## 5. Bằng chứng quy trình có AI hỗ trợ

Prompt thiết kế có thể tái sử dụng, tài liệu thiết kế, vòng thiết kế lại để hiệu
chỉnh Frontend, lịch sử Git và ba hồ sơ Human Review là bằng chứng hiện có.
Final human approval cho năm lựa chọn cuối được ghi ngày 2026-11-03 dựa trên
báo cáo kỹ thuật. Screen-reader test chưa chạy và không được ghi PASS.

## 6. Việc tiếp theo

Chapter 5. Các TBD được giữ lại chỉ mở lại khi có căn cứ ở giai đoạn phù hợp;
không dùng close-out Chapter 4 để suy ra quy tắc nghiệp vụ hoặc chức năng
production.

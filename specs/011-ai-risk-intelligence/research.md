# Căn cứ thiết kế Gate 2 — Milestone 011

Phạm vi được xác nhận trong Decision Log D011-01–D011-06. Các phương án dưới đây cụ thể hóa brief để Technical Lead review. Bao gồm đối chiếu độc lập về snapshot, ghi đồng thời và danh mục trên baseline `1f532f3`. [Decision Log](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-milestone-011) · [Báo cáo Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-audit.md).

| Quyết định thiết kế Gate 2 | Lý do và phương án đã cân nhắc |
| --- | --- |
| D011-01 · Trend trong P0, dùng trang lịch sử đầu | Brief mới đưa trend lên P0. Tận dụng dữ liệu và tải hiện có, tránh endpoint trend riêng hoặc lọc theo thời gian khi advanced filters deferred. |
| D011-02 · Lưu bytes canonical và SHA-256 trong assessment | Gate 1 ưu tiên fingerprint-only, nhưng brief yêu cầu cả canonical snapshot. Giữ blob UTF-8 tối thiểu để đối chiếu chính xác bytes; không cần bảng từng Task hoặc snapshot trường nghiệp vụ thừa. Một giới hạn mỗi lượt và projection metadata giúp kiểm dung lượng, automatic retention deferred. |
| D011-03 · Tính freshness khi đọc và registry model theo release | `workflowRevision` thay đổi cả với assignee/giờ, và ngày VN có thể đổi dù Task giữ nguyên. Dùng canonical payload trên ngày gốc khi đối chiếu Task, kiểm ngày hiện hành tách riêng. Registry từ hợp đồng 004 + profile triển khai đã đối chiếu checksum, do FastAPI không phát digest/model discovery. Model chưa nhận diện vẫn giữ core hợp lệ; không tự kết luận tương thích. |
| D011-04 · Unique key trên assessment có commit | Bỏ request ledger, lease, cleanup và distributed lock. Tối đa một bản ghi cho cùng scope/key khi DB commit thành công; hai request in-flight có thể cùng suy luận. Scope cùng actor và Project, key tùy chọn để tương thích caller 010. Quy tắc retry ở hợp đồng API. |
| D011-05 · Aggregate theo tập hợp, một API cho workspace | Tổng quan `ProjectsView` V4 đã có live Project và navigation. Mở rộng bằng dữ liệu aggregate theo PM, giữ `GET /projects`, tab, shell và `#prototype`. Tính trạng thái latest ở mốc đọc, dùng truy vấn theo nhóm thay vì gọi từng Project. Bỏ Top 10 theo lý do và ngưỡng tier khỏi P0. |
| D011-06 · Tái dùng runner và fixture 010 | Dùng helper clone/Chrome và fixture synthetic trước/sau DEV, thêm trace bytes, race, replay và truy vấn danh mục. Bằng chứng 010 xác định baseline và kịch bản; AT của 011 phải được chạy riêng khi có ứng viên. |

### Căn cứ mã nguồn

- Risk đọc `status`/`dueDate` toàn Project, `RiskClient` đã có timeout 4 giây, kiểm response và bỏ XAI lỗi riêng. FastAPI xác định năm feature, ưu tiên missing deadline, giữ probability/model null cho unscored. [Risk service](../../backend/src/projects/project-risk.service.ts) · [Risk client](../../backend/src/projects/risk-client.ts) · [FastAPI inference](../../ai-service/risk.py) · [Hợp đồng 004](../004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md).
- `ProjectsService` hỗ trợ owner lookup có lock. `TaskWriterService` kiểm Account/Session và dùng `LOCK IN SHARE MODE` cho MariaDB. Cơ chế phân quyền và `no-store` dùng lại. [Projects service](../../backend/src/projects/projects.service.ts) · [Task writer](../../backend/src/tasks/task-writer.service.ts) · [Auth 002](../002-auth-rbac/contracts/auth-rbac-api.md).
- V4 có route tổng quan thật và prototype tách riêng; `pmAccountId` đã có index. Tái dùng navigation, table, panel, pagination và biểu diễn XAI có sẵn. [V4](../008-professional-ui-ux/visual-refinement-v4.md) · [Mở workspace](../../frontend/src/App.tsx) · [Migration owner](../../backend/src/database/migrations/1791240000000-add-auth-and-project-owner.ts).

### Các mặc định cần Technical Lead review

Một bảng và semantics replay gồm khả năng suy luận thừa khi hai request cùng key đang chạy. Giới hạn 10.000 Task/1 MiB request, 64 KiB upstream response và 8 KiB feature/XAI lưu; page 25/tối đa 100; registry cùng quy tắc freshness khi profile model chưa xác minh; FK `RESTRICT` và rollout additive. Giá trị đề xuất có phép thử, chưa có benchmark 011. [Data model](data-model.md) · [Risk API](contracts/risk-assessment-api.md) · [Portfolio API](contracts/portfolio-api.md).

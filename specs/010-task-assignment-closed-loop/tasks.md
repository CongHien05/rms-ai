# Tác vụ — Milestone 010 Task Assignment & Closed-loop Workflow

**18/18 P0 hoàn thành tại Gate 3.** Technical Lead đã duyệt Gate 2 và người phụ trách xác nhận triển khai. Các đường dẫn nêu phạm vi mã sẽ sửa. AT chi tiết nằm trong [checklist](checklists/acceptance.md). [Đặc tả](spec.md) · [Kế hoạch](plan.md).

## Pha 1 — Chuẩn bị và nền tảng

- [x] T010-01 [P0] Kiểm kê và khóa danh sách caller PM PATCH trong `frontend/src/projects/ProjectDetailView.tsx`, `frontend/test/`, `backend/test/`, caller showcase/rehearsal được dùng lại. Ghi baseline 343, artifact hash, tree và phiên bản. FR-005, FR-011, AT-010-13, AT-010-14.
- [x] T010-02 [P0] Chuẩn bị MariaDB clone 009 tách biệt, cấu hình và runner từ [Quickstart](quickstart.md), có snapshot/digest, cặp DEV đã liên kết, hai PM và account disabled. FR-002, FR-003, FR-007, FR-011, AT-010-03, AT-010-04, AT-010-05.
- [x] T010-03 [P0] Mở rộng `backend/src/tasks/task.entity.ts`, thêm migration và đăng ký tại `backend/src/database/database.config.ts` cho [`Task.assigneeEmployeeId` và `Task.workflowRevision`](data-model.md#task-và-các-quan-hệ). Dùng FK/index/default đúng contract. Chạy migration rehearsal, recovery và smoke seed 007/showcase 008/009 trên clone của T010-02. FR-001, FR-007, FR-011, AT-010-04.
- [x] T010-04 [P0] Tạo đường ghi chung trong `backend/src/tasks/` theo [transaction](plan.md#transaction-và-lock-ordering), giữ lock order và dùng cùng manager. Kiểm quyền dưới khóa, revision/CAS/no-op và rollback. Thay đường `save` Task cũ bằng cập nhật theo cột. Giữ quy tắc [`Task.status`, `Task.dueDate` và `Task.estimatedHours`](data-model.md#task-và-các-quan-hệ). FR-005, FR-006, FR-008, AT-010-07, AT-010-08, AT-010-09, AT-010-14.

## Pha 2 — Backend và đồng bộ contract

- [x] T010-05 [P0] [US-010-01] Cập nhật `backend/src/tasks/tasks.controller.ts`, `backend/src/tasks/tasks.service.ts` và DTO. GET/POST/PATCH PM giữ quyền và field cũ, trả assignee/revision. POST tạo revision 0, PATCH có `428` nếu thiếu revision sau kiểm scope. Đồng bộ `backend/test/app.e2e-spec.ts`, `backend/test/project-authorization.e2e-spec.ts`, `backend/src/tasks/tasks.service.spec.ts`, giữ assertion nghiệp vụ. FR-001, FR-004, FR-005, FR-011, AT-010-02, AT-010-04, AT-010-08, AT-010-13, AT-010-14.
- [x] T010-06 [P0] [US-010-01] Thêm candidates/assignment tại `backend/src/tasks/`. Dùng Employee/Account/ProjectAllocation đã commit, check tuần trước chờ và sau lock đến lúc commit, xử lý đổi/bỏ, DONE và no-op. FR-001, FR-002, FR-006, FR-008, AT-010-01, AT-010-03, AT-010-07, AT-010-09, AT-010-10, AT-010-11, AT-010-14.
- [x] T010-07 [P0] [US-010-02] Thêm route/service chỉ đọc `GET /auth/me/tasks` dưới `backend/src/auth/` hoặc module Tasks đăng ký cùng Auth policy. Scope Employee từ Principal, metadata/list/counts cùng snapshot. Giữ profile/Allocation của 009. FR-003, FR-008, AT-010-05, AT-010-10, AT-010-11.
- [x] T010-08 [P0] [US-010-02] Thêm route `PATCH /auth/me/tasks/:taskId/status`, gọi writer dùng chung. Chỉ nhận status/revision, kiểm đúng ma trận, quyền dưới khóa, không trả context ngoài phạm vi. FR-003, FR-004, FR-005, FR-006, AT-010-05, AT-010-06, AT-010-07, AT-010-14.

## Pha 3 — Giao diện và luồng Risk

- [x] T010-09 [P0] [US-010-01] Cập nhật `frontend/src/projects/ProjectDetailView.tsx` và test Task tại `frontend/test/`. Cả status và planning PATCH dùng revision, giữ null/omit, thêm người phụ trách, form candidate/assign/unassign và success/conflict/refresh. FR-001, FR-005, FR-010, AT-010-01, AT-010-08, AT-010-14, AT-010-16.
- [x] T010-10 [P0] [US-010-02] Hoàn thiện Công việc của tôi trong `frontend/src/dev-workspace/`, API decoder, counts và trạng thái UI V4, refresh 404/409, test `frontend/test/`. FR-003, FR-004, FR-010, AT-010-05, AT-010-06, AT-010-16.
- [x] T010-11 [P0] [US-010-03] Nối refresh Sprint và progress ở `frontend/src/projects/ProjectDetailView.tsx`, đánh dấu thời điểm/kết quả trước trong `ProjectRiskAssessment.tsx`, guard response đang chờ, kiểm `project-risk.service.ts` vẫn dùng snapshot mới và giữ FastAPI contract. FR-009, FR-010, AT-010-12, AT-010-15, AT-010-16.

## Pha 4 — Nghiệm thu và bàn giao

- [x] T010-12 [P0] Bổ sung ca unit + HTTP qua Vitest/Supertest trong `backend/src/tasks/`, `backend/test/` cho ownership, hai DEV, đầy đủ ma trận, validation, revision và errors. FR-001, FR-002, FR-003, FR-004, FR-006, AT-010-02, AT-010-03, AT-010-05, AT-010-06, AT-010-14.
- [x] T010-13 [P0] Chạy lock/revision/rollback và migration acceptance thật trên clone ở [Quickstart](quickstart.md). Chụp barriers cả hai thứ tự, week rollover, ABA, lỗi ghi, timeout, kết quả chưa rõ và Apply eligibility/replay. Lưu fingerprint quỹ và dữ liệu sau tranh khóa. FR-002, FR-005, FR-006, FR-007, FR-008, FR-011, AT-010-04, AT-010-07, AT-010-08, AT-010-09, AT-010-10, AT-010-11, AT-010-14.
- [x] T010-14 [P0] Chạy Chrome E2E HR/PM/DEV trên cùng Project và dịch vụ thật. Ghi snapshot, feature, probability, XAI, reload và lần đánh giá cũ, kiểm stale khi response đến trễ. FR-008, FR-009, FR-011, AT-010-11, AT-010-12, AT-010-15.
- [x] T010-15 [P0] Kiểm V4 1366×768 và 390 px của PM/DEV, trạng thái tải/rỗng/lỗi/xung đột/thành công, nút bấm và thao tác bàn phím, ảnh đã lọc. Giữ các luồng PM hiện có. FR-003, FR-009, FR-010, AT-010-05, AT-010-12, AT-010-16.
- [x] T010-16 [P0] Kiểm hợp đồng PM PATCH đồng bộ cùng ứng viên, đối chiếu caller inventory của T010-01, smoke rollout và điểm rollback. FR-005, FR-007, FR-011, AT-010-04, AT-010-13, AT-010-14.
- [x] T010-17 [P0] Full regression 343 baseline + ca mới, frontend/backend build/lint, AI checksums, `git diff --check`, link và so cùng tree. FR-007, FR-008, FR-011, AT-010-13.
- [x] T010-18 [P0] Gắn evidence AT vào `chapter-08-ai-software-testing/`, cập nhật `chapter-09-ai-technical-documentation/` và `COURSE_PROGRESS.md`. Chỉ xác nhận đóng AC-US-06-02/04 sau khi có bằng chứng. Ghi thời gian/giới hạn còn lại. FR-009, FR-010, FR-011, AT-010-12, AT-010-13, AT-010-16.

## Phụ thuộc và phạm vi hoãn

T010-01/02 trước T010-03/04. T010-05–08 phụ thuộc T010-03/04. T010-09 dùng T010-05/06, T010-10 dùng T010-07/08, T010-11 dùng PM workspace đã đồng bộ. T010-12/13 kiểm ứng viên Backend, T010-14/15 cần ứng viên tích hợp và rehearsal clone. T010-16/17 dùng đúng ứng viên đã test. T010-18 đứng sau toàn bộ bằng chứng. P1/P2 của audit gồm lọc mở rộng, lịch sử/multi-assignee, notification và giờ thực tế tiếp tục hoãn, không có task triển khai trong 010. [Gate 1 backlog](../../chapter-09-ai-technical-documentation/docs/milestone-010-task-assignment-audit.md#backlog-công-sức-và-rủi-ro).

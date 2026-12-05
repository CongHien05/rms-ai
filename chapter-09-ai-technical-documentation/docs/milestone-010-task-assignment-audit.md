# Milestone 010 — Task Assignment & Closed-loop Workflow — Gate 1

**GATE 1 READY — TASK ASSIGNMENT & CLOSED-LOOP WORKFLOW**

Ngày 05/12/2026. Codex rà soát yêu cầu, mã nguồn và bằng chứng chạy trên baseline 009, sau đó đề xuất phạm vi để Technical Lead duyệt ở Gate 2. Luồng mục tiêu là HR chuẩn bị nguồn lực → PM dùng Recommendation/Optimization và What-if → ACCEPT → Apply → PM phân công Task → DEV cập nhật tiến độ → PM chủ động đánh giá lại Risk.

## Baseline và khoảng trống yêu cầu

- **Git.** `HEAD`, `main`, `origin/main` và nhánh `main` trên GitHub cùng ở `3383bc3bb0f1a018d7b9e2ed909d51559b442565` khi bắt đầu audit. Tree `f7f39e49692791737e57271ec5f19addb3b7d9ea` khớp hồ sơ Final Review 009. [Merge PR #31](https://github.com/CongHien05/rms-ai/commit/3383bc3bb0f1a018d7b9e2ed909d51559b442565) · [Phạm vi phát hành 009](../../specs/009-hr-dev-workspace-completion/spec.md#phạm-vi-phát-hành).
- **Chạy lại ở Gate 1.** 343/343 đạt gồm 63 Frontend, 211 Backend unit, 54 Backend HTTP E2E dùng test doubles và 15 AI. Hồ sơ release 009 đã xác nhận build/lint và các ca MariaDB/Chrome trên tree trên. Bằng chứng đó áp dụng cho 009. Gate 1 chạy thêm hai lần inference FastAPI ở mục bên dưới. [Kiểm chứng 009](../../chapter-08-ai-software-testing/README.md#milestone-009--kiểm-chứng-gate-3).
- **CONFIRMED.** PRD/US-06 giới hạn DEV trong ngữ cảnh được cấp. AC-US-06-02 đã xác nhận yêu cầu đọc nhưng nghiệm thu vẫn **OPEN**. AC-US-06-03 yêu cầu trạng thái rỗng thật. AC-US-06-05 giữ quyền quyết định AI ở PM. AC-US-06-04 và TBD-12 vẫn **TBD** về write action của DEV. Quyền đọc Task không tự cấp quyền ghi. [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md).
- **Đề xuất sửa yêu cầu ở Gate 2.** Bổ sung thao tác phân công, đổi và bỏ phân công cho PM chủ Project. Làm rõ AC-US-06-02 bằng Project/Sprint/Task được giao và giữ AC-US-06-03 cho danh sách rỗng. Ghi quyết định riêng ở AC-US-06-04/TBD-12 để DEV chỉ ghi `status` trên Task hiện được giao. Các quyền ghi khác vẫn ngoài phạm vi. Giữ tách biệt ACCEPT với Apply theo US-07 và giữ cách diễn giải Risk của 004. Chỉ cập nhật trạng thái nghiệm thu sau khi có bằng chứng. [Constitution](../../.specify/memory/constitution.md) · [Quy ước repo](../../AGENTS.md).

## Capability matrix

| Năng lực | Baseline 009 và nguồn đối chiếu | Khoảng trống 010 |
| --- | --- | --- |
| PM quản lý Task | Task thuộc Sprint bằng FK `RESTRICT`, có UUID, title, status mặc định `TODO`, `dueDate` DATE và `estimatedHours` DOUBLE nullable. `GET/POST /sprints/:sprintId/tasks` và `PATCH /sprints/:sprintId/tasks/:taskId` dùng role PM và kiểm Project owner qua Sprint. DTO hỗ trợ bỏ qua trường và xóa giá trị nullable. [Entity](../../backend/src/tasks/task.entity.ts) · [DTO](../../backend/src/tasks/dto/update-task.dto.ts) · [Controller](../../backend/src/tasks/tasks.controller.ts) · [Sprint ownership](../../backend/src/sprints/sprints.service.ts) | Task chưa lưu assignee. PATCH đọc rồi `save` entity, cần sửa đường ghi để có nhiều vai trò cập nhật an toàn. |
| HR, PM và Applied Allocation | HR cập nhật nguồn lực và Availability tuần hiện tại. PM Apply đã commit tạo `ProjectAllocation` theo Project/Employee/Skill/tuần, lưu giờ chính xác và có các ràng buộc chống Apply trùng. Recommendation/Optimization và What-if có sẵn. [Đặc tả 009](../../specs/009-hr-dev-workspace-completion/spec.md) · [Allocation entity](../../backend/src/projects/allocations/project-allocation.entity.ts) · [Apply](../../backend/src/projects/allocations/project-allocations.service.ts) | Allocation cấp quỹ giờ ở cấp Project. Assignment chỉ định người cho một Task cụ thể. Task assignment không phát sinh Allocation mới, thay đổi Availability hoặc biến `estimatedHours` thành giờ thực tế. |
| DEV identity và dữ liệu cá nhân | `Principal.employeeId` lấy từ tài khoản DEV active đã liên kết Employee. `GET /auth/me/allocations` lọc theo Employee và tuần, trả quỹ giờ cùng metadata giới hạn. `GET /auth/me/employee` và decoder V4 giữ `workContext` chưa khả dụng. [UserAccount](../../backend/src/auth/user-account.entity.ts) · [Principal/session](../../backend/src/auth/auth-session.repository.ts) · [AuthController](../../backend/src/auth/auth.controller.ts) · [DEV Allocations](../../backend/src/auth/dev-allocations.service.ts) · [DEV profile decoder](../../frontend/src/dev-workspace/dev-profile.ts) | API riêng cho danh sách và status của Task được giao. Giữ hợp đồng profile và Allocation 009. |
| Workspace V4 và tiến độ | PM đã có workspace theo Sprint, form kế hoạch và tổng hợp `DONE/total` theo dữ liệu Task của Sprint đang chọn. DEV có menu Công việc với trạng thái chưa có dữ liệu. [PM workspace](../../frontend/src/projects/ProjectDetailView.tsx) · [Tiến độ Sprint](../../frontend/src/projects/taskProgress.ts) · [DEV workspace](../../frontend/src/dev-workspace/DevWorkspaceViews.tsx) | Hiển thị assignee cho PM, danh sách Task thật và nút cập nhật cho DEV, làm mới tiến độ cho PM. |
| Đánh giá Risk | PM owner chạy `POST /projects/:projectId/risk-assessments`. Backend đọc lại `status,dueDate` của các Task trong Project, theo ngày Việt Nam. UI giữ kết quả lần tải thành công trong state của màn hình khi còn mounted. Chưa có tín hiệu Task đổi từ phiên DEV hoặc chính sách hiển thị kết quả cũ sau refresh. [Risk controller](../../backend/src/projects/projects.controller.ts) · [Risk service](../../backend/src/projects/project-risk.service.ts) · [Risk UI](../../frontend/src/projects/ProjectRiskAssessment.tsx) | Làm mới Task và phân biệt kết quả Risk trước đó với kết quả của lần đánh giá snapshot mới. |
| Dữ liệu và công cụ nghiệm thu | TypeORM đăng ký tám migration, `synchronize` và `migrationsRun` tắt. Có seed showcase, Vitest unit/HTTP E2E và hướng dẫn minh chứng MariaDB/Chrome 009. [Cấu hình database](../../backend/src/database/database.config.ts) · [Seed showcase](../../backend/src/database/seed-showcase.ts) · [Test runner](../../backend/package.json) · [Vitest HTTP E2E](../../backend/vitest.config.e2e.ts) | Migration additive trên bản sao 009, fixture đúng tuần, hai DEV đã liên kết và ca cạnh tranh bằng kết nối MariaDB độc lập. |

## Các quyết định cần Technical Lead duyệt ở Gate 2

| Mã | Đề xuất cần duyệt |
| --- | --- |
| D1 | P0 gồm PM phân công một Employee, xem/đổi/bỏ phân công, DEV đọc Task của mình và chuyển `status`, PM refresh tiến độ và chủ động đánh giá lại Risk. Ghi quyết định hẹp ở PRD/US-06, AC-US-06-04 và TBD-12 trước production implementation. |
| D2 | Phân công mới hoặc đổi người yêu cầu Allocation đã Apply, có giờ dương, đúng Project và tuần Việt Nam hiện tại cùng tài khoản DEV active đã liên kết. Chốt thời điểm bắt tuần và từ chối request cũ chờ khóa qua tuần. |
| D3 | Deadline độc lập với tuần được cấp quỹ. Task `DONE` giữ assignee, PM cần mở lại có chủ đích trước khi đổi/bỏ phân công. Giữ phân công đã lưu qua tuần và áp dụng quyền hiện hành theo assignee/tài khoản. |
| D4 | Duyệt ma trận trạng thái, quyền PM reopen, quy tắc no-op và yêu cầu revision. Chốt tương thích PATCH cũ cho PM gửi thay đổi status có chủ đích. |
| D5 | Chọn thiết kế A với FK `RESTRICT`, chỉ mục DEV, revision cho assignment/status, thứ tự khóa và quy tắc rollback. |
| D6 | Duyệt API scoped, metadata tối thiểu, semantics 404/409 và V4 cho desktop/mobile, gồm nhãn kết quả Risk trước đó. |
| D7 | Duyệt acceptance matrix, fixture synthetic và nghiệm thu MariaDB/Chrome/FastAPI trên môi trường riêng. Giữ 343 baseline và checksum AI. |

## Mô hình dữ liệu, điều kiện phân công và migration

| Phương án | Tác động |
| --- | --- |
| **A — `tasks.assigneeEmployeeId` nullable (đề xuất P0)** | Một Task có 0 hoặc 1 Employee. FK tới `employees.id`, cùng kiểu UUID, charset và collation thực tế, `ON DELETE/UPDATE RESTRICT` để bảo toàn liên kết. Index theo `assigneeEmployeeId` cho danh sách DEV. `workflowRevision INT UNSIGNED NOT NULL DEFAULT 0` tăng khi assignee hoặc status thực sự thay đổi, giúp phát hiện request cũ cả khi đổi A→B→A. Các cập nhật deadline/giờ ước tính giữ revision. |
| **B — bảng `TaskAssignment` riêng** | `taskId` là PK hoặc UNIQUE và FK, `employeeId` là FK và có index. Thuận lợi nếu sau này cần lịch sử riêng hoặc mở rộng số người. P0 phải thêm join, xử lý tranh chấp lúc chưa có hàng Assignment và đồng bộ revision/status qua hai bảng. Ràng buộc FK và cách xóa lịch sử cần thiết kế thêm. |

**TBD — điều kiện và thời gian.** PM phải là chủ Project của Sprint chứa Task. Chỉ xét hàng `ProjectAllocation` đã commit, có giờ dương, của đúng Employee/Project và tuần bắt đầu thứ Hai theo `Asia/Ho_Chi_Minh`. Allocation quá khứ/tương lai, sai Project, ACCEPT chưa Apply hoặc REJECT không cấp điều kiện. Chụp tuần của request khi bắt đầu thao tác, kiểm lại dưới khóa trước ghi và trả `409` nếu tuần đã đổi. Danh sách ứng viên chỉ hỗ trợ UI, điều kiện được xác minh lại tại lúc ghi. Deadline rỗng hoặc ở tuần khác vẫn cho phép giao Task, đồng thời giữ hành vi Risk hiện có khi thiếu hạn. Allocation được cấp theo Project và Task hiện không có `requiredSkillId`; P0 không đối chiếu Skill hay tính thêm hạn mức giờ Task.

**TBD — vòng đời.** Employee phải có tài khoản DEV active liên kết sẵn lúc nhận Task. Dùng quy trình quản trị tài khoản hiện có cho demo. Tài khoản bị vô hiệu hóa mất quyền truy cập, PM vẫn có thể đổi/bỏ assignee trên Task chưa `DONE`. PM đổi người bằng cách áp dụng lại eligibility cho người mới, và có thể bỏ phân công khi không còn ứng viên. Task `DONE` giữ người phụ trách đến khi PM chủ động reopen. Sang tuần, Task giữ assignee đã ghi. DEV active vẫn xem/cập nhật Task còn được giao theo ma trận, kể cả khi Allocation ban đầu thuộc tuần trước. [Account entity](../../backend/src/auth/user-account.entity.ts) · [Quy tắc Availability 009](../../specs/009-hr-dev-workspace-completion/spec.md).

**Kế hoạch migration.** Thêm migration sau tám migration hiện có và đăng ký trong `database.config.ts`. Kiểm tra engine, kiểu/collation FK, chỉ mục và thời gian DDL trên showcase clone từ 009. Giữ tất cả Task legacy `assigneeEmployeeId=NULL`, `workflowRevision=0`, giữ nguyên dữ liệu nghiệp vụ và không backfill từ Allocation. Kiểm `EXPLAIN` cho danh sách DEV và truy vấn Allocation hiện có trước khi thêm index ngoài index assignee. So sánh count/digest các cột legacy của Task, Sprint, Project, Employee, Availability và Allocation. Chạy PM create/list/PATCH, gồm bỏ qua trường và `null` để xóa giá trị. Chạy fixture mới dùng seed showcase và account CLI riêng, không đổi database trải nghiệm.

**Rollback migration.** MariaDB có implicit commit với DDL. Thử dừng giữa các bước trên clone, ghi bước kiểm trạng thái và phục hồi snapshot. Ưu tiên rollback app giữ cột additive, tạm dừng Task writes trong lúc chuyển bản và đối soát assignee/revision trước khi bật lại app mới vì PM PATCH cũ không tăng revision. Chỉ chạy `down` sau khi có bản sao dữ liệu Assignment và chấp thuận mất dữ liệu mới. Thử gỡ FK/index trước khi gỡ cột. Schema và dữ liệu người dùng chưa chạy migration ở Gate 1. [Data source](../../backend/src/database/data-source.ts) · [Mẫu migration Task](../../backend/src/database/migrations/1791220000000-add-task-planning-fields.ts).

## Đề xuất API, RBAC và trạng thái DEV

| API đề xuất | Phạm vi và dữ liệu |
| --- | --- |
| `GET /sprints/:sprintId/tasks/:taskId/assignment-candidates` | Chỉ PM owner. Trả tuần dùng để tra cứu và ID/tên hiển thị của các Employee đủ điều kiện. |
| `PUT /sprints/:sprintId/tasks/:taskId/assignment` | Chỉ PM owner. Body `assigneeEmployeeId` là UUID hoặc `null` để bỏ phân công, kèm `expectedRevision`. Yêu cầu `eligibilityWeekStart` khi phân công mới hoặc đổi người để ràng buộc tuần đã hiển thị. Bỏ phân công không phụ thuộc tuần. Trả assignee và revision sau commit. |
| `GET /auth/me/tasks` | Chỉ DEV. Scope bằng `Principal.employeeId`, không nhận `employeeId` hoặc `projectId` từ client. Danh sách giới hạn và có thứ tự ổn định, chỉ trả ID/title/status/deadline/revision của Task cùng tên Project/Sprint. Tổng quan được tính từ toàn bộ tập Task được phép xem nếu danh sách phân trang. |
| `PATCH /auth/me/tasks/:taskId/status` | Chỉ DEV hiện được giao Task. Nhận đúng `status` và `expectedRevision` dùng làm điều kiện ghi. Kết quả chỉ trả Task context vừa được phép truy cập. |
| PM Task APIs hiện có | Giữ quyền PM owner và hành vi field cũ. Bổ sung assignee và revision vào response PM theo hợp đồng additive, cập nhật decoder. PM PATCH thông thường chỉ ghi trường được gửi và không nhận trường assignee. |

**TBD — ma trận DEV.**

| Trạng thái hiện tại | DEV có thể chuyển đến |
| --- | --- |
| `TODO` | `IN_PROGRESS`, `BLOCKED` |
| `IN_PROGRESS` | `BLOCKED`, `DONE` |
| `BLOCKED` | `IN_PROGRESS` |
| `DONE` | Không có chuyển tiếp. PM owner có thể reopen bằng cập nhật status có chủ đích. |

Gửi lại cùng status là no-op `200` nếu còn đúng assignee và revision, không tăng revision. Sau khi trạng thái đã đổi hoặc phân công đổi, request revision cũ phải refresh trước khi thao tác lại. Giữ validation UUID/enum/ngày và whitelist DTO theo cấu hình app. Từ chối body thừa trường, `status:null` hoặc revision không hợp lệ với `400`. Session không hợp lệ trả `401`, role/Origin ngoài phạm vi trả `403`, Task sai scope hoặc DEV đã bị thu hồi phân công trả cùng `404` như không tồn tại. Chỉ trả `409` cho actor có quyền khi revision cũ, chuyển trạng thái sai hoặc eligibility đã đổi. Dùng `503` cho lỗi khóa tạm thời đã rollback, và refresh khi chưa biết request trước đã commit hay chưa. DEV không được ghi assignee, deadline, `estimatedHours`, Skill, Allocation hoặc quyết định AI; Project/Sprint chỉ xuất hiện như metadata trong Task đã giao.

## Concurrency và tương thích 009

`TasksService.update` đang kiểm ownership, đọc Task, sửa thuộc tính trên entity rồi `save`. Khi thêm DEV writer, một entity được đọc trước khi request kia commit có thể mang status/deadline cũ vào lần lưu kế tiếp. Đây là rủi ro từ cấu trúc mã nguồn, cần chứng minh bằng ca tranh khóa trên MariaDB trong triển khai. [Task service](../../backend/src/tasks/tasks.service.ts) · [Apply service](../../backend/src/projects/allocations/project-allocations.service.ts).

**Đề xuất** dùng transaction ngắn `READ COMMITTED` cho PM PATCH, assignment và DEV status. Xác định ID dùng để khóa, rồi kiểm lại quan hệ và trạng thái bằng cùng `EntityManager`. Thứ tự khóa `UserAccount` cần kiểm (sắp ID nếu nhiều account) → `Project` → `Sprint` → `Task FOR UPDATE`. Kiểm lại account active/role/employee link, owner, Task/Sprint/Project, assignee và revision sau khi nhận khóa. Khóa đọc Project cho Task writes để phối hợp với khóa ghi Project của Apply khi kiểm Allocation mới commit. Bên đọc eligibility phải thấy kết quả commit của Apply hoặc từ chối nếu chưa Apply. Rà soát thao tác disable/revoke/ownership và đường khóa FK thực tế trong Gate 2. Apply hiện khóa theo thứ tự Account → Project → Employee → EmployeeSkill. HR dùng khóa Employee tương thích với Apply. Các đường Task dùng phần đầu cùng thứ tự và không gọi AI hoặc ghi vào Allocation/Availability trong transaction. Kiểm tuần ngay trước lệnh ghi sau khóa. Nếu cần thêm khóa vì FK, lấy theo thứ tự cố định và không quay lại cấp khóa trước.

Ghi `UPDATE` đúng các cột đã yêu cầu bằng repository của transaction, tránh `save` trên bản đọc trước khóa. Giữ ngữ nghĩa `undefined`/`null` của PM PATCH. Status/assignee thay đổi tăng revision ngay trong cùng UPDATE, request mới ghi status/assignment kiểm revision có điều kiện. Đề xuất UI mới gửi revision khi PM chủ động đổi status. Nếu duy trì tương thích PM PATCH cũ thiếu revision, thao tác gửi status tường minh của PM vẫn ghi theo thứ tự commit và tăng revision, thao tác chỉ gửi deadline hoặc giờ ước tính không ghi đè status. Dùng release/rollback transaction ở mọi nhánh lỗi và giữ quy trình Apply/replay 009.

| Tranh chấp | Kết quả cần chứng minh trên MariaDB |
| --- | --- |
| PM sửa deadline/giờ và DEV đổi status | Chạy cả hai thứ tự nhận khóa. Cả hai cập nhật đúng cột và tồn tại sau reload, gồm trường hợp PM xóa deadline bằng `null`. |
| PM đổi/bỏ phân công thắng khóa | DEV cũ chờ, sau khóa nhận `404`; status giữ nguyên. Nếu đổi A→B→A, request cũ của A nhận `409` do revision. |
| DEV thắng khóa trước PM đổi/bỏ phân công | DEV cập nhật bằng quyền còn hiệu lực. PM dùng revision cũ nhận `409`, phải tải lại rồi mới quyết định. Với `DONE`, quy tắc reopen của PM áp dụng. |
| Hai request status cùng revision | Tối đa một chuyển trạng thái thật commit, request stale nhận `409`; hai tài khoản DEV khác nhau không thể cùng có quyền trên một Task. No-op đúng revision không ghi. |
| Apply hoặc chuyển tuần trong khi chờ khóa | Kiểm Allocation sau khóa Project. Nếu tuần đã đổi, request phân công cũ trả `409` và không tự chọn tuần mới. Apply replay, chống trùng và quỹ giờ 009 giữ nguyên. |
| Lỗi ghi, lock timeout hoặc deadlock | Dùng hai kết nối và barrier giao dịch để chứng minh rollback cả assignee/status/revision, không có update dở dang. Xác định retry an toàn sau rollback, refresh nếu chưa rõ đã commit. |

## Kế hoạch giao diện V4

- **PROPOSED UI — PM.** Trong `ProjectDetailView`/`SelectedSprintWorkspace`, thêm cột Người phụ trách hoặc dòng tương ứng ở thẻ mobile. Hiện `Chưa phân công` và thêm form nhỏ với ứng viên hợp lệ cùng tuần Allocation. Có thao tác đổi hoặc bỏ theo quyền, trạng thái đang gửi và phản hồi khi xung đột hoặc chưa có ứng viên. Giữ các luồng tạo Task và cập nhật kế hoạch đang dùng. Bổ sung `Làm mới tiến độ` để lấy lại Task của Sprint đang xem và tính lại bằng `taskProgress`. [PM Task Workspace](../../frontend/src/projects/ProjectDetailView.tsx).
- **PROPOSED UI — DEV.** Dùng mục Công việc hiện có để mở `Công việc của tôi`. Hiển thị Project, Sprint, Task, deadline và status từ dữ liệu được phép đọc. Thêm tổng quan số Task và nút theo ma trận, xử lý loading, empty, error và gửi lặp. Khi `404`/`409`, làm mới danh sách và thông báo quyền/trạng thái đã đổi. Giữ layout V4 ở 1366×768 và 390 px, menu Allocation/Skill và hồ sơ cá nhân 009. P0 không gồm Kanban, chat, notification, file attachment hoặc account provisioning. [DEV Workspace](../../frontend/src/dev-workspace/DevWorkspaceViews.tsx).
- **PROPOSED UI — Risk.** Khi PM làm mới tiến độ hoặc thay đổi Task, gắn `Kết quả lần đánh giá trước` cho kết quả được giữ và hiển thị thời điểm đã đánh giá. Chỉ gắn kết quả với lần mới sau khi PM chọn `Đánh giá lại` và nhận response của lần đó. Giữ abort/request guard theo Project, không tự đánh giá khi refresh. Một phiên PM chưa refresh không thể phát hiện mọi thay đổi từ phiên khác. Risk dùng Task của toàn Project. Tiến độ Sprint trên màn hình phản ánh Sprint được chọn. [Risk UI](../../frontend/src/projects/ProjectRiskAssessment.tsx).

## Closed-loop Risk — inference đã chạy

**PROPOSED DEMO.** Ở ngày đánh giá D = 05/12/2026, Task A `IN_PROGRESS` hạn 07/12 (D+2), Task B `TODO` hạn 12/12 (D+7). Chỉ Task A chuyển sang `DONE`. Hai lần đều đủ điều kiện `scored` vì còn ít nhất một Task mở có hạn trong cửa sổ D+1 đến D+7. Khi chạy E2E, tạo hạn tương đối theo ngày Việt Nam tại lúc seed và giữ nguyên D trong hai lượt. Giao Task A bằng Allocation của tuần hiện tại dù hạn ở tuần sau để kiểm quy tắc thời gian đã duyệt. [Feature và xử lý thiếu hạn](../../ai-service/risk.py).

| Trường từ FastAPI | Trước | Sau |
| --- | ---: | ---: |
| `eligible_task_count` | 2 | 1 |
| `blocked_task_count` | 0 | 0 |
| `todo_task_count` | 1 | 1 |
| `due_within_two_days_count` | 1 | 0 |
| `mean_days_to_due` | 4.5 | 7 |
| `explanation.logit` | 0.2803671685 | -1.5849059750 |
| `probability` | 0.5696362379 | 0.1701017981 |

Bằng chứng Gate 1 là hai HTTP POST thực đến FastAPI `/risk/predict` trên loopback qua Uvicorn, dùng artifact `synthetic-logreg-v1` và hai payload fixture trong bộ nhớ. Khi nghiệm thu 010, phải chứng minh status đi từ DEV API qua MariaDB vào snapshot mới của PM Risk và cập nhật XAI trên Chrome. Task status và deadline là đầu vào hiện hành. Allocation, assignee, `estimatedHours` và giờ thực tế không vào mô hình. Hai xác suất trên chỉ áp dụng cho fixture synthetic này. [FastAPI endpoint](../../ai-service/main.py) · [Snapshot Backend](../../backend/src/projects/project-risk.service.ts) · [Artifact schema](../../ai-service/artifacts/input-schema.json).

SHA-256 artifact đọc trực tiếp từ working tree Windows, đối chiếu nhóm checksum working tree 009.

| Artifact | SHA-256 |
| --- | --- |
| `input-schema.json` | `2f2b01f21425b9a74a330abcfba9b2d6a394f7f83f96ad464cf0cef885f33c7d` |
| `metrics.json` | `7adfe4e51bc1887cff1e7464cbc34468e9cc43ded4abf570cc791201bd20151e` |
| `model.json` | `2b5063fce9352e2207d30fbdcdac9b3cfa49bc807be92bf4713c0dd0b9cc8139` |

## Acceptance test matrix — chờ khóa ở Gate 2

| Ca | Tiêu chí cần đạt | Bằng chứng dự kiến |
| --- | --- | --- |
| AT-01 | PM owner giao cho Employee đủ điều kiện, đổi người hoặc bỏ phân công hợp lệ, thông tin còn sau reload. | MariaDB + Chrome PM |
| AT-02 | PM khác, HR và DEV không thể dùng PM assignment APIs. PM khác không thấy candidates. | HTTP RBAC trực tiếp + MariaDB |
| AT-03 | Loại sai Project, tuần quá khứ/tương lai, ACCEPT chưa Apply/REJECT, tài khoản DEV thiếu hoặc disabled. Cho phép deadline rỗng/khác tuần theo hợp đồng. | MariaDB với hàng Allocation và Decision tách biệt |
| AT-04 | Task legacy chưa giao hoạt động ở PM list/PATCH. Migration giữ dữ liệu cũ và rollback trên clone. | MariaDB 009 → 010, đối chiếu SQL/digest |
| AT-05 | DEV chỉ thấy Task được giao cho mình và metadata tối thiểu. DEV khác không đọc/ghi qua ID hoặc tự chọn Employee bằng query. Không có Project/Sprint access mở rộng. Danh sách rỗng thật, link DEV inactive bị chặn. | Hai DEV đã liên kết, HTTP + Chrome |
| AT-06 | DEV đi qua các chuyển tiếp hợp lệ, sai chuyển tiếp trả `409`, body thừa trả `400`; PM có thể reopen. No-op giữ revision. | Unit + HTTP + MariaDB |
| AT-07 | Reassign/unassign tranh khóa với DEV update ở cả hai thứ tự, gồm A→B→A và thu hồi quyền. | MariaDB, hai kết nối và barrier |
| AT-08 | PM đổi deadline/estimate trong lúc DEV cập nhật status, cả hai thứ tự giữ đủ dữ liệu. Hai request cùng revision cho tối đa một thay đổi thật. | MariaDB, khóa và đối chiếu persisted row |
| AT-09 | Lỗi ghi/lock timeout/deadlock rollback; chờ qua tuần bị từ chối; kiểm Apply trước/sau và không tạo trùng. | MariaDB, fault injection và barrier |
| AT-10 | Phân công đã ghi còn xem được sau chuyển tuần khi DEV active còn được giao. Task `DONE` giữ assignee cho tới reopen. | MariaDB với clock kiểm soát |
| AT-11 | Assignment/status không đổi Allocation, Availability, Decision hoặc Apply replay. | Digest SQL trước/sau và regression 009 |
| AT-12 | Chrome ba vai trò trên showcase riêng theo luồng HR → PM Recommendation/Optimization, What-if, ACCEPT, Apply, Assignment → DEV đổi status → PM refresh progress và chạy lại Risk. Xác minh số Task, kết quả cũ, snapshot mới, XAI và reload, chụp PM/DEV ở hai viewport. | MariaDB thật + FastAPI thật + Chrome, hai response Risk |
| AT-13 | Bảo toàn 343 baseline và ca mới, build/lint đạt, ba checksum AI cùng tree, diff và liên kết tài liệu hợp lệ. | Test runner + digest + Git |

## Backlog, công sức và rủi ro

| Mức | Phạm vi |
| --- | --- |
| P0 | Chốt D1–D7, migration và PM assignment, DEV read/status, ghi Task an toàn, V4 và refresh/Risk, nghiệm thu AT-01–13. |
| P1 | Lịch sử phân công hoặc thao tác lọc bổ sung nếu cần, đo truy vấn trước khi tối ưu. HR rename/unlink của 009 tiếp tục deferred và không gộp vào 010. |
| P2 | Nhiều assignee, nhiều tuần Availability, thông báo và theo dõi giờ thực tế. Huấn luyện/hiệu chỉnh bằng dữ liệu thật tiếp tục Post-MVP. |

Ước lượng **7,5–10 giờ** cho một người nếu Gate 2 chốt sớm và tái sử dụng showcase 009. Migration/PM/khóa khoảng 2–2,5 giờ, DEV contracts và status 1,5–2 giờ, giao diện 1,5–2 giờ, xác minh và hồ sơ 2,5–3,5 giờ. Ưu tiên một vòng P0 end-to-end trong một ngày bằng cách giữ một assignee, một form đơn giản và refresh chủ động. Nếu rehearsal migration/lock vượt timebox, báo phần nghiệm thu còn thiếu trước khi chốt release.

Rủi ro chính là lost update ở PM PATCH, rò context sau reassign, đổi tuần khi chờ khóa, DDL commit từng bước và snapshot fixture không còn đủ task để chấm điểm. Biện pháp kiểm soát tương ứng là cập nhật đúng cột và revision, kiểm quyền dưới khóa, kiểm lại tuần request, rehearsal trên clone và dùng cặp Task D+2/D+7. Gate 1 hoàn tất audit và bằng chứng inference riêng. Quyết định TBD, implementation, migration và nghiệm thu 010 chờ Technical Lead review và khóa phạm vi Gate 2.

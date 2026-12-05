# Kế hoạch Milestone 010 — Task Assignment & Closed-loop Workflow

**Gate 2 · 05/12/2026.** Baseline 009 `3383bc3bb0f1a018d7b9e2ed909d51559b442565`. [Đặc tả](spec.md) · [Tasks](tasks.md) · [Nghiệm thu](checklists/acceptance.md).

## Tóm tắt và bối cảnh kỹ thuật

Dùng NestJS/TypeORM và MariaDB hiện tại, React + TypeScript cùng Design System V4, Vitest/Supertest và Python/FastAPI hiện có. Thêm một migration additive và một đường ghi Task dùng chung cho PM/DEV. Tái sử dụng Auth guards, ownership, tính tuần Việt Nam, seed showcase và Risk contract. Giữ một đợt nâng cấp đồng bộ Backend/Frontend cho hợp đồng PM PATCH. Không cần framework hoặc dependency mới.

| Thành phần | Tổ chức triển khai dự kiến |
| --- | --- |
| `backend/src/tasks/` | Entity/migration, DTO và các đường PM, dịch vụ đọc/ghi Task dùng chung, transaction/revision và tìm ứng viên. |
| `backend/src/auth/` | Dùng Principal, thêm `GET /auth/me/tasks` và `PATCH /auth/me/tasks/:taskId/status` bằng controller riêng đăng ký trong module phù hợp. Giữ profile/allocations contract và session policy. |
| `backend/src/database/`, `backend/test/` | Đăng ký migration, kiểm tương thích seed 007 và showcase 008/009, cập nhật caller/test HTTP, bổ sung kiểm chứng MariaDB. |
| `frontend/src/projects/`, `frontend/src/dev-workspace/` | PM assignee form + revision cho PATCH, DEV Công việc của tôi, state tải lại/xung đột, đánh giá Risk có ngữ cảnh thời điểm. |
| `ai-service/` | Dùng nguyên HTTP Risk, artifact/model/feature schema. Đối chiếu ba checksum trước và sau. |

## Constitution Check

- I–IV. PRD, Decision Log và AC nguồn ghi phê duyệt của người phụ trách. Tất cả thay đổi có FR/AC/AT và kế hoạch caller/rollout. Gate 2 là hồ sơ chờ review, code ở Gate 3.
- V–VIII. Tận dụng stack và seed. Bảo toàn 343 test baseline và bổ sung ca đúng contract. Chỉ thay input và expectation đã đổi do revision, giữ các assertion nghiệp vụ cũ.
- IX–XI. Risk dùng inference thật với fixture synthetic. Quyền AI vẫn thuộc PM, Task dùng Principal, recheck sở hữu/assignment dưới khóa. Lưu bằng chứng clone riêng, chỉ dùng metadata đã lọc.
- XII–XIV. Chapter và chỉ mục tiến độ dẫn về hồ sơ, phân biệt baseline và AT chưa chạy. Các thao tác Git phát hành thuộc lượt được phép riêng. [Constitution](../../.specify/memory/constitution.md) · [AGENTS](../../AGENTS.md).

## Tương thích PM Task API và rollout

Chọn `expectedRevision` bắt buộc cho mọi PM PATCH, cùng quy tắc với PM assignment và DEV status. Mọi cập nhật thật đều tăng `workflowRevision`, kể cả deadline hoặc `estimatedHours`. Hai yêu cầu cùng revision xung đột kể cả sửa các cột khác nhau. Người dùng tải revision mới và xác nhận lại phần muốn sửa, nên không tự ghi đè thay đổi đã commit. PM POST tạo Task mới với revision 0 và giữ payload cũ. PM GET/POST/PATCH giữ các trường cũ và thêm assignee/revision trong response. [API contract](contracts/task-workflow-api.md).

| Caller đã tìm trong repo | Việc đồng bộ Gate 3 |
| --- | --- |
| `SelectedSprintWorkspace` trong `ProjectDetailView.tsx`. `patchTask` dùng chung cho chuyển status và sửa deadline/giờ. | Nạp `workflowRevision` từ GET/POST/response PATCH, gửi revision của bản đã đọc cho cả hai callback, cập nhật state từ response xác nhận. Khi `409`, reload và giữ draft cục bộ để người dùng kiểm lại, không auto replay. |
| `backend/test/app.e2e-spec.ts`, `backend/test/project-authorization.e2e-spec.ts`, `backend/src/tasks/tasks.service.spec.ts` và test Frontend có fixture Task. | Đồng bộ request/response hợp lệ với revision thực, giữ assertion authorization, ngày, giờ, giá trị `null` và cặp Task/Sprint cũ. Bổ sung thiếu revision `428`, stale `409`, verify không có ghi. |
| Hợp đồng Auth 002 và các rehearsal HTTP/Chrome đã kiểm kê qua `git grep`, kể cả công cụ local được dùng lại ở Gate 3. | Cập nhật mọi caller thực sự gửi PM PATCH và ghi vào hồ sơ rollout. Không sửa hồ sơ runtime lịch sử. 007/008/009 seed ghi bằng DB trên showcase cô lập, dùng default khi tạo và không ghi qua PM PATCH. Nếu có caller chạy độc lập, xác nhận đã dùng revision trước khi bật lại ghi Task. |

Chạy migration trước tại đích đã duyệt, build và deploy hai ứng viên cùng lúc với Task writes tạm dừng trong cửa sổ chuyển phiên bản. Hard refresh để tránh client cũ. Client cũ gọi PATCH bị `428 TASK_REVISION_REQUIRED` sau khi đã qua quyền/phạm vi. Các lỗi baseline về role/ownership/path, DTO, ngày và giờ giữ đúng hợp đồng. Kiểm smoke PM GET/POST/PATCH và DEV routes trước bật ghi. Gắn `rg`/Git grep kiểm caller với T010-01 và T010-16 để tránh triển khai contract một nửa. [Controller](../../backend/src/tasks/tasks.controller.ts) · [Kiểm thử HTTP hiện có](../../backend/test/app.e2e-spec.ts) · [Quyền Project 002](../002-auth-rbac/contracts/auth-rbac-api.md).

## Transaction và lock ordering

### Đường ghi chung

1. Auth/role/Origin và DTO/UUID theo 002. Xác định Project/Sprint và các Account ID cần khóa qua lookup discovery, chỉ dùng kết quả để tìm khóa. Với phân công/đổi sang người mới, chụp tuần server khi vào service trước lần chờ và giữ tuần client. Không tin Employee ID do DEV gửi. Mọi đọc/ghi có thẩm quyền phía sau dùng cùng `EntityManager` trong transaction `READ COMMITTED`.
2. Khóa đọc từng `UserAccount` theo thứ tự UUID chuẩn hóa, gồm actor và target DEV nếu payload có Employee. Khóa đọc `AuthSession` của actor bằng digest từ Principal, theo thứ tự **Account → AuthSession → Project → Sprint → Task**. Xác minh lại session chưa hết hạn sau khi chờ các khóa còn lại. Account disable/reset khóa Account trước khi xóa Session. Logout chỉ xóa Session. Khóa đọc Project và Sprint theo PK, Task hiện có `FOR UPDATE` theo PK. PM create dùng cùng Account/Session/Project/Sprint, rồi INSERT Task mới. Không giữ lock qua HTTP AI hoặc browser action.
3. Sau khi có khóa, xác nhận lại account, role, Employee link, session, quan hệ Task→Sprint→Project và PM ownership hoặc DEV assignee. Nếu discovery không còn khớp thì trả lỗi scope theo hợp đồng, không khóa ngược thứ tự. DEV chưa/không còn được giao nhận `404` dù revision stale. Kiểm revision hiện hành sau kiểm quyền, trước no-op, ma trận hoặc eligibility. PM không có quyền sửa Assignment trên DONE. Với người mới, kiểm Account DEV và Allocation đã commit đúng Project/tuần ở dưới khóa.
4. So các giá trị thực sự đổi. Update đúng cột yêu cầu và `workflowRevision = workflowRevision + 1` bằng điều kiện `id`, quan hệ đã xác nhận và `expectedRevision`. DEV thêm điều kiện assignee hiện hành. Không dùng `save` trên entity đã đọc trước khóa. Nếu affected không phải 1, rollback, tuyệt đối không báo đã lưu. Response thành công chỉ trả sau commit. No-op trả dữ liệu hiện hành và giữ revision sau mọi kiểm tra áp dụng.
5. Trước khi gửi commit phân công cho người nhận mới, so lại tuần captured, tuần client và tuần server. Với mốc sang tuần khi request còn có thể rollback, trả `409 ASSIGNMENT_WEEK_CHANGED` và rollback cả assignee lẫn revision. Điểm cuối là lần kiểm ngay trước commit khi còn khóa, cùng cách xác định tuần với 009. Sau khi đã gửi commit, kết quả xác nhận theo DB. Một request không tự chuyển sang tuần kế tiếp.

`ProjectAllocation` được Apply giữ khóa ghi Project nên khóa đọc Project cho assignment tạo được thứ tự quan sát rõ. Nếu Apply thắng, đọc Allocation mới commit ở `READ COMMITTED`. Nếu assignment thắng và chưa có Allocation đủ điều kiện, từ chối, rồi PM tải lại sau Apply. Ta không lấy khóa quyết định, Allocation, Availability hoặc EmployeeSkill để ghi. Khóa FK nội bộ do InnoDB lấy cuối theo DDL/UPDATE khi cần. Apply có thứ tự Account → Project → Employee → EmployeeSkill, HR Availability dùng Account → Employee. Auth map-projects khóa Account trước Project. Gate 3 kiểm đường FK và deadlock thực tế trên MariaDB, không dùng `JOIN ... FOR UPDATE` với thứ tự khóa ngầm. [Apply](../../backend/src/projects/allocations/project-allocations.service.ts) · [Tuần VN](../../backend/src/employees/availability-week.ts) · [Account ops](../../backend/src/auth/account-operations.service.ts) · [Ownership mapping](../../backend/src/auth/project-mapping.service.ts).

### Kết quả khi tranh chấp

| Thứ tự | Kết quả mong đợi |
| --- | --- |
| PM sửa deadline/giờ giữ khóa trước DEV | PM commit revision `n+1`. DEV còn đúng assignee nhưng dùng `n` nhận `409`. Sau GET, xác nhận lại ở `n+1` có thể đổi status và giữ giá trị PM. |
| DEV status giữ khóa trước PM sửa deadline/giờ | DEV commit `n+1`. PM nhận `409`, refresh rồi xác nhận lại draft trên `n+1`. Kết quả giữ status DEV và giá trị PM. |
| PM reassign/unassign trước DEV | Ghi Assignment commit, DEV cũ nhận `404` khi lấy được khóa. Reassign A→B→A khiến request A cũ nhận `409` khi A lại có quyền. |
| DEV status trước PM reassign/unassign | DEV commit nếu còn được giao. PM dùng revision cũ nhận `409`. Nếu DEV đã DONE, PM phải chủ động reopen bằng hành vi PM rồi mới sửa Assignment. |
| Hai status requests chung revision | Một thay đổi thật tối đa commit. Cùng trạng thái hiện hành với đúng revision có thể no-op. Hợp đồng giữ hiệu lực nếu hai phiên cùng DEV gửi. |
| Timeout/deadlock/fault trước commit hoặc mất xác nhận | Rollback khi lỗi ghi/khóa hoặc eligibility. Giải phóng runner, `503` và hướng dẫn đọc lại. Khi trạng thái commit chưa rõ, reconcile qua GET rồi để người dùng xác nhận, không retry tự động. |

## Giao diện V4 và vòng lặp Risk

- **PM Sprint & Task.** Thêm người phụ trách theo dòng desktop/thẻ mobile. Form load candidates, hiển thị tuần và trạng thái chưa phân công, giữ danh sách/validation, nút đổi hoặc bỏ theo contract. Khi load/mutate chậm, ngăn gửi lặp. Với xung đột giữ draft và tải lại. Giữ form deadline, estimate và trạng thái hiện hành. `Làm mới tiến độ` gọi lại GET Task của Sprint đang mở, tính theo `taskProgress` và hiển thị dữ liệu đã commit.
- **DEV Công việc của tôi.** Dùng mục điều hướng có sẵn, list Task kèm tên Project/Sprint, deadline, status và bộ đếm trên tập được phép. Nút chuyển trạng thái lấy từ ma trận. Hiện loading, rỗng, lỗi, conflict và thành công. `404` hoặc `409` từ update trigger tải lại danh sách. Giữ Allocation, hồ sơ và App Shell V4.
- **Risk.** Giữ `POST /projects/:projectId/risk-assessments` đọc `status,dueDate` của Task thuộc toàn Project. UI hiện `assessmentDate` theo giờ Việt Nam và thời điểm trình duyệt nhận kết quả nếu giữ trong phiên. Sau refresh tiến độ hoặc chỉnh Task trong Project, đánh dấu `Kết quả lần đánh giá trước` cho kết quả đang giữ. Nếu có refresh/chỉnh Task trong lúc request Risk đang chờ, kết quả đến sau vẫn có thể thuộc snapshot cũ, nên giữ dấu lần trước hoặc hủy response theo request guard. PM chọn `Đánh giá lại` để bắt đầu lượt mới. Thông tin hiển thị nêu rõ kết quả tại thời điểm đánh giá, app không đồng bộ realtime từ phiên khác. [Risk service](../../backend/src/projects/project-risk.service.ts) · [Risk workspace](../../frontend/src/projects/ProjectRiskAssessment.tsx).

## Phases, công sức và điều kiện nghiệm thu

1. Khóa contract, kiểm kê caller, chuẩn bị clone cô lập và migration rehearsal. Ước tính 1,5–2 giờ.
2. Dùng chung transaction, PM assignment/legacy writer, DEV read/status. Ước tính 2,5–3 giờ.
3. Cập nhật V4, đồng bộ PM caller, DEV và Risk. Ước tính 1,5–2 giờ.
4. Kiểm MariaDB/Chrome/FastAPI, regression và hồ sơ. Ước tính 2–3 giờ.

Tổng **7,5–10 giờ** nếu showcase và runner 009 dùng lại được. Ưu tiên một luồng P0 trong một ngày. Rủi ro chính nằm ở rollout đồng bộ revision, lock timing/FK MariaDB và workspace seed dùng chung. Giữ lịch riêng cho rehearsal, dùng hai kết nối với barrier thay vì sleep cố định, chặn release nếu bất kỳ AT P0 chưa đạt. Migration/rollback, RBAC, hai thứ tự lock và full regression là điều kiện nghiệm thu. [Mô hình và phục hồi](data-model.md) · [Quickstart](quickstart.md) · [Ma trận nghiệm thu](checklists/acceptance.md).

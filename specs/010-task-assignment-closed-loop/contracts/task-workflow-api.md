# API contract — PM Task Assignment và DEV personal Tasks

Gate 2 · [Đặc tả](../spec.md) · [Transaction](../plan.md#transaction-và-lock-ordering) · [Status](status-transitions.md). Các route bên dưới là NestJS, browser gọi qua `/api` cùng origin. Giữ session, guard, Origin và `Cache-Control: no-store` của 002. Thay đổi yêu cầu revision của PM PATCH có rollout đồng bộ theo plan. [Auth contract](../../002-auth-rbac/contracts/auth-rbac-api.md).

## Route, input và response

| Method và route | Role và input | Response `2xx` |
| --- | --- | --- |
| `GET /sprints/:sprintId/tasks` | PM chủ Project, cùng scope Sprint hiện tại. | `200` danh sách PM Task. |
| `POST /sprints/:sprintId/tasks` | PM chủ Project. Giữ `title`, `dueDate?`, `estimatedHours?`. | `201` PM Task mới, status TODO, `assignee:null`, `workflowRevision:0`. |
| `PATCH /sprints/:sprintId/tasks/:taskId` | PM chủ Project. `expectedRevision` bắt buộc, tối đa ba trường sửa hiện có `status?`, `dueDate?`, `estimatedHours?`. Omit giữ dữ liệu, `null` xóa ngày/giờ. Status giữ quyền chuyển của PM hiện có. | `200` PM Task sau commit hoặc no-op khi không có thay đổi. |
| `GET /sprints/:sprintId/tasks/:taskId/assignment-candidates` | PM chủ Project, `limit?`, `offset?`. Task DONE trả danh sách rỗng. | `200` `{weekStart, items:[{employeeId, displayName}], hasMore}`. Tuần bắt đầu thứ Hai theo giờ Việt Nam. Mỗi Employee đủ điều kiện xuất hiện một lần, sắp `displayName`, `employeeId`. |
| `PUT /sprints/:sprintId/tasks/:taskId/assignment` | PM chủ Project. Body `{assigneeEmployeeId, expectedRevision, eligibilityWeekStart?}`. `assigneeEmployeeId` UUID hoặc `null`. Khi UUID, bắt buộc `eligibilityWeekStart` là thứ Hai `YYYY-MM-DD` lấy từ candidates. Khi `null` để bỏ phân công, omit trường tuần. | `200` PM Task với assignee và revision xác nhận. Task DONE chặn thao tác. Trên Task chưa DONE, gán lại cùng assignee với revision hiện hành là no-op, không cấp Assignment mới. |
| `GET /auth/me/tasks` | Chỉ DEV, lấy Employee từ authenticated Principal, `limit?`, `offset?`. | `200` `{items: DevTask[], counts:{total,todo,inProgress,blocked,done}, hasMore}`. List và counts cùng snapshot, `Task.id ASC`. Counts bao phủ toàn tập của DEV. |
| `PATCH /auth/me/tasks/:taskId/status` | Chỉ DEV hiện được giao. Body đúng hai khóa `{status, expectedRevision}`. | `200` DevTask xác nhận trạng thái sau commit hoặc no-op. |

`PM Task` gồm `id`, `sprintId`, `title`, `status`, `dueDate`, `estimatedHours`, `workflowRevision`, `assignee` (`null` hoặc `{employeeId, displayName}`). ID trong mutation dùng `assigneeEmployeeId`, cùng liên kết vật lý. `DevTask` gồm `id`, `title`, `status`, `dueDate`, `workflowRevision`, `projectName`, `sprintName`. Không trả giờ ước tính, ID người khác, Decision, Skill hoặc metadata Project/Sprint ngoài Task. Account người nhận có thể vô hiệu hóa sau khi giao nhưng PM vẫn thấy tên assignee đã lưu để xử lý. DEV list không cấp quyền gọi các route PM Project/Sprint/Task.

Query phân trang nhận `limit` chuỗi số nguyên từ 1–100, mặc định 20, `offset` 0–2147483647, mặc định 0. Từ chối query thừa, giá trị lặp hoặc dạng mảng. `hasMore` dựa trên `limit+1`. DEV list không nhận `employeeId`, `projectId` hoặc tập ID do client cung cấp. Các phản hồi không chứa email, thông tin xác thực hoặc session.

## Quyền, validation và lỗi

- Giữ thứ tự dùng chung 002 cho guard và DTO. `401 UNAUTHENTICATED` cho phiên không hợp lệ hoặc hết hạn, `403 FORBIDDEN` cho sai role và `403 ORIGIN_FORBIDDEN` theo policy Origin. PM truy Project có chủ khác hoặc chưa ánh xạ giữ `403`. Project/Sprint không tồn tại, Task không thuộc Sprint đã xác nhận và Task ngoài quyền DEV đều dùng `404` theo scope hiện hành. Với DEV, cùng envelope/message `404 NOT_FOUND` cho ID không tồn tại, chưa được giao hoặc đã chuyển người. Không trả current status/revision khi actor ngoài scope.
- UUID đường dẫn, enum hiện có, ngày lịch, số giờ và body whitelist theo `app-config`. Từ chối `status:null`, revision null/chuỗi/số thực/ngoài miền `0–4294967295`, UUID sai, tuần sai cấu trúc và trường dư với `400`. `limit`, `offset` chỉ có trên hai GET nêu trên. Dùng `428 TASK_REVISION_REQUIRED` cho mutation thiếu `expectedRevision` khi actor đã qua kiểm quyền/scope và payload còn lại hợp lệ. Đổi PM PATCH không thay validator các trường hiện có.
- `409 TASK_REVISION_CONFLICT` nếu revision cũ với actor còn quyền. So revision trước eligibility/transition và cả no-op. `409 TASK_REVISION_EXHAUSTED` tại trần nếu có thay đổi thật. `409 TASK_DONE` nếu thao tác Assignment trên DONE. `409 ASSIGNEE_NOT_ELIGIBLE` khi Employee không đủ điều kiện, không tiết lộ lý do nhạy cảm về account. `409 ASSIGNMENT_WEEK_CHANGED` khi tuần chọn/captured không còn đúng tại thời điểm xác nhận. `409 TASK_TRANSITION_NOT_ALLOWED` với chuyển tiếp DEV ngoài ma trận. Thông báo ngắn kèm thao tác tải lại khi phù hợp.
- `503 TASK_WRITE_UNAVAILABLE` cho lỗi ghi hoặc rollback do khóa/timeout/deadlock. Nếu không nhận được xác nhận commit, dùng `503 TASK_WRITE_OUTCOME_UNKNOWN` khi còn gửi được phản hồi hoặc coi là lỗi mạng chưa xác nhận. Với cả hai, client reload rồi người dùng chọn ghi lại. Lỗi Auth store vẫn theo 002.

## Revision, replay và refresh

Tất cả mutation Task hiện có yêu cầu `expectedRevision` của giá trị đã đọc. Với revision đúng, cùng giá trị là `200` no-op giữ revision. Khi có thay đổi thật, câu lệnh ghi theo cột tăng revision một lần, kể cả chỉ đổi ngày/giờ. Response trả revision xác nhận. Cùng request phát lại sau commit với revision cũ trả `409` khi còn quyền, hoặc `404` nếu DEV đã mất quyền. Không phát sinh ghi lặp. Đây là optimistic precondition cho Task, idempotency của Apply thuộc hợp đồng riêng.

Khi `409`, UI đọc lại Sprint/Task hoặc DEV task list với revision mới, giữ draft PM nếu phù hợp và để người dùng xác nhận lại. `404` từ DEV update tải lại danh sách, bỏ Task đã mất quyền. Khi mất kết nối hoặc `503`, GET đối chiếu kết quả thấy được trước mọi ghi tiếp theo. Không thay revision của payload để auto replay. Chỉ báo success sau response xác nhận hoặc sau khi tải lại xác nhận trạng thái người dùng yêu cầu. [Ca nghiệm thu](../checklists/acceptance.md).

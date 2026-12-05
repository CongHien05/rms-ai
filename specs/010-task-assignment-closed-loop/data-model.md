# Data model và migration — Milestone 010

**Thiết kế Gate 2.** Tên vật lý theo các entity đang dùng và DDL 009. Verify kiểu/collation thực trên clone trước khi chạy. [Plan](plan.md) · [API](contracts/task-workflow-api.md).

## Task và các quan hệ

| Trường chuẩn | Kiểu và ràng buộc |
| --- | --- |
| `Task.assigneeEmployeeId` | UUID nullable, mặc định `NULL`. Kiểu, length, character set và collation giống `employees.id` thực tế. FK `FK_tasks_assignee_employee` đến Employee, `ON DELETE RESTRICT ON UPDATE RESTRICT`. Một cột duy nhất cho một Task chứa tối đa một assignee, Employee có thể nhận nhiều Task. Index `IDX_tasks_assignee_employee` cho DEV own lookup. Không backfill. |
| `Task.workflowRevision` | `INT UNSIGNED NOT NULL DEFAULT 0`. Số nguyên từ `0` đến `4294967295`, gửi dưới dạng JSON number. Tạo Task dùng 0. Tăng 1 đúng một lần cho mỗi commit thực sự đổi status, deadline, estimatedHours hoặc assignee. So revision trước bất kỳ update/no-op nào sau kiểm quyền. Không wrap. Từ chối thay đổi tại trần với lỗi chuẩn `409 TASK_REVISION_EXHAUSTED`, cần xử lý dữ liệu có kiểm soát nếu thực sự xảy ra. |
| `Task.status` | Giữ `VARCHAR(20)`, mặc định `TODO` và enum `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE`. [Ma trận và quy tắc ghi](contracts/status-transitions.md). |
| `Task.dueDate` | Giữ `DATE NULL`, request ngày lịch hợp lệ `YYYY-MM-DD`, `null` xóa và omit giữ giá trị. Không bắt buộc cùng tuần với Allocation. |
| `Task.estimatedHours` | Giữ `DOUBLE NULL`, số JSON hữu hạn dương hoặc `null`, omit giữ giá trị. Chỉ là số giờ ước tính. |

`Task.id`, `sprintId`, `title`, quan hệ Sprint→Project→`pmAccountId` giữ nguyên. DEV liên kết qua `UserAccount.employeeId` duy nhất. Assignment tồn tại khi tài khoản assignee mất hiệu lực, nhưng chỉ tài khoản active liên kết đúng mới đọc được ngữ cảnh hoặc ghi trạng thái. PM có thể bỏ/đổi trên Task chưa DONE. `ProjectAllocation` giữ `projectId`, `employeeId`, `skillId`, `weekStart` và `hoursExact`, đọc bằng Project/Employee/tuần. Eligibility sử dụng Allocation đã Apply theo quan hệ này. Availability, Decision, Skill và giờ exact legacy không có phép ghi từ Assignment. [Task entity](../../backend/src/tasks/task.entity.ts) · [UserAccount](../../backend/src/auth/user-account.entity.ts) · [Allocation entity](../../backend/src/projects/allocations/project-allocation.entity.ts).

Chọn cột nullable trên Task vì một row đủ giữ assignment và revision đồng bộ với status. Giữ ý tưởng bảng Assignment riêng cho lúc có yêu cầu lịch sử/nhiều assignee. Kiểm `EXPLAIN` DEV own lookup và Eligibility với index Allocation hiện hành, chỉ mở rộng index sau khi thấy nhu cầu trong rehearsal.

## Migration trên bản sao 009

1. Chụp trạng thái schema và digest sắp thứ tự theo khóa chính của toàn bộ bảng nghiệp vụ trước nâng cấp. Chỉ lưu aggregate/digest, không xuất credentials, token hoặc row nhạy cảm vào hồ sơ. Bao gồm Task, Sprint, Project, Employee/Skill/link/Availability, UserAccount/AuthSession, Decision/Decision evidence, Allocation/ApplicationResult và migration ledger. So kiểu, engine, FK, index và MariaDB version của clone. Dùng ứng viên baseline có tám migration, `synchronize: false`, `migrationsRun: false`.
2. Thêm migration thứ chín trong `backend/src/database/migrations/` và đăng ký ở `database.config.ts`. Dùng một `ALTER TABLE tasks` cho cột assignee, revision, index và FK nếu MariaDB đích tương thích. Xác minh thuật toán DDL, thời gian giữ metadata lock và khả năng chạy với fixture 007, showcase 008/009. Chọn TypeORM `--transaction each` theo quy trình hiện có. MariaDB implicit commit DDL, rehearsal phải bao gồm trường hợp DDL đã xong nhưng migration ledger chưa ghi.
3. So count/digest các cột legacy và row PK trước/sau. Mọi Task hiện có giữ nguyên status, date, estimate và nhận đúng `NULL`/`0`. Không tạo Assignment từ Allocation. Chạy smoke PM đọc/tạo/sửa, kiểm DEV empty và re-run seed theo hợp đồng cũ trên schema tách biệt khi kiểm tương thích. Kiểm seed 007 và showcase 008/009 giữ ID/digest theo fixture, không đụng bản trải nghiệm.

## Phục hồi và rollback

- **Lỗi DDL/ledger.** Dừng ghi, đối chiếu `information_schema` và migration ledger trên clone. Diễn tập phục hồi từ snapshot khi DDL đã áp dụng một phần hoặc ledger không khớp. Chỉ cho phép chạy lại một migration khi schema khớp trạng thái đầu vào hoặc có bước hoàn tất được review. Không ghi ledger thủ công để bỏ qua lỗi.
- **Rollback app khi đã có phân công.** Ưu tiên giữ cột/FK/index additive. Dừng Task writes trong thời gian chạy backend cũ để tránh tạo các cập nhật không có revision. Giữ bản sao assignee/revision, đối soát với trường legacy và lên lại đồng bộ Backend/Frontend. Nếu có ghi từ writer cũ, không mở lại bình thường cho tới khi đối soát và vô hiệu revision đã phát trước đó bằng quy trình phục hồi được review.
- **Migration `down`.** Rehearsal trên clone gỡ FK, index và cột bổ sung, sau đó đối chiếu digest cột legacy và thử migrate lại. Schema rollback có thể loại bỏ toàn bộ dữ liệu Assignment/revision đã phát sinh. Dùng quy trình backup/restore đã kiểm chứng để phục hồi dữ liệu production. [Tiền lệ 006](../006-apply-allocation/quickstart.md) · [Hướng dẫn Gate 3](quickstart.md).

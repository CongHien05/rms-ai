# Data model — Milestone 013

**Trạng thái** · Thiết kế đề xuất. [Đặc tả](spec.md) · [Kế hoạch](plan.md) · [Outcome contract](contracts/outcome-collection.md)

## Schema hiện hành

`Project → Sprint → Task`. Task có `assigneeEmployeeId`, `status`, `dueDate`, `estimatedHours` và `workflowRevision`. `Employee ↔ Skill`, account DEV active và `EmployeeAvailability` cung cấp eligibility. Allocation theo Employee–Project–Skill–Week gắn một Decision. Evidence 006 lưu giờ exact và semantics. Risk lưu lịch sử assessment riêng. Schema chưa có lịch sử Assignment và outcome ở cấp Task. [Data Audit](data-audit.md)

## TaskWorkflowEvent

Một bảng InnoDB `task_workflow_events` append-only dùng cho chuyển trạng thái, assignment và deadline. Một hàng mô tả thay đổi thực sự đã commit của một Task revision. Ghi cả sửa estimatedHours để kiểm tra chuỗi revision. Đề xuất composite primary key `(taskId, workflowRevision)`; prefix `taskId` phục vụ timeline. Index thời gian hỗ trợ kiểm watermark/retention. Kiểm kiểu, charset và collation theo Task ID thật trước khi tạo FK. Không dùng cascade xóa journal. Employee UUID trong fact nội bộ có quyền hạn, không đưa vào feature. Cố ý không dùng FK Employee ở các state lịch sử để giữ ngữ nghĩa khi record nguồn đổi; áp dụng policy giả danh/xóa đã duyệt.

| Trường canonical | Kiểu và ràng buộc |
| --- | --- |
| TaskWorkflowEvent.taskId | UUID, NOT NULL, FK RESTRICT đến `tasks.id`, phần đầu PK. |
| TaskWorkflowEvent.workflowRevision | INT UNSIGNED, NOT NULL, post-write revision >0, phần hai PK. Bản ghi thông thường phải liền sau revision trước của Task. |
| TaskWorkflowEvent.occurredAt | DATETIME(6) UTC, NOT NULL, lấy từ DB trong giao dịch. Cùng timestamp có thứ tự revision. Đây là lúc ghi sự kiện trong transaction, không phải timestamp COMMIT. |
| TaskWorkflowEvent.beforeState | JSON object NOT NULL theo schema v1, chỉ gồm `assigneeEmployeeId: UUID/null, status: TODO/IN_PROGRESS/BLOCKED/DONE, dueDate: YYYY-MM-DD/null, estimatedHours: finite number/null`. Fact legacy giữ số hữu hạn dù ngoài điều kiện chấm; feature ML chỉ nhận estimate dương hợp lệ. |
| TaskWorkflowEvent.afterState | JSON object NOT NULL, cùng shape. Ít nhất một field khác beforeState. |
| TaskWorkflowEvent.assignmentSnapshot | JSON object nullable, chỉ hiện diện khi assignee đổi sang Employee khác non-null. Schema v1 ghi provenance, gốc deadline, thời gian, pre-state + revision và nguồn bối cảnh. Feature unavailable được biểu diễn rõ, không bịa giá trị. |
| TaskWorkflowEvent.inferenceProvenance | JSON object nullable, chỉ hiện diện trên event mở episode khi có một liên kết AI-origin đã xác minh. Lưu nguồn, version và tham chiếu đến pre-Apply snapshot có provenance; giá trị dự đoán chỉ khi ML thực sự chấm. |

Cột before/after không chứa title, displayName, email, actor token hoặc secret. `assignmentSnapshot` chỉ chứa identity cần tham chiếu nội bộ, deadline gốc, thông tin quan sát và feature phục vụ mục đích được duyệt. Giới hạn payload, ACL và state transition mô tả ở [Outcome contract](contracts/outcome-collection.md).

## DecisionAvailabilityEvidence

| Trường canonical bổ sung | Kiểu và ràng buộc |
| --- | --- |
| DecisionAvailabilityEvidence.taskContext | JSON object nullable, schema `ai-task-origin-v1`, tối đa 4096 byte canonical UTF-8; chỉ từ v3 đã xác thực. Legacy v1/v2 giữ null. Bao gồm Task/revision, ngày/tuần, fingerprint, giờ exact và giới hạn provenance của [hợp đồng nghiệp vụ](contracts/ai-task-recommendation-api.md). |

Giữ quan hệ evidence hiện có với Decision. Provenance ghi cùng evidence, không tạo endpoint chỉnh sửa. Task origin phục vụ recheck cho Decision/Apply nguồn AI, và hỗ trợ đối chiếu linkage sang Assignment. Không thêm thay đổi vào bảng Task, Allocation, hay Risk.

## Lifecycle và transaction

```mermaid
erDiagram
    PROJECT ||--o{ SPRINT : contains
    SPRINT ||--o{ TASK : contains
    TASK ||--o{ TASK_WORKFLOW_EVENT : journals
    PM_DECISION ||--o| DECISION_AVAILABILITY_EVIDENCE : has
    PM_DECISION ||--o| PROJECT_ALLOCATION : applied_as
```

- `TaskWriter.run` khóa accounts có thứ tự, session, Project, Sprint và Task như hiện hành. Dùng cùng `EntityManager` và transaction READ COMMITTED. Sau CAS đổi revision, insert journal trước precommit rollover và commit. Một reassignment đóng episode cũ và mở episode mới từ cùng event. No-op trả Task cũ; conflict, lỗi journal, rollover và rollback không sinh event đã commit. Khi commit không rõ kết quả, reread trước retry.
- Ghi snapshot trước giao với nguồn và revision dưới lượt ghi Task. Không gọi HTTP/ML, aggregate dài hay giữ thêm khóa Employee trong TaskWriter. Thiếu thông tin feature làm snapshot incomplete, còn hành vi validation Assignment hiện hành tự quyết định việc giao.
- Nếu liên kết một Allocation AI-origin đã Apply khớp duy nhất với Project, Task, revision trước giao, Employee, W0 và Skill được xác thực, có thể đối chiếu nguồn ranking. Nhiều bản ghi khớp hoặc thiếu bằng chứng → không gắn attribution. Snapshot pre-Apply của model và snapshot pre-Assignment được bảo quản riêng, vì Apply đã thay đổi allocated/remaining.
- Episode là projection từ event mở sang event đổi/bỏ người hoặc thời điểm quan sát, định danh `taskId + startRevision`. Giữ deadline tại event mở và lấy status ở trước nửa đêm kế tiếp theo Asia/Ho_Chi_Minh. Dùng chuỗi revision đầy đủ và watermark quan sát sau cutoff để xác nhận completeness. Ca transaction có thể băng qua cutoff và thiếu bằng chứng commit đúng phía giữ `UNKNOWN` nếu có thể đổi nhãn hoặc attribution. Chỉ derivation, không cập nhật bảng label riêng. `PENDING` khi chưa chín, `UNKNOWN` khi thiếu gốc/lịch sử, `CENSORED` khi đổi/bỏ người trước khi outcome quy được, `MATURE` mới có 0/1 theo trạng thái cutoff. Mọi snapshot thiếu lịch sử rollout hoặc sau rollback writer bị loại khỏi train.

## Di trú và phục hồi

1. Kiểm kiểu/collation, engine và migration ledger trên clone. Chụp backup và thử restore trước DDL; DDL MariaDB có implicit commit. Tạo bảng additive, index và cột nullable. Chưa viết lịch sử hồi tố. Các row Task và Decision cũ tiếp tục đọc.
2. Triển khai writer mới đồng nhất, không để writer cũ và mới cùng ghi trong khoảng thu thập. Chỉ bật journal cho môi trường synthetic được duyệt. Lưu mốc rollout để kiểm watermark. Bật reader/guards và nghiệm thu cấu hình trước mở UI/inference.
3. Để rollback nhanh, tắt UI/AI scoring, giữ guards/evidence v3 và writer/journal. Nếu quay binary cũ, phải bảo toàn lookup lịch sử, chặn xử lý v3 dở dang theo phương án đã duyệt và ghi khoảng trống quan sát. Nếu sau này phải bỏ schema, sao lưu journal/provenance, diễn tập down/restore trên clone; không khôi phục snapshot cũ đè Task/Allocation đã ghi hợp lệ sau cutover.
4. Đề xuất giữ dataset và journal synthetic theo vòng đời fixture cô lập. Với dữ liệu thật, quyền đọc phục vụ nghiệp vụ và tài khoản analyst giả danh tách riêng; retention, thủ tục xóa và export chờ phê duyệt. Không bật API export.

### ProjectAllocation.aiTaskId

UUID nullable từ origin v3 đã xác thực. Unique index trên ProjectAllocation.projectId, ProjectAllocation.aiTaskId và ProjectAllocation.weekStart bảo vệ một Apply AI nguồn Task theo tuần dưới concurrency. Legacy áp dụng NULL và giữ ràng buộc decisionId hiện hành. Khóa này xác định provenance; capacity vẫn thuộc Employee–Week.

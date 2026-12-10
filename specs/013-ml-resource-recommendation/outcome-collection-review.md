# Outcome Collection — Hồ sơ review trước Gate 3

**Trạng thái** · Thiết kế đề xuất. Không có migration, backfill, ghi journal hay export dữ liệu thật trong Application Integration. Schema và CAS nghiệp vụ vẫn là baseline hiện hành.

## Proposed migration

Đề xuất một migration additive kiểm tra engine InnoDB, migration ledger, kiểu và collation của Task ID và bảng evidence hiện hữu. DDL MariaDB có implicit commit. Sao lưu và diễn tập restore trên clone; đo thời gian khóa DDL trước khi duyệt thực địa.

| Thay đổi đề xuất | Kiểu, constraint và tương thích |
| --- | --- |
| Tạo bảng `task_workflow_events` | FK `taskId` tới `tasks.id` dùng chính xác kiểu/collation runtime, RESTRICT thay vì cascade. Khóa chính `(taskId, workflowRevision)` với revision INT UNSIGNED >0. `occurredAt` DATETIME(6) UTC, index thời gian phục vụ audit/reconciliation có giới hạn. |
| Cột facts | `beforeState` và `afterState` JSON NOT NULL, strict typed với assignee, status, deadline và estimate hiện có. Snapshot model không dùng định danh cá nhân làm input. |
| Cột semantics | `assignmentSnapshot` và `inferenceProvenance` JSON nullable. Snapshot mở episode có năm trường theo [contract hiện hành](contracts/outcome-collection.md#snapshot-và-provenance). Revision trước giao lấy từ revision event trừ một. Feature trước Apply nằm trong `inferenceProvenance.origin` khi xác minh được liên kết duy nhất. |
| Bảng evidence | Cột `taskContext` JSON nullable strict `ai-task-origin-v1` với kích thước bounded. Row v1/v2 giữ null. Việc thêm cột và enable v3 độc lập với quyền mở logging thật. |

Bảng và cột được tạo trước khi bật writers nếu được duyệt. Các Task cũ vẫn đọc và sửa với cùng schema. Không backfill timestamp hay outcome cho Task DONE cũ. Bật journal trên demo xác minh synthetic trước. Khi phải rollout writers, tránh hai binary ghi xen kẽ nếu muốn quan sát đủ. Ghi mốc rollout và watermark. Snapshot thật chưa đưa vào training cho đến khi review policy và chất lượng dữ liệu.

## Journal contract và idempotency

- Chỉ TaskWriter có thẩm quyền tạo event. Cùng `EntityManager` và transaction hiện hành, sau CAS thành công và trước kiểm tra rollover/commit, tạo đúng một event đính kèm revision mới. Append-only, không ghi event cho no-op hoặc replay, không ghi thành công khi update/insert bị rollback.
- Một event chứa before/after cho assign, reassign, unassign, deadline hoặc chuyển trạng thái. Reassignment đóng episode trước và mở episode mới theo cùng revision, original deadline được chốt lúc mở. Reopen đọc từ status chuyển khỏi DONE. Capture Task revision trước/sau, timestamp UTC và nguồn tương ứng. Không gọi ML/network trong writer.
- Nếu có provenance AI, lấy bằng chứng server khớp một Allocation cùng Project–Employee–Task–week/revision; nếu thiếu hoặc trùng thì journal vẫn có thể ghi event assignment hợp lệ với provenance null. Giữ snapshot trước Apply và trước Assignment tách riêng. Không suy ra outcome từ điểm hay ACCEPT/REJECT.
- Khi gặp unique violation hoặc lỗi journal, rollback cùng Task, không báo thành công từng phần. Nếu kết quả commit chưa rõ, đọc lại Task/revision và event trước retry. Permission của Assignment và DEV status không thay đổi.

## Projection theo cutoff

Episode được nhận diện bằng Task và revision mở, có original deadline. Cutoff là trước 00:00 ngày kế tiếp theo Asia/Ho_Chi_Minh. Chỉ gán label khi đủ timeline, gắn được người thực hiện và watermark đã đi qua cutoff. DONE tại cutoff là 1, chưa DONE là 0 nếu quan sát đủ. Reopen hoặc đổi deadline sau cutoff không thay nhãn gốc. Khi đổi/bỏ người trước lúc xác nhận outcome, episode cũ censored. Khi chưa tới hạn, dùng pending. Thiếu deadline, Task legacy thiếu event, hoặc không xác định được commit trước cutoff khi transaction băng qua mốc, dùng unknown. Không tăng data bằng timestamp giả.

## Access, retention và rollback

- Đề xuất quyền đọc dựa theo mục đích và scope; PM chỉ ngữ cảnh Project của mình, bộ phân tích cần quyền riêng, không mở export công khai. Tách mapping định danh khỏi dữ liệu giả danh, không log payload model, token hoặc thông tin Task ngoài scope. Chuẩn bị review retention/xóa theo phạm vi và quy định nội bộ trước mở dữ liệu thật.
- Rollback thường chỉ tắt writer/flag mới và giữ bảng additive để phục hồi. Giữ guard và reconcile cho bằng chứng v3 đã tồn tại. Khi có khoảng trống do writer cũ hoạt động, đánh dấu episode không được dùng học. Với yêu cầu bỏ schema, backup riêng journal/evidence, thử down/restore bằng clone và bảo toàn lịch sử Task/Decision/Allocation đã commit.
- Nghiệm thu cần migration rehearsal trên DB synthetic cô lập, hai-session race, ghi trùng/no-op, rollback/cutoff gần nửa đêm và ma trận ACL, chưa chạy trong phase này.

[Schema đề xuất](data-model.md) · [Contract outcome](contracts/outcome-collection.md) · [Lock-order và Apply](evidence-v3-review.md)

## Điều kiện projection ở Gate 3

Projection nhận các lần đọc đã commit quanh nửa đêm Việt Nam từ nguồn quan sát được kiểm chứng. Cùng revision và trạng thái ở hai phía cutoff đủ để loại khoảng mơ hồ. Journal chỉ ghi thời điểm câu lệnh trong giao dịch. Khi các lần quan sát không phủ mốc cutoff hoặc revision bị đứt, kết quả giữ UNKNOWN. Mỗi episode dùng deadline tại lúc bắt đầu. Phase hiện tại không lập lịch đọc hay phát hành export.

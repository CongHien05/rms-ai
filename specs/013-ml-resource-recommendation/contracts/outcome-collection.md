# Contract — Outcome collection và label

Nguồn authoritative là TaskWriter trong transaction Task, không có public outcome/export API trong P0. [Data model](../data-model.md) · [D013-03 và D013-05](../decisions.md)

## Khi nào ghi

| Thao tác hiện hành | Event |
| --- | --- |
| PM giao từ null sang Employee hoặc đổi từ Employee A sang B | Ghi đúng một post-revision event; nếu A tồn tại thì cùng event đóng episode A, nếu B non-null thì mở episode B và chụp pre-assignment snapshot. |
| PM bỏ giao | Một event đóng episode. |
| PM hoặc DEV đổi status, deadline hoặc ước lượng theo quyền hiện hành | Một event khi có thay đổi thật. DONE/reopen đọc từ before/after. Giữ deadline gốc episode dù deadline hiện hành đổi. |
| Tạo Task, no-op, replay giữ revision, stale revision, rollback | Task mới có revision 0/assignee null theo baseline; các ca này chưa tạo workflow event. Nếu retry thấy revision cũ đã commit, dùng luồng đối chiếu Task hiện hành. |

Chỉ dùng manager/transaction từ TaskWriter. Một lỗi insert journal làm rollback Task update; exception/receipt theo contract Task hiện hành. Lấy timestamp UTC từ DB và dùng revision để sắp thứ tự. Trường hợp đổi cùng lúc nhiều field vẫn chỉ một event. Khoá actor/role, Project/Sprint/Task và rollover kiểm theo 010. Không thêm gọi mạng hay model vào transaction.

## Snapshot và provenance

`assignmentSnapshot` là JSON nullable. Event mở episode (`ASSIGNED` hoặc `REASSIGNED`) lưu đúng năm trường sau. Mọi event khác lưu `null`.

| Trường | Kiểu và nguồn |
| --- | --- |
| `episodeId` | Chuỗi `<taskId>:<workflowRevision>` dùng revision sau cập nhật. |
| `assignmentTimestamp` | Chuỗi ISO UTC có 6 chữ số phần giây lấy từ DB, cùng mốc ghi với `occurredAt`. |
| `originalDeadline` | `YYYY-MM-DD` hoặc `null`, từ `beforeState.dueDate`. |
| `estimatedHours` | Số hoặc `null`, từ `beforeState.estimatedHours`. |
| `weekStart` | `YYYY-MM-DD`, ngày đầu tuần Việt Nam tại mốc ghi. |

Trạng thái trước giao nằm ở `beforeState` cùng event. Revision trước giao là `workflowRevision - 1`. Nguồn được ghi ở cột `provenance = SYNTHETIC_TASK_WRITER_V1`. Feature phục vụ inference thuộc provenance trước Apply. [Kiểu dữ liệu](../../../backend/src/tasks/task-workflow-event.entity.ts) · [Task Journal](../../../backend/src/tasks/task-workflow-journal.ts)

`inferenceProvenance` lưu `{ decisionId, allocationId, origin }` hoặc `null`. Giới hạn JSON UTF-8 là 4096 byte. `origin` là ngữ cảnh từ Evidence v3 đã xác minh (`version: ai-task-origin-v1`, `source: ML`) với feature pre-Apply, model version, schema version, artifact digest và probability. Writer kiểm liên kết Allocation cùng Project và tuần khớp Task, revision trước giao, Employee, Skill và giờ exact. Liên kết thiếu, mơ hồ, sai hoặc vượt giới hạn giữ `null`. [Kiểu AI origin](../../../backend/src/projects/ai-task-origin.ts)

## Projection label v1

1. Tái dựng episode từ event assignee đổi sang non-null. Episode ID là Task + revision bắt đầu. Đọc timeline theo revision và mốc DB UTC; kiểm continuity, watermark thu thập và trạng thái tại cutoff. Task legacy đang giao không có event mở được xác nhận thì unknown.
2. Cutoff tính tới hết ngày deadline gốc theo Asia/Ho_Chi_Minh, nghĩa là xét sự kiện có timestamp **nhỏ hơn** nửa đêm địa phương kế tiếp. Event đúng nửa đêm nằm ngoài cutoff. Điều kiện quan sát phải có watermark vượt cutoff và timeline hoàn chỉnh. `occurredAt` trước cutoff chỉ xác định thời điểm ghi event trong transaction. Nếu một thay đổi ảnh hưởng nhãn hoặc attribution có thể commit sau cutoff và không có snapshot đã quan sát commit trước cutoff hay bằng chứng tương đương, giữ unknown; không lấy watermark sau cutoff làm bằng chứng về thời điểm commit. Simulator có thể xác định trực tiếp mốc commit theo thiết kế mô phỏng.
3. Nếu assignee đổi/bị bỏ và chưa thể quy kết outcome tại cutoff, episode censored. Với episode còn quy kết được, DONE tại cutoff nhận 1; chưa DONE và theo dõi đủ nhận 0. Reopen trước cutoff được replay. Reopen sau cutoff và deadline sửa không ghi lại nhãn gốc. Nếu thiếu deadline hoặc gốc episode/sự kiện, dùng unknown; nếu chưa chín dùng pending (trừ ca censored/unknown đã xác định). Thiếu deadline, Task ngoài P0 hoặc assignment đã quá hạn ở mốc giao không vào tập demo classifier. Hiện chưa có state hủy.
4. Dẫn provenance tới manifest dataset, ghi cutoff và phạm vi loại trừ. ACCEPT/REJECT và giờ Allocation không dùng làm label. Không gán outcome cho người chưa được giao. Lịch sử PM/DEV chỉ dùng trong phạm vi quyền đã duyệt.

## Truy cập và retention

Trong demo, dùng synthetic schema riêng, đọc journal qua tài khoản vận hành giới hạn. Quyền truy cập dữ liệu thật, TTL lưu giữ/xóa, mapping pseudonym và quy trình export còn chờ chấp thuận. Đề xuất analyst nhận snapshot giả danh có mục đích đã duyệt, giới hạn phạm vi và ghi audit. Khoá nối Employee giữ riêng. Chính sách được phê duyệt cần giải quyết việc xóa theo episode mà không biến khoảng thiếu quan sát thành label 0. Không mở public export hay retraining tự động.

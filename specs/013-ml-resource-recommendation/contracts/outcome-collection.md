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

Payload snapshot v1 giới hạn 4096 byte UTF-8, dùng schema strict. Lưu `capturedAt`, `preRevision`, `originalDeadline` nullable, `source: TASK_WRITER_V1`, `availabilityStage: PRE_ASSIGNMENT`, bối cảnh Project/Task và `features` có marker `INCOMPLETE` khi thiếu. Chụp Task state trước thay đổi; deadline gốc bằng hạn ngay lúc giao, nếu transaction tương lai hỗ trợ thay deadline và assignee một lần thì snapshot phân biệt hai mốc. Giữ hai vai trò PM và DEV viết status theo quyền nguồn. Journal chỉ thu dữ liệu tối thiểu cần tái dựng event.

`inferenceProvenance` v1 giới hạn 4096 byte, nullable. Tra cứu từ Allocation cùng Project và tuần đã commit và provenance v3 khớp Task, pre-revision và Employee. Ghi linkage duy nhất đã xác thực với `decisionId`, `allocationId`, `source: ML/RULE_BASED`, snapshot trước Apply, artifact/version/schema và probability nếu ML. Không gắn model từ client, match lỏng hoặc nếu có nhiều nguồn có thể quy kết. Assignment manual tiếp tục hoạt động nếu thiếu provenance. Không học model dự đoán trước Apply bằng vector chụp sau Apply ngay trước Assignment vì remaining/allocated đã khác. Lọc dữ liệu huấn luyện real theo nguồn đã được phê duyệt và tối thiểu phải có feature capture hợp lệ trước Apply cùng label chín.

## Projection label v1

1. Tái dựng episode từ event assignee đổi sang non-null. Episode ID là Task + revision bắt đầu. Đọc timeline theo revision và mốc DB UTC; kiểm continuity, watermark thu thập và trạng thái tại cutoff. Task legacy đang giao không có event mở được xác nhận thì unknown.
2. Cutoff tính tới hết ngày deadline gốc theo Asia/Ho_Chi_Minh, nghĩa là xét sự kiện có timestamp **nhỏ hơn** nửa đêm địa phương kế tiếp. Event đúng nửa đêm nằm ngoài cutoff. Điều kiện quan sát phải có watermark vượt cutoff và timeline hoàn chỉnh. `occurredAt` trước cutoff chỉ xác định thời điểm ghi event trong transaction. Nếu một thay đổi ảnh hưởng nhãn hoặc attribution có thể commit sau cutoff và không có snapshot đã quan sát commit trước cutoff hay bằng chứng tương đương, giữ unknown; không lấy watermark sau cutoff làm bằng chứng về thời điểm commit. Simulator có thể xác định trực tiếp mốc commit theo thiết kế mô phỏng.
3. Nếu assignee đổi/bị bỏ và chưa thể quy kết outcome tại cutoff, episode censored. Với episode còn quy kết được, DONE tại cutoff nhận 1; chưa DONE và theo dõi đủ nhận 0. Reopen trước cutoff được replay. Reopen sau cutoff và deadline sửa không ghi lại nhãn gốc. Nếu thiếu deadline hoặc gốc episode/sự kiện, dùng unknown; nếu chưa chín dùng pending (trừ ca censored/unknown đã xác định). Thiếu deadline, Task ngoài P0 hoặc assignment đã quá hạn ở mốc giao không vào tập demo classifier. Hiện chưa có state hủy.
4. Dẫn provenance tới manifest dataset, ghi cutoff và phạm vi loại trừ. ACCEPT/REJECT và giờ Allocation không dùng làm label. Không gán outcome cho người chưa được giao. Lịch sử PM/DEV chỉ dùng trong phạm vi quyền đã duyệt.

## Truy cập và retention

Trong demo, dùng synthetic schema riêng, đọc journal qua tài khoản vận hành giới hạn. Quyền truy cập dữ liệu thật, TTL lưu giữ/xóa, mapping pseudonym và quy trình export còn chờ chấp thuận. Đề xuất analyst nhận snapshot giả danh có mục đích đã duyệt, giới hạn phạm vi và ghi audit. Khoá nối Employee giữ riêng. Chính sách được phê duyệt cần giải quyết việc xóa theo episode mà không biến khoảng thiếu quan sát thành label 0. Không mở public export hay retraining tự động.

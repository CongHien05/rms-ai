# Benchmark và nghiệm thu 005

**Đặc tả fixture v1 cho Gate 2 Review.** Khóa dữ liệu cố định, thuật toán sinh,
seed và điều kiện đạt dưới đây trước implementation. Các giới hạn và ngưỡng ở cuối đã được duyệt. Các phép đo runtime thuộc lượt triển khai.

## Ca cố định

Sử dụng mã Employee, Skill bên dưới theo thứ tự chuẩn; chuyển sang UUID
cố định trong fixture, giữ thứ tự tên và Unicode NFC. Quỹ trong bảng là D1
sau phân bổ đã commit, trừ nơi có mô tả khác.

| ID | Snapshot hoặc thao tác | Kỳ vọng |
| --- | --- | --- |
| B01 | A=4, B=4. X cần 4 (A/B), Y cần 4 (A). Nhập X rồi Y. | Recommendation tuần tự 4, greedy ít ứng viên 8, tối ưu 8. |
| B02 | A=6, B=3, C=1, D=1. X cần 4 (A/B), Y cần 6 (A/C/D). Nhập X rồi Y. | Hai baseline chia giờ đạt 8. Tối ưu 10, vector theo cặp X-A, X-B, Y-A, Y-C, Y-D là 2,2,4,1,1. |
| B03 | Một Skill cần 6, A=3/B=3 cùng hợp lệ. | 6 giờ, hai gợi ý, mỗi gợi ý 3 giờ. |
| B04 | Một Skill cần 4 không có liên kết Employee; biến thể chỉ có Employee quỹ 0, null/sai tuần và quỹ âm. | 0 đáp ứng, 4 thiếu, mỗi ca giữ nguyên trạng thái nguồn tương ứng và không tạo gợi ý. |
| B05 | A khai báo 10 giờ, đã commit 4 ở Project khác, có X/Y cùng cần 4; thêm ACCEPT chưa Apply. | Tối đa 6 cho A, tổng thiếu 2, ACCEPT chưa Apply không giảm quỹ. Không lộ nguồn Project. |
| B06 | A khai báo 0,3, đã commit 0,1, có X/Y cùng cần 0,1. Biến thể có tổng nhiều hơn max double. | Mỗi gợi ý 0,1 exact, tổng 0,2. Tổng lớn serialize dạng đơn vị nguyên; không Infinity, rounding hoặc quỹ vượt. |
| B07 | A và B đều 1 giờ, đều có X/Y mỗi nhu cầu 1, hai tên Unicode đồng hạng sau chuẩn hóa. Hoán vị input/DB. | Vector canonical giống nhau, ID phân xử bằng ASCII; oracle kiểm thứ tự cặp. |
| B08 | Rỗng, Skill trùng/cross-Project, tuần sai/quá khứ, giờ sai miền, dưới/đúng/trên limit, input đồ thị quá lớn. | Validator hoặc limit trả lỗi rõ, không cắt bớt tập ứng viên và không chạy solver khi vượt giới hạn. Dùng cap Gate 2. |
| B09 | CPU-bound worker thật kẹt quá 2 giây, thêm GET nhẹ song song, response đến muộn hoặc worker lỗi. | Timeout được trả, worker bị dừng có bằng chứng exit, slot được thu hồi, request nhẹ còn phục vụ được, không chấp nhận kết quả đến muộn. |
| B10 | PM chủ Project và PM khác, HR, DEV, phiên hết hạn, Origin sai hoặc đổi owner trong khi solver chạy. | 401/403 theo 002, không đọc dữ liệu trước Auth/ownership, không trả dữ liệu/proof sau khi đổi quyền. |
| B11 | A quỹ 8, X=5/Y=3 cùng Employee. Apply X, thử quyết định mới hoặc Apply ACCEPT cũ cho Y. | Giữ lịch sử, 003 `STALE_SIMULATION`, 006 `STALE_ALLOCATION` dù còn đúng 3 giờ. Ca thiếu giờ trả mã tương ứng. |
| B12 | POST Apply mất phản hồi sau commit, GET đối chiếu APPLIED rồi replay; ca rollback; ca 1 giờ trừ `1e-17`. | Chỉ trừ giờ đã commit một lần theo allocation ID, giữ phần exact, không tự trừ khi chưa rõ hoặc rollback. Chặn handoff ca không round-trip. |
| B13 | 005 success, empty, failed và timeout, sau đó fallback Recommendation nhưng không đi bước Apply. | Đối chiếu snapshot DB cô lập trước/sau. Không đổi Employee, ProjectAllocation, ApplicationResult, PMDecision hay evidence. |

## Đối chứng và bộ sinh khóa trước implementation

- Baseline 1 xét nhu cầu theo thứ tự nhập. Baseline 2 sắp theo số ứng viên
  quỹ dương ban đầu, ít trước, hòa theo Skill ID. Với mỗi nhu cầu, lặp đúng
  thứ hạng Recommendation theo `min(quỹ giả định, giờ còn thiếu)`, tên
  locale `vi`, Employee ID. Lấy người đầu và trừ exact, chọn tiếp cho tới
  hết nhu cầu hoặc quỹ. Không gọi API có side effect. So cùng snapshot và
  mô hình chia giờ Q02-B. Hai baseline gốc một người trong báo cáo trước
  chỉ là dữ liệu lịch sử minh họa; B02 dùng hai baseline đã mở rộng giống nhau.
- LCG uint32 xác định `next = (1664525 × state + 1013904223) mod 2^32`.
  Seed oracle `701005`. Sinh 64 ca theo một chuỗi liên tục. Mỗi ca lấy lần
  lượt `n = 1 + next() % 3`, `m = 1 + next() % 3`; tiếp theo n quỹ
  `next() % 4`, m nhu cầu `1 + next() % 4`, rồi n×m cạnh theo Employee
  trước, Skill sau. Tạo cạnh nếu `next() % 5 < 3`. Đơn vị 0,1 giờ cho mọi
  giá trị. Tên và ID tăng theo chỉ số. Oracle liệt kê từng cạnh từ 0 đến
  min(quỹ, nhu cầu) trên đơn vị nguyên, lọc giới hạn; lấy tổng lớn nhất và
  vector từ điển lớn nhất trong các nghiệm đồng hạng.
- Seed tải `702005`, reset theo mỗi cặp (5,1), (50,5), (100,20), (500,20).
  Sinh quỹ `1 + next() % 80`, nhu cầu `1 + next() % 100`, cạnh nếu
  `next() % 5 == 0`; vòng lặp/đơn vị như trên. Thêm độ dày 100% cùng quy
  mô để đo pha đồng hạng. Quy mô ngoài cap được đo solver riêng hoặc dùng
  làm ca từ chối HTTP, không coi là mức hỗ trợ đã duyệt.

## Tiêu chí đạt đã phê duyệt

- 0 vi phạm hard constraint, 0 sai khác quyền hoặc lộ Project, 0 ghi dữ liệu
  do 005. 100% ca oracle nhỏ hoàn tất và khớp tổng giờ, so cả vector tie.
- Mọi nghiệm hoàn tất trên đầu vào hợp lệ có mục tiêu ≥ mỗi baseline. Timeout
  được ghi riêng và không tính là nghiệm đạt. Không đặt mức tăng tùy ý.
- Kết quả giờ exact, deterministic với input tương đương sau chuẩn hóa.
  Solver bị ngắt thật sau deadline 2 giây, chứng minh bằng exit và request
  độc lập. Kiểm lại luồng 001/003/006 trong các ca B10–B13.
- Công bố p50/p95/max bằng nearest-rank trên 50 lần đo sau 10 warm-up cho mỗi
  cấu hình; tách cold start, timeout và số mẫu. Báo Node/ICU, OS, CPU, RAM,
  DB clone, số worker, số Employee/Skill/cạnh và hash fixture. Đo worker
  riêng và HTTP end-to-end, p95 HTTP bao gồm Auth/đọc nguồn/serialize.

## Giới hạn và ngưỡng đã duyệt

32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Hard timeout 2.000 ms. Mục tiêu p95 solver ≤500 ms và p95 HTTP ≤1.500 ms, đo từng lượt cô lập, ghi mức bão hòa riêng. Cấu hình nhiều hơn 30 nhu cầu, 500 Employee hoặc 15.000 cạnh chỉ dùng kiểm từ chối. Các ngưỡng là điều kiện nghiệm thu trước khi chạy.

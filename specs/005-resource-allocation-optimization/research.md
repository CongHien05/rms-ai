# Nghiên cứu thiết kế 005

## Maximum Flow và phạm vi chứng minh

**Quyết định kỹ thuật trình review.** Dùng Dinic trong TypeScript thuần làm
ứng viên chính. Mỗi snapshot có nguồn → Employee với capacity bằng quỹ exact
D1, Employee → Skill khi có liên kết hợp lệ với capacity là min(quỹ, nhu cầu),
và Skill → đích với capacity bằng giờ cần. Mỗi allocation suggestion dương
là luồng trên một cạnh Employee–Skill.

**Lý do.** Ánh xạ hai chiều giữa phương án khả thi và luồng bảo toàn từng
giới hạn. Max flow đạt tổng giờ đáp ứng lớn nhất, tương đương tổng giờ thiếu
nhỏ nhất tại snapshot đó. Kiểm tra độc lập capacity, bảo toàn luồng, tổng
exit/entry và lát cắt phía nguồn trên đồ thị dư. Chỉ công bố chứng nhận
khi tổng luồng bằng dung lượng lát cắt và phương án đã qua kiểm tra exact.
[Dinic 1970](https://www.cs.bgu.ac.il/~dinitz/D70.pdf) ·
[Max Flow–Min Cut và tính nguyên](https://ocw.mit.edu/courses/18-200-principles-of-discrete-applied-mathematics-spring-2024/mit18_200_s24_lec11-12.pdf).

**Phân xử đồng hạng.** Xếp cặp theo Skill UUID chuẩn hóa, tên locale `vi`
với cấu hình ICU cố định của build, rồi Employee UUID theo thứ tự ASCII.
Dùng thứ tự chuẩn cho cấu trúc đồ thị. Thứ tự duyệt chỉ tạo kết quả lặp lại.
Để giữ Q07-A như đã diễn giải trong review, sau max flow, tối đa hóa số giờ
trên từng cạnh theo thứ tự đó mà giữ nguyên tổng luồng và các cạnh đã khóa.
Với cạnh e đi từ u đến v, loại hai cung dư của e và các cạnh đã khóa, tìm
lượng luồng dư v → u tối đa bằng phần tăng còn khả dụng trên e, cộng chu
trình qua e rồi khóa e. Hai luồng cùng giá trị khác nhau bởi một tuần hoàn,
nên bước này tối đa hóa e trong tập nghiệm còn lại. Kiểm chứng bằng oracle
cho cả trị mục tiêu và vector đồng hạng. Có thể mất đến một lần max flow phụ
cho mỗi cạnh ứng viên. Đo cả pha này trong cùng hạn 2 giây. Nếu không đạt
ngưỡng, đưa chi phí và lựa chọn phân xử ra review trước khi đổi quy tắc.
Kết quả tối ưu về tổng giờ trên snapshot không chứng minh tác động đến xác
suất trễ, ưu tiên giữa Project hay chi phí.

**Phương án đối chiếu.** Giữ Recommendation hiện hành và greedy xét nhu
cầu ít ứng viên. LP mô hình hóa cùng bài toán nhưng tăng gánh kiểm sai số.
MILP hoặc CP-SAT chỉ có căn cứ nếu mô hình luồng không đáp ứng yêu cầu đã
duyệt. Q02-B cho chia theo giờ nên chưa cần biến chọn người rời rạc.

## Số giờ exact

Đọc `DecimalHours` và các phép cộng/trừ chuẩn 006. Với số dương
`coefficient × 10^exponent`, chọn `eMin` là số mũ nhỏ nhất của nhu cầu và
quỹ dương trong snapshot. Mọi capacity là số nguyên
`coefficient × 10^(exponent − eMin)`, giữ bằng BigInt từ chuẩn hóa đến
residual, objective, tie-break và certificate. So ordinal xác định trước,
không ép BigInt về Number. Đổi ngược bằng `eMin` rồi normalize về dạng
canonical. Với không có quỹ, dùng số mũ nhu cầu hoặc 0 nếu tập rỗng.

Miền từng lượng giờ theo 006 tối đa 672 ký tự và số mũ −324…308, giới hạn
dương tương thích `Number.MAX_VALUE` cho lượng dùng với 001. Chênh lệch số
mũ tối đa 632, một capacity hữu hạn theo max double có tối đa 633 chữ số
sau scale nhỏ nhất. Tổng có thể lớn hơn max double; API 005 giữ chuỗi đơn vị
nguyên cùng số mũ, chặn theo số nhu cầu được duyệt, không dùng field 006 để
serialize tổng. Guard kiểm định dạng, miền, quy mô và số mũ trước tạo BigInt
hoặc lũy thừa. Chặn lỗi biểu diễn có mã lỗi, không làm tròn, cắt dữ liệu hoặc
kẹp quỹ âm vào 0. Employee hiện lưu giờ khai báo bằng `DOUBLE` nullable,
006 nhận giá trị nguồn qua decimal round-trip và lưu giờ đã Apply bằng
`VARCHAR(672)` ASCII. [Employee](../../backend/src/employees/employee.entity.ts#L16) ·
[ProjectAllocation](../../backend/src/projects/allocations/project-allocation.entity.ts#L30) ·
[Decimal helpers](../../backend/src/employees/decimal-hours.ts#L26)
· [006 exact](../006-apply-allocation/contracts/apply-allocation-api.md#giờ-chính-xác).

## Tính nhất quán và thời hạn

Tái sử dụng ownership/guard và `RemainingAvailabilityService`, đọc liên kết
Skill và capacity trong snapshot chỉ đọc nhất quán trên primary, dùng cùng
manager và đóng giao dịch trước solver. Worker chỉ nhận graph/giờ/ordinal.
Không chuyển entity, credentials, mã Project khác hoặc khóa ký vào worker.
Kiểm lại quyền hiện tại trước trả dữ liệu/ký context nếu worker chạy bất
đồng bộ. 001/003/006 tái kiểm nguồn và quyền theo contract của từng thao tác.

Dùng `node:worker_threads` để parent vẫn phản hồi khi solver đang chạy CPU.
Đặt deadline monotonic 2.000 ms từ lúc dispatch sau khi có snapshot; tính cả
build graph, hai pha tìm nghiệm và kiểm chứng trong worker. Worker kiểm
deadline theo từng batch bounded. Parent loại kết quả sau deadline và gọi
`worker.terminate()` nếu chưa kết thúc. Giữ slot đến khi worker exit, đóng
timer và listener, chặn late message. Test với worker CPU-bound không tự
yield và một request nhẹ song song. Thời hạn này không gộp Auth/DB/transport,
p50/p95/max đo riêng solver và HTTP. Bounded input/concurrency và ngưỡng
ngoài 2 giây theo điều kiện Gate 2 đã duyệt.
[Node.js worker termination](https://nodejs.org/api/worker_threads.html#workerterminate).

## Cầu nối 001 và giới hạn scope

001 ký tuple có `requiredHours: number` và chỉ thêm exact cho giờ hỗ trợ.
Sau Apply, ví dụ 1 giờ trừ `1e-17` còn `0.99999999999999999`, không thể đi
nguyên vẹn qua numeric demand 001. Giữ giờ exact ở 005 và chặn What-if nếu giờ cần hoặc giờ gợi ý không round-trip nguyên vẹn qua 001. Hiện lý do và mở luồng Recommendation/What-if hiện hành.
[Proof 001](../../backend/src/projects/recommendation-context.ts#L33) · [What-if](../../backend/src/projects/project-simulation.service.ts#L38).

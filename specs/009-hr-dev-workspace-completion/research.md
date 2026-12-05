# Nghiên cứu thiết kế Gate 2 — Milestone 009

Đối chiếu trên release 008 `61173abff4779f022e507abf5618d7e72c03fb5c`. Nguồn bên dưới mô tả hành vi hiện có hoặc bằng chứng release. Các quyết định kỹ thuật của 009 cần thực thi và đo trên MariaDB thật ở Gate 3.

## R1 · Ghi một slot quỹ tuần

**Lựa chọn.** Giữ `Employee.availabilityWeekStart` và `Employee.availableHours`, giới hạn ghi tuần hiện tại. Làm rõ với người dùng rằng rollover thay khai báo cũ, còn dòng Allocation lịch sử vẫn được đọc. Kiểm slot cũ trước khi thay và chặn slot tương lai. Theo D2/D3/D5, invariant ràng buộc tuần tương ứng tại thời điểm ghi. Kiểm tra slot cũ xác nhận từng Allocation của tuần đó được bao phủ trước khi hết hiệu lực, và Apply 006 từ chối ghi mới cho tuần đã qua tại thời điểm kiểm của nó.

**Căn cứ.** `readCapacity` cộng `hoursExact` theo Employee/tuần, đọc khai báo duy nhất nếu ngày khớp. Với slot sai tuần, số đã cấp vẫn được tính. Gate 1 nêu phương án bảo thủ chặn mọi rollover có Allocation nếu cần giữ khai báo nền lịch sử. Quyết định Gate 2 giới hạn tuần hiện tại và loại lịch sử khai báo nhiều tuần, nên cho thay slot hợp lệ sau khi kiểm tổng cũ. Nếu cần tái hiện cả khai báo của tuần cũ sau rollover, schema này thiếu dữ liệu và phải mở quyết định mới. [Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-009-hr-dev-audit.md) · [Capacity](../../backend/src/employees/remaining-availability.service.ts)

**Phương án đã xem xét.** Bảng Availability nhiều tuần giải quyết lịch sử, nhưng đòi thay DAO, backfill một phần và mở schema ngoài 009. Giữ nguyên slot mãi khi từng có Allocation sẽ làm HR không thể duy trì các tuần tiếp theo. Cho dời slot tự do có thể xóa ngữ cảnh khi tuần tương lai đã có khai báo.

## R2 · Khóa và lỗi giao dịch

**Lựa chọn.** Giữ `READ COMMITTED` trên primary, khóa hàng Employee khi xác nhận quỹ, dùng cùng manager và so precondition khai báo sau khi lấy khóa. Update hai cột một lần. Trả retryable nếu rollback chắc chắn, unconfirmed nếu chưa rõ, rồi yêu cầu đọc lại. Bài test phải giữ transaction ở điểm xác định qua barrier trong harness và chờ quan sát DB. Dùng MariaDB thật cho lock ordering và kết quả ghi. Fake clock phía server được dùng để kiểm mốc tuần trong harness thật.

**Căn cứ.** Apply/Decision dùng `pessimistic_write` trên Employee trước khi đọc Allocation. PK Employee bảo vệ cả tuần chưa có Allocation nào. Khóa chung làm tổng được kiểm và cập nhật tuần tự, còn precondition phát hiện hai form dựa trên giá trị khác với đã lưu. [Apply 006](../../backend/src/projects/allocations/project-allocations.service.ts) · [Decision 003](../../backend/src/projects/decisions/project-decisions.service.ts)

**Phương án đã xem xét.** Chỉ khóa dòng Allocation không chặn được hai thao tác khi chưa có dòng. Chỉ so snapshot trước transaction có thể mất ghi hoặc vượt quỹ. Version monotonic phát hiện ABA nhưng cần lưu mới hoặc đổi schema. 009 dùng precondition theo giá trị và báo giới hạn đó. Giờ hiệu lực lấy ở lần kiểm cuối trước COMMIT, phù hợp cách 006 ghi `appliedAt` sau khi lấy khóa và tính eligibility. Kiểm mốc commit vật lý tuyệt đối cần contract khác.

## R3 · Miền giờ exact

**Lựa chọn.** Input canonical 006, 0–168 giờ và tối đa hai chữ số thập phân cho khai báo mới. 168 là số giờ của bảy ngày, giới hạn dữ liệu đầu vào chứ không phải SLA. Cộng/trừ/so exact bằng helper hiện hành. Kiểm chiếu và lưu lại DOUBLE bằng round-trip, không làm tròn phân bổ legacy. Nếu tổng 0,301 giờ thì khai báo 0,30 bị từ chối, 0,31 có thể hợp lệ. Nếu hiện có tổng vượt miền cho phép, thao tác bị chặn và cần người phụ trách xử lý dữ liệu bất thường.

**Phương án đã xem xét.** Cộng số thực rồi làm tròn có thể đánh giá sai 0,1 + 0,2. Chuyển cột sang DECIMAL sẽ tác động migration và caller hiện có. Dùng JSON number làm input duy nhất mất dạng exact và làm validation scale khó nhất quán. [Helper exact](../../backend/src/employees/decimal-hours.ts) · [Contract 006](../006-apply-allocation/contracts/apply-allocation-api.md)

## R4 · Endpoint DEV

**Lựa chọn.** GET cá nhân riêng với tuần mặc định hiện tại, cho xem tuần khác và phân trang theo model 006. Response tối thiểu dùng `project_allocations` và `Capacity`, trong cùng snapshot. Hiển thị tên đang có của Project/Skill gắn với chính Allocation. Giữ shape và semantics `workContext` của hồ sơ.

**Phương án đã xem xét.** Mở rộng hồ sơ bằng field optional có thể giữ tương thích, nhưng khiến tải/refresh profile phụ thuộc paginated query. Dùng Project history endpoint tái sử dụng hướng PM và lộ chi tiết Decision/actor. Việc cấp quyền Project rộng cho DEV vượt AC-US-06-02 và thuộc thiết kế 010. [DEV hiện tại](../../backend/src/auth/dev-profile.service.ts) · [Decoder hiện tại](../../frontend/src/dev-workspace/dev-profile.ts)

## R5 · Nguồn downstream và điều kiện an toàn

**CODE.** Recommendation lấy EmployeeSkill và `RemainingAvailabilityService`. Optimization lấy link và quỹ trong snapshot `REPEATABLE READ`. What-if đọc lại link/quỹ, Decision/Apply kiểm exact. Thay đổi của HR được tính trong request mới sau commit với cùng nguồn dữ liệu. 009 giữ điều kiện freshness, idempotency, API và thuật toán của 001/003/005/006. [Recommendation](../../backend/src/projects/project-resource-recommendation.service.ts) · [Optimization](../../backend/src/projects/optimization/optimization-input.service.ts) · [What-if](../001-what-if-simulation/contracts/what-if-api.md) · [Decision](../003-pm-decision-workflow/contracts/pm-decision-api.md) · [Optimization contract](../005-resource-allocation-optimization/contracts/resource-optimization-api.md)

**Điểm kiểm trước khi triển khai.** Xác nhận các bảng dùng InnoDB và Employee khóa đúng PK. Kiểm `allocatedHoursExact` không bị hỏng cú pháp, kiểm giới hạn hiển thị của decimal legacy, đối chiếu cặp cột availability và slot tương lai. Kiểm đường HTTP 409 cho race link, vì `save()` ORM có thể nhìn thấy link mới giữa bước kiểm và ghi. Sửa tại service với insert nếu cần, dùng cùng mã lỗi. Nếu không chứng minh được cả hai thứ tự HR/Apply và đúng round-trip trên MariaDB thật, giữ Gate 3 chặn. [Plan](plan.md) · [Quickstart](quickstart.md)

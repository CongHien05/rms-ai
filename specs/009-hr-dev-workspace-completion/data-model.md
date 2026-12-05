# Mô hình dữ liệu Milestone 009

**Baseline 008 · không cần DDL, migration, backfill hoặc index mới cho P0.** Mô hình dưới đây là thiết kế để Gate 3 kiểm chứng trên MariaDB/InnoDB. Giữ tám migration và schema baseline. [Đặc tả](spec.md) · [Transaction](plan.md#transaction-và-lock-ordering)

## Trường và ràng buộc

| Trường | Lưu trữ hoặc kiểu | Ràng buộc 009 và bên đọc |
| --- | --- | --- |
| `Employee.id`, `Employee.displayName` | UUID, TEXT | Tạo qua API hiện có, tên chuỗi trim và không rỗng. Tên có thể trùng theo baseline. UI định danh bằng ID, không thêm unique mới. |
| `Skill.id`, `Skill.name` | UUID, TEXT | Tạo qua API hiện có. Tên chuỗi trim và không rỗng. Tên trùng theo baseline. UI chọn Skill bằng ID. |
| `EmployeeSkill.employeeId`, `EmployeeSkill.skillId` | PK kép và FK | Hai thực thể phải tồn tại. Một link trên mỗi cặp. POST link lặp trả 409. |
| `UserAccount.employeeId`, `UserAccount.role`, `UserAccount.disabledAt` | Liên kết Employee unique, role, thời điểm vô hiệu hóa nullable | Giữ cơ chế cấp account từ 002. Principal DEV lấy employeeId từ phiên phía server. Tạo Employee giữ nguyên bảng Account. |
| `Employee.availabilityWeekStart` | DATE nullable | Một slot. Khi 009 ghi, giá trị là thứ Hai tuần hiện tại theo `Asia/Ho_Chi_Minh`. Giờ và tuần được cập nhật cùng câu lệnh. Slot cũ còn đúng có thể được thay bằng tuần hiện tại theo contract. |
| `Employee.availableHours` | DOUBLE nullable | Ước lượng tuần mới phải trong 0–168 giờ, tối đa 2 chữ số thập phân, round-trip canonically bằng 006. Dữ liệu legacy giữ cách đọc hiện hành và có thể có độ chính xác cao hơn. Giá trị null hoặc slot sai tuần là missing. |
| `ProjectAllocation.id`, `ProjectAllocation.decisionId` | ID, unique decision | Một Allocation đã commit cho mỗi Decision được Apply. Tiếp tục bất biến theo 006. |
| `ProjectAllocation.employeeId`, `ProjectAllocation.weekStart`, `ProjectAllocation.hoursExact` | FK, DATE, canonical string dương | Index `IDX_alloc_employee_week`. Cộng mọi dòng cùng Employee/tuần qua `RemainingAvailabilityService`, áp dụng exact guards của 006. HR chỉ ghi slot. |
| `ProjectAllocation.projectId`, `ProjectAllocation.skillId`, `ProjectAllocation.appliedAt` | FK, FK, thời điểm | Join tên Project/Skill hiện tại từ Allocation của chính DEV. Sắp theo appliedAt rồi ID giảm dần. DTO cá nhân chỉ chiếu tên, tuần, giờ. |
| `Capacity.weekStart`, `Capacity.declaredHoursExact`, `Capacity.allocatedHoursExact`, `Capacity.remainingHoursExact`, `Capacity.status` | Dữ liệu đọc, giữ kiểu 006 | Thời gian tuần, declared/remaining có thể null, allocated luôn là exact string. Giữ `MISSING`, `AVAILABLE`, `EXHAUSTED`, `OVER_ALLOCATED`. |
| `AvailabilityUpdate.weekStart`, `AvailabilityUpdate.declaredHoursExact`, `AvailabilityUpdate.expectedDeclaredHoursExact` | Input ghi, không lưu riêng | Tuần là precondition so server. Giờ ghi là canonical trong miền mới. Giá trị kỳ vọng bắt buộc, null hoặc canonical như đã đọc, kể cả legacy. |
| `PersonalAllocationsQuery.weekStart`, `PersonalAllocationsQuery.limit`, `PersonalAllocationsQuery.offset` | Input đọc, không lưu riêng | Tuần optional mặc định hiện tại. Trang mặc định 20, limit tối đa 100, offset 0 đến 2147483647. Chỉ nhận ba trường lọc, cả danh sách và quỹ dùng cùng snapshot. |

[Employee](../../backend/src/employees/employee.entity.ts) · [EmployeeSkill](../../backend/src/employee-skills/employee-skill.entity.ts) · [UserAccount](../../backend/src/auth/user-account.entity.ts) · [ProjectAllocation](../../backend/src/projects/allocations/project-allocation.entity.ts) · [RemainingAvailabilityService](../../backend/src/employees/remaining-availability.service.ts)

## Capacity và vòng đời slot

Với Employee `E` và tuần `W`, `allocated(W)` là tổng exact của tất cả Allocation cùng cặp, qua mọi Project/Skill. Khi slot đúng `W` và giờ khác null, `remaining = declared - allocated`. Số dương là `AVAILABLE`, 0 là `EXHAUSTED`, âm là `OVER_ALLOCATED` để báo legacy. Khi thiếu khai báo đúng tuần, trả `MISSING`, declared/remaining null, vẫn giữ allocated. Dữ liệu committed hỏng cú pháp exact làm truy vấn lỗi theo nhánh recovery. [Quy ước exact 006](../006-apply-allocation/contracts/apply-allocation-api.md)

- Slot trống hoặc đúng tuần được ghi với precondition của khai báo và ngưỡng `newDeclared >= allocated(W)`. Slot trống nghĩa là cả hai cột null. Tuần hiện tại với giờ null có thể được sửa nếu nhập đủ tổng hiện hành.
- Slot tuần cũ có ngày hợp lệ và khai báo hữu hạn, không âm, đủ cho tổng cũ có thể được thay bằng tuần hiện tại. Lịch sử Allocation tiếp tục đọc được. Giá trị khai báo cũ hết hiệu lực và không có kho lịch sử khai báo.
- Slot tương lai có sẵn bị giữ lại. Tuần sai định dạng, cặp tuần null nhưng có giờ, slot cũ không có giờ, hoặc slot cũ thiếu quỹ cho Allocation đi qua nhánh legacy conflict. Không tự sửa dữ liệu quá khứ. Trường hợp lỗi dữ liệu được điều tra trên bản sao; thay đổi schema hoặc sửa dữ liệu dùng thật cần quyết định riêng.
- Với P0, rollback ứng dụng có thể trở về Backend/Frontend 008 vì hai cột và kiểu dữ liệu giữ nguyên. Khai báo đã commit còn trên Employee, Allocation và Apply replay vẫn đọc được. Cần kiểm preflight cặp cột, ngày thứ Hai, dữ liệu giờ và engine/index thật trên schema nghiệm thu.

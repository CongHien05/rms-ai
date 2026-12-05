# Mô hình dữ liệu và exact hours — 012

Một bảng `employee_availability` InnoDB làm nguồn có thẩm quyền sau cutover. PK ghép bảo đảm unique Employee–Week. Thêm index `(weekStart, employeeId)` cho đọc roster và bốn tuần; dùng `EXPLAIN` trên clone để xác minh. Giữ chỉ mục Allocation `(employeeId, weekStart)` và unique Decision. [Migration policy](migration.md) · [API 006](../006-apply-allocation/contracts/apply-allocation-api.md).

| Field | Ràng buộc |
| --- | --- |
| `EmployeeAvailability.employeeId` | `VARCHAR(36)` và collation/charset khớp `employees.id`, FK `RESTRICT`, phần đầu PK. Giữ Employee là điểm khóa parent. |
| `EmployeeAvailability.weekStart` | `DATE NOT NULL`, phần thứ hai PK, thứ Hai hợp lệ trong miền DATE, kiểm ở service/DB. Ngày theo `Asia/Ho_Chi_Minh` khi suy tuần hiện tại. |
| `EmployeeAvailability.declaredHoursExact` | `VARCHAR(672)` ASCII binary, `NOT NULL` và canonical không âm theo parser 006. Giờ HR nhập mới hoặc thay đổi giá trị thuộc 0–168, tối đa hai chữ số thập phân sau chuẩn hóa. Backfill giữ exact ngoài scale/giới hạn nếu an toàn. |
| `EmployeeAvailability.revision` | `INT UNSIGNED`, bắt đầu `1` khi tạo/backfill. Tăng đúng một với thay đổi thật. Same-value hợp lệ giữ revision và timestamp. Hết miền trả conflict và giữ row. `null` ở DTO biểu thị row chưa tồn tại. |
| `EmployeeAvailability.updatedAt` | `DATETIME(6)` UTC theo đồng hồ server/DB. Backfill ghi thời điểm import, không suy diễn thời điểm khai báo gốc. Cập nhật cùng DML/revision. |

Không có FK Allocation → declaration. Một Allocation hợp lệ lịch sử vẫn tồn tại khi declaration tuần đó đã mất theo slot 011. Row không tồn tại biểu thị missing, declared zero là `'0'`. P0 không có thao tác delete/recreate declaration nên revision không trở về 1 qua vòng đời bình thường. [Allocation DDL](../../backend/src/database/migrations/1791260000000-add-apply-allocation.ts).

## Capacity theo Employee–Week

- `allocatedHoursExact` là tổng exact `project_allocations.hoursExact` của đúng Employee và tuần, qua mọi Project/Skill đã commit. `remainingHoursExact = declared − allocated` khi có declaration. Cộng, trừ và so sánh dùng `decimal-hours` dạng hệ số `bigint`/số mũ, giữ dấu và canonical. Quyết định floor/Apply dùng exact gốc. Field số trong các DTO PM cũ chỉ dùng theo phép chiếu được 006/005 cho phép. [Exact helper](../../backend/src/employees/decimal-hours.ts) · [Nguồn giờ 006](../006-apply-allocation/plan.md#nguồn-giờ-dùng-chung).

| Status | Quy tắc |
| --- | --- |
| `MISSING` | Không có row. Declared và remaining `null`; allocated vẫn là tổng exact của tuần. |
| `AVAILABLE` | Có row, remaining dương. |
| `EXHAUSTED` | Có row, remaining bằng `0`. Bao gồm declaration 0 và allocated 0. |
| `OVER_ALLOCATED` | Có row, remaining âm. Hiển thị dữ liệu legacy và từ chối Apply mới; HR update phải qua floor và miền mới. |

Per-row canonical dùng miền 006. Aggregate dashboard dùng chuỗi fixed-point thập phân không mũ, sinh trực tiếp từ `bigint` và scale, có thể vượt `Number.MAX_VALUE`. Giá trị 0 xuất `'0'`, dấu âm chỉ dùng cho remaining. Decoder aggregate xác minh định dạng, kiểm giới hạn kích thước được đo trên clone và báo lỗi nếu không thể đọc giá trị nguyên vẹn. Tỷ lệ biểu diễn bằng chuỗi phần trăm có scale tối đa 2 từ phép chia số nguyên đã chuẩn hóa. [Công thức dashboard](contracts/resource-planning-dashboard.md).

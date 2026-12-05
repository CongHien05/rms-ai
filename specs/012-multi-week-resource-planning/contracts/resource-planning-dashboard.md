# Hợp đồng và công thức Resource Planning Dashboard — 012

**PROPOSED UI · Design System V4.** `GET /employees/availability/summary?fromWeekStart=` chỉ HR, cùng policy no-store với roster. Default W0. `fromWeekStart` optional thứ Hai thật, không sau W0 để cửa sổ luôn kết thúc trong W+3. Trả đúng bốn tuần liên tiếp, gồm tuần quá khứ đọc được; ngày cuối của dải phải hợp lệ trong miền DATE. Weekly roster dùng GET tuần đơn, kể cả declaration tương lai ngoài phạm vi chỉnh sửa. [HR API](hr-availability-api.md).

Response `{asOf,currentWeekStart,lastEditableWeekStart,weeks}`. Mỗi tuần có `weekStart`, `weekEnd`, `editable`, `employeeCount`, `countsByStatus` và các metric dưới đây. Dùng tập Employee trong roster HR, gồm Employee chưa khai báo và Employee không có Assignment. Tổng không phụ thuộc phân trang hoặc bộ lọc tại bảng danh sách. Đo số truy vấn cố định theo bốn tuần, không query từng Employee. Đọc roster/declarations/allocations trong cùng snapshot `REPEATABLE READ`, gom Employee–Week trước khi tổng hợp và lấy `asOf` từ server.

| Metric mỗi tuần | Định nghĩa |
| --- | --- |
| `declaredHours` | Tổng declared của Employee có declaration, dạng chuỗi aggregate exact. |
| `allocatedHours` | Tổng Allocation đã Apply của toàn bộ roster trong tuần, gồm Employee `MISSING`. |
| `allocatedWithDeclarationHours`, `allocatedWithoutDeclarationHours` | Chia `allocatedHours` theo cặp có declaration và cặp missing. Hai phần cộng exact bằng tổng. |
| `remainingOnDeclarationsHours` | `declaredHours − allocatedWithDeclarationHours`, có dấu. Chỉ gộp remaining từ Employee có declaration. |
| `utilizationPercent`, `utilization` | Tỷ lệ bằng `allocatedWithDeclarationHours / declaredHours × 100`; `utilization` mang `numeratorHours`, `denominatorHours` exact và scope `DECLARED_EMPLOYEES`. Mẫu 0 trả `utilizationPercent: null`, còn mẫu dương trả chuỗi phần trăm với tối đa hai chữ số, làm tròn half-up bằng số nguyên. Dữ liệu over-allocated có thể >100%. |
| `countsByStatus` | Số Employee theo `MISSING`, `AVAILABLE`, `EXHAUSTED`, `OVER_ALLOCATED`; đủ bốn khóa, mỗi Employee một trạng thái. |

Ví dụ hai Employee: A khai báo 10 giờ và allocated 4, B chưa khai báo và allocated 3. API trả tổng allocated **7**, allocated thiếu declaration **3**, remaining trên nhóm có khai báo **6**, utilization **40% (4/10)**. UI ghi rõ tử, mẫu và phạm vi. Khi roster rỗng, bốn tuần vẫn có tổng 0 và tỷ lệ null; UI hiện empty. Lỗi đọc trả lỗi có retry. Loading không giả số 0 và conflict form giữ draft tuần đang sửa. Tách lựa chọn đọc khỏi hành động ghi, bỏ response tuần/phiên cũ. [Exact semantics](../data-model.md) · [AT-012-14/20](../checklists/acceptance.md).

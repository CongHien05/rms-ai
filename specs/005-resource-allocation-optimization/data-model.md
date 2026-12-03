# Mô hình dữ liệu 005

Dùng entity và bảng hiện có theo 002/006. Các kiểu dưới đây thuộc request,
snapshot trong bộ nhớ và UI. Không tạo bảng, cột, lock giữ chỗ hoặc lịch sử
riêng cho optimization. Tham chiếu [API](contracts/resource-optimization-api.md).

## Trường và ràng buộc chính thức

| Trường | Ràng buộc |
| --- | --- |
| `OptimizationRequest.projectId` | UUID từ path, chuẩn hóa, quyền PM hiện phụ trách. Không nhận Project trong body. |
| `OptimizationRequest.weekStart` | YYYY-MM-DD, thứ Hai hiện tại/tương lai theo helper 006 và múi giờ ứng dụng. |
| `OptimizationRequest.demands` | Danh sách có ít nhất một nhu cầu, Skill duy nhất theo UUID canonical và tuân giới hạn 30 nhu cầu. |
| `SkillDemand.skillId` | UUID tồn tại, chuẩn hóa và duy nhất trong lượt. |
| `SkillDemand.requestedHoursExact` | Chuỗi canonical 006, dương, hợp lệ theo parser, ≤ `Number.MAX_VALUE`; không ép kiểu hoặc làm tròn. So round-trip riêng ở cầu nối 001. |
| `Candidate.employeeId` | UUID chuẩn hóa, hợp nhất mọi liên kết Skill về một Employee. |
| `Candidate.displayName` | Tên hiển thị từ Employee. Chuẩn hóa Unicode NFC để sắp, giữ tên hiển thị nguồn. |
| `Candidate.skillIds` | Các Skill được yêu cầu và đã xác minh qua EmployeeSkill. |
| `Candidate.remainingHoursExact` | Quỹ D1 canonical nullable khi thiếu. Tổng khả dụng bằng khai báo trừ phân bổ đã commit trên mọi Project. |
| `Candidate.capacityState` | `MISSING`, `AVAILABLE`, `EXHAUSTED`, `OVER_ALLOCATED`. Chỉ AVAILABLE dương tạo capacity. |
| `PlanTotals.unitExponent` | Số nguyên trong [−324, 308], số mũ dùng chung của snapshot. |
| `PlanTotals.fulfilledUnits` | Chuỗi số nguyên không âm canonical, không quá tổng nhu cầu sau scale. |
| `PlanTotals.unmetUnits` | Chuỗi số nguyên không âm canonical, bằng tổng nhu cầu scale trừ `fulfilledUnits`. |
| `SkillPlan.requestedHoursExact` | Bằng nhu cầu exact của Skill. |
| `SkillPlan.fulfilledHoursExact` | Tổng giờ gợi ý của Skill, canonical, trong [0, giờ cần]. |
| `SkillPlan.unmetHoursExact` | Giờ cần trừ giờ đáp ứng, canonical không âm. |
| `SkillPlan.dataStates` | Tập không lặp gồm trạng thái quỹ nguồn quan sát và `NO_ELIGIBLE_EMPLOYEE` riêng khi không có liên kết Skill. |
| `AllocationSuggestion.employeeId` | UUID của Employee đã xác minh liên kết, mỗi cặp Employee–Skill tối đa một gợi ý trong phương án. |
| `AllocationSuggestion.supportHoursExact` | Dương, canonical 006, ≤ quỹ và giờ cần. Tổng theo Employee và Skill trong giới hạn. |
| `AllocationSuggestion.availableHoursExact` | Quỹ tổng hợp dương theo snapshot, canonical 006, chỉ của Employee được gợi ý. |
| `AllocationSuggestion.whatIfContext` | Context 001 hoặc trạng thái không khả dụng. Khi đủ điều kiện dùng `requiredHours` number round-trip, `supportHours` là phép chiếu cặp với exact, proof v1 ràng buộc đúng tuple 001. |
| `OptimizationPlan.optimality` | `TOTAL_FULFILLED_HOURS` chỉ khi kiểm tính khả thi, max-flow/min-cut và hoàn tất phân xử đồng hạng. |
| `Draft.applyLinks` | Ánh xạ tạm `decisionId → (Project, tuần, Skill, Employee, gợi ý, phiên bản phương án)`. Chỉ lập từ phản hồi Decision hợp lệ. |
| `Draft.countedAllocationIds` | Tập UUID allocation đã xác nhận theo 006, khử lặp theo allocation thực, đối chiếu khớp link trước khi trừ nhu cầu. |
| `Draft.status` | `editing`, `optimizing`, `ready`, `recomputeRequired`, `timeout`, `error`. Trạng thái Apply chưa xác nhận tiếp tục do 006 quản lý. |

`DecimalHours`, lịch sử Decision, provenance, `ProjectAllocation` và
`ApplicationResult` giữ ràng buộc nguồn 006. Giờ exact của từng dòng có
miền 006. Tổng nhiều dòng có thể vượt max double nên `PlanTotals` truyền
đơn vị nguyên kèm scale. Internal BigInt không serialize JSON trực tiếp.
Mất link tạm sau reload: yêu cầu PM xác nhận lại nhu cầu, không suy đoán
từ Skill/Employee/tuần của lịch sử.

## Vòng đời

PM nhập → tính → xem phương án. Chọn một gợi ý tạo What-if mới. PMDecision
và Apply giữ vòng đời 003/006. Sau `APPLIED` xác nhận, UI ghi nhận allocation
một lần, đánh dấu phương án cần tính lại, giữ lịch sử và yêu cầu PM xác
nhận nhu cầu còn lại. Trừ giờ đã commit theo link. Bỏ dòng còn cần bằng 0,
gắn offset cho phiên bản cũ hoặc khởi tạo dựa trên phần còn lại đã xác nhận
để lần sau không trừ trùng. Khi mất nguồn liên kết không tự bù số giờ.
Giới hạn và cầu nối exact đã duyệt tại [plan](plan.md).

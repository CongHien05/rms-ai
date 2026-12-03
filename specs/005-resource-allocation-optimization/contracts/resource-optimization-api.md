# API Contract — Resource Allocation Optimization 005

**Gate 2 đã duyệt.** Bổ sung `POST /projects/:projectId/resource-optimizations`
(NestJS), browser dùng `/api` cùng origin. Từ 30 lên 31 route dự kiến, 12 bảng
giữ nguyên. Thao tác POST tính toán chỉ đọc.

## Request và response

Path UUID, body strict `{weekStart, demands: [{skillId, requestedHoursExact}]}`.
Thứ Hai hiện tại/tương lai theo tuần ứng dụng 006. Mỗi Skill xuất hiện tối
đa một lần sau chuẩn hóa UUID. Giờ yêu cầu dương canonical 006. Tham chiếu
[trường và ràng buộc](../data-model.md#trường-và-ràng-buộc-chính-thức).
32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Vượt cỡ thì báo lỗi, không loại âm thầm bớt nhu cầu/ứng viên.

Thành công 200 với `{projectId, weekStart, optimality, totals, skills}`.
`totals` gồm `{unitExponent, fulfilledUnits, unmetUnits}`. Nếu flow bằng 0
vẫn trả đúng từng Skill và trạng thái nguồn. Mỗi `skills[]` gồm
`{skillId, requestedHoursExact, fulfilledHoursExact, unmetHoursExact, dataStates, suggestions}`.
Tập `dataStates` được sắp cố định và chỉ là trạng thái tổng hợp theo Skill.
`suggestions[]` gồm `{employeeId, displayName, availableHoursExact, supportHoursExact, whatIfContext}`.
`whatIfContext` là union `{status: "available", requiredHours, supportHours, recommendationContext}`
hoặc `{status: "unavailable", code}`. Khi nguồn cho phép kết luận max flow,
`optimality` là `TOTAL_FULFILLED_HOURS`. Dữ liệu thiếu chỉ cho phép kết luận
trên tập khả dụng đã biết. UI giải thích Skill khớp, quỹ, giờ và giới hạn đó.

Lỗi dùng envelope `{statusCode, code, message}`, lỗi validation chuẩn 002
tiếp tục có dạng hiện hành.

| HTTP | Mã/trường hợp |
| --- | --- |
| 400 | DTO sai, Skill lặp/không tồn tại, tuần sai/quá khứ, giờ sai chuẩn. |
| 401 / 403 | Phiên, role, Origin hoặc quyền Project theo 002. |
| 404 | Project không tồn tại sau Auth/role. |
| 413 | `OPTIMIZATION_LIMIT_EXCEEDED`, không chạy solver trên tập bị cắt. |
| 415 | `OPTIMIZATION_JSON_REQUIRED` khi request không phải JSON. |
| 503 | `OPTIMIZATION_TIMEOUT` khi hết hạn và worker bị yêu cầu dừng. `OPTIMIZATION_BUSY` khi quá giới hạn thực thi. `OPTIMIZATION_UNAVAILABLE` cho lỗi nguồn/worker/overflow đã kiểm. |

Kiểm quyền PM phụ trách trước mọi truy xuất Skill/quỹ và trước phản hồi sau
tính toán. Dùng cookie/Origin/strict DTO/no-store của [002](../../002-auth-rbac/contracts/auth-rbac-api.md).
Không chấp nhận giờ trống, graph, identity hoặc Project từ client. Kết quả
chỉ có ứng viên cần thiết và quỹ tổng hợp; không có nguồn phân bổ, ID Project
khác, PM khác, dữ liệu HR không liên quan hoặc key. Không log context, token,
tên hoặc danh tính ứng viên trong phép đo. 005 không phát Decision evidence.

## Chuyển một gợi ý sang 001

Khi PM mở gợi ý, client tạo run mới. Dùng đúng Project/Employee/Skill/tuần
và giờ gợi ý, gắn context v1 phía server theo tuple 001. `supportHoursExact`
giữ giá trị có thẩm quyền, `supportHours` chỉ là phép chiếu bắt buộc theo 006.
What-if tự đọc Skill/quỹ lần nữa và phát evidence v2 khi thành công. Từ
005, PM chỉnh nhu cầu ở phương án nếu muốn đổi lượng giờ. What-if độc lập
vẫn dùng contract và quyền chỉnh hiện hành. Context 001 không phải giữ chỗ,
không ký số giờ hỗ trợ và không thay bằng chứng 003. Khi khóa ký thiếu,
ghi trạng thái `unavailable`; tuyến 001 vẫn báo lỗi theo quy tắc hiện hành.

Chuyển tiếp thông thường chỉ ký `requiredHours` nếu số chiếu dương, hữu hạn
và round-trip ra đúng nhu cầu exact. Nhu cầu 005 vẫn có thể được tính exact
khi không round-trip. Trả context unavailable với mã EXACT_HOURS_UNSUPPORTED nếu giờ cần hoặc giờ gợi ý không round-trip. UI giải thích và cho mở Recommendation/What-if thủ công. Không thay phần nhu cầu bằng nhu cầu gốc hoặc đổi DTO 001. Kiểm các
giới hạn proof cũ, gồm v2 tối đa 4 KiB, qua hồi quy với giá trị biên.

## Sau Decision và Apply

003 ghi quyết định từ evidence của từng What-if. 006 POST/GET xác nhận và
đối chiếu cùng `decisionId`. Khi client nhận APPLIED hợp lệ từ 201/200 hoặc
GET, đối chiếu với link đã lưu tạm và trừ `hoursExact` một lần theo allocation
ID. Giữ lịch sử cũ, đánh dấu cần tính lại, PM xác nhận danh sách còn thiếu.
Apply ngoài phiên/không có link có thể làm dữ liệu cũ, không suy ra giờ đã
áp cho nhu cầu nào. Khi mất phiên link, PM xác nhận lại nhu cầu từ lịch sử.

Sau thay đổi quỹ cho cùng Employee/tuần, giữ `STALE_SIMULATION` cho quyết
định mới và `STALE_ALLOCATION` khi giờ vẫn đủ nhưng snapshot Apply khác.
`INSUFFICIENT_AVAILABILITY` có thể xảy ra trước kiểm snapshot. Dòng Employee
khác giữ kiểm tra 001/003/006 độc lập. Replay hợp lệ trả bản ghi gốc.
`APPLICATION_UNCONFIRMED` hoặc mất phản hồi phải dùng GET 006. `NOT_APPLIED`
chỉ là quan sát tại thời điểm đọc. UI 005 giữ khóa bản nháp, cho đối chiếu
lại hoặc retry theo đúng decision ID. Chỉ giảm giờ khi xác nhận `APPLIED`.
Với rollback xác nhận, lần đó không trừ giờ.

Tham chiếu [What-if 001](../../001-what-if-simulation/contracts/what-if-api.md),
[Decision 003](../../003-pm-decision-workflow/contracts/pm-decision-api.md)
và [Apply 006](../../006-apply-allocation/contracts/apply-allocation-api.md).

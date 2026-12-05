# API HR Maintenance và Availability

Đường dẫn NestJS. Browser thêm `/api` như V4. Route ghi dùng cookie phiên, role HR, đúng Origin, UUID/DTO strict và `Cache-Control: no-store` theo 002. API cũ giữ tương thích. [Auth/RBAC 002](../../002-auth-rbac/contracts/auth-rbac-api.md) · [Trường dữ liệu](../data-model.md)

## Tạo và đọc Employee, Skill, EmployeeSkill

| Route hiện có | Input và kết quả | Phạm vi |
| --- | --- | --- |
| `POST /employees` | `{displayName}`, trim chuỗi và từ chối rỗng. `201 {id, displayName}`. | Tạo Employee có quỹ ban đầu chưa khai báo. UserAccount giữ nguyên. |
| `POST /skills` | `{name}`, trim chuỗi và từ chối rỗng. `201 {id, name}`. | Danh mục Skill dùng trong RMS-AI. Không đưa tên vào ràng buộc unique mới. |
| `POST /employees/:employeeId/skills` | `{skillId}` UUID. `201 {employeeId, skillId}`. ID không tồn tại trả 404; cặp lặp trả 409, chỉ có một link. | Tận dụng service hiện có. Nếu race thực tế cho hai 201 do cách ORM save, dùng insert và xử lý unique conflict tại service, giữ contract 201/409. |
| `GET /employees`, `GET /employees/:employeeId`, `GET /employees/:employeeId/skills`, `GET /skills`, `GET /skills/:skillId` | Response và mã lỗi hiện hành. | HR. `GET /skills` tiếp tục cho PM để giữ luồng chọn Skill. |
| `GET /employees/availability` | `{weekStart, weekEnd, employees}`; mỗi Employee gồm định danh, tên, Skills, `availability` nullable legacy và `capacity` 006. | HR. Tuần hiện tại tính phía server. Form dùng `capacity.declaredHoursExact` làm giá trị kỳ vọng. |

## PATCH /employees/:employeeId/availability

Request JSON strict với đúng ba trường bắt buộc. Ví dụ HR đang xem tuần `2026-11-30`, hiện chưa khai báo và muốn đặt 16,5 giờ.

```json
{
  "weekStart": "2026-11-30",
  "declaredHoursExact": "165e-1",
  "expectedDeclaredHoursExact": null
}
```

- `weekStart` phải là ngày thứ Hai thực `YYYY-MM-DD` trong miền DATE (năm 1000–9999). Server lấy tuần qua `getAvailabilityWeek` theo giờ Việt Nam và dùng input để phát hiện form sai tuần. Cùng request giữ một tuần mục tiêu trong suốt xử lý.
- `declaredHoursExact` nhận chuỗi canonical 006, `0` hoặc hệ số nguyên chuẩn và số mũ chuẩn. Giá trị hữu hạn không âm, tối đa 168, tối đa 2 chữ số thập phân khi chuẩn hóa. Các ví dụ hợp lệ gồm `0`, `1e-2`, `3e-1`, `168e0`. Từ chối kiểu số JSON, null, rỗng, âm, vượt miền, sai canonical, scale >2, `NaN`, `Infinity` và giá trị mất round-trip khi chiếu sang DOUBLE. Dùng giới hạn parser exact 006 trước khi tạo BigInt. UI lấy input decimal thường, chấp nhận một dấu phẩy hoặc một dấu chấm, chuẩn hóa sang canonical sau validation.
- `expectedDeclaredHoursExact` nhận null hoặc canonical từ capacity đã đọc cho tuần gửi. Giữ độ chính xác legacy và giới hạn parser 006, kể cả giá trị âm đã tồn tại. Dùng so khớp theo giá trị trên Employee đã khóa. Hai giá trị giống nhau sau chuỗi sửa A→B→A được coi là cùng trạng thái, không có revision monotonic. Cùng giá trị mới vẫn phải qua precondition, kiểm tổng và ranh giới tuần.
- Sau commit trả `200 {employeeId, capacity}`. `capacity` là snapshot tại giao dịch vừa ghi, gồm `{weekStart, declaredHoursExact, allocatedHoursExact, remainingHoursExact, status}`. Lần load tiếp theo đọc lại quỹ thật. Việc Apply khác sau khi trả khóa có thể thay đổi quỹ đọc được.

| HTTP | Mã | Kết quả cho người dùng |
| --- | --- | --- |
| 400 | Validation 002 | ID, ngày, field dư, kiểu hoặc giờ sai. Giữ draft để sửa. Media type không hợp lệ dùng quy ước JSON của route hiện hành, body không xử lý như dữ liệu hợp lệ. |
| 401 / 403 | Auth/Origin 002 | Thiếu phiên hoặc ngoài role/Origin. Giữ cơ chế session V4. |
| 404 | Employee không tồn tại | Cập nhật danh sách HR, không thử lại cùng ID. |
| 409 | `AVAILABILITY_WEEK_MISMATCH` | Tuần hợp lệ về định dạng nhưng khác tuần server tại một điểm kiểm. Trả `currentWeekStart` để refresh. |
| 409 | `AVAILABILITY_FUTURE_SLOT` | Slot đã lưu mang tuần tương lai. Giữ slot và thông báo để xử lý dữ liệu legacy theo quy trình riêng. |
| 409 | `AVAILABILITY_LEGACY_CONFLICT` | Slot cũ hỏng hoặc tổng cũ vượt khai báo khi kiểm chuyển tuần. Giữ dữ liệu. |
| 409 | `AVAILABILITY_STALE` | Khai báo tuần mục tiêu khác kỳ vọng trong form. Trả capacity hiện đọc được của Employee đó để HR đối chiếu. |
| 409 | `AVAILABILITY_BELOW_ALLOCATED` | Giờ mới thấp hơn tổng exact đã Apply cùng tuần. Trả `allocatedHoursExact` để UI hiển thị mức tối thiểu, không trả Project hoặc actor. |
| 503 | `AVAILABILITY_RETRYABLE` | Chưa ghi hoặc rollback đã xác nhận. UI có thể thử lại với dữ liệu cập nhật. |
| 503 | `AVAILABILITY_UNCONFIRMED` | Không xác nhận được commit/rollback. UI tải lại, so tuần và quỹ trước khi HR gửi lại. |

Lỗi nghiệp vụ dùng `{statusCode, code, message}` và record field được nêu ở bảng khi phù hợp. Kiểm tuần khi nhận, sau khóa, và trước commit. Sau khóa, xét slot legacy, khai báo kỳ vọng rồi tổng exact. Bất kỳ lỗi nào đã phát hiện trước commit đều rollback. Khi tuần đổi trong lúc commit đang thực hiện, response đã xác nhận vẫn mang tuần tại lần kiểm cuối. Không chuyển request sang tuần mới hoặc báo thất bại sau commit đã xác nhận. [Ranh giới thời gian](../plan.md#tuần-hiệu-lực-và-rollover)

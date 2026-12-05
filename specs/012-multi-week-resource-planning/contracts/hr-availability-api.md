# API HR Availability theo tuần — 012

NestJS, proxy Browser `/api`. Route HR giữ session, role, UUID, `Cache-Control: no-store`, Origin ở ghi và DTO strict theo 002. `W0` là thứ Hai của tuần server theo `Asia/Ho_Chi_Minh`. Ghi cho `W0…W+3`, hai đầu gồm. Đọc tuần đơn theo ngày thứ Hai hợp lệ trong miền DATE, gồm lịch sử và future legacy ngoài cửa sổ. [API 009](../../009-hr-dev-workspace-completion/contracts/hr-maintenance-api.md) · [D012](../decisions.md).

## Đọc

`GET /employees/availability?weekStart=`. Chỉ nhận một giá trị optional, mặc định W0 khi vắng, invalid/duplicate/thừa trả 400. Giữ `{weekStart,weekEnd,employees}` của 011, thêm `currentWeekStart`, `lastEditableWeekStart`, `editable` tính ở server tại lúc đọc. Mỗi Employee giữ `id`, `displayName`, `skills`, `availability` và `capacity` cũ, thêm `revision` của cặp đã chọn hoặc `null` nếu thiếu. Đọc qua cùng manager trong snapshot nhất quán. [Mô hình capacity](../data-model.md#capacity-theo-employeeweek).

`availability` là projection **chỉ đọc** từ bảng chính. Ưu tiên row tuần chọn, nếu thiếu lấy gần nhất trước tuần chọn, sau đó sớm nhất sau tuần chọn. Nếu Employee chưa có row, trả `null`. Field `hours` số là phép chiếu compatibility, `capacity` và revision luôn thuộc tuần chọn. Tại cutover, Employee có tối đa một row từ slot nên projection giống 011 với dữ liệu đã xác nhận. Sau khi có nhiều tuần, `availability` mô tả một declaration để UI cũ đọc, còn phép tính và các form phải dùng `capacity` exact đúng tuần.

## Ghi

`PATCH /employees/:employeeId/availability` JSON strict. Giữ ba trường của 011 và thêm trường bắt buộc `expectedRevision` cho P0 sau cutover. Ví dụ tạo với expected null.

```json
{
  "weekStart": "2026-12-07",
  "declaredHoursExact": "165e-1",
  "expectedDeclaredHoursExact": null,
  "expectedRevision": null
}
```

- `expectedRevision: null` và `expectedDeclaredHoursExact: null` chỉ cho row vắng; cả hai non-null khi sửa. Revision là số nguyên trong miền cột, exact kỳ vọng là canonical đã đọc, có thể mang precision/giá trị legacy ngoài miền nhập. `declaredHoursExact` mới từ 0 đến 168, tối đa hai chữ số thập phân, kiểu chuỗi. So cả hai precondition dưới khóa trước no-op và giữ floor. Same-value hợp lệ giữ revision, update thật tăng một; tạo nhận revision 1.
- Thành công `200 {employeeId, capacity, revision}`, chỉ trả sau commit. Tuần mục tiêu cố định qua request. Kiểm horizon lúc nhận, sau khóa và ngay trước gửi commit. W0 cũ đã thành quá khứ trả 409 và rollback nếu chưa gửi commit. Một tuần tương lai vừa thành W0 có thể ghi nếu token và rule vẫn thỏa. Khi đã gửi commit, kết quả trả theo xác nhận của DB, không báo thất bại chỉ do đồng hồ sang tuần.

| HTTP | Mã hoặc kết quả |
| --- | --- |
| 400 / 415 | Tuần không hợp lệ, DTO trái kiểu/miền, field thừa hoặc media type sai. |
| 401 / 403 / 404 | Giữ Auth/Origin/role và Employee thiếu theo 009. |
| 428 | `AVAILABILITY_REVISION_REQUIRED` cho caller 011 gửi body cũ sau cutover. UI/caller tải bản mới và đọc revision. Không có nhánh ghi không token vì không thể phát hiện ABA. |
| 409 | `AVAILABILITY_WEEK_MISMATCH` nếu tuần ngoài horizon hoặc thành quá khứ khi đợi, trả biên tuần server. `AVAILABILITY_STALE` nếu precondition lệch, trả capacity/revision hiện hành. `AVAILABILITY_BELOW_ALLOCATED` nếu thấp hơn allocated exact. `AVAILABILITY_REVISION_EXHAUSTED` khi cần tăng vượt miền. |
| 503 | `AVAILABILITY_RETRYABLE` khi đã xác nhận chưa ghi/rollback. `AVAILABILITY_UNCONFIRMED` khi commit chưa rõ. Tải lại đúng Employee–Week để đối chiếu trước khi HR xác nhận lần tiếp theo. |

`AVAILABILITY_FUTURE_SLOT` và `AVAILABILITY_LEGACY_CONFLICT` thuộc xử lý slot 011. Row tuần khác không cản ghi trên bảng mới; bất thường legacy được chặn qua preflight trước cutover. Frontend 012 gặp backend 011 vẫn dùng đường đọc tuần hiện tại tương thích. Nếu thiếu metadata/revision contract thì báo chức năng chỉnh sửa 012 chưa khả dụng. Không tự gửi PATCH ba trường để vượt kiểm revision. [Cutover](../migration.md#thứ-tự-chuyển-nguồn).

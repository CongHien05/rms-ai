# API DEV Personal Allocations

**`GET /auth/me/allocations`** là endpoint read-only cho role DEV có `Principal.employeeId` hợp lệ. Giữ nguyên `GET /auth/me/employee` theo Auth 002, gồm `workContext.status=unavailable`. Browser dùng `/api` và cookie cùng origin. [Auth 002](../../002-auth-rbac/contracts/auth-rbac-api.md) · [Mô hình dữ liệu](../data-model.md)

## Query và response

- Query chỉ nhận `weekStart`, `limit`, `offset`, từng khóa tối đa một giá trị. Tuần optional, mặc định tuần máy chủ theo `Asia/Ho_Chi_Minh`. Tuần chỉ định phải là thứ Hai thực trong miền DATE. DEV có thể xem tuần khác, kể cả Allocation đã ghi trước cho tuần tương lai theo 006. Điều đó không bật thao tác ghi Availability tương lai.
- Phân trang `limit` 1–100 mặc định 20 và `offset` 0–2147483647 mặc định 0. Số nguyên thập phân, từ chối khóa dư, mảng, phần lẻ hoặc query dùng để khai danh tính. Thứ tự `appliedAt DESC, id DESC`, lấy một dòng dư cho `hasMore`. Quỹ là tổng cả tuần, không phụ thuộc trang.
- Đọc trên primary trong một snapshot `REPEATABLE READ`, cùng manager dùng cho Capacity và Allocation. Mỗi request có snapshot riêng. Reload tuần tính lại trang và tổng theo dữ liệu mới nhất đã commit.

```json
{
  "capacity": {
    "weekStart": "2026-11-30",
    "declaredHoursExact": "16e0",
    "allocatedHoursExact": "2e0",
    "remainingHoursExact": "14e0",
    "status": "AVAILABLE"
  },
  "items": [
    {
      "projectName": "Hệ thống cổng thanh toán",
      "skillName": "Thanh toán",
      "weekStart": "2026-11-30",
      "hoursExact": "2e0"
    }
  ],
  "hasMore": false
}
```

Response `200` và `Cache-Control: no-store`. Khi chưa có Allocation trả `items: []`, `hasMore: false` và Capacity thật. Với tuần đã có Allocation mà khai báo không còn trong slot, trả allocated exact và `declaredHoursExact: null`, `remainingHoursExact: null`, `status: "MISSING"`. Khi một trang ngoài phạm vi trả rỗng, UI cho quay lại trang trước và giữ tổng cả tuần.

## Quyền và xử lý lỗi

| HTTP | Kết quả |
| --- | --- |
| 400 | Tuần, phân trang hoặc query không hợp lệ. Các khóa `employeeId` và `projectId` bị từ chối. |
| 401 | Thiếu/hết phiên, tài khoản bị vô hiệu hóa theo 002. |
| 403 | Sai role hoặc DEV không có liên kết Employee hợp lệ. |
| 503 | Không đọc được nguồn dữ liệu. UI giữ trạng thái lỗi và nút thử lại, dùng empty khi server xác nhận danh sách rỗng. |

Filter `project_allocations.employeeId = Principal.employeeId` và `weekStart` trước khi chiếu các tên từ Project/Skill. Chính dòng Allocation đã commit cấp ngữ cảnh tối thiểu để đọc tên của dòng đó. Không dùng `pm_decisions`, proposal, simulation hoặc `application_results` làm nguồn danh sách. Response chỉ có tên Project/Skill, tuần, giờ và capacity. ID, actor và lịch sử PM nằm ngoài DTO. Tách quyền endpoint này khỏi các API Project/Sprint/Task, Employee directory và lịch sử Apply của PM. AC-US-06-02 tiếp tục mở. [Truy vết](../spec.md#fr-ac-và-test-mapping)

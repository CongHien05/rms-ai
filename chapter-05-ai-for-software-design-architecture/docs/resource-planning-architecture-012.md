# Kiến trúc và ERD — Lập kế hoạch nguồn lực theo tuần 012

NestJS dùng `RemainingAvailabilityService` để đọc khai báo và Allocation đã commit theo đúng Employee–Week. HR dùng thêm revision để duy trì khai báo, còn PM giữ proof `remaining-v1` dựa trên giờ còn lại chính xác. DEV lấy scope từ Employee liên kết với phiên đăng nhập. [Quyết định D012](../../specs/012-multi-week-resource-planning/decisions.md) · [ERD Risk 011](risk-intelligence-architecture-011.md).

```mermaid
erDiagram
    EMPLOYEES ||--o{ EMPLOYEE_AVAILABILITY : "khai báo theo tuần"
    EMPLOYEES ||--o{ PROJECT_ALLOCATIONS : "được phân bổ"
    PROJECTS ||--o{ PROJECT_ALLOCATIONS : "nhận phân bổ"
    SKILLS ||--o{ PROJECT_ALLOCATIONS : "kỹ năng cần"
    PM_DECISIONS ||--o| PROJECT_ALLOCATIONS : "Apply"
    EMPLOYEE_AVAILABILITY {
        varchar employeeId PK,FK
        date weekStart PK
        varchar declaredHoursExact
        int revision
        datetime updatedAt
    }
    PROJECT_ALLOCATIONS {
        varchar id PK
        varchar decisionId FK,UK
        varchar employeeId FK
        date weekStart
        varchar hoursExact
    }
```

- PK ghép khóa duy nhất theo Employee–Week. Index `(weekStart, employeeId)` hỗ trợ đọc theo tuần. FK Employee dùng `RESTRICT`. Các cột legacy trên `employees` được giữ làm ảnh đối chiếu sau migration. [Mô hình dữ liệu](../../specs/012-multi-week-resource-planning/data-model.md).
- Ghi HR khóa Account rồi Employee, trước khi so revision, exact và tổng Allocation. Apply giữ thứ tự Account → Project → Employee → EmployeeSkill. Khóa Employee giữ cả trường hợp declaration chưa có và buộc request đến sau đọc lại quỹ đã commit. [Hợp đồng HR](../../specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Tương thích PM/DEV](../../specs/012-multi-week-resource-planning/contracts/pm-dev-compatibility.md).
- Dashboard đọc roster, declarations và Allocations cùng snapshot `REPEATABLE READ`. Tổng giờ dùng phép tính exact bằng `bigint`. Tỷ lệ dùng giờ allocated của nhóm có khai báo chia cho tổng khai báo của nhóm đó. Các chỉ số hiển thị phân bổ xảy ra khi thiếu khai báo. [Công thức dashboard](../../specs/012-multi-week-resource-planning/contracts/resource-planning-dashboard.md).
- Future Apply cập nhật quỹ của tuần trong Decision. Assignment mới chỉ xét Allocation đã Apply ở tuần Việt Nam hiện tại và tài khoản DEV active. Risk 011 tiếp tục chụp đầu vào Task, nên riêng thay đổi Availability không làm assessment cũ đi. [Task workflow](../../specs/010-task-assignment-closed-loop/contracts/task-workflow-api.md) · [Risk freshness](../../specs/011-ai-risk-intelligence/contracts/snapshot-freshness.md).

Migration 012 mở rộng schema, xác minh dữ liệu trước và sau copy rồi chuyển toàn bộ writer sang bảng mới trong cửa sổ bảo trì. Sau khi phát sinh dữ liệu khác baseline, giữ bảng mới để reconcile và xuất exact. [Quy trình migration và rollback](../../specs/012-multi-week-resource-planning/migration.md).

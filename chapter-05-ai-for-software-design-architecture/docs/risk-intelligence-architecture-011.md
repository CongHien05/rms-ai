# Kiến trúc và ERD hiện hành — Risk Intelligence 011

011 mở rộng workspace PM V4 và NestJS trên schema 010. FastAPI tiếp tục phục vụ `POST /risk/predict` với artifact cố định. Luồng What-if, quyết định PM, Apply, Assignment và quyền DEV vẫn theo các milestone tương ứng. [Kiến trúc lịch sử 007](mvp-architecture-007.md) · [Task Workflow 010](../../specs/010-task-assignment-closed-loop/contracts/task-workflow-api.md) · [Kiểm chứng 011](../../chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3).

## Ranh giới thành phần

```mermaid
flowchart LR
  PM[PM Workspace V4] -->|"GET portfolio và lịch sử"| READ[Risk History và Portfolio]
  PM -->|"POST đánh giá theo Project"| WRITE[Project Risk Service]
  READ -->|"Owner scope, snapshot đọc nhất quán"| DB[(MariaDB)]
  WRITE -->|"Đọc Task, sau đó INSERT và commit"| DB
  WRITE -->|"Snapshot canonical, token nội bộ"| AI[FastAPI Risk]
  DEV[DEV Task Workflow] -->|"Cập nhật Task được giao"| DB
```

NestJS dùng Auth/RBAC để kiểm tài khoản PM, Origin của POST và quyền sở hữu Project. Đường ghi đọc snapshot `status`/`dueDate` và timestamp DB trước khi gọi FastAPI. Sau khi xác thực model response, giao dịch ghi kiểm lại Account → Session → Project trước `INSERT`. History và Portfolio chỉ truy vấn DB. Freshness so với dữ liệu đang đọc tại `asOf`. Dashboard lấy số liệu từ Project/Sprint/Task đã gom nhóm, dùng owner scope và lấy latest bằng cặp `(capturedAt, id)`. [Đường ghi](../../backend/src/projects/project-risk.service.ts) · [Danh mục](../../backend/src/projects/portfolio.controller.ts) · [Freshness](../../specs/011-ai-risk-intelligence/contracts/snapshot-freshness.md).

## ERD phần thay đổi

```mermaid
erDiagram
  USER_ACCOUNTS o|--o{ PROJECTS : owner
  PROJECTS ||--o{ SPRINTS : chua
  SPRINTS ||--o{ TASKS : chua
  PROJECTS ||--o{ RISK_ASSESSMENTS : duoc_danh_gia
  USER_ACCOUNTS ||--o{ RISK_ASSESSMENTS : actor
  RISK_ASSESSMENTS {
    varchar id PK
    varchar projectId FK
    varchar actorAccountId FK
    varchar requestKey
    datetime capturedAt
    datetime completedAt
    date assessmentDate
    varchar status
    double probability
    varchar modelVersion
    blob snapshotBytes
    binary snapshotFingerprint
    varchar scoringIdentity
    json featureValues
    json explanation
  }
```

`risk_assessments` là bảng thứ 13 theo entity nghiệp vụ hiện hành. Hai FK dùng `ON DELETE RESTRICT` và `ON UPDATE RESTRICT`. Unique index `(projectId, actorAccountId, requestKey)` giới hạn một bản ghi đã commit cho cùng thao tác. Index `(projectId, capturedAt, id)` phục vụ latest và phân trang. Các phiên bản snapshot, input policy, feature/XAI và provenance được lưu cùng bản ghi để quyết định compatibility. API không có đường sửa hoặc xóa assessment. [Lược đồ chi tiết](../../specs/011-ai-risk-intelligence/data-model.md) · [Migration 011](../../backend/src/database/migrations/1791280000000-add-risk-assessments.ts).

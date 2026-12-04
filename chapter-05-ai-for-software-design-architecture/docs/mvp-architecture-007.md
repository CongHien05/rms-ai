# Kiến trúc hiện trạng RMS-AI MVP — Milestone 007

Tài liệu này mô tả ứng viên 007, dựa trên baseline `f259bc7` và thay đổi ở nhánh `codex/007-mvp-finalization`. [Tài liệu thiết kế trước đây](current-state-architecture-b1.md) · [Ma trận yêu cầu](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-007.md).

## Thành phần và ranh giới

```mermaid
flowchart LR
  R[PM / HR / DEV] --> UI[React và Vite]
  UI -->|"Cookie session, /api"| N[NestJS]
  N --> AUTH[Authentication và RBAC]
  N --> PJ[Project, Sprint, Task]
  N --> RS[Recommendation, Optimization, What-if]
  N --> DE[Decision và Apply]
  N --> DB[(MariaDB / TypeORM)]
  PJ -->|"RiskClient, HTTP nội bộ có token"| AI[FastAPI Risk]
  AI --> M[(Model, schema, metric cố định)]
  CLI[CLI demo local] -->|"Transaction fixture đầu vào"| DB
```

Vite proxy bỏ tiền tố `/api`. NestJS xác thực phiên, Origin cho thao tác ghi và quyền server. Với Project, service đối chiếu PM chủ Project trước tác vụ. FastAPI chỉ phục vụ Risk, nhận snapshot Project và Task. Recommendation, Optimization và What-if thực thi trong NestJS. CLI demo dùng schema riêng và chỉ tạo đầu vào. Prototype render dữ liệu minh họa trong Frontend. [Proxy](../../frontend/vite.config.ts) · [Auth controller](../../backend/src/auth/auth.controller.ts) · [Controller Project](../../backend/src/projects/projects.controller.ts) · [Risk Client](../../backend/src/projects/risk-client.ts) · [FastAPI](../../ai-service/main.py).

## ERD đối chiếu entity và migration

```mermaid
erDiagram
  USER_ACCOUNTS ||--o{ AUTH_SESSIONS : session
  EMPLOYEES o|--o| USER_ACCOUNTS : "DEV duy nhất"
  USER_ACCOUNTS o|--o{ PROJECTS : "PM sở hữu"
  PROJECTS ||--o{ SPRINTS : chứa
  SPRINTS ||--o{ TASKS : chứa
  EMPLOYEES ||--o{ EMPLOYEE_SKILLS : có
  SKILLS ||--o{ EMPLOYEE_SKILLS : liên_kết
  PROJECTS ||--o{ PM_DECISIONS : lịch_sử
  USER_ACCOUNTS ||--o{ PM_DECISIONS : quyết_định
  PM_DECISIONS ||--o| DECISION_AVAILABILITY_EVIDENCE : căn_cứ
  PM_DECISIONS ||--o| PROJECT_ALLOCATIONS : áp_dụng
  PROJECTS ||--o{ PROJECT_ALLOCATIONS : nhận
  EMPLOYEES ||--o{ PROJECT_ALLOCATIONS : được_chọn
  SKILLS ||--o{ PROJECT_ALLOCATIONS : kỹ_năng
  USER_ACCOUNTS ||--o{ PROJECT_ALLOCATIONS : thực_hiện
  PM_DECISIONS ||--o{ APPLICATION_RESULTS : kết_quả
  PROJECT_ALLOCATIONS o|--o| APPLICATION_RESULTS : thành_công
  USER_ACCOUNTS ||--o{ APPLICATION_RESULTS : thực_hiện
```

Có **12 entity**, **8 migration**. Hai migration nền cho Project/Sprint/Task và Employee/Skill; sau đó thêm trạng thái Task, hạn/giờ Task, Availability, Auth/owner, Decision và Apply. Bảng `migrations` lưu lịch sử TypeORM, nằm ngoài 12 entity. Thiết kế hiện cho phép Project cũ chưa có PM owner, Employee có hoặc không có tài khoản DEV, Application Result thất bại có allocation ID null. Snapshot Decision và impact lưu JSON; các trường Employee/Skill trong snapshot không được trình bày như FK trực tiếp. Availability lưu trên Employee theo tuần. Allocation mới liên kết Employee/Skill với Project, không tạo assignment cho Task. [Entity và migration đăng ký](../../backend/src/database/database.config.ts) · [PMDecision](../../backend/src/projects/decisions/pm-decision.entity.ts) · [DecisionAvailabilityEvidence](../../backend/src/projects/decisions/decision-availability-evidence.entity.ts) · [ApplicationResult](../../backend/src/projects/allocations/application-result.entity.ts).

## Sequence Risk đến Apply Allocation

```mermaid
sequenceDiagram
  actor PM
  participant UI as React
  participant API as NestJS
  participant DB as MariaDB
  participant AI as FastAPI Risk
  PM->>UI: Đánh giá Project thật
  UI->>API: POST risk-assessments
  API->>DB: Kiểm owner, đọc Task theo Project
  API->>AI: POST risk/predict
  AI-->>API: Trạng thái, score và XAI khi scored
  API-->>UI: Kết quả đánh giá
  alt Một Skill và nhu cầu giờ
    UI->>API: POST resource-recommendations
  else Nhiều Skill và quỹ giờ chung
    UI->>API: POST resource-optimizations
  end
  API->>DB: Đọc skills, tuần và quỹ giờ còn lại
  API-->>UI: Ứng viên hoặc phương án và context hợp lệ
  UI->>API: POST simulations
  API->>DB: Kiểm tra snapshot hiện tại
  API-->>UI: Tác động giả định và bằng chứng Decision
  UI->>API: POST decisions
  API->>DB: Kiểm provenance, ghi ACCEPT hoặc REJECT
  opt ACCEPT và PM bấm Áp dụng
    UI->>API: POST decisions/id/apply
    API->>DB: Khóa và kiểm quỹ, ghi Allocation và kết quả cùng transaction
    API-->>UI: Trả trạng thái thực đã kiểm
  end
  UI->>API: Đọc lịch sử sau reload
  API->>DB: Đọc Decision và Application Result
```

Apply đối chiếu thứ tự và điều kiện theo 006. Khi mất phản hồi, dùng GET reconcile và retry theo contract. HR đọc lại quỹ đã dùng/còn lại. DEV xem hồ sơ và Skills, Work context hiện báo thiếu. [Simulation](../../specs/001-what-if-simulation/contracts/what-if-api.md) · [Decision](../../specs/003-pm-decision-workflow/contracts/pm-decision-api.md) · [Apply](../../specs/006-apply-allocation/contracts/apply-allocation-api.md).

## API và RBAC

| Nhóm | Quyền và endpoint tiêu biểu |
| --- | --- |
| Auth | Login/logout, `GET /auth/me`. DEV có `GET /auth/me/employee` theo liên kết tài khoản. |
| PM | `/projects`, `/projects/:projectId/sprints`, `/sprints/:sprintId/tasks`, Risk, Recommendation, Optimization, Simulation, Decision và Apply theo Project được sở hữu. Có quyền đọc danh mục `GET /skills` để nhập nhu cầu. |
| HR | Đọc Employee, Skills, EmployeeSkill và `GET /employees/availability`. Backend hỗ trợ tạo Employee, tạo Skill và gắn link trong phạm vi đã chạy, workspace hiện chỉ đọc. |
| AI | `GET /health` là liveness. `POST /risk/predict` dùng service token nội bộ, Node xử lý timeout và response sai. |

Cổng Auth trả 401 cho phiên thiếu/hết hạn, 403 khi role/Origin/ownership không hợp lệ theo contract. Tách 403 khỏi 404 theo route và tồn tại đối tượng thực tế. [Contract Auth/RBAC](../../specs/002-auth-rbac/contracts/auth-rbac-api.md) · [Contract Risk](../../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md) · [Contract Optimization](../../specs/005-resource-allocation-optimization/contracts/resource-optimization-api.md).

## Patterns và cấu trúc có bằng chứng

| Cấu trúc | Symbol và tác dụng | Giới hạn |
| --- | --- | --- |
| Controller–Service | `ProjectsController` gọi `ProjectRiskService` và các service Project. Phân trách nhiệm route/guard với điều phối nghiệp vụ. [Controller](../../backend/src/projects/projects.controller.ts) · [Service](../../backend/src/projects/project-risk.service.ts) | Chưa suy ra Clean Architecture hoặc DDD từ cách tổ chức này. |
| Repository | `@InjectRepository(Task)` trong `ProjectRiskService`, các repository TypeORM trong `ProjectAllocationsService` đọc/ghi dữ liệu. [Risk service](../../backend/src/projects/project-risk.service.ts) · [Allocation service](../../backend/src/projects/allocations/project-allocations.service.ts) | Repository TypeORM là cơ chế truy cập dữ liệu, chưa có repository domain riêng cho toàn hệ thống. |
| Gateway FastAPI | `RiskClient` nằm giữa NestJS và FastAPI, đặt timeout, token và xác thực response. [Risk Client](../../backend/src/projects/risk-client.ts) | Gateway cho Risk, pipeline Recommendation/Optimization/What-if không qua gateway này. |
| Transaction | `ProjectAllocationsService` dùng query runner để khóa và commit Allocation cùng kết quả thành công, hỗ trợ replay. [Allocation service](../../backend/src/projects/allocations/project-allocations.service.ts) | Lịch sử quyết định là bước riêng. Bằng chứng thất bại được lưu theo contract 006. |

## ML, XAI và tối ưu

- Risk dùng Logistic Regression `synthetic-logreg-v1` với năm feature và input tại ngày đánh giá Việt Nam. Target là có ít nhất một Task đang mở đến hạn D+1…D+7 chưa hoàn thành vào cuối ngày hạn. Gate 004 tái lập F1 khoảng 0,80077 trên 424 mẫu synthetic holdout và đối chiếu số học 1.734 snapshot. Metric phản ánh bộ synthetic đang dùng. [ML methodology và research](../../specs/004-ai-risk-prediction-enhancement/research.md) · [Artifact, inference và hồi quy](../../specs/004-ai-risk-prediction-enhancement/quickstart.md).
- XAI dùng tích có dấu coefficient × feature, cộng intercept cho logit rồi tính logistic probability. Chỉ có ở kết quả scored và có thể bỏ explanation sai mà giữ score hợp lệ. Đây là cách giải thích đóng góp vào mô hình. [Contract XAI](../../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md).
- Optimization dùng `solveExactFlow` trong `exact-max-flow.ts`, đồ thị luồng với giờ biểu diễn bằng đơn vị nguyên chính xác và BigInt. Mục tiêu là tối đa số giờ đáp ứng nhu cầu Skill trong tuần và giữ quỹ Employee dùng chung. Kết quả không tự ghi phân bổ. [Solver](../../backend/src/projects/optimization/exact-max-flow.ts) · [Thiết kế và số đo ở 005](../../specs/005-resource-allocation-optimization/research.md).

AC-US-01-01 về bàn giao Project còn mở. AC-US-05-02 partial. AC-US-06-02 chưa triển khai. Dữ liệu thật và calibration thuộc Post-MVP. [Runbook Windows](../../specs/007-mvp-finalization/quickstart.md) · [Test và giới hạn](../../chapter-08-ai-software-testing/README.md).

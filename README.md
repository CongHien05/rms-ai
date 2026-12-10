<div align="center">

# RMS-AI

**Resource planning & risk intelligence for software projects**

Hệ thống quản lý nguồn lực, đánh giá rủi ro trễ hạn và hỗ trợ ra quyết định phân bổ nhân sự cho dự án phần mềm.

![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white) ![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi&logoColor=white) ![MariaDB](https://img.shields.io/badge/Database-MariaDB-003545?style=flat-square&logo=mariadb&logoColor=white)

[![Milestone](https://img.shields.io/badge/Milestone-012-334155?style=flat-square)](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md) [![Regression](https://img.shields.io/badge/Regression%20012-364%2F364-15803D?style=flat-square)](specs/012-multi-week-resource-planning/quickstart.md) [![AI model](https://img.shields.io/badge/AI%20model-PROPOSED%20DEMO-B45309?style=flat-square)](ai-service/README.md)

[Tổng quan](#tổng-quan) · [Chức năng](#chức-năng) · [Kiến trúc](#kiến-trúc) · [Chạy dự án](#chạy-dự-án) · [Kiểm thử](#kiểm-thử) · [Tài liệu](#tài-liệu)

</div>

---

## Tổng quan

Trong các dự án phần mềm, quản lý tiến độ và phân bổ nhân sự thường bị tách rời. PM có thể phát hiện Task có nguy cơ trễ hạn nhưng vẫn cần biết ai có kỹ năng phù hợp, còn bao nhiêu giờ làm việc và phương án điều chỉnh có khả thi hay không.

RMS-AI kết nối các bước đó trong một quy trình có thể kiểm tra và truy vết: **đánh giá rủi ro → đề xuất nguồn lực → tối ưu → mô phỏng What-if → quyết định → áp dụng → giao việc → theo dõi tiến độ.** AI hỗ trợ phân tích; quyền quyết định cuối cùng thuộc PM.

Đây là đồ án học phần Xây dựng ứng dụng bằng AI end-to-end, phát triển theo Hybrid Spec-Driven Development (Hybrid SDD). Phạm vi MVP đã phát hành đến milestone 012 — Multi-week Resource Planning. Milestone 013 là ứng viên synthetic demo desktop-first đang chờ Project Owner duyệt. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md)

## Chức năng

| Workspace | Chức năng chính |
| :--- | :--- |
| **PM — Project Manager** | Portfolio, Project/Sprint/Task, đánh giá Risk và XAI, lịch sử và so sánh Risk, Recommendation, Optimization, What-if, ACCEPT/REJECT, Apply và Assignment. |
| **HR — Human Resources** | Quản lý Employee, Skill, liên kết kỹ năng, khai báo quỹ giờ theo tuần, theo dõi capacity và phân bổ trên bốn tuần. |
| **DEV — Developer** | Xem hồ sơ, kỹ năng, quỹ giờ, Allocation đã áp dụng và Task được giao; cập nhật trạng thái Task theo quyền. |

Ứng viên 013 bổ sung xếp hạng DEV theo Task trong tuần Việt Nam hiện tại bằng Random Forest, giải thích điểm và chuyển sang What-if với Evidence v3. PM lưu quyết định, Apply và giao Task ở các bước riêng. Task journal và projection phục vụ kiểm chứng trên dữ liệu synthetic. Chế độ 013 mặc định tắt. Real-data release ở trạng thái **NO-GO**. [Điều kiện demo và giới hạn](specs/013-ml-resource-recommendation/release-candidate-notes.md)

### Luồng nghiệp vụ khép kín

```mermaid
flowchart TD
    H["HR · Khai báo kỹ năng và quỹ giờ"] --> R["PM · Recommendation / Optimization"]
    P["PM · Project / Sprint / Task"] --> A["Risk Assessment + XAI"]
    A --> R
    R --> W["What-if · Mô phỏng giả định"]
    W --> D{"PM Decision"}
    D -->|REJECT| X["Lưu quyết định"]
    D -->|ACCEPT| L["Apply · Ghi nhận phân bổ"]
    L --> T["Assignment · Giao Task đủ điều kiện"]
    T --> V["DEV · Cập nhật tiến độ"]
    V --> P
```

- What-if không thay đổi dữ liệu phân bổ thực tế; ACCEPT và Apply là hai thao tác riêng.
- Recommendation, Optimization và What-if giữ ngữ cảnh của cùng một tuần; Apply tuần tương lai chưa cấp eligibility cho Assignment tuần hiện tại.
- Risk lưu snapshot, lịch sử và độ mới của đánh giá; PM chủ động chạy lại khi cần.
- Auth/RBAC giới hạn dữ liệu theo vai trò, quyền sở hữu Project và Employee đã liên kết.

### Enterprise Showcase

Bộ dữ liệu doanh nghiệp giả lập được thiết kế để trình diễn các tình huống có thật trong nghiệp vụ mà không sử dụng dữ liệu nhân sự thật.

<table>
<tr>
<td align="center"><b>20</b><br>Projects</td>
<td align="center"><b>30</b><br>Employees</td>
<td align="center"><b>31</b><br>Skills</td>
<td align="center"><b>73</b><br>Sprints</td>
<td align="center"><b>360</b><br>Tasks</td>
</tr>
<tr>
<td align="center"><b>127</b><br>Quỹ giờ theo tuần</td>
<td align="center"><b>106</b><br>Risk assessments</td>
<td align="center"><b>124</b><br>PM decisions</td>
<td align="center"><b>96</b><br>Allocations</td>
<td align="center"><b>0</b><br>Vượt quỹ giờ*</td>
</tr>
</table>

\* Số dòng Allocation vượt quỹ tại lần kiểm chứng Enterprise Showcase được ghi nhận, không phải số liệu vận hành trực tiếp. Xem [báo cáo Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) và [hướng dẫn seed](scripts/showcase/README.md).

## Kiến trúc

```mermaid
flowchart LR
    U["PM / HR / DEV"] --> FE["Frontend · React / Vite"]
    FE -->|REST /api| BE["Backend · NestJS"]
    BE -->|TypeORM| DB[("MariaDB / MySQL")]
    BE -->|Internal HTTP| AI["AI Service · FastAPI"]
    AI --> M["Risk Logistic Regression · Recommendation Random Forest"]
```

| Thành phần | Công nghệ | Trách nhiệm |
| :--- | :--- | :--- |
| Frontend | React, TypeScript, Vite | Workspace, dashboard, biểu đồ Risk, luồng mô phỏng và phân bổ. |
| Backend | NestJS, TypeORM, TypeScript | Auth/RBAC, nghiệp vụ, validation, transaction, migration và tích hợp AI. |
| AI Service | Python 3.12, FastAPI | Suy luận Risk, XAI, hợp đồng đầu vào và artifact mô hình. |
| Database | MariaDB / MySQL | Project, Sprint, Task, Employee, Skill, Availability, Risk, Decision và Allocation. |
| Engineering | Hybrid SDD, Spec Kit, Git | Đặc tả, hợp đồng API, truy vết yêu cầu, kiểm thử và review theo milestone. |

[Kiến trúc & ERD 012](chapter-05-ai-for-software-design-architecture/docs/resource-planning-architecture-012.md) · [HR API](specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Risk API](specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Portfolio API](specs/011-ai-risk-intelligence/contracts/portfolio-api.md)

## AI Risk Intelligence

Mô hình `synthetic-logreg-v1` ước lượng xác suất có ít nhất một Task đang mở tại ngày D, đến hạn trong khoảng D+1…D+7 và chưa DONE vào cuối ngày đến hạn. XAI trình bày các đóng góp có dấu vào logit của chính lượt đánh giá.

| Chỉ số trên synthetic holdout | Logistic Regression |
| :--- | ---: |
| Precision | 81.50% |
| Recall | 78.71% |
| F1-score | 80.08% |
| F1 của baseline lớp phổ biến | 76.56% |

Tập kiểm thử gồm 424 snapshot có thể chấm điểm từ 145 dự án tổng hợp; chia train/test theo Project trước khi fit mô hình. Xem [metrics.json](ai-service/artifacts/metrics.json) và [phương pháp, API, cách tái lập](ai-service/README.md).

> [!IMPORTANT]
> **PROPOSED DEMO:** Các số liệu trên không đại diện cho độ chính xác trên dữ liệu doanh nghiệp thật. Dự báo bàn giao toàn Project (`AC-US-01-01`) vẫn OPEN. XAI và so sánh snapshot không chứng minh quan hệ nhân quả. Huấn luyện, calibration trên dữ liệu thật và scheduled inference chưa thuộc MVP; optimizer xử lý một tuần mỗi lượt. HR rename/unlink tiếp tục deferred.

## Cấu trúc repository

```text
rms-ai/
├── frontend/          # React / TypeScript / Vite
├── backend/           # NestJS / TypeORM / migrations / tests
├── ai-service/        # FastAPI / model artifacts / training / tests
├── scripts/showcase/  # Bộ seed Enterprise Showcase
├── specs/             # Milestone 001–013, contracts, acceptance
├── .specify/          # Constitution và Spec Kit
├── .agents/           # Hỗ trợ quy trình phát triển
├── chapter-*/         # Tài liệu và minh chứng học phần
├── AGENTS.md          # Quy tắc làm việc trong repository
├── CONTRIBUTORS.md    # Thành viên và đóng góp của công cụ AI
└── COURSE_PROGRESS.md # Chỉ mục tiến độ và hồ sơ
```

## Chạy dự án

Hướng dẫn dưới đây dành cho Windows PowerShell. Dùng Node.js 24 LTS (từ 24.15.0), Python 3.12, MariaDB và Chrome. Tham khảo [runbook Windows đầy đủ](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows) trước khi migration hoặc seed.

Các bước sau khởi động Showcase 012. Để thử ứng viên 013 từ checkout mới, dùng datadir MariaDB synthetic độc lập và hai runner tái lập. [Quickstart 013](specs/013-ml-resource-recommendation/quickstart.md#tái-lập-013-từ-checkout-mới)

### 1. Clone và cài đặt

```powershell
git clone https://github.com/CongHien05/rms-ai.git
cd rms-ai

cd backend
npm ci --engine-strict
npm run build
cd ../frontend
npm ci --engine-strict
cd ../ai-service
py -3.12 -m venv .venv
& .venv/Scripts/python.exe -m pip install -r requirements.txt
cd ..
```

### 2. Cấu hình và khởi tạo database

Tạo một schema showcase **mới và cô lập**, tên theo mẫu `rms_ai_showcase_008_*`, với tài khoản DB riêng. Tạo `backend/.env.showcase.local` dựa trên [backend/.env.example](backend/.env.example), điền kết nối DB, Origin của frontend, AI Service URL, khóa What-if, `RISK_SERVICE_TOKEN` và bốn biến mật khẩu showcase theo runbook. Không commit cấu hình thật hoặc thông tin đăng nhập.

Từ `backend/`, sau khi kiểm tra chính xác database, cổng, datadir và phiên bản MariaDB:

```powershell
$rmsShowcaseEnv = ".env.showcase.local"
$rmsShowcaseSchema = "rms_ai_showcase_008_local" # Đổi theo schema đã tạo
node --env-file="$rmsShowcaseEnv" node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
node --env-file="$rmsShowcaseEnv" dist/database/seed-showcase.js --schema "$rmsShowcaseSchema"
```

Kiểm ledger đủ 11 migration. Seed nền từ chối schema đã có dữ liệu; không chạy lại trên database nghiệp vụ.

### 3. Khởi động ba dịch vụ

Mở ba terminal từ repository root. Đảm bảo cấu hình backend khớp với các địa chỉ bên dưới.

**Terminal 1 — AI Service**

Nạp `RISK_SERVICE_TOKEN` vào môi trường terminal, dùng cùng giá trị trong cấu hình Backend.

```powershell
cd ai-service
& .venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8001
```

**Terminal 2 — Backend**

```powershell
cd backend
node --env-file=.env.showcase.local dist/main.js
```

**Terminal 3 — Frontend**

```powershell
cd frontend
$env:BACKEND_URL = "http://127.0.0.1:3000"
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

| Dịch vụ | URL cục bộ |
| :--- | :--- |
| Frontend | http://127.0.0.1:5173 |
| Backend health | http://127.0.0.1:3000/health |
| AI health | http://127.0.0.1:8001/health |

### 4. Nạp dữ liệu Enterprise (tùy chọn)

Khi Backend và FastAPI đã chạy, từ repository root:

```powershell
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local --verify-only
```

Runner giới hạn schema showcase trên loopback, không tự xóa/reset database và hỗ trợ chạy lại idempotent. Đăng nhập bằng tài khoản được cấp trong cấu hình seed local. Xem [kịch bản demo PM → HR → DEV](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#kịch-bản-walkthrough).

## Kiểm thử

**364/364** ca regression đã đạt ở Gate 3 của milestone 012, gồm 357 ca baseline và 7 ca mới. Đây là bằng chứng ghi nhận trong hồ sơ phát hành, không phải trạng thái CI theo thời gian thực.

| Phạm vi kiểm chứng | Bằng chứng |
| :--- | :--- |
| Frontend, Backend unit, HTTP E2E dùng doubles và AI | Regression baseline và ca bổ sung |
| MariaDB runtime | Migration, exact capacity, revision, lock/race, rollback và receipt |
| Chrome end-to-end | Luồng HR–PM–DEV, FastAPI thật, Future Apply, reload và phân quyền |
| AI artifact | SHA-256 và tái lập metric holdout tổng hợp |

Chạy các lệnh sau từ thư mục tương ứng:

| Thư mục | Lệnh |
| :--- | :--- |
| `frontend/` | `npm test`, `npm run lint`, `npm run build` |
| `backend/` | `npm test`, `npm run test:e2e`, `npm run lint`, `npm run build` |
| `ai-service/` | `& .venv/Scripts/python.exe -B -m unittest discover -v` |

Kiểm thử MariaDB và Chrome cần môi trường cô lập như [Quickstart 012](specs/012-multi-week-resource-planning/quickstart.md). Xem [hồ sơ kiểm thử](chapter-08-ai-software-testing/README.md) và [checklist nghiệm thu](specs/012-multi-week-resource-planning/checklists/acceptance.md).

Ứng viên 013 đạt 413 ca hồi quy, 16/16 AT và Q6 PASS trong synthetic demo. Chrome desktop kiểm 1366×768, 1440×900 và 1920×1080. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md)

## Tài liệu

### Các milestone

| Milestone | Phạm vi |
| :--- | :--- |
| [001](specs/001-what-if-simulation/) – [003](specs/003-pm-decision-workflow/) | What-if, Auth/RBAC, PM Decision |
| [004](specs/004-ai-risk-prediction-enhancement/) – [006](specs/006-apply-allocation/) | Risk/XAI, tối ưu nguồn lực, Apply |
| [007](specs/007-mvp-finalization/) – [009](specs/009-hr-dev-workspace-completion/) | Hoàn thiện MVP, UI/UX, HR và DEV |
| [010](specs/010-task-assignment-closed-loop/) | Task Assignment và closed-loop workflow |
| [011](specs/011-ai-risk-intelligence/) | Portfolio, lịch sử, so sánh và xu hướng Risk |
| [012](specs/012-multi-week-resource-planning/) | Multi-week Resource Planning |
| [013](specs/013-ml-resource-recommendation/) | AI Task Recommendation, Evidence v3 và Task journal trong synthetic demo |

### Hồ sơ kỹ thuật và học phần

| Tài liệu | Nội dung |
| :--- | :--- |
| [Course Progress](COURSE_PROGRESS.md) | Chỉ mục chapter, tiến độ và minh chứng học phần |
| [MVP Traceability](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) | Truy vết yêu cầu và acceptance criteria hiện hành |
| [Product Walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md) | Khởi động và kịch bản trình diễn |
| [Release Notes 012](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md) | Phạm vi phát hành và giới hạn MVP |
| [UI/UX Overhaul](chapter-09-ai-technical-documentation/docs/ui-ux-overhaul-report.md) | Cải tổ giao diện Enterprise SaaS |
| [Enterprise Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) | Fixture, dữ liệu demo và kiểm chứng |
| [Constitution](.specify/memory/constitution.md) · [AGENTS](AGENTS.md) | Nguyên tắc Hybrid SDD và kiểm soát thay đổi |

## Đóng góp và AI-assisted engineering

| Thành viên / Công cụ | Vai trò |
| :--- | :--- |
| [CongHien05](https://github.com/CongHien05) — Công Hiền | Kiến trúc, Hybrid SDD, backend, AI service và duyệt nghiệm thu milestone 001–012. |
| CRISS NGUYEN | Đồng phát triển, phối hợp review và tích hợp UI/UX & Enterprise Showcase. |
| Codex | Hỗ trợ phân tích đặc tả, triển khai và kiểm chứng các milestone. |
| Antigravity | Cải tổ Design System, Enterprise Showcase và kiểm thử phát hành. |
| Cursor | Hỗ trợ chỉnh sửa, tái cấu trúc mã nguồn và phát triển cục bộ. |

Quy trình Hybrid SDD: đặc tả → kế hoạch → tác vụ → triển khai → kiểm thử → review → phát hành. Công cụ AI hỗ trợ từng giai đoạn; thành viên dự án chịu trách nhiệm kiểm tra, phê duyệt và quyết định phạm vi. Xem [CONTRIBUTORS.md](CONTRIBUTORS.md) để biết chi tiết.

---

<div align="center">

**RMS-AI · Risk intelligence meets resource planning**

Đồ án Xây dựng ứng dụng bằng AI end-to-end

</div>

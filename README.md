<div align="center">

# RMS-AI

**Resource planning & risk intelligence for software projects**

Hệ thống quản lý nguồn lực, dự báo rủi ro trễ hạn và hỗ trợ PM ra quyết định phân bổ nhân sự cho dự án phần mềm.

![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white) ![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi&logoColor=white) ![MariaDB](https://img.shields.io/badge/Database-MariaDB-003545?style=flat-square&logo=mariadb&logoColor=white)

[![Milestone](https://img.shields.io/badge/Milestone-013-334155?style=flat-square)](specs/013-ml-resource-recommendation/) [![Regression](https://img.shields.io/badge/Local%20regression-413%2F413-15803D?style=flat-square)](specs/013-ml-resource-recommendation/final-acceptance-report.md) [![Acceptance](https://img.shields.io/badge/Acceptance-16%2F16-15803D?style=flat-square)](specs/013-ml-resource-recommendation/checklists/acceptance.md) ![Release](https://img.shields.io/badge/Release-Synthetic%20demo-B45309?style=flat-square)

[Tổng quan](#tổng-quan) · [Chức năng](#chức-năng) · [Kiến trúc](#kiến-trúc) · [AI & tối ưu](#ai--tối-ưu) · [Chạy dự án](#chạy-dự-án) · [Tài khoản demo](#tài-khoản-demo) · [Kiểm thử](#kiểm-thử) · [Tài liệu](#tài-liệu)

</div>

---

## Tổng quan

Trong các dự án phần mềm, quản lý tiến độ và phân bổ nhân sự thường bị tách rời. PM cần biết Task nào có rủi ro trễ hạn, ai có kỹ năng phù hợp, còn bao nhiêu giờ khả dụng và phương án phân bổ có khả thi hay không.

RMS-AI kết nối các nghiệp vụ này bằng dự báo rủi ro, đề xuất nhân sự, tối ưu nguồn lực, What-if và quy trình quyết định có truy vết. AI hỗ trợ phân tích; PM giữ quyền quyết định cuối cùng. Hệ thống không tự động phân bổ hay giao Task từ điểm AI.

Đây là đồ án học phần Xây dựng ứng dụng bằng AI end-to-end, phát triển theo GitHub Spec Kit + Hybrid Spec-Driven Development (Hybrid SDD).

| Trạng thái baseline phát hành | Kết quả |
| :--- | :--- |
| Milestone 001–013 | Hoàn thành phạm vi synthetic demo; Feature Freeze |
| PR phát hành | [#38](https://github.com/CongHien05/rms-ai/pull/38), squash merge ngày 10/12/2026 |
| Baseline source | [`57e8cf9`](https://github.com/CongHien05/rms-ai/commit/57e8cf982b4a7171210a92379f11e9fcbafa3159) |
| Regression / Acceptance | 413/413 test PASS; 16/16 AT PASS; 23 AC có truy vết; Q1–Q6 PASS |
| Giao diện | Desktop-first: 1366×768, 1440×900, 1920×1080 |
| Dữ liệu thật / production | **NO-GO** |

Các kết quả là bằng chứng nghiệm thu local của source đã duyệt, không phải badge CI trực tiếp. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md) · [Release notes 013](specs/013-ml-resource-recommendation/release-candidate-notes.md).

## Chức năng

| Workspace | Chức năng chính |
| :--- | :--- |
| **PM — Project Manager** | Portfolio, Project/Sprint/Task, Risk/XAI và lịch sử đánh giá, đề xuất theo Skill–Week hoặc AI Task Recommendation, Optimization, What-if, ACCEPT/REJECT, Apply, Assignment. |
| **HR — Human Resources** | Employee, Skill, liên kết kỹ năng, khai báo quỹ giờ theo tuần, theo dõi capacity và allocation trên bốn tuần. |
| **DEV — Developer** | Hồ sơ, kỹ năng, quỹ giờ, allocation đã áp dụng, Task được giao và cập nhật trạng thái theo quyền. |

### Luồng nghiệp vụ

```mermaid
flowchart TD
    H["HR · Kỹ năng và quỹ giờ"] --> R["PM · Đề xuất nguồn lực"]
    P["PM · Project / Sprint / Task"] --> A["Risk Assessment + XAI"]
    P --> R
    R --> O["Skill–Week / Exact Max Flow"]
    R --> M["AI Task Recommendation + XAI"]
    O --> W["What-if"]
    M --> W
    W --> D{"PM Decision"}
    D -->|REJECT| X["Lưu quyết định"]
    D -->|ACCEPT| L["Apply · Ghi phân bổ"]
    L --> T["Assignment · PM giao Task"]
    T --> V["DEV · Cập nhật tiến độ"]
    V --> J["Task Journal nếu bật closed-loop 013"]
    V --> P
```

Sơ đồ mô tả các chức năng liên quan, không bắt buộc mọi lượt thao tác phải qua cả Risk và Optimization. What-if chỉ mô phỏng; ACCEPT, Apply và Assignment là các thao tác riêng. Phân bổ W+1 không cấp quyền giao Task ở W0. Risk được đánh giá lại theo yêu cầu PM, không tự động suy luận hoặc huấn luyện lại. Auth/RBAC giới hạn dữ liệu theo role, Project owner và Employee liên kết.

### Enterprise Showcase

Bộ dữ liệu doanh nghiệp giả lập phục vụ trình diễn, không sử dụng dữ liệu nhân sự thật.

| Projects | Employees | Skills | Sprints | Tasks |
| ---: | ---: | ---: | ---: | ---: |
| 20 | 30 | 31 | 73 | 360 |

| Quỹ giờ theo tuần | Risk assessments | PM decisions | Allocations | Vượt quỹ giờ |
| ---: | ---: | ---: | ---: | ---: |
| 127 | 106 | 124 | 96 | 0 |

Số liệu tại lần kiểm chứng Enterprise Showcase trước milestone 013, không phải số liệu live hoặc kích thước fixture của runner 013. [Báo cáo Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) · [Hướng dẫn seed](scripts/showcase/README.md).

## Kiến trúc

```mermaid
flowchart LR
    U["PM / HR / DEV"] --> FE["React / Vite"]
    FE -->|REST /api| BE["NestJS · Auth / RBAC / Business rules"]
    BE -->|TypeORM| DB[("MariaDB")]
    BE -->|Internal HTTP| AI["FastAPI"]
    AI --> LR["Risk · Logistic Regression"]
    AI --> RF["Recommendation · Random Forest"]
```

| Thành phần | Công nghệ | Trách nhiệm |
| :--- | :--- | :--- |
| Frontend | React, TypeScript, Vite | Workspace, dashboard, biểu đồ Risk, recommendation, What-if và phân bổ. |
| Backend | NestJS, TypeORM, TypeScript | Auth/RBAC, eligibility, exact hours, optimization, transaction, migration và tích hợp AI. |
| AI Service | Python 3.12, FastAPI, scikit-learn | Suy luận Risk/Recommendation từ artifact đã kiểm tra, XAI, validation. |
| Database | MariaDB | Project, Sprint, Task, Employee, Skill, Availability, Risk, Decision, Allocation; journal trong schema 013. |
| Engineering | Hybrid SDD, Spec Kit, Git | Spec, API contracts, traceability, tests và review. |

[Kiến trúc & ERD 012](chapter-05-ai-for-software-design-architecture/docs/resource-planning-architecture-012.md) · [Data model 013](specs/013-ml-resource-recommendation/data-model.md) · [HR API](specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Risk API](specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Portfolio API](specs/011-ai-risk-intelligence/contracts/portfolio-api.md) · [Recommendation API](specs/013-ml-resource-recommendation/contracts/ai-task-recommendation-api.md).

## AI & tối ưu

### 1. Risk Intelligence — Logistic Regression

Model `synthetic-logreg-v1` ước lượng xác suất có ít nhất một Task đang mở tại ngày D, đến hạn trong D+1…D+7 và chưa DONE vào cuối ngày đến hạn. XAI giải thích đóng góp có dấu của các feature vào logit; không phải dự báo bàn giao toàn Project.

| Synthetic holdout (424 snapshot, 145 Project) | Giá trị |
| :--- | ---: |
| Precision | 81.50% |
| Recall | 78.71% |
| F1-score | 80.08% |
| F1 baseline lớp phổ biến | 76.56% |

[Metrics Risk](ai-service/artifacts/metrics.json) · [AI Service](ai-service/README.md).

### 2. AI Task Recommendation — Random Forest

Model `rms013-mlp0-v1-A-forest` (48 cây, max_depth 9, min_samples_leaf 12) xếp hạng ứng viên dựa trên xác suất dự đoán DONE đúng deadline gốc trong dữ liệu synthetic. Backend lọc eligibility trước khi gọi model: Task TODO chưa giao, deadline trong W0 tính từ ngày hiện tại, estimate dương, Skill do PM xác nhận, DEV active, đủ quỹ chưa phân bổ cho toàn Task, chưa có allocation cùng Project–Employee–Week.

| Feature Set A | Ý nghĩa |
| :--- | :--- |
| `estimatedHours` | Giờ ước lượng Task |
| `daysUntilDeadline` | Số ngày còn lại tới deadline |
| `remainingHours` | Quỹ giờ chưa phân bổ W0 |
| `workloadRatio` | Tỷ lệ giờ đã phân bổ trên giờ khai báo W0 |
| `activeTaskCount` | Số Task đang mở được giao cho DEV, loại Task mục tiêu |

| Synthetic holdout (1.463 episode chín, 80 Project) | A-forest |
| :--- | ---: |
| Accuracy | 80.11% |
| F1 | 81.66% |
| AUROC | 0.8912 |
| Brier score | 0.1329 |
| Brier baseline Dummy | 0.2466 |
| ECE | 0.0296 |

XAI sử dụng đóng góp trung bình theo đường đi của các cây vào xác suất thô. Feature Set B (chuyên môn/lịch sử) chỉ dùng nghiên cứu, không chạy runtime. Nếu inference lỗi nhưng eligibility còn hợp lệ, hệ thống có thể trả rule-based fallback, không giả tạo score hay selection receipt.

[ML-P0 results](specs/013-ml-resource-recommendation/ml-p0-results.md) · [Metrics Recommendation](ai-service/artifacts/recommendation/rms013-mlp0-v1/metrics.json) · [Inference contract](specs/013-ml-resource-recommendation/contracts/ml-inference-api.md).

### 3. Resource Optimization, What-if và Closed-loop

| Thành phần | Phương pháp |
| :--- | :--- |
| Skill–Week Recommendation | Rule-based eligibility và remaining hours; có hỗ trợ một phần. |
| Exact Max Flow | Tối đa hóa tổng giờ đáp ứng theo ràng buộc capacity/skill của một tuần. |
| What-if | Phép tính exact về giờ trước/sau phương án; không suy diễn thay đổi xác suất Risk từ model. |
| Evidence v3 | HMAC, context/revision và thời hạn receipt; recheck trước Decision/Apply. |
| Task Journal | Ghi cùng transaction và revision của Task; outcome giữ UNKNOWN khi không đủ bằng chứng commit tại cutoff. |

> [!IMPORTANT]
> **PROPOSED DEMO — SYNTHETIC DATA.** Metric trên không chứng minh hiệu quả trên dữ liệu doanh nghiệp thật, quan hệ nhân quả hay chất lượng xếp hạng top-K của toàn bộ ứng viên. Dự báo bàn giao toàn Project (`AC-US-01-01`) vẫn OPEN. Chưa có scheduled inference, tự động retrain, public outcome export hoặc quy trình thu thập/retention dữ liệu thật được phê duyệt. Optimizer chạy từng tuần, chế độ 013 mặc định tắt, mobile/tablet ngoài phạm vi nghiệm thu. HR rename/unlink tiếp tục deferred.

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
├── AGENTS.md          # Quy tắc làm việc
├── CONTRIBUTORS.md    # Thành viên và đóng góp của công cụ AI
└── COURSE_PROGRESS.md # Chỉ mục tiến độ và hồ sơ
```

## Chạy dự án

Hướng dẫn Windows PowerShell. Yêu cầu Node.js 24 LTS ≥24.15.0, Python 3.12, MariaDB và Chrome desktop. [Runbook Windows](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows) · [Quickstart 013](specs/013-ml-resource-recommendation/quickstart.md).

### 1. Cài đặt lần đầu

```powershell
git clone https://github.com/CongHien05/rms-ai.git
cd rms-ai

cd backend
npm.cmd ci --engine-strict
npm.cmd run build
cd ../frontend
npm.cmd ci --engine-strict
cd ../ai-service
py -3.12 -m venv .venv
& .venv/Scripts/python.exe -m pip install -r requirements.txt
cd ..
```

Nếu đã clone và cài dependency, không cần lặp lại bước này mỗi lần chạy. Kiểm tra working tree và đồng bộ baseline theo quy trình Git của nhóm.

### 2. Chuẩn bị database và env local

- Showcase 012: schema synthetic mới dạng `rms_ai_showcase_008_*`, trên MariaDB loopback, có tài khoản DB riêng.
- Full closed-loop 013: schema mới `rms_ai_showcase_008_013_*`, MariaDB `127.0.0.1` và datadir cô lập đã xác minh; không dùng trực tiếp database showcase 012 đang có dữ liệu.
- Tạo `backend/.env.showcase.local` dựa trên [backend/.env.example](backend/.env.example). Đặt DB config, `AUTH_MODE=local`, `AUTH_FRONTEND_ORIGIN=http://127.0.0.1:5173`, `AI_SERVICE_URL=http://127.0.0.1:8001`, khóa What-if, Risk token và mật khẩu seed local. Không commit file env.
- Từ kết nối dự kiến sử dụng, kiểm tra `SELECT DATABASE(), @@port, @@datadir, VERSION()` và ledger migration. Backup trước DDL. Tên schema không đủ để chứng minh dữ liệu synthetic.

**Khởi tạo nền 012 (chỉ schema mới, chưa có dữ liệu):** để hai cờ `RECOMMENDATION_DEMO_ENABLED` và `RECOMMENDATION_CLOSED_LOOP_ENABLED` tắt trong file env local, sau đó chạy từ `backend/`:

```powershell
$rmsShowcaseEnv = '.env.showcase.local'
$rmsShowcaseSchema = 'rms_ai_showcase_008_local' # Đổi thành tên schema mới đã xác minh và khớp DB_DATABASE
node --env-file="$rmsShowcaseEnv" node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
node --env-file="$rmsShowcaseEnv" dist/database/seed-showcase.js --schema "$rmsShowcaseSchema"
```

Kiểm ledger 11 migration. Seed nền từ chối schema đã có dữ liệu; không chạy lại để đổi mật khẩu hoặc reset dữ liệu.

**Bật full demo 013:** thực hiện theo [Quickstart 013 — tái lập từ checkout mới](specs/013-ml-resource-recommendation/quickstart.md#tái-lập-013-từ-checkout-mới). Sau khi có nền 012 trên target 013 đã xác minh và backup, cấu hình local:

| Biến | Giá trị / điều kiện |
| :--- | :--- |
| `RECOMMENDATION_DEMO_ENABLED` | `true` |
| `RECOMMENDATION_CLOSED_LOOP_ENABLED` | `true` |
| `RECOMMENDATION_DEMO_SCHEMA` | Khớp `DB_DATABASE`, dạng `rms_ai_showcase_008_013_*` |
| `RECOMMENDATION_GATE3_DATADIR` | Đường dẫn datadir thực tế của instance đã xác minh |
| `RECOMMENDATION_SERVICE_TOKEN` | Secret local hợp lệ, khác `RISK_SERVICE_TOKEN` |

Chạy lại lệnh migration (không chạy lại seed nền) để áp dụng migration thứ 12; xác minh ledger trước khi khởi động NestJS. Guard 013 kiểm instance, datadir và migration. Không bật trên database thật. Hai runner kiểm chứng 013 có thể tự thiết lập môi trường disposable theo Quickstart, không thay cho cấu hình demo tương tác lâu dài.

### 3. Khởi động hằng ngày

Khởi động đúng MariaDB instance đã cấu hình trước. Mở ba terminal PowerShell độc lập từ repository root. Các ví dụ dùng cổng mặc định dưới đây; nếu đổi cổng thì đồng bộ env Backend và proxy Frontend.

**Terminal 1 — AI Service**

Nạp `RISK_SERVICE_TOKEN` và (nếu demo 013) `RECOMMENDATION_SERVICE_TOKEN` từ cấu hình local của đúng instance vào môi trường terminal, không in token ra màn hình. FastAPI và NestJS phải sử dụng cùng giá trị tương ứng.

```powershell
cd ai-service
& .venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8001
```

**Terminal 2 — Backend**

```powershell
cd backend
node --env-file=.env.showcase.local dist/main.js
```

Nếu source thay đổi hoặc chưa có `dist/`, chạy `npm.cmd run build` trước. Dùng file env khác nếu đó là file cấu hình demo 013 thực tế.

**Terminal 3 — Frontend**

```powershell
cd frontend
$env:BACKEND_URL = 'http://127.0.0.1:3000'
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

| Dịch vụ | URL cục bộ |
| :--- | :--- |
| **Frontend** | http://127.0.0.1:5173 |
| Backend health | http://127.0.0.1:3000/health |
| AI health | http://127.0.0.1:8001/health |

Kiểm health bằng `Invoke-RestMethod http://127.0.0.1:3000/health` và `Invoke-RestMethod http://127.0.0.1:8001/health`. Health không chứng minh toàn bộ ML workflow đã sẵn sàng. Kiểm PM recommendation thực tế, cấu hình readiness/token và ledger. Dừng từng dịch vụ bằng Ctrl+C trong terminal tương ứng; không dừng nhầm MariaDB đang phục vụ dự án khác.

### 4. Nạp dữ liệu Enterprise (tùy chọn)

Trên môi trường showcase 012 đã xác minh, khi Backend và AI Service đã chạy, từ repository root:

```powershell
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local --verify-only
```

Runner giới hạn schema showcase loopback, không tự xóa/reset, hỗ trợ chạy lại idempotent. Cấu hình đủ password env của fixture Enterprise (bao gồm `SHOWCASE_ENTERPRISE_PASSWORD`). Với demo 013, chuẩn bị fixture theo Quickstart riêng; không mặc định mọi Task Enterprise còn hợp lệ W0 sau khi tuần thay đổi. [Hướng dẫn seed](scripts/showcase/README.md).

## Tài khoản demo

Seed nền tạo bốn tài khoản local sau. Password là giá trị do người vận hành đặt trong env của đúng database; không có password mặc định công khai.

| Role | Email | Biến mật khẩu local |
| :--- | :--- | :--- |
| PM | `pm@showcase.rms-ai.invalid` | `SHOWCASE_PM_PASSWORD` |
| HR | `hr@showcase.rms-ai.invalid` | `SHOWCASE_HR_PASSWORD` |
| DEV | `dev@showcase.rms-ai.invalid` | `SHOWCASE_DEV_PASSWORD` |
| PM khác (test phân quyền) | `pm-other@showcase.rms-ai.invalid` | `SHOWCASE_OTHER_PM_PASSWORD` |

Enterprise có thêm PM/HR/DEV theo [fixture](scripts/showcase/enterprise-fixture.json). Chỉ cấp thông tin đăng nhập cho người tham gia demo; không ghi password vào Git.

**Đổi mật khẩu trên database synthetic hiện có:** kiểm tra đúng DB target và backup, chạy từ `backend/` sau build:

```powershell
node --env-file=.env.showcase.local dist/auth/auth-admin.js reset-password
```

Nhập email, mật khẩu mới và xác nhận tại terminal. Công cụ hiện hành yêu cầu 15–128 ký tự (tối đa 512 byte) và thu hồi session cũ sau reset. Chọn cụm mật khẩu dễ nhớ đủ độ dài; chuỗi tám ký tự như `12345678` không đáp ứng policy này. Không hạ password policy chung, không sửa hash trực tiếp trên DB nghiệp vụ. Nếu có công cụ demo local riêng, chỉ dùng sau khi xác minh target và hướng dẫn vận hành; không coi password hoặc launcher đề xuất là đã được thiết lập.

## Kịch bản demo

1. **HR:** xem Employee/Skill, khai báo availability W0 cho DEV phù hợp; kiểm remaining capacity.
2. **PM owner:** mở Project/Sprint, chọn Task TODO chưa giao với estimate dương và deadline từ hôm nay đến hết W0. Chọn Skill phù hợp, chạy Risk và xem XAI/lịch sử khi có dữ liệu hợp lệ.
3. **PM:** chuyển AI Task Recommendation, xem ranking và giải thích Random Forest; kiểm nhãn synthetic, không coi score là sự bảo đảm.
4. **PM:** chọn ứng viên có receipt còn hạn → What-if → ACCEPT → Apply → Assignment. What-if không ghi allocation; chỉ Apply ghi phân bổ, chỉ Assignment giao Task.
5. **DEV:** đăng nhập đúng người vừa được giao, chuyển TODO → IN_PROGRESS → DONE.
6. **PM:** tải lại Task và chạy lại Risk nếu cần; kết quả Risk không bắt buộc giảm. Journal trên demo 013 ghi revision đã commit; label còn UNKNOWN/PENDING nếu thiếu bằng chứng hoặc chưa tới cutoff.

Nếu không có ứng viên, kiểm Task, Skill, trạng thái DEV, declaration và existing allocation của đúng tuần; không bỏ guard để ép ra kết quả. [Product Walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md) · [Quickstart 013](specs/013-ml-resource-recommendation/quickstart.md).

## Kiểm thử

Kết quả nghiệm thu baseline 013: **413 PASS, 0 FAIL, 0 SKIP**; build/lint PASS; 16/16 AT PASS; 23 AC có truy vết; Q1–Q6 PASS. Recommendation checksum 18/18 và Risk checksum 3/3. Chrome desktop và MariaDB runtime được kiểm riêng ngoài tổng 413 test.

| Thư mục | Lệnh PowerShell | Baseline |
| :--- | :--- | ---: |
| `backend/` | `npm.cmd test` | 228 |
| `backend/` | `npm.cmd run test:e2e` | 66 |
| `frontend/` | `npm.cmd test` | 84 |
| `ai-service/` | `& .venv/Scripts/python.exe -B -m unittest discover -v` | 35 |
| **Tổng** | | **413** |

Chạy `npm.cmd run build` và `npm.cmd run lint` trong cả Backend và Frontend. Để chạy đủ HTTP E2E, cấu hình `RMS013_LIVE_AI_URL` và credential của FastAPI test riêng theo Quickstart 013; thiếu cấu hình có thể SKIP ca tích hợp thực tế. Không dùng token demo thật cho fixture test.

**Runtime MariaDB và Chrome:** sau khi chuẩn bị hai datadir cô lập, công cụ MariaDB/Chrome/Python và `RMS009_XAMPP_MYSQL` theo [Quickstart 013](specs/013-ml-resource-recommendation/quickstart.md#runner-gate-3), chạy từ `backend/`:

```powershell
npm.cmd run build
node test/runtime/ai-task-closed-loop.mariadb.mjs
node test/runtime/ai-task-closed-loop.chrome.mjs
```

Không chạy runner vào database nghiệp vụ. Kết quả runtime dưới `.local/rms013-gate3/evidence`. GitHub chưa ghi nhận workflow CI cho baseline squash merge; số PASS trên là báo cáo local. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md) · [Checklist](specs/013-ml-resource-recommendation/checklists/acceptance.md) · [Hồ sơ kiểm thử](chapter-08-ai-software-testing/README.md).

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
| [013](specs/013-ml-resource-recommendation/) | AI Task Recommendation, Evidence v3, Task journal trong synthetic demo |

### Hồ sơ kỹ thuật và học phần

| Tài liệu | Nội dung |
| :--- | :--- |
| [Course Progress](COURSE_PROGRESS.md) | Chỉ mục chapter, tiến độ và minh chứng học phần |
| [MVP Traceability](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) | Truy vết yêu cầu và acceptance criteria |
| [Product Walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md) | Khởi động và kịch bản trình diễn |
| [Release Notes 012](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md) | Phạm vi và giới hạn MVP |
| [Release Notes 013](specs/013-ml-resource-recommendation/release-candidate-notes.md) | Closed-loop, giới hạn và recovery |
| [UI/UX Overhaul](chapter-09-ai-technical-documentation/docs/ui-ux-overhaul-report.md) | Cải tổ giao diện Enterprise SaaS |
| [Enterprise Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) | Fixture, dữ liệu demo và kiểm chứng |
| [Outcome Contract](specs/013-ml-resource-recommendation/contracts/outcome-collection.md) | Journal, provenance, cutoff và label |
| [Constitution](.specify/memory/constitution.md) · [AGENTS](AGENTS.md) | Nguyên tắc Hybrid SDD và kiểm soát thay đổi |

## Đóng góp và AI-assisted engineering

| Thành viên / Công cụ | Vai trò |
| :--- | :--- |
| [CongHien05](https://github.com/CongHien05) — Công Hiền | Kiến trúc, Hybrid SDD, backend, AI service và duyệt nghiệm thu milestone 001–012. |
| CRISS NGUYEN | Đồng phát triển, phối hợp review và tích hợp UI/UX & Enterprise Showcase. |
| Codex | Hỗ trợ phân tích đặc tả, triển khai và kiểm chứng các milestone. |
| Antigravity | Cải tổ Design System, Enterprise Showcase và kiểm thử phát hành. |
| Cursor | Hỗ trợ chỉnh sửa, tái cấu trúc mã nguồn và phát triển cục bộ. |

Quy trình Hybrid SDD: đặc tả → kế hoạch → tác vụ → triển khai → kiểm thử → review → phát hành. Công cụ AI hỗ trợ từng giai đoạn; thành viên dự án chịu trách nhiệm kiểm tra, phê duyệt và quyết định phạm vi. Xem [CONTRIBUTORS.md](CONTRIBUTORS.md).

---

<div align="center">

**RMS-AI · Risk intelligence meets resource planning**

Đồ án Xây dựng ứng dụng bằng AI end-to-end

</div>

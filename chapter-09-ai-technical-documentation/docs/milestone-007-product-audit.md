# Milestone 007 — Product Audit và Gate 1

**Ngày** 2026-12-04 · **Baseline** `f259bc7727908c6ef2c9a0684f41c6a56cbe5848` · **Nhánh** `main` · **Gate 1** chờ Technical Lead khóa phạm vi.

## 1. Baseline và phương pháp

`main` sạch lúc bắt đầu. Lịch sử first-parent xác nhận 001 (#23), 002 (#24), 003 (#25), 006 (#26), 005 (#27) và 004 (#28) đã merge. Đối chiếu phạm vi theo [AGENTS](../../AGENTS.md), [Constitution 1.0.0](../../.specify/memory/constitution.md), [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md), [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md), [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md) và các contract 001–006. Đọc thêm [quyết định Human Design Review](../../chapter-04-ai-for-product-design/docs/human-review-decision-register.md) để giữ ranh giới PROPOSED UI và chính sách đã duyệt.

**Nguồn bằng chứng**. RT là Chrome hoặc HTTP trên các dịch vụ thật trong audit này. SQL là kiểm trực tiếp schema audit. AUTO là suite chạy lại ở baseline, gồm cả HTTP E2E có test double. HIST là bằng chứng trước audit ghi rõ tại [Chapter 8](../../chapter-08-ai-software-testing/README.md). CODE là đối chiếu mã nguồn. Mỗi trạng thái áp dụng đúng khả năng ở từng dòng. PARTIAL có phần runtime và phần yêu cầu còn mở. DEFERRED dành cho phần đã ra ngoài lát cắt hiện tại hoặc cần quyết định riêng. PROPOSED DEMO có thể được kiểm trên runtime thật.

## 2. Requirements coverage

| Requirement | Implementation | Test evidence | Status | Remaining gap |
| --- | --- | --- | --- | --- |
| PRD và AC-US-01-01 — dự báo bàn giao Project, kèm giải thích | Risk trong Project dùng Logistic Regression synthetic và XAI cho Task D+1…D+7 | RT/SQL Risk, AUTO; [004](../../specs/004-ai-risk-prediction-enhancement/spec.md) | **PARTIAL** | AC-US-01-01 vẫn mở. Thiếu target bàn giao Project, dữ liệu lịch sử và xác nhận ngoài synthetic. |
| AC-US-01-02/04 — dữ liệu thiếu, không chấm và lỗi | FastAPI phân biệt thiếu hạn và cửa sổ rỗng, UI không hiện phần trăm, retry khi dịch vụ lỗi | RT Risk/503/retry, AUTO | **IMPLEMENTED & VERIFIED** ở phạm vi 004 | TBD-01/07 ở phạm vi dự báo bàn giao vẫn mở. |
| AC-US-01-03 — độ mới kết quả | PM có thể bấm chấm lại snapshot hiện hành, đổi Project bỏ kết quả cũ | RT đổi Project, AUTO | **PARTIAL** | Chưa có lịch sử kết quả hoặc cảnh báo độ cũ khi Task đổi trong cùng Project. Quy tắc tự chấm lại chưa duyệt. |
| AC-US-02-01 — xếp hạng ứng viên, lý do | Recommendation theo Skill và giờ tuần, hiển thị lý do. Optimization 005 tối đa tổng giờ đáp ứng, không dùng điểm Risk làm đầu vào | RT Recommendation/Optimization, AUTO; [005](../../specs/005-resource-allocation-optimization/spec.md) | **IMPLEMENTED & VERIFIED** ở lát cắt đã duyệt | Tác động tới rủi ro thực tế, workload và tổng hợp nhu cầu tự động còn mở. |
| AC-US-02-02/03/05 — chỉ đọc, rỗng, không ép ứng viên | Danh sách rỗng có trạng thái riêng, quỹ giờ đúng tuần và không ghi Allocation | RT/SQL + AUTO | **IMPLEMENTED & VERIFIED** | Giữ tiêu chí Skill/giờ hiện hành. |
| AC-US-02-04 — dữ liệu nguồn lực thiếu, lỗi | Backend có phân biệt không khả dụng và không có ứng viên, UI có retry | CODE, AUTO và RT ca rỗng | **IMPLEMENTED & VERIFIED** ở lát cắt đã duyệt | TBD-03 cho quy tắc phù hợp nâng cao. |
| AC-US-03-01/02 — What-if đúng phương án, không ghi | NestJS tính theo scope có bằng chứng nguồn; UI hiển thị giờ hỗ trợ, giờ cần thiếu và giờ trống giả định | RT/SQL cùng Project; AUTO; [001](../../specs/001-what-if-simulation/spec.md) | **IMPLEMENTED & VERIFIED** | Chỉ báo tác động là giờ, chưa có risk delta hoặc xác suất bàn giao mới. |
| AC-US-03-03/04/05 — ràng buộc, lỗi và độ mới | Validate số giờ/tuần; invalidation, retry, timeout; thay phương án cần lượt hiện hành | RT số giờ không hợp lệ; AUTO race/timeout; HIST tình huống stale | **IMPLEMENTED & VERIFIED** trong các quyết định 001/005 | Áp dụng riêng điều kiện 006. |
| AC-US-04-01/02/03 — ACCEPT/REJECT và Apply độc lập | 003 ghi quyết định, 006 chỉ Apply phương án ACCEPT khi đủ điều kiện | RT/SQL từ cùng Project, reject 409 nếu Apply; AUTO; [003](../../specs/003-pm-decision-workflow/spec.md) · [006](../../specs/006-apply-allocation/spec.md) | **IMPLEMENTED & VERIFIED** | Một lựa chọn được chuyển tiếp tại một thời điểm. |
| AC-US-04-04/05 — stale và replay quyết định | Server kiểm context và quyền, trùng lựa chọn replay, lựa chọn trái xung đột | RT double-click; AUTO/HIST stale và idempotency | **IMPLEMENTED & VERIFIED** | Audit hiện tại dùng fixture cố định, ca tranh quỹ có bằng chứng HIST. |
| AC-US-04-06/07 — lỗi Apply, rollback, chưa xác nhận | Giao dịch, application result, GET reconcile và retry idempotent | RT replay 200; AUTO/HIST rollback, phản hồi mất và race | **IMPLEMENTED & VERIFIED** | Lượt RT hiện tại kiểm commit và replay trên DB thử nghiệm, không ép sập DB. |
| AC-US-05-01/03/04 — đọc Employee/Skill/Availability và quyền HR | HR đọc danh mục, thiếu khai báo, đã cấp/còn lại; server giới hạn quyết định cho PM | RT/SQL, HTTP 403, AUTO | **IMPLEMENTED & VERIFIED** | Phạm vi dữ liệu RMS-AI. |
| AC-US-05-02 — duy trì Employee, Skill và liên kết | Backend hỗ trợ tạo Employee, tạo Skill, thêm liên kết theo role HR. Workspace HR chỉ xem, chưa có luồng duy trì availability từ UI | RT HTTP tạo/link rồi đọc trên DB và danh mục; CODE | **PARTIAL** | Chốt tiêu chí demo API/fixture hay một lát cắt UI riêng. Full CRUD, lifecycle và HRIS ngoài đề xuất 007. |
| AC-US-06-01/03/05 — hồ sơ, kỹ năng cá nhân và thiếu Work context | `/auth/me/employee` theo liên kết tài khoản, view Công việc hiện trạng thái thiếu | RT login DEV, sau Apply, query ID khác trả 400, endpoint chính chỉ trả hồ sơ hiện hành, HTTP 403, AUTO | **IMPLEMENTED & VERIFIED** | Chỉ dùng dữ liệu hồ sơ thực có. |
| AC-US-06-02 — Project/Sprint/Task context được giao | `DevProfileService` luôn trả `workContext.status=unavailable` theo 002. Allocation không tạo giao việc Task | CODE và RT tồn tại Apply nhưng Công việc vẫn rỗng | **NOT IMPLEMENTED** | Cần quyết định sản phẩm riêng về nguồn assignment và quyền nếu triển khai. |
| AC-US-06-04 — DEV write | Chưa được duyệt, workspace chỉ xem | CODE và contract 002 | **DEFERRED** | Không suy diễn quyền ghi từ AC đọc. |
| AC-US-07-01/02/03 — workspace, PM quyết định, User–Employee | Cookie session/RBAC/ownership, Origin, ánh xạ PM và DEV theo 002 | RT 3 role + PM khác, logout; AUTO/HIST expiry và session lifecycle; [002](../../specs/002-auth-rbac/spec.md) | **IMPLEMENTED & VERIFIED** trong capability 002 | Khả năng duy trì HR và ngữ cảnh DEV vẫn theo các dòng riêng. |
| Nền tảng vận hành PM — quản lý Project/Sprint/Task | Tạo/xem Project/Sprint/Task, trạng thái và planning, tổng hợp tiến độ Sprint | RT + SQL + reload, AUTO | **IMPLEMENTED & VERIFIED** với các thao tác hiện có | Quản lý dự án tổng quát ngoài MVP. Tiến độ là số Task DONE trên tổng Task. |
| Chapter 4 — các màn xem trước và Role Preview | Luồng minh họa PM còn trong app chính. Component Role Preview nằm trong nguồn, role làm việc xuất phát từ Auth thực | RT Tổng quan/Risk center minh họa; CODE role preview | **MOCK / PROTOTYPE** | Đường vào chức năng thật cần dễ nhận ra. Giữ artefact thiết kế theo quyết định Gate 1. |
| Chế độ triển khai HTTPS theo 002 | `AuthConfig` có Secure cookie và kiểm origin/trusted proxy | CODE, AUTO; RT audit chỉ dùng loopback | **IMPLEMENTED BUT NOT VERIFIED** trên HTTPS triển khai | Không có bằng chứng TLS/reverse proxy production trong lượt này. |

## 3. Functional coverage theo role

| Role | Màn hình và chức năng audit | Kết quả và giới hạn |
| --- | --- | --- |
| PM | Đăng nhập, Tổng quan, Trung tâm rủi ro, chi tiết prototype, đề xuất và What-if prototype | Menu hiện tại mở prototype có nhãn minh họa. Các yếu tố A/B/C và quyết định trong phiên demo thuộc mock. |
| PM | Dự án, chi tiết Project, Sprint, Task, tiến độ | Tạo Project/Sprint/Task từ UI, nhập hạn/giờ, đổi `BLOCKED`, reload giữ giá trị. Kiểm form tên trống và bấm tạo hai lần. Project khác bị chặn theo ownership. |
| PM | Risk và XAI trên Project thật | Fixture đúng hạn D+7, UI hiện ngày PM, giới hạn synthetic và hai chiều đóng góp. Thiếu hạn, cửa sổ rỗng, đổi Project, dừng FastAPI rồi retry đều có ca Chrome. |
| PM | Recommendation, Optimization, What-if, ACCEPT/REJECT và lịch sử, Apply | Ca từ chối và ca chấp nhận rồi Apply dùng cùng Project. Recommendation và Optimization là hai lựa chọn nguồn phương án, What-if nhận context đúng nhánh, Apply có thao tác riêng. History và Allocation còn sau reload. |
| HR | Tổng quan nguồn lực, Nhân sự, Kỹ năng | Đọc liên kết và giờ tuần, có trạng thái thiếu. Tạo/link kiểm ở HTTP, trình duyệt chỉ đọc. Khi PM Apply 2 giờ, HR thấy quỹ đã khai báo 20, đã phân bổ 2, còn 18. |
| DEV | Tổng quan của tôi, Kỹ năng của tôi, Công việc của tôi | Hiện hồ sơ và Skill khớp liên kết. URL Project PM không đổi quyền. Công việc báo thiếu dữ liệu sau Apply, đúng contract hiện hành. |
| PM khác, phiên thiếu và đổi role | Ownership, logout, truy cập API và mở lại theo role mới | Kiểm bằng cả Chrome và HTTP. Chuyển role bằng logout/login thật. Race của session và response đến muộn đối chiếu suite tự động. |

## 4. Browser, UI/UX và khả năng tái lập

### Browser và database

Chạy Chrome 158 ở 1280×900 và 390×844, Vite, NestJS, FastAPI và MariaDB 10.4.32 thật. Fixture tạo schema `rms_ai_audit007_12a92007` riêng trên instance loopback đã xác minh data directory, áp dụng **8 migration** từ rỗng. Bản source chạy là `git archive HEAD`, với Node và Python dependencies cài mới. `D=2026-12-04` theo giờ Việt Nam, tuần availability bắt đầu `2026-11-30`. Các tài khoản, Project và Task dùng dữ liệu thử. Không đọc hay ghi database người dùng.

- **PM**: Xác suất ca BLOCKED D+7 là `0.2637220822888594`, hiển thị `26,37%` và XAI. Thử dừng FastAPI thật, UI bỏ điểm cũ, báo lỗi, chấm lại sau khi khởi động thành công. Đổi Project giữa ca scored, thiếu hạn và cửa sổ rỗng giữ đúng ngữ cảnh. Tạo Task, đổi DONE và thấy 100%, đổi BLOCKED và reload vẫn thấy trạng thái đã lưu.
- **Cùng một Project**: Recommendation rỗng và ứng viên hợp lệ. What-if 99 giờ bị từ chối, What-if hợp lệ rồi REJECT. Optimization tính hai Skill đáp ứng tổng 5 giờ trong fixture, PM chọn đúng 2 giờ cho Thanh toán. Hai lượt What-if và ACCEPT giữ nguyên bốn bảng nghiệp vụ trong phép đối chiếu. Apply mới đưa số dòng Allocation từ 0 → 1. REJECT thử Apply trả 409 và ghi kết quả audit FAILED, vẫn chỉ có một Allocation thành công. Bấm ACCEPT và Apply hai lần giữ một quyết định ACCEPT và một Allocation. HTTP Apply replay trả 200 và cùng ID. Reload giữ hai quyết định và kết quả Apply.
- **Qua role**: HR thấy Employee có 20 giờ khai báo, 2 đã phân bổ, 18 còn lại. Kiểm HTTP tạo Employee, tạo Skill, gắn liên kết và đọc lại với role HR, Chrome thấy Skill mới. DEV mở hồ sơ và Skills cá nhân, báo thiếu Work context; endpoint cá nhân từ chối tham số Employee ID với 400. PM ngoài Project, HR và DEV bị chặn ở các thao tác ngoài quyền đã thử; sau logout, `/auth/me` trả 401.
- **Tính toàn vẹn**: Bốn bảng `projects`, `tasks`, `project_allocations`, `application_results` có hash/count giữ nguyên qua Risk, nhánh Recommendation/What-if/REJECT và What-if/ACCEPT trước Apply. Sau Apply và lần gọi kiểm chứng REJECT, số dòng lần lượt là Project 7→7, Task 12→12, Allocation 0→1, Application Result 0→2. Digest Project và Task giữ nguyên. Log audit ghi 19 lượt của bộ gọi HTTP trực tiếp, 67 phản hồi API quan sát ở Chrome, và 5 lượt POST vào FastAPI. Audit này dùng HTTP thật; ca race/timeout/rollback sâu có bằng chứng riêng ở AUTO/HIST.

Ảnh và JSON lưu trong `.local/mvp007-audit/` (Git ignore). `runtime.mjs` là harness kiểm chứng local. Chạy từ `backend/` với cấu hình instance loopback đã cô lập, không copy thông tin bí mật vào báo cáo. Lượt này dùng cấu hình ngoài Git của instance kiểm thử từ 004, vẫn cấp một schema mới và secret phiên chạy riêng. `evidence.json` chỉ ghi số liệu audit, không chứa mật khẩu hoặc token.

| Minh chứng | Tệp trong thư mục bằng chứng |
| --- | --- |
| Đăng nhập sai và luồng PM prototype tách khỏi Project thật | `01-login-validation.png`, `02-pm-default-prototype.png`, `03-pm-prototype.png` |
| Risk, XAI, 390 px, dịch vụ dừng và cửa sổ rỗng | `04-pm-risk-xai.png`, `05-pm-risk-mobile.png`, `06-pm-risk-unavailable.png`, `12-pm-risk-empty.png` |
| Recommendation, Optimization, What-if và Apply của Project thật | `07-pm-recommendation.png`, `08-pm-optimization.png`, `08b-pm-optimization-mobile.png`, `09-pm-what-if.png`, `10-pm-applied.png`, `11-pm-history-after-reload.png` |
| HR thấy quỹ sau Apply và DEV thiếu công việc ở 390 px | `13-hr-capacity-after-apply.png`, `14-hr-capacity-mobile.png`, `15-dev-no-work-context.png` |

### Nhận xét UI/UX

- **Navigation**. PM mặc định mở Tổng quan minh họa có nút vào Dự án thật. Trung tâm rủi ro vẫn nằm ngang cấp Dự án, dùng dữ liệu A/B/C và dẫn tới ACCEPT prototype trong phiên. Nhãn minh họa có sẵn, nhưng người dùng phải hiểu hai nhánh song song. 007-01 xử lý bằng đường vào chính, giữ tài liệu thiết kế.
- **Layout và mật độ**. Chrome ở 390 px xếp nút dọc, Risk/XAI đọc được, bảng HR chuyển thành thẻ giữ ngữ nghĩa. Optimization nhiều dòng cần cuộn tới kết quả và bước mô phỏng. Desktop có tới năm hành động quanh tiêu đề Project, hai lịch sử tách khối và dùng một phần dữ liệu kỹ thuật, làm thứ tự thao tác khó thấy hơn. Giữ typography, màu chính và bộ button dùng chung. 007-05 chỉ nhóm và làm rõ hành động có ích.
- **Validation và feedback**. Có phản hồi đăng nhập sai, tên Project trống, thiếu Skill, What-if ngoài giới hạn, không có ứng viên và FastAPI lỗi/retry. Hai trạng thái Risk không chấm không kèm phần trăm. UI có trạng thái loading ở các request chính và success riêng cho quyết định/Apply. Race có unit test cho kết quả cũ đến muộn và response mất. Audit Chrome kiểm bấm đôi và lưu đúng số dòng. Không thấy tràn ngang trên 16 ảnh viewport đã đo. Chưa chạy bộ accessibility chuyên dụng.
- **Thuật ngữ**. `Task` trên Project hiển thị “Công việc”. Các nhãn “Mô phỏng What-if”, “Chấp nhận”, “Áp dụng phân bổ” diễn đạt ba thao tác. “Trung tâm rủi ro” và “Đánh giá rủi ro” hiện gợi hai điểm vào có ngữ nghĩa gần nhau dù một điểm vào là mock. Date input gốc của Chrome có thể hiện tháng/ngày theo locale trong khi text ngày của app hiển thị ngày/tháng. Giữ giá trị ISO ở wire, hướng dẫn đọc ngày theo tiếng Việt trong runbook.

### Engineering và fresh clone

| Kiểm tra | Kết quả |
| --- | --- |
| Cài lại theo lockfile | Dùng bản `git archive` đúng baseline. `npm ci --offline --no-audit --no-fund` và `npm run build` đạt ở Backend/Frontend với Node 24.14.1, npm 11.11.0. Cache npm có sẵn. Backend báo EBADENGINE cho ba gói Angular devkit yêu cầu nhánh 24 từ 24.15.0, và cảnh báo deprecation của tsconfck; build vẫn đạt. |
| Python sạch và artifact | Tạo venv mới Python 3.12.9, `pip install -r requirements.txt` và `pip check` đạt. FastAPI 0.165.1, Uvicorn 0.55.0 và scikit-learn 1.8.0; AI unit 15/15 và dùng venv này cho lượt runtime. Venv baseline cũ có FastAPI 0.141.1, Uvicorn 0.52.4. Chênh lệch do hai dependency không pin. Ba SHA-256 khớp [tham chiếu 004](../../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu). |
| Full regression baseline | **311/311** gồm 191 Backend unit, 52 HTTP E2E với double, 53 Frontend, 15 AI. Build/lint Backend và Frontend đạt. Py test tái lập metric holdout synthetic và giữ điểm 1.734/1.734 snapshot. |
| Migration, startup và health | DB thử nghiệm → migration (8) → FastAPI có token → NestJS có DB và AUTH origin → Vite proxy → login/PM scored. `/health` hai dịch vụ đạt. Các endpoint health là liveness, ca scored có secret hợp lệ kiểm cả dây chuyền. Runtime dùng TypeORM chạy migration trên schema mới; repo có lệnh tương ứng `npm run migration:local -- --transaction each`. |
| Secrets và phục hồi | Dùng `RISK_SERVICE_TOKEN` chung cho FastAPI/NestJS. `WHAT_IF_CONTEXT_SECRET` và `WHAT_IF_DECISION_SIGNING_KEY` độc lập, giữ qua restart khi cần dùng context đã cấp. `AUTH_FRONTEND_ORIGIN` khớp origin Vite. Khi DB chưa sẵn sàng, kiểm host/port/schema/migration; khi 401/403 kiểm phiên và role/ownership/origin; khi Risk 503 kiểm tiến trình, token và artifact rồi thử lại. Giữ rollback/migration thao tác trên DB clone. |

## 5. Documentation gap analysis

| Nguồn | Bằng chứng hiện có | Chênh lệch và việc cần làm |
| --- | --- | --- |
| Chapter 3 — PRD, US, AC | AC có nguồn và các quyết định 001–006 bổ sung theo thời điểm | Thêm bảng trạng thái hiện hành trỏ audit. Giữ nguyên AC-US-01-01, AC-US-05-02 và AC-US-06-02. Chỉ thêm disposition phạm vi demo sau khi được duyệt. |
| Chapter 4 — Product Design | Wireframe, 20 quyết định UI Approved, 12 TBD giữ lại | Giữ close-out thiết kế, bổ sung ảnh thực và sơ đồ điều hướng phân biệt Project runtime với prototype. Trỏ trạng thái HR chỉ đọc và DEV không có Work context. |
| Chapter 5 — Architecture, database, UML, patterns | B1 có component/runtime diagram và bảng pattern ở baseline cũ; API/DB ban đầu là tài liệu khái niệm. Các contract riêng bao phủ lát cắt đã triển khai | B1 còn chờ review và ghi 6 entity/2 migration; audit mới chạy 8 migration. Cần addendum kiến trúc runtime và ERD rút gọn, sequence từ Risk tới Apply, bảng pattern có symbol và hạn chế. Backend đã dùng TypeORM Repository, `RiskClient` làm gateway FastAPI và transaction trong `ProjectAllocationsService`. Recommendation và What-if thực thi trong NestJS, FastAPI chỉ phục vụ Risk. |
| Chapter 6 — Coding evidence | Có lịch sử triển khai và các mục 001/002/003/005/006 | Bổ sung chỉ mục tới 004 và diff/test thể hiện vòng lặp với AI, dùng [Final Review 004](../../chapter-08-ai-software-testing/README.md#final-review-ai-risk-prediction-enhancement-004-2026-12-04). |
| Chapter 7 — Review/refactoring | Có minh chứng race GET/PATCH, What-if, Auth, Decision và Apply | Tập hợp phát hiện → sửa đổi → kiểm chứng từ lịch sử đã có, thêm 004 và trỏ findings 007. Chỉ ghi refactor đã xảy ra và có diff. |
| Chapter 8 — Software Testing | Có các đợt nghiệm thu 001–006, phân lớp double/runtime | Trỏ log 007, luồng liên vai trò và ảnh. Tách smoke mới với regression lịch sử timeout/stale, rollback và review sản phẩm. |
| Chapter 9 — Technical Documentation, roadmap | Hướng dẫn rải giữa các README, quickstart, hợp đồng và audit adoption | Thêm một trang bàn giao demo có thứ tự startup, phạm vi thật/mẫu, hợp đồng endpoint hiện hành và troubleshooting. |
| Link tài liệu | Quét 336 đường dẫn tương đối trong 40 tệp Markdown Chapter 3–9 và README thành phần ở baseline, không thấy đích tệp bị mất | Ưu tiên sửa nội dung lỗi thời đã nêu. Liên kết và anchor mới được kiểm tại Gate 1. |
| README gốc và COURSE_PROGRESS | README còn gọi What-if/PM Decision là bản mẫu đang chờ, nói Auth/Apply là phạm vi riêng. `COURSE_PROGRESS.md` còn đoạn “Thứ tự hiện tại” và “chờ review/release” sau khi 001–006 đã merge | Backlog P0 cập nhật phần hiện hành và hướng dẫn chạy. Giữ nguyên các đoạn có mốc lịch sử. |
| Backend, Frontend và AI README | Backend có auth/migration notes sau phần starter. Frontend vẫn mang README React/Vite mặc định. AI README có token, target, liveness và khôi phục | Dẫn một hướng dẫn gốc. Backend/Frontend trỏ đúng lệnh và proxy; AI trỏ checksum, khóa cấu hình dùng chung và kiểm ca `scored` sau startup. |

[Kiến trúc B1](../../chapter-05-ai-for-software-design-architecture/docs/current-state-architecture-b1.md) · [Database Design](../../chapter-03-ai-for-requirements-product-analysis/docs/database-design.md) · [API Design](../../chapter-03-ai-for-requirements-product-analysis/docs/initial-api-contracts.md) · [Coding](../../chapter-06-ai-coding/README.md) · [Review](../../chapter-07-ai-code-review-refactoring/README.md) · [Testing](../../chapter-08-ai-software-testing/README.md) · [Technical Documentation](../README.md).

## 6. Demo readiness và kịch bản đề xuất

1. Dùng DB demo riêng với migration chuẩn. Tạo tài khoản PM chủ Project, PM ngoài Project để đối chứng, HR và DEV liên kết với Employee có Skill. Chuẩn bị một Project chính, hai Project phụ cho thiếu hạn và cửa sổ rỗng. Tính D theo `Asia/Ho_Chi_Minh`, Task mở đến hạn D+2/D+7, availability theo thứ Hai của tuần chứa D. Hạn các ca rỗng nằm ngoài cửa sổ hoặc Task đã DONE. Tạo fixture tuần trước để minh họa dữ liệu cũ khi cần.
2. HR mở Nhân sự và Kỹ năng, chỉ rõ declared/allocated/remaining, cùng trạng thái thiếu dữ liệu. DEV mở hồ sơ và kỹ năng cá nhân. Trong demo hiện hành, nói rõ workspace DEV chưa nhận Project/Sprint/Task context từ bản ghi Apply.
3. PM mở **Dự án → Project → Sprint**. Cho thấy tình trạng bị chặn rồi chạy **Đánh giá rủi ro** và đọc XAI. Giải thích đây là xác suất Task synthetic. Mở Recommendation để đánh giá một ứng viên theo nhu cầu PM nhập hoặc Optimization để tính nhiều Skill dùng chung một quỹ giờ. Risk giúp PM đọc tình huống. Người dùng nhập nhu cầu riêng ở Recommendation/Optimization.
4. Từ ứng viên Recommendation, chạy What-if rồi REJECT. Kiểm lịch sử và quỹ giờ chưa đổi. Từ gợi ý đủ điều kiện Optimization, chuyển một lựa chọn sang What-if, xem giờ giả định, ACCEPT, rồi thao tác **Áp dụng phân bổ**. Kiểm lịch sử đồng thời với kết quả Apply và reload.
5. Đổi sang HR trên cùng DB. So quỹ giờ 20 → đã phân bổ 2 → còn 18 ở fixture đang kiểm. Các số là kết quả của solver, simulation và ghi Allocation thật trên dữ liệu thử. Có thể dừng FastAPI và thử lại sau khởi động để minh họa phục hồi. Dùng 7–10 phút cho luồng chính, để lỗi/biên làm ca bổ sung.

**Thiết kế seed cần duyệt.** Chỉ ghi vào schema demo riêng có allowlist và kiểm dấu nhận diện trước thao tác. Định danh ổn định theo namespace demo, giao dịch insert/update đúng fixture, báo lô đã chạy thay vì chạm dòng ngoài namespace. Không ghi fixture đè lên quyết định hoặc phân bổ đã được người dùng tạo. Mỗi rehearsal có thể dùng schema mới hoặc run ID riêng, mỗi run lặp lại cho cùng ngày và không nhân đôi dữ liệu. Ngày và tuần được tính lại khi tạo một run mới. Bí mật cấp ngoài Git, không in mật khẩu. Seed dựng đầu vào, sử dụng inference, solver và endpoint hành vi thật để sinh đầu ra. `seed:hr:local` hiện chỉ chạy trên `rms_ai_pm_dev`, chỉ thêm HR fixture, và bỏ qua Employee theo ID đã có nên không làm mới tuần của chúng. [Seed hiện có](../../backend/src/database/seed-hr-demo.ts) · [Auth Admin](../../specs/002-auth-rbac/quickstart.md).

## 7. Backlog P0/P1/P2

Ước lượng tính theo giờ làm việc, gồm chỉnh sửa và kiểm chứng trong lát cắt ghi ở từng dòng.

| ID / Priority / Severity | File hoặc màn hình · Bằng chứng | Tác động | Sửa tối thiểu đề xuất | Acceptance Criteria | Ước lượng · Dependency |
| --- | --- | --- | --- | --- | --- |
| 007-01 · P0 · High | PM sau login, Tổng quan/Trung tâm rủi ro; ảnh 02/03, hai nhánh ở `App.tsx` | Người trình bày có thể ghi quyết định trên prototype trong khi đang chuẩn bị minh chứng dữ liệu lưu thật | PM mặc định vào Dự án thật; đổi nhãn/di chuyển entry prototype ngoài đường chính, giữ deep link Project | PM đăng nhập từ URL gốc vào danh sách thật, vào Risk đúng Project từ đó. Prototype nhận diện được trước khi mở và không xuất hiện như đường thực hiện nghiệp vụ. | 1–2 giờ · D1 |
| 007-02 · P0 · High | README gốc, seed HR và cấu hình Auth/Risk; phục dựng audit hiện phải dùng harness local và schema riêng | Fresh clone không có luồng demo ba role. Fixture cũ có thể hết hạn và ngày/tuần lệch | Runbook dev và seed demo cô lập, có ngày/tuần động, cấu hình đủ ba secret cùng Origin; thêm bước rehearsal | Hai lần chạy fixture cùng ngày không trùng; chạy vào schema khác bị từ chối; một lần chạy trên ngày khác vẫn có Task trong cửa sổ và quỹ tuần đúng. Fresh clone theo runbook làm được luồng một Project trên 3 role. | 3–4 giờ · D2, D3 |
| 007-03 · P0 · High | README gốc, COURSE_PROGRESS, Chapter 5/9, B1 và API ban đầu; các trạng thái và sơ đồ trước 001–006 | Tài liệu bàn giao hướng người đọc tới trạng thái hoặc lệnh cũ; thiếu hiện trạng UML/pattern cần review theo học phần | Đồng bộ status, thêm addendum 2–3 sơ đồ tối thiểu và bảng pattern/source, cùng chỉ mục Chapter 3–9 | README mô tả đúng What-if/Auth/Decision/Apply, link nội bộ đạt, component/ERD/sequence khớp code/8 migration, mỗi pattern có symbol và giới hạn, Technical Lead duyệt checklist học phần. | 3–4 giờ · D3, D4 |
| 007-04 · P0 · High | PRD/AC-US-01-01, 05-02, 06-02; Risk Task, HR read-only và DEV chưa có Work context | Phạm vi demo có thể bị hiểu là hoàn thành toàn bộ PRD | Chốt bằng văn bản các khoảng trống còn mở và minh chứng phù hợp cho mỗi role. Giữ nguyên identifier AC | Biên bản khóa phạm vi ghi 01-01 mở, 05-02 partial, 06-02 chưa triển khai. Slide/demo/runbook dùng cùng phạm vi, giữ dữ liệu unsupported ở trạng thái thiếu. | 0,5–1 giờ · D3 |
| 007-05 · P1 · Medium | Project detail, history và ảnh mobile; các nút Đề xuất/Tối ưu/Risk ngang cấp với hai lịch sử, lịch sử dùng UUID khi mở chi tiết | Khó theo dõi thao tác kế tiếp trên màn hẹp, mã kỹ thuật khó đọc khi trình bày | Hướng dẫn tiếp theo theo ngữ cảnh hoặc nhóm thao tác hiện có. Ưu tiên nhãn tiếng Việt nhất quán, giữ định danh trong chi tiết | Ở 390/1280 px đi từ risk → một phương án → What-if → lịch sử bằng điều hướng hiện có, không tràn ngang, AC giữ nguyên và thao tác tiếp dễ tìm. | 1–2 giờ · 007-01 |
| 007-06 · P1 · Medium | `ai-service/requirements.txt`, Node toolchain; package tương thích khác giữa venv cũ và fresh; npm cảnh báo EBADENGINE | Demo theo clone sạch có thể trôi phiên bản dù artifact giống nhau | Ghi phiên bản đã chạy và cung cấp constraint phiên bản hoặc lệnh tái lập đã xác minh, ưu tiên không đổi dependency nếu runbook đủ | Fresh install theo tài liệu qua pip check, model replay và smoke; README phân biệt phiên bản audit với Node engine do dependency yêu cầu. | 1–2 giờ · 007-02 |
| 007-07 · P2 · Low | Prototype, phần Việt/Anh trong UI, các view dài; Chapter 4 giữ screen reader chưa test | Thuật ngữ và khả năng sử dụng nâng cao chưa được kiểm đồng đều | Rà soát label, keyboard/focus và screen reader riêng sau khi luồng chính đạt | Từ ngữ chính nhất quán, tiêu điểm và tên accessible có biên bản kiểm thật, vẫn giữ nguyên layout và contract. | 1–3 giờ · 007-05 |

**Mục tiêu 1–2 ngày**. P0 khoảng **7,5–11 giờ**, thêm **1–2 giờ** rehearsal và đối chiếu bằng chứng. Mở tối đa một P1 nếu P0 đã đạt. P2 có thể hoãn.

## 8. Giới hạn Post-MVP

- Dự báo bàn giao Project, huấn luyện bằng dữ liệu thật, kiểm hiệu năng và calibration thực, giải thích nhân quả, lịch sử đánh giá và mô hình hóa độ mới.
- HRIS, full CRUD và lifecycle Employee/Skill, quản trị lịch availability nâng cao. Mức duy trì dữ liệu tối thiểu cần disposition Gate 1.
- Ngữ cảnh giao việc Project/Sprint/Task cho DEV và các thao tác ghi vai trò DEV. AC-US-06-02 còn mở.
- Mô phỏng đa chiều theo workload, tự động suy ra nhu cầu từ Risk, tối ưu nhiều tuần, tự động áp dụng Allocation, benchmark production và chuẩn accessibility đầy đủ.

## 9. Phạm vi đề xuất cho Spec Kit 007

Sau Gate 1, lập `spec.md`, `plan.md`, `tasks.md`, checklist và ma trận AT trong nhánh 007. Ba lát cắt gồm **đường vào demo thật theo role (007-01)**, **tái lập/rehearsal một Project (007-02)**, **tài liệu bàn giao và khóa phạm vi (007-03/04)**. Thiết kế giữ các hợp đồng nghiệp vụ 001–006. Một P1 được đưa vào tasks nếu có bằng chứng đủ và thời gian sau diễn tập. Gate 1 ghi đề xuất, Gate 2 mới chốt thiết kế và test, Gate 3 mới triển khai.

## 10. Quyết định cần duyệt

| ID | Quyết định và phương án đề xuất |
| --- | --- |
| D1 | PM sau đăng nhập mở Dự án thật. Prototype giữ nhãn và đường vào riêng để đối chiếu Chapter 4. |
| D2 | Duyệt seed opt-in trên schema demo riêng, ba role và PM ngoài Project đối chứng, ngày theo giờ Việt Nam. Duyệt một lượt chạy fresh clone và một lượt diễn tập. |
| D3 | Khóa demo theo 004 PROPOSED DEMO, AC-US-01-01 mở. HR đọc và thao tác tạo/liên kết qua API hoặc fixture trong demo, AC-US-05-02 partial. DEV chỉ hiện hồ sơ/kỹ năng và trạng thái chưa có Work context, AC-US-06-02 mở. Nếu yêu cầu đủ HR/DEV, mở scope riêng với estimate trước khi triển khai. |
| D4 | Chốt gói học phần tối thiểu gồm sơ đồ component hiện hành, ERD, sequence Risk → Apply, bảng pattern có mã nguồn và chỉ mục Chapter 3–9. Reviewer xác nhận gói này đáp ứng yêu cầu nộp. |

## 11. Definition of Done của RMS-AI MVP

- Technical Lead duyệt phạm vi demo và disposition AC còn mở, có ma trận trace tới code và test. Tất cả P0 đã nghiệm thu.
- Người khác có thể dùng một fresh clone và runbook để cài, migration vào schema demo riêng, tạo fixture theo ngày/tuần và đăng nhập đủ ba role. Một bước `scored` qua FastAPI xác nhận readiness.
- Chrome kiểm luồng PM từ Project thật qua XAI, Recommendation hoặc Optimization, What-if, Decision và Apply. REJECT chỉ ghi quyết định, ACCEPT trước Apply giữ quỹ, Apply thành công thay đổi đúng số giờ đúng một lần. Reload giữ Project, Task, lịch sử và Allocation. HR đọc quỹ mới, DEV chỉ thấy dữ liệu đúng quyền.
- Có bằng chứng thiếu hạn, cửa sổ rỗng, lỗi dịch vụ, retry, RBAC, race/double-submit và dữ liệu trước/sau. Phân rõ lượt chạy thật với test double, giữ regression và checksum artifact.
- README và Chapter 3–9 trỏ đúng hiện trạng, có UML/pattern và hồ sơ review, bàn giao được kịch bản bảo vệ và giới hạn thực tế. Không dùng kết quả test để đóng AC ngoài phạm vi được duyệt.

## 12. Kết luận Gate 1

**GATE 1 READY — MVP FINALIZATION**. Audit và đề xuất phạm vi sẵn sàng cho Technical Lead review. Các mục P0 và quyết định D1–D4 là điều kiện cho giai đoạn finalization, không phải bằng chứng rằng MVP đã hoàn tất.

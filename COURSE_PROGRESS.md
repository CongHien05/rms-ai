# RMS-AI — Tiến độ theo đề cương học phần

## Mục đích

Tài liệu này là chỉ mục theo dõi tiến độ RMS-AI từ Chapter 3 đến Chapter 9.
Mã nguồn thật được giữ tại `frontend/`, `backend/` và `ai-service/`; các thư mục
chapter chỉ lưu tài liệu, bằng chứng và trạng thái học tập. Mã nguồn không được
sao chép vào các thư mục chapter.

## Tiến độ

Phiên bản **012 — Multi-week Resource Planning** kế thừa Risk Intelligence và Portfolio của 011. Các mục bên dưới ghi lại từng mốc nghiệm thu. [Release notes 012](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md) · [Truy vết hiện hành](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Startup và walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md).

| Chương | Nội dung | Trạng thái | Tài liệu chính |
| --- | --- | --- | --- |
| 3 | AI trong Phân tích Yêu cầu & Sản phẩm | HOÀN THÀNH | [Theo dõi Chapter 3](chapter-03-ai-for-requirements-product-analysis/README.md) |
| 4 | AI trong Thiết kế Sản phẩm | HOÀN TẤT REVIEW THIẾT KẾ · 12 TBD GIỮ LẠI | [Theo dõi Chapter 4](chapter-04-ai-for-product-design/README.md) |
| 5 | AI trong Thiết kế & Kiến trúc Phần mềm | ĐANG THỰC HIỆN | [Theo dõi Chapter 5](chapter-05-ai-for-software-design-architecture/README.md) |
| 6 | AI Lập trình | ĐANG THỰC HIỆN | [Theo dõi Chapter 6](chapter-06-ai-coding/README.md) |
| 7 | Tái cấu trúc & Review Mã nguồn cùng AI | ĐANG THỰC HIỆN | [Theo dõi Chapter 7](chapter-07-ai-code-review-refactoring/README.md) |
| 8 | AI trong Kiểm thử Phần mềm | ĐANG THỰC HIỆN | [Theo dõi Chapter 8](chapter-08-ai-software-testing/README.md) |
| 9 | AI trong việc sinh tài liệu kỹ thuật | ĐANG THỰC HIỆN | [Theo dõi Chapter 9](chapter-09-ai-technical-documentation/README.md) |

Chapter 3 hoàn thành cơ sở yêu cầu. Chapter 4 đã đóng phạm vi review thiết kế
với 20 mục UI được duyệt và 12 câu hỏi `TBD` được giữ lại. Chapter 5 B1 vẫn
chờ duyệt. Trạng thái các chapter phản ánh tiến độ học phần và phạm vi bằng
chứng đã ghi nhận.

## Tiến độ ngày 2026-11-17

- Đã kiểm chứng luồng PM tạo/xem dự án qua UI → NestJS → MySQL local,
  dùng `GET /projects` và `POST /projects`. Tải lại trang vẫn thấy dữ liệu;
  GET API và bản ghi MySQL khớp ID. Hai migration đã áp dụng trên database
  dev riêng `rms_ai_pm_dev`; dự án thật không dẫn vào risk mock.
- Đã hoàn thành luồng PM mở dự án thật bằng ID → tạo/xem Sprint → tạo/xem Task
  trong sprint, lưu MySQL và tải lại vẫn còn dữ liệu. URL hash `#project/:id`
  giữ đúng dự án khi reload; có validation tên/tiêu đề trống, chống submit lặp,
  loading/empty/error/retry và điều hướng quay lại `#projects`.
- Đã hoàn thành tính năng PM cập nhật trạng thái Task từ UI với 4 trạng thái
  TODO, IN_PROGRESS, BLOCKED, DONE (hiển thị: Chưa làm, Đang làm, Bị chặn, Hoàn thành).
  Migration `AddStatusToTasks1791130000000` áp dụng thành công trên MySQL; API
  `PATCH /sprints/:sprintId/tasks/:taskId` kiểm tra trạng thái hợp lệ, UUID và tồn tại.
- Màn chi tiết dự án đã có PROPOSED UI tổng hợp tiến độ từng Sprint theo số lượng
  task: tổng, hoàn thành, bị chặn và tỷ lệ `DONE / tổng task`; dùng dữ liệu đã tải,
  không thêm request. Quy tắc `progressValue` và việc dùng tiến độ cho AI/rủi ro vẫn TBD.
- PASS gần nhất: Frontend 6/6 test (race và tổng hợp tiến độ), build/lint sạch;
  Backend 40/40 unit test, 6/6 e2e test và build/lint sạch. Kiểm thử trình duyệt
  với MySQL dev PASS tổng/DONE/BLOCKED, cập nhật tỷ lệ sau đổi trạng thái, reload
  giữ đúng và trạng thái sprint rỗng; task kiểm thử đã được trả về trạng thái cũ.
  Chi tiết: [triển khai Chapter 6](chapter-06-ai-coding/README.md) và
  [minh chứng Chapter 8](chapter-08-ai-software-testing/README.md).
- Chapter 5 B1 đã chỉnh theo review và vẫn chờ phê duyệt. B1 là snapshot
  trước tích hợp PM; bằng chứng runtime mới được ghi tại Chapter 6/8.
- Việc tiếp theo: cải thiện UI/UX và làm rõ luồng thao tác PM. Các chapter
  đang thực hiện tiếp tục giữ nguyên trạng thái; chưa xác minh Auth/RBAC,
  AI thật hoặc triển khai production.

## Tiến độ ngày 2026-11-18

- Hoàn thành milestone PROPOSED DEMO `dueDate` và `estimatedHours` nullable của
  Task xuyên suốt UI → API → MySQL. Task cũ giữ null; PATCH duy nhất theo Sprint
  hỗ trợ sửa riêng, xóa bằng null và giữ nguyên field bị bỏ qua.
- Migration đã chạy trên `rms_ai_pm_dev`; browser tạo → sửa → đổi status → reload
  khớp API/MySQL, không làm hỏng placeholder Task cũ hoặc tiến độ Sprint.
- PASS gần nhất: Frontend 10/10 test, Backend 42/42 unit và 6/6 e2e; build/lint
  hai phía sạch. Chi tiết ở [Chapter 6](chapter-06-ai-coding/README.md) và
  [Chapter 8](chapter-08-ai-software-testing/README.md).
- Giới hạn: `estimatedHours` là khối lượng ước tính của Task, chưa phải workload
  nhân viên vì chưa có assignee/allocation; không phải dự báo rủi ro AI.
- Màn HR đọc Employee, Skill và EmployeeSkill từ NestJS/MySQL. PROPOSED DEMO
  hiển thị số giờ còn nhận thêm theo tuần, phân biệt 0 giờ, chưa khai báo và
  khác tuần. Giờ trống do khai báo riêng.
- PASS migration và seed hai lần trên MySQL dev (5 hồ sơ mới, lần hai chèn 0).
  Browser đã đối chiếu với API/MySQL và xác nhận lỗi → thử lại. Backend đạt
  44/44 unit và 8/8 e2e, Frontend đạt 10/10 regression, build/lint hai phía PASS.
  Milestone HR chỉ đọc và chờ review. Bằng chứng tại Chapter 6/8.
- AI service có baseline Logistic Regression PROPOSED DEMO cho trễ hạn Task
  D+1…D+7, chạy trên dữ liệu giả lập. Test 424 mẫu từ 145 dự án có F1 lớp dương
  0,801 so với 0,766 của baseline đoán lớp phổ biến. PASS 9/9 unittest và HTTP
  local. Chờ review và xác minh với dữ liệu thật.
  [Lệnh tái lập và hợp đồng inference](ai-service/README.md)
- PM đã đánh giá từ chi tiết dự án qua NestJS/MySQL/FastAPI. Ngày đánh giá
  lấy theo giờ Việt Nam và UI hiển thị đúng các trạng thái của model demo.
  PASS smoke browser và đối chiếu cùng input, gồm dừng FastAPI rồi thử lại
  sau khi dịch vụ hồi phục. Chi tiết và lệnh chạy tại Chapter 6/8. Tích hợp
  chờ review, độ tin cậy trên dữ liệu thật vẫn chưa được xác minh.

## Tiến độ ngày 2026-11-19

- PM có thể yêu cầu đề xuất nhân sự từ dự án thật theo kỹ năng, tuần và số
  giờ cần. API dùng dữ liệu HR hiện có và xếp từng người theo giờ hỗ trợ.
  Đây là PROPOSED DEMO, chỉ đọc và đang chờ review.
- PASS smoke browser → NestJS → MySQL dev. TypeScript, tuần `2026-11-16`,
  8 giờ trả An Mây 8/8 rồi Bình Sương 4/8. Giờ trống của 5 hồ sơ seed giữ
  nguyên trước/sau. Test, build và lint hai phía đạt.
  [Triển khai Chapter 6](chapter-06-ai-coding/README.md) ·
  [Minh chứng Chapter 8](chapter-08-ai-software-testing/README.md).

## Tiến độ ngày 2026-11-24

- Đã audit GitHub Spec Kit 1.4.4 với Codex và soạn Constitution 1.0.0.
  Báo cáo, Constitution và đề xuất milestone What-if từ ứng viên của API
  đang chờ người phụ trách review.
  [Audit và roadmap MVP](chapter-09-ai-technical-documentation/docs/spec-kit-adoption-audit.md).

## Tiến độ ngày 2026-11-25

- Người phụ trách phê chuẩn Constitution 1.0.0, cách làm Hybrid SDD,
  cấu hình LF cho scaffold Spec Kit và roadmap MVP.
- What-if Simulation là milestone chức năng đầu tiên. Quyết định về đầu vào,
  tác động, lỗi và độ mới đã chốt ở phạm vi PROPOSED DEMO. Milestone chưa triển khai.
  [Quyết định What-if](chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-cho-what-if-đầu-tiên-2026-11-25).
- `origin/main` đã chứa PR #21 tại `616f417`. Cây nội dung của commit đó
  khớp với HEAD `83e13b0`. [Báo cáo tích hợp](chapter-09-ai-technical-documentation/docs/spec-kit-adoption-audit.md).
- What-if 001 đã triển khai ở phạm vi **PROPOSED DEMO**, chờ review Gate 3.
  Phép tính deterministic trong NestJS dùng giờ trống đọc lại và kết thúc
  ở kết quả giả định. Backend đạt 83 unit và 16 HTTP E2E với test double;
  Frontend đạt 25 unit. Browser dev và SQL trước/sau xác nhận lát cắt
  chỉ đọc trên dữ liệu hiện có. Chapter 5 B1 tiếp tục chờ duyệt.
  [Bằng chứng và giới hạn](chapter-08-ai-software-testing/README.md#kiểm-chứng-what-if-001-2026-11-25).

## Tiến độ ngày 2026-11-26

- Milestone 002 hoàn thành hồ sơ Gate 2 cho Authentication & RBAC.
  D1–D3 đã được người phụ trách phê duyệt; đặc tả, thiết kế và danh sách tác vụ
  phục vụ lượt triển khai riêng. [Theo dõi Chapter 5](chapter-05-ai-for-software-design-architecture/README.md#gate-2-authentication--rbac-002-2026-11-26).
- Milestone 002 đã triển khai và đạt kiểm chứng Gate 3 trên MariaDB clone.
  Baseline 126 ca được bảo toàn. HTTP runtime bao phủ 25 route, có Chrome
  cho PM/HR/DEV và snapshot trước/sau migration. Hồ sơ chờ người phụ trách
  review. [Bàn giao Gate 3](chapter-09-ai-technical-documentation/README.md#bàn-giao-gate-3-authentication--rbac-002-2026-11-26).
- Milestone 003 hoàn thành hồ sơ thiết kế Gate 2 cho PM Decision Workflow
  theo D1–D3 đã duyệt. Nghiệm thu test và MariaDB clone thuộc lượt triển khai.
  [Theo dõi Chapter 5](chapter-05-ai-for-software-design-architecture/README.md#gate-2-pm-decision-workflow-003-2026-11-26).
- Milestone 003 có luồng ACCEPT/REJECT và lịch sử theo Project. Kết quả
  kiểm thử và trạng thái review Gate 3 được ghi riêng tại
  [Chapter 9](chapter-09-ai-technical-documentation/README.md#bàn-giao-gate-3-pm-decision-workflow-003-2026-11-26).

## Thứ tự triển khai và các gate 004–006 (lịch sử)

- Ưu tiên Apply Allocation 006 sau 003 theo quyết định người phụ trách.
  006 dùng phương án đã chấp nhận từ 003, dữ liệu giờ trống theo tuần từ
  luồng 001 và quyền Project từ 002. Hai mốc 004 và 005 không chặn 006.
- Thứ tự hiện tại là **006 → 005 → 004**, giữ nguyên mã milestone. 005
  Resource Allocation Optimization đạt nghiệm thu trên clone và Final Review.
  Release Ready, chờ quyền thực hiện các thao tác Git. [Đặc tả 005](specs/005-resource-allocation-optimization/spec.md) ·
  [Minh chứng](chapter-08-ai-software-testing/README.md#kiểm-chứng-resource-allocation-optimization-005-2026-12-03).
- 004 AI Risk Prediction Enhancement đã tới Decision Gate ngày 2026-12-04.
  Kết quả **NO-GO cho real-data training**. Phạm vi **PROPOSED DEMO** và
  D1–D3 chờ duyệt trước Gate 2. [Báo cáo Decision Gate](chapter-05-ai-for-software-design-architecture/docs/milestone-004-final-dataset-decision-gate.md).
- 004 có hồ sơ thiết kế Gate 2 để review. Technical Lead đã duyệt kết quả
  feasibility và hướng synthetic **GO WITH CONDITIONS**. D1–D3 chờ chốt,
  D4 giải thích điểm mô hình là đề xuất riêng. [Hồ sơ Gate 2](specs/004-ai-risk-prediction-enhancement/spec.md).
- 004 đạt **GATE 3 PASS — FULL SCOPE** theo D1–D3 đã duyệt và D4 mở sau khi
  Phase A đạt. Đủ 13/13 tác vụ, 304 ca tự động và nghiệm thu runtime trên
  DB thử nghiệm. [Kiểm chứng Gate 3](chapter-08-ai-software-testing/README.md#kiểm-chứng-gate-3-ai-risk-prediction-enhancement-004-2026-12-04).
- 004 đạt **FINAL REVIEW PASS — RELEASE READY** với 311/311 test, xác minh
  lại Chrome–NestJS–MariaDB–FastAPI và SHA-256 của ba artifact. Chờ người
  phụ trách duyệt thao tác release. AC-US-01-01 về bàn giao Project còn mở.
  [Bằng chứng Final Review](chapter-08-ai-software-testing/README.md#final-review-ai-risk-prediction-enhancement-004-2026-12-04).
- 006 hoàn tất hồ sơ Gate 2 theo D1–D4 đã duyệt. Kiểm thử triển khai và
  nghiệm thu MariaDB clone thuộc lượt sau.
  [Đặc tả 006](specs/006-apply-allocation/spec.md) · [Kế hoạch](specs/006-apply-allocation/plan.md).
- 006 đã triển khai Apply Allocation và kiểm chứng trên MariaDB clone.
  [Bàn giao Gate 3](chapter-09-ai-technical-documentation/README.md#bàn-giao-gate-3-apply-allocation-006-2026-11-27)
  chờ người phụ trách duyệt.

## Milestone 007 — Product Audit và Gate 1 (2026-12-04)

- 001–006 đã merge vào `main`. Gate 1 của 007 kiểm baseline `f259bc7`,
  chạy lại 311 ca và xác minh luồng cùng một Project trên Chrome, NestJS,
  MariaDB và FastAPI. Đã đối chiếu PM, HR và DEV với yêu cầu, hợp đồng
  và tài liệu Chapter 3–9.
- **GATE 1 READY — MVP FINALIZATION**. Chờ Technical Lead chốt D1–D4 về
  đường vào demo thật, fixture cô lập, các AC còn mở và gói minh chứng học
  phần. AC-US-01-01 về bàn giao Project vẫn mở.
  [Báo cáo Product Audit](chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md).

## Milestone 007 — Gate 2 và triển khai Gate 3

- Technical Lead duyệt Gate 2. Phạm vi khóa ở điều hướng Project thật, seed
  demo cô lập, Windows fresh checkout và tài liệu học phần hiện hành.
  [Đặc tả](specs/007-mvp-finalization/spec.md) ·
  [Tác vụ](specs/007-mvp-finalization/tasks.md).
- Đã kiểm luồng Project PM và fixture demo trên Chrome, NestJS, MariaDB và
  FastAPI thật. AC-US-01-01 vẫn mở, AC-US-05-02 partial, AC-US-06-02 chưa
  triển khai. [Bằng chứng Gate 3](chapter-08-ai-software-testing/README.md#milestone-007--kiểm-chứng-gate-3).
- **GATE 3 PASS — FULL SCOPE**. Hoàn tất 14/14 tác vụ, 4 P0 và 2 P1.
  Regression đạt 317/317, browser kiểm lại từ ứng viên sạch trên schema riêng.
  P2 giữ deferred. Chờ Technical Lead Final Review.
  [Kịch bản bảo vệ](specs/007-mvp-finalization/demo-rehearsal.md).

## Milestone 008 — Nâng cấp UI/UX (2026-12-05)

- **GATE 3 PASS — UI/UX ENHANCEMENT READY FOR USER REVIEW**. Hoàn tất shell và
  Login, danh sách dự án, Project Workspace sáu tab, Risk/XAI, nguồn lực,
  What-if và lịch sử, cùng workspace HR/DEV. Chờ người phụ trách review UI thật.
- Regression 320/320, gồm 317 ca baseline và 3 ca mới. Build/lint đạt,
  ba checksum AI khớp. Chrome đi trọn nghiệp vụ trên MariaDB cô lập, có ảnh
  trước/sau và kiểm ở 1920, 1440, 1280, 768 và 390 px.
  [Hồ sơ Spec Kit](specs/008-professional-ui-ux/spec.md) ·
  [Nghiệm thu và mở ứng dụng](specs/008-professional-ui-ux/verification.md).
- Người phụ trách review và yêu cầu Revision V3. V3 áp dụng bố cục Sprint & Task
  từ SVG, tổ chức lại điều hướng Project và chuẩn bị showcase có 7 Project,
  12 nhân sự và 10 kỹ năng trên schema riêng. [Hồ sơ V3](specs/008-professional-ui-ux/visual-revision-v3.md).
- **VISUAL REVISION V3 — READY FOR USER REVIEW**. Kiểm thử 324/324, Chrome
  chạy luồng PM/HR/DEV trên showcase với 42 cặp ảnh. Phiên review tách khỏi
  dữ liệu kiểm thử đã áp dụng. Chờ người phụ trách duyệt giao diện.
  [Kết quả và cách mở](specs/008-professional-ui-ux/visual-revision-v3.md).
- **VISUAL REVISION V4 — APPROVED BY TECHNICAL LEAD**. Tinh chỉnh Tổng quan,
  Nguồn lực và Apply theo review V3. Kiểm thử 326/326, Chrome chạy trên
  showcase riêng, có ZIP 15 ảnh 1366×768. Technical Lead đã duyệt giao diện.
  [Hồ sơ V4](specs/008-professional-ui-ux/visual-refinement-v4.md).

## Milestone 009 — Gate 1 HR & DEV Workspace Completion (2026-12-05)

- **GATE 1 READY — HR & DEV WORKSPACE COMPLETION**. Audit V4 local, chạy lại
  326/326 ca và kiểm HR, DEV cùng nghiệp vụ đọc của PM qua Chrome, API và
  MariaDB showcase. 008 chưa merge. Technical Lead review phạm vi và các
  quyết định Gate 2 trước khi triển khai. AC-US-06-02 vẫn mở.
  [Báo cáo Gate 1](chapter-09-ai-technical-documentation/docs/milestone-009-hr-dev-audit.md).

## Milestone 009 — Gate 2 HR & DEV Workspace Completion (2026-12-05)

- **GATE 2 READY — HR & DEV WORKSPACE COMPLETION** trên release 008
  `61173abff4779f022e507abf5618d7e72c03fb5c`. D1–D7 xác định HR maintenance,
  Availability tuần hiện tại, DEV read-only và P1 có điều kiện. Gate 3 mới
  triển khai và nghiệm thu các ca ghi/race trên MariaDB thật. AC-US-06-02 vẫn mở.
  [Hồ sơ Gate 2](specs/009-hr-dev-workspace-completion/spec.md).

## Milestone 009 — Gate 3 HR & DEV Workspace Completion (2026-12-05)

- **GATE 3 PASS — P0 COMPLETE, P1 DEFERRED**. Hoàn tất 14/14 tác vụ P0.
  Regression **343/343**, giữ 326 ca 008. Build/lint và ba checksum AI đạt.
  MariaDB thật xác nhận cả hai thứ tự HR/Apply, rollback và ranh giới tuần.
  Chrome xác nhận HR → PM → DEV, reload và lưu 10 ảnh ở hai kích thước.
- AC-US-05-02 đạt trong lát cắt maintenance 009. Availability dùng một slot
  cho tuần hiện tại. AC-US-06-02 còn mở cho 010. Chờ Technical Lead Final Review.
  [Minh chứng Gate 3](chapter-08-ai-software-testing/README.md#milestone-009--kiểm-chứng-gate-3).

## Milestone 009 — Phạm vi phát hành (2026-12-05)

- Technical Lead chấp thuận release P0 sau Final Review. AC-US-05-02 đạt
  trong phạm vi tạo Employee/Skill, gắn Skill và Availability tuần hiện tại.
  AC-US-06-02 **OPEN**, quyền ghi DEV theo AC-US-06-04 chưa triển khai.
  Rename và unlink tiếp tục deferred. Availability nhiều tuần chưa hỗ trợ.
  Huấn luyện và hiệu chỉnh AI bằng dữ liệu thật thuộc Post-MVP.
  [Phạm vi phát hành](specs/009-hr-dev-workspace-completion/spec.md#phạm-vi-phát-hành).

## Milestone 010 — Gate 1 Task Assignment & Closed-loop Workflow (2026-12-05)

- **GATE 1 READY.** Hoàn tất audit trên merge 009, chạy lại 343/343 tests và
  xác minh hai snapshot synthetic bằng FastAPI. Đề xuất phạm vi tối thiểu để
  PM giao Task, DEV cập nhật status và PM chủ động đánh giá lại Risk.
- AC-US-06-02 còn **OPEN**. AC-US-06-04/TBD-12 và các quyết định về eligibility,
  chuyển trạng thái, concurrency chờ Technical Lead khóa ở Gate 2.
  [Báo cáo Gate 1](chapter-09-ai-technical-documentation/docs/milestone-010-task-assignment-audit.md).

## Milestone 010 — Gate 2 Task Assignment & Closed-loop Workflow (2026-12-05)

- **GATE 2 READY.** Chốt một assignee, kiểm eligibility dựa trên Apply và
  quyền ghi `status` của DEV trên Task được giao. 11 FR/AC, 16 AT, 18 task P0.
- Chạy lại 343/343 ca baseline 009. AC-US-06-02/04 chờ nghiệm thu. Hồ sơ
  migration, transaction/revision và kịch bản E2E thật chờ Technical Lead
  review trước khi triển khai. [Hồ sơ Gate 2](specs/010-task-assignment-closed-loop/spec.md).

## Milestone 010 — Gate 3 Task Assignment & Closed-loop Workflow (2026-12-05)

- **GATE 3 PASS.** 18/18 task P0, 16/16 AT, regression 347/347. PM phân công,
  DEV cập nhật status, PM thấy tiến độ mới và chủ động đánh giá lại Risk.
- AC-US-06-02 và AC-US-06-04 đạt trong phạm vi đã duyệt. MariaDB riêng và
  Chrome/FastAPI có bằng chứng. Chờ Technical Lead Final Review.
  [Minh chứng Gate 3](chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

## Milestone 010 — Release và Feature & UI Freeze

PR Milestone 010 đã merge và được xác minh trên `main`. Chuỗi **001–010** hoàn tất phát hành và **RMS-AI — FEATURE & UI FREEZE** đang có hiệu lực. Chỉ mở hotfix cho lỗi ảnh hưởng demo, bảo mật hoặc tính toàn vẹn dữ liệu. Phạm vi bàn giao kết thúc ở 010. [Bàn giao release](chapter-09-ai-technical-documentation/docs/milestone-010-release-and-freeze.md).

## Product readiness — 2026-12-06

Đã chạy Chrome desktop trên release 010 với NestJS, FastAPI và XAMPP MariaDB riêng. Đã kiểm luồng ba vai trò, vòng lặp Task/Risk và khôi phục showcase về bộ dữ liệu khởi đầu. Hồi quy 347/347 là bằng chứng release 010 được dùng lại. [Hướng dẫn trải nghiệm và bảo vệ](chapter-09-ai-technical-documentation/docs/product-walkthrough.md).

## Milestone 011 — Gate 1 AI Risk Intelligence & Portfolio Dashboard (2026-12-06)

**GATE 1 READY — AI RISK INTELLIGENCE & PORTFOLIO DASHBOARD**. Audit baseline
`1f532f3` và chạy lại 347/347 test. Đề xuất lưu lịch sử Risk, so sánh snapshot
và tổng hợp danh mục theo PM owner. Technical Lead review các quyết định P0
trước Gate 2. [Báo cáo Gate 1](chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-audit.md).

## Milestone 011 — Gate 2 AI Risk Intelligence (2026-12-06)

**GATE 2 READY — AI RISK INTELLIGENCE**. Gate 1 được review **APPROVED WITH SCOPE ADJUSTMENT**. Đối chiếu D011-01–D011-06, bổ sung canonical snapshot và trend P0. Hồ sơ gồm 13 FR/AC, 20 AT và 16 tác vụ A/B/C/D, ước lượng P0 10–14 ngày công. Hồi quy baseline 347/347. Chờ Technical Lead review trước Gate 3. [Đặc tả](specs/011-ai-risk-intelligence/spec.md) · [Kế hoạch](specs/011-ai-risk-intelligence/plan.md).

## Milestone 011 — Gate 3 AI Risk Intelligence (2026-12-06)

**GATE 3 PASS — AI RISK INTELLIGENCE COMPLETE**. Đạt 16/16 task, 13/13 FR/AC, 20/20 AT và 357/357 hồi quy. Đã xác minh migration/rollback trên clone 010, concurrency, freshness, portfolio khớp SQL và Chrome PM–HR–DEV với FastAPI thật. `AC-US-01-01` tiếp tục OPEN. Chờ Technical Lead Final Review. [Báo cáo Gate 3](chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

## Milestone 011 — Final Review và bàn giao release

Technical Lead chấp thuận có điều kiện. Final Review xác minh manifest Gate 3, 20/20 AT, hồi quy 357/357 và kiểm tra lại build/lint. Hồ sơ 011 mô tả migration, rủi ro rollback schema và giới hạn của Risk synthetic. [Release notes và Final Review](chapter-09-ai-technical-documentation/docs/milestone-011-release-notes.md).

## Milestone 012 — Gate 1 Multi-week Resource Planning (2026-12-06)

**GATE 1 READY — MULTI-WEEK RESOURCE PLANNING**. Audit release 011 `527a20e`, hồi quy **357/357** và ba checksum AI khớp. Đề xuất nguồn khai báo duy nhất theo Employee–Week và giữ khóa Employee chung với Apply. Technical Lead review D012-01–D012-06 trước Gate 2. [Báo cáo Gate 1](chapter-09-ai-technical-documentation/docs/milestone-012-resource-planning-audit.md).

## Milestone 012 — Gate 2 Multi-week Resource Planning (2026-12-06)

**GATE 2 READY — MULTI-WEEK RESOURCE PLANNING**. Phạm vi ghi HR từ tuần Việt Nam hiện tại đến ba tuần sau. Hồ sơ có 13 FR/AC, 20 AT, 18 tác vụ A–D và ước lượng 8–12 ngày công. Hồi quy baseline 357/357. Chờ Technical Lead review trước Gate 3. [Quyết định](specs/012-multi-week-resource-planning/decisions.md) · [Đặc tả](specs/012-multi-week-resource-planning/spec.md) · [Kế hoạch](specs/012-multi-week-resource-planning/plan.md).

## Milestone 012 — Gate 3 và Final Review (2026-12-06)

Người phụ trách duyệt triển khai và phát hành với điều kiện nghiệm thu. 18/18 tác vụ, 13/13 FR/AC, 20/20 AT và 364/364 test đạt. Đã kiểm migration và rollback trên clone 011, concurrency MariaDB, Chrome/FastAPI, tương thích 011/012 và build/lint hai app. [Hồ sơ kiểm thử](chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3) · [Final Review](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md#final-review).

## Cải tổ UI/UX Frontend trên nền 012 (2026-12-06 — Chờ review)

Hoàn tất chuẩn hóa Design System (`frontend/src/styles/`, `frontend/src/components/ui/`) và cải tổ giao diện Login, PM (`#overview`, `#projects`, 6 tab `#project/:id`, Risk XAI, What-if/Quyết định/Áp dụng), HR (tóm tắt 4 tuần, bảng/ma trận 4 tuần, Drawer bảo trì) và DEV (`Tổng quan`, `Công việc`, `Phân bổ của tôi`, `Kỹ năng`) trên baseline `e7a623051e105c58b0ce1ebcca58428c332d11b2` mà không thay đổi backend, DB schema, Auth/RBAC hay AI model. Kiểm thử tự động đạt **366/366** (`73` Frontend + `223` Backend unit + `55` Backend E2E + `15` AI Service), `tsc`/`vite build` và `oxlint` sạch; đã xác minh Browser E2E thực tế trên stack MariaDB/NestJS/FastAPI cho cả 3 vai trò (`0` console error, `0` HTTP 5xx). **Chờ người phụ trách / Technical Lead review.** [Báo cáo UI/UX Overhaul](chapter-09-ai-technical-documentation/docs/ui-ux-overhaul-report.md) · [Ghi nhận Chapter 4](chapter-04-ai-for-product-design/README.md#cải-tổ-uiux-frontend-trên-nền-012-2026-12-06--chờ-review).

## Enterprise Showcase Data & Final Product Polish (2026-12-07 — Chờ review)

Mở rộng dữ liệu doanh nghiệp giả lập idempotent trên môi trường showcase `rms_ai_showcase_008_local` (`4` PM, `2` HR, `24` DEV, `30` Employee, `31` Skill, `165` EmployeeSkill, `127` Availability, `20` Project, `73` Sprint, `360` Task, `106` Risk Assessment qua FastAPI `PROPOSED DEMO`, `124` PM Decision, `96` Allocation; `0` over-allocated/unbacked) bằng cơ chế chính thức (`AccountOperations.issue` và REST API) qua bộ runner `scripts/showcase/`. Hoàn thiện tương tác UX cho dữ liệu lớn & responsive (`Quick Project Switcher`, chip lọc sức khỏe Risk Portfolio, biểu đồ xu hướng Risk giữ đúng trục `0% / 50% / 100%` chuẩn `011`/`TBD-02` và hỗ trợ phím `Enter`/`Space` mở XAI Drawer, pill lọc trạng thái tuần HR có toggle, bộ đếm DEV phân trang rõ ràng, `stickyHeader`, wrap cụm nút tiêu đề & badge mobile `390×844`). Hồi quy sau chỉnh sửa cuối đạt **368/368** (`75` Frontend + `223` Backend unit + `55` Backend E2E + `15` AI Service; build và `oxlint` hai phía sạch; `0` dependency mới), kết hợp kiểm thử luồng ghi thật + RBAC/stale revision/capacity guard và kiểm tra trực quan 16 màn hình ở 5 độ phân giải (`1920×1080` đến `390×844`) đạt `0` console error, `0` HTTP `>= 500` và `0` tràn ngang. **Chờ người phụ trách / Technical Lead review.** [Báo cáo Enterprise Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) · [Runner showcase](scripts/showcase/README.md) · [Ghi nhận Chapter 9](chapter-09-ai-technical-documentation/README.md).

## Milestone 013 — Gate 2 ML Resource Recommendation (2026-12-10)

Gate 1 được Technical Lead duyệt có điều kiện. Hồ sơ Gate 2 đề xuất lát cắt D013-05, xếp hạng Task trọn vẹn, evidence v3 giữ tương thích, journal theo Task revision và protocol cho demo synthetic. **READY WITH CONDITIONS**. Chờ Technical Lead review trước triển khai, training hoặc migration. [Đặc tả](specs/013-ml-resource-recommendation/spec.md) · [Kế hoạch](specs/013-ml-resource-recommendation/plan.md) · [Kết quả Analyze](specs/013-ml-resource-recommendation/analyze.md).

## Milestone 013 — ML-P0 Proof of Concept (2026-12-10)

Technical Lead cho phép nghiên cứu synthetic độc lập theo D013-05/06. Validation chọn Random Forest cho Set A. Holdout đạt AUROC 0,8912 và Brier 0,1329 so với Dummy 0,2466. Q1–Q5 dự thảo và Q6 cô lập đạt. Test Python 30/30 gồm 15 ca Risk. **ML RESEARCH GO WITH CONDITIONS**. Chờ review tích hợp và model release. [Protocol](specs/013-ml-resource-recommendation/ml-p0-protocol.md) · [Kết quả](specs/013-ml-resource-recommendation/ml-p0-results.md).

## Milestone 013 — Application Integration (2026-12-10)

Technical Lead duyệt tích hợp synthetic demo có điều kiện theo D013-07. PM Workspace, NestJS và FastAPI đã có chế độ xếp hạng Task bằng Set A. Đạt 406 ca tự động và bridge HTTP NestJS fixture → FastAPI thật. MariaDB/Chrome acceptance còn mở do môi trường. Handoff AI, Evidence v3, migration và outcome logging chờ review. [Bằng chứng](specs/013-ml-resource-recommendation/application-integration-results.md) · [Review v3](specs/013-ml-resource-recommendation/evidence-v3-review.md).

## Mốc trước tích hợp PM (lịch sử)

- Cơ sở phân tích yêu cầu và sản phẩm đã có PRD, User Stories, Acceptance
  Criteria và hợp đồng dữ liệu khái niệm.
- Thiết kế UI và bản mẫu cho luồng Đánh giá rủi ro → Đề xuất nhân sự → Mô phỏng
  giả định → Quyết định của PM đã được triển khai ở phạm vi hiện tại; các quyết
  định `GIAO DIỆN ĐỀ XUẤT` và `TBD` vẫn cần tiếp tục rà soát.
- Nền tảng kiến trúc, API và database đã có tài liệu; UML hoàn chỉnh và các mẫu
  thiết kế chưa có bằng chứng hoàn tất.
- Nền tảng Backend và bản mẫu Frontend đã bắt đầu được hiện thực hóa và đã được
  merge vào `main`.
- Mô hình AI thật không thuộc mốc của tuần này và chưa được triển khai.
- Không gian làm việc theo ba vai trò DEV/PM/HR là định hướng tuần sau, chưa được
  triển khai trong tác vụ này.

## Milestone 013 — Gate 3 Closed-loop (2026-12-10)

D013-08 duyệt triển khai có điều kiện. Luồng synthetic demo qua MariaDB và Chrome, có Evidence v3, Apply riêng, Assignment, journal và Risk reassessment. 413 ca hồi quy PASS. **READY WITH CONDITIONS** với Q6 OPEN và các AT cần thêm bằng chứng. Chờ Technical Lead Final Review. [Báo cáo Gate 3](specs/013-ml-resource-recommendation/gate3-completion-report.md) · [Release candidate](specs/013-ml-resource-recommendation/release-candidate-notes.md)

## Milestone 013 — Final Gate 3 (2026-12-10)

D013-09 chốt desktop-first. MariaDB synthetic và Chrome đạt 16/16 AT, Q6 PASS, 413 ca hồi quy PASS và 45 ảnh thật. **GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL.** Real-data release NO-GO. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md) · [Release candidate](specs/013-ml-resource-recommendation/release-candidate-notes.md)

### Pre-release audit 013 (2026-12-10)

**READY TO COMMIT**, chờ Project Owner duyệt. Audit tái lập ứng viên từ checkout sạch bằng hai datadir MariaDB mới, chạy lại 413 test, build/lint và Chrome desktop. Recommendation 18/18 và Risk 3/3. Scope giữ desktop-first, synthetic demo và real-data release NO-GO. [Final Acceptance Report](specs/013-ml-resource-recommendation/final-acceptance-report.md) · [Merge và recovery](specs/013-ml-resource-recommendation/release-candidate-notes.md#merge-và-recovery-đề-xuất)

### Final Review Remediation PR #38 (2026-12-10)

Project Owner giao xử lý P1 hết phiên Decision/Apply và P2 Outcome Snapshot. Bản sửa đạt targeted, full regression và runtime trên MariaDB synthetic/Chrome desktop. Giữ 16/16 AT PASS, 23/23 AC có truy vết và Q6 PASS. Real-data release **NO-GO**. Chờ Technical Lead review PR #38. [Kết quả kiểm chứng](specs/013-ml-resource-recommendation/final-acceptance-report.md#final-review-remediation--pr-38)

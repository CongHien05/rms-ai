# Chapter 9 — AI trong việc sinh tài liệu kỹ thuật

## Bàn giao Enterprise Showcase Data & Final Product Polish (2026-12-07 · Chờ review)

- **Mục tiêu**: Mở rộng môi trường showcase `rms_ai_showcase_008_local` lên quy mô doanh nghiệp giả lập (`4` PM, `2` HR, `24` DEV, `30` Employee, `31` Skill, `20` Project, `73` Sprint, `360` Task, `106` Risk Assessment, `124` PM Decision, `96` Allocation) thông qua cơ chế chính thức của repository, kết hợp tối ưu UX bảng/tìm kiếm/lọc/phân trang/responsive cho dữ liệu lớn.
- **Tài liệu bàn giao**: [Báo cáo Enterprise Showcase & Final Product Polish](docs/enterprise-showcase-report.md) và bộ runner idempotent tại [scripts/showcase/README.md](../scripts/showcase/README.md).
- **Bằng chứng kiểm tra sau chỉnh sửa cuối**: Tổng hồi quy đạt `368/368` (`75/75` Frontend unit, `223/223` Backend unit, `55/55` Backend E2E, `15/15` AI unittest; build và `oxlint` hai app sạch; `0` dependency mới), kết hợp kiểm thử luồng ghi thật + RBAC/stale revision/over-allocation và kiểm chứng Browser 16 màn hình tại 5 độ phân giải (`1920×1080`, `1440×900`, `1366×768`, `768×900`, `390×844`) với `0` console error, `0` HTTP `>= 500` và `0` tràn ngang.
- **Trạng thái**: **Chờ người phụ trách / Technical Lead review** (không chứa mật khẩu/secret, không tự động commit/push).

## Bàn giao Cải tổ UI/UX Frontend (Post-012 · 2026-12-06 · Chờ review)

- **Mục tiêu**: Cải tổ toàn diện `frontend/` từ nền Milestone `012` (`main`, commit `e7a623051e105c58b0ce1ebcca58428c332d11b2`) theo hướng Enterprise SaaS đồng nhất, bảo toàn nguyên vẹn backend, AI service, DB schema, Auth/RBAC và đường dẫn nghiệp vụ.
- **Tài liệu bàn giao**: [Báo cáo Cải tổ Giao diện & Trải nghiệm Người dùng](docs/ui-ux-overhaul-report.md) (ghi nhận phát hiện audit, kiến trúc token & component `frontend/src/components/ui/`, danh sách file thay đổi, lệnh chạy và ảnh Before/After local tại `.local/ui-overhaul/`).
- **Bằng chứng kiểm tra sau chỉnh sửa cuối**: Tổng hồi quy đạt `366/366` (`73/73` Frontend unit, `223/223` Backend unit, `55/55` Backend E2E, `15/15` AI unittest; build và `oxlint` hai app sạch), kết hợp kiểm chứng Browser E2E tuần tự cho Login, PM, HR và DEV trên stack MariaDB/NestJS/FastAPI thật với `0` console error và `0` HTTP 5xx.
- **Trạng thái**: **Chờ người phụ trách / Technical Lead review**.

## Bàn giao Gate 3 và Final Review Milestone 012

**MULTI-WEEK RESOURCE PLANNING · 06/12/2026.** Technical Lead chấp thuận Gate 2 có điều kiện. Codex triển khai hồ sơ 012, đối chiếu 18/18 P0, 13/13 FR/AC, 20/20 AT và 364/364 test. Migration, concurrency, Browser E2E và tương thích 011/012 có bằng chứng trên môi trường cô lập. Người phụ trách cho phép phát hành sau Final Review. [Release notes](docs/milestone-012-release-notes.md) · [Evidence](../chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3) · [Walkthrough](docs/product-walkthrough.md).

## Bàn giao Gate 2 Milestone 012

**GATE 2 READY — MULTI-WEEK RESOURCE PLANNING** · 06/12/2026. Technical Lead review Gate 1 **APPROVED WITH CONDITIONS**, người phụ trách cho phép hoàn thiện Gate 2. Codex đối chiếu D012-01–D012-06, chốt phạm vi ghi HR bốn tuần theo brief và ghi riêng lựa chọn migration, revision và tương thích cần review. Hồ sơ có 13 FR/AC, 20 AT và 18 tác vụ. Hồi quy 357/357 chạy lại trên `527a20e`. Chờ Technical Lead review trước Gate 3. [Đặc tả](../specs/012-multi-week-resource-planning/spec.md) · [Quyết định](../specs/012-multi-week-resource-planning/decisions.md) · [Nghiệm thu](../specs/012-multi-week-resource-planning/checklists/acceptance.md).

## Bàn giao Gate 1 Milestone 012

**GATE 1 READY — MULTI-WEEK RESOURCE PLANNING** · 06/12/2026. Người phụ trách cho phép audit trên release 011 `527a20e`. Codex kiểm kê các đường đọc/ghi slot Availability, đối chiếu luồng PM/HR/DEV và đề xuất chuyển khai báo sang Employee–Week với giờ exact. Hồi quy chạy lại đạt 357/357 và ba checksum AI khớp. Các quyết định D012-01–D012-06 và nghiệm thu trên clone 011 chờ review. [Báo cáo audit 012](docs/milestone-012-resource-planning-audit.md).

## Bàn giao release 011

Technical Lead chấp thuận có điều kiện. Codex rà diff, tài liệu và evidence Gate 3, xác minh hồi quy 357/357 khớp ứng viên, chạy lại build/lint và đồng bộ tài liệu hiện hành. [Final Review và release notes](docs/milestone-011-release-notes.md) · [Walkthrough 011](docs/product-walkthrough.md).

## Bàn giao Gate 3 Milestone 011

**GATE 3 PASS — AI RISK INTELLIGENCE COMPLETE** · 06/12/2026. Sau khi Technical Lead duyệt Gate 2, người phụ trách xác nhận triển khai P0. Codex hoàn tất persistence, history/detail/comparison/trend và danh mục PM theo V4. 16 task, 13 FR/AC, 20 AT và hồi quy 357/357 đạt. Migration/rollback, SQL, concurrency và Chrome/FastAPI đã kiểm trên môi trường cô lập. Chờ Technical Lead Final Review. [Báo cáo Gate 3](docs/milestone-011-risk-intelligence-gate3.md) · [Minh chứng Chapter 8](../chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3).

## Bàn giao Gate 2 Milestone 011

**GATE 2 READY — AI RISK INTELLIGENCE** · 06/12/2026. Technical Lead review Gate 1 **APPROVED WITH SCOPE ADJUSTMENT** và người phụ trách cho phép lập đặc tả. Codex đối chiếu D011-01–D011-06, đưa trend theo Project vào P0, thiết kế lưu canonical snapshot và dùng một bảng assessment bất biến. Hồ sơ có 13 FR/AC, 20 AT, 16 tác vụ P0 và ước lượng 10–14 ngày công. Hồi quy chạy lại đạt 347/347 trên `1f532f3`. Technical Lead review hồ sơ trước Gate 3. [Đặc tả](../specs/011-ai-risk-intelligence/spec.md) · [Kế hoạch](../specs/011-ai-risk-intelligence/plan.md) · [Nghiệm thu](../specs/011-ai-risk-intelligence/checklists/acceptance.md).

## Bàn giao Gate 1 Milestone 011

**GATE 1 READY — AI RISK INTELLIGENCE & PORTFOLIO DASHBOARD** · 06/12/2026.
Người phụ trách mở lại Feature Freeze riêng cho 011 và giao Codex audit
lịch sử Risk, so sánh snapshot và dashboard PM. Codex đối chiếu mã nguồn,
yêu cầu và bằng chứng 010, chạy lại 347/347 test trên baseline `1f532f3`.
Technical Lead review D011-01–D011-06 trước Gate 2. [Báo cáo Gate 1](docs/milestone-011-risk-intelligence-audit.md).

## Bàn giao trải nghiệm và bảo vệ

Release 010 đã merge và xác minh. Hồ sơ hiện hành có hướng dẫn launcher Windows, khôi phục showcase riêng, kịch bản ba vai trò và chỉ mục evidence local. [Startup và walkthrough](docs/product-walkthrough.md) · [Truy vết hiện hành](../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md).

## Final Review và bàn giao Milestone 010

Technical Lead chấp thuận phát hành có điều kiện. Final Review đối chiếu
manifest Gate 3, test baseline, điều kiện migration và hồ sơ nghiệm thu.
Feature & UI Freeze có hiệu lực khi xác minh merge 010 trên `main`.
[Bàn giao release](docs/milestone-010-release-and-freeze.md).

## Bàn giao Gate 3 Milestone 010

**GATE 3 PASS — CLOSED-LOOP WORKFLOW COMPLETE.** Technical Lead duyệt Gate 2,
người phụ trách xác nhận triển khai. Codex hoàn tất 18 task P0 và 16 AT, chạy
347/347 regression, kiểm migration/rollback và tranh khóa trên MariaDB riêng,
kiểm Chrome ba vai trò và so hai kết quả inference. AC-US-06-02/04 đạt trong
phạm vi đã duyệt. Chờ Technical Lead Final Review. [Closeout](../specs/010-task-assignment-closed-loop/spec.md#kết-quả-gate-3) ·
[Minh chứng](../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

## Bàn giao Gate 2 Milestone 010

**GATE 2 READY — TASK ASSIGNMENT & CLOSED-LOOP WORKFLOW.** Người phụ trách
duyệt phạm vi nghiệp vụ sau review có điều kiện của Technical Lead. Codex
cập nhật yêu cầu nguồn, lập 11 FR/AC, 16 AT và 18 task P0. Baseline chạy lại
343/343. Hồ sơ mô tả migration additive, đồng bộ caller PM PATCH theo revision
và nghiệm thu MariaDB/Chrome/FastAPI. Chờ Technical Lead review trước Gate 3.
[Đặc tả](../specs/010-task-assignment-closed-loop/spec.md) ·
[Kế hoạch](../specs/010-task-assignment-closed-loop/plan.md) ·
[Checklist](../specs/010-task-assignment-closed-loop/checklists/acceptance.md).

## Bàn giao Gate 1 Milestone 010

**GATE 1 READY — TASK ASSIGNMENT & CLOSED-LOOP WORKFLOW.** Codex đối chiếu
PRD, quyền DEV, đường ghi Task và hợp đồng Allocation trên baseline 009.
Đã chạy lại 343/343 ca và gọi FastAPI với hai snapshot Task synthetic. Hồ sơ
đề xuất một assignee, kiểm quyền dưới khóa và vòng lặp PM đánh giá lại Risk.
AC-US-06-02 vẫn OPEN và AC-US-06-04/TBD-12 chờ Technical Lead quyết định ở
Gate 2. [Báo cáo audit](docs/milestone-010-task-assignment-audit.md).

## Final Review Milestone 009

Technical Lead chấp thuận phạm vi release có điều kiện và người phụ trách
cho phép phát hành P0 sau Final Review. Review kiểm khóa Employee và tổng
Allocation sau khóa, đổi tuần, rollback, stale/replay, quyền xem Project/Skill
qua Allocation cá nhân và giao diện V4. Hồ sơ giữ riêng cấu hình thực thi,
ảnh, dữ liệu thử nghiệm và bản sao database ngoài Git.

Phạm vi đóng AC-US-05-02, các AC DEV còn mở và các hạng mục deferred được
ghi trong [đặc tả 009](../specs/009-hr-dev-workspace-completion/spec.md#phạm-vi-phát-hành).

## Bàn giao Gate 3 Milestone 009

**GATE 3 PASS — P0 COMPLETE, P1 DEFERRED.** Technical Lead đã duyệt Gate 2,
người phụ trách duyệt miền 0–168 giờ/scale 2 và hoãn P1. Codex triển khai
14/14 tác vụ P0, kiểm 343/343 ca, các thao tác ghi/tranh khóa mới trên
MariaDB và kịch bản Chrome ba vai trò. AC-US-05-02 đạt trong lát cắt tạo,
gắn Skill và Availability tuần hiện tại. AC-US-06-02 tiếp tục mở cho 010.
Chờ Final Review. [Đặc tả](../specs/009-hr-dev-workspace-completion/spec.md) ·
[Minh chứng](../chapter-08-ai-software-testing/README.md#milestone-009--kiểm-chứng-gate-3)

## Bàn giao Gate 2 Milestone 009

Ngày 05/12/2026, người phụ trách xác nhận D1–D7 sau review có điều kiện
của Technical Lead. Codex lập đặc tả, plan, contracts và tác vụ từ baseline 008
`61173abff4779f022e507abf5618d7e72c03fb5c`, đối chiếu khóa HR/Apply, vòng tuần
và phạm vi đọc cá nhân của DEV. **GATE 2 READY — HR & DEV WORKSPACE COMPLETION**.
Đã kiểm truy vết FR/AC/AT, liên kết và checksum của báo cáo Gate 1. Các ca
ghi, tranh khóa trên MariaDB thật và Chrome ba vai trò chờ Gate 3.
[Đặc tả](../specs/009-hr-dev-workspace-completion/spec.md) ·
[Kế hoạch](../specs/009-hr-dev-workspace-completion/plan.md) ·
[Tác vụ](../specs/009-hr-dev-workspace-completion/tasks.md).

## Bàn giao Gate 1 Milestone 009

Ngày 05/12/2026, người phụ trách chọn hoàn thiện workspace HR và DEV trước
Milestone 010. Codex đối chiếu PRD, hợp đồng và mã nguồn V4, chạy lại 326 ca
hồi quy và kiểm ba vai trò bằng Chrome, API và SQL trên showcase cô lập.
**GATE 1 READY — HR & DEV WORKSPACE COMPLETION**. Technical Lead review
phạm vi P0, quyết định về Availability và quyền xem của DEV. Triển khai 009
chờ release 008 được merge và khóa phạm vi Gate 2.
[Báo cáo audit](docs/milestone-009-hr-dev-audit.md).

## Bàn giao Milestone 008

Phiên review V3 có URL, tài khoản demo và kịch bản riêng, giữ nguyên bằng chứng của Gate 3 kỹ thuật. [Bàn giao Revision V3](../specs/008-professional-ui-ux/visual-revision-v3.md).

Technical Lead đã duyệt giao diện V4. Phiên review riêng và ZIP ảnh lưu bằng chứng nghiệm thu. [Bàn giao V4](../specs/008-professional-ui-ux/visual-refinement-v4.md).

Brief của người phụ trách khóa bảng màu, vai trò và phạm vi UI. Hồ sơ Spec Kit ghi tiêu chí, cấu trúc triển khai và cách kiểm. Báo cáo nối các ảnh local, kết quả tự động và bước mở ứng dụng để người phụ trách review giao diện. [Hồ sơ](../specs/008-professional-ui-ux/spec.md) · [Bàn giao](../specs/008-professional-ui-ux/verification.md).

## Bàn giao MVP 007

Technical Lead duyệt Gate 2, người phụ trách cho phép triển khai D1–D4.
Hybrid SDD đi từ Product Audit và quyết định phạm vi, tới đặc tả/plan/tasks,
triển khai P0 và nghiệm thu ứng viên. Codex đối chiếu nội dung tài liệu với
source và chạy thử. Technical Lead review phạm vi và bằng chứng trước release.

[Product Audit](docs/milestone-007-product-audit.md) · [Đặc tả và quyết định](../specs/007-mvp-finalization/spec.md) · [Kiến trúc hiện hành](../chapter-05-ai-for-software-design-architecture/docs/mvp-architecture-007.md) · [Runbook Windows](../specs/007-mvp-finalization/quickstart.md) · [Kịch bản bảo vệ](../specs/007-mvp-finalization/demo-rehearsal.md) · [Kiểm chứng Gate 3](../chapter-08-ai-software-testing/README.md#milestone-007--kiểm-chứng-gate-3).

**GATE 3 PASS — FULL SCOPE**. Technical Lead review ứng viên, evidence và
giới hạn đã khóa. Hướng dẫn rehearsal dùng tài khoản local và dữ liệu tương
đối theo ngày, log/ảnh được giữ ngoài Git. AC-US-01-01 còn mở,
AC-US-05-02 partial và AC-US-06-02 chưa triển khai.

## 1. Mục tiêu theo đề cương

Sử dụng AI để hỗ trợ tài liệu kỹ thuật, README, chuyển giao kiến thức và tài liệu
tổng kết, với bước rà soát tính chính xác của nhóm.

## 2. RMS-AI áp dụng chương này như thế nào

Repository đã có README vận hành, tài liệu yêu cầu, thiết kế, kiến trúc và các
quy tắc làm việc. Dự án chưa kết thúc nên chưa có báo cáo cuối cùng hay bộ tài
liệu bàn giao hoàn chỉnh.

## 3. Tài liệu hiện có

- [README tổng quan repository](../README.md)
- [Tiến độ theo đề cương](../COURSE_PROGRESS.md)
- [Backend README](../backend/README.md)
- [Frontend README](../frontend/README.md)
- [Chapter 3 — Yêu cầu và sản phẩm](../chapter-03-ai-for-requirements-product-analysis/README.md)
- [Chapter 4 — Thiết kế sản phẩm](../chapter-04-ai-for-product-design/README.md)
- [Quy tắc repository](../AGENTS.md)
- [Audit tích hợp Spec Kit và roadmap MVP](docs/spec-kit-adoption-audit.md)
- [RMS-AI Constitution](../.specify/memory/constitution.md)

## 4. Tiến độ

- [x] Có README tổng quan và hướng dẫn cho các thành phần chính.
- [x] Có tài liệu yêu cầu, thiết kế, kiến trúc, API và nền tảng database.
- [x] Có chỉ mục theo dõi tiến độ Chapter 3–9.
- [ ] Đối chiếu toàn bộ tài liệu với phần triển khai ở mốc cuối dự án.
- [ ] Hoàn thiện chuyển giao kiến thức và tài liệu cuối cùng.

## 5. Bằng chứng quy trình có AI hỗ trợ

Repository lưu prompt cho một số tài liệu yêu cầu/thiết kế, hướng dẫn, tài liệu
đã qua nhiều commit và các mốc merge. Chưa tập trung bằng chứng sinh tài liệu và
rà soát của con người vào Chapter 9.

### Milestone Adopt GitHub Spec Kit (2026-11-24)

Người giao việc chốt áp dụng Spec Kit 1.4.4 vào repository đang phát triển
và giới hạn thay đổi ở cấu hình, Constitution và tài liệu. AI hỗ trợ kiểm
kê scaffold, chạy kiểm tra hiện trạng, soạn 14 nguyên tắc và truy vết roadmap
về PRD, User Stories và Acceptance Criteria. Codex đã nhận diện 9 skill.
Frontend đạt 10/10 test, Backend đạt 55/55 unit và 11/11 E2E có test double,
AI service đạt 9/9 unit và 5/5 ca smoke ASGI. MySQL local chưa kết nối lại.

### Hoàn tất hồ sơ tích hợp (2026-11-25)

Người phụ trách phê chuẩn Constitution 1.0.0, Hybrid SDD, giữ LF cho các file
scaffold do manifest quản lý và roadmap MVP. Milestone chức năng đầu tiên
là What-if Simulation. AI ghi lại các quyết định PROPOSED DEMO trong Chapter 3,
đối chiếu baseline sau fetch và cập nhật hướng dẫn chạy. Checkout cách ly giữ
22/22 hash. AI service đạt 9/9 unit và 5/5 smoke HTTP trong `.venv`.
Kiểm tra chỉ đọc MySQL dev đạt. Trạng thái nghiệm thu What-if vẫn mở.
[Kết quả và giới hạn kiểm tra](docs/spec-kit-adoption-audit.md).

### Bàn giao kiểm thử What-if 001 (2026-11-25)

Phạm vi **PROPOSED DEMO** đã chạy trên MariaDB dev. What-if chỉ cần Backend
và Frontend, sử dụng `WHAT_IF_CONTEXT_SECRET` trong `backend/.env` cục bộ
để xác minh ngữ cảnh. Phép tính deterministic dùng giờ trống đọc lại. Khi thiếu khóa,
danh sách đề xuất vẫn khả dụng và What-if không thể chạy.

Người phụ trách duyệt thiết kế ở Gate 2; AI ghi lệnh, fixture dev, số đo và
giới hạn của từng lớp bằng chứng. Gate 3 chờ người phụ trách review.
[Quickstart](../specs/001-what-if-simulation/quickstart.md)
· [Kết quả unit, HTTP E2E và runtime](../chapter-08-ai-software-testing/README.md).

## 6. Việc tiếp theo

Khi dự án đạt mốc cuối, kiểm tra link, thuật ngữ, lệnh vận hành và sự phù hợp
giữa tài liệu với mã nguồn trước khi lập tài liệu bàn giao.

### Bàn giao Gate 3 Authentication & RBAC 002 (2026-11-26)

Người phụ trách đã phê duyệt D1–D3 và Gate 2. AI triển khai T001–T034,
đối chiếu diff, test và tài liệu vận hành. Hồ sơ Gate 3 dẫn về
[ma trận quyền](../specs/002-auth-rbac/contracts/auth-rbac-api.md),
[kiểm thử](../chapter-08-ai-software-testing/README.md#kiểm-chứng-authentication--rbac-002-2026-11-26)
và [review diff](../chapter-07-ai-code-review-refactoring/README.md#review-authentication--rbac-002-2026-11-26).
Môi trường HTTPS được đối chiếu bằng HTTP E2E test double ở mức thuộc
tính cookie, runtime dùng loopback. Gate 3 chờ người phụ trách review.

Commit message đề xuất là `feat(auth): triển khai phiên và phân quyền RMS-AI`.

### Danh sách dự kiến commit

94 tệp trong diff Gate 3, gồm đủ tám artifact Spec Kit.

```text
COURSE_PROGRESS.md
ai-service/README.md
ai-service/main.py
ai-service/test_risk.py
backend/.env.example
backend/README.md
backend/package.json
backend/src/app-config.ts
backend/src/app.controller.ts
backend/src/app.module.ts
backend/src/auth/account-operations.service.ts
backend/src/auth/auth-admin.ts
backend/src/auth/auth-origin.guard.ts
backend/src/auth/auth-policy.ts
backend/src/auth/auth-session.entity.ts
backend/src/auth/auth-session.repository.ts
backend/src/auth/auth-session.service.spec.ts
backend/src/auth/auth-session.service.ts
backend/src/auth/auth.config.ts
backend/src/auth/auth.controller.ts
backend/src/auth/auth.module.ts
backend/src/auth/authentication.guard.ts
backend/src/auth/authorization.guard.ts
backend/src/auth/dev-profile.service.ts
backend/src/auth/dto/login.dto.ts
backend/src/auth/login-rate-limiter.spec.ts
backend/src/auth/login-rate-limiter.ts
backend/src/auth/password.spec.ts
backend/src/auth/password.ts
backend/src/auth/project-mapping.service.ts
backend/src/auth/project-mapping.spec.ts
backend/src/auth/user-account.entity.ts
backend/src/database/database.config.spec.ts
backend/src/database/database.config.ts
backend/src/database/migrations/1791240000000-add-auth-and-project-owner.ts
backend/src/employee-skills/employee-skills.controller.ts
backend/src/employee-skills/employee-skills.module.ts
backend/src/employees/employees.controller.ts
backend/src/main.ts
backend/src/projects/project-simulation.service.ts
backend/src/projects/project.entity.ts
backend/src/projects/projects.controller.ts
backend/src/projects/projects.service.spec.ts
backend/src/projects/projects.service.ts
backend/src/projects/risk-client.spec.ts
backend/src/projects/risk-client.ts
backend/src/skills/skills.controller.ts
backend/src/sprints/sprints.controller.ts
backend/src/sprints/sprints.service.spec.ts
backend/src/sprints/sprints.service.ts
backend/src/tasks/tasks.controller.ts
backend/src/tasks/tasks.service.spec.ts
backend/src/tasks/tasks.service.ts
backend/test/app.e2e-spec.ts
backend/test/auth-http-fixture.ts
backend/test/auth-test-fixtures.ts
backend/test/auth.e2e-spec.ts
backend/test/dev-profile.e2e-spec.ts
backend/test/hr-authorization.e2e-spec.ts
backend/test/project-authorization.e2e-spec.ts
chapter-03-ai-for-requirements-product-analysis/README.md
chapter-03-ai-for-requirements-product-analysis/docs/PRD.md
chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md
chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md
chapter-05-ai-for-software-design-architecture/README.md
chapter-06-ai-coding/README.md
chapter-07-ai-code-review-refactoring/README.md
chapter-08-ai-software-testing/README.md
chapter-09-ai-technical-documentation/README.md
frontend/package.json
frontend/src/App.tsx
frontend/src/auth/LoginView.tsx
frontend/src/auth/api-client.ts
frontend/src/auth/login.css
frontend/src/auth/session.ts
frontend/src/dev-workspace/DevWorkspaceViews.tsx
frontend/src/dev-workspace/dev-profile.ts
frontend/src/hr-workspace/useHrData.ts
frontend/src/layout/AppShell.tsx
frontend/src/projects/ProjectDetailView.tsx
frontend/src/projects/ProjectResourceRecommendations.tsx
frontend/src/projects/ProjectRiskAssessment.tsx
frontend/src/projects/ProjectsView.tsx
frontend/src/projects/simulationRun.ts
frontend/test/auth-session.test.mjs
frontend/test/dev-workspace.test.mjs
specs/002-auth-rbac/checklists/requirements.md
specs/002-auth-rbac/contracts/auth-rbac-api.md
specs/002-auth-rbac/data-model.md
specs/002-auth-rbac/plan.md
specs/002-auth-rbac/quickstart.md
specs/002-auth-rbac/research.md
specs/002-auth-rbac/spec.md
specs/002-auth-rbac/tasks.md
```

### Bàn giao Gate 3 PM Decision Workflow 003 (2026-11-26)

Gate 2 do người phụ trách phê duyệt. AI triển khai và đối chiếu yêu cầu
Accept/Reject, độ mới, retry, lịch sử và quyền Project. Hồ sơ Gate 3 chờ
người phụ trách review. Database dev gốc giữ nguyên.

[Spec](../specs/003-pm-decision-workflow/spec.md) ·
[Tasks](../specs/003-pm-decision-workflow/tasks.md) ·
[Ma trận 27 endpoint](../specs/002-auth-rbac/contracts/auth-rbac-api.md#ma-trận-endpoint) ·
[Kiểm chứng](../chapter-08-ai-software-testing/README.md#kiểm-chứng-pm-decision-workflow-003-2026-11-26).

### Bàn giao Gate 3 Apply Allocation 006 (2026-11-27)

AI triển khai theo D1–D4 và các điều kiện Gate 2 người phụ trách đã duyệt.
Phân bổ đúng phương án ACCEPT, dùng quỹ Employee/tuần liên Project và
ghi cùng kết quả APPLIED. PM hiện phụ trách được đọc kết quả và đối chiếu
retry. HR đọc tổng hợp, DEV giữ quyền 002. Hồ sơ chờ người phụ trách duyệt.

[Spec 006](../specs/006-apply-allocation/spec.md) ·
[Tasks](../specs/006-apply-allocation/tasks.md) ·
[Kiểm chứng](../chapter-08-ai-software-testing/README.md#kiểm-chứng-apply-allocation-006-2026-11-27) ·
[Ma trận 30 endpoint](../specs/002-auth-rbac/contracts/auth-rbac-api.md#ma-trận-endpoint).


### Bàn giao Implementation & Runtime Acceptance Review 005 (2026-12-03)

Hồ sơ gồm [đặc tả](../specs/005-resource-allocation-optimization/spec.md),
[kế hoạch](../specs/005-resource-allocation-optimization/plan.md),
[API](../specs/005-resource-allocation-optimization/contracts/resource-optimization-api.md),
[mô hình dữ liệu](../specs/005-resource-allocation-optimization/data-model.md),
[ma trận tác vụ](../specs/005-resource-allocation-optimization/tasks.md) và
[lệnh tái lập](../specs/005-resource-allocation-optimization/quickstart.md).
Người phụ trách duyệt Gate 2. Codex kiểm hồi quy và nghiệm thu trên clone.
[Bằng chứng kiểm thử](../chapter-08-ai-software-testing/README.md#kiểm-chứng-resource-allocation-optimization-005-2026-12-03)
· [Kết quả benchmark](../specs/005-resource-allocation-optimization/benchmark-results.md).
**Final Review PASS · Release Ready.** Codex rà diff 005 và sửa nhánh UI
đối chiếu `NOT_APPLIED` theo contract 006. Hồi quy, build/lint và kiểm chứng
clone/Chrome đã chạy lại. Giữ cả số đo đạt và số đo vượt ngưỡng khi có tải
đồng thời. Chưa benchmark production. Maximum Flow tính đề xuất theo giờ;
Risk Prediction 004 chờ duyệt dataset. Chờ quyền commit, push, tạo PR và merge.

### Product Audit và Gate 1 Milestone 007 (2026-12-04)

Người phụ trách giao kiểm toán sản phẩm ở baseline 001–006 đã merge. Codex
đối chiếu PRD, User Stories, Acceptance Criteria và Chapter 3–9, cài bản
baseline sạch, chạy 311 ca hồi quy, kiểm luồng PM–HR–DEV trên Chrome và
MariaDB với FastAPI thật. Bằng chứng phân biệt Project runtime, nhánh
prototype và giới hạn synthetic.

**GATE 1 READY — MVP FINALIZATION**. Technical Lead cần khóa đường demo,
fixture cô lập, disposition các AC còn mở và gói minh chứng học phần trước
khi lập spec, plan và tasks. [Báo cáo Product Audit](docs/milestone-007-product-audit.md).

### Milestone 013 — Gate 2 ML Resource Recommendation (2026-12-10)

Technical Lead duyệt Gate 1 có điều kiện và giao Codex làm rõ capacity, lập thiết kế, phân tác vụ và kiểm tính nhất quán bằng GitHub Spec Kit. Lát cắt D013-05 đề xuất dùng Task TODO chưa giao và quỹ tuần chưa phân bổ. Thiết kế giữ luồng Skill–Week, tách evidence v3 cho nguồn AI và giữ quyền Apply/Assign của PM.

Baseline `4cd3f96fd330935644e86a08b264a7a5288b26db` khớp remote `main`. Hồ sơ có 18 FR/NFR, 23 AC, 22 tác vụ và 16 ca nghiệm thu chờ chạy. Regression 368 ca là bằng chứng trước 013 trên `f46e9d6`; Git xác nhận phần chênh lệch chỉ là README. Không có training, migration hoặc kiểm runtime mới trong Gate 2. Chờ review D013-05, contract v3, cổng model và chính sách dữ liệu. [Kế hoạch](../specs/013-ml-resource-recommendation/plan.md) · [Kết quả Analyze](../specs/013-ml-resource-recommendation/analyze.md) · [Nghiệm thu](../specs/013-ml-resource-recommendation/checklists/acceptance.md).

### Milestone 013 — ML-P0 Proof of Concept (2026-12-10)

Technical Lead cho phép Codex nghiên cứu D013-05/06 trong module ML độc lập. Đã khóa protocol dự thảo trước khi sinh dữ liệu và huấn luyện bốn họ model trên A/B. Validation chọn Random Forest cho Set A; holdout 1.463 episode chín đạt AUROC 0,8912, Brier 0,1329 và ECE 0,0296. Cold-start và stress đạt các cổng dự thảo. Bằng chứng gồm artifact, CLI inference, XAI và 30/30 test Python, trong đó 15 ca Risk. SHA-256 Risk khớp 3/3. Set B chỉ dùng synthetic research.

**ML RESEARCH GO WITH CONDITIONS.** Hoàn thành T005–T007 và T023. Tích hợp, evidence v3, migration, quản trị dữ liệu thật, runtime acceptance và release chờ Technical Lead review. [Protocol](../specs/013-ml-resource-recommendation/ml-p0-protocol.md) · [Kết quả ML-P0](../specs/013-ml-resource-recommendation/ml-p0-results.md).

### Milestone 013 — Application Integration (2026-12-10)

Technical Lead giao Codex tích hợp Set A đã khóa trong phạm vi synthetic demo D013-07. FastAPI có endpoint riêng, NestJS kiểm PM owner/capacity exact và PM Workspace hiển thị ranking cùng giải thích. Handoff chờ duyệt. Hồi quy đạt 406/406; bridge NestJS HTTP với datasource fixture gọi FastAPI thật, giữ Risk 15/15 và checksum 3/3. Chưa nghiệm thu DB/Chrome, chưa triển khai thay đổi ghi dữ liệu. [Bằng chứng](../specs/013-ml-resource-recommendation/application-integration-results.md) · [Evidence v3 và lock order](../specs/013-ml-resource-recommendation/evidence-v3-review.md) · [Đề xuất outcome](../specs/013-ml-resource-recommendation/outcome-collection-review.md).

### Milestone 013 — Release candidate Gate 3 (2026-12-10)

D013-08 cho phép Evidence v3, migration additive và journal Task theo revision trên demo synthetic cô lập. Codex triển khai chuỗi What-if, Decision, Apply, Assignment và kiểm bằng artifact A-forest đã khóa. MariaDB và Chrome qua luồng chính. **READY WITH CONDITIONS**. Technical Lead cần review các AT còn thiếu, Q6 và điều kiện phát hành. **Real-data release NO-GO.** [Release candidate](../specs/013-ml-resource-recommendation/release-candidate-notes.md) · [Báo cáo Gate 3](../specs/013-ml-resource-recommendation/gate3-completion-report.md)

### Milestone 013 — Final Gate 3 candidate (2026-12-10)

D013-09 chốt desktop-first và đóng phần nghiệm thu còn lại. Codex giữ artifact A-forest và protocol đã khóa, xác minh Evidence v3, Skill–Week legacy, journal và rollback trên MariaDB cô lập. **GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL.** Real-data release NO-GO. [Release candidate](../specs/013-ml-resource-recommendation/release-candidate-notes.md) · [Final Acceptance Report](../specs/013-ml-resource-recommendation/final-acceptance-report.md)

### Milestone 013 — Final Review Remediation

Theo hai finding của Final Review, Codex đồng bộ Outcome Snapshot contract với JSON đã commit và bổ sung kiểm hạn phiên trong Decision/Apply trước commit. Model A-forest giữ checksum đã duyệt. Chờ Technical Lead xác nhận bản sửa trên PR #38. [Outcome contract](../specs/013-ml-resource-recommendation/contracts/outcome-collection.md) · [Kết quả kiểm chứng](../specs/013-ml-resource-recommendation/final-acceptance-report.md#final-review-remediation--pr-38)

# Tác vụ Milestone 007 — MVP Finalization

**Gate 3** Phase A 10/10 tác vụ và 4 P0 PASS. Phase B 2/2 tác vụ và 2 P1 PASS. Phase C 2/2 tác vụ, 317/317 test. 007-07 P2 deferred. [Spec](spec.md) · [Plan và AT](plan.md#ma-trận-fr-ac-và-kiểm-thử) · [Checklist](checklists/acceptance.md) · [Bằng chứng](../../chapter-08-ai-software-testing/README.md#milestone-007--kiểm-chứng-gate-3).

**Định dạng** `ID [US] hành động, tệp hoặc điểm neo và AT`. Thực hiện trên ứng viên 007 sau khi được phép triển khai.

## Phase A — Toàn bộ P0

### Chuẩn bị

- [x] T001 [US2] Chụp baseline HEAD, danh sách 311 test, 8 migration, ba SHA-256 và giới hạn schema; kiểm toolchain Node và xác nhận quyền thử nghiệm theo `specs/007-mvp-finalization/quickstart.md` và `backend/.env.example`. AT-05, AT-12.

### 007-01 — Điều hướng PM và prototype

- [x] T002 [US1] Thêm hồi quy root/deep link/khác role trong `frontend/test/auth-session.test.mjs`; kiểm browser network, label prototype và dữ liệu trước/sau theo `specs/007-mvp-finalization/plan.md`. AT-01, AT-02, AT-09.
- [x] T003 [US1] Chỉnh default PM, lối vào phụ và quay lại ở `frontend/src/App.tsx`; chỉ chỉnh `frontend/src/auth/session.ts` và `frontend/src/layout/AppShell.tsx` nếu cần. Đồng bộ nhãn các view prototype trong `frontend/src/project-risk/`, `frontend/src/operations-overview/` và `frontend/src/resource-recommendation/`. AT-01, AT-02.

### 007-02 — Fixture và Windows runbook

- [x] T004 [US2] Khoanh schema và viết test validate input, sai đích, ngày/tuần, chạy lại và lỗi transaction trong `backend/src/database/seed-mvp-demo.spec.ts`. Kiểm preflight và chốt điều kiện từ `specs/007-mvp-finalization/contracts/demo-seed-cli.md`. AT-03, AT-04.
- [x] T005 [US2] Thực hiện CLI fixture ở `backend/src/database/seed-mvp-demo.ts`, thêm script `seed:mvp:local` trong `backend/package.json`. Áp dụng trực tiếp các ràng buộc trong `specs/007-mvp-finalization/data-model.md` cho `DemoSeedInput.targetSchema`, `DemoSeedInput.assessmentDate`, `DemoSeedInput.credentials`, `DemoProject.kind`, `DemoProject.tasks`, `DemoEmployee.availability`, `DemoSeedResult.status` và `DemoSeedResult.summary`. Tái sử dụng helpers ngày/tuần và PasswordHasher. AT-03, AT-04.
- [x] T006 [US2] Xác minh các lệnh fresh checkout, fail-closed schema, strict npm ci và startup trong `specs/007-mvp-finalization/quickstart.md` trên Windows. Ghi phiên bản Node/npm/Python và giữ lockfile. Bổ sung đường dẫn setup vào `README.md`, `backend/README.md` và `frontend/README.md` theo phạm vi tài liệu. AT-05, AT-07, AT-08.

### 007-03/04 — Truy vết, tài liệu và giới hạn

- [x] T007 [US3] Ghi trạng thái D3 ở `chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-007.md` và phần giới hạn của `README.md`. Dẫn nguồn PRD/AC nguyên văn, xác nhận tiêu chí học phần có căn cứ. Nếu có xung đột bắt buộc, ghi blocker trong `specs/007-mvp-finalization/checklists/acceptance.md`. AT-06.
- [x] T008 [US3] Soạn addendum kiến trúc tại `chapter-05-ai-for-software-design-architecture/docs/mvp-architecture-007.md` gồm component, ERD và sequence Risk → Apply. Dùng `backend/src/database/database.config.ts`, entity/migration và contract 001–006 làm nguồn. Ghi pattern theo symbol và giới hạn. AT-10.
- [x] T009 [US3] Đồng bộ `README.md`, `COURSE_PROGRESS.md` và README Chapter 3–9. Trỏ runbook, API/RBAC, synthetic methodology, metrics, XAI, Optimization và chứng cứ review/test; nếu thêm liên kết vào `ai-service/README.md` thì giữ nguyên model và lịch sử. Kiểm liên kết và nội dung nguồn. AT-06, AT-10, AT-11.

### Nghiệm thu Phase A

- [x] T010 [US2] Chạy AT-01–11 cho P0 trên schema demo đã chuẩn bị, chốt chứng cứ trong `chapter-08-ai-software-testing/README.md` và điều kiện Phase B trong `specs/007-mvp-finalization/checklists/acceptance.md`. Ghi thời lượng và kết quả từng P0. Mở Phase B chỉ khi cả bốn P0 PASS và còn đủ thời gian Phase C.

## Phase B — P1 có điều kiện

- [x] T011 [US4] **007-05** nếu được chọn, nhóm thao tác/nhãn cần thiết trong `frontend/src/projects/ProjectDetailView.tsx`, `project-detail.css` và History khi cần. Chụp ca 390/1280 px, kiểm không tràn ngang và chạy lại điều hướng nghiệp vụ bị ảnh hưởng. AT-13.
- [x] T012 [US4] **007-06** nếu được chọn, ghi bộ phiên bản tái lập và lệnh đối chiếu runtime trong `specs/007-mvp-finalization/quickstart.md` và `README.md`, lưu package versions của lượt dự chứng ở dạng local. Giữ lockfile và chạy pip check/replay. AT-14.

Mỗi P1 ghi PASS hoặc DEFERRED theo kết quả và quỹ giờ. **007-07 deferred**, giữ dẫn chiếu về [Product Audit](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md#7-backlog-p0p1p2).

## Phase C — Final acceptance và release verification

- [x] T013 [US2] Chạy ứng viên cuối từ checkout sạch, schema demo riêng. Kiểm seed lặp, login/role, luồng một Project, lỗi dịch vụ/retry, reload và SQL integrity bằng `specs/007-mvp-finalization/quickstart.md`. Lưu evidence/ảnh local theo SHA, ghi kết quả vào `chapter-08-ai-software-testing/README.md`. AT-01–05, AT-07–09, AT-13/14 nếu đã chọn.
- [x] T014 [US3] Chạy full regression, build/lint, SHA đối chiếu `specs/004-ai-risk-prediction-enhancement/quickstart.md`, diff/whitespace, link/secrets và so scope. Chốt trạng thái checklist trong `specs/007-mvp-finalization/checklists/acceptance.md` và cập nhật `COURSE_PROGRESS.md`, `chapter-09-ai-technical-documentation/README.md` theo đúng bằng chứng. Chuyển Technical Lead review khi tất cả P0 đạt và không còn Critical/High ảnh hưởng release. AT-06, AT-10–12.

## Phụ thuộc và truy vết Gate 1

| Finding | Quyết định / FR | Task | Đầu ra kiểm chứng |
| --- | --- | --- | --- |
| 007-01 P0 · High | D1 · FR-001/002 | T002–003, T010, T013 | AT-01/02/09 |
| 007-02 P0 · High | D2 · FR-003/004/005 | T001, T004–006, T010, T013 | AT-03/04/05/07/08 |
| 007-03 P0 · High | D4 · FR-007 | T006, T008–010, T014 | AT-10/11 |
| 007-04 P0 · High | D3 · FR-006 | T007, T009–010, T014 | AT-06 |
| 007-05 P1 · Medium | D1 · FR-008 | T011 nếu chọn | AT-13 |
| 007-06 P1 · Medium | D2/D4 · FR-009 | T012 nếu chọn. Node tối thiểu của P0 thuộc T001/T006 | AT-14; AT-05 vẫn bắt buộc |
| 007-07 P2 · Low | DEFERRED | Không có tác vụ triển khai 007 | Giữ disposition Gate 1 |
| Final acceptance | DoD · FR-010 | T013–014 | AT-07/08/09/11/12 |

**Thứ tự bắt buộc** T001 → nền tảng T002–006 → đóng tài liệu và scope T007–009 → T010 → T011/T012 nếu đủ điều kiện → T013 → T014. Có thể soạn T007/T008 trong lúc chờ môi trường demo, giữ T009 sau khi code/runbook mục tiêu ổn định. Dành 7,5–11 giờ cho Phase A và 1–2 giờ Phase C trước khi cân nhắc P1. Phase C là release verification để review, quyền Git release được cấp riêng.

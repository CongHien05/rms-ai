# Tác vụ triển khai — ML Resource Recommendation 013

**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db`
**Trạng thái** · ML-P0 hoàn tất T005–T007 và T023. D013-07 hoàn tất T008/T009, T010/T011, T016, T024 và T025. D013-08 duyệt closed-loop và acceptance có điều kiện. T002–T004 và T012–T019 đã có bằng chứng triển khai theo phạm vi từng task. D013-09 hoàn tất T020–T022 và T026–T027. Q6 PASS trong phạm vi synthetic demo.
**Đầu vào** · [Spec](spec.md), [Plan](plan.md), [Research](research.md), [Data model](data-model.md), [Acceptance](checklists/acceptance.md).

## Format và quy ước đường dẫn

`[ID] [Story nếu có] Mục tiêu — đường dẫn/module; phụ thuộc; AC; phương pháp xác minh.` Đường dẫn source tính từ root repo. File mới là tên dự kiến. Chuỗi dưới đây thể hiện dependency bắt buộc theo approval; tách test từ acceptance đã được yêu cầu.

## Phase A — Data foundation (prerequisite và US-013-03)

- [X] T001 Chốt D013-05, v3, quyền demo và các cổng review trước sửa mã. Phạm vi `specs/013-ml-resource-recommendation/decisions.md`. Phụ thuộc —. Truy vết AC-013-03, AC-013-14, AC-013-22, AC-013-23. Xác minh Review D013-05, Q1–Q6 và ma trận quyền; ghi quyết định cho từng cổng đã đến hạn.

- [X] T002 [US-013-03] Tạo journal, cột nullable, [ProjectAllocation.aiTaskId](data-model.md#projectallocationaitaskid) với khóa unique và migration additive. Triển khai trực tiếp theo liên kết field: [TaskWorkflowEvent.taskId](data-model.md#taskworkflowevent), [TaskWorkflowEvent.workflowRevision](data-model.md#taskworkflowevent), [TaskWorkflowEvent.occurredAt](data-model.md#taskworkflowevent), [TaskWorkflowEvent.beforeState](data-model.md#taskworkflowevent), [TaskWorkflowEvent.afterState](data-model.md#taskworkflowevent), [TaskWorkflowEvent.assignmentSnapshot](data-model.md#taskworkflowevent), [TaskWorkflowEvent.inferenceProvenance](data-model.md#taskworkflowevent), [DecisionAvailabilityEvidence.taskContext](data-model.md#decisionavailabilityevidence). Phạm vi `backend/src/database/migrations/`, `backend/src/database/data-source.ts`, `backend/src/tasks/task-workflow-event.entity.ts`, `backend/src/projects/decisions/decision-availability-evidence.entity.ts`. Phụ thuộc T001. Truy vết AC-013-17, AC-013-21, AC-013-23. Xác minh MariaDB clone kiểm PK/FK/index, schema/collation, null với dữ liệu cũ và backup/restore theo AT-013-13.

- [X] T003 [US-013-03] Ghi journal atomic từ CAS/revision, chụp pre-assignment, giữ TaskWriter lock và vô hiệu logging ngoài môi trường được duyệt. Phạm vi `backend/src/tasks/task-writer.service.ts`, `backend/src/tasks/tasks.module.ts`. Phụ thuộc T002. Truy vết AC-013-17, AC-013-19, AC-013-23. Xác minh Test no-op, rollback/lỗi insert, replay, rollover và commit-unknown theo AT-013-14.

- [X] T004 [US-013-03] Tái dựng episode/cutoff từ event và watermark, xác định pending/unknown/censored/mature. Phạm vi `backend/src/tasks/task-outcome-projection.ts`, `backend/src/tasks/task-outcome-projection.spec.ts`. Phụ thuộc T003. Truy vết AC-013-17, AC-013-18, AC-013-19. Xác minh Fixtures DST/timezone-independent theo ngày Việt Nam, midnight cutoff, reopen, deadline sửa và timeline gap theo AT-013-15.

## Phase B — Synthetic dataset và ML training (US-013-01)

- [X] T005 [US-013-01] Chốt schema riêng cho Feature Set A và B, chuyển đổi và golden offline; mô phỏng eligibility exact theo D013-05. Phạm vi `ai-service/recommendation/features.py`, `ai-service/recommendation/schemas.py`, `ai-service/test_recommendation.py`. Phụ thuộc D013-05/D013-06 và [protocol ML-P0](ml-p0-protocol.md). Truy vết AC-013-03, AC-013-07, AC-013-22, AC-013-23. Xác minh test finite/range/missing, snapshot và parity offline theo lát cắt AT-013-07.

- [X] T006 [US-013-01] Sinh cohort/episode synthetic, manifest, label tại cutoff, đủ lệch phân phối và cold-start. Phạm vi `ai-service/recommendation/synthetic.py`, `ai-service/test_recommendation.py`. Phụ thuộc T005 và semantics D013-03 được mô phỏng trong generator. Truy vết AC-013-07, AC-013-18, AC-013-19, AC-013-22, AC-013-23. Xác minh kiểm generator lặp lại, split không rò rỉ, số nhóm/lớp và provenance theo lát cắt AT-013-07.

- [X] T007 [US-013-01] Fit Dummy/Logistic/Tree/Forest và ablation, chọn theo validation, khóa candidate và đánh giá final độc lập. Xuất artifact chẩn đoán synthetic cho các candidate đã đăng ký để tính parity và size, kể cả khi model NO-GO. Phạm vi `ai-service/recommendation/train.py`, `ai-service/recommendation/evaluate.py`, `ai-service/artifacts/recommendation/`. Phụ thuộc T006. Truy vết AC-013-05, AC-013-06, AC-013-07, AC-013-22. Xác minh protocol provisional khóa trước training, báo holdout và SHA theo lát cắt AT-013-07. Việc phát hành vẫn cần T021/T022 và approval.

## Phase C — FastAPI inference (US-013-01)

- [X] T008 [US-013-01] Tạo endpoint batch, auth riêng, kiểm artifact từ root tin cậy và cô lập readiness Risk. Phạm vi `ai-service/main.py`, `ai-service/recommendation/predict.py`, `ai-service/recommendation/schemas.py`. Phụ thuộc T005,T007. Truy vết AC-013-05, AC-013-07, AC-013-08, AC-013-20, AC-013-22, AC-013-23. Xác minh Kiểm auth/batch/limits/lỗi profile và checksum Risk theo AT-013-07/12. Model NO-GO giữ endpoint unavailable và không mở ML.

- [X] T009 [US-013-01] Giải thích từ estimator được load, phân biệt raw và calibrated, verify closure/parity. Phạm vi `ai-service/recommendation/explain.py`, `ai-service/test_recommendation.py`. Phụ thuộc T007,T008. Truy vết AC-013-05, AC-013-06, AC-013-22. Xác minh Đối chiếu ƒ(x), signed logit/đường cây, lời giải thích và probability theo AT-013-04/07.

## Phase D — Backend integration (US-013-01, US-013-02, US-013-03)

- [X] T010 [US-013-01] Đọc context auth PM owner, lọc DEV/Skill/capacity exact và đọc features theo snapshot D013-05. Recheck fingerprint sau inference. Phạm vi `backend/src/projects/projects.module.ts`, `backend/src/projects/ai-task-recommendation.service.ts`, `backend/src/projects/dto/ai-task-recommendation.dto.ts`. Phụ thuộc D013-05/D013-07 và T005. Truy vết AC-013-01, AC-013-02, AC-013-03, AC-013-04, AC-013-07, AC-013-09, AC-013-14, AC-013-16, AC-013-23. Xác minh HTTP và MariaDB theo AT-013-01/02/03/06.

- [X] T011 [US-013-01] Client strict, timeout/cap/concurrency, xử lý partial/unscored, ML ranking và fallback, provenance cho UI. Phạm vi `backend/src/projects/recommendation-inference-client.ts`, `backend/src/projects/ai-task-recommendation.service.ts`, `backend/test/`. Phụ thuộc T008,T009,T010. Truy vết AC-013-05, AC-013-06, AC-013-07, AC-013-08, AC-013-09, AC-013-16, AC-013-20, AC-013-22. Xác minh HTTP test doubles theo AT-013-04/05/06, đối chiếu FastAPI thật ở T025; runtime showcase chờ T021.

- [X] T012 [US-013-02] Phát hành receipt version riêng, thêm What-if adapter tái kiểm safe slice và tái dùng proof v1 nội bộ. Phạm vi `backend/src/projects/ai-task-recommendation.controller.ts`, `backend/src/projects/recommendation-context.ts`, `backend/src/projects/project-simulation.service.ts`. Phụ thuộc T010,T011. Truy vết AC-013-02, AC-013-09, AC-013-10, AC-013-13, AC-013-14, AC-013-16. Xác minh Auth/tamper/expiry/race, compare exact và DB read-only theo AT-013-06/08.

- [X] T013 [US-013-02] Hỗ trợ evidence v3 và lưu AI origin atomically. Đọc/ghi [DecisionAvailabilityEvidence.taskContext](data-model.md#decisionavailabilityevidence) theo strict schema, giữ v1/v2 và hành vi replay. Phạm vi `backend/src/projects/decision-context.ts`, `backend/src/projects/decisions/project-decisions.service.ts`, `backend/src/projects/decisions/dto/project-decision.dto.ts`. Phụ thuộc T002,T012. Truy vết AC-013-02, AC-013-09, AC-013-10, AC-013-11, AC-013-13, AC-013-21. Xác minh Tiêu chí v1/v2/v3, tamper/oversize, scope, exact, ACCEPT/REJECT và replay theo AT-013-08/09/12.

- [X] T014 [US-013-02] Kiểm AI-origin trong Apply ghi mới, bao gồm Task lock, DEV active, W0, same-Project guard dưới khóa Employee, receipt reconciliation. Phạm vi `backend/src/projects/allocations/project-allocations.service.ts`, `backend/test/`. Phụ thuộc T013. Truy vết AC-013-09, AC-013-11, AC-013-12, AC-013-13, AC-013-14, AC-013-15, AC-013-16, AC-013-21. Xác minh AT-013-10 hai giao dịch, legacy/HR xen kẽ, replay và stale; giữ mã/chuyển tiếp legacy.

- [X] T015 [US-013-03] Đối chiếu nguồn Allocation AI-origin duy nhất khi giao để ghi [TaskWorkflowEvent.inferenceProvenance](data-model.md#taskworkflowevent). Giữ thuật toán và contract Assignment. Phạm vi `backend/src/tasks/task-writer.service.ts`, `backend/src/tasks/tasks.service.ts`, `backend/test/`. Phụ thuộc T003,T014. Truy vết AC-013-15, AC-013-16, AC-013-17, AC-013-21, AC-013-23. Xác minh Test manual/mismatch/trùng nguồn, post-Apply/pre-Assignment tách biệt theo AT-013-11/14/16.

## Phase E — Frontend integration (US-013-01, US-013-02)

- [X] T016 [US-013-01] Thêm mode AI, selector Task/Skill, bảng ứng viên, exact, explanation, provenance, fallback, cold-start và keyboard/mobile. Phạm vi `frontend/src/projects/ProjectDetailView.tsx`, `frontend/src/projects/ProjectAiTaskRecommendations.tsx`, `frontend/test/`. Phụ thuộc T011. Truy vết AC-013-01, AC-013-03, AC-013-04, AC-013-05, AC-013-06, AC-013-07, AC-013-08, AC-013-09, AC-013-21. Xác minh decoder, request races và build/lint trong phase code. Chrome acceptance giữ ở T020.

- [X] T017 [US-013-02] Adapter transport receipt, kiểm v3 exact, abort/run identity và vô hiệu stale response. Dùng lại Decision/Apply UI và trình bày trạng thái cũ đúng contract. Phạm vi `frontend/src/projects/ProjectWhatIfSimulation.tsx`, `frontend/src/projects/simulationRun.ts`, `frontend/test/simulation-run.test.mjs`. Phụ thuộc T012,T013,T014,T016. Truy vết AC-013-09, AC-013-10, AC-013-11, AC-013-12, AC-013-13, AC-013-15, AC-013-16, AC-013-21. Xác minh Unit/Chrome ca v1/v2/v3, late response, retry/expiry, handoff theo AT-013-06/08/09/11.

## Phase F — Runtime acceptance và regression

- [X] T018 Diễn tập migration/rollback và concurrency trên MariaDB clone, snapshot legacy và mới. Phạm vi `backend/test/runtime/`, `backend/src/database/migrations/`. Phụ thuộc T014,T015. Truy vết AC-013-12, AC-013-13, AC-013-14, AC-013-17, AC-013-18, AC-013-19, AC-013-21, AC-013-23. Xác minh AT-013-10/13/14/15/16 có SQL trước-sau, barrier, no-op, rollback, locks.

- [X] T019 Chạy regression nền hiện hành, build/lint và kiểm checksum Risk; bảo lưu assertions đã duyệt. Phạm vi `ai-service/test_recommendation.py`, `backend/test/`, `frontend/test/`. Phụ thuộc T009,T015,T017. Truy vết AC-013-20, AC-013-21. Xác minh AT-013-12 với PASS/FAIL/SKIP và SHA; đối chiếu mốc 368 ca.

- [X] T020 Kiểm Chrome desktop 1366×768, 1440×900, 1920×1080, bàn phím và quyền cả ba role trên NestJS, MariaDB, FastAPI thật; đọc trước/sau và full workflow. Phạm vi `specs/013-ml-resource-recommendation/checklists/acceptance.md`, `chapter-08-ai-software-testing/`. Phụ thuộc T017,T018,T019. Truy vết AC-013-01, AC-013-02, AC-013-03, AC-013-04, AC-013-06, AC-013-07, AC-013-08, AC-013-09, AC-013-10, AC-013-11, AC-013-12, AC-013-13, AC-013-14, AC-013-15, AC-013-16, AC-013-17, AC-013-18, AC-013-19, AC-013-20, AC-013-21, AC-013-23. Xác minh ca runtime theo [Quickstart](quickstart.md), thu SQL digest và ảnh phù hợp. Với MODEL NO-GO, chạy nhánh fallback và giữ ca cần inference thật chưa đạt.

- [X] T021 Kiểm chứng artifact thực, input perturbation có căn cứ, score/ranking parity, cổng model và rollback fallback. Phạm vi `ai-service/artifacts/recommendation/`, `specs/013-ml-resource-recommendation/checklists/acceptance.md`. Phụ thuộc T007,T009,T020. Truy vết AC-013-05, AC-013-06, AC-013-07, AC-013-08, AC-013-20, AC-013-21, AC-013-22. Xác minh AT-013-04/05/07/12 với checksum, model metrics thật và báo MODEL NO-GO nếu cổng trượt.

- [X] T022 Tổng hợp full AC/AT, status tác vụ, artifact manifest, giới hạn, rollback và handoff review. Phạm vi `specs/013-ml-resource-recommendation/checklists/acceptance.md`, `chapter-09-ai-technical-documentation/README.md`, `COURSE_PROGRESS.md`. Phụ thuộc T020,T021. Truy vết AC-013-20, AC-013-21, AC-013-22, AC-013-23. Xác minh Đối chiếu mọi AC với kết quả thực; mục pending/failed giữ nguyên, release cần phê duyệt riêng.

## Dependencies và cách bàn giao

- T001 khóa scope và các vấn đề cần duyệt trước khi tác vụ tương ứng bắt đầu. A chốt schema và label. B khóa schema và protocol trước training. C dùng interface đã duyệt và có đường degraded nếu chưa có artifact được phát hành.
- D có hai lát cắt độc lập để kiểm. T010–T011 chứng minh đọc/điểm/fallback. T012–T015 bảo toàn continuation và outcome trong giao dịch, với proof v3 và replay được kiểm trước khi đưa vào UI.
- E hoàn thành luồng PM theo hai story đầu. US-013-03 nghiệm thu từ A/D và không phụ thuộc việc thêm màn hình HR/DEV.
- Các kiểm tra F dùng runner ứng viên và clone độc lập khi cần. Giữ dependency giữa chứng cứ, test runtime và bàn giao. Nếu MODEL NO-GO, vẫn test fallback và ghi AC inference chưa đạt. Không đánh dấu release ML thành công khi thiếu bằng chứng.

## Phase ML-P0 — Kiểm chứng inference độc lập

- [X] T023 [US-013-01] Chạy inference Python, kiểm checksum và schema, giải thích từng ứng viên và chạy bảy scenario synthetic; đo latency trong harness. Phạm vi `ai-service/recommendation/predict.py`, `ai-service/recommendation/explain.py`, `ai-service/test_recommendation.py`. Phụ thuộc T007. Truy vết AC-013-05, AC-013-06, AC-013-07, AC-013-08, AC-013-22. Xác minh parity, closure, deterministic inference, ranking và lỗi artifact. T008/T009 giữ phần FastAPI production và tích hợp.

## Phase Application Integration — Synthetic demo

- [X] T024 Viết gói review riêng cho Evidence v3 và Outcome Collection, gồm lock-order matrix, race, rollback và migration đề xuất. Phạm vi `specs/013-ml-resource-recommendation/`. Phụ thuộc D013-07. Truy vết AC-013-09, AC-013-10, AC-013-12, AC-013-14, AC-013-17, AC-013-18, AC-013-19, AC-013-23. Xác minh thống nhất với source đang chạy và giữ thay đổi ghi dữ liệu ở trạng thái chờ.
- [X] T025 Kiểm HTTP FastAPI với artifact thật, Nest HTTP với dữ liệu fixture và FastAPI thật, UI state và regression trong môi trường có sẵn. Phạm vi `ai-service/`, `backend/test/`, `frontend/test/`. Phụ thuộc T008,T009,T010,T011,T016. Truy vết AC-013-01, AC-013-02, AC-013-03, AC-013-04, AC-013-05, AC-013-06, AC-013-07, AC-013-08, AC-013-09, AC-013-14, AC-013-16, AC-013-20, AC-013-21. Xác minh ghi rõ provenance, checksum, PASS/FAIL/SKIP và môi trường. T019–T022 cùng acceptance MariaDB/Chrome giữ phạm vi Gate 3.

## Phase 7: Convergence

- [X] T026 Kiểm timeline MariaDB với quan sát trạng thái đã commit ở hai phía cutoff, gồm giao dịch có khả năng băng qua cutoff, mất phiên/rollover khi giao và episode legacy thiếu bằng chứng. Truy vết AT-013-14/15, AC-013-17/18/19, T004/T020 (partial).
- [X] T027 Hoàn thiện các lát cắt runtime còn mở về P0 eligibility, cold-start/unknown, stale UI và giao việc W+1/DEV disabled, rồi đối chiếu Q6. Truy vết AT-013-03/05/06/07/11, T020/T021 (partial).

## Phase 8: Convergence

- [X] T028 Kiểm phiên Decision/Apply trong transaction và trước commit, giữ replay và rollback toàn bộ khi phiên hết hạn. Chứng minh trên MariaDB synthetic sau chờ khóa và sau DML bằng kết nối đọc độc lập. Truy vết PR #38 P1, AC-013-02/11/12/23, AT-013-02/09/10 (partial).
- [X] T029 Đồng bộ Outcome Snapshot và `inferenceProvenance` với journal đang lưu. Kiểm JSON committed của Assignment và các trạng thái cutoff hiện hành. Truy vết PR #38 P2, AC-013-17/18/19, AT-013-14/15 (contradicts).

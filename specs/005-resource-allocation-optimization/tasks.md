# Tác vụ Resource Allocation Optimization 005

**Đầu vào** [Spec](spec.md) · [Plan](plan.md) · [Research](research.md) ·
[Data model](data-model.md) · [API](contracts/resource-optimization-api.md) ·
[Benchmark](benchmark.md) · [Quickstart](quickstart.md).
**Trạng thái** 18/18 · Final Review PASS · Release Ready. [Minh chứng](../../chapter-08-ai-software-testing/README.md#kiểm-chứng-resource-allocation-optimization-005-2026-12-03) · [Benchmark](benchmark-results.md).

## Phase 1 — Chuẩn bị

- [X] T001 Ghi duyệt TBD-005-01/02 vào `specs/005-resource-allocation-optimization/plan.md`, đồng bộ ngưỡng/căn cứ ở `specs/005-resource-allocation-optimization/benchmark.md` và nhánh tương thích trong `specs/005-resource-allocation-optimization/contracts/resource-optimization-api.md`. Khóa fixture/seed/kỳ vọng, truy vết FR-003/004/005, SC-003, AC-004/005/009, AT-02/03/06/07.
- [X] T002 [P] Chuẩn bị bộ ca cố định, LCG và hai greedy đối chứng độc lập với solver ở `backend/src/projects/optimization/optimization-fixtures.ts` theo benchmark B01–B08 và seed khóa. FR-002/003, SC-003, AC-001/009, AT-01/02.

## Phase 2 — Nền tảng

- [X] T003 [P] Triển khai validate DTO/ID/giờ exact và giới hạn body ở `backend/src/projects/optimization/resource-optimization.dto.ts`, dùng validator hiện hành. Áp dụng `data-model.md` cho `OptimizationRequest.projectId`, `OptimizationRequest.weekStart`, `OptimizationRequest.demands`, `SkillDemand.skillId` và `SkillDemand.requestedHoursExact`. FR-002/006, SC-001, AC-001/007, AT-01/05.
- [X] T004 [P] Tải EmployeeSkill, hợp nhất Employee, đọc D1 từ cùng manager chỉ đọc và đóng snapshot trước solver bằng `backend/src/projects/optimization/optimization-input.service.ts` và `backend/src/employees/remaining-availability.service.ts`. Áp dụng `data-model.md` cho `Candidate.employeeId`, `Candidate.displayName`, `Candidate.skillIds`, `Candidate.remainingHoursExact` và `Candidate.capacityState`. FR-001/002/006, SC-001, AC-001/002/003/007, AT-01/04/05.
- [X] T005 Thêm cổng gọi chỉ PM/Origin/no-store, kiểm ownership trước đọc, kiểm cap sau tải ID/cạnh và chặn nguồn lỗi trong `backend/src/projects/projects.controller.ts`, `backend/src/projects/projects.module.ts` và `backend/src/projects/optimization/project-resource-optimization.service.ts`. FR-001/002/004/006, SC-001, AC-001/003/004/007, AT-01/03/04/05.

## Phase 3 — US1: Phương án tối ưu (P1)

**Kiểm độc lập.** Dữ liệu nhiều Skill, chia giờ, quỹ D1, hết hạn và thứ tự đảo.
Đối chiếu giờ exact, tối ưu, giải thích, no-write và fallback.

- [X] T006 [P] [US1] Cài Dinic BigInt, scale chung, xác minh lát cắt và pha phân xử tie trên đồ thị dư ở `backend/src/projects/optimization/exact-max-flow.ts`. Áp dụng `data-model.md` cho `PlanTotals.unitExponent`, `PlanTotals.fulfilledUnits`, `PlanTotals.unmetUnits` và `OptimizationPlan.optimality`. FR-002/003, SC-001/003, AC-001/002/004/009, AT-01/02.
- [X] T007 [P] [US1] Nối worker ESM đã build và parent quản lý deadline 2 giây, terminate/exit, dữ liệu tối thiểu, giới hạn và late result ở `backend/src/projects/optimization/optimization.worker.ts` và `backend/src/projects/optimization/optimization-worker.service.ts`. FR-004/006, SC-003, AC-004/007/009, AT-03/05.
- [X] T008 [US1] Ghép output exact với trạng thái từng Skill, lý do và gợi ý ở `backend/src/projects/optimization/project-resource-optimization.service.ts`. Áp dụng `data-model.md` cho `SkillPlan.requestedHoursExact`, `SkillPlan.fulfilledHoursExact`, `SkillPlan.unmetHoursExact`, `SkillPlan.dataStates`, `AllocationSuggestion.employeeId`, `AllocationSuggestion.supportHoursExact` và `AllocationSuggestion.availableHoursExact`. FR-002/003, SC-001/003, AC-001/002/009, AT-01/02.
- [X] T009 [P] [US1] Kiểm ma trận giới hạn, exact, objective với oracle liệt kê và hai greedy, tie-vector và ca tải ở `backend/src/projects/optimization/exact-max-flow.spec.ts` và `backend/src/projects/optimization/optimization-benchmark.spec.ts`. FR-002/003/004, SC-001/003, AC-001/002/004/009, AT-01/02.
- [X] T010 [P] [US1] Kiểm worker CPU-bound, shutdown, lỗi, late message và request độc lập ở `backend/src/projects/optimization/optimization-worker.service.spec.ts`. FR-004, SC-003, AC-004/009, AT-03.
- [X] T011 [US1] Tích hợp UI nhập, hiển thị thiếu/lý do, theo dõi phản hồi mới nhất và retry/fallback theo từng nhu cầu ở `frontend/src/projects/ProjectResourceOptimization.tsx`, `frontend/src/projects/ProjectDetailView.tsx` và `frontend/src/projects/optimizationDraft.ts`. Áp dụng `data-model.md` cho `Draft.status`. FR-001/003/004, SC-001/003, AC-002/003/004, AT-03/04.

## Phase 4 — US2: Một gợi ý qua What-if, Decision và Apply (P1)

**Kiểm độc lập.** Chọn gợi ý của một Skill được chia, chạy lượt mới, ACCEPT
hoặc REJECT. Xác nhận Apply, stale, mất ACK và số giờ còn lại.

- [X] T012 [US2] Phát context từng gợi ý qua issuer 001, validate projection và nhánh TBD-005-02 đã duyệt trong `backend/src/projects/optimization/project-resource-optimization.service.ts` và `backend/src/projects/recommendation-context.ts`. Áp dụng `data-model.md` cho `AllocationSuggestion.whatIfContext`. FR-005/006, SC-002, AC-005/007, AT-05/06.
- [X] T013 [US2] Nối What-if mới và callback quyết định/Apply đã xác nhận qua `frontend/src/projects/ProjectResourceOptimization.tsx`, `frontend/src/projects/ProjectWhatIfSimulation.tsx`, `frontend/src/projects/ProjectDecisionControls.tsx`, `frontend/src/projects/ProjectAllocationControls.tsx` và `frontend/src/projects/optimizationDraft.ts`. Áp dụng `data-model.md` cho `Draft.applyLinks`, `Draft.countedAllocationIds` và `Draft.status`. Giữ replay, reconciliation và lifecycle 001/003/006. FR-001/005, SC-002, AC-005/006, AT-06/07.
- [X] T014 [US2] Kiểm 005 → 001 → 003 → 006, stale/replay/reject ở `backend/test/resource-optimization.e2e-spec.ts` và đối chiếu giảm đúng một lần, mất link, unknown commit, phản hồi cũ ở `frontend/test/optimization-draft.test.mjs`. Gắn test frontend vào `frontend/package.json`. FR-001/005, SC-002, AC-005/006, AT-06/07.

## Phase 5 — US3: Quyền và dữ liệu tối thiểu (P1)

**Kiểm độc lập.** PM khác, HR, DEV, phiên sai và Origin sai. Đổi owner
trong lúc solver chạy. Chỉ PM hợp lệ nhận dữ liệu tối thiểu.

- [X] T015 [US3] Kiểm ownership lần nữa trước ký/trả kết quả, whitelist trường và no-store, xác minh khóa không vào worker trong `backend/src/projects/optimization/project-resource-optimization.service.ts`, `backend/src/projects/optimization/optimization-worker.service.ts` và `backend/src/projects/projects.controller.ts`. FR-006, SC-001/002, AC-007/008, AT-05.
- [X] T016 [US3] Kiểm ownership đổi, route matrix, dữ liệu ít nhất, no-write và các role 002 theo B10/B13 ở `backend/test/resource-optimization.e2e-spec.ts`. FR-001/006, SC-001/002, AC-003/007/008, AT-04/05.

## Phase 6 — Kiểm chứng và bàn giao

- [X] T017 Viết/chạy kịch bản clone 005 ở `backend/test/runtime/resource-optimization.mariadb.mjs` và `backend/test/runtime/resource-optimization.chrome.mjs`, theo `specs/005-resource-allocation-optimization/quickstart.md`. Ghi snapshot DB, solver/HTTP p50/p95/max, benchmark và timeout, giữ 12 bảng. FR-001/002/003/004/005/006, SC-001/002/003, AC-001/002/003/004/005/006/007/008/009, AT-01/02/03/04/05/06/07.
- [X] T018 Chạy build/lint/unit, HTTP hiện hành, Chrome/clone liên quan và 201 hồi quy baseline sau triển khai. Đối chiếu 31 route, 12 bảng và ghi kết quả thử nghiệm vào `chapter-08-ai-software-testing/README.md` cùng phạm vi tại `chapter-05-ai-for-software-design-architecture/README.md`. FR-001/005/006, SC-001/002/003, AC-003/005/006/007/008/009, AT-02/04/05/06/07.

## Phụ thuộc, song song và thứ tự

T001 trước triển khai phần bị TBD chi phối. Fixture T002, validate T003 và
nguồn T004 độc lập sau quyết định. T005 nối foundation. Trong US1, T006 và
T007 độc lập về file, T008 chờ hai phần. T009 chờ T002/T006 và T010 chờ T007,
có thể kiểm song song. T011 sau API. Trong US2, gắn issuer T012 trước đợt nối
T013, rồi T014. US3 mở kiểm riêng auth từ T005, hoàn tất T015/T016 trước khi
triển khai ra môi trường dùng chung. T017/T018 chờ đủ ba US.

MVP triển khai US1 trước để chứng minh chất lượng đề xuất, sau đó US2 cho
lát cắt PM end-to-end. US3 là điều kiện phát hành chung. Đánh dấu tác vụ sau khi có bằng chứng.

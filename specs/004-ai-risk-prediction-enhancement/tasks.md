# Tác vụ AI Risk Prediction Enhancement 004

**Trạng thái** Phase A 9/9, Phase B 4/4, tổng 13/13. Gate 3 PASS — FULL SCOPE. [Spec](spec.md) · [Plan và AT](plan.md) · [Research](research.md) · [Data model](data-model.md) · [Contract](contracts/risk-assessment-api.md) · [Quickstart](quickstart.md) · [Checklist nghiệm thu](checklists/acceptance.md) · [Bằng chứng Gate 3](../../chapter-08-ai-software-testing/README.md#kiểm-chứng-gate-3-ai-risk-prediction-enhancement-004-2026-12-04).

**Final Review** PASS với 311/311 test và nghiệm thu lại trên browser. Chờ người phụ trách duyệt thao tác release. [Bằng chứng Final Review](../../chapter-08-ai-software-testing/README.md#final-review-ai-risk-prediction-enhancement-004-2026-12-04).

## Phase 1 — Chuẩn bị

- [x] T001 Ghi quyết định D1–D3 và phê duyệt có điều kiện D4 theo `specs/004-ai-risk-prediction-enhancement/spec.md`, `chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md` và `specs/004-ai-risk-prediction-enhancement/checklists/acceptance.md`. CHK001–005.

## Phase 2 — Nền tảng

- [x] T002 [P] Khóa checksum của `ai-service/artifacts/model.json`, `ai-service/artifacts/input-schema.json` và `ai-service/artifacts/metrics.json` theo `specs/004-ai-risk-prediction-enhancement/quickstart.md`. Python 3.12.9 tái lập score và metric 424 mẫu từ artifact cố định. AC-004-05, AT-10.
- [x] T003 [P] Chuẩn bị MariaDB 10.4.32 local riêng và 8 migration, FastAPI thật, fixture tương đối theo ngày Việt Nam, sáu Project, bốn tài khoản và bốn bảng cần đối chiếu. Probe `--prepare` ở `.local/risk004-gate3/runtime.mjs` đạt theo `specs/004-ai-risk-prediction-enhancement/quickstart.md`. AC-004-03/04, AT-02–05, AT-08/09.

## Phase 3 — US1: Đọc và tái lập kết quả demo (MVP P1)

**Kiểm độc lập** PM đọc đúng đối tượng, các trạng thái, lỗi/retry trên browser thật. So kết quả và dữ liệu trước/sau, chưa cần US2 để nghiệm thu.

- [x] T004 [US1] Đối chiếu kiểm thử hiện có và bổ sung assertion Risk còn thiếu trong `ai-service/test_risk.py`, `backend/src/projects/risk-client.spec.ts` và `backend/test/app.e2e-spec.ts`. Khóa biên, trạng thái, ID, quyền, lỗi và artifact. `data-model.md` quy định `RiskSnapshot.projectId`, `RiskSnapshot.assessmentDate`, `RiskSnapshot.tasks`, `RiskResult.status`, `RiskResult.probability`, `RiskResult.modelVersion`. AC-004-02–05, AT-02–06, AT-08, AT-10.
- [x] T005 [US1] Chỉnh nhãn PROPOSED DEMO, phạm vi Task và ngày tại `frontend/src/projects/ProjectRiskAssessment.tsx`. Dùng UI hiện hành cho hai lý do không chấm điểm, lỗi và thử lại. FR-001, AC-004-01, AT-01/03/04/05/07.
- [x] T006 [US1] Làm rõ hướng dẫn khôi phục artifact ở `ai-service/main.py` và `ai-service/README.md`, đồng bộ ví dụ điểm và phạm vi snapshot runtime. Kiểm lỗi model trước/sau khôi phục, giữ các mã HTTP. FR-001, FR-002, AC-004-01/02, AT-01/06/07/10.
- [x] T007 [US1] Chạy browser với dev/clone và FastAPI thật theo `specs/004-ai-risk-prediction-enhancement/quickstart.md`, đối chiếu JSON cùng snapshot, quyền và bốn bảng trước/sau. Ghi lớp bằng chứng ở `chapter-08-ai-software-testing/README.md`. FR-001/002, AC-004-01–05, AT-01/03/04/05/06/07/08/09/10.

## Phase 4 — US2: Giải thích điểm mô hình (P2, khi D4 được duyệt)

**Kiểm độc lập** Cùng điểm trước/sau D4, có cả dấu dương, âm và 0, đúng trạng thái và downgrade. Nếu D4 hoãn, ghi lý do rồi sang Phase 5.

- [x] T008 [US2] Chốt fixture và test contract số học ở `ai-service/test_risk.py`, `backend/src/projects/risk-client.spec.ts` và `backend/test/app.e2e-spec.ts` dựa trên `specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md`. FR-003, AC-004-06/08, AT-12/14.
- [x] T009 [US2] Tái sử dụng tích và sigmoid trong `ai-service/risk.py`; serialize từ `ai-service/main.py` chỉ khi scored. Theo `data-model.md` dùng `RiskResult.explanation`, `RiskExplanation.intercept`, `RiskExplanation.logit`, `RiskExplanation.contributions`, `RiskContribution.featureName`, `RiskContribution.featureValue`, `RiskContribution.contribution`. FR-003, AC-004-06/08, AT-12/14.
- [x] T010 [US2] Kiểm và forward `RiskResult.explanation` cùng các trường `RiskExplanation` và `RiskContribution` theo `data-model.md` tại `backend/src/projects/risk-client.ts`. Bỏ riêng phần tùy chọn không đạt và giữ luồng lỗi core. FR-003, AC-004-06/08, AT-12/14.
- [x] T011 [US2] Hiển thị yếu tố lớn nhất theo chiều tăng/giảm và ẩn contribution 0 ở `frontend/src/projects/ProjectRiskAssessment.tsx`. Kiểm đủ ca D4 và mixed-version theo `specs/004-ai-risk-prediction-enhancement/quickstart.md` trên browser và upstream. FR-003, AC-004-07/08, AT-13/14.

## Phase 5 — Hồi quy và bàn giao

- [x] T012 Chạy lại các suite 001/002/003/005/006, build/lint, browser và kiểm ba hash ở hai Phase. Đối chiếu `specs/004-ai-risk-prediction-enhancement/checklists/acceptance.md`; lưu kết quả tại `chapter-08-ai-software-testing/README.md`. AC-004-05, AT-10/11 và AT-12–14.
- [x] T013 Ghi trạng thái hai Phase, evidence và review còn mở vào `chapter-05-ai-for-software-design-architecture/README.md` và `COURSE_PROGRESS.md`. Kiểm diff/link trong `specs/004-ai-risk-prediction-enhancement/`. SC-001–003.

## Thứ tự và cách giao việc

`T001 → T002/T003 → T004 → T005/T006 → T007 → T012 → T013` cho MVP. T002 và T003 có thể chạy độc lập. Sau khi khóa test, T005 và T006 có thể triển khai độc lập trên hai lớp, cùng hội tụ ở T007. Nếu D4 được duyệt, thực hiện `T008 → T009 → T010 → T011` sau khi có fixture và baseline core, kết thúc trước T012. Kiểm tương thích trước khi thay producer trong một lượt triển khai lệch phiên bản. Nhánh không D4 có 9 tác vụ, nhánh có D4 có thêm 4 tác vụ.

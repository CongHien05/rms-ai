# MILESTONE 013 — GATE 3 COMPLETION REPORT

Ngày kiểm chứng 2026-12-10, giờ Việt Nam.

## A. Executive Summary

**READY WITH CONDITIONS.** Chuỗi synthetic demo đã chạy trên React, NestJS, FastAPI, MariaDB và Chrome. PM xếp hạng Task, xem XAI, mô phỏng, lưu quyết định, Apply và giao Task. DEV cập nhật công việc, sau đó PM làm mới tiến độ và đánh giá Risk lại. Q6 và các AT yêu cầu thêm bằng chứng vẫn mở. **Real-data release NO-GO.**

## B. Git Baseline & Spec Kit

Nhánh `codex/013-ml-resource-recommendation`. HEAD, local `main` và `origin/main` qua `git ls-remote` đều ở `4cd3f96fd330935644e86a08b264a7a5288b26db`. Candidate nằm trong working tree. Spec Kit v1.4.4 chạy prerequisite trước và sau implementation, đối chiếu 23 AC. D013-08 ghi quyết định xác thực, lock order, scope ghi và release gate. [Quyết định](decisions.md) · [Analyze và Convergence](analyze.md)

## C. Final Implemented Scope

D013-05 áp dụng cho Task TODO chưa giao, deadline từ hôm nay đến cuối tuần Việt Nam hiện tại, Skill đã xác nhận, DEV active, đủ giờ exact và chưa có Allocation cùng Project–Employee–Week. Demo closed-loop cần cấu hình opt-in, MariaDB loopback, datadir và ledger đã xác minh. Dao động model score chỉ dùng để xếp hạng Task synthetic.

## D. Evidence v3 Implementation

`ai-selection-v1` là receipt HMAC có TTL tối đa năm phút hoặc đến nửa đêm Việt Nam. `v3` ràng buộc actor, Project, Task/revision, DEV, Employee, Skill, tuần, required/support/remaining exact, digest capacity và provenance. What-if kiểm trước/sau bằng snapshot, gọi phép tính giờ hiện hành và chỉ trả evidence v3 cho đường AI. Decision lưu `remaining-ai-v3` và `taskContext` trong giao dịch. Apply kiểm context mới và reconcile receipt đã commit sau xác thực quyền hiện hành. Fallback không ký receipt. [API](contracts/ai-task-recommendation-api.md)

## E. Lock Order & Concurrency Evidence

Luồng v3 lấy account locks theo thứ tự UUID → AuthSession → Project → Sprint → Task → Employee → EmployeeSkill. TaskWriter giữ thứ tự cũ. HR giữ account → Employee. FastAPI chạy ngoài giao dịch ghi.

- Cùng Decision, hai request trả 201/200 và cùng receipt. Hai Decision cho hai DEV cùng Task–Week ghi đúng một Allocation AI, trả 201/409. Hai giao dịch chờ khóa thực được quan sát trong `INNODB_LOCK_WAITS`. SQL trực tiếp xác nhận unique index từ chối duplicate.
- Legacy Apply và v3 tranh chấp thật, legacy 201 và AI 409. HR đồng thời sửa declaration, v3 đọc giá trị mới và trả 409. Rollover được kích sau DML trước commit, giao dịch không để lại Allocation hoặc kết quả APPLIED.
- Hạn, status/revision, Assignment, Allocation cùng Project và declaration đổi rồi quay lại exact cũ đều trả `STALE_ALLOCATION`. DEV disabled làm Apply mới trả 409. Replay của receipt đã commit vẫn trả 200.
- Lock timeout thật trả 503 retryable. Lỗi kiểm thử sau DML rollback. Mất ACK kiểm thử sau commit trả 503 unconfirmed, sau đó GET và replay trả cùng receipt.

## F. Database Migration & Recovery

MariaDB `10.4.32-MariaDB` bind `127.0.0.1`, port 33354/33355, datadir bản sao riêng `.local/rms013-gate3/db` và `.local/rms013-gate3/db-chrome`. Runner đối chiếu realpath, port, schema, version và seed-showcase 012, gồm bốn tài khoản synthetic và một Decision/Allocation legacy có exact evidence. Migration ledger tăng từ 11 lên 12 với `AddSyntheticTaskClosedLoop1791300000000`. Digest dữ liệu legacy khớp trên backup, restore, up, down rỗng và migrate lại. Sau lỗi DDL được gây có chủ đích, ledger schema lỗi giữ 11, schema khôi phục từ backup đạt 12. Down từ chối khi đã có dữ liệu 013.

Hai FK mới tham chiếu `tasks(id)` với RESTRICT. Unique `UQ_alloc_ai_task_week` dùng `(aiTaskId, projectId, weekStart)`. Legacy giữ `aiTaskId=NULL` và `taskContext=NULL`. `CK_dae_semantics` yêu cầu origin cho evidence v3. [Runbook](quickstart.md)

## G. Outcome Collection

TaskWriter ghi journal trong transaction CAS. MariaDB xác nhận chuỗi `ASSIGNED`, `STATUS_CHANGED`, `DONE`, `REOPENED`, `REASSIGNED`, `UNASSIGNED`. Journal giữ assignment timestamp, deadline gốc và provenance pre-Apply ở episode khớp Allocation. Một lượt giao manual sau đó có provenance null. No-op không thêm event. Lỗi sau journal DML rollback cả Task và event. Sau mất ACK, đọc lại thấy đúng một revision và một event, retry revision cũ trả 409.

Projection kiểm chứng bằng unit test với quan sát đã commit ở hai phía cutoff Việt Nam. DONE/reopen, deadline gốc, pending, unknown, censored, gap và legacy thiếu episode được bao phủ ở lớp này. Nghiệm thu timeline thực qua cutoff và cơ chế thu quan sát còn mở. [Outcome contract](contracts/outcome-collection.md)

## H. FastAPI & Model Integrity

`rms013-mlp0-v1-A-forest`, Random Forest 48 cây, `max_depth=9`, `min_samples_leaf=12`, Set A, raw probability. Feature schema `recommendation-mlp0-features-v1`, training source `SYNTHETIC`, dataset `rms013-synthetic-timeline-v1`. SHA-256 `3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0`, 18/18 Recommendation checksum, 3/3 Risk artifact đối chiếu HEAD. Artifact và protocol dùng từ ML-P0 đã khóa. [Kết quả ML-P0](ml-p0-results.md)

## I. Frontend Closed-loop

Reuse màn What-if, Decision Controls và Apply trong lịch sử. Project/Sprint/Task/Skill đổi hoặc kết quả hết hạn thì hủy lượt cũ. Frontend đối chiếu runId, scope, exact snapshot và frame v3 trước khi hiện nút Decision. Chrome xác nhận nhận diện model, XAI, Enter để handoff, Apply có xác nhận, Assignment riêng và fallback có nhãn.

## J. Actual ML Inference Evidence

Vector dưới lấy từ MariaDB và đối chiếu NestJS, FastAPI thật và CLI harness đã khóa. Điểm `0.5281812690511375` khớp cả ba, XAI đóng trong `1e-8`. Exact support `2125e-3`, remaining sau giả định `29875e-3`, remaining required `0`.

```json
{"estimatedHours":2.125,"daysUntilDeadline":0,"remainingHours":32,"workloadRatio":0,"activeTaskCount":0}
```

```text
POST /projects/<projectId>/ai-task-recommendations
{ "taskId": "<taskId>", "skillId": "<skillId>", "expectedRevision": 0, "requestId": "<uuid>" }
200 ML_RANKED, modelVersion=rms013-mlp0-v1-A-forest, score=0.5281812690511375
POST /projects/<projectId>/ai-task-recommendations/what-if
{ "runId": "<uuid>", "selectionReceipt": "<redacted>" }
200 outcome=available, supportHoursExact=2125e-3, decisionEvidence=v3.<redacted>
POST /projects/<projectId>/decisions/<decisionId>/apply
201 APPLIED, hoursExact=2125e-3
200 APPLIED trên replay với cùng Allocation ID
```

Fixture Chrome đổi hạn từ D+0 sang D+1, probability của cùng DEV đổi từ `0.5281812690511375` sang `0.8992833505105206`. Hai hạng Chrome hiển thị `90,44%` rồi `89,93%`, khớp score và thứ tự backend ở cùng input.

## K. MariaDB Runtime Results

**PASS** runner MariaDB cho migration/recovery, dữ liệu lưu thật, eligibility đã thực thi, What-if chỉ đọc, explicit Decision/Apply/Assignment, journal và concurrency ở các ca trong E–G. SQL trước/sau và digest lưu trong evidence JSON. Schema được tạo mới trong bản sao, có backup/restore ở schema khác cùng instance cô lập.

## L. Chrome E2E Results

**PASS** Chrome `158.0.8127.108` trên 1366×768 và 390×844. 20 ảnh thật gồm AI selector, Random Forest ranking, XAI, What-if, Decision, Allocation, Assignment, DEV Personal Tasks, Risk reassessment và fallback. Kiểm tác vụ qua browser, có bàn phím ở handoff và kiểm chiều rộng XAI trên mobile. Evidence JSON có danh sách ảnh và thứ hạng. Các ca UI mở rộng còn ở mục O.

## M. Full Regression

Windows 10 build 19045, Node 24.22.3 bản local, Python 3.12.9, scikit-learn 1.8.0.

| Kiểm thử | Lệnh | PASS | FAIL | SKIP |
| --- | --- | ---: | ---: | ---: |
| Backend unit | `npm test` | 228 | 0 | 0 |
| Backend HTTP E2E | `npm run test:e2e`, FastAPI loopback và `RMS013_LIVE_AI_URL` | 66 | 0 | 0 |
| Frontend | `npm test` | 84 | 0 | 0 |
| AI Service | `python -B -m unittest discover -q` | 35 | 0 | 0 |
| **Tổng tự động** | | **413** | **0** | **0** |

Frontend và Backend `npm run build`, `npm run lint` đều PASS. `python -B -m unittest -q test_risk` chạy riêng đạt 15/15, đã nằm trong 35 ca Python. Runtime dùng `node test/runtime/ai-task-closed-loop.mariadb.mjs` và `node test/runtime/ai-task-closed-loop.chrome.mjs` trong `backend/`. Migration dùng `typeorm migration:run`/ `migration:revert` với datasource build và `--transaction each`. [Lệnh tái lập](quickstart.md)

## N. Q1–Q6 Results

| Cổng | Kết quả | Bằng chứng |
| --- | --- | --- |
| Q1 | PASS ML-P0 | 80 Project holdout, CI ∆Brier [0.1044, 0.1235], CI AUROC [0.8756, 0.9062]. |
| Q2 | PASS ML-P0 | ECE 0.0296, Brier 0.1329. |
| Q3 | PASS ML-P0 | Cold AUROC 0.9058, stress AUROC 0.8596. |
| Q4 | PASS ML-P0, đo tích hợp riêng | p95 warm harness batch 1/32/100 là 0.20/8.65/31.45 ms, cold load 27.40 ms. Sample tích hợp 12 lượt mỗi cỡ cho FastAPI batch 100 HTTP p95 52.84 ms và NestJS ranking batch 2 HTTP p95 22.76 ms. |
| Q5 | PASS ML-P0 và parity fixture tích hợp | Manifest đúng, parity Python/FastAPI/NestJS và XAI closure của fixture thực. |
| Q6 | **OPEN** | Chuỗi chính đã qua runtime. Các hạng mục chưa đủ minh chứng ghi tại mục O. |

[Protocol và ngưỡng khóa](ml-p0-protocol.md) · [Biên bản ML-P0](ml-p0-results.md)

## O. Acceptance Criteria Coverage

| Ca | Trạng thái | Bằng chứng hoặc phần còn thiếu |
| --- | --- | --- |
| AT-013-01 | PASS | PM chọn Task và Skill trên Chrome, Skill–Week vẫn chạy trong fixture legacy MariaDB và suite hồi quy. |
| AT-013-02 | PASS | Guard HTTP, PM ngoài Project, HR/DEV, Task ngoài scope và validation request. |
| AT-013-03 | PARTIAL | Có lọc DEV/Skill, capacity exact, cùng Project và nhánh legacy bằng MariaDB. Ma trận deadline, declaration và eligibility đầy đủ mới có chủ yếu ở fixture HTTP/unit. |
| AT-013-04 | PASS | Model thật, raw score, XAI, ranking và parity render; perturb deadline qua hai lượt có dữ liệu lưu. |
| AT-013-05 | PARTIAL | Python/HTTP kiểm cold-start, thiếu feature, response lỗi và fallback. Chrome đã qua fallback. Phân biệt đủ zero-history/unknown/partial trên fixture dữ liệu lưu chưa đóng. |
| AT-013-06 | PARTIAL | Unit/HTTP kiểm stale, response muộn, busy, empty và giới hạn. Chrome có keyboard/mobile. Chưa chạy giao cắt tất cả tình huống đổi context và lỗi ngay trên browser. |
| AT-013-07 | PARTIAL | Bằng chứng Python và protocol khóa đã đối chiếu. Q6 toàn hệ thống còn mở. |
| AT-013-08 | PASS | Chữ ký sai, receipt khác Project, v3 exact, read-only digest và kết quả mô phỏng trên MariaDB. |
| AT-013-09 | PASS | ACCEPT chỉ lưu Decision, REJECT bị chặn Apply, Apply và Assignment riêng trong runtime. |
| AT-013-10 | PASS | Tranh chấp cùng/khác Decision, legacy, HR, exact, stale, disabled DEV, rollover trước commit và replay. |
| AT-013-11 | PARTIAL | Browser đã đi từ Apply W0 qua Assignment và DEV PATCH. Tách các ca W+1, disabled DEV và đổi tuần ở assignment khỏi bằng chứng Chrome của luồng chính. |
| AT-013-12 | PASS | 413 ca, build/lint và Risk artifact khớp. |
| AT-013-13 | PASS | Up/down rỗng, up lại, legacy data, backup/restore, FK/index và recovery sau partial DDL trên MariaDB. |
| AT-013-14 | PARTIAL | Journal thật có assign/reassign/unassign/status, no-op, rollback, stale CAS và lost ACK. Mất session và rollover đồng thời trong Assignment/journal còn cần bằng chứng riêng. |
| AT-013-15 | PARTIAL | Projection unit PASS. Chưa có timeline MariaDB với hai quan sát commit bao quanh cutoff. |
| AT-013-16 | PASS synthetic | Scope/seed/secret và quyền đã kiểm trong demo. Chính sách retention và export thật vẫn TBD. |

[Checklist 16 AT và truy vết AC](checklists/acceptance.md)

## P. Legacy Compatibility

Skill–Week, Max Flow, What-if v1/v2, Decision/Apply cũ, HR Multi-week Availability, DEV Workspace, Portfolio, Risk và Assignment đi qua các suite hiện hành. Evidence legacy và Allocation có sẵn giữ exact và provenance null khi được migrate. Migration 013 chỉ được đăng ký cho cấu hình cô lập đã bật explicit gate. Hai bộ workflow ghi chung DB đã được thử tranh chấp.

## Q. Remaining Risks & Limitations

Q6 và T020–T022 còn mở vì còn ca runtime cần minh chứng. Outcome projection giữ UNKNOWN khi thiếu quan sát commit đủ để quy kết. Demo chỉ dùng synthetic source và W0 an toàn. Retention, real-data collection, export và phát hành chờ duyệt riêng. [Release candidate notes](release-candidate-notes.md)

## R. Git Diff Summary

Working tree gồm thay đổi Gate 3 và các artifact Gate 1/2/ML-P0/Application Integration đã có. Gate 3 sửa wiring What-if/Decision/Apply, guard và migration, Task journal, projection, PM UI, test MariaDB/Chrome và hồ sơ. SHA HEAD/main vẫn là baseline. `git diff --check` và `git diff --cached --check` PASS. Gói bằng chứng chỉ chứa output runtime/ảnh synthetic đã chọn. Không có commit, push, merge hoặc PR.

## S. Release Candidate Recommendation

**READY WITH CONDITIONS.** Chuyển hồ sơ synthetic demo cho Technical Lead Final Review. Giữ Q6 OPEN, hoàn thành các AT còn PARTIAL trước khi kết luận Gate 3 PASS. Real-data release **NO-GO**.

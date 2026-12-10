# RMS-AI Milestone 013 — Final Acceptance Report

Ngày kiểm chứng 2026-12-10 theo giờ Việt Nam.

**GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL**

Phạm vi là ứng viên synthetic demo desktop-first theo D013-09. **16/16 AT PASS**, truy vết đủ **23 AC** và **Q6 PASS**. Phát hành dữ liệu thật vẫn **NO-GO**.

## Phạm vi và methodology

GitHub Spec Kit v1.4.4 dùng Clarify, Analyze, Implement và Converge trên hồ sơ hiện có. Project Owner chốt ba viewport Chrome 1366×768, 1440×900, 1920×1080. Đặc tả giữ giao diện hiện tại, quyền ba role, exact hours, Evidence v3 và ranh giới giữa What-if, Decision, Apply, Assignment. Phê duyệt ML-P0 theo D013-06 dùng tiêu chí provisional cho nghiên cứu synthetic, khóa trước khi train. Final Gate 3 giữ cùng artifact và ngưỡng cho synthetic demo. Phê duyệt phát hành vẫn thuộc Technical Lead. [Spec](spec.md) · [D013-09](decisions.md#d013-09--final-gate-3-desktop-first) · [Analyze và Convergence](analyze.md)

## Kết quả 16 AT

| Acceptance test | Kết quả | Bằng chứng |
| --- | --- | --- |
| AT-013-01 | PASS | PM chọn Task và Skill trên Chrome. Luồng Skill–Week chạy trên schema thật và qua hồi quy. |
| AT-013-02 | PASS | NestJS chặn PM ngoài Project, HR, DEV, sai scope và request không hợp lệ. TaskWriter trả 401 khi phiên hết hạn. |
| AT-013-03 | PASS | Ma trận MariaDB đủ biên Task, lịch W0, Skill, DEV, declaration và Allocation. `12e0` đạt, `11999999999999999e-15` bị loại. Legacy hỗ trợ `5e0/12e0`. |
| AT-013-04 | PASS | FastAPI, scorer Python, NestJS và Chrome khớp điểm/xếp hạng, XAI và provenance. Đổi deadline từ D+0 sang D+1 làm điểm cùng DEV đổi `0.5281812690511375` → `0.8992833505105206`. |
| AT-013-05 | PASS | DB có DEV synthetic mới đã đối chiếu 0 episode. Với lịch sử ứng viên chưa có bằng chứng độ phủ, API giữ `UNKNOWN`. FastAPI trả 422 nếu thiếu feature. Kiểm partial, all UNSCORED, miss/duplicate/extra key, malformed, timeout, 503 và fallback. |
| AT-013-06 | PASS | Chrome loại phản hồi thật đến muộn khi đổi Task, Skill, mode, Project và khi rời What-if. Matrix desktop, Enter, stale, busy 429, empty, cap 101, unavailable 503 và expiry. Server chặn Skill/quỹ giờ đổi lúc inference, ngày/tuần đổi và receipt hết hạn. |
| AT-013-07 | PASS | Q1–Q5 đối chiếu bằng protocol và artifact đã khóa, hồi quy Python, giới hạn batch, checksum và parity. Q6 tổng hợp sau các ca độc lập. |
| AT-013-08 | PASS | Receipt sai chữ ký/sai Project bị từ chối. What-if exact với Evidence v3 giữ digest Task, Decision, Allocation và journal. |
| AT-013-09 | PASS | ACCEPT chỉ ghi Decision, REJECT bị chặn Apply. PM Apply rồi giao Task bằng hai thao tác riêng. |
| AT-013-10 | PASS | MariaDB nhiều kết nối kiểm Apply cùng/khác Decision, đụng khóa legacy/HR, sai context, rollover, rollback DML và replay sau mất ACK. |
| AT-013-11 | PASS | Allocation W+1, DEV disabled, stale revision và rollover trước commit bị chặn. Assignment hiện có qua rollover, DEV chỉ cập nhật đúng Task được giao. |
| AT-013-12 | PASS | 413 test PASS, build/lint PASS, Risk 15/15, checksum Risk 3/3. Các suite cũ giữ assertion. |
| AT-013-13 | PASS | Ledger 11→12, up/down khi rỗng, migration lại, restore từ backup sau partial DDL và guard down khi đã có journal. |
| AT-013-14 | PASS | Journal cùng CAS/transaction, đúng một event khi cạnh tranh revision, no-op và retry. Session expiry dưới Task lock và sau journal DML trả 401. Kiểm rollback, lost ACK và không gán provenance AI cho phân công manual. |
| AT-013-15 | PASS | Đọc committed MariaDB qua kết nối riêng trước/sau cutoff. DONE, reopen, đổi hạn, bỏ người, đúng cutoff và transaction crossing đều cho kết quả theo chứng cứ. |
| AT-013-16 | PASS | Schema, seed và datadir synthetic được xác nhận, Set A dùng đúng feature. Không có public outcome export. Tiếp tục giữ real-data NO-GO. |

## Truy vết 23 AC

| Tiêu chí | Nội dung | AT-013 đối chiếu | Kết quả |
| --- | --- | --- | --- |
| AC-013-01 | Chế độ Task và Skill–Week | 01, 12 | PASS |
| AC-013-02 | RBAC, phiên và Project scope | 02, 08, 14 | PASS |
| AC-013-03 | Task/DEV/Skill và quỹ W0 | 03, 06, 11 | PASS |
| AC-013-04 | Giờ hỗ trợ một phần và trọn Task | 03, 05 | PASS |
| AC-013-05 | Inference artifact thật | 04, 07 | PASS |
| AC-013-06 | Model, provenance và XAI | 04, 07 | PASS |
| AC-013-07 | Cold-start, coverage và feature thiếu | 05, 07 | PASS |
| AC-013-08 | Fallback và không chấm được | 05, 07 | PASS |
| AC-013-09 | Độ mới của context | 06, 08 | PASS |
| AC-013-10 | What-if read-only đúng snapshot | 08 | PASS |
| AC-013-11 | Decision và Apply riêng | 09 | PASS |
| AC-013-12 | Capacity, concurrency và retry | 10 | PASS |
| AC-013-13 | Giờ exact xuyên luồng | 08, 10 | PASS |
| AC-013-14 | Allocation cùng Project và khác Project | 03, 10 | PASS |
| AC-013-15 | Eligibility khi Assignment | 03, 11 | PASS |
| AC-013-16 | PM giữ quyền thao tác riêng | 08, 09, 11 | PASS |
| AC-013-17 | Journal, revision, episode và provenance | 13, 14 | PASS |
| AC-013-18 | Nhãn theo trạng thái committed tại cutoff | 15 | PASS |
| AC-013-19 | Pending/unknown/censored và legacy | 15 | PASS |
| AC-013-20 | Risk và artifact compatibility | 12 | PASS |
| AC-013-21 | Các consumer và API legacy | 01, 11, 12, 13 | PASS |
| AC-013-22 | Chất lượng model và cổng synthetic demo | 07, Q1–Q6 | PASS |
| AC-013-23 | Quyền, scope dữ liệu và privacy | 02, 16 | PASS |

[Đặc tả với tiêu chí đầy đủ](spec.md#yêu-cầu-chức-năng-và-tiêu-chí-chấp-nhận) · [Checklist](checklists/acceptance.md)

## Hồi quy và môi trường

Windows 10 build 19045, PowerShell, Node 24.22.3 bản local, Python 3.12.9, scikit-learn 1.8.0, MariaDB 10.4.32 và Chrome 158.0.8127.108.

| Suite | Lệnh trong thư mục tương ứng | PASS | FAIL | SKIP |
| --- | --- | ---: | ---: | ---: |
| Backend unit | `npm test` | 228 | 0 | 0 |
| Backend HTTP E2E | `npm run test:e2e` với FastAPI loopback qua `RMS013_LIVE_AI_URL` | 66 | 0 | 0 |
| Frontend | `npm test` | 84 | 0 | 0 |
| AI Service | `python -B -m unittest discover -q` | 35 | 0 | 0 |
| **Tổng tự động** | | **413** | **0** | **0** |

`npm run build` và `npm run lint` đều PASS ở backend và frontend. Risk 15/15 chạy riêng, đã tính trong 35 ca Python. Recommendation checksum **18/18**. Risk **3/3** so với object trên HEAD. Chạy hai runner trong `backend/` bằng `node test/runtime/ai-task-closed-loop.mariadb.mjs` và `node test/runtime/ai-task-closed-loop.chrome.mjs`. [Runbook](quickstart.md)

## MariaDB và Chrome desktop

Hai runtime runner đều PASS. Schema MariaDB `rms_ai_showcase_008_013_f4188c85117b` tại cổng 33354. Schema Chrome `rms_ai_showcase_008_013_9c76a25147e9` tại cổng 33355. Mỗi runner tạo schema mới, xác minh loopback, datadir độc lập, version, ledger và seed synthetic trước khi bật Gate 3. Khôi phục bản sao pre-DDL xác nhận ledger 12 và digest legacy. Dữ liệu 013 vẫn có guard chặn down khi đã phát sinh evidence.

Chrome chạy luồng chính từ AI đến Risk reassessment, thử lỗi và stale UI ở desktop, chụp **45 PNG** tại 15 trạng thái và ba viewport. So sánh UI với same-input backend xác nhận thứ tự score **90,44%** và **89,93%**. Các ca lỗi inference thay phản hồi qua proxy loopback kiểm thử. Task, Skill, availability và Allocation trong các ca đó đọc từ MariaDB. Ca hết hạn hiển thị tăng tốc timer Chrome để kiểm chuyển trạng thái. Receipt hết hạn cũng được server từ chối trong ca HTTP riêng.

## Outcome cutoff

Kết nối đọc autocommit độc lập đo cận UTC trước và sau câu SELECT committed. Runner dùng một offset cố định để ánh xạ mốc UTC của cửa sổ fixture sang cutoff nửa đêm Việt Nam `2026-12-10T17:00:00.000Z`. Các timestamp lưu trên DB giữ nguyên. Giao dịch chạy thật và được chặn ở ranh giới commit khi cần. Mốc statement journal không được dùng thay cho bằng chứng commit.

| Timeline | Revision quan sát trước → sau | Kết quả |
| --- | --- | --- |
| DONE trước cutoff | 2 → 2 | `MATURE`, 1 |
| Reopen và đổi hạn trước cutoff | 3 → 3 | `MATURE`, 0 theo hạn gốc |
| Reopen sau cutoff | 2 → 2 | `MATURE`, 1 |
| Bỏ assignment đã commit trước cutoff | 2 → 2 | `CENSORED` |
| Journal DML trước cutoff, commit qua ranh giới, thiếu chứng cứ quy kết tại cutoff | 1 → 2 | `UNKNOWN` |
| Event đúng boundary logic, đọc committed lúc transaction chưa commit | 1 → 1 | `MATURE`, 0 |
| Ca chưa đến cutoff | Quan sát trước cutoff | `PENDING` |
| Gap revision hoặc DONE legacy thiếu event mở | Thiếu chuỗi commit | `UNKNOWN` |

Bản sửa ứng dụng duy nhất ở lượt Final Gate 3 là kiểm hạn session trong TaskWriter trước commit. Ca lỗi hết hạn sau journal DML xác nhận 401 và digest Task/journal giữ nguyên. Concurrent Assignment cùng revision quan sát được lock-wait trong MariaDB, một giao dịch trả 200, giao dịch còn lại trả 409, journal đúng một event. [Outcome contract](contracts/outcome-collection.md)

## Q1–Q6

| Cổng | Trạng thái | Căn cứ |
| --- | --- | --- |
| Q1 | PASS ML-P0 | 80 Project holdout, CI ∆Brier [0.1044, 0.1235] và CI AUROC [0.8756, 0.9062]. |
| Q2 | PASS ML-P0 | ECE 0.0296, Brier 0.1329. |
| Q3 | PASS ML-P0 | Cold AUROC 0.9058, stress AUROC 0.8596, các lát đạt cỡ mẫu đã khóa. |
| Q4 | PASS ML-P0 | Warm p95 batch 1/32/100 là 0.20/8.65/31.45 ms. Cold load 27.40 ms. Đây là số harness của protocol. |
| Q5 | PASS | SHA/manifest khớp, cùng vector runtime Python và FastAPI/NestJS trả `0.5281812690511375`, XAI closure đạt sai số đã khóa. |
| Q6 | **PASS synthetic demo** | 7 kịch bản ML-P0 đã lưu, AT nghiệp vụ và runtime đã hoàn thành trên MariaDB/FastAPI/Chrome, kiểm quyền, exact hours, transaction, Assignment và journal. Đánh giá sau AT-013-07. |

Sample tích hợp hiện tại, 12 mẫu mỗi nhóm, FastAPI batch 100 HTTP p95 **160,89 ms** và NestJS ranking batch 2 HTTP p95 **43,87 ms**. [Protocol đã khóa](ml-p0-protocol.md) · [Bằng chứng ML-P0](ml-p0-results.md)

## Git diff và release candidate inventory

Nhánh `codex/013-ml-resource-recommendation`, HEAD, local main và origin/main tại `4cd3f96fd330935644e86a08b264a7a5288b26db`. Candidate nằm trong working tree. Phần Final Gate 3 gồm kiểm session trước commit trong TaskWriter, test harness MariaDB/Chrome, các ca runtime mới và cập nhật hồ sơ. Inventory chi tiết theo file và diff kèm ZIP. `git diff --check` và `git diff --cached --check` PASS.

- Model `rms013-mlp0-v1-A-forest`, Set A, 48 cây, max_depth 9, min_samples_leaf 12, raw probability, schema `recommendation-mlp0-features-v1`.
- SHA-256 artifact `3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0`.
- React/NestJS/FastAPI, migration `AddSyntheticTaskClosedLoop1791300000000`, journal và outcome projection, runner, ledger, digest và ảnh.
- Release candidate notes có hướng dẫn bật synthetic demo, replay và phục hồi. [Release candidate notes](release-candidate-notes.md)

## Giới hạn và quyết định phát hành

Set A dùng 5 đặc trưng sẵn có. Cold fixture có dữ liệu chứng minh tại thời điểm test, lịch sử thiếu độ phủ của ứng viên runtime tiếp tục dùng `UNKNOWN`. Demo khóa W0, Skill và giờ trọn Task. Không lập lịch thu quan sát cutoff, export hoặc thu outcome dữ liệu thật. Mobile/tablet ngoài phạm vi D013-09. Real-data release **NO-GO**. **GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL.**

## Final Review Remediation — PR #38

Ngày 2026-12-10. Kiểm lại ứng viên trên nền commit `63600b1` theo T028/T029. **16/16 AT PASS**, 23/23 AC có truy vết, **Q6 PASS** trong phạm vi synthetic demo. Kết luận Q6 dựa trên bằng chứng Q1–Q5 đã khóa, checksum, parity và hai runner runtime chạy lại sau sửa.

| Finding | Kết quả kiểm chứng |
| --- | --- |
| P1 · Decision/Apply session expiry | Sáu ca MariaDB trả `401 UNAUTHENTICATED` và quan sát được `ROLLBACK`. Decision kiểm lúc chờ khóa Project, sau khi ghi Decision/evidence và khi replay. Apply kiểm khi replay và sau DML của cả nhánh APPLIED lẫn FAILED. Reader độc lập xác nhận digest của sáu bảng nghiệp vụ giữ nguyên. Phiên hợp lệ ghi và replay được một kết quả đã commit. Ca rollover giữ phiên fixture còn hạn để kiểm riêng bất biến W0 và vẫn trả `409 STALE_ALLOCATION` sau DML. |
| P2 · Outcome Snapshot | Các ca MariaDB đọc JSON đã commit cho ASSIGNED/REASSIGNED, đối chiếu năm trường snapshot, timestamp UTC, `beforeState` và provenance pre-Apply. Các event không mở episode có snapshot/provenance null. Chạy lại phép chiếu cutoff trên reader autocommit, gồm ca transaction băng qua cutoff vẫn `UNKNOWN`. |

Targeted 24/24 PASS, gồm 15 HTTP Decision/Apply và 9 unit cho Decision evidence/Outcome Projection. Full regression **413 PASS, 0 FAIL, 0 SKIP** gồm backend 228 unit + 66 HTTP E2E với FastAPI thật, frontend 84 và AI Service 35. Build/lint backend và frontend PASS. Recommendation **18/18** và Risk **3/3** so với baseline trước Milestone 013.

Hai runner [Quickstart](quickstart.md#runner-gate-3) PASS trên Node 24.22.3 và MariaDB 10.4.32. Schema synthetic `rms_ai_showcase_008_013_508a923fb32f` cho MariaDB và `rms_ai_showcase_008_013_09a047c990f4` cho Chrome 158 tại 1366×768, 1440×900, 1920×1080. JSON bằng chứng của từng runner nằm trong `.local/rms013-gate3/evidence/{mariadb,chrome}/result.json` trên máy kiểm thử. [Checklist](checklists/acceptance.md#kiểm-tra-bổ-sung-cho-pr-38)

# Chapter 8 — AI trong Kiểm thử Phần mềm

## Milestone 013 — Kiểm chứng Application Integration

Theo D013-07, Codex kiểm HTTP của FastAPI thật, NestJS HTTP với datasource fixture synthetic và Frontend unit/build/lint. Lượt cuối đạt **406/406** gồm Backend unit 223, Backend HTTP 66, Frontend 82 và Python 35 (15 Risk). NestJS gửi batch từ fixture qua loopback, FastAPI nạp artifact cố định và điểm/XAI khớp harness; ranking AI chưa handoff. Kiểm 18/18 checksum Recommendation và 3/3 Risk. Node 24.14.1 thấp hơn runbook 24.15.0. Chưa nghiệm thu MariaDB/Chrome hoặc Q6 toàn hệ thống. [Lệnh và bằng chứng](../specs/013-ml-resource-recommendation/application-integration-results.md) · [Ma trận AC](../specs/013-ml-resource-recommendation/checklists/acceptance.md#bằng-chứng-application-integration).

## Milestone 012 — Kiểm chứng Gate 3

**Gate 3 PASS · 06/12/2026.** Đạt 18/18 P0, 13/13 FR/AC và 20/20 AT trên baseline 011 `527a20e`. Bộ test tự động đạt **364/364**, gồm 357 ca baseline và 7 ca mới. Frontend 71, Backend unit 223, HTTP E2E dùng doubles 55, AI 15. Backend/Frontend build, lint và ba SHA-256 AI đạt. [Runner và lệnh](../specs/012-multi-week-resource-planning/quickstart.md) · [Release notes](../chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md).

| AT-012 | Bằng chứng trên ứng viên |
| --- | --- |
| 01 | MariaDB clone 011 nâng 10→11, ledger/PK/FK/index/EXPLAIN và digest các bảng cũ khớp. Seed ứng viên chạy trên schema mới. |
| 02 | SQL và HR GET giữ `301e-3`, precision sâu, 0, hơn 168h, quá khứ, tương lai, over-allocation và Allocation có declaration vắng. |
| 03 | Half-pair, ngày sai, âm, tràn số, DDL thiếu ledger và nguồn đổi sau preflight chặn cutover. Restore/reapply đạt. Down từ chối nhiều tuần, revision đổi hoặc dữ liệu nghiệp vụ lệch. |
| 04 | HR đọc W0…W+3, tạo hai tuần, sửa riêng và đối chiếu sau reload. Tuần lịch sử và tuần tương lai ngoài horizon chỉ đọc. |
| 05 | Kiểm thứ Hai, giao thừa tuần Việt Nam, hai biên W0/W+3, từ chối W−1/W+4, giờ 0/168 và input sai kiểu/miền/scale. |
| 06 | Hai Project/Skill tổng `0.1+0.2` thành `3e-1`. Floor bằng mức đã Apply được chấp nhận. Missing, zero và over-allocated phân biệt. |
| 07 | Hai HR create/update cùng tuần có một bản commit với revision phù hợp. Khác tuần commit độc lập. ABA bị từ chối. No-op giữ timestamp. |
| 08 | MariaDB quan sát chờ khóa ở hai thứ tự create/Apply, reduce/Apply và hai PM. Apply khác tuần độc lập. Receipt/replay khớp. |
| 09 | HR đang chờ khóa hoặc sau DML khi rollover, Apply chọn `appliedAt` sau khóa, deadlock MariaDB 1213, lock timeout và lỗi rollback/lost ACK có đối chiếu. |
| 10 | Recommendation và Optimization đọc đúng số giờ của từng tuần. Chrome đổi tuần hủy phương án cũ và bỏ response Recommendation đến muộn. |
| 11 | Proof sai tuần bị chặn. What-if giữ nguyên digest. REJECT và ACCEPT chưa Apply giữ Allocation. Đổi quỹ cùng tuần làm stale, sửa tuần khác giữ hợp lệ. |
| 12 | Future Apply giữ đúng tuần/giờ. Rollover chặn Apply mới của tuần cũ. Replay của allocation đã commit trả đúng receipt. |
| 13 | DEV dùng scope phiên. GET query giả và HR mutation từ PM/DEV bị chặn. Dữ liệu lịch sử và tổng fixed qua trang. |
| 14 | Oracle MariaDB đối chiếu tổng lớn hơn `Number.MAX_VALUE`, allocated của người thiếu khai báo, over-allocation, tỷ lệ và mẫu 0. Chrome lọc roster không đổi totals. |
| 15 | UI dùng W0…W+3. API PM/DEV giữ shape và miền tuần cũ. Decision và Apply cho declaration hợp lệ ngoài horizon chạy được. |
| 16 | Future Apply chưa cấp eligibility ở W0. Qua rollover, Task Assignment dùng đúng tuần và giữ assignment đã ghi. DEV đúng scope vẫn kiểm revision/status. |
| 17 | Chrome 1366×768 và 390 px qua HR → PM → Future Apply → HR/DEV. Quỹ tương lai còn 15h sau Apply 2h, W0 nguyên. Đối chiếu SQL, history, reload và đăng nhập lại. |
| 18 | UI 011/Backend 012 đọc roster, writer thiếu revision nhận 428. UI 012/Backend 011 đọc tương thích và không gửi PATCH. UI 012 giữ draft qua conflict/reload. |
| 19 | Migration digest, 010 closed-loop và 011 Risk History, freshness, XAI, trend, comparison, Portfolio cùng FastAPI thật. Mở dashboard có 0 inference. |
| 20 | Full regression, build/lint, ba checksum, links và diff. Chrome kiểm loader, empty, error, xung đột, điều hướng/bàn phím và tràn ngang ở hai kích thước. |

Runner lưu `result.json` và ảnh dưới `.local/mvp012/gate3/evidence/`. 32 ảnh luồng chính nằm trong `chrome/`, hai ảnh tương thích nằm trong `compatibility/`. Backup, profile browser và ảnh chỉ lưu local. Manifest ứng viên và manifest kiểm cây merge nằm cùng thư mục evidence. [Checklist](../specs/012-multi-week-resource-planning/checklists/acceptance.md).

## Milestone 011 — Kiểm chứng Gate 3

**GATE 3 PASS — AI RISK INTELLIGENCE COMPLETE · 06/12/2026.** 16/16 task P0, 13/13 FR/AC và 20/20 AT. Hồi quy **357/357** gồm 68 Frontend, 220 Backend unit, 54 HTTP E2E dùng doubles và 15 AI. Build/lint hai app và ba checksum AI đạt. [Checklist](../specs/011-ai-risk-intelligence/checklists/acceptance.md) · [Quickstart](../specs/011-ai-risk-intelligence/quickstart.md).

MariaDB 10.4.32 kiểm nâng 9→10 trên clone 010, backup/restore, down/up, FK/index/unique, canonical bytes và SHA-256. Kiểm rollback, lost ACK, duplicate cùng key, response đảo thứ tự, thay Task khi chờ inference, chuyển ngày VN và RBAC. Đối chiếu dashboard với SQL cho hai PM và kiểm 0 inference khi đọc. Chrome 158.0.8127.108 cùng FastAPI thật xác nhận luồng PM/HR/DEV, XAI, comparison, trend, reload/login, failure và 18 PNG. Chạy chéo UI/Backend 010–011 đạt. [Báo cáo Gate 3](../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

Final Review xác nhận khớp 315 tệp Gate 3 trước cập nhật tài liệu, 21 tệp bằng chứng và ba checksum AI. Mã ứng dụng và suite Gate 3 khớp manifest, do đó dùng lại kết quả 357/357. Build/lint hai app được chạy lại. Lượt bổ sung trên schema riêng kiểm DEV ghi đồng thời với inference, GET lịch sử đến muộn khi đổi Project và đảo chiều comparison. [Final Review 011](../chapter-09-ai-technical-documentation/docs/milestone-011-release-notes.md#final-review-và-bằng-chứng).

## Milestone 010 — Kiểm chứng Gate 3

**GATE 3 PASS — CLOSED-LOOP WORKFLOW COMPLETE · 05/12/2026.** Người phụ trách
xác nhận triển khai sau Gate 2 APPROVED. Codex hoàn tất 18 task P0, kiểm tra
11 FR/AC với 16 AT trên ứng viên local tại baseline 009
`3383bc3bb0f1a018d7b9e2ed909d51559b442565`. [Spec Kit](../specs/010-task-assignment-closed-loop/spec.md) ·
[Checklist](../specs/010-task-assignment-closed-loop/checklists/acceptance.md) ·
[Runner và môi trường](../specs/010-task-assignment-closed-loop/quickstart.md#5-runner-gate-3-trên-windows).

### Regression và caller PM PATCH

| Lớp | 009 | 010 | Lệnh |
| --- | ---: | ---: | --- |
| Frontend | 63 | 65 | `npm test` |
| Backend unit | 211 | 213 | `npm test` |
| Backend HTTP E2E dùng doubles | 54 | 54 | `npm run test:e2e` |
| AI | 15 | 15 | `python -B -m unittest discover -q` |
| Tổng | 343 | 347 | Tất cả đạt |

Build/lint Backend và Frontend đạt. Bốn ca mới kiểm revision/no-op và parser/ma
trận DEV. Bảo toàn các assertion về ngày, giờ, omit/null, Task thuộc đúng
Sprint, trạng thái và ownership. Trước 010, hai thao tác PM trong
`ProjectDetailView` gửi status hoặc planning không kèm revision. 010 dùng
`workflowRevision` vừa đọc cho cả hai. Unit/HTTP fixture dùng cùng luồng, ba
PATCH nối tiếp dùng revision từ response, kỳ vọng cũ giữ nguyên và response
có thêm assignee/revision. Test sai path/payload vẫn giữ lỗi baseline. Runner
MariaDB thêm ca client thiếu revision `428` và stale `409` với cùng dữ liệu.
[PM caller](../frontend/src/projects/ProjectDetailView.tsx) ·
[HTTP fixture](../backend/test/app.e2e-spec.ts) · [Rollout](../specs/010-task-assignment-closed-loop/plan.md#tương-thích-pm-task-api-và-rollout).

### Migration, MariaDB và RBAC

Hai instance MariaDB 10.4.32 loopback có datadir riêng, do runner kiểm cổng và
đường dẫn trước mỗi run. Runner MariaDB dựng lại schema từ build 009 và seed
showcase 008/009. Bản sao snapshot restore giữ digest của các bảng legacy.
Migration 8 → 9 giữ 18 Task và một Allocation lịch sử. Cả 18 Task có assignee
`NULL` và revision `0`. Kiểm FK `RESTRICT`, index, lỗi FK với Employee không
tồn tại, `down`, nâng lại, recovery khi DDL và ledger lệch. Backend 009 vẫn
đọc được Task khi giữ schema additive. Schema 007 riêng seed `created` rồi
`unchanged`. Chrome seed showcase 010 mới thành công.

| Thử nghiệm | Kết quả trên MariaDB thật |
| --- | --- |
| PM edit trước DEV và DEV trước PM edit | `200` rồi `409` ở cả hai thứ tự. Refresh và xác nhận lại giữ đủ status, deadline `null` và 8,25 giờ, revision `3`. |
| PM đổi hoặc bỏ assignee trước DEV cũ | PM `200`, DEV cũ `404`. A→B→A làm revision của A cũ stale `409`. |
| DEV trước PM đổi hoặc bỏ assignee | DEV `200`, PM `409`. Nếu DEV vừa DONE, assignment bị chặn cho tới khi PM reopen. |
| Hai ghi cùng revision, no-op, replay | Tối đa một ghi thật. Replay stale bị `409`, no-op hợp lệ giữ revision. |
| Rollback, lock timeout, deadlock, mất xác nhận | Lỗi sau DML và lock timeout trả `503`, row/revision giữ nguyên. Hai giao dịch InnoDB biệt lập xác nhận `ER_LOCK_DEADLOCK` và rollback. Mất xác nhận sau commit trả lỗi outcome unknown, GET thấy trạng thái commit và replay không ghi thêm. |
| Tuần và eligibility | Request đang chờ khóa hoặc đã DML nhưng còn rollback qua tuần nhận `409`. Assignment cũ vẫn hoạt động. Apply trước assignment cho phép ghi sau lock. Assignment trước Apply bị từ chối rồi cho phép sau Apply. Apply replay giữ một Allocation. |
| Scope và validation | PM khác, HR và DEV trái scope bị chặn. DEV khác và Task không tồn tại có cùng `404`, query giả Employee và body thừa `400`. Kiểm đủ 16 ô chuyển trạng thái và No-Store. |
| Fingerprint | Assignment, status và các lỗi giữ nguyên dữ liệu quỹ, Allocation và quyết định đã ghi, bao gồm exact legacy. |

Task writer dùng Account → Session → Project → Sprint → Task, khóa đọc bằng
`LOCK IN SHARE MODE` tương thích MariaDB, khóa Task bằng `FOR UPDATE`.
Runner quan sát `INNODB_LOCK_WAITS` trước khi nhả barrier. Bằng chứng JSON lưu
cùng thư mục `evidence/mariadb` ngoài Git. [Ca chạy MariaDB](../backend/test/runtime/task-workflow.mariadb.mjs).

### Chrome và hai snapshot Risk

Chrome 158.0.8127.108 chạy V4 qua Vite, NestJS, MariaDB và FastAPI thật. Cùng
Project, HR gắn Skill và cập nhật Availability. PM chạy Risk lần đầu, đọc
Recommendation và Optimization, What-if → ACCEPT → Apply rồi giao Task.
DEV khác thấy danh sách rỗng. DEV được giao chuyển Task sang DONE, reload còn
dữ liệu. PM refresh thấy tiến độ **0/2 → 1/2** và nhãn kết quả lần trước, sau
đó đánh giá lại. Response đến trễ sau refresh vẫn được đánh dấu là lần trước.
Hai UI đi qua conflict và tải lại mà không gửi lại mutation. Chrome kiểm
loading, empty, lỗi đọc và hồi phục, success, bàn phím và tràn ngang. Digest
Allocation/Availability giữ nguyên qua Assignment/status.

| Cùng Project và ngày D `2026-12-05` | Risk lần 1 | Risk lần 2 |
| --- | --- | --- |
| Task đến hạn `2026-12-07` | IN_PROGRESS | DONE |
| Task đến hạn `2026-12-12` | TODO | TODO |
| Feature theo thứ tự artifact | `[2,0,1,1,4.5]` | `[1,0,1,0,7]` |
| Logit | `0.28036716848662485` | `-1.5849059749974865` |
| Probability | `0.5696362378858801` | `0.1701017980677232` |

Cả hai lượt `scored` bằng `synthetic-logreg-v1`. Runner ghi snapshot thực từ
Backend và đối chiếu từng feature, contribution, logit và probability theo
artifact. Kiểm thêm hai kết quả `missing_deadlines` và `no_tasks_due_in_window`.
Thay đổi đo được đến từ trạng thái Task trong fixture, model/schemas giữ nguyên.
Lưu tám PNG cho PM Assignment, DEV Work, Risk trước/sau ở 1366×768 và 390 px
trong `.local/mvp010/gate3-task-workflow/evidence/chrome/`. JSON có hai snapshot
và giải thích đã lọc. [Ca chạy Chrome](../backend/test/runtime/task-workflow.chrome.mjs).

### Artifact kiểm tra tại Windows

| Artifact | SHA-256 của working tree, khớp 009 |
| --- | --- |
| `input-schema.json` | `2f2b01f21425b9a74a330abcfba9b2d6a394f7f83f96ad464cf0cef885f33c7d` |
| `metrics.json` | `7adfe4e51bc1887cff1e7464cbc34468e9cc43ded4abf570cc791201bd20151e` |
| `model.json` | `2b5063fce9352e2207d30fbdcdac9b3cfa49bc807be92bf4713c0dd0b9cc8139` |

`git diff --check` và liên kết tài liệu đạt. Content manifest và kết quả chạy
nằm ngoài Git. AI dùng dữ liệu synthetic, Availability một tuần và các tính
năng hoãn tiếp tục ghi trong [closeout 010](../specs/010-task-assignment-closed-loop/spec.md#kết-quả-gate-3).

## Milestone 009 — Kiểm chứng Gate 3

**GATE 3 PASS — P0 COMPLETE, P1 DEFERRED · 05/12/2026.** Người phụ trách
duyệt P0 và cụ thể hóa miền giờ. Codex triển khai, chạy hồi quy từ bản sao
ứng viên và thực hiện test HTTP/SQL/Chrome. Hai runner dùng MariaDB 10.4.32,
tám migration baseline và schema ngẫu nhiên riêng tại cổng 33329 và 33330.
Browser dùng Chrome 158.0.8127.108 qua Vite, NestJS và FastAPI thật.
[Runbook](../specs/009-hr-dev-workspace-completion/quickstart.md)

| Lớp | Baseline 008 | Ứng viên 009 |
| --- | ---: | ---: |
| Frontend unit | 61 | 63 |
| Backend unit | 198 | 211 |
| Backend HTTP E2E với test double | 52 | 54 |
| AI unittest | 15 | 15 |
| **Tổng** | **326** | **343/343 đạt** |

Frontend và Backend build/lint đạt. Ba SHA-256 AI khớp 004. Hồi quy dùng
Node 24.22.3 và Python 3.12. Test double dùng cho HTTP E2E trong bảng.
Các bằng chứng ghi mới dưới đây là lượt chạy riêng trên MariaDB thật.

| AT | Bằng chứng Gate 3 |
| --- | --- |
| AT-009-01–03 | HR tạo Employee và Skill, gắn link và reload. Tái hiện hai 201 trên service cũ với barrier sau lần đọc link. Sau chuyển sang insert, race trả 201/409 và SQL có một link. Browser gửi một POST khi bấm hai lần, bảng UserAccount giữ nguyên. |
| AT-009-04–06 | Kiểm 0, 0,01, 168, giá trị sai, slot tương lai và legacy conflict. Đối chiếu `0,1 + 0,201 = 0,301` giờ xuyên Project, từ chối khai báo 0,30, lưu 0,31 và còn đúng 0,009. Rollover giữ Allocation. Chrome hiển thị lý do khi HR giảm dưới giờ đã Apply. |
| AT-009-07 | Quan sát InnoDB lock wait trên cùng Employee. HR trước trả 200, Apply trả `INSUFFICIENT_AVAILABILITY`. PM trước trả 201, HR trả `AVAILABILITY_BELOW_ALLOCATED`. Hai PM trả 201/409, Apply replay trả 200 với cùng ID. SQL ghi đúng một APPLIED result của Decision thành công. |
| AT-009-05/08 | Hai HR trả 200/`AVAILABILITY_STALE`. Rollback sau UPDATE giữ quỹ cũ. Lock timeout trả retryable sau rollback. Mất xác nhận sau commit trả unconfirmed và kết nối mới đọc đúng dữ liệu. Clock test trong NestJS thật xác nhận request chờ khóa qua tuần và đổi tuần trước commit trả 409. Nhánh COMMIT đi qua mốc vẫn trả tuần hiệu lực đã kiểm cuối. |
| AT-009-09–10 | Cả Recommendation và Optimization thấy Skill/quỹ mới từ HR. What-if đọc lại quỹ. Decision stale và Apply stale trả 409. Chrome thấy Apply stale, mô phỏng và ACCEPT lại rồi Apply thành công. |
| AT-009-11–12 | REJECT, ACCEPT chưa Apply và Apply thất bại không tạo Allocation. DEV gắn với Employee đọc đúng một dòng, DEV thứ hai có 0 dòng. Sau rollover, allocated lịch sử còn, declared/remaining null. Kiểm 401/403, Origin, identity tự khai, quyền PM ngoài Project và profile 002. |
| AT-009-13 | Chrome HR → PM Risk/Recommendation/Optimization → What-if → Decision/Apply → HR/DEV và reload. HR và DEV đối chiếu 11 giờ khai báo, 2 giờ phân bổ, 9 giờ còn lại. 10 ảnh ở 1366×768 và 390×844 qua kiểm chiều rộng. |
| AT-009-14 | P1 deferred. |

Kết quả HTTP và SQL được lưu ở `.local/mvp009/gate3-mxa0lugh/evidence/mariadb/result.json`.
Kịch bản Chrome, kết quả và ảnh nằm ở `.local/mvp009/gate3-mxa0lugh/evidence/chrome/`.
Hai lượt kiểm dùng các schema `rms_ai_showcase_008_009_73b7fa91bd11`
và `rms_ai_showcase_008_009_2547cfd862f5`.
Ứng viên còn chờ Technical Lead Final Review về chính sách rollover,
quyền chiếu tên Project/Skill, trạng thái stale/replay và diff phát hành.

## Milestone 008 — Kiểm chứng UI/UX

Bằng chứng Revision V3 được lưu riêng, với Chrome trên cùng cấu trúc fixture showcase giữa bản trước và sau. [Môi trường và kết quả V3](../specs/008-professional-ui-ux/visual-revision-v3.md).

V4 đạt 326/326, xác minh Chrome trên schema showcase riêng và xuất 15 ảnh 1366×768. [Kiểm chứng V4](../specs/008-professional-ui-ux/visual-refinement-v4.md).

Codex chạy regression, build/lint, SHA-256 và Chrome trên MariaDB cô lập. Bộ bằng chứng đối chiếu BEFORE/AFTER, kiểm bàn phím và kích thước màn hình, theo dõi request khi đổi tab, kiểm phân quyền và đối chiếu What-if/Decision/Apply với SQL. [Kết quả và giới hạn](../specs/008-professional-ui-ux/verification.md).

## Milestone 007 — Kiểm chứng Gate 3

### Phase A — Bốn P0

Trên bản giải nén từ baseline cộng diff 007, Windows x64 cài
`npm ci --engine-strict` bằng Node 24.22.3/npm 11.11.0 và Python 3.12 trong
venv mới. Backend và Frontend build được, pip check đạt. Lượt chạy cài npm
từ cache và cài Python từ requirements; NestJS, FastAPI và Vite chạy bằng
các entry point thật. MariaDB 10.4.32 dùng user có quyền riêng trên schema
`rms_ai_demo_007_90183051` và áp dụng 8 migration từ rỗng.

- Seed trả `created` cho 4 account, 4 Project/Sprint/Task, 2 Employee,
  3 Skill và 2 link. Lần chạy lại, kể cả sau Apply, trả `unchanged`.
  Gọi sai đích bị từ chối. Trigger kiểm thử trên schema cô lập gây lỗi
  INSERT Task, snapshot xác nhận 7 bảng fixture vẫn rỗng sau rollback.
- Chrome 158 kiểm PM vào danh sách thật, chuyển Project, back/forward và reload.
  Prototype phát 0 request nghiệp vụ và giữ nguyên fingerprint 5 bảng.
- Trên cùng Project, Recommendation rồi What-if/REJECT giữ quỹ.
  Optimization → What-if → ACCEPT → Apply ghi đúng một Allocation.
  Apply cho REJECT trả 409. Replay trả 200, lịch sử giữ sau reload.
  HR thấy 20 giờ khai báo, 2 đã dùng, 18 còn lại. DEV xem hồ sơ/Skill và
  thấy thông báo chưa có Work context.
- Chrome kiểm query Project trái quyền, các trạng thái Risk thiếu hạn/cửa sổ
  rỗng và recovery sau dừng FastAPI thật. Ảnh và log `phase-a.json` lưu
  trong `.local/mvp007/`. Điểm số và XAI được tính từ FastAPI và so với UI.

[Ma trận AT](../specs/007-mvp-finalization/plan.md#ma-trận-fr-ac-và-kiểm-thử) · [Runbook](../specs/007-mvp-finalization/quickstart.md).

### Phase B — Hai P1

- **007-05** Gom hai nút History thành một nhóm trên Project. Chrome xác
  nhận hai `aria-controls` trỏ đúng vùng mở, tab/role hiện hành giữ nguyên.
  Ở 390 px, chiều rộng trang đo được 375 px. Ảnh desktop và mobile lưu trong
  `.local/mvp007/11-pm-history-after-reload.png` và
  `.local/mvp007/11b-pm-history-mobile.png`.
- **007-06** Ghi phiên bản package từ Phase A. Cài venv Phase C từ nguyên
  requirements với constraints `pip freeze` của Phase A để tái lập, rồi chạy
  pip check, 15 AI unit và ca scored thật. Không chỉnh lockfile hoặc requirements.

### Phase C — Ứng viên cuối

Windows x64, bản giải nén baseline với các tệp ứng viên 007 được chồng vào
trước khi cài. Node 24.22.3/npm 11.11.0, Python 3.12.9,
FastAPI 0.165.1, Uvicorn 0.55.0, scikit-learn 1.8.0.
Chrome 158 và MariaDB 10.4.32. Schema mới `rms_ai_demo_007_8a00d09c`,
8 migration, tài khoản DB giới hạn riêng schema. D = 2026-12-04, tuần
= 2026-11-30 theo giờ Việt Nam. Lượt chạy có 64 API response trên Chrome,
18 lượt HTTP trực tiếp và 5 lượt gọi FastAPI.

| Phạm vi | Kết quả |
| --- | --- |
| Backend unit, HTTP E2E | 191 → **196** unit, **52** HTTP E2E giữ nguyên số ca. Suite E2E có test doubles. |
| Frontend, AI | 53 → **54** Frontend, **15** AI giữ nguyên số ca. Python unittest kiểm model và XAI từ artifact. |
| Tổng | 311 baseline → **317/317**, gồm 5 ca seed và 1 ca điều hướng thêm mới. Build hai ứng dụng đạt trên bản sao riêng. Lint script chuẩn đạt ở workspace có nội dung code khớp ứng viên; bản sao nằm dưới `.local` chịu ignore của repository ngoài. |
| Auth/RBAC thật | PM khác, HR, DEV với Project ngoài quyền và Origin sai trả 403. Phiên hết hạn/logout trả 401. DEV yêu cầu hồ sơ qua tham số Employee ID trả 400. |
| DB và replay | Project/Task giữ nguyên counts và SHA qua lúc đọc/chấm/mô phỏng và Apply. 2 Decision (ACCEPT, REJECT), đúng 1 Allocation và 2 Application Result (thành công, lần thử Apply trái REJECT). Replay Apply 200 với cùng ID. Seed lại sau Apply trả `unchanged`. |
| Browser và AI thật | Prototype 0 request nghiệp vụ và 5 bảng đo không đổi. Cùng Project chấm Risk/XAI, kiểm Recommendation/Optimization, What-if, ACCEPT/REJECT, Apply/reload. Kết quả ca D+7 là probability 0.2637220822888594 và logit -1.0267118229935226. Hai trạng thái không chấm, FastAPI dừng/restart, stale sau Apply và double-submit đều được kiểm. |
| Role sau Apply | HR đọc số giờ khai báo/đã áp dụng/còn lại lần lượt 20/2/18. DEV chỉ đọc hồ sơ và Skills, Work context chưa có. |
| Model và kiểm tra tĩnh | Bộ model, schema và metric giữ nguyên SHA-256. Chạy diff/whitespace, đối chiếu link và tệp ngoài Git. [Ba checksum](../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu). |

Log `.local/mvp007/phase-c.json` và 17 ảnh trong cùng thư mục. Bốn P0 và
hai P1 đạt, P2 hoãn. [Checklist](../specs/007-mvp-finalization/checklists/acceptance.md)
· [Kịch bản demo](../specs/007-mvp-finalization/demo-rehearsal.md).
**GATE 3 PASS — FULL SCOPE**, chờ Technical Lead Final Review.

## 1. Mục tiêu theo đề cương

Sử dụng AI để hỗ trợ thiết kế ca kiểm thử, kiểm thử đơn vị, kiểm thử tích hợp,
kiểm thử hệ thống và tự động hóa kiểm thử, đồng thời kiểm tra lại test do AI đề xuất.

## 2. RMS-AI áp dụng chương này như thế nào

Backend có hạ tầng Vitest, unit test và e2e. Frontend có regression cho Task.
Dịch vụ AI có unittest cho baseline dự báo trễ hạn.

## 3. Tài liệu hiện có

- [Các tập lệnh kiểm thử Backend](../backend/package.json)
- [Cấu hình unit test Vitest](../backend/vitest.config.ts)
- [Cấu hình e2e test Vitest](../backend/vitest.config.e2e.ts)
- [E2e test của ứng dụng](../backend/test/app.e2e-spec.ts)
- [Unit test của project service](../backend/src/projects/projects.service.spec.ts)
- [Unit test của employee skill service](../backend/src/employee-skills/employee-skills.service.spec.ts)
- [Các tập lệnh Frontend hiện tại](../frontend/package.json)
- [Các dependency hiện tại của dịch vụ AI](../ai-service/requirements.txt)

## 4. Tiến độ

- [x] Có lệnh chạy unit test, coverage và e2e test cho Backend.
- [x] Có unit test cho database config và các service nền tảng hiện tại.
- [x] Có e2e smoke test cho Backend.
- [ ] Bổ sung hạ tầng kiểm thử cho Frontend.
- [x] Bổ sung bộ kiểm thử cho baseline của dịch vụ AI.
- [ ] Mở rộng kiểm thử tích hợp, kiểm thử hệ thống và tự động hóa kiểm thử toàn luồng.

## 5. Bằng chứng quy trình có AI hỗ trợ

Repository có mã nguồn test, cấu hình và tập lệnh để kiểm tra xác nhận. Chưa tập
trung prompt sinh test, hoạt động rà soát ca kiểm thử của con người hoặc báo cáo
chạy test vào chapter này; tài liệu này không tuyên bố kết quả PASS lịch sử.

## 6. Việc tiếp theo

### Kiểm chứng thực tế luồng PM tạo dự án (2026-11-17)

AI chạy kiểm tra và sửa cấu hình local theo yêu cầu; database kiểm thử riêng
`rms_ai_pm_dev` trên MySQL có sẵn, hai migration thực thi thành công.
Không dùng kết quả mock-e2e làm bằng chứng persistence.

| Kiểm tra đã chạy | Kết quả / bằng chứng |
| --- | --- |
| Frontend build/lint; Backend build/lint | PASS |
| Backend unit | PASS: 36/36, `npm test -- --maxWorkers=1`; lần đầu chạy song song timeout một hook, chạy lại tuần tự đạt |
| Backend e2e dùng mock | PASS: 5/5; kiểm tra lại sau thay đổi cấu hình |
| UI danh sách rỗng | PASS: hiện “Chưa có dự án” trước khi tạo |
| UI tạo và tải lại trang | PASS: `PM-E2E-20261117-1938` vẫn hiện sau reload |
| GET API đối chiếu MySQL | PASS: cùng ID `5cab765c-fcce-4577-a5a8-e861ae69ca85`; HTTP 200 và đúng một bản ghi |
| Tên trống | PASS: UI chặn; POST tên chỉ gồm khoảng trắng trả HTTP 400 |
| Submit lặp | PASS: double-click tạo `PM-DOUBLE-20261117-1940`; form disabled khi gửi; MySQL có đúng một bản ghi |
| API ngừng hoạt động | PASS: tạm dừng Backend; GET và POST đều hiện lỗi, giữ tên nhập, không báo tạo thành công |
| Retry khi API hồi phục | PASS: khởi động lại Backend, bấm “Thử lại”, danh sách thật xuất hiện |
| Ranh giới risk | PASS: danh sách dự án thật chỉ ghi chưa có đánh giá, không có nút dẫn vào risk mock |

Đã quan sát giao diện bằng trình duyệt tích hợp và screenshot; đây là kiểm thử
thủ công có công cụ hỗ trợ, chưa có bộ regression tự động cho Frontend.
Dữ liệu kiểm thử được giữ lại. Backend/Frontend được để chạy local để người dùng
review; Auth/RBAC, tải lớn và triển khai production chưa kiểm thử trong tác vụ này.

### Kiểm chứng thực tế luồng PM mở dự án → Sprint → Task (2026-11-17)

Kiểm thử tự động trên trình duyệt thật (browser subagent) kết hợp đối chiếu
trực tiếp API NestJS và database MySQL `rms_ai_pm_dev`.

| Kiểm tra đã chạy | Kết quả / bằng chứng |
| --- | --- |
| Frontend build/lint | PASS: `oxlint` 0 lỗi 0 cảnh báo; `tsc -b && vite build` 33 modules thành công |
| Backend build/lint/test | PASS: 36/36 unit test, 5/5 e2e test, NestJS build sạch |
| Mở dự án thật bằng ID | PASS: Click "Mở dự án" chuyển URL `#project/685511c0-2ede-48c0-976e-54dac5040b5e`, tiêu đề h1 hiển thị đúng "Dự án Thử Nghiệm PM 20261117" |
| Validation tên Sprint trống | PASS: Bấm "Tạo sprint" khi ô trống hiển thị lỗi `Tên Sprint không được để trống.` |
| Tạo Sprint 1 | PASS: Tạo `Sprint 1 - Khởi động` (ID: `1b903123-6b45-4e21-8199-17f130aa0777`), hiện form task và trạng thái `Chưa có task trong sprint này.` |
| Validation tiêu đề Task trống | PASS: Bấm "Thêm task" khi ô trống hiển thị lỗi `Tiêu đề Task không được để trống.` |
| Tạo Task vào Sprint 1 | PASS: Thêm `Task 1.1 - Thiết lập môi trường` (ID: `894e38d6-624e-4e4a-a549-25e0748bd9a7`) hiển thị đúng trong Sprint 1 |
| Tạo Sprint 2 & Task 2.1 | PASS: Tạo `Sprint 2 - Phát triển` và thêm `Task 2.1 - Lập trình giao diện` (ID: `abfc6cb7-c8bd-4f04-83de-f7d3c4e77834`) |
| Không lẫn lộn giữa Sprint | PASS: Sprint 1 chỉ chứa Task 1.1; Sprint 2 chỉ chứa Task 2.1 |
| Tải lại trang (Reload URL) | PASS: Tải lại URL `#project/685511c0-2ede-48c0-976e-54dac5040b5e` vẫn mở đúng dự án, giữ nguyên 2 sprint và 2 task |
| Điều hướng quay lại | PASS: Nút "← Quay lại" đưa về danh sách `#projects` chính xác |
| Đối chiếu API & MySQL | PASS: Query MySQL và gọi GET API trả về khớp chính xác các ID, projectId, sprintId và title |

### Kiểm chứng thực tế cập nhật trạng thái Task (2026-11-17)

Kiểm thử trên database `rms_ai_pm_dev`, API NestJS và trình duyệt thật (browser subagent):

| Kiểm tra đã chạy | Kết quả / bằng chứng |
| --- | --- |
| Migration database | PASS: Migration `AddStatusToTasks1791130000000` chạy thành công; các task cũ được gán `TODO` |
| Backend unit & e2e test | PASS: 41/41 unit test (`tasks.service.spec.ts` 9 tests), 5/5 e2e test |
| Backend validation lỗi status | PASS: `PATCH` với `{ status: "INVALID" }` trả về HTTP 400 Bad Request |
| Backend validation lỗi UUID | PASS: `PATCH` với task ID không phải UUID trả về HTTP 400 Bad Request |
| Backend validation task không tồn tại | PASS: `PATCH` với UUID ngẫu nhiên không tồn tại trả về HTTP 404 Not Found |
| Đổi trạng thái trên UI | PASS: Task 1.1 đổi sang "Đang làm" (IN_PROGRESS) và "Hoàn thành" (DONE); hiển thị tiếng Việt chính xác |
| Chống thao tác lặp | PASS: Dropdown chuyển `disabled` kèm trạng thái "Đang lưu..." khi đang gửi request |
| Độc lập giữa các task | PASS: Task 1.1 đổi trạng thái nhưng Task 2.1 ở Sprint 2 vẫn giữ nguyên "Chưa làm" |
| Bền vững sau reload | PASS: Reload URL `#project/:id` giữ nguyên Task 1.1 là "Hoàn thành" và Task 2.1 là "Bị chặn" |
| Đối chiếu MySQL & API | PASS: Query MySQL và GET API trả về đúng `status`: Task 1.1 là `DONE`, Task 2.1 là `BLOCKED` |
| Mục chưa kiểm chứng | Chưa có bộ regression tự động riêng cho Frontend; chưa kiểm thử Auth/RBAC thật |

### Regression race GET/PATCH và ràng buộc Sprint–Task (2026-11-17)

- Frontend có test cô lập cố ý trì hoãn GET đến sau khi PATCH thành công, xác nhận
  response cũ không đổi trạng thái mới; test riêng xác nhận GET bị chặn khi PATCH
  đang chạy. Đây là regression test cho guard, chưa thay thế kiểm thử component/UI.
- Backend có unit test và e2e test xác nhận task thuộc sprint khác trả HTTP 404,
  không gọi lưu và dữ liệu task gốc giữ nguyên. E2e dùng repository in-memory,
  không sửa dữ liệu MySQL dev.
- PASS: Frontend race test 2/2, build và lint; Backend unit 40/40, e2e 6/6,
  build và lint; `git diff --check` không có lỗi whitespace.
- PASS trên trình duyệt thật: proxy tạm giữ response PATCH 5 giây; select và nút
  `Tải lại task` đều bị khóa, hiện `Đang lưu...`, sau response thì mở lại.
  Task dev được trả về trạng thái ban đầu `IN_PROGRESS`; không tạo/xóa dữ liệu.
- Chưa có component test tự động cho toàn bộ `ProjectDetailView`; test GET trả
  muộn hiện kiểm chứng trực tiếp guard dùng trong component, còn browser test
  kiểm chứng trạng thái khóa reload khi PATCH bị trì hoãn.

### Regression tổng hợp tiến độ Sprint (2026-11-17)

- Test Frontend kiểm tra phép đếm `DONE`/`BLOCKED`, tỷ lệ phần trăm làm tròn,
  Sprint rỗng và tính lại ngay sau khi áp dụng trạng thái PATCH đã xác nhận.
- Test riêng xác nhận khi cập nhật lỗi và mảng task xác nhận không đổi thì số liệu
  tiến độ cũng không đổi. Hàm tổng hợp dùng đúng state `tasks` của component,
  không mock thêm API đếm.
- PASS: `npm test` 6/6 (gồm race 2/2 và tiến độ 4/4), Frontend build/lint sạch,
  `git diff --check` sạch.
- PASS browser/MySQL: số tổng/`DONE`/`BLOCKED` khớp task hiển thị; đổi Task 1.1
  `IN_PROGRESS → BLOCKED → DONE` cập nhật lần lượt 0% và 100%, reload vẫn giữ
  `DONE`. Sau kiểm tra task được trả về `IN_PROGRESS`; sprint rỗng
  `Sprint Browser Empty 20261117-2119` hiển thị `Chưa có công việc` cả sau reload.

### Kiểm chứng milestone kế hoạch Task (2026-11-18)

- PASS migration `AddTaskPlanningFields1791220000000` trên MySQL dev
  `rms_ai_pm_dev`: schema có `DATE NULL`/`DOUBLE NULL`; 2 Task cũ vẫn null.
- PASS tự động: Backend 42/42 unit, 6/6 e2e, build/lint; Frontend 10/10 test,
  build 36 modules và lint. Test bao phủ tạo/đọc/sửa/xóa optional, PATCH giữ
  field bỏ qua, validation, status null và sai Sprint.
- PASS API thật: ngày không tồn tại, giờ 0/vô hạn và status null trả 400; sai
  Sprint trả 404. PATCH riêng `estimatedHours` giữ `dueDate`/status; gửi null xóa
  rồi khôi phục thành công.
- PASS browser tại `http://127.0.0.1:5180/#project/685511c0-2ede-48c0-976e-54dac5040b5e`:
  double-click chỉ tạo 1 Task, sửa thành hạn `2026-12-20`, `8.25` giờ, đổi DONE
  cập nhật tiến độ 100%; reload giữ nguyên. UI vẫn đọc được 2 Task cũ với placeholder
  nullable và status trước đó.
- PASS đối chiếu API/MySQL cùng ID `e6079e74-fb4a-4d83-92c0-bfd10361cd65`,
  `DONE`, `2026-12-20`, `8.25`. Đây là PROPOSED DEMO; `estimatedHours` chỉ là
  khối lượng Task, chưa phải workload nhân viên do chưa có assignee/allocation.

### Kiểm chứng HR đọc nguồn lực theo tuần (2026-11-18)

- PASS Backend 44/44 unit, 8/8 e2e với repository in-memory, build và lint.
  Test kiểm tra mốc đổi tuần theo giờ Việt Nam, tuần qua năm mới, danh sách
  rỗng và API trả riêng 0 giờ, chưa khai báo, khác tuần. PASS Frontend 10/10
  regression, build và lint.
- PASS MySQL dev `rms_ai_pm_dev`. Migration
  `AddEmployeeAvailability1791230000000` đã áp dụng. Seed lần một chèn 5 nhân sự,
  3 kỹ năng và 7 liên kết. Lần hai chèn 0 ở cả ba nhóm.
- PASS browser tại `http://127.0.0.1:5181/` → HR → Nhân sự. Khi Backend chưa chạy,
  UI hiện lỗi. Sau khi khởi động Backend, nút “Thử lại” tải được tuần 16–22/11/2026.
  Màn Kỹ năng hiển thị danh mục từ API.
- PASS đối chiếu browser, API và MySQL. An Mây (ID
  `2e0f7db7-c2cb-412c-8acf-000000000001`) có MySQL, TypeScript và 12,5 giờ.
  Bình Sương cùng kỹ năng TypeScript có 4 giờ, Chi Nắng có 0 giờ, Dương Gió
  chưa khai báo, Giang Mưa có dữ liệu tuần bắt đầu 09/11/2026.

### Kiểm chứng baseline AI dự báo trễ hạn Task (2026-11-18)

- PASS training seed 42. Sinh 600 dự án và 2.400 snapshot, còn 1.734 mẫu có thể
  chấm điểm từ 579 dự án (61,25% nhãn dương). Train 434 dự án/1.310 mẫu, test
  145 dự án/424 mẫu (62,03% dương), các `projectId` tách biệt.
- Logistic Regression đạt precision/recall/F1 lớp dương 0,815/0,787/0,801,
  ma trận `[[114,47],[56,207]]`. Baseline luôn đoán lớp phổ biến (1) đạt
  0,620/1,000/0,766, ma trận `[[0,161],[0,263]]`. Kết quả chỉ phản ánh dữ liệu
  giả lập. [Báo cáo metric đầy đủ](../ai-service/artifacts/metrics.json)
- PASS 9/9 unittest, compileall và HTTP thật. Với D=2026-11-18, ca biên chỉ nhận
  Task mở đến hạn 25/11 trong nhóm D−1/D/D+7/D+8, trả xác suất 0,263722 và phiên bản
  `synthetic-logreg-v1`. Ca thiếu deadline và ca không Task trong cửa sổ trả
  trạng thái riêng. Trường kết quả tương lai bị từ chối với HTTP 422.
  [Lệnh tái lập](../ai-service/README.md)

### Kiểm chứng luồng đánh giá rủi ro PM (2026-11-18)

- PASS Backend 55/55 unit, 9/9 e2e, build/lint. Test xác nhận Task từ nhiều
  Sprint của đúng dự án, dự án không tồn tại, ngày Việt Nam tại giờ chuyển ngày,
  deadline thiếu, cửa sổ rỗng, timeout và lỗi schema/phản hồi FastAPI.
- PASS Frontend 10/10 regression, build/lint. Browser kiểm thử PM mở dự án →
  “Đánh giá rủi ro”, rồi đổi dự án. Kết quả cũ biến mất khi chuyển dự án.
- PASS browser → Vite :5182 → NestJS :3102 → `rms_ai_pm_dev`/FastAPI :8002.
  Dự án dev `954af1bc-c37c-44cf-8082-53e344c479e5` có Task `TODO` hạn
  2026-11-21. Ngày đánh giá 2026-11-18. UI 55,84% khớp với FastAPI
  0,5584309749011264 trên cùng input MySQL, model `synthetic-logreg-v1`.
- PASS hai dự án dev riêng cho deadline null và hạn 2026-11-26 (D+8).
  Dừng FastAPI, UI hiện lỗi và nút thử lại. Khởi động lại rồi bấm thử lại
  trên cùng màn hình cho kết quả 55,84%.

### Kiểm chứng đề xuất nhân sự PM (2026-11-19)

- PASS Backend 55 unit và 11 e2e, Frontend 10 test. Build và lint hai phía đạt.
  E2e kiểm tra đủ/thiếu giờ, loại 0 giờ, chưa khai báo, sai tuần, sai kỹ năng,
  hòa theo tên rồi ID, danh sách rỗng, tiêu chí không hợp lệ và tài nguyên 404.
- PASS trình duyệt → Vite :5173 → NestJS :3000 → MariaDB/MySQL
  `rms_ai_pm_dev`. PM mở dự án `685511c0-2ede-48c0-976e-54dac5040b5e` rồi
  chọn TypeScript, tuần `2026-11-16`, 8 giờ. An Mây (còn 12,5 giờ) đứng đầu
  với 8/8 giờ và Bình Sương (còn 4 giờ) đứng thứ hai với 4/8 giờ.
- PASS xóa kết quả khi đổi tiêu chí hoặc dự án, hiển thị danh sách rỗng và
  phục hồi qua **Thử lại** sau khi khởi động lại NestJS. Đã thử thêm ở 390×844.
- PASS phản hồi đến muộn. Giữ phản hồi của yêu cầu 8 giờ, đổi tiêu chí sang
  6 giờ và nhận kết quả mới. Sau khi thả phản hồi cũ, UI vẫn hiển thị kết quả
  6/6 của An Mây và 4/6 của Bình Sương.
- Truy vấn SQL trước/sau cho cả 5 hồ sơ seed trả cùng tuần và số giờ trống.
  Đề xuất chỉ đọc theo quy tắc PROPOSED DEMO.

Lập chiến lược kiểm thử dựa trên Acceptance Criteria, xác định ưu tiên cho
Frontend, Backend và dịch vụ AI trước khi bổ sung test mới trong tác vụ riêng.

### Kiểm chứng What-if 001 (2026-11-25)

Gate 2 phê duyệt lát cắt **PROPOSED DEMO**. AI thực hiện kiểm thử theo
[ma trận FR/AT/SC](../specs/001-what-if-simulation/plan.md#ma-trận-kiểm-thử)
và đối chiếu bằng [quickstart](../specs/001-what-if-simulation/quickstart.md).

| Lớp bằng chứng | Kết quả |
| --- | --- |
| Backend unit | `npm test` **83/83 đạt**, gồm HMAC, phân loại lỗi nguồn, tính BigInt với số thập phân/số mũ và giới hạn giờ. |
| Backend HTTP E2E với test double | `npm run test:e2e` **16/16 đạt**. Luồng đề xuất cũ có 11 test ở baseline. Suite mới lấy proof thật từ response đề xuất, kiểm tra DTO, thay đổi nguồn 8/12,5 → 4, null/0/khác tuần, retry và không gọi save. |
| Frontend unit | `npm test` **25/25 đạt**. Suite mới có 15 test, dùng deferred promises cho chuyển ngữ cảnh, sửa rồi quay lại, retry, success/error/finally đến muộn và snapshot không khớp. |
| Build/lint | `npm run build` và `npm run lint` đều đạt cho cả Backend lẫn Frontend. |
| Browser runtime và HTTP thật | Vite :5191 → NestJS :3191 → `rms_ai_pm_dev`. TypeScript, tuần `2026-11-16`, nhu cầu 8 giờ. An Mây cho kết quả hỗ trợ/thiếu/trống **8/0/4,5**, **9/0/3,5** và **0,1/7,9/12,4**. Bình Sương cho **4/4/0**. Ca nhập 13 giờ bị chặn và giữ đầu vào. Đổi đầu vào ẩn tác động cũ. Luồng PM thật kết thúc ở ba chỉ báo. Luồng mock vẫn mở được Quyết định. Kiểm tra desktop 1280×900 và viewport đặt 390×844. Chiều rộng nội dung và viewport trên màn hẹp đều là 375 px, không cuộn ngang. HTTP qua proxy trả 200 và echo run ID đúng. |
| Browser có can thiệp network | Vite :5192 → proxy kiểm thử :3192 → NestJS :3191. Chèn một HTTP 503, UI giữ 2,25 giờ và cho thử lại. Lượt retry trả **2,25/5,75/10,25**. Trì hoãn phản hồi 3,25 giờ, đổi thành 4 giờ và chạy B; B giữ **4/4/8,5**. Rời dự án trong một lượt đang chờ rồi mở dự án khác; màn mới không có kết quả cũ. Các ca success/error/finally đảo thứ tự đầy đủ nằm ở unit Frontend. |
| SQL before/after | SELECT cùng 1 Project, 5 Employee, 7 EmployeeSkill và 3 Skill đã sắp xếp theo khóa. SHA-256 của tập kết quả trước/sau đều là `186548f417e67d7cda0faeffc6daf6c4adf03e1d7a4c4a0bb02b9b326c648621`. Không reset, seed, migration hoặc sửa fixture dev. |

AT-01/02 và một ca AT-04 chạy trên browser với MariaDB dev. AT-03 có trạng
thái thiếu giờ đúng tuần trên browser và cả ba outcome trong HTTP test double.
AT-06 và AT-08/09 có kiểm tra trình duyệt, với can thiệp riêng nêu trên.
Các ca null/0/khác tuần sau khi đã phát proof (AT-05) và thay đổi giờ thật
giữa hai lượt (AT-07) được kiểm chứng bằng test double. Tạo lại các ca đó
trên MariaDB dev cần ghi vào fixture, nên không chạy trên nguồn dev hiện có.
SC-004 áp dụng cho dữ liệu được đối chiếu trước/sau. Chưa nghiệm thu
`ProjectAllocation` vận hành.

Final code review bổ sung hai ca timeout cho Frontend, đưa kết quả
`npm test` lên **27/27 đạt**. Hai ca dùng đồng hồ giả để kiểm tra request
treo, body treo và retry sau timeout. Minh chứng trình duyệt/MariaDB ở trên
được ghi trước thay đổi giới hạn chờ.

### Smoke browser sau Gate 3 (2026-11-25)

- Chrome → Vite :5191 → proxy kiểm thử :3192 → NestJS :3191 → MariaDB
  dev `rms_ai_pm_dev`. Dùng TypeScript, tuần `2026-11-16`, nhu cầu 8 giờ
  và ứng viên [Demo HR] An Mây. HTTP 200 trả **8/0/4,5** giờ
  hỗ trợ/thiếu/trống giả định.
- Proxy giữ phản hồi HTTP 200 của lượt 2,25 giờ trong 19 giây. UI báo lỗi sau khi hết
  thời gian chờ (**10,033 giây**), giữ 2,25 giờ và bật **Thử lại mô
  phỏng**. Lượt thử lại có run ID mới, nhận HTTP 200 và hiện
  **2,25/5,75/10,25**. Lượt kế tiếp với 4 giờ hiện **4/4/8,5**. Khi
  proxy thả phản hồi cũ, kết nối của lượt cũ đã đóng và kết quả mới vẫn
  hiển thị. Chỉ lượt kiểm tra timeout có độ trễ chèn ở proxy.
- Chỉ dùng SELECT để chụp toàn bộ 8 Project, 5 Employee, 7 EmployeeSkill
  và 3 Skill, sắp xếp theo khóa. SHA-256 trước và sau trùng nhau
  (`3610d8f77c9fcdbf8f263ec5970a35ad81d3988960c6e7ac710ca13003bb6f29`).
  Không chạy migration, seed hoặc chỉnh dữ liệu dev.

### Kiểm chứng Authentication & RBAC 002 (2026-11-26)

Baseline `75404caf` chạy trước triển khai: 83 Backend unit, 16 HTTP E2E
với test double, 27 Frontend unit. Sau deploy thử 002 theo thiết kế Gate 2
đã duyệt, AI đối chiếu lại cùng các ca và chạy thêm nhóm Auth. Cách chạy và
truy vết FR/AC/AT/SC nằm trong [quickstart](../specs/002-auth-rbac/quickstart.md)
và [ma trận kiểm thử](../specs/002-auth-rbac/plan.md#ma-trận-kiểm-thử).

| Lớp | Kết quả thực tế |
| --- | --- |
| Backend unit | `npm test` **96/96**, gồm 83 baseline. Dùng KDF thật trong unit hash, clock/test double cho limiter và điều phối race. |
| Backend HTTP E2E | `npm run test:e2e` **27/27**, gồm 16 baseline. NestJS chạy guard và ValidationPipe thật với repository/DataSource double. |
| Frontend unit | `npm test` **34/34**, gồm 27 baseline. What-if giữ timeout/abort, retry và trạng thái phản hồi cũ. |
| FastAPI unit | `.venv/Scripts/python.exe -m unittest discover -v` **10/10**, gồm 9 baseline. Dùng model đã lưu, kiểm khóa thiếu/sai/lặp, không huấn luyện. |
| Build và lint | `npm run build`, `npm run lint` đạt ở Backend và Frontend. |
| HTTP runtime | Vite `:5192` → NestJS `:3192` → MariaDB `:33306`, Risk qua FastAPI `:8009`. **73 lượt**, đủ **25/25** route NestJS với ca được phép và ca âm theo phạm vi. Hai PM, HR, hai DEV và các tài khoản vận hành là fixture riêng. |
| Chrome runtime | Chrome 158, desktop 1280×900 và viewport 390×844. PM reload deep link rồi chạy Risk → Recommendation → What-if. HR đọc Employee/Skill thật trên clone. Hai DEV thấy đúng hồ sơ của mình và trạng thái thiếu ngữ cảnh. Logout về Login, lỗi mạng che workspace và retry thành công. Phiên thử hết hạn trong DB bị từ chối khi reload. Không cuộn ngang ở các viewport đã đo. |

| AT, tương ứng AC cùng số | Bằng chứng |
| --- | --- |
| AT-01 | HTTP và Chrome đăng nhập/reload cả ba role, danh tính lấy từ Backend. |
| AT-02 | Unit và HTTP kiểm sai thông tin, email chưa có/Account disable cùng 401. Runtime kiểm hoa/thường chung quota và 429 có `Retry-After`. Unit kiểm quota địa chỉ, trần KDF và cửa sổ thời gian. |
| AT-03 | HTTP test double kiểm cookie thiếu, trùng, hết hạn và kho phiên lỗi 503. Runtime HTTP và Chrome xác nhận phiên thử hết hạn trước khi reload. Frontend unit kiểm phản hồi phiên cũ. |
| AT-04 | HTTP kiểm logout chỉ thu hồi một phiên và cookie `Max-Age=0`. Chrome kiểm logout, mất mạng, workspace ẩn và thử lại. |
| AT-05 | Runtime hai PM thấy Project được cấp. PM tạo Project được gán quyền, tạo/đọc Sprint và tạo/đọc/sửa Task trên Project của mình. |
| AT-06 | Runtime Risk trả `scored`. Recommendation và What-if trả giờ hỗ trợ/thiếu/trống **4/4/8,5** với fixture 8 giờ. HTTP baseline giữ lỗi `404 INVALID_SCENARIO` đúng contract. |
| AT-07 | HTTP runtime từ chối Project/Sprint/Task của PM B và Project chưa gán khi PM A truy cập. Proof thật cấp cho B vẫn bị từ chối với A. HTTP test double kiểm không đọc/ghi Task sau khi từ chối. |
| AT-08 | Chrome xác thực trước khi mount, reload đúng workspace và deep link PM. 403 giữ phiên. HR/DEV mở hash PM vẫn vào workspace của mình. |
| AT-09 | HR đọc danh bạ, kỹ năng và availability trên clone. Các API tạo Employee/Skill và gán hoạt động. HTTP baseline giữ 0 giờ, thiếu dữ liệu và khác tuần. |
| AT-10 | HTTP role khác bị từ chối ở dữ liệu HR ngoài quyền, HR bị từ chối nghiệp vụ PM. Danh mục Skill của PM vẫn tải được. |
| AT-11 | Hai DEV có hai hồ sơ/Skills riêng. Chrome hiển thị thiếu Công việc vì chưa có nguồn giao việc. |
| AT-12 | Runtime từ chối ID Employee khác, query tự khai và yêu cầu Project từ DEV. Header role/Employee tự khai không thay đổi danh tính. |
| AT-13 | FastAPI trực tiếp thiếu khóa trả 401, Risk qua Backend thành công. Backend unit kiểm không theo redirect và giữ phân loại lỗi upstream. |
| AT-14 | Unit kiểm cạnh tranh login/reset và login/disable. MariaDB clone xác nhận cả hai race khi tạm dừng login sau KDF, hai phiên trước reset bị thu hồi, Account disable không tạo phiên mới. Clone từ chối trùng Employee. |
| AT-15 | Diễn tập backup/restore, DDL cộng thêm, gián đoạn và retry, mapping đúng/lặp/xung đột, đối chiếu sáu bảng và bảo toàn 126 hồi quy. |
| AT-16 | Runtime Origin sai/thiếu không tạo phiên, không logout và không ghi Project. HTTP E2E kiểm serialize cookie HTTPS `Secure`, host-only và `HttpOnly`. Chrome runtime dùng mode loopback. |

**Migration.** MariaDB 10.4.32 chạy trên instance cô lập `127.0.0.1:33306`.
Restore cùng backup từ bản sao của schema dev vào `rms_ai_auth002_clone`
và `rms_ai_auth002_recovery`. `SELECT DATABASE()` trước từng lượt. FK
được đối chiếu với ID `varchar(36)`, `utf8mb4_general_ci`, InnoDB.
Migration `1791240000000` chạy sau `1791230000000` với `--transaction each`.
Ca phục hồi ngắt sau DDL `user_accounts` rồi chạy lại, xác minh index/FK và
không có Project tự gán. Snapshot các cột cũ khớp 6/6 trên cả hai clone
với số hàng Project/Sprint/Task/Employee/Skill/EmployeeSkill lần lượt
**8/8/10/5/3/7**. SHA-256 tổng hợp
`6eaf410580b8ea021c78712d7f8af99f3085f22147d13ceeef4e2e7d593c6783`.
Snapshot Employee/Skill/EmployeeSkill trước/sau What-if đều là
`d70306e41a01c57e0679dfb1ade1dbd20452bf1a230790d9f7332a331036e5c6`.
Database dev gốc không khởi động, không migrate và không seed.

**Chi phí scrypt.** Node v24.14.1 trên máy Windows hiện tại, lấy RSS mỗi
5 ms, dùng `N=2^17,r=8,p=1`. Một lượt **587 ms**, RSS tăng khoảng **128 MiB**.
Hai lượt đồng thời **619 ms**, RSS tăng khoảng **256 MiB**. Đây là số đo
cục bộ, chưa phải benchmark dung lượng triển khai.

### Kiểm chứng PM Decision Workflow 003 (2026-11-26)

Baseline `cd9d810`. Trên Windows và Node 24.14.1, **188 test đạt**
gồm 100 Backend unit, 39 HTTP E2E dùng test double, 39 Frontend unit và
10 FastAPI unit. Bảo toàn toàn bộ 167 test baseline. Backend và Frontend
đạt build và lint. Các lần chạy sau chỉ chọn nhóm có thay đổi.
[Quickstart](../specs/003-pm-decision-workflow/quickstart.md).

| Tiêu chí | Bằng chứng đã chạy |
| --- | --- |
| AT-01–03, AT-12 | HTTP và MariaDB lưu hai lựa chọn, đúng PM và snapshot thập phân. Chrome xác nhận cả hai quyết định còn trong lịch sử sau reload. Sáu bảng nghiệp vụ giữ nguyên sau ghi. |
| AT-04, AT-11, AT-13 | Chrome giữ phản hồi sau commit để kiểm pending, timeout, retry và báo thành công sau xác nhận. Phản hồi đến muộn sau đổi Project hoặc logout bị bỏ. Hết phiên khi gửi quyết định trở về Login. Kịch bản kiểm lịch sử rỗng, lỗi và thử lại. HTTP E2E còn kiểm phân trang và thứ tự ổn định. |
| AT-05, AT-07, AT-08 | Unit và HTTP kiểm revision/runId, proof ứng viên, tham chiếu giả, UUID và snapshot/impact client. Chrome kiểm đổi số giờ làm mất nút quyết định cũ. |
| AT-06, AT-09, AT-14 | HTTP trên clone kiểm phiên hết hạn, role, ownership, Project chưa gán, Origin, giờ/tuần/Skill và lịch sử sau đổi PM. |
| AT-10, AT-15, AT-16 | HTTP trên clone kiểm hai request cùng lựa chọn (201/200) và đối nghịch (201/409). Unique MariaDB trả 1062 cho INSERT lặp. Trigger chỉ dùng trên clone tạo lỗi trước commit, rollback và retry đạt. Proxy cắt phản hồi sau commit. Sau restart và thay đổi availability, gửi lại vẫn nhận đúng ID. Đã kiểm cả khóa ký thiếu và khóa thay. |

**HTTP runtime** đạt 53 lượt trên NestJS và MariaDB 10.4.32 riêng cổng
33307. Hai clone khôi phục từ bản sao lưu dev có sẵn, nâng tới baseline 002
và thêm fixture Account/Session trước khi chụp dữ liệu. Di trú bình thường
và chạy lại khi DDL đã hoàn thành trước lúc ghi lịch sử di trú đều giữ
nguyên 8/8 bảng. Database dev gốc không được dùng trong lượt chạy này.

**AT-01–16 và SC-001–004 đạt** theo các lớp kiểm chứng trên. Chrome 158 chạy
qua Vite và Backend trên clone ở chế độ Auth local. Kịch bản mô phỏng mất
phản hồi và lỗi lịch sử ở lớp test. Backend vận hành dùng nguyên handler.

### Kiểm chứng Apply Allocation 006 (2026-11-27)

Baseline `b5c5dde`, Node 24.14.1 và Windows. Unit kiểm thập phân,
phiên bản chứng từ và trạng thái UI. HTTP E2E chạy guard/DTO thật với DB
test double. Bằng chứng khóa, DDL và giao dịch đến từ MariaDB thật.
[Quickstart](../specs/006-apply-allocation/quickstart.md).

**201/201 automated test đạt** gồm 103 Backend unit, 44 HTTP E2E,
44 Frontend và 10 FastAPI. Backend/Frontend build và lint đạt.

| Tiêu chí | Bằng chứng nghiệm thu |
| --- | --- |
| AT-01–03, AT-11–12 | HTTP và clone kiểm ACCEPT, REJECT, sai quyền, Skill mất, khai báo khác tuần, legacy kể cả v1 trình muộn, v2 bị chỉnh phiên bản, PM nhận lại Project và lỗi ghi provenance. Quyết định 003 đã lưu vẫn retry sau khi giờ thay đổi. |
| AT-04–05 | Hai PM trên hai Project cạnh tranh cùng Employee/tuần trả 201/409. Cùng decisionId trả 201/200 và cùng ID. Kiểm UNIQUE bằng DB. |
| AT-06–08 | Clone tái hiện rollback giữa hai INSERT, mất kết nối tại lệnh commit, mất phản hồi sau commit, restart, đối chiếu, replay và lịch sử. HTTP test double kiểm nhánh commit đã thành công dù không nhận được xác nhận. |
| AT-09–10 | HR thấy giờ khai báo, tổng và giờ còn lại. DEV giữ Auth 002. Recommendation và What-if khớp quỹ, Decision từ chối snapshot stale và Apply cập nhật đúng quỹ. Unit kiểm phần thập phân, số mũ, biên projection và dấu. |
| AT-13 | Chrome 1280 px và 390 px kiểm Apply, pending, chưa xác nhận, GET đối chiếu, reload, đổi Project và logout. Unit kiểm hủy phản hồi cũ theo scope và trường hợp GET bị từ chối. |
| AT-14–15 | Migration và chạy lại sau gián đoạn DDL trên hai MariaDB 10.4.32 clone giữ fingerprint 9/9 bảng đã có dữ liệu. Kiểm UNIQUE, FK, CHECK và exact round-trip. Baseline 188 test được bảo toàn. |

Runtime HTTP trên clone đạt **70 lượt**. Kịch bản dùng trigger, lỗi kết
nối và proxy chỉ trong bộ test. Database dev gốc chưa migration.
Các lớp trên bao phủ AT-01–15 và SC-001–004.

### Kiểm chứng Resource Allocation Optimization 005 (2026-12-03)

Nhánh `codex/005-resource-allocation-optimization`, baseline `9d786469`.
Lượt Final Review đạt **286/286** gồm 179 Backend unit, 50 Backend HTTP E2E,
47 Frontend và 10 AI Service. Bảo toàn cả 201 test baseline. Build và lint
Backend/Frontend đạt. [Lệnh tái lập](../specs/005-resource-allocation-optimization/quickstart.md).

| Kịch bản | Bằng chứng |
| --- | --- |
| AT-01/02 | B01–B03 và 64 ca theo seed khớp oracle cùng vector đồng hạng. B02 đạt 10 giờ, hai baseline 8 giờ. Ca giờ exact, đảo thứ tự, nhiều Skill, không ứng viên, quỹ null/0/âm và ngưỡng payload đều được kiểm. |
| AT-03/04 | Clone xác nhận không ghi dữ liệu khi optimize, kể cả timeout; hai worker CPU-bound bị dừng, GET health vẫn đáp ứng và lượt thử lại thành công. |
| AT-05 | HTTP E2E kiểm ownership thay đổi trong lượt tính, Origin và quyền trước khi đọc ứng viên. Clone kiểm PM chủ Project, PM ngoài Project, HR, DEV và dữ liệu liên Project. |
| AT-06/07 | Clone kiểm What-if mới → ACCEPT → Apply, quỹ từ Project khác, stale 003/006, mất phản hồi rồi đối chiếu GET, replay 200/201 và hai PM tranh quỹ 201/409. |

Kiểm tĩnh 31 route và 12 bảng. MariaDB 10.4.32 trên schema riêng
`rms_ai_pm005_8839eef8_clone` xác nhận 12 bảng và 100 lượt HTTP bằng kịch bản.
Chrome kiểm 1280/390 px, từ chia giờ tới What-if → ACCEPT → Apply → GET
đối chiếu → xác nhận nhu cầu và tính lại. Fixture trình duyệt trả một phản
hồi `NOT_APPLIED` trước kết quả `APPLIED` thật, kiểm bản nháp vẫn khóa và
chỉ giảm giờ một lần. Ảnh ở
`.local/pm-optimization005/optimization-1280.png` và
`.local/pm-optimization005/optimization-390.png`.
[Kết quả đo và điều kiện môi trường](../specs/005-resource-allocation-optimization/benchmark-results.md).

### Kiểm chứng Gate 3 AI Risk Prediction Enhancement 004 (2026-12-04)

Technical Lead review Gate 2 PASS. Người phụ trách duyệt D1–D3 và duyệt có
điều kiện D4. Codex thực hiện theo [đặc tả](../specs/004-ai-risk-prediction-enhancement/spec.md)
trên baseline `7ddfb09`, nhánh `codex/004-ai-risk-prediction-enhancement`.

**Phase A PASS (9/9 tác vụ).** Windows, Python 3.12.9, Node 24.14.1, Chrome
158.0.8127.108, MariaDB 10.4.32 trên DB thử nghiệm riêng
`rms_ai_risk004_62a40076` với đủ 8 migration. Chạy
`.local/risk004-gate3/runtime.mjs` từ `backend/`, lưu `evidence-mvp.json`
và ảnh `risk-mvp-scored.png` trong cùng thư mục local đã ignore.

- Baseline 286 ca. Phase A đạt **290/290** gồm 180 Backend unit, 51 Backend
  HTTP E2E dùng repository/AI test double, 47 Frontend và 12 AI Service.
  Backend/Frontend build và lint đạt. Timeout/invalid core và model lỗi
  được kiểm bằng test double. Bộ test giữ nguyên 286 ca cũ.
- Browser đăng nhập PM qua Vite, NestJS đọc MariaDB thật, FastAPI trả
  `synthetic-logreg-v1` với `0.2637220822888594` cho BLOCKED D+7. Browser hiện
  `26,37%`, đúng ngày Việt Nam và nguồn synthetic. Biên đếm đúng 2, UI phân
  biệt thiếu hạn và cửa sổ rỗng. Dừng FastAPI trả 503, bỏ điểm cũ, khởi động
  lại và thử lại thành công. Đổi Project giữ đúng ngữ cảnh.
- AT-08: PM khác, HR, DEV và Origin sai trả 403; thiếu/hết phiên trả 401;
  UUID sai trả 400; Project không tồn tại trả 404. Các ca bị chặn không tạo
  lượt inference mới. FastAPI thật từ chối key thiếu/sai/lặp và field
  outcome ngoài schema.
- AT-09: hash và count trước/sau khớp **4/4** bảng, gồm 6 Project, 11 Task,
  1 `project_allocations` và 1 `application_results`. Trước khoảng đo chỉ đọc,
  fixture riêng trên cùng DB đã chạy 002 Auth, 005 Optimization, 001 What-if,
  003 ACCEPT và 006 Apply + replay.
- Ba SHA-256 artifact khớp baseline. Suy luận cố định tái lập 424 mẫu holdout,
  F1 `0.8007736943907157`, ma trận `[[114,47],[56,207]]`.
  [Checksum và kịch bản](../specs/004-ai-risk-prediction-enhancement/quickstart.md).

**Điều kiện mở Phase B đã đạt.** D4 có thể triển khai trong ba lớp Risk hiện
có, dùng cùng artifact và fixture, kiểm tương thích qua response tùy chọn.

**Phase B PASS (4/4 tác vụ).** D4 dùng cùng tích, intercept và sigmoid với
score. Python kiểm 1.734/1.734 snapshot giữ như công thức baseline. Fixture
BLOCKED D+7 có đóng góp `+0.38775679253811374`, `+1.5982452756635226`, hai
đóng góp `0` và `-3.1844796298962996`. Logit `-1.0267118229935226` giữ
probability `0.2637220822888594` qua FastAPI, NestJS và browser. Ca biên đạt
logit `1.5478811228530622` và probability `0.8246074894303672`. UI chọn một
yếu tố tăng và một yếu tố giảm điểm, bỏ yếu tố bằng 0 khỏi tóm tắt.

| Phạm vi | Gate 3 cuối |
| --- | --- |
| AI Service | 15/15 unit. FastAPI thật kiểm `scored`, thiếu hạn, cửa sổ rỗng, schema, service key và inference sau khi khởi động lại. Hai trạng thái không chấm điểm giữ core `null` và vắng `explanation`. |
| Backend | 190/190 unit, 52/52 HTTP E2E với repository/upstream test double. NestJS runtime trả 502 và 504 khi dùng upstream HTTP double cho JSON sai và body treo. Cổng quyền runtime chạy với phiên và DB thật, 0 lần gọi AI ở các ca bị chặn. |
| Frontend và tương thích | 47/47 test. Chrome trên DB thử nghiệm `rms_ai_risk004_cc6980d1` khớp UI/JSON. Đạt ba cấu hình thử: FastAPI baseline với Backend/UI mới, Risk Client baseline trong NestJS test runtime với FastAPI/UI mới, và component UI baseline từ Git với FastAPI/Backend mới. |
| DB và hồi quy | 4/4 hash và count khớp trước/sau, cùng số dòng như Phase A. Runtime fixture riêng kiểm lại 001/002/003/005/006, kể cả Apply replay. Tổng **304/304** test tự động, bảo toàn 286 baseline. Build/lint Backend/Frontend đạt. |
| Artifact | SHA-256 của `model.json`, `input-schema.json`, `metrics.json` khớp baseline. [Giá trị SHA-256](../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu). |

Minh chứng lần cuối lưu ở `.local/risk004-gate3/evidence-d4.json` và
`.local/risk004-gate3/risk-d4-scored.png`. Technical Lead cần review phần
hiển thị D4, tương thích và kết quả DB trước release. AC-US-01-01 về dự báo
bàn giao Project còn mở. Hiệu năng và calibration trên dữ liệu thật nằm ngoài
bằng chứng nghiệm thu 004. **GATE 3 PASS — FULL SCOPE**.

### Final Review AI Risk Prediction Enhancement 004 (2026-12-04)

Review độc lập trên `7ddfb09abe7f0f242255a61a6ef12a3647bf2e18`.
Sửa hai ca tái hiện được. Frontend từ chối core sai (gồm xác suất ngoài
`[0,1]` hoặc Project ID sai) và vẫn dùng điểm hợp lệ khi explanation thiếu
hoặc sai. NestJS và Frontend dùng tổng có bù sai số để kiểm tra logit từ
Python, giữ ngưỡng so sánh tuyệt đối `1e-12`. Fixture FastAPI thật với
10.000 Task đủ điều kiện trả logit `17679.817976170063` và probability `1`.

| Truy vết | Bằng chứng Final Review |
| --- | --- |
| FR-001 và AC-004-01, AT-01/05 | Chrome hiển thị xác suất `26,37%` cho BLOCKED D+7, nguồn synthetic, ngày Việt Nam và phạm vi Task. |
| FR-002 và AC-004-02, AT-06/07/10 | Runtime dừng FastAPI nhận 503, bỏ điểm cũ, khởi động lại và retry thành công. NestJS HTTP dùng upstream double để tái hiện JSON sai 502 và body treo 504. |
| AC-004-03, AT-02–05 | Fixture biên D/D+1/D+7/D+8 và DONE. UI và HTTP phân biệt thiếu hạn và cửa sổ rỗng. |
| AC-004-04/05, AT-01/05/08–11 | Phiên và DB thật kiểm PM có quyền, PM khác/HR/DEV 403, thiếu/hết phiên 401, Origin 403, UUID 400, Project không tồn tại 404. Các ca bị chặn gọi AI 0 lần. Fixture riêng kiểm 001/002/003/005/006 và Apply replay. Hồi quy tự động giữ toàn bộ 286 ca baseline. |
| FR-003 và AC-004-06–08, AT-12–14 | 1.734/1.734 lượt so sánh số học; duy trì thứ tự feature, dấu và xác suất. Chrome hiển thị yếu tố tăng/giảm, bỏ đóng góp 0 và kiểm cả ba cấu hình cũ/mới. Dùng response double ở lớp browser để xác minh điểm hợp lệ khi explanation sai, và trạng thái lỗi có retry khi xác suất hoặc Project ID sai. |

**311/311 test tự động** gồm 191 Backend unit, 52 Backend HTTP E2E với
repository/upstream double, 53 Frontend và 15 AI Service. Cả Backend và
Frontend đạt build/lint. Metric tái lập từ artifact cố định trên 424 mẫu
holdout synthetic có F1 `0.8007736943907157`. SHA-256 của cả ba artifact
khớp baseline. [Giá trị SHA-256](../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

Chrome 158.0.8127.108 chạy với Vite, NestJS, FastAPI và schema
`rms_ai_risk004_90878d68` trên MariaDB 10.4.32 (8 migration). Ca BLOCKED D+7
qua NestJS giữ logit `-1.0267118229935226` và probability
`0.2637220822888594`. Khoảng đo riêng cho các lượt Risk có SHA-256 và số dòng
khớp 4/4 bảng giữa trước và sau. Hồi quy riêng có thao tác ghi để tạo fixture
trước khi bắt đầu khoảng đo Risk.

| Bảng | Số dòng trước/sau | SHA-256 trước/sau |
| --- | --- | --- |
| `projects` | 6 / 6 | `7b7b80064d2fae60111c3cf2977ea6954c03e58ed305c81dc2bbbfca5394fdde` |
| `tasks` | 11 / 11 | `5832d677e0b9829fa9d90fc0eddfd4ac0a04c955362abf686bc9c47ca2f9608a` |
| `project_allocations` | 1 / 1 | `cb73e074dd9bd7c21595bc0c285e0eda7cdc7484d785c4305b1fa03323b125ff` |
| `application_results` | 1 / 1 | `131bf01497d292b8d33a1b0a6f27246aa7f2b24f202b88913ca5a2f3965e2813` |

Bằng chứng local được Git ignore ở `.local/risk004-gate3/evidence-final-review.json`
và `.local/risk004-gate3/risk-final-review.png`. AC-US-01-01 về bàn giao
Project còn mở. Hiệu năng, calibration và quan hệ nhân quả trên dữ liệu thật
chưa được xác minh. **FINAL REVIEW PASS — RELEASE READY**.

#### Danh sách tệp của Milestone 004

| Phạm vi | Tệp trong diff hoặc mới |
| --- | --- |
| AI Service (4) | [README](../ai-service/README.md) · [main.py](../ai-service/main.py) · [risk.py](../ai-service/risk.py) · [test_risk.py](../ai-service/test_risk.py) |
| Backend (3) | [risk-client.ts](../backend/src/projects/risk-client.ts) · [risk-client.spec.ts](../backend/src/projects/risk-client.spec.ts) · [app.e2e-spec.ts](../backend/test/app.e2e-spec.ts) |
| Frontend (4) | [package.json](../frontend/package.json) · [ProjectRiskAssessment.tsx](../frontend/src/projects/ProjectRiskAssessment.tsx) · [riskAssessmentResponse.ts](../frontend/src/projects/riskAssessmentResponse.ts) · [risk-assessment-response.test.mjs](../frontend/test/risk-assessment-response.test.mjs) |
| Tài liệu dự án (6) | [COURSE_PROGRESS](../COURSE_PROGRESS.md) · [User Stories](../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Chapter 5](../chapter-05-ai-for-software-design-architecture/README.md) · [Decision Gate](../chapter-05-ai-for-software-design-architecture/docs/milestone-004-final-dataset-decision-gate.md) · [Chapter 8](README.md) · [Audit roadmap](../chapter-09-ai-technical-documentation/docs/spec-kit-adoption-audit.md) |
| Spec Kit 004 (9) | [spec](../specs/004-ai-risk-prediction-enhancement/spec.md) · [plan](../specs/004-ai-risk-prediction-enhancement/plan.md) · [tasks](../specs/004-ai-risk-prediction-enhancement/tasks.md) · [data model](../specs/004-ai-risk-prediction-enhancement/data-model.md) · [research](../specs/004-ai-risk-prediction-enhancement/research.md) · [quickstart](../specs/004-ai-risk-prediction-enhancement/quickstart.md) · [contract](../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md) · [checklist yêu cầu](../specs/004-ai-risk-prediction-enhancement/checklists/requirements.md) · [checklist nghiệm thu](../specs/004-ai-risk-prediction-enhancement/checklists/acceptance.md) |

## Milestone 013 — Closed-loop và Gate 3 (2026-12-10)

Codex thực thi kiểm chứng D013-08 theo chỉ đạo của Technical Lead. MariaDB cô lập đạt kiểm migration/recovery, Apply đồng thời, rollback/lost ACK, Assignment và journal. Chrome desktop/mobile chạy từ AI recommendation đến cập nhật công việc của DEV và Risk reassessment, có 20 ảnh thật. Hồi quy 413 PASS, 0 FAIL, 0 SKIP. Checklist ghi 9 AT đủ bằng chứng synthetic và 7 PARTIAL. Q6 OPEN. [Báo cáo](../specs/013-ml-resource-recommendation/gate3-completion-report.md) · [16 AT](../specs/013-ml-resource-recommendation/checklists/acceptance.md)

## Milestone 013 — Final Gate 3 (2026-12-10)

Project Owner xác nhận desktop-first. Codex chạy lại 413 test, build/lint, ma trận MariaDB synthetic, Chrome desktop 1366×768, 1440×900, 1920×1080 và quan sát commit quanh cutoff. 16/16 AT đạt, 23 AC có truy vết, Q6 PASS trong synthetic demo. Lỗi hết session sau journal DML được sửa và xác nhận rollback. [Final Acceptance Report](../specs/013-ml-resource-recommendation/final-acceptance-report.md)

### Final Review Remediation — PR #38

Codex bổ sung sáu ca hết phiên Decision/Apply trên MariaDB synthetic, đọc journal đã commit rồi chạy lại timeline cutoff và Chrome desktop. Targeted 24/24 và full regression 413/413 PASS. Phạm vi nghiệm thu vẫn 16/16 AT, 23 AC có truy vết và Q6 PASS. [Kết quả](../specs/013-ml-resource-recommendation/final-acceptance-report.md#final-review-remediation--pr-38)

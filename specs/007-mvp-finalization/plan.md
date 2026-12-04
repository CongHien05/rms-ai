# Kế hoạch triển khai Milestone 007 — MVP Finalization

**Ngày** 2026-12-04 · **Nhánh** `codex/007-mvp-finalization` · **Baseline** `f259bc7727908c6ef2c9a0684f41c6a56cbe5848`. [Spec](spec.md) · [Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md) · [Tasks](tasks.md).

## Tóm tắt

Phase A hoàn tất bốn P0 đã duyệt. Điều hướng PM dùng Project runtime mặc định, prototype chuyển ra đường riêng, thêm seed dev/demo cô lập và tài liệu bàn giao. Phase B chỉ mở sau khi P0 đã đạt. Phase C xác minh ứng viên cuối trên fresh clone, DB cô lập và browser thật trước khi bàn giao cho Technical Lead. Technical Lead đã duyệt Gate 2 và người phụ trách cho phép thực thi kế hoạch ở Gate 3.

## Bối cảnh kỹ thuật

| Thành phần | Baseline và thiết kế |
| --- | --- |
| Frontend | React/TypeScript/Vite, giữ session từ 002, điều hướng hash Project và module đang chạy. Chỉnh `App.tsx` và các view prototype cần đổi nhãn, không viết lại UI. |
| Backend/Database | NestJS/TypeORM dùng driver `mysql`, 12 entity và 8 migration. Quy trình demo dùng MariaDB theo migration Auth 002. Seed là entry point vận hành local có transaction. Không thêm entity, migration hoặc HTTP route. |
| AI | FastAPI, Python 3.12, ba artifact cố định, target Task D+1…D+7 và XAI 004. Risk dùng AI Service, Recommendation/Optimization/What-if chạy ở NestJS. |
| Toolchain | Windows x64. Node 24 LTS với `>=24.15.0 <25`. Đã chạy strict install và build bằng Node 24.22.3, npm 11.11.0 trên bản baseline giải nén. Giữ lockfile. [Đối chiếu](research.md#node-và-dependency). |
| Nghiệm thu | 191 Backend unit, 52 HTTP E2E có double, 53 Frontend và 15 AI thuộc baseline. Thêm ca kiểm điều hướng/seed theo scope. Chrome + Vite/NestJS/FastAPI + MariaDB thật ở Phase A/C. |
| Tài liệu | Dùng tài liệu Chapter 3–9 làm nguồn và giữ nội dung lịch sử. Thêm addendum hiện trạng thay vì biến thiết kế ban đầu thành bằng chứng runtime mới. |

## Constitution Check

| Nguyên tắc | Điều kiện thiết kế |
| --- | --- |
| I–II, VI–VIII | Quyết định D1–D4 đã ghi, mỗi FR có AC/AT, bảy finding đi đến task hoặc disposition. Hồi quy baseline giữ nguyên ý nghĩa từng ca. |
| III–V, X–XI | Giữ auth, ownership, API, entity và migration. Seed được cấp quyền chỉ trên schema thử, guard đầu vào trước khi ghi, transaction, không xoá và không ghi đè. Phân biệt What-if, Decision và Apply. |
| IX, XII–XIII | Phạm vi AI chỉ synthetic. Tài liệu có nguồn và lớp bằng chứng, cập nhật chapter bằng addendum. Giữ riêng bằng chứng Gate 1, Gate 2 và Gate 3. |
| XIV | Lượt này chỉ tạo hồ sơ thiết kế. Final acceptance chuẩn bị bằng chứng release. Git release cần yêu cầu riêng. |

## Cấu trúc và tệp dự kiến

| Hạng mục | Tệp dự kiến khi triển khai |
| --- | --- |
| Hồ sơ 007 | `specs/007-mvp-finalization/{spec,plan,tasks,research,data-model,quickstart}.md`, `contracts/demo-seed-cli.md`, `checklists/{requirements,acceptance}.md`. Gate 3 cập nhật tasks/checklist và bằng chứng. |
| 007-01 điều hướng | `frontend/src/App.tsx`, `frontend/src/auth/session.ts` nếu cần chia sẻ parser, `frontend/src/layout/AppShell.tsx` nếu cần chỗ đặt link riêng. Sửa nhãn liên quan trong `frontend/src/project-risk/ProjectRiskOverview.tsx`, `ProjectRiskDetail.tsx`, `frontend/src/operations-overview/OperationsOverview.tsx`, `frontend/src/resource-recommendation/ResourceRecommendationView.tsx` và `WhatIfSimulationView.tsx` khi view được giữ. Tái sử dụng suite `frontend/test/auth-session.test.mjs`; thêm test tách nhánh ở đó hoặc tệp feature nếu cần. |
| 007-02 demo CLI | `backend/src/database/seed-mvp-demo.ts`, `backend/src/database/seed-mvp-demo.spec.ts`, `backend/package.json` chỉ thêm script chạy local. Dùng `backend/.env.example` làm mẫu và file local `backend/.env.demo`. Bằng chứng/script rehearsal local dưới `.local/mvp007/`. |
| 007-02/03/04 tài liệu | `README.md`, `COURSE_PROGRESS.md`, `frontend/README.md`, `backend/README.md`, `ai-service/README.md` nếu cần bổ sung liên kết/phiên bản; README Chapter 3–9. Chỉ mục architecture/ERD/sequence/pattern mới tại `chapter-05-ai-for-software-design-architecture/docs/mvp-architecture-007.md`; ma trận truy vết tại `chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-007.md`. Dùng quickstart 007 làm runbook chính. |
| 007-05/06 có điều kiện | 007-05 giới hạn `frontend/src/projects/ProjectDetailView.tsx`, `project-detail.css` và hai thành phần History nếu cần làm rõ nhãn. 007-06 giới hạn quickstart/README và tệp phiên bản cài đặt ngoài Git của lượt kiểm. |

Danh sách có điều kiện ở cấp file là dự kiến. Tránh sửa phần không cần thiết. Các contract HTTP 001–006 và lockfile giữ nguyên. [CLI demo](contracts/demo-seed-cli.md) là contract vận hành mới duy nhất.

## Thiết kế và bất biến

### D1 — Điều hướng và ranh giới prototype

- Root PM và fallback sau đăng nhập chọn `#projects`. Giữ `#projects` và `#project/<uuid>` cho Project thật, dùng cùng API và kiểm quyền server. Auth và chuyển vai trò giữ nguyên. Không thêm đường tắt cho phép HR/DEV cấp quyền PM.
- Đưa prototype về một điểm truy cập phụ có nhãn **Bản minh họa** tách khỏi menu nghiệp vụ, qua `#prototype` trong workspace PM. Bước Overview/Risk/Recommendation/What-if prototype dùng state riêng. Link quay lại đưa PM về danh sách thật. Bảo toàn các view thiết kế còn hữu ích. Không đổi đích deep link Project thật để mở mock.
- Hành động prototype dùng nhãn “Minh họa chấp nhận” hoặc tương đương bằng tiếng Việt. Sau thao tác, thông báo “Lựa chọn minh họa trong phiên này” và giới hạn hiển thị rõ. Prototype chỉ đọc dữ liệu gán sẵn trong mô-đun minh họa, không gửi request nghiệp vụ. Không giữ điểm hoặc quyết định minh họa khi qua Project thật. Khi trở về prototype sau reload, vào màn danh mục minh họa.
- Dựng ca Chrome theo network + SQL để kiểm luồng chính gọi API Project thực còn prototype giữ nguyên các bảng đo. Điều hướng chỉ dựa trên capability hiện có. Giữ label Role Preview cho tài liệu thiết kế.

### D2 — Seed an toàn và dữ liệu demo

- Quy trình ưu tiên schema mới mỗi rehearsal, ví dụ `rms_ai_demo_007_<run>`. Người vận hành tạo schema và tài khoản DB giới hạn đúng schema. Dùng `DB_DATABASE`, tên kỳ vọng nhập rõ qua CLI, cấu hình local, loopback và xác minh `SELECT DATABASE()` trên connection sẽ ghi. Xác minh migration/schema và từ chối dữ liệu ngoài fixture trước khi mở transaction ghi. Không dùng `backend/.env` cho runbook demo, tránh nhầm database dev đã có dữ liệu.
- Xác định D theo giờ Việt Nam và Availability theo thứ Hai hiện hành, dùng chung logic ngày/tuần hiện có. Một cùng schema tương ứng một bộ input cho một ngày diễn tập. Nạp lại cùng ngày xác minh định danh, liên kết, deadline và tuần. Giữ nguyên fixture có thay đổi thật, báo xung đột bằng thông báo không chứa bí mật và dùng schema mới. Định danh ổn định theo scope schema/D/fixture key. Unique keys và transaction hiện hành chống tạo trùng hoặc ghi dở khi chạy lặp. [Mô hình và quy tắc](data-model.md).
- Seed chỉ tạo **đầu vào**. Cùng Project tạo ca BLOCKED D+7 và nhu cầu hai Skill dùng chung quỹ giờ. Có ca thiếu hạn, cửa sổ rỗng và PM ngoài Project. Apply được tạo qua UI/API thật, có bước đối chiếu trước/sau và replay. Lượt rehearsal mới giữ schema cũ nguyên vẹn. Không có thao tác reset, truncate hay drop từ seed.
- Thông tin đăng nhập demo lấy qua cấu hình local, dùng chính sách và hàm hash đang có, không log hoặc ghi secrets trong evidence. Phân biệt dữ liệu ảnh demo được phép lưu và dữ liệu bí mật. Trước Phase C, kiểm lại quyền DB và bí mật ngoài Git.

### D3/D4 — Phạm vi và tài liệu hiện trạng

- Ma trận Requirements truy từng nhóm AC tới trạng thái audit, bằng chứng và khoảng trống. Ghi rõ D3, nguyên trạng AC gốc và nguồn quy định học phần có thể kiểm. Nếu rubric bắt buộc AC đang mở, ghi blocker vào checklist, xin quyết định nghiệp vụ qua Gate 3. Chưa tìm thấy đề cương/rubric chính thức dưới dạng tệp trong repo. Các Chapter mô tả mục tiêu học phần và bằng chứng hiện có, chưa đủ để tự tuyên bố đạt mọi tiêu chí nộp. [Nguồn và giả định](research.md).
- ERD lấy danh sách 12 entity và 8 migration từ `database.config.ts`, kiểm FK thực tế và nullable (PM owner cũ, link Employee tùy role, Application Result thất bại không có allocation). Kiểm bảng migration bookkeeping riêng. Không coi snapshot Employee/Skill của Decision là FK nếu migration biểu diễn dữ liệu nhúng.
- Sequence phải có PM, Frontend, NestJS, DB và FastAPI, chỉ Risk gọi FastAPI, Recommendation và Optimization là hai nguồn của một phương án. What-if chỉ tính, Decision lưu lựa chọn, Apply kiểm điều kiện và ghi giao dịch. HR đọc lại và DEV xem phạm vi hiện hành. Nêu căn cứ pattern từ symbol, thí dụ Controller–Service, TypeORM Repository, `RiskClient` gateway, giao dịch `ProjectAllocationsService`; không tự gán tên mẫu thiết kế khác.
- README dẫn runbook Windows; Chapter 3 giữ scope/AC, Chapter 4 giữ minh họa và ảnh runtime, Chapter 5 thiết kế hiện trạng/API/RBAC, Chapter 6 bằng chứng code và AI hỗ trợ, Chapter 7 finding/hiệu chỉnh thật, Chapter 8 log test, Chapter 9 bàn giao và Hybrid SDD. Dẫn 004 cho synthetic data, replay metric và XAI, 005 cho objective Maximum Flow/BigInt và phạm vi. Giữ kết luận đo hiệu năng ở môi trường gốc.

## Ma trận FR, AC và kiểm thử

| Test | FR / AC | Phương pháp và điều kiện đạt |
| --- | --- | --- |
| AT-01 | FR-001 / AC-007-01 | FE test + Chrome: login PM root thấy `#projects` và GET thật, reload, deep link hợp lệ đúng Project, link không hợp lệ về danh sách. |
| AT-02 | FR-002 / AC-007-02 | Chrome: nhãn ở lối vào và từng bước, lựa chọn ghi rõ minh họa. Network không có request nghiệp vụ của prototype, SQL hash/count Project/Task/Decision/Allocation giữ nguyên, quay lại Project thật. |
| AT-03 | FR-003 / AC-007-03 | Seed unit + DB thật: validate đích, thông tin cục bộ, schema đã migrate và trạng thái ngoài fixture. Chạy hai lần cùng ngày giữ ID/count/hash, không đổi password hash; chèn lỗi giữa transaction trong test kiểm rollback. Dùng schema mới cho ngày khác, schema cũ giữ nguyên. |
| AT-04 | FR-004 / AC-007-04 | Unit fixture 2 ngày khác tuần và có ca qua 17:00Z; SQL đối chiếu hạn D+7/D+8, thiếu hạn, DONE và Availability thứ Hai; login đủ PM/HR/DEV và PM đối chứng. Không seed kết quả. |
| AT-05 | FR-005 / AC-007-05 | Windows fresh checkout: Node đúng range, strict npm ci, pip check, cấu hình riêng, 8 migration trên schema rỗng, seed, DB query, 2 health và một `scored`. Ghi phiên bản và lệnh. |
| AT-06 | FR-006 / AC-007-06 | Reviewer so với D3 và AC gốc. Kiểm rubric nếu được cung cấp và ghi disposition, mở blocker nếu mâu thuẫn điều kiện bắt buộc. |
| AT-07 | FR-004, FR-005, FR-010 / AC-007-04, AC-007-05, AC-007-10 | Chrome + DB + FastAPI thật. Dùng một Project qua Risk/XAI đến Apply và reload, HR đối chiếu quỹ, DEV đối chiếu hồ sơ. Kiểm Recommendation/Optimization, ít nhất một nhánh tới Apply và nhánh còn lại tới What-if/REJECT. Đối chiếu SQL giữ quỹ trước Apply, một allocation sau apply/replay và trạng thái lịch sử. |
| AT-08 | FR-004, FR-010 / AC-007-04, AC-007-10 | Browser: `missing_deadlines`, `no_tasks_due_in_window`, đổi Project không giữ điểm cũ, dừng FastAPI và retry thành công sau restart. |
| AT-09 | FR-001, FR-010 / AC-007-01, AC-007-10 | Browser và HTTP thật: PM chủ/PM khác, HR và DEV có đúng workspace và quyền. Quyền Project, logout, phiên hết hạn, Origin và đối tượng DEV theo contract 002. |
| AT-10 | FR-007 / AC-007-07 | Review ma trận, README/Chapter 3–9, ERD và sequence theo source/API/migration; mỗi pattern có symbol, mô tả giới hạn và bằng chứng. Đối chiếu tài liệu AI/optimization với 004/005. |
| AT-11 | FR-007, FR-010 / AC-007-07, AC-007-10 | Link/anchor, git diff --check và whitespace tệp mới, scope và secrets. Bằng chứng ngày/mốc/lớp kiểm, review tiếng Việt và giữ lịch sử. |
| AT-12 | FR-010 / AC-007-10 | Full suite + build/lint. 311 ca gốc vẫn có mặt và đạt, thêm test mới theo phạm vi. So ba SHA-256. Kiểm P0 và Critical/High, lưu bằng chứng release verification. |
| AT-13 | FR-008 / AC-007-08 | Chỉ khi chọn 007-05. Chrome 390/1280 px: định vị What-if và History, giữ thao tác, kiểm clipping/overflow và không sửa nghiệp vụ. |
| AT-14 | FR-009 / AC-007-09 | Chỉ khi chọn 007-06. Theo phiên bản ghi trong runbook để xác nhận cài được, pip check, replay và logged versions khớp. |

## Phụ thuộc, rủi ro và thời gian

| Rủi ro | Kiểm soát và điều kiện dừng |
| --- | --- |
| Nhầm prototype với dữ liệu thật | AT-01/02 xác nhận hai đường khác nhau ở UI, network và SQL. Chặn nghiệm thu nếu lựa chọn mock được trình bày như quyết định lưu thật. |
| Nhầm schema, chạy lại sau Apply, race seed | Schema/DB account riêng, đối chiếu tên thực, preflight và transaction. Rerun cùng ngày đọc/đối chiếu, không reset. Khi xung đột, tạo schema demo mới. |
| D thay đổi qua nửa đêm hoặc sang tuần | Lấy D một lần trong seed, kiểm D/tuần ở đầu rehearsal. Nếu lệch, tạo schema demo cho ngày mới. |
| Node hoặc Python trôi phiên bản | Node floor từ lockfile + strict install, log Node/npm/Python và packages, P1 007-06 chỉ thêm thông tin tái lập. Giữ dependency và artifact. |
| Hiểu sai phạm vi học phần | Ghi các AC mở rõ ở ma trận và checklist. Yêu cầu bắt buộc có căn cứ xung đột với D3 sẽ chặn nghiệm thu và cần người phụ trách quyết định. |
| Thiếu thời gian | Giữ Phase A khoảng 7,5–11 giờ, Phase C 1–2 giờ. Mỗi P1 1–2 giờ, chỉ mở khi P0 PASS và còn đủ thời gian Phase C. P2 deferred. |

**Thứ tự.** Duyệt Gate 2 → Phase A gồm điều hướng, seed/runbook, disposition/D4 và P0 acceptance → Phase B nếu đủ điều kiện → Phase C kiểm toàn bộ ứng viên cuối. Phase C chuẩn bị kết luận review, không thực hiện thao tác Git release trong lượt Gate 2.

## Theo dõi độ phức tạp

Không thêm framework, dependency, API, migration hoặc model. CLI cùng database layer hiện có. Chia phần docs mới theo anchor thay vì tạo thêm nguồn sự thật cạnh contract đã duyệt. [Thiết kế CLI](contracts/demo-seed-cli.md) · [Quickstart](quickstart.md) · [Checklist](checklists/acceptance.md).

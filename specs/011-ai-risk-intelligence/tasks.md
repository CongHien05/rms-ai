# Tác vụ Milestone 011 — AI Risk Intelligence & Portfolio Dashboard

**Gate 3 · 06/12/2026 · 16/16 tác vụ P0 hoàn tất.** Bốn tác vụ mỗi lát cắt. `[P]` có thể thực hiện song song sau dependency đã ghi. [Spec](spec.md) · [Plan](plan.md) · [Ma trận AT](checklists/acceptance.md) · [Bằng chứng Gate 3](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

## A. Persistence và migration · US-011-01

**Mốc kiểm chứng:** đánh giá được trên clone, xác nhận row duy nhất, canonical bytes đúng và phục hồi được sau lỗi.

- [x] T011-01 [P] [US-011-01] Thêm kiểm thử canonical, clocks, parity counts/feature và lỗi upstream tại `backend/src/projects/` và `backend/test/`; chốt fixture, kiểm cả hai unscored và phạm vi bytes. AT-011-02/03/04/08/09.
- [x] T011-02 [P] [US-011-01] Đăng ký entity và một migration additive tại `backend/src/projects/` và `backend/src/database/`; diễn tập up/restore/down trên clone baseline 010, kiểm FK/index/NULL/UTC precision, bảng lịch sử rỗng và digest legacy. AT-011-01.
- [x] T011-03 [US-011-01] Nối capture owner-scoped, canonical buffer và validation hiện có qua `backend/src/projects/project-risk.service.ts`, `risk-client.ts` và `projects.controller.ts`. Chốt snapshot trước AI và kiểm lại quyền trong giao dịch ghi. AT-011-02/03/04/08/09/10.
- [x] T011-04 [US-011-01] Hoàn tất commit, unique-key, replay và mã lỗi tại `backend/src/projects/` và `backend/test/`; kiểm hai kết nối, request đảo thứ tự, lost ACK, rollback và phiên hết hạn. AT-011-05/06/07/10/19.

## B. History và Comparison · US-011-01/02

**Mốc kiểm chứng:** PM thấy lại lịch sử, mở detail/XAI, so sánh và kiểm chart gap trên hai model fixture.

- [x] T011-05 [US-011-01] Thêm freshness dùng chung ở `backend/src/projects/` theo Task/date/policy/model, xử lý known mismatch và unknown, test lệch ngày/DEV/assignee/model. AT-011-07/08/09/15.
- [x] T011-06 [US-011-02] Thêm GET list/latest/detail/comparison trong `backend/src/projects/` và HTTP suite `backend/test/`; kiểm owner, cursor, provenance, delta và lý do không tương thích. AT-011-10/12/13/14.
- [x] T011-07 [US-011-02] Mở rộng `frontend/src/projects/ProjectRiskAssessment.tsx` và module Risk UI cho key, pending/error, latest, history/detail, re-login, abort và fallback 010, dùng V4. AT-011-05/11/12/15/19.
- [x] T011-08 [US-011-02] Thêm comparison, trend từ trang 25 lượt đầu và test presentation trong `frontend/src/projects/` và `frontend/test/`; giữ delta có hướng, các khoảng ngắt và text tương đương. AT-011-13/14/16.

## C. Portfolio Dashboard · US-011-03

**Mốc kiểm chứng:** totals và trạng thái Risk khớp SQL hai PM. Duyệt dashboard và chuyển Project tạo 0 inference.

- [x] T011-09 [P] [US-011-03] Chuẩn bị fixture và oracle SQL độc lập tại `backend/test/`, gồm PM rỗng, Sprint rỗng, Task đủ status, latest unscored/stale/unknown và pagination. AT-011-17.
- [x] T011-10 [US-011-03] Tạo API aggregate trong `backend/src/projects/` và `backend/test/`; kiểm scope, kết quả nhất quán, `EXPLAIN` và số truy vấn không tăng theo số Project. AT-011-10/17.
- [x] T011-11 [P] [US-011-03] Mở rộng `frontend/src/projects/ProjectsView.tsx` và nhánh `#overview` ở `frontend/src/App.tsx`; tái dùng điều hướng V4, hiển thị mẫu số và các trạng thái, giữ fallback `GET /projects`. AT-011-17/19.
- [x] T011-12 [US-011-03] Nối DTO dashboard với UI, kiểm loading/empty/retry/trạng thái Risk, tab Project thật và đếm FastAPI bằng 0; giữ route prototype riêng. `frontend/src/projects/`, `frontend/test/`, `backend/test/`. AT-011-17/18/19.

## D. Integration và regression · US-011-01/02/03

**Mốc kiểm chứng:** ứng viên chạy đủ 20 AT, closed-loop 010 mở rộng, 347 baseline và phụ lục bằng chứng.

- [x] T011-13 [P] Chạy matrix MariaDB trên hai kết nối độc lập trong `backend/test/runtime/`, tái dùng harness 010. Ghi schema/cột UTC, hash payload, mất ACK, race hai thứ tự, no-store, ownership và bảo toàn dữ liệu release. AT-011-01–10/15.
- [x] T011-14 [P] Mở rộng Chrome runner ở `backend/test/runtime/` để chạy qua MariaDB + FastAPI thật, theo Quickstart trên cùng Project; xác minh comparison/trend, persistence sau login và dashboard cross-PM ở hai viewport. AT-011-11–18.
- [x] T011-15 [P] Kiểm compatibility UI 010↔Backend 011 và UI 011↔Backend 010, footprint khác route đã chấp thuận, toàn bộ regression/build/lint/checksum. `backend/test/`, `frontend/test/`, `ai-service/` chỉ chạy bộ test/checksum hiện có. AT-011-19/20.
- [x] T011-16 Đối chiếu manifest ứng viên và bằng chứng 20 AT, chuẩn bị Chapter 8/9 và mục tiến độ Gate 3. Ghi toàn bộ kết quả, lỗi còn mở và liên kết có thể rà soát. `chapter-08-ai-software-testing/README.md`, `chapter-09-ai-technical-documentation/README.md`, `COURSE_PROGRESS.md`. AT-011-01–20.

## Thứ tự và song song

Trong A, T011-01 và T011-02 chuẩn bị song song, T011-03 sau cả hai, T011-04 sau T011-03. B bắt đầu sau A, T011-05 và T011-06 định dữ liệu dùng cho T011-07/08. C dùng A và freshness T011-05. T011-09/T011-11 có thể chuẩn bị fixture/UI theo contract độc lập trước T011-10. T011-12 sau T011-10/11. D chạy sau ba mốc, ba nhiệm vụ kiểm chứng có thể dùng môi trường/schema riêng rồi T011-16 tổng hợp. P1 không có tác vụ triển khai trong hồ sơ này.

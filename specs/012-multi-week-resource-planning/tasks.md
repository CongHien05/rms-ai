# Tác vụ Milestone 012 — Multi-week Resource Planning

**Gate 3 PASS · 18/18 tác vụ P0.** Mỗi nhóm có bằng chứng đối chiếu theo AT. [Spec](spec.md) · [Plan](plan.md) · [20 AT](checklists/acceptance.md) · [Kết quả](../../chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3).

## A. Schema và migration

Mốc kiểm độc lập là clone 011 có bảng mới, `0.301h` còn nguyên và dữ liệu cũ trùng digest.

- [X] T012-01 [P] Chuẩn bị fixture baseline, schema cô lập, manifest/digest, backup/restore và oracle exact tại `backend/test/runtime/`. Gồm hợp lệ, zero, lịch sử, future ngoài horizon, precision, >168, over-allocated, missing và clone lỗi. AT-012-01/02/03/19.
- [X] T012-02 Thêm entity và DDL additive tại `backend/src/database/` và `backend/src/employees/`. Áp các field `EmployeeAvailability.employeeId`, `EmployeeAvailability.weekStart`, `EmployeeAvailability.declaredHoursExact`, `EmployeeAvailability.revision`, `EmployeeAvailability.updatedAt` theo [data model](data-model.md). Kiểm FK, PK, index, constraints và MariaDB DDL/ledger. AT-012-01/03.
- [X] T012-03 Tạo preflight/backfill, cutover guard và guarded down tại `backend/src/database/`. Đối chiếu exact bằng driver/decimal helper và digest, diễn tập lỗi một phần, restore/reapply và không ghi đè slot. AT-012-01/02/03.
- [X] T012-04 Chuyển seed ứng viên và fixture ghi slot tại `backend/src/database/`, `backend/test/` sang bảng mới. Giữ seed/runner dựng baseline riêng và cập nhật kiểm số migration theo môi trường. AT-012-01/02/19.

## B. HR maintenance và capacity service · US-012-01

Mốc kiểm độc lập là HR phát hiện stale ABA, đọc hai declaration khác tuần và tổng bốn tuần bằng nguồn mới.

- [X] T012-05 [P] Thêm test parser tuần, exact/floor, GET projection, revision/ABA/RBAC, rollover và aggregate tại `backend/src/employees/*.spec.ts` và `backend/test/`. AT-012-04/05/06/07/09/13/14/18.
- [X] T012-06 [US-012-01] Đổi query Capacity một/nhiều Employee sang bảng mới tại `backend/src/employees/remaining-availability.service.ts`. Giữ bốn trạng thái, `NULL` khi missing và allocated exact mọi Project/Skill. AT-012-02/06/08/13.
- [X] T012-07 [US-012-01] Cập nhật HR writer/DTO/controller tại `backend/src/employees/` cho horizon, token bắt buộc, lock parent, floor, rollback và mã lỗi. Dùng `EmployeeAvailability.revision`, `EmployeeAvailability.updatedAt`, `EmployeeAvailability.declaredHoursExact` và `EmployeeAvailability.weekStart` theo [data model](data-model.md). AT-012-04/05/06/07/08/09/18.
- [X] T012-08 [US-012-01] Thêm GET tuần đơn, metadata, projection legacy và summary bốn tuần trong `backend/src/employees/`, không đọc slot sau cutover. Kiểm diễn giải aggregate khi vượt miền số per-row. AT-012-04/13/14/15/18/20.
- [X] T012-09 [US-012-01] Kiểm độc lập HR API mới/legacy, refresh revision, dữ liệu đúng tuần và cửa sổ nhất quán trong `backend/test/`. AT-012-04/07/13/14/18.

## C. PM/DEV integration và Resource Planning UI · US-012-01/02/03

Mốc kiểm độc lập là future Apply đúng tuần và hai vai trò HR/DEV đọc lại qua UI V4.

- [X] T012-10 [P] [US-012-02] Nối reader capacity mới và bỏ projection slot nội bộ tại `backend/src/projects/` và `backend/src/employees/employees.service.ts`. Giữ proof/evidence, Decision/Apply, PM response và solver. AT-012-08/10/11/12/15/16.
- [X] T012-11 [P] [US-012-01] Tạo Resource Planning bốn tuần trong `frontend/src/employees/` và `frontend/src/hr-workspace/`. Dùng số liệu API, nhãn tử/mẫu và missing, form có revision, trạng thái update/conflict/refresh, hỗ trợ mobile. AT-012-04/14/17/18/20.
- [X] T012-12 [P] [US-012-02] Đồng bộ selector và vòng đời draft ở `frontend/src/projects/`, vô hiệu gợi ý/proof/response cũ khi đổi tuần và giữ reconcile Apply. AT-012-10/11/12/15/17.
- [X] T012-13 [P] [US-012-03] Xác minh DEV allocation query/decoder và selector hiện có tại `backend/src/auth/`, `frontend/src/dev-workspace/` và `frontend/test/`. Chỉ thay phần cần thiết để dùng nguồn quỹ mới, giữ quyền, pagination và status 010. AT-012-13/15/16/17.
- [X] T012-14 [US-012-01] Nối hai API HR với UI, kiểm frontend 011/012, backend 011/012 theo ma trận compatibility và navigation V4 tại `frontend/test/` và `backend/test/runtime/`. AT-012-14/15/17/18/20.

## D. Concurrency, Browser E2E và regression

Mốc kiểm độc lập là clone/race thật, luồng HR–PM–DEV và toàn bộ hồi quy có bằng chứng cho 20 AT.

- [X] T012-15 [P] Chạy migration/race qua hai connection và clock cố định trên MariaDB clone tại `backend/test/runtime/`. Đảo thứ tự, kiểm DDL/restore, tổng exact, precondition và dữ liệu bảo toàn. AT-012-01–09/12/18/19.
- [X] T012-16 [P] Chạy Chrome 3 vai trò ở hai viewport với MariaDB/FastAPI thật qua `backend/test/runtime/`: HR hai tuần → PM → future Apply → HR/DEV → reload/login, ca negative RBAC và hồi quy 010/011. AT-012-10–20.
- [X] T012-17 [P] Chạy full baseline và suite 012, build/lint hai app, checksum AI, diff và links. Ghi fingerprint ứng viên, test layers và bằng chứng tại `backend/test/runtime/`, `frontend/test/`, `ai-service/` thông qua bộ test hiện hành. AT-012-19/20.
- [X] T012-18 Tổng hợp 20 AT, kết quả 001–011, Gate 3 và phần còn chờ review tại `chapter-08-ai-software-testing/README.md`, `chapter-09-ai-technical-documentation/README.md`, `COURSE_PROGRESS.md`. AT-012-01–20.

## Dependency

A: T012-01 chuẩn bị fixture, T012-02 có thể bắt đầu sau khi ghi rõ schema đích, T012-03 sau fixture và schema, T012-04 sau hợp đồng schema. B: test T012-05 có thể chuẩn bị sớm theo contract, T012-06 dùng A, T012-07/08 dùng T012-06, T012-09 sau cả hai API. C phụ thuộc Capacity/HR API, có thể chuẩn bị từng bề mặt với contract đã khóa, T012-14 nối sau các việc C. D chạy sau A–C, ba lệnh nghiệm thu có datadir/schema riêng và T012-18 tổng hợp. Không có tác vụ cho P1/013.

# Checklist review nghiệm thu — Milestone 009

**Mục đích** Review chất lượng yêu cầu và kế hoạch chứng cứ Gate 3. Checkbox dành cho reviewer. Việc đánh dấu checklist hồ sơ không phải kết quả chạy AT.

## Phạm vi và truy vết

- [ ] CHK001 Baseline release 008 có merge SHA và tree đối chiếu được, trạng thái các AT 009 được ghi riêng với baseline. [Spec](../spec.md)
- [ ] CHK002 D1–D7 phân loại rõ P0, P1 có điều kiện, 010, HRM và provisioning. AC-US-06-02 còn mở. [Quyết định](../spec.md#các-quyết-định-đã-khóa)
- [ ] CHK003 Mỗi FR có AC quan sát được và AT có phương pháp xác nhận, gồm response, UI và bằng chứng dữ liệu. [FR/AC/AT](../spec.md#fr-ac-và-test-mapping)

## Hợp đồng và dữ liệu

- [ ] CHK004 API HR phân biệt tạo Employee với lifecycle UserAccount, validation tạo/link và nhánh 409 link lặp. Quyền PM đọc danh mục Skill vẫn được giữ. [HR API](../contracts/hr-maintenance-api.md)
- [ ] CHK005 Contract ghi giờ nêu rõ dạng exact, miền, scale, 0/missing, legacy, precondition và kiểm hạn giờ theo tổng của cùng Employee/tuần qua mọi Project. [Data model](../data-model.md)
- [ ] CHK006 Tuần mục tiêu được định nghĩa theo giờ Việt Nam, bao gồm request chờ khóa qua mốc, đổi tuần trước COMMIT, COMMIT vượt mốc và rollover đã có Allocation. [Tuần hiệu lực](../plan.md#tuần-hiệu-lực-và-rollover)
- [ ] CHK007 Hợp đồng phân biệt slot cũ hợp lệ, slot tương lai, legacy hỏng và rollback ứng dụng. Giới hạn lịch sử khai báo được thể hiện nhất quán. [Data model](../data-model.md)

## Concurrency và recovery

- [ ] CHK008 Cùng hàng Employee, mức isolation, thứ tự khóa, manager và thời điểm đọc tổng được nêu rõ cho HR và PM. Yêu cầu bảo toàn Apply/Decision replay có AT. [Transaction](../plan.md#transaction-và-lock-ordering)
- [ ] CHK009 Hai thứ tự HR/Apply, hai HR, hai PM khác Project, ABA, deadlock/lock timeout, rollback và outcome chưa xác nhận đều có kết quả kỳ vọng và cách thu chứng cứ. [Interleaving](../plan.md#interleaving-và-freshness)
- [ ] CHK010 Kế hoạch phân biệt dữ liệu mới trong Recommendation/Optimization, quỹ đọc lại của What-if, Decision stale và ACCEPT chưa Apply. Mã lỗi và thứ tự của baseline có truy vết. [Ma trận](../plan.md#ma-trận-nghiệm-thu)

## Quyền và giao diện

- [ ] CHK011 Quy tắc lấy Employee từ Principal, chiếu tên Project/Skill theo Allocation của chính DEV và giữ khóa API Project/Sprint/Task được mô tả và kiểm bằng hai DEV. [DEV API](../contracts/dev-personal-allocations-api.md)
- [ ] CHK012 Danh sách DEV có nguồn Allocation đã commit, trạng thái empty và capacity thiếu được phân biệt với lỗi và 0. Profile/Skills/Công việc giữ hợp đồng 002. [DEV API](../contracts/dev-personal-allocations-api.md)
- [ ] CHK013 Tiêu chí V4 đề cập loading, error, success, double-submit, reload và cập nhật sau khi phiên thay đổi. Ranh giới App Shell và PM Workspace rõ ràng. [PROPOSED UI](../plan.md#proposed-ui-và-tương-thích)

## Chứng cứ và quyết định release

- [ ] CHK014 Runbook yêu cầu xác minh SQL target, fixture riêng, hai connection có barrier thật, ghi mới và concurrency trên MariaDB, cùng browser xuyên ba role với dịch vụ thật. [Runbook](../quickstart.md)
- [ ] CHK015 Definition of Done nêu 326 test baseline, build/lint, SHA-256 AI, kiểm whitelist role và các blocker Critical/High. Tác vụ mở P1 sau khi P0 và điều kiện duyệt đạt. [Tasks](../tasks.md)

## Bằng chứng thực thi Gate 3

Các mục CHK phía trên dành cho review yêu cầu. Kết quả thực thi ngày 05/12/2026
được đối chiếu riêng với AT.

| Phạm vi | Kết quả Gate 3 |
| --- | --- |
| AT-009-01–03 | PASS. Tạo Employee/Skill, gắn link, trùng cặp liên kết trả 409, chống double-submit và reload. UserAccount giữ nguyên. |
| AT-009-04–06 | PASS. Hợp đồng 0–168/scale 2, phân biệt 0/thiếu, mốc đổi tuần, bảo toàn Allocation cũ và đối chiếu giờ legacy exact. |
| AT-009-07–08 | PASS. Quan sát bốn lần InnoDB chờ khóa, kiểm hai thứ tự HR/Apply, hai PM, hai HR, rollback, lock timeout và đối chiếu commit chưa xác nhận. |
| AT-009-09–10 | PASS. Recommendation/Optimization lấy dữ liệu mới, Decision và Apply stale bị từ chối đúng bước, PM chạy lại What-if rồi Apply. |
| AT-009-11–12 | PASS. DEV đọc đúng dòng đã Apply, history qua rollover, cách ly hai DEV và kiểm role/Origin/quyền Project. |
| AT-009-13 | PASS. 343/343 ca tự động, build/lint, ba SHA-256 và Chrome ba vai trò trên MariaDB/FastAPI thật. |
| AT-009-14 | DEFERRED theo quyết định Gate 3. |

[Chi tiết, môi trường và tệp minh chứng](../../../chapter-08-ai-software-testing/README.md#milestone-009--kiểm-chứng-gate-3)

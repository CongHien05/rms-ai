# Checklist review và nghiệm thu — Milestone 007

**Ngày** 2026-12-04 · **Phạm vi** Gate 2 review yêu cầu và Gate 3 ghi bằng chứng. [Spec](../spec.md) · [Ma trận FR/AC/AT](../plan.md#ma-trận-fr-ac-và-kiểm-thử) · [Tasks](../tasks.md).

Các mục CHK do Technical Lead/reviewer xác nhận. Bảng nghiệm thu phía dưới ghi kết quả chạy Gate 3, tách khỏi kiểm yêu cầu Gate 2.

**Phê duyệt triển khai** Technical Lead duyệt Gate 2, người phụ trách cho
phép thực thi D1–D4. Phase A đạt 4 P0 trên các lượt Chrome/schema cô lập
`phase-a.json` và `phase-a-final.json`. Reviewer giữ quyền đánh dấu CHK.
[Bằng chứng Phase A](../../../chapter-08-ai-software-testing/README.md#phase-a--bốn-p0).

## Chất lượng phạm vi và thiết kế

- [ ] CHK001 Phạm vi D1 xác định root PM, deep link hợp lệ, fallback, ranh giới quyền và quay lại Project thật? [FR-001/AC-007-01]
- [ ] CHK002 D1 xác định nhãn trước khi vào và ở từng bước prototype, thông báo sau thao tác và đối chiếu network/DB? [FR-002/AC-007-02]
- [ ] CHK003 D2 mô tả kiểm đích DB, tinh gọn quyền, fail trước ghi, rollback, rerun và khởi tạo lượt mới an toàn? [FR-003/AC-007-03]
- [ ] CHK004 D2 xác định D/tuần, dữ liệu ba role, Project happy và các ca không chấm, đầu vào tách khỏi kết quả runtime? [FR-004/AC-007-04]
- [ ] CHK005 Runbook yêu cầu Node phù hợp với lockfile, lệnh Windows, file config demo riêng và ca `scored` để xác minh readiness? [FR-005/AC-007-05]
- [ ] CHK006 D3 giữ AC gốc và ba trạng thái còn mở. Có cách ghi blocker nếu rubric chính thức yêu cầu AC còn thiếu? [FR-006/AC-007-06]
- [ ] CHK007 D4 quy định nguồn ERD/sequence/pattern, API/RBAC, synthetic/XAI/Optimization, kiểm thử và dấu vết Hybrid SDD mà không thay đổi lịch sử? [FR-007/AC-007-07]
- [ ] CHK008 Phase B có điều kiện bằng chứng P0 PASS, thời gian dự trữ và tiêu chí kiểm từng P1. 007-07 deferred? [FR-008/009]
- [ ] CHK009 Phase C đưa baseline 311, build/lint/SHA, browser thật, role permissions, phân biệt double và mức Critical/High vào điều kiện release? [FR-010/AC-007-10]

## Definition of Done và bằng chứng Gate 3

| Điều kiện cần đạt | AT | Bằng chứng và trạng thái hiện tại |
| --- | --- | --- |
| Cả bốn P0 PASS và không còn Critical/High ảnh hưởng release | AT-01–12 theo mapping | **PASS** trên baseline `f259bc7` cộng diff 007. P0 007-01–04 đạt theo Phase A và ứng viên Phase C. Chờ Final Review. |
| Project runtime là đường chính. Prototype có nhãn, không làm người dùng hiểu là đã lưu/Apply | AT-01/02 | **PASS** Chrome login, deep link, back/forward và reload. Prototype 0 request nghiệp vụ, 5 bảng đo giữ nguyên. |
| Fresh checkout Windows khởi động đủ bốn thành phần. Fixture lặp an toàn, ngày và tuần đúng | AT-03/04/05 | **PASS** Node 24.22.3/npm 11.11.0, Python 3.12.9, 8 migration. Sai đích bị chặn, lỗi trigger rollback, chạy lại giữ fingerprint. |
| Happy path cùng một Project, retry và persistence sau reload | AT-07/08 | **PASS** Chrome, HTTP và SQL thật. Một Allocation, replay cùng ID, lịch sử sau reload, hai ca không chấm và recovery. |
| Bảo toàn quyền PM, HR, DEV, ownership và session | AT-09 | **PASS** RBAC/Origin 403, expiry và logout 401, DEV ID query 400. |
| 311 ca baseline, build/lint và SHA-256 AI | AT-12 | **PASS** 317/317, cả 311 ca baseline và 6 ca mới đạt. Build/lint hai phía, pip check và ba checksum đạt. |
| README, COURSE_PROGRESS và Chapter 3–9 nhất quán, DRY, truy vết được | AT-06/10/11 | **PASS** các mục D3/D4 có nguồn, scope và bằng chứng. Chưa có rubric chính thức trong repo để kết luận về các AC mở. |
| P1 đã chọn có kết quả riêng, P2 giữ deferred | AT-13/14 | **PASS** hai P1. Chrome 390/1280 px và thử lại dependencies từ freeze Phase A. 007-07 deferred. |

**GATE 3 PASS — FULL SCOPE**. Các CHK chất lượng yêu cầu chờ reviewer.
Final Review đối chiếu diff, bằng chứng Phase C và rubric chính thức nếu
được cung cấp. Quyền Git release đi theo yêu cầu riêng.
[Bằng chứng Phase C](../../../chapter-08-ai-software-testing/README.md#phase-c--ứng-viên-cuối).

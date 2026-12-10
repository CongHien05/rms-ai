# Checklist nghiệm thu triển khai — Milestone 013

**Trạng thái** · Final Gate 3 desktop-first theo D013-09. 16/16 AT PASS và Q6 PASS trong phạm vi synthetic demo.
**Cách ghi bằng chứng** · Đánh dấu sau khi có log/kết quả tương ứng với SHA, môi trường, fixture, artifact và thời điểm chạy. [Quickstart](../quickstart.md) · [Đặc tả](../spec.md)

## Bằng chứng Application Integration

| Acceptance Criteria | Evidence đã có | Phần còn mở |
| --- | --- | --- |
| AC-013-01 đến AC-013-09, AC-013-14, AC-013-16 | Nest HTTP/datasource synthetic, FastAPI thật với artifact đã duyệt, kiểm decoder và request generation. Có owner/RBAC, exact boundary, inference parity, candidate cap, fallback, snapshot recheck, rollover và khóa handoff. | Chạy với MariaDB showcase và Chrome, kiểm thao tác UI/responsive, kiểm digest dữ liệu runtime trước/sau. |
| AC-013-10 đến AC-013-13, AC-013-15 | Hồi quy luồng hiện có và xác nhận AI What-if 404. Hồ sơ v3 mô tả handoff, Apply, replay và lock order. | Chưa triển khai v3, không có nghiệm thu ML→What-if→Apply→Assign. |
| AC-013-17 đến AC-013-19 | Bằng chứng mô phỏng label ML-P0 và review migration/journal. | Chờ triển khai ghi dữ liệu, kiểm transaction thật và retention. |
| AC-013-20 đến AC-013-23 | 406 ca tự động, 15 Risk, 3/3 checksum, không đổi Risk hay logic Max Flow. Credential riêng, feature schema đúng Set A. | Runtime/Q6 toàn hệ thống và review production/data policy chưa hoàn tất. |

Tại thời điểm Application Integration, toàn bộ marker AT vẫn mở. [Kết quả và lệnh](../application-integration-results.md)

## Candidate, inference và UI

- [x] AT-013-01 · **AC-013-01/21** · HTTP/Chrome: PM owner chọn Task và Skill, thấy đúng context và chuyển được hai chế độ. So response Skill–Week với fixture cũ.
- [x] AT-013-02 · **AC-013-02/23** · HTTP: thiếu phiên, origin sai, DEV/HR, PM khác, Project với Task ngoài scope và payload tự thêm score; kiểm status, không lộ dữ liệu và không có DB writes.
- [x] AT-013-03 · **AC-013-03/04/14/15** · Unit + MariaDB: TODO chưa giao, IN_PROGRESS/DONE hoặc đã giao, W0 hôm nay/Chủ nhật/W+1, deadline null/quá hạn, estimate null/0/nonfinite, Skill mismatch, DEV disabled, exact bằng/vượt quỹ, declaration missing/exhausted/over-allocated, Allocation cùng Project–Week, các Project khác và hỗ trợ một phần. Kết quả lọc đúng, legacy vẫn thấy hỗ trợ 5/12 giờ như hợp đồng cũ.
- [x] AT-013-04 · **AC-013-05/06** · FastAPI + Chrome: artifact đã duyệt và golden fixture; đối chiếu model version, provenance, điểm và tie-break. Thay feature đã xác định nhạy, so prediction và ranking qua hai lượt, ghi rõ thay đổi này chỉ kiểm wiring inference.
- [x] AT-013-05 · **AC-013-07/08** · AI/HTTP/Chrome: cold-start và unknown riêng, zero có bằng chứng, feature bắt buộc thiếu, model NO-GO/timeout/503, response malformed, missing/duplicate/extra key, partial hợp lệ và all UNSCORED. Kiểm fallback đủ eligibility, nhãn nguồn, không có điểm giả.
- [x] AT-013-06 · **AC-013-09** · Unit/HTTP/Browser: sửa revision sau snapshot, đổi Task/Skill/mode, chuyển ngày/tuần, thay declaration/Skill giữa inference và postcheck, receipt hết hạn. Phản hồi muộn không khôi phục trạng thái cũ hoặc cho handoff. Kiểm bàn phím và ba kích thước desktop, busy/empty/limit 101.
- [x] AT-013-07 · **AC-013-05/06/07/08/22** · Python: seed/dataset/split tái lập, schema strict và body limit, missing-data/cold-start, temporal+group isolation, attribution chỉ từ episode được giao, parity test, batch 1/32/100, artifact sai checksum/version/manifest, lỗi readiness cô lập với Risk, XAI closure, Q1–Q5 và MODEL NO-GO. Đóng Q6 sau khi các AT nghiệp vụ và runtime đã có bằng chứng độc lập.

## What-if, Decision, Apply và Assign

- [x] AT-013-08 · **AC-013-09/10/13/16** · HTTP + DB: endpoint handoff chỉ nhận signed selection; trộn PM/Task/Employee/Skill, sai chữ ký, shift tuần và thay capacity bị từ chối. Với ca decimal hợp lệ, support exact = estimate, response v3 phù hợp snapshot, trước/sau inference/What-if và retry không đổi nghiệp vụ.
- [x] AT-013-09 · **AC-013-11/16** · HTTP/Chrome: ACCEPT chỉ thay Decision/evidence; REJECT hoặc thiếu ACCEPT không tạo Allocation; Apply và Assign do PM thực hiện lần lượt, không có auto write sau ranking hay mô phỏng.
- [x] AT-013-10 · **AC-013-12/13/14** · MariaDB hai phiên và barrier: cùng và khác Decision, Apply v3 với legacy/HR, tăng declaration để remaining bằng snapshot, Task đổi/revision cũ, mất authentication/DEV active và rollover trước commit. Một successful receipt/Decision; same-project ambiguity v3 bị chặn, exact và lock/reconcile được bảo toàn.
- [x] AT-013-11 · **AC-013-15/16/21** · HTTP/Chrome: Assignment sau Apply W0 đi qua API 010; Allocation chỉ W+1, DEV disabled và stale revision không cấp quyền. Assignment cũ qua rollover và DEV chỉ PATCH status trong scope.
- [x] AT-013-12 · **AC-013-20/21** · Hồi quy: v1/v2 shape, Exact Max Flow cùng input, Decision/Apply legacy và lịch sử/rủi ro 011. So ba SHA-256 Risk, build/lint và chạy lại cả bốn bộ test nền trên ứng viên.

## Outcome, migration và dữ liệu

- [x] AT-013-13 · **AC-013-17/21** · MariaDB: add migration trên clone có dữ liệu cũ. Kiểm FK/index, null provenance, v3 round-trip, journal unique, type/collation, fixture rollback và backup/restore. Xác minh các bất biến dữ liệu cũ của Task/Decision/Allocation.
- [x] AT-013-14 · **AC-013-17** · MariaDB/HTTP: một event cho assign/reassign/unassign/status/estimate revision, no-op và duplicate retry không ghi. Lỗi insert, stale CAS, mất session, rollover hoặc rollback ghi 0 event; commit-unknown đọc lại cả Task và event. Phân biệt capture trước Apply với trước giao.
- [x] AT-013-15 · **AC-013-18/19** · Unit + timeline DB: DONE trước cutoff, reopen trước/sau cutoff, đúng nửa đêm, transaction băng qua cutoff mà thiếu bằng chứng commit, watermark quan sát, gia hạn, episode đổi/bỏ người, pending, unknown, gap rollout và legacy DONE. Nhãn 0/1 chỉ với episode chín có attribution và không dùng ACCEPT/REJECT.
- [x] AT-013-16 · **AC-013-23** · Review dữ liệu và quyền: vector không nhận tên/ID/thuộc tính cá nhân, logs không có secret/receipt/feature ngoài scope, không có public export và quyền journal giả danh phù hợp trước khi dùng dữ liệu thật.


Xem kết quả hiện hành tại [Final Acceptance Report](../final-acceptance-report.md#kết-quả-16-at) và mốc lịch sử 9/16 tại [Gate 3 Completion Report](../gate3-completion-report.md#o-acceptance-criteria-coverage).

## Kiểm tra bổ sung cho PR #38

- P1 · AT-013-02/09/10 · AC-013-02/11/12/23 · MariaDB kiểm Decision hết hạn khi chờ khóa Project, sau DML và lúc replay. Apply hết hạn sau khi ghi thành công, sau khi ghi kết quả FAILED và lúc replay. Kết nối độc lập xác minh dữ liệu đã commit không đổi.
- P2 · AT-013-14/15 · AC-013-17/18/19 · Đọc shape JSON đã commit của Assignment và Reassignment, so origin trước Apply với Decision v3, kiểm null trên event không mở episode và chạy lại timeline cutoff.

[Kết quả remediation](../final-acceptance-report.md#final-review-remediation--pr-38)

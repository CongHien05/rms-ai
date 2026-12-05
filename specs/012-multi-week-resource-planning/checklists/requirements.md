# Checklist chất lượng yêu cầu — 012

Tác giả đối chiếu hồ sơ Gate 2 ngày 06/12/2026. Đây là kiểm tài liệu. Ca nghiệm thu triển khai có trạng thái riêng. [Spec](../spec.md) · [D012](../decisions.md) · [Nghiệm thu](acceptance.md).

- [x] CHK001 · Ba kịch bản vai trò có điều kiện, phạm vi, kết quả và ranh giới P0/deferred.
- [x] CHK002 · Đối chiếu sáu quyết định, horizon W+3 thay W+12, yêu cầu xác nhận và thiết kế cần review được ghi đủ.
- [x] CHK003 · FR/AC/AT có mã, truy vết hai chiều và kết quả kiểm được.
- [x] CHK004 · Migration phân loại exact legacy, stop, cutover, parity và down từ chối khi mất dữ liệu.
- [x] CHK005 · Quy tắc missing, zero, precondition, A→B→A, lỗi và rollover được định nghĩa. `expectedRevision` có ma trận caller.
- [x] CHK006 · Contract PM/DEV giữ scope, tuần/evidence, replay và chỉ rõ các điểm rộng hơn horizon UI.
- [x] CHK007 · Dashboard có nguồn, phạm vi, tử/mẫu và nghĩa của total allocated khi declaration thiếu.
- [x] CHK008 · Tác vụ A–D có dependency và mốc kiểm độc lập, Quickstart có clone, race, Chrome và regression.

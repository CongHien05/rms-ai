# Checklist chất lượng yêu cầu — Milestone 011

**Mục đích:** Tác giả đối chiếu tính đầy đủ và nhất quán của hồ sơ Gate 2 ngày 06/12/2026. Trạng thái hoàn thành ở đây là kiểm tài liệu. Technical Lead review các mặc định kỹ thuật; kết quả chạy từng AT ghi riêng. [Spec](../spec.md) · [Decision Log](../../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-milestone-011) · [Checklist nghiệm thu](acceptance.md).

## Phạm vi và truy vết

- [x] CHK001 · Có kịch bản kiểm độc lập cho ba nhu cầu P0, ranh giới P1 và đưa trend lên P0. [Spec](../spec.md).
- [x] CHK002 · D011-01–D011-06 đối chiếu đúng thay đổi từ Gate 1, phân biệt nội dung brief và phương án kỹ thuật. [Research](../research.md).
- [x] CHK003 · 13 FR có 13 AC tương ứng, có nguồn US/AC và 20 AT quan sát được; AC-US-01-01 giữ OPEN. [Spec](../spec.md) · [Acceptance](acceptance.md).

## Phục hồi, dữ liệu và quyền

- [x] CHK004 · Ghi đủ canonical bytes, provenance, các trạng thái freshness và quy tắc chuyển ngày. [Snapshot](../contracts/snapshot-freshness.md).
- [x] CHK005 · Owner, scope, lỗi, replay, timeout, race và tương thích caller được quy định và có test. [Risk API](../contracts/risk-assessment-api.md).
- [x] CHK006 · Migration additive, restore/down trên clone, data limit và probe hiệu năng được mô tả. [Data model](../data-model.md).

## Trải nghiệm và nghiệm thu

- [x] CHK007 · Công thức mẫu số 0, latest unscored, không xác định được freshness và nhóm portfolio giao nhau đã rõ. [Portfolio](../contracts/portfolio-api.md).
- [x] CHK008 · Comparison/trend xử lý score 0, unscored, thiếu XAI, khác model/schema, và nêu giới hạn diễn giải. [Risk API](../contracts/risk-assessment-api.md#so-sánh-và-trend).
- [x] CHK009 · Có 16 task theo A/B/C/D, mốc kiểm được, Quickstart cho closed-loop và cách xác minh baseline độc lập. [Tasks](../tasks.md) · [Quickstart](../quickstart.md).

# Release 011 — AI Risk Intelligence & Portfolio Dashboard

Baseline 010 là `1f532f361fc3505e9c2df6d3502634da7317bb9b`. Technical Lead chấp thuận có điều kiện và người phụ trách cho phép phát hành sau khi Final Review đạt. Gate 3 đã hoàn tất 16/16 task P0, 13/13 FR/AC và 20/20 AT. [Báo cáo Gate 3](milestone-011-risk-intelligence-gate3.md) · [Ma trận yêu cầu](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md).

## Nội dung phiên bản

- **Assessment bất biến.** Lưu đúng canonical snapshot UTF-8 gửi FastAPI cùng SHA-256, provenance, ngày Việt Nam và hai timestamp UTC. Prediction chỉ trả thành công sau commit. Inference lỗi và ghi lỗi có nhánh riêng. `unscored` giữ probability và modelVersion `null`.
- **Idempotency và thứ tự.** Unique theo Project–Actor–Request. Hai request cùng key có thể cùng gọi inference, SQL chỉ commit một row. Replay đọc lại kết quả đã lưu sau kiểm quyền. Xếp latest theo thời điểm capture và ID dù thời điểm hoàn tất đảo thứ tự.
- **Freshness và lịch sử.** PM owner xem lịch sử, detail, XAI, comparison và trend. Freshness so input model, ngày Việt Nam và model/schema tại `asOf`, có trạng thái riêng khi chưa xác minh được. So sánh định lượng áp dụng cho cặp tương thích, hiển thị delta theo điểm phần trăm. Trend ngắt ở unscored và ở ranh giới model/schema không tương thích.
- **Danh mục PM V4.** Tổng hợp Project/Sprint/Task thật theo owner, tiến độ `DONE / tổng Task`, latest và trạng thái Risk. Quan hệ với Project được kiểm phía server cho history, detail và comparison. Dashboard chỉ đọc. Prototype có lối truy cập riêng.

[Kiến trúc và ERD](../../chapter-05-ai-for-software-design-architecture/docs/risk-intelligence-architecture-011.md) · [Risk API](../../specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Portfolio API](../../specs/011-ai-risk-intelligence/contracts/portfolio-api.md).

## Final Review và bằng chứng

Đối chiếu SHA-256 của 315 tệp trong manifest Gate 3 trước khi đồng bộ tài liệu, 21 tệp evidence và ba artifact AI. Review giữ nguyên mã ứng dụng và suite Gate 3, dùng lại hồi quy **357/357** (68 Frontend, 220 Backend unit, 54 HTTP E2E với doubles, 15 AI), gồm toàn bộ 347 ca baseline. Build/lint Backend và Frontend được chạy lại. [Checklist nghiệm thu](../../specs/011-ai-risk-intelligence/checklists/acceptance.md) · [Checksum tham chiếu](../../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

Final Review chạy thêm Chrome, MariaDB và FastAPI trên schema riêng. DEV commit `DONE` khi lượt Risk còn chờ, assessment giữ snapshot trước thay đổi và lần đọc sau báo cần đánh giá lại với tiến độ `1/2`. Đảo đầu mốc/đích đảo dấu các delta. GET lịch sử của Project cũ bị trì hoãn không cập nhật màn Project mới. Kết quả bổ sung lưu ở `.local/mvp011/release/final-invariants-result.json`.

| AT | Bằng chứng đối chiếu |
| --- | --- |
| 01 | Clone 010, digest bảng cũ, backup/restore, down/up, FK/index/unique và Backend 010 trên schema additive. |
| 02–04 | Blob, SHA-256, bội số Task và feature/XAI từ FastAPI thật. Hai nhánh unscored, upstream offline và các lỗi/giới hạn hợp đồng có kiểm Runtime và suite. |
| 05–07 | Giao dịch rollback, mất xác nhận commit, retry, hai request cùng key, response đảo thứ tự, tie-break và độ phân giải microsecond. |
| 08–10 | Task thay đổi trong lúc inference chờ, snapshot vẫn đúng, chuyển ngày Việt Nam, model identity, kiểm lại session/owner và cách ly Project/role. |
| 11–12 | Lịch sử giữ nguyên sau reload/login, đúng phạm vi Project, cursor và provenance của detail. |
| 13–16 | So sánh score/feature/logit, nhánh thiếu hoặc khác schema, freshness sau DEV và các trường không ảnh hưởng input. Trend ngắt tại unscored hoặc điểm không tương thích. |
| 17 | Oracle SQL ở fixture PM có 9 Project, 9 Sprint và 27 Task, gồm 5 DONE. Danh mục giữ scope khi đổi trang và không gửi inference. |
| 18–19 | Chrome tại 1366×768 và 390 px qua MariaDB/FastAPI thật. Luồng HR → PM → DEV → PM, history/comparison/trend, lỗi FastAPI và hai chiều tương thích UI/Backend 010–011. |
| 20 | Regression, build/lint, SHA-256 AI, whitespace, links và truy vết. |

Minh chứng Gate 3 nằm tại `.local/mvp011/gate3/evidence/`, gồm ba kết quả runtime, candidate manifest và 18 ảnh PNG trong `chrome/`. Tệp cấu hình thực thi, dữ liệu DB, cache, bí mật và ảnh ở ngoài Git. [Bằng chứng Chapter 8](../../chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3).

## Triển khai và rollback

`AddRiskAssessments1791280000000` nâng schema từ 9 lên 10 migration và tạo `risk_assessments` rỗng. Migration đã được kiểm trên clone 010 với digest dữ liệu cũ và khả năng đọc/ghi bằng Backend 010. Khi triển khai, backup và xác minh đích, áp dụng schema trước khi mở Backend 011 cho ghi Risk, sau đó nâng Frontend. Trong lúc chuyển phiên bản tránh đưa các lượt đánh giá mới vào 010 vì lần gọi đó chưa có persistence. [Lược đồ](../../specs/011-ai-risk-intelligence/data-model.md) · [Kế hoạch rollout](../../specs/011-ai-risk-intelligence/plan.md#transaction-consistency-và-rollout).

Rollback ứng dụng có thể giữ schema additive. **Rollback schema bằng `down` xóa bảng `risk_assessments` và toàn bộ assessment đã lưu trong 011.** Chỉ thử `down` trên clone. Khi cân nhắc rollback schema ngoài môi trường thử nghiệm, cần backup và phương án phục hồi đã kiểm chứng. Final Review không chạy migration trên database người phụ trách.

## Giới hạn còn lại

- Dự báo bàn giao Project `AC-US-01-01` vẫn **OPEN**. `synthetic-logreg-v1` chấm tín hiệu trễ Task D+1–D+7 trong phạm vi **PROPOSED DEMO** và chưa được calibration trên dữ liệu thật.
- Biến động Risk mô tả snapshot và điểm mô hình. Availability nhiều tuần chưa hỗ trợ. PM chủ động đánh giá, chưa có scheduled inference hay tự động dọn lịch sử. Milestone 012 cần yêu cầu riêng.

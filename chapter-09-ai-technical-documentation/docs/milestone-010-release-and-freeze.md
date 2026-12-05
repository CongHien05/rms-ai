# Bàn giao Milestone 010 — Release và Feature & UI Freeze

Người phụ trách cho phép phát hành sau Final Review và Technical Lead duyệt có điều kiện. Baseline 009 là `3383bc3bb0f1a018d7b9e2ed909d51559b442565`. [Đặc tả 010](../../specs/010-task-assignment-closed-loop/spec.md) · [Minh chứng](../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

## Final Review

- So SHA-256 của 276 tệp ứng dụng/kiểm thử và 10 tệp bằng chứng với manifest Gate 3. Tái sử dụng 347/347 test, 18/18 task, 11/11 FR, 11/11 AC và 16/16 AT. Các test PM PATCH gửi `expectedRevision` theo hợp đồng mới, giữ assertion về ownership, Task/Sprint, status, deadline, giờ, omit/null và lỗi. [Baseline và thay đổi caller](../../chapter-08-ai-software-testing/README.md#regression-và-caller-pm-patch).
- Migration trên clone giữ 18 Task chưa phân công cùng Allocation lịch sử, xác minh FK/index, restore, `down` và migrate lại. Fixture 007 và showcase 008/009 tương thích. Schema `down` có thể xóa dữ liệu Assignment/revision mới. Khôi phục production cần backup/restore đã kiểm chứng. [Mô hình dữ liệu](../../specs/010-task-assignment-closed-loop/data-model.md).
- PM ownership, DEV scope và eligibility được xác minh theo hợp đồng. Đường ghi Task kiểm quyền và revision sau khóa, cập nhật đúng cột, giữ revision khi no-op, chặn replay stale và giữ Allocation/Availability. [Transaction contract](../../specs/010-task-assignment-closed-loop/plan.md#transaction-và-lock-ordering).
- Chrome với MariaDB/FastAPI thật xác nhận tiến độ Sprint `0/2 → 1/2` và snapshot mới sau khi DEV hoàn thành Task. Hai kết quả `scored` của fixture synthetic đến từ inference thật. Giữ nhãn kết quả trước, ba artifact AI và Design System V4. [Chrome và Risk](../../chapter-08-ai-software-testing/README.md#chrome-và-hai-snapshot-risk).

## Trạng thái yêu cầu và giới hạn

| Yêu cầu | Trạng thái bàn giao |
| --- | --- |
| AC-US-05-02 | Đạt trong lát cắt 009 gồm tạo Employee và Skill, gắn Skill và cập nhật Availability tuần hiện tại. HR rename/unlink tiếp tục deferred. |
| AC-US-06-02 | Đạt trong 010. DEV đọc các Task được giao và ngữ cảnh Project/Sprint cần cho các Task đó. |
| AC-US-06-04 | Đạt trong 010 cho cập nhật `status` trên Task hiện được giao, theo ma trận đã duyệt. |
| AC-US-01-01 | **OPEN** cho dự báo bàn giao toàn Project. Risk hiện chấm khả năng Task trễ hạn trong cửa sổ D+1–D+7 trên fixture synthetic. |
| Availability và AI | Availability nhiều tuần chưa hỗ trợ. Huấn luyện và hiệu chỉnh mô hình bằng dữ liệu thật thuộc Post-MVP. PM chủ động đánh giá lại Risk, ứng dụng chưa có realtime invalidation. |

## Feature & UI Freeze

Freeze đang có hiệu lực sau khi PR 010 được merge và xác minh trên `main` tại `f1028ec6b613240cf6fd286263b3a528703a6637`. Mốc này kết thúc chuỗi release **001–010** cho phạm vi đồ án đã duyệt. Chỉ mở hotfix nếu phát hiện lỗi ảnh hưởng demo, bảo mật hoặc tính toàn vẹn dữ liệu. [Startup và walkthrough hiện hành](product-walkthrough.md).

Giữ manifest, kết quả MariaDB/Chrome và ảnh minh chứng ngoài Git tại `.local/mvp010/gate3-task-workflow/evidence/`. Hồ sơ SHA và PR sau merge được lưu trong `release-verification.json` ở cùng thư mục.

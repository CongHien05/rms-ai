# RMS-AI

RMS-AI hỗ trợ PM đánh giá tín hiệu trễ hạn Task, kiểm tra phương án phân bổ và theo dõi công việc sau khi triển khai. Milestone **001–010 đã phát hành**, Feature & UI Freeze đang có hiệu lực. [Ma trận yêu cầu hiện hành](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Bàn giao release 010](chapter-09-ai-technical-documentation/docs/milestone-010-release-and-freeze.md).

## MVP hiện hành

- **PM** làm việc trên Project mình sở hữu, quản lý Sprint/Task, đánh giá Risk, đọc XAI, chạy Recommendation hoặc Optimization, mô phỏng What-if và lưu ACCEPT/REJECT. Apply là thao tác riêng. PM có thể giao hoặc đổi người phụ trách Task theo điều kiện Allocation đã Apply, xem tiến độ và chủ động đánh giá lại Risk.
- **HR** tạo Employee, Skill, gắn Skill và khai báo/cập nhật Availability tuần hiện tại. Workspace hiển thị giờ khai báo, đã phân bổ và còn lại. AC-US-05-02 đạt trong lát cắt 009.
- **DEV** xem hồ sơ, Skill, quỹ giờ và các Allocation đã Apply của mình. DEV xem ngữ cảnh Project/Sprint/Task được giao và cập nhật `status` theo ma trận 010. AC-US-06-02 và AC-US-06-04 đạt trong phạm vi này.
- **Bản minh họa** có lối vào riêng từ danh sách Project. Lựa chọn trong bản minh họa không tạo bản ghi nghiệp vụ.

**AI Risk — PROPOSED DEMO.** `synthetic-logreg-v1` ước lượng rủi ro có ít nhất một Task mở đến hạn D+1…D+7 chưa hoàn tất vào cuối ngày hạn. XAI biểu diễn đóng góp vào điểm mô hình. Dự báo bàn giao Project (AC-US-01-01) vẫn mở. Real-data training và calibration thuộc Post-MVP. [Phương pháp và checksum](ai-service/README.md).

## Chạy demo trên Windows

Dùng **Node 24 LTS (từ 24.15.0)**, Python 3.12, VS Code, XAMPP MariaDB và Chrome. Máy hiện tại có launcher local cho cả bốn tiến trình, tạo schema showcase riêng với ngày và tuần của lượt demo. [Startup và khôi phục showcase](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows) · [Kịch bản quay demo và bảo vệ](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#kịch-bản-walkthrough). Runbook 007 vẫn lưu quy trình của mốc lịch sử. [Mốc 007](specs/007-mvp-finalization/quickstart.md).

## Kiến trúc và kiểm thử

- `frontend/` chứa React/TypeScript/Vite. `backend/` chứa NestJS, Auth/RBAC, nghiệp vụ và TypeORM. `ai-service/` chứa FastAPI Risk và các artifact cố định. [Kiến trúc gốc 007](chapter-05-ai-for-software-design-architecture/docs/mvp-architecture-007.md) · [Hợp đồng mở rộng 010](specs/010-task-assignment-closed-loop/plan.md)
- `specs/` lưu đặc tả, hợp đồng và kiểm tra nghiệm thu. `.specify/` và `.agents/` hỗ trợ Hybrid SDD. `chapter-*/` giữ hồ sơ theo học phần. [Constitution 1.0.0](.specify/memory/constitution.md) · [Chỉ mục và trạng thái](COURSE_PROGRESS.md)
- Release 010 đạt 347/347 test tự động. Bằng chứng MariaDB thật và Chrome ba vai trò được ghi riêng. [Lệnh kiểm thử](specs/010-task-assignment-closed-loop/quickstart.md#1-baseline-môi-trường-và-migration) · [Bằng chứng runtime và regression](chapter-08-ai-software-testing/README.md)

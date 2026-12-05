# RMS-AI

RMS-AI hỗ trợ PM đánh giá tín hiệu trễ hạn Task, theo dõi danh mục Project và kiểm tra phương án phân bổ. Phiên bản **011 — AI Risk Intelligence & Portfolio Dashboard** bổ sung đánh giá Risk có lưu lịch sử và dashboard danh mục PM. [Ma trận yêu cầu hiện hành](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Release notes 011](chapter-09-ai-technical-documentation/docs/milestone-011-release-notes.md).

## MVP hiện hành

- **PM** xem danh mục Project mình sở hữu, số lượng Sprint/Task, tỷ lệ Task hoàn thành và độ mới của kết quả Risk. Trong Project, PM quản lý Sprint/Task, đọc lịch sử Risk và XAI, so sánh hai lượt tương thích và xem xu hướng. PM vẫn chủ động chạy Risk, Recommendation, Optimization và What-if. ACCEPT/REJECT, Apply và Assignment là các thao tác riêng với điều kiện hiện hành.
- **HR** tạo Employee, Skill, gắn Skill và khai báo/cập nhật Availability tuần hiện tại. Workspace hiển thị giờ khai báo, đã phân bổ và còn lại. AC-US-05-02 đạt trong lát cắt 009.
- **DEV** xem hồ sơ, Skill, quỹ giờ và các Allocation đã Apply của mình. DEV xem ngữ cảnh Project/Sprint/Task được giao và cập nhật `status` theo ma trận 010. AC-US-06-02 và AC-US-06-04 đạt trong phạm vi này.
- **Bản minh họa** có lối vào riêng từ danh sách Project. Lựa chọn trong bản minh họa không tạo bản ghi nghiệp vụ.

**AI Risk — PROPOSED DEMO.** `synthetic-logreg-v1` ước lượng rủi ro có ít nhất một Task mở đến hạn D+1…D+7 chưa hoàn tất vào cuối ngày hạn. XAI biểu diễn đóng góp vào điểm mô hình. So sánh và xu hướng phản ánh các snapshot, chưa xác lập quan hệ nhân quả. Dự báo bàn giao Project (`AC-US-01-01`) vẫn **OPEN**. Huấn luyện và hiệu chỉnh với dữ liệu thật thuộc Post-MVP. PM chủ động chạy Risk, chưa có scheduled inference. Availability tiếp tục giới hạn ở tuần hiện tại. [Phương pháp và checksum](ai-service/README.md).

## Chạy demo trên Windows

Dùng **Node 24 LTS (từ 24.15.0)**, Python 3.12, MariaDB và Chrome. Tạo schema showcase riêng, áp dụng đủ 10 migration và seed fixture trước khi mở Backend 011. [Startup Windows](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows) · [Kịch bản walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#kịch-bản-walkthrough).

## Kiến trúc và kiểm thử

- `frontend/` chứa React/TypeScript/Vite. `backend/` chứa NestJS, Auth/RBAC, nghiệp vụ và TypeORM. `ai-service/` chứa FastAPI Risk và các artifact cố định. [Kiến trúc và ERD 011](chapter-05-ai-for-software-design-architecture/docs/risk-intelligence-architecture-011.md) · [Risk API](specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Portfolio API](specs/011-ai-risk-intelligence/contracts/portfolio-api.md).
- `specs/` lưu đặc tả, hợp đồng và kiểm tra nghiệm thu. `.specify/` và `.agents/` hỗ trợ Hybrid SDD. `chapter-*/` giữ hồ sơ theo học phần. [Constitution 1.0.0](.specify/memory/constitution.md) · [Chỉ mục và trạng thái](COURSE_PROGRESS.md)
- Phiên bản 011 đạt 357/357 test tự động, gồm 347 ca baseline. [Lệnh tái lập](specs/011-ai-risk-intelligence/quickstart.md#5-runner-và-kết-quả-gate-3) · [Bằng chứng MariaDB, Chrome và FastAPI](chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3).

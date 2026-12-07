# RMS-AI

RMS-AI hỗ trợ PM đánh giá tín hiệu trễ hạn Task, theo dõi danh mục Project và kiểm tra phương án phân bổ. **012 — Multi-week Resource Planning** bổ sung khai báo quỹ giờ theo Employee–Week, tổng hợp bốn tuần cho HR và lập phương án theo tuần cho PM. [Ma trận yêu cầu hiện hành](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Release notes 012](chapter-09-ai-technical-documentation/docs/milestone-012-release-notes.md).

## MVP hiện hành

- **PM** xem danh mục Project mình sở hữu, số lượng Sprint/Task, tỷ lệ Task hoàn thành và độ mới của kết quả Risk. Trong Project, PM quản lý Sprint/Task, đọc lịch sử Risk và XAI, so sánh hai lượt tương thích và xem xu hướng. PM vẫn chủ động chạy Risk, Recommendation, Optimization và What-if. ACCEPT/REJECT, Apply và Assignment là các thao tác riêng với điều kiện hiện hành.
- **HR** tạo Employee, Skill, gắn Skill và duy trì Availability từ tuần Việt Nam hiện tại đến ba tuần sau. HR đọc lịch sử và theo dõi giờ khai báo, đã phân bổ, còn lại, tỷ lệ sử dụng và số người thiếu khai báo.
- **DEV** xem hồ sơ, Skill, quỹ giờ và các Allocation đã Apply của mình. DEV xem ngữ cảnh Project/Sprint/Task được giao và cập nhật `status` theo ma trận 010. AC-US-06-02 và AC-US-06-04 đạt trong phạm vi này.
- **Bản minh họa** có lối vào riêng từ danh sách Project. Lựa chọn trong bản minh họa không tạo bản ghi nghiệp vụ.

**AI Risk — PROPOSED DEMO.** `synthetic-logreg-v1` ước lượng rủi ro có ít nhất một Task mở đến hạn D+1…D+7 chưa hoàn tất vào cuối ngày hạn. XAI biểu diễn đóng góp vào điểm mô hình. So sánh và xu hướng phản ánh các snapshot, chưa xác lập quan hệ nhân quả. Dự báo bàn giao Project (`AC-US-01-01`) vẫn **OPEN**. Huấn luyện và hiệu chỉnh với dữ liệu thật thuộc Post-MVP. PM chủ động chạy Risk, chưa có scheduled inference. Optimizer xử lý từng tuần. HR rename/unlink tiếp tục deferred. [Phương pháp và checksum](ai-service/README.md).

## Chạy demo trên Windows

Dùng **Node 24 LTS (từ 24.15.0)**, Python 3.12, MariaDB và Chrome. Tạo schema showcase riêng, áp dụng đủ 11 migration và seed fixture nhiều tuần trước khi mở Backend. [Startup Windows](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows) · [Kịch bản walkthrough](chapter-09-ai-technical-documentation/docs/product-walkthrough.md#kịch-bản-walkthrough).

## Kiến trúc và kiểm thử

- `frontend/` chứa React/TypeScript/Vite. `backend/` chứa NestJS, Auth/RBAC, nghiệp vụ và TypeORM. `ai-service/` chứa FastAPI Risk và các artifact cố định. [Kiến trúc và ERD 012](chapter-05-ai-for-software-design-architecture/docs/resource-planning-architecture-012.md) · [HR API](specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Risk API](specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Portfolio API](specs/011-ai-risk-intelligence/contracts/portfolio-api.md).
- `specs/` lưu đặc tả, hợp đồng và kiểm tra nghiệm thu. `.specify/` và `.agents/` hỗ trợ Hybrid SDD. `chapter-*/` giữ hồ sơ theo học phần. [Constitution 1.0.0](.specify/memory/constitution.md) · [Chỉ mục và trạng thái](COURSE_PROGRESS.md)
- Bộ kiểm thử 012 đạt 364/364, gồm 357 ca baseline và 7 ca mới. [Lệnh tái lập](specs/012-multi-week-resource-planning/quickstart.md) · [Hồ sơ kiểm thử](chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3).

## Đóng góp & Công cụ hỗ trợ

- **Thành viên:** `CongHien05` (`Công Hiền`), `CRISS NGUYEN`.
- **Công cụ AI tham gia:** **Antigravity**, **Cursor** (cải tổ UI/UX Enterprise, bộ dữ liệu Showcase & kiểm thử phát hành) và **Codex** (các milestone `001`–`012`). Xem chi tiết tại [CONTRIBUTORS.md](CONTRIBUTORS.md) · [Báo cáo UI/UX Overhaul](chapter-09-ai-technical-documentation/docs/ui-ux-overhaul-report.md) · [Báo cáo Enterprise Showcase](chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md).

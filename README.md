# RMS-AI

RMS-AI hỗ trợ PM đánh giá tín hiệu trễ hạn Task, xem phương án phân bổ nhân sự và kiểm tra tác động trước khi quyết định. [Ma trận yêu cầu và giới hạn](chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-007.md).

## MVP hiện hành

- **PM** vào danh sách Project thật sau đăng nhập. Trên Project được cấp quyền, PM xem Sprint/Task, chấm Risk, đọc XAI, dùng Recommendation hoặc Optimization, chạy What-if rồi lưu ACCEPT/REJECT. Apply là thao tác riêng, chỉ ghi thay đổi khi điều kiện nghiệp vụ đạt. Lịch sử vẫn có sau reload.
- **HR** xem Employee, Skill, Availability khai báo, đã phân bổ và còn lại. Workspace chỉ đọc. API duy trì Employee/Skill/link nằm trong phạm vi tối thiểu, AC-US-05-02 vẫn partial.
- **DEV** xem hồ sơ và Skill của chính mình. AC-US-06-02 về ngữ cảnh công việc chưa triển khai.
- **Bản minh họa** có lối vào riêng từ danh sách Project. Lựa chọn trong bản minh họa không tạo bản ghi nghiệp vụ.

**AI Risk — PROPOSED DEMO.** `synthetic-logreg-v1` ước lượng rủi ro có ít nhất một Task mở đến hạn D+1…D+7 chưa hoàn tất vào cuối ngày hạn. XAI biểu diễn đóng góp vào điểm mô hình. Dự báo bàn giao Project (AC-US-01-01) vẫn mở. Real-data training và calibration thuộc Post-MVP. [Phương pháp và checksum](ai-service/README.md).

## Chạy demo trên Windows

Dùng **Node 24 LTS (từ 24.15.0)**, Python 3.12, MariaDB dev/demo loopback và Chrome. Runbook hướng dẫn cài đúng lockfile, cấp cấu hình bí mật ngoài Git, tạo schema riêng, migration, seed, khởi động DB/FastAPI/NestJS/Vite và diễn tập đủ ba role. Cấu hình demo dùng `backend/.env.demo` ở checkout riêng. [Cài đặt và xử lý lỗi](specs/007-mvp-finalization/quickstart.md) · [Kịch bản bảo vệ](specs/007-mvp-finalization/demo-rehearsal.md).

## Kiến trúc và kiểm thử

- `frontend/` chứa React/TypeScript/Vite. `backend/` chứa NestJS, Auth/RBAC, các nghiệp vụ và TypeORM. `ai-service/` chứa FastAPI Risk và các artifact cố định. [Kiến trúc, ERD, sequence và patterns](chapter-05-ai-for-software-design-architecture/docs/mvp-architecture-007.md)
- `specs/` lưu đặc tả, hợp đồng và kiểm tra nghiệm thu. `.specify/` và `.agents/` hỗ trợ Hybrid SDD. `chapter-*/` giữ hồ sơ theo học phần. [Constitution 1.0.0](.specify/memory/constitution.md) · [Chỉ mục và trạng thái](COURSE_PROGRESS.md)
- Chạy build, lint và test tại Backend và Frontend. Backend có thêm HTTP E2E. AI kiểm bằng Python unittest và checksum artifact. [Lệnh kiểm thử](specs/007-mvp-finalization/quickstart.md#5-full-regression-và-checksum) · [Bằng chứng runtime và regression](chapter-08-ai-software-testing/README.md)

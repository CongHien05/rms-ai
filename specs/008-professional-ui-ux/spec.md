# Milestone 008 — Nâng cấp UI/UX RMS-AI

Phạm vi PROPOSED UI theo brief đã được người phụ trách và Technical Lead chốt. Baseline `e2400b8e11c1ad4c5e84d6ca2917a080b04ee2c4`, 317 ca. Kiểm thử và review UI trực tiếp thuộc Gate 3.

| Tiêu chí | Hành vi quan sát được | Truy vết |
| --- | --- | --- |
| 008-01 | Login và shell dùng chung nhận diện, chỉ có điều hướng thực theo vai trò. Giữ xác thực, validation, lỗi và đăng xuất hiện hành. | US-07, AC-US-07, Auth 002 |
| 008-02 | PM sau login thấy danh sách được cấp quyền, tổng số từ danh sách API và tìm theo tên. Mỗi Project có đường vào Sprint/Task và Risk. Bản minh họa tách khỏi luồng thật. | MVP 007 |
| 008-03 | Workspace có sáu tab. Chuyển tab giữ dữ liệu và không tự gửi yêu cầu ghi. Chuyển Project dùng state riêng. Reload giữ Project và đọc được lịch sử. | US-01–04, What-if 001, Decision 003, Apply 006 |
| 008-04 | Risk hiển thị xác suất thật, ngày đánh giá, cửa sổ D+1…D+7, phiên bản mô hình, feature và đóng góp có dấu khi có giải thích hợp lệ. Có trạng thái chưa chấm, lỗi và retry. | AC-004-01/02/03/06/08 |
| 008-05 | PM xem Recommendation và Optimization theo tuần, thấy kỹ năng, nguồn lực, số giờ đáp ứng và thiếu. What-if giữ ngữ cảnh đã chọn, hiển thị giờ trước/sau theo API, quyết định ACCEPT/REJECT riêng với Apply và có lịch sử. | AC-US-02/03/04, 001/003/005/006 |
| 008-06 | HR xem nhân sự, kỹ năng và quỹ tuần, phân biệt chưa khai báo và 0 giờ. DEV xem hồ sơ, kỹ năng và trạng thái Công việc hiện hành. | AC-US-05-01/03/04, AC-US-06-01, Auth 002 |
| 008-07 | Chrome ở 1920/1440/1280, tablet và 390 px đọc và thao tác được. Các trạng thái rỗng, tải, lỗi, thành công và focus hiển thị rõ. So sánh ảnh BEFORE/AFTER và nghiệm thu runtime trên schema cô lập. | Brief 008 |

Nguồn: [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md).

CONFIRMED: hợp đồng runtime 001–007, PM chủ động quyết định và Apply theo điều kiện riêng. PROPOSED DEMO: mô hình synthetic và phạm vi Task, đề xuất/mô phỏng theo quỹ giờ. TBD: tiêu chí phân mức rủi ro, dự báo bàn giao Project (AC-US-01-01), HR CRUD đầy đủ (AC-US-05-02 partial), phân việc DEV (AC-US-06-02). Thay đổi gồm Frontend, hồ sơ và CLI seed showcase kèm test phục vụ demo local ở Revision V3/V4. API runtime, schema và artifact AI giữ nguyên.

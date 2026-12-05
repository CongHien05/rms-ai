# Milestone 008 — Final Visual Refinement V4

Sau vòng review V3, người phụ trách yêu cầu tinh chỉnh có giới hạn. Giữ nguyên App Shell, nhận diện và giao diện đăng nhập. Dùng schema showcase riêng cho kiểm thử ghi.

- Tổng quan Workspace dùng danh sách Project có quyền để chọn dự án và mở công cụ. Tổng quan Project lấy tổng Sprint và số Task, hoàn thành, bị chặn, tiến độ của Sprint đang chọn. Risk chỉ chạy khi PM chủ động yêu cầu.
- Recommendation ghi rõ mẫu số của thanh đáp ứng. Optimization tổng hợp giờ cần, đáp ứng, thiếu và tỷ lệ từ kết quả. What-if đối chiếu snapshot và tác động giả định, sau đó tách quyết định và Apply.
- XAI giữ dữ liệu contribution bằng 0 trong phần chi tiết theo AC-004-07. HR tìm theo tên/kỹ năng từ danh sách sẵn có. History giữ các trạng thái và trường hiện có. [Bằng chứng V3](visual-revision-v3.md) · [Đặc tả Risk 004](../004-ai-risk-prediction-enhancement/spec.md).

## Kết quả

**VISUAL REVISION V4 — APPROVED BY TECHNICAL LEAD**

| Bề mặt | Nguồn dữ liệu và quyết định hiển thị |
| --- | --- |
| Workspace | Dùng `GET /projects` cho tổng số và bộ chọn theo tên. Các lối vào Risk, Nguồn lực và What-if mở đúng Project. Lượt Chrome xác nhận điều hướng và bộ chọn không tự gọi chấm Risk. |
| Project Overview | Tổng Sprint đến từ danh sách Sprint của Project. Tổng Task, hoàn thành, bị chặn và tiến độ đến từ các Task đã tải của Sprint đang chọn. Màn hình trình bày đường đi từ Risk qua Nguồn lực, What-if, Decision và Apply. Điểm Risk thuộc panel đánh giá. |
| Recommendation và Optimization | Thanh Recommendation biểu diễn giờ đề xuất / tổng giờ cần. Tổng giờ cần của Optimization bằng số đơn vị đáp ứng cộng số đơn vị thiếu từ phản hồi. Tỷ lệ dùng cùng mẫu số, ẩn khi mẫu số bằng 0. Kết quả từng kỹ năng tiếp tục dùng số giờ chính xác. |
| What-if và Apply | Chênh lệch là giả định trừ giá trị trước, dùng giờ chính xác khi phản hồi có cung cấp. Sau Accept, Apply nằm phía trên form mô phỏng đã thu gọn. Phiếu Apply chỉ hiện khi server xác nhận và dùng nhân sự từ ngữ cảnh đã đối chiếu ID, kỹ năng, tuần và giờ thực ghi. |
| Risk và lịch sử | XAI có trục 0 và thang logit hai chiều. Yếu tố bằng 0 nằm trong chi tiết. Lịch sử thêm số giờ và tuần từ API. Tên nhân sự/kỹ năng trong hai lịch sử được hoãn vì endpoint trả định danh. |
| HR và DEV | HR lọc client-side, thanh biểu diễn đã phân bổ / khai báo; phân biệt 0 giờ và chưa khai báo. DEV thấy rõ phạm vi xem hồ sơ, kỹ năng và trạng thái công việc. |

## Kiểm tra kỹ thuật

**326/326 ca đạt**, gồm 324 ca trước V4 và hai ca mới về hiệu số chính xác và tổng hợp giờ. Kết quả theo lớp gồm 61 Frontend, 198 Backend unit, 52 Backend HTTP E2E với test double và 15 AI. Frontend và Backend build/lint đạt. Ba SHA-256 của artifact AI khớp tham chiếu. [Checksum tham chiếu](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

## Chrome và nghiệm thu ảnh

Chrome 158.0.8127.108 chạy qua Vite, NestJS, MariaDB 10.4.32 và FastAPI trên Windows. Kiểm PM → Risk/XAI → Recommendation/Optimization → What-if → ACCEPT/REJECT → Apply → reload → lịch sử, rồi đối chiếu HR và DEV. Kiểm giữ bản nháp Task, kết quả và trạng thái khi chuyển mục, cách ly Project, RBAC, lỗi FastAPI và retry. Đối chiếu SQL xác nhận What-if và ACCEPT chưa ghi phân bổ. Apply lặp có một bản ghi. HR đọc 16 giờ khai báo, 2 giờ đã phân bổ và 14 giờ còn lại, đồng thời phân biệt hồ sơ 0 giờ và chưa khai báo.

Đã xem 15 ảnh tại 1366×768 và kiểm thêm ở 1920×1080 và 390×844. Ở 1366×768, Tổng quan Project hiển thị đủ các chỉ số chính, tóm tắt Optimization xuất hiện ngay sau form, nút Apply nằm trong khung nhìn sau Accept. Phiếu áp dụng hiển thị nhân sự, kỹ năng, số giờ, tuần và lối vào hai màn liên quan. Bảng dài và chi tiết XAI có thể cuộn dọc.

Hồ sơ máy local tại `.local/mvp008-v4/index.html` và dữ liệu chạy tại `.local/mvp008-v4/after/result.json`. Tệp `.local/mvp008-v4/RMS-AI-V4-1366.zip` đã kiểm nội dung, có đúng 15 tệp PNG 1366×768 ở thư mục gốc của ZIP.

## Phiên review

Mở `http://127.0.0.1:5195` bằng Chrome. Tài khoản demo nằm tại `.local/mvp008-v4/private/review-accounts.txt`. Fixture review dùng schema showcase mới, riêng với lượt kiểm thử đã Apply và với fixture 007. PM mở **Hệ thống cổng thanh toán** để thử theo [kịch bản showcase](visual-revision-v3.md#showcase).

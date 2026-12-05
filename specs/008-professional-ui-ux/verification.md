# Nghiệm thu Milestone 008

Báo cáo này lưu bằng chứng Gate 3 kỹ thuật trước khi người phụ trách yêu cầu sửa giao diện. [Revision V3 và phiên review showcase](visual-revision-v3.md).

## Thiết kế và phạm vi

Sidebar navy, nội dung nền sáng, header có vị trí và vai trò phiên, nút Đăng xuất trực tiếp. Login dùng cùng nhận diện. CSS định nghĩa palette, spacing 4–32 px, bán kính 8/12 px, kích cỡ chữ phân cấp và font Inter nếu có sẵn, sau đó dùng font hệ thống hỗ trợ tiếng Việt. Icon nét viền nội bộ, với bố cục tablet hẹp hơn và mobile chuyển thanh điều hướng lên đầu trang. [Token](../../frontend/src/index.css) · [Shell](../../frontend/src/layout/AppShell.tsx) · [Icon](../../frontend/src/layout/Icon.tsx).

| Màn hình | Đối chiếu thiết kế trên Chrome |
| --- | --- |
| Login | Hai vùng cân đối, nhãn và lỗi tách rõ, logo và mô tả mục đích xuất hiện cùng form. |
| PM và Sprint | Danh sách có tổng số từ API, tìm theo tên có hoặc không dấu. Tổng quan hiển thị tiến độ của Sprint đang chọn từ Task đã tải. Sprint và Task có panel riêng. |
| Risk/XAI | Xác suất dùng màu trung tính, metadata theo lượt đánh giá, đồ thị hai chiều dùng giá trị logit có dấu của năm feature. Kết quả lỗi hoặc chưa chấm dùng phần trạng thái riêng. |
| Nguồn lực | Recommendation và Optimization có điều khiển riêng, phương án và nhu cầu nhìn được theo kỹ năng và quỹ giờ. |
| What-if, Apply, lịch sử | Phương án và số liệu giả định trước/sau ở cùng màn. Quyết định và Apply có điều khiển riêng. Lịch sử quyết định và lịch sử áp dụng đọc theo Project. |
| HR và DEV | HR đọc ba số giờ của mỗi nhân sự. DEV xem tên hồ sơ, kỹ năng và trạng thái công việc theo phiên. |

Concept và ảnh thực tế được xem trên Windows. Các điểm đối chiếu gồm tỷ lệ hai vùng Login, sidebar và trạng thái đang chọn, breadcrumb với vai trò, phân cấp tiêu đề, mật độ bảng, sáu tab, bố cục chỉ số và đồ thị XAI, cùng ba bước What-if. Bản triển khai dùng các trường API thực có, nhãn tiếng Việt hiện hành và định nghĩa Task ở phạm vi đã duyệt. Avatar, số liệu minh họa, cột trạng thái/ưu tiên dự án và menu phụ trong concept chỉ thuộc bản tham chiếu.

## Kiểm thử tự động

| Lớp | Lệnh | Kết quả |
| --- | --- | --- |
| Frontend | `npm test`, `npm run lint`, `npm run build` | 57/57, lint và build đạt. Ba ca mới cho thứ tự/focus tab và tìm theo tên. |
| Backend | `npm test -- --maxWorkers=2`, `npm run test:e2e -- --maxWorkers=2`, `npm run lint`, `npm run build` | 196/196 unit và 52/52 HTTP E2E có test double. Lint và build đạt. |
| AI | `python -m pip check`, `python -B -m unittest discover -v`, `Get-FileHash artifacts/*.json -Algorithm SHA256` | 15/15, môi trường gói hợp lệ, ba SHA-256 khớp tham chiếu. |

Tổng 320/320, gồm toàn bộ 317 ca baseline. Node 24.22.3 và Python 3.12. [Checksum tham chiếu 004](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

## Chrome và dữ liệu thật

Chrome qua DevTools Protocol, frontend Vite và NestJS/FastAPI thật trên MariaDB 10.4.32 loopback; mỗi lượt chạy có schema và tài khoản fixture riêng. Xác minh quyền PM chủ/ngoài phạm vi, các quyền HR/DEV, Origin sai và phiên hết hạn. Lượt PM tìm dự án, mở Sprint/Task, chấm Risk, mô phỏng trên Recommendation và REJECT, lập Optimization hai kỹ năng rồi mô phỏng và ACCEPT, sau đó Apply và tải lại hai lịch sử. Các thao tác gọi mô phỏng và chấp nhận giữ nguyên dữ liệu phân bổ trong SQL. Apply lặp vẫn trả cùng ID. HR đọc 20 giờ khai báo, 2 giờ đã phân bổ và 18 giờ còn lại. DEV xem hồ sơ, kỹ năng và thông báo chưa có ngữ cảnh công việc. Dừng FastAPI trên instance cô lập rồi khởi động lại để kiểm lỗi và retry.

Lượt cuối chạy Chrome 158.0.8127.108 tại 1920, 1440, 1280, 768 và 390 px trên 12 màn/trạng thái. Kiểm độ rộng tài liệu và vị trí ngang của điều khiển. Phím mũi tên chọn tab và chuyển focus có viền rõ. Chuyển tab giữ Risk, Recommendation, Optimization, What-if, ACCEPT/REJECT và kết quả áp dụng theo ngữ cảnh. Không ghi nhận request ghi khi đổi tab. Project khác không nhận kết quả cũ. Sau Apply, phương án cùng tuần hiển thị trạng thái cần tải lại. Dùng fixture riêng kiểm HR phân biệt `0 giờ` với chưa khai báo.

Lượt BEFORE đối chiếu 57 tệp Frontend với HEAD baseline. Bộ ảnh, phiên bản và kết quả Chrome ở `.local/mvp008/`, nằm trong danh sách ignore. Cùng tên ảnh trong `before/` và `after/` cho từng màn hình tương ứng. Ảnh tổng quan Project và các khổ bổ sung nằm trong `after/`. Concept ở `concept.png`. `index.html` mở 16 cặp ảnh trên máy phát triển.

## Mở ứng dụng

Mở `http://127.0.0.1:5188` bằng Chrome để dùng phiên review. Tài khoản fixture `pm@demo.rms-ai.invalid`, `hr@demo.rms-ai.invalid`, `dev@demo.rms-ai.invalid` đã được kiểm đăng nhập và đăng xuất qua proxy Vite. Mật khẩu nằm trong tệp local `.local/mvp008/private/review-accounts.txt`. PM mở **007 Cổng thanh toán** và dùng sáu tab theo kịch bản. Nếu cần dựng lại trên máy khác, làm theo [Quickstart Windows 007](../007-mvp-finalization/quickstart.md) từ nhánh 008, dùng schema demo riêng.

Phiên review hiện dùng fixture riêng với đầy đủ quỹ giờ ban đầu. Khi kết thúc, có thể dừng nhóm tiến trình review bằng cách tạo tệp đánh dấu `.local/mvp008/review/stop`.

## Giới hạn

Risk dùng synthetic để ước lượng tín hiệu trễ hạn Task D+1…D+7. AC-US-01-01 về bàn giao Project đang mở, AC-US-05-02 partial, AC-US-06-02 chưa triển khai. Kiểm giao diện trên Chrome Windows bằng fixture, gồm focus bàn phím và các khổ màn hình trong checklist. Review trực tiếp của người phụ trách là bước tiếp theo.

**GATE 3 PASS — UI/UX ENHANCEMENT READY FOR USER REVIEW**.

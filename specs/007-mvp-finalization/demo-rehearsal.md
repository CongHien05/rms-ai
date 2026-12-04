# Kịch bản bảo vệ RMS-AI MVP

**Thời lượng gợi ý** 7–10 phút. Chạy một lượt rehearsal trên schema riêng trước khi trình bày. Dùng [runbook Windows](quickstart.md) để chuẩn bị, ghi ngày đánh giá D và tuần Availability từ output seed. Account ở miền `demo.rms-ai.invalid`; mật khẩu được cấp qua file cấu hình local, để ngoài ảnh và slide.

| Bước | Màn hình và đầu vào | Điều cần chỉ ra |
| --- | --- | --- |
| 1 · PM `pm@` | Đăng nhập, mở **007 Cổng thanh toán** và Sprint ổn định thanh toán. Kiểm Task BLOCKED đến hạn trong cửa sổ của D. | Từ mặc định Dự án tới dữ liệu thật. Task, status và deadline đọc từ DB. |
| 2 · Risk/XAI | Bấm **Đánh giá rủi ro**. Đọc nhãn PROPOSED DEMO và các feature tăng/giảm. | Dự báo Task overdue D+1…D+7 trên dữ liệu synthetic. Nêu chiều đóng góp từ chính lượt inference. Dùng score hiển thị thực tế. |
| 3 · Phương án | Recommendation với Skill Thanh toán và 2 giờ. Có thể mô phỏng, REJECT để so trước/sau. Tối ưu với Thanh toán 2 giờ, Kiểm thử CI 3 giờ, dùng Availability đúng tuần. | Hai đường đề xuất dùng đầu vào riêng. Chọn gợi ý Thanh toán đủ điều kiện từ output thực tế. |
| 4 · Decision/Apply | Chạy What-if, kiểm tác động giả định, bấm **Chấp nhận** rồi **Áp dụng phân bổ**. | Chỉ Apply thay đổi quỹ thật. Reload và mở hai lịch sử. Đọc ID và số giờ từ kết quả thật. |
| 5 · HR `hr@` | Logout PM, đăng nhập HR, mở **Nhân sự**. | Quỹ còn lại bằng số khai báo trừ số giờ Apply đã xác nhận. Đọc trực tiếp declared/allocated/remaining trên cùng schema. |
| 6 · DEV `dev@` | Mở Tổng quan, Kỹ năng và Công việc. | Hồ sơ đúng tài khoản, Skills hiện có. Công việc báo chưa có ngữ cảnh được cấp, phù hợp giới hạn MVP. |

**Nếu cần trình bày ngoại lệ**: Đăng nhập `pm-other@` để minh họa Project isolation, hoặc mở **007 Thiếu hạn**/**007 Cửa sổ rỗng** dưới PM chính. Prototype có thể xem từ lối vào riêng, lựa chọn chỉ hiển thị trong phiên minh họa.

**Khôi phục**: Kiểm DB/schema và migration. Với Risk 503, kiểm liveness FastAPI, token chung, checksum và thử một ca scored sau restart. Với phương án stale, tải lại dữ liệu và chạy What-if mới theo contract; khi Apply chưa xác nhận, kiểm lịch sử/reconcile trước retry. Nếu đã Apply trên schema rehearsal và cần diễn tập từ đầu, chuẩn bị schema demo mới cho ngày thực hành. [Troubleshooting](quickstart.md#6-khắc-phục-lỗi-thường-gặp)

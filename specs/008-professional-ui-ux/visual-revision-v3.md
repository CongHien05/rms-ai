# Milestone 008 — Visual Revision V3

Người phụ trách đã thử phiên bản Gate 3 kỹ thuật 320/320 và yêu cầu chỉnh giao diện. Brief V3 phê duyệt việc tổ chức lại UI và tạo showcase cô lập. Tệp `v3.svg` là tham chiếu thị giác cho Sprint & Task. Số liệu và tên trong bản vẽ minh họa vị trí nội dung.

| Bề mặt | Thay đổi PROPOSED UI | Bằng chứng cần có |
| --- | --- | --- |
| Shell | Hai nhóm Workspace và Dự án hiện tại. Một bộ điều hướng Project, thông tin vai trò, breadcrumb và Đăng xuất. | Điều hướng bàn phím, đổi Project, mobile và giữ snapshot. |
| PM | Tổng quan dùng danh sách Project có quyền, Project List dễ đọc. Sprint & Task là màn tập trung, bốn số liệu từ Sprint đang chọn, selector và nút tạo/ngữ cảnh đúng chỗ. | Chrome với dữ liệu thật và trạng thái Task đa dạng. |
| Risk, Nguồn lực, What-if | Phân cấp xác suất và logit, tập trung form và kết quả theo phương thức, trình bày quỹ giờ, so sánh giả định và tách Apply. | Inference, Optimization, hai quyết định, Apply và HR đối chiếu. |
| Lịch sử, HR, DEV, Login | Lịch sử theo thời điểm và trạng thái, bố cục theo dữ liệu của từng vai trò. | Ảnh thực tế 1366×768, 1920×1080 và 390 px. |
| Showcase | Một schema local riêng, fixture tự nhiên và quỹ tuần diễn tập. Giữ fixture 007 cho nghiệm thu. | Migration hiện có, kiểm đích seed, SQL và luồng thật qua Chrome. |

Các hợp đồng Auth/RBAC, Task, Risk, Recommendation, Optimization, What-if, Decision và Apply tiếp tục theo 001–007. Giữ **PROPOSED DEMO** cho Risk Task synthetic. [Đặc tả 008](spec.md) · [Bằng chứng Gate 3 kỹ thuật trước V3](verification.md).

## Kết quả Revision V3

**VISUAL REVISION V3 — READY FOR USER REVIEW**

Đã xem SVG và ảnh Chrome thực tế. Năm điểm đối chiếu với SVG gồm hai nhóm điều hướng, breadcrumb theo Project và màn, chỉ số Sprint đứng trên bộ chọn, thanh tiến độ toàn chiều rộng và hành động tạo công việc sát bảng. Nội dung phía trên nếp gấp dùng tên thật trong fixture, bốn chỉ số của Sprint đang xem và các thao tác được cấp quyền. Bản triển khai đặt nút Đăng xuất bên cạnh thông tin tài khoản ở desktop và trên header ở mobile. Màn mobile dùng selector cho sáu mục Project. Bảng ở 1366×768 có thể cần cuộn dọc để đọc hết 5 dòng.

Risk thể hiện xác suất, giai đoạn đánh giá và đóng góp logit hai chiều. Recommendation và Optimization có form riêng, số giờ cần/đáp ứng/thiếu và thanh quỹ giờ có chú thích. What-if so sánh dữ liệu từ API. Quyết định, thao tác Apply và xác nhận đã ghi được hiển thị ở các bước riêng. Lịch sử ghi rõ trạng thái và thời điểm. HR xem quỹ giờ theo tuần và DEV xem hồ sơ theo phiên.

## Kiểm thử

| Lớp | Lệnh | Kết quả |
| --- | --- | --- |
| Frontend | `npm test`, `npm run build`, `npm run lint` | 59/59, build và lint đạt |
| Backend | `npm test -- --maxWorkers=2`, `npm run test:e2e -- --maxWorkers=2`, `npm run build`, `npm run lint` | 198/198 unit, 52/52 HTTP E2E với test double, build và lint đạt |
| AI Service | `python -B -m unittest discover`, `Get-FileHash artifacts/*.json -Algorithm SHA256` | 15/15, cả ba SHA-256 khớp tham chiếu 004 |

Tổng **324/324**, giữ 320 ca trước V3 và bổ sung bốn ca cho điều hướng dọc, định dạng số giờ thiếu, chặn sai đích seed và dữ liệu fixture.

Chrome 158.0.8127.108 chạy qua Vite, NestJS, MariaDB 10.4.32 và FastAPI trên Windows. Hai phiên BEFORE/V3 dùng cùng cấu trúc fixture trên các schema riêng. Chạy các luồng PM, HR và DEV trong Chrome; E2E đối chiếu SQL trước/sau, chặn ghi đè schema và kiểm PM ngoài quyền cùng các route bị chặn theo vai trò. Phím xuống chuyển focus vào Sprint & Task, đổi mục từ selector 390 px hoạt động. Bản nháp công việc và kết quả Risk/What-if/Decision/Apply vẫn thuộc đúng Project khi chuyển màn. Mô phỏng và chấp nhận giữ nguyên phân bổ. Apply lặp chỉ có một allocation và lịch sử đọc lại sau reload. HR đọc đúng 16 giờ khai báo, 2 giờ đã phân bổ và 14 giờ còn lại cho Lê Phương Linh. Lỗi FastAPI, thử lại và Project ngoài cửa sổ dự báo đã được xác minh.

Ảnh được đánh giá ở **1366×768**, **1920×1080** và **390×844**. Hồ sơ local nằm ở `.local/mvp008-v3/index.html`, gồm 42 cặp BEFORE/V3 và ba ảnh riêng của Tổng quan Workspace. `reference.png` lưu hình render SVG. Hai tệp `before/result.json` và `after/result.json` ghi môi trường, kích thước và kết quả chạy thực tế.

## Showcase

Bộ seed V3 có 7 Project, trong đó PM chính thấy 6 và một Project thuộc PM đối chứng. **Hệ thống cổng thanh toán** có 3 Sprint và 15 Task theo bốn trạng thái. Danh mục có 12 nhân sự, 10 kỹ năng và 35 liên kết kỹ năng. Các mốc Task tương đối theo ngày đánh giá tại Việt Nam. Giờ của nhân sự gắn với tuần chạy seed, có cả quỹ 0 giờ và hồ sơ chưa khai báo. [Mã seed](../../backend/src/database/seed-showcase.ts).

- Phiên review dùng schema riêng, truy cập bằng `http://127.0.0.1:5193`. Tài khoản PM, HR, DEV và mật khẩu demo nằm trong `.local/mvp008-v3/private/review-accounts.txt`.
- PM mở **Hệ thống cổng thanh toán**. Từ Sprint & Task, xem Risk, sau đó đề xuất 20 giờ kỹ năng **Thanh toán** để xem cả phương án đáp ứng đủ và đáp ứng một phần. Có thể mô phỏng 2 giờ rồi từ chối. Với Tối ưu, nhập 2 giờ **Thanh toán** và 3 giờ **Kiểm thử CI**, chọn một phương án hợp lệ, mô phỏng, chấp nhận rồi áp dụng. Tải lại để xem hai lịch sử. HR đối chiếu số giờ của người vừa được phân bổ. DEV xem hồ sơ và kỹ năng theo tài khoản.
- Để dựng lại, dùng môi trường và migration trong [Quickstart Windows](../007-mvp-finalization/quickstart.md). Cấp schema rỗng dạng `rms_ai_showcase_008_<run>` và user chỉ có quyền trên schema đó. Trong tệp cấu hình local riêng, đặt `DB_DATABASE` trùng tên đích và cấp `SHOWCASE_PM_PASSWORD`, `SHOWCASE_OTHER_PM_PASSWORD`, `SHOWCASE_HR_PASSWORD`, `SHOWCASE_DEV_PASSWORD`. Dùng riêng `AUTH_FRONTEND_ORIGIN`, các cổng và khóa Risk/What-if cho phiên này.

Trong `backend/`, sau build, thay đường dẫn và tên ví dụ bằng tệp local và schema đã chuẩn bị:

```powershell
node --env-file=.env.showcase node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
node --env-file=.env.showcase dist/database/seed-showcase.js --schema rms_ai_showcase_008_rehearsal
```

CLI kiểm loopback, tên schema tường minh, bộ migration và database rỗng trước khi ghi trong một transaction. Các lượt diễn tập mới dùng schema khác để tránh ghi đè kết quả đã áp dụng. Fixture 007 có quy trình seed và bằng chứng riêng.

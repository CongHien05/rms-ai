# RMS-AI — Hướng dẫn khởi động, trải nghiệm và bảo vệ

Release hiện hành `f1028ec6b613240cf6fd286263b3a528703a6637`. Milestone 001–010 đã phát hành, Feature & UI Freeze đang có hiệu lực. Showcase dùng dữ liệu tổng hợp trong instance MariaDB riêng. [Truy vết hiện hành](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Bàn giao 010](milestone-010-release-and-freeze.md).

## Khởi động Windows

1. Mở thư mục `rms-ai` trong VS Code. Chạy `.local/product-readiness/START-RMS-AI-SHOWCASE.bat` bằng File Explorer hoặc từ terminal VS Code. Khi thấy `RMS-AI ready`, mở [RMS-AI](http://127.0.0.1:5211) bằng Chrome. Bộ chạy trên máy này dùng trực tiếp MariaDB của XAMPP, FastAPI, NestJS và Vite trên loopback. Có thể giữ XAMPP MySQL đang chạy trên cổng thường dùng vì showcase có datadir và cổng riêng.
2. Mở `.local/product-readiness/accounts.local.md` để lấy tài khoản PM, HR và hai DEV. Tệp này chỉ dùng local và được cập nhật mỗi lần dựng showcase mới. Dùng profile hoặc cửa sổ riêng cho từng phiên, hoặc đăng xuất trước khi đổi vai trò. Đặt viewport 1366×768 khi tập dượt desktop.
3. Giữ tiến trình chạy giữa các lần reload. Khi cần dừng, chạy `.local/product-readiness/STOP-SHOWCASE.bat`. Khi quay lại từ đầu, đổi ngày demo hoặc đổi tuần, chạy `RESET-SHOWCASE.bat` trong cùng thư mục, đọc lại mật khẩu và đăng nhập mới. Reset tạo schema mới và tính lại hạn Task, tuần Availability theo `Asia/Ho_Chi_Minh`. Các schema showcase trước vẫn được giữ, database đang sử dụng của người phụ trách được tách riêng khỏi launcher.

| Thành phần | Môi trường local |
| --- | --- |
| Vite / NestJS / FastAPI | `127.0.0.1:5211` / `:3041` / `:8041`. Vite proxy `/api` đến NestJS. |
| XAMPP MariaDB | `127.0.0.1:33341`, datadir `.local/mvp010/gate3-product-readiness/db-chrome`, chín migration. |
| Node / Python / VS Code | Node 24 LTS từ 24.15.0 và Python 3.12. Launcher hiện dùng Node local tại `.local/rms-demo-node/node.exe`, Python trong `ai-service/.venv` và bản build NestJS trong `backend/dist`. |
| Cấu hình | Launcher cấp biến `DB_*`, `AUTH_*`, `BACKEND_URL`, `AI_SERVICE_URL`, token Risk và khóa What-if riêng cho tiến trình. Credentials lưu local. |

Launcher `.local/` dành cho máy Windows đã bàn giao. Với checkout mới, dùng hướng dẫn runtime Gate 3 để tự dựng showcase cô lập. Nếu máy bàn giao thiếu dependency, dùng `npm ci --engine-strict` ở `backend` và `frontend` với Node 24.15+, `npm run build` ở `backend`, và cài `ai-service/requirements.txt` vào venv Python 3.12 tại `ai-service/.venv`. Nếu cổng bận, xem `.local/product-readiness/supervisor.stderr.log` để xác định tiến trình đang dùng cổng. [Runtime Gate 3 và lệnh tái lập](../../specs/010-task-assignment-closed-loop/quickstart.md).

## Kịch bản walkthrough

1. **Kiểm tra sẵn dữ liệu.** PM mở `Demo 010 — Phân bổ và công việc đã lưu`, xem Lịch sử quyết định/Apply và người phụ trách trong Sprint & Task. DEV 2 có một Allocation và một Task đã giao tại Project này. DEV chính có thể dùng màn hình này để đối chiếu cách ly. Các Project khác hỗ trợ xem danh sách, tìm kiếm, chuyển Sprint, hồ sơ Skill và bản minh họa.
2. **HR.** Trong Nhân sự, tìm Employee liên kết DEV chính ghi tại `.local/product-readiness/state.json` (`dev`), cập nhật Availability tuần hiện tại. Chọn mức 12 giờ để dễ đối chiếu. HR có thể tạo Employee, tạo Skill và gắn Skill. Với vòng lặp nhanh, dùng Skill `Tích hợp demo 010` đã gắn riêng cho DEV chính. Reload để xác nhận dữ liệu đã lưu.
3. **PM Risk ban đầu.** Mở `Demo 010 — Vòng lặp HR–PM–DEV`. Sprint có hai Task mở. Task A đang làm, hạn D+2, Task B chưa làm, hạn D+7. Chấm Risk và xem XAI. Ghi nhận xác suất thực từ FastAPI và tiến độ 0/2.
4. **PM nguồn lực và quyết định.** Dùng Recommendation rồi Optimization với Skill `Tích hợp demo 010`, tuần hiện tại, nhu cầu 2 giờ. Chọn Employee của DEV chính để chạy What-if. Có thể REJECT một mô phỏng riêng để minh họa, rồi mở lại phương án và ACCEPT. Đối chiếu trước/sau khi bấm Apply trong Lịch sử. Assignment chỉ mở cho nhân sự đủ điều kiện đã Apply trên đúng Project/tuần.
5. **PM phân công và DEV thực hiện.** Giao Task A cho Employee của DEV chính. DEV chính xem Allocation và Công việc của tôi, chọn `Hoàn thành` cho Task A. Reload để xác nhận. DEV 2 vẫn chỉ thấy Assignment của mình ở Project đã lưu.
6. **PM đánh giá lại.** Quay về phiên PM, bấm `Làm mới tiến độ` để thấy 1/2. Tab Risk ghi kết quả lần trước và thời điểm đánh giá. Bấm `Đánh giá lại` và đối chiếu snapshot mới, XAI và xác suất thật. Con số thay đổi theo snapshot Task synthetic. Việc phân công không làm thay đổi quỹ giờ và không là đầu vào trực tiếp của Risk.

## Phạm vi và hồ sơ bằng chứng

Availability hiện hỗ trợ một slot tuần hiện tại. HR rename/unlink tiếp tục hoãn. Dự báo bàn giao toàn Project còn OPEN, huấn luyện và hiệu chỉnh bằng dữ liệu thật thuộc Post-MVP. PM chủ động đánh giá lại Risk sau khi làm mới tiến độ.

Chỉ mục evidence local nằm ở `.local/product-readiness/evidence/README.md`, gồm ảnh trước V4 và V4, các lượt Chrome mới, kết quả migration/concurrency và hồi quy release. Tài khoản và cấu hình runtime nằm ngoài thư mục evidence. [Kiểm chứng release 010](../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

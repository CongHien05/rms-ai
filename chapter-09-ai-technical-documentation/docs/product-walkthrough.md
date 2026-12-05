# RMS-AI 012 — Hướng dẫn khởi động và trải nghiệm

Showcase dùng dữ liệu tổng hợp trên instance MariaDB riêng. Mẫu 012 có Availability ở nhiều tuần, gồm nhân sự còn giờ, khai báo 0 và thiếu khai báo. Có thể kiểm Future Apply riêng trước khi chạy vòng lặp Assignment và Risk. [Truy vết hiện hành](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md).

## Khởi động Windows

1. Dùng Node 24 LTS từ 24.15.0, Python 3.12, Chrome và MariaDB. Cài dependency từ lockfile với `npm ci --engine-strict` trong `backend/` và `frontend/`. Tạo venv và cài `ai-service/requirements.txt`, rồi chạy `npm run build` trong `backend/`.
2. Chuẩn bị instance MariaDB loopback có datadir/cổng riêng và schema showcase mới dạng `rms_ai_showcase_008_*`. Cấp tài khoản DB riêng cho schema. Dùng tệp cấu hình local ngoài Git theo `backend/.env.example`, đặt `DB_*`, `AUTH_MODE=local`, Origin thực của Vite, địa chỉ FastAPI và các token/khóa hiện hành. Đặt `SHOWCASE_PM_PASSWORD`, `SHOWCASE_OTHER_PM_PASSWORD`, `SHOWCASE_HR_PASSWORD`, `SHOWCASE_DEV_PASSWORD` trong cấu hình seed local. Đối chiếu `SELECT DATABASE(), @@port, @@datadir, VERSION()` trước khi chạy migration. [Cấu hình mẫu](../../backend/.env.example) · [Guard môi trường](../../specs/012-multi-week-resource-planning/quickstart.md#chuẩn-bị-và-kiểm-schema).
3. Từ `backend/`, chạy migration và seed trên cấu hình showcase đã xác minh. Đặt `$rmsShowcaseEnv` trỏ đến tệp cấu hình local và `$rmsShowcaseSchema` là tên schema khớp `DB_DATABASE` trong tệp đó. Kiểm ledger có 11 migration, bảng `employee_availability` có dữ liệu theo nhiều tuần và `risk_assessments` rỗng trước lượt demo đầu.

   ```powershell
   node --env-file="$rmsShowcaseEnv" node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
   node --env-file="$rmsShowcaseEnv" dist/database/seed-showcase.js --schema "$rmsShowcaseSchema"
   node --env-file="$rmsShowcaseEnv" dist/main.js
   ```

4. Trong terminal FastAPI, nạp cùng `RISK_SERVICE_TOKEN` và chạy Uvicorn trên cổng đã cấu hình ở Backend. Trong terminal `frontend/`, đặt `BACKEND_URL` trỏ đến NestJS rồi chạy Vite với Origin khớp `AUTH_FRONTEND_ORIGIN`. Mở URL Vite trong Chrome và đăng nhập bằng tài khoản showcase. [FastAPI](../../ai-service/README.md) · [Runner tái lập](../../specs/012-multi-week-resource-planning/quickstart.md).

Để reset, dừng các tiến trình showcase đang chạy, cấu hình một schema showcase mới rồi chạy lại bước 2–4. Fixture tính lại tuần, hạn Task và trạng thái Risk theo giờ Việt Nam. Seed từ chối schema showcase đã có dữ liệu. Các launcher bàn giao 010/011 dùng môi trường riêng của từng milestone. [Bàn giao 010](milestone-010-release-and-freeze.md) · [Bằng chứng 011](milestone-011-risk-intelligence-gate3.md).

## Kịch bản walkthrough

1. **Chuẩn bị Project.** Chọn Project thuộc PM và Sprint demo có hai Task mở. Đặt A `IN_PROGRESS` hạn D+2, B `TODO` hạn D+7 theo ngày Việt Nam. Giữ một Project chưa đánh giá để kiểm trạng thái rỗng. Dùng hai tài khoản PM riêng để kiểm scope.
2. **HR cập nhật nguồn lực.** Mở Nhân sự, xem tổng hợp bốn tuần rồi nhập hai mức giờ cho DEV chính ở W0 và W+1. Chuyển qua lại hai tuần và tải lại để đối chiếu. Khi gặp xung đột revision, tải lại đúng cặp và xác nhận bản nháp trước khi lưu.
3. **PM lưu lượt Risk đầu.** Từ Tổng quan, đối chiếu Project/Sprint/Task và mẫu số tiến độ rồi mở tab Rủi ro AI của Project. Chạy đánh giá và mở Lịch sử đánh giá Risk. Kiểm ngày chụp, kết quả và XAI ở Chi tiết. Điểm lấy từ FastAPI đang chạy trên snapshot demo.
4. **PM mô phỏng và Future Apply.** So quỹ ở W0 và W+1 bằng Recommendation và Optimization. Chọn phương án W+1, mô phỏng, ACCEPT rồi Apply. Đối chiếu receipt và lịch sử theo tuần. Mở Assignment để xác nhận Future Apply chưa cấp eligibility cho W0.
5. **HR và DEV đối chiếu hai tuần.** HR chọn lại W+1 trong Nhân sự. DEV mở Phân bổ của tôi và đọc W+1. Giờ đã Apply xuất hiện ở W+1, còn quỹ W0 giữ nguyên. Sau bước đối chiếu, PM chạy workflow W0 riêng để có eligibility rồi giao Task A. DEV chuyển A sang `DONE` và reload.
6. **PM kiểm độ mới và lưu lượt thứ hai.** Mở lại Tổng quan. Project cho thấy `1/2` Task hoàn thành và nhãn **Cần đánh giá lại**. Đọc `asOf` trước khi mở lại Risk. Chủ động chấm lượt thứ hai, chọn hai lượt cùng model để xem delta theo điểm phần trăm, feature, XAI và biểu đồ xu hướng. Reload và đăng nhập lại để kiểm hai lượt vẫn có trong lịch sử.
7. **Kiểm trạng thái khác.** Mở Project chưa đánh giá. Trên Project thử riêng, chấm với Task mở thiếu hạn hoặc không có Task mở đến hạn để xem `unscored`. Các trạng thái này không có xác suất. Kiểm PM khác chỉ đọc được các Project của họ.

## Phạm vi và hồ sơ bằng chứng

`synthetic-logreg-v1` chấm tín hiệu trễ hạn Task D+1–D+7 trong phạm vi **PROPOSED DEMO**. So sánh chỉ mô tả biến động của snapshot và điểm mô hình. Dự báo bàn giao toàn Project vẫn **OPEN** và huấn luyện/hiệu chỉnh trên dữ liệu thật thuộc Post-MVP. PM chủ động khởi chạy Risk. Optimizer dùng một tuần mỗi lượt. HR rename/unlink tiếp tục deferred.

Ảnh nghiệm thu 1366×768 và 390 px lưu local tại `.local/mvp012/gate3/evidence/chrome/` và `.local/mvp012/gate3/evidence/compatibility/`. [Hồ sơ kiểm thử](../../chapter-08-ai-software-testing/README.md) · [Checklist 20 AT](../../specs/012-multi-week-resource-planning/checklists/acceptance.md).

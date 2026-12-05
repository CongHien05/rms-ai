# RMS-AI 011 — Hướng dẫn khởi động và trải nghiệm

Showcase dùng dữ liệu tổng hợp trên instance MariaDB riêng. 011 thêm Portfolio và lịch sử Risk cho PM. Các bước HR, Apply, Assignment và DEV tiếp tục dùng workflow 010. [Truy vết hiện hành](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Release notes 011](milestone-011-release-notes.md).

## Khởi động Windows

1. Dùng Node 24 LTS từ 24.15.0, Python 3.12, Chrome và MariaDB. Cài dependency từ lockfile với `npm ci --engine-strict` trong `backend/` và `frontend/`. Tạo venv và cài `ai-service/requirements.txt`, rồi chạy `npm run build` trong `backend/`.
2. Chuẩn bị instance MariaDB loopback có datadir/cổng riêng và schema showcase mới dạng `rms_ai_showcase_008_*`. Cấp tài khoản DB riêng cho schema. Dùng tệp cấu hình local ngoài Git theo `backend/.env.example`, đặt `DB_*`, `AUTH_MODE=local`, Origin thực của Vite, địa chỉ FastAPI và các token/khóa hiện hành. Đặt `SHOWCASE_PM_PASSWORD`, `SHOWCASE_OTHER_PM_PASSWORD`, `SHOWCASE_HR_PASSWORD`, `SHOWCASE_DEV_PASSWORD` trong cấu hình seed local. Đối chiếu `SELECT DATABASE(), @@port, @@datadir, VERSION()` trước khi chạy migration. [Cấu hình mẫu](../../backend/.env.example) · [Guard môi trường](../../specs/011-ai-risk-intelligence/quickstart.md#1-chuẩn-bị-ứng-viên-và-môi-trường).
3. Từ `backend/`, chạy migration và seed trên cấu hình showcase đã xác minh. Ví dụ PowerShell bên dưới giả sử đã đặt `$rmsShowcaseEnv` trỏ đến tệp cấu hình local và `$rmsShowcaseSchema` là tên schema khớp `DB_DATABASE` trong tệp đó. Kiểm migration ledger có 10 dòng và `risk_assessments` rỗng trước lượt demo đầu.

   ```powershell
   node --env-file="$rmsShowcaseEnv" node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
   node --env-file="$rmsShowcaseEnv" dist/database/seed-showcase.js --schema "$rmsShowcaseSchema"
   node --env-file="$rmsShowcaseEnv" dist/main.js
   ```

4. Trong terminal FastAPI, nạp cùng `RISK_SERVICE_TOKEN` và chạy Uvicorn trên cổng đã cấu hình ở Backend. Trong terminal `frontend/`, đặt `BACKEND_URL` trỏ đến NestJS rồi chạy Vite với Origin khớp `AUTH_FRONTEND_ORIGIN`. Mở URL Vite trong Chrome và đăng nhập bằng tài khoản showcase. Khi cần làm lại từ đầu, tạo schema showcase mới để tính hạn Task và tuần Availability theo giờ Việt Nam. [FastAPI](../../ai-service/README.md) · [Runner tái lập](../../specs/011-ai-risk-intelligence/quickstart.md#5-runner-và-kết-quả-gate-3).

Launcher `.local/product-readiness/` và datadir cổng 33341 thuộc phiên bàn giao 010. Nghiệm thu 011 dùng ba datadir riêng dưới `.local/mvp011/gate3/`. [Bàn giao 010](milestone-010-release-and-freeze.md) · [Bằng chứng 011](milestone-011-risk-intelligence-gate3.md).

## Kịch bản walkthrough

1. **Chuẩn bị Project.** Chọn Project thuộc PM và Sprint demo có hai Task mở. Đặt A `IN_PROGRESS` hạn D+2, B `TODO` hạn D+7 theo ngày Việt Nam. Giữ một Project chưa đánh giá để kiểm trạng thái rỗng. Dùng hai tài khoản PM riêng để kiểm scope.
2. **HR cập nhật nguồn lực.** Chọn Employee đã liên kết DEV chính, kiểm Skill cần dùng và cập nhật Availability tuần hiện tại. Reload để xác nhận dữ liệu.
3. **PM lưu lượt Risk đầu.** Từ Tổng quan, đối chiếu Project/Sprint/Task và mẫu số tiến độ rồi mở tab Rủi ro AI của Project. Chạy đánh giá và mở Lịch sử đánh giá Risk. Kiểm ngày chụp, kết quả và XAI ở Chi tiết. Điểm lấy từ FastAPI đang chạy trên snapshot demo.
4. **PM mô phỏng, Apply và giao Task.** Chạy Recommendation hoặc Optimization theo Skill và tuần hiện tại, chọn Employee, chạy What-if và ACCEPT. Apply là thao tác riêng. Sau khi Apply, giao A cho Employee đủ điều kiện. Bước Assignment giữ nguyên quỹ giờ.
5. **DEV hoàn thành Task.** Dùng phiên DEV được giao và chuyển A sang `DONE` trong Công việc của tôi. Reload để kiểm thay đổi. DEV khác chỉ thấy công việc của mình.
6. **PM kiểm độ mới và lưu lượt thứ hai.** Mở lại Tổng quan. Project cho thấy `1/2` Task hoàn thành và nhãn **Cần đánh giá lại**. Đọc `asOf` trước khi mở lại Risk. Chủ động chấm lượt thứ hai, chọn hai lượt cùng model để xem delta theo điểm phần trăm, feature, XAI và biểu đồ xu hướng. Reload và đăng nhập lại để kiểm hai lượt vẫn có trong lịch sử.
7. **Kiểm trạng thái khác.** Mở Project chưa đánh giá. Trên Project thử riêng, chấm với Task mở thiếu hạn hoặc không có Task mở đến hạn để xem `unscored`. Các trạng thái này không có xác suất. Kiểm PM khác chỉ đọc được các Project của họ.

## Phạm vi và hồ sơ bằng chứng

`synthetic-logreg-v1` chấm tín hiệu trễ hạn Task D+1–D+7 trong phạm vi **PROPOSED DEMO**. So sánh chỉ mô tả biến động của snapshot và điểm mô hình. Dự báo bàn giao toàn Project vẫn **OPEN**, scheduled inference và Availability nhiều tuần chưa có. PM tải lại để kiểm tra lại freshness và chủ động khởi chạy lượt mới khi cần.

Nghiệm thu có 18 ảnh ở 1366×768 và 390 px, lưu local tại `.local/mvp011/gate3/evidence/chrome/`. Kết quả MariaDB, kiểm tương thích và manifest SHA-256 nằm cùng thư mục evidence. [Kiểm chứng 011](../../chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3) · [Checklist 20 AT](../../specs/011-ai-risk-intelligence/checklists/acceptance.md).

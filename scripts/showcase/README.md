# RMS-AI Enterprise Showcase Seed Suite

Bộ script tái lập dữ liệu doanh nghiệp giả lập cho môi trường showcase `rms_ai_showcase_008_*` thông qua cơ chế chính thức của repository (`AccountOperations.issue`, REST API của NestJS, và suy luận AI thật từ FastAPI).

## Cấu trúc thư mục

- `enterprise-fixture.json`: Khai báo tách biệt dữ liệu danh mục kỹ năng, nhân sự, dự án, sprint, công việc và kịch bản phân bổ mẫu. **Không chứa mật khẩu, token hoặc secret.**
- `seed-enterprise.mjs`: Trình chạy idempotent nạp dữ liệu qua HTTP API + `AccountOperations`, kiểm tra an toàn schema mục tiêu và báo cáo toàn vẹn sau khi chạy.

## Cơ chế an toàn & tái chạy

1. **Khóa mục tiêu showcase** chỉ chấp nhận schema khớp mẫu `rms_ai_showcase_008_*` trên host loopback (`127.0.0.1`, `localhost`, `::1`). Sau mỗi lần đăng nhập, script xác nhận phiên API tồn tại trong schema đó trước khi gọi các thao tác nạp dữ liệu.
2. **Không tự động xóa/reset CSDL:** Script không drop/truncate dữ liệu. Mọi bản ghi hiện có hợp lệ được phát hiện theo tên/email/khóa nghiệp vụ để tránh tạo trùng khi chạy lại.
3. **Thông tin xác thực tách riêng:** Đọc mật khẩu từ `--env-file` local (mặc định `backend/.env.showcase.local`, bị bỏ qua bởi Git). Không ghi mật khẩu vào tài liệu hoặc source code.
4. **Kiểm tra trước khi chạy:** Yêu cầu MariaDB (`migrations` đầy đủ), NestJS (`/health -> 200`), FastAPI (`/health -> 200`) và `backend/dist/` đã build (`npm run build`).

## Yêu cầu cài đặt & tạo tài khoản trước khi seed

1. **Cài đặt phụ thuộc & build nền:**
   - `backend/`: chạy `npm ci --engine-strict && npm run build`.
   - `frontend/`: chạy `npm ci --engine-strict`.
   - `ai-service/`: tạo môi trường Python `3.12` và cài thư viện trong `ai-service/requirements.txt`.
2. **Cấu hình cục bộ ngoài Git:**
   - Tạo tệp env local (ví dụ `backend/.env.showcase.local`) dựa trên `backend/.env.example`, điền kết nối MariaDB `rms_ai_showcase_008_*` loopback, token AI `RISK_SERVICE_TOKEN`, khóa ký What-if, và 4 biến mật khẩu showcase (`SHOWCASE_PM_PASSWORD`, `SHOWCASE_OTHER_PM_PASSWORD`, `SHOWCASE_HR_PASSWORD`, `SHOWCASE_DEV_PASSWORD`).
3. **Khởi tạo DB & dịch vụ:**
   - Chạy TypeORM migrations (`11` migration) và seed nền `dist/database/seed-showcase.js --schema <tên_schema>`.
   - Khởi động AI Service (FastAPI) và Backend (NestJS). Khi chạy `seed-enterprise.mjs`, script tự động gọi `AccountOperations.issue` trong `backend/dist/` để cấp các tài khoản `PM`, `HR`, `DEV` (dùng mật khẩu từ tệp env local) rồi đồng bộ dữ liệu Enterprise qua REST API.

## Lệnh sử dụng

```powershell
# Kiểm tra toàn vẹn dữ liệu showcase hiện tại (không ghi thêm dữ liệu)
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local --verify-only

# Nạp / đồng bộ dữ liệu Enterprise Showcase (idempotent)
node scripts/showcase/seed-enterprise.mjs --env-file backend/.env.showcase.local
```

> Lưu ý reset thủ công: Nếu muốn làm mới hoàn toàn môi trường showcase, hãy dừng dịch vụ, tạo schema `rms_ai_showcase_008_*` mới hoặc tự khôi phục bản backup dưới `.local/backups/` có xác nhận riêng, chạy migration, chạy `seed-showcase.js` rồi chạy lại `seed-enterprise.mjs`.

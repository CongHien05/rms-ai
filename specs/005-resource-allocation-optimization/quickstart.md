# Kiểm chứng 005 sau implementation

Phần này là hướng dẫn cho Gate 3. Không dùng database dev gốc hoặc dữ liệu
nghiên cứu. Chạy backend, frontend và HTTP runtime trên MariaDB clone có sẵn
schema 006, dùng cấu hình local ngoài Git. Tạo tài khoản PM chủ Project, PM
khác, HR và DEV theo kịch bản clone 002/006. Giữ hash của [benchmark](benchmark.md)
và thông số môi trường trước khi chạy.

## Lệnh kiểm tra dự kiến

```powershell
Set-Location backend
npm run lint
npm run build
npm test -- src/projects/optimization
npm run test:e2e -- test/resource-optimization.e2e-spec.ts
Set-Location ../frontend
npm run lint
npm run build
node --test test/optimization-draft.test.mjs
Set-Location ..
```

Chạy hồi quy bằng `npm test -- --maxWorkers=2` và
`npm run test:e2e -- --maxWorkers=2` trong Backend, `npm test` trong Frontend,
và `python -B -m unittest discover -v` trong AI Service. Dùng
[Chapter 8](../../chapter-08-ai-software-testing/README.md#kiểm-chứng-apply-allocation-006-2026-11-27)
để đối chiếu mốc 201 và báo số thực tế theo từng lớp.

Kịch bản đọc DDL từ clone 006 qua cổng 33308, kiểm `@@datadir` và tạo schema
clone 005 riêng chứa 12 bảng cùng fixture tổng hợp. Từ `backend/`, chạy:

```powershell
$env:PM005_CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node --env-file=../.local/pm-allocation006/.env.clone test/runtime/resource-optimization.mariadb.mjs
node test/runtime/resource-optimization-benchmark.mjs
```

Chạy benchmark riêng sau khi Chrome và các suite đã hoàn tất. Chrome cần
loopback 5197 và 9239, ghi ảnh tại `.local/pm-optimization005/`.

## Kịch bản browser và MariaDB clone

1. Seed B01–B07 và mở Project thật của PM. Nhập nhiều Skill. Đối chiếu request
   và candidate/quỹ từ [API](contracts/resource-optimization-api.md). Kiểm
   bảng trước/sau optimize: không đổi hồ sơ, PMDecision, evidence,
   ProjectAllocation, ApplicationResult hoặc số giờ.
2. Chọn một gợi ý của Skill được chia, mở What-if mới và đối chiếu ba chỉ báo.
   ACCEPT rồi Apply riêng, so allocation exact. Thử REJECT với gợi ý khác.
3. Chạy B11–B12. Giữ What-if/ACCEPT cũ cho dòng cùng Employee, Apply dòng
   thứ nhất rồi so mã stale của dòng còn lại. Mô phỏng mất phản hồi sau
   commit, cho GET quan sát `NOT_APPLIED` trước khi đọc thấy `APPLIED`, rồi
   retry cùng decisionId. Kiểm bản nháp vẫn khóa khi chưa thấy kết quả và chỉ
   giảm một lần sau xác nhận. Chạy ca rollback và ca
   khác Employee. Handoff input không round-trip bị chặn, giữ nguyên giờ exact.
4. Chạy B09 với worker CPU-bound cố ý trong harness kiểm thử. Theo dõi parent
   trả timeout, worker exit, request nhẹ song song, slot mở lại và phản hồi
   cũ bị bỏ. Ghi p50/p95/max solver và HTTP theo chương trình benchmark.
5. Chạy B10 bằng PM không phụ trách, HR, DEV, phiên sai và Origin sai. Kiểm
   không phát proof, dữ liệu, truy xuất ứng viên hoặc ghi ngoài quyền. Đổi PM
   phụ trách trong khi bản tối ưu đang chạy để kiểm lần xác minh trước trả.
6. Xác nhận 31 route chứa đủ 30 route baseline, 12 bảng nghiệp vụ, không thêm
   migration. Giữ report trước/sau và giới hạn môi trường clone.

## Kết quả cần ghi

Gắn FR/AC/AT, fixture ID, commit kiểm, lệnh, dữ liệu cô lập, PASS/FAIL và số
đo thực tế. Báo riêng unit, HTTP test double và Chrome/DB clone. Ghi rõ phần
chưa chạy theo [plan](plan.md#điều-kiện-gate-2-đã-duyệt).

[Kết quả đo](benchmark-results.md).

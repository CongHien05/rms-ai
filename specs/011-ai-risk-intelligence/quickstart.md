# Quickstart nghiệm thu — Milestone 011

Kịch bản dành cho ứng viên sau khi Technical Lead chốt Gate 2 và cho phép Gate 3. Fixture 010 là **PROPOSED DEMO**. Baseline `1f532f361fc3505e9c2df6d3502634da7317bb9b`. [AT](checklists/acceptance.md) · [Plan](plan.md).

## 1. Chuẩn bị ứng viên và môi trường

1. Chọn đúng thư mục bằng `SPECIFY_FEATURE_DIRECTORY=specs/011-ai-risk-intelligence` cho các lệnh Spec Kit. Trên PowerShell dùng `$env:SPECIFY_FEATURE_DIRECTORY = 'specs/011-ai-risk-intelligence'`. Có thể thêm `$env:SPECIFY_FEATURE_NO_PERSIST = '1'` để chỉ dùng trong phiên shell, giữ con trỏ local của feature trước.
2. Windows, Node 24 LTS, Python 3.12 venv, Chrome và MariaDB loopback theo runner 010. Tách clone migration 010 và schema Chrome, datadir/port/env/cookie/Origin/profile riêng, tài khoản DB giới hạn theo schema. Kiểm `SELECT DATABASE(), @@port, @@datadir, VERSION()` và DB user trong kết nối đích, backup clone và digest bảng legacy trước khi áp dụng migration 011 đã triển khai. [Guard 007](../007-mvp-finalization/quickstart.md#2-schema-secret-migration-và-seed) · [Runner 010](../010-task-assignment-closed-loop/quickstart.md#5-runner-gate-3-trên-windows) · [Migration 011](data-model.md#nâng-cấp-và-khôi-phục).
3. Dùng build của ứng viên và quy trình startup V4/010. Chạy Frontend/NestJS/FastAPI trên các origin/cổng thực của bộ thử với cấu hình test, không dùng DB hoặc phiên người phụ trách. Chuẩn bị hai PM, HR, DEV được giao và DEV khác, Project rỗng và Sprint rỗng. Dùng artifact hiện hành. [Startup 010](../../chapter-09-ai-technical-documentation/docs/product-walkthrough.md) · [Fixture 010](../010-task-assignment-closed-loop/quickstart.md#3-browser-e2e-trên-cùng-project).

## 2. Kiểm MariaDB, HTTP và FastAPI

1. Trên clone, xác nhận schema additive và lịch sử bắt đầu rỗng. Diễn tập rollback/restore và SQL digest. Ghi phiên bản, DB/schema test và manifest thay vì lưu credential.
2. Quan sát đúng HTTP body trước FastAPI bằng harness thử không ghi headers. Đọc blob/hash từ MariaDB rồi đối chiếu bytes, counts, feature, probability, model và XAI với input/response thực. Kiểm hai unscored và lỗi. Dùng barrier trong runner để sửa Task giữa capture/response, đảo thứ tự respond, chạy cùng key và tiêm mất ACK sau commit; đo số row, ID và số lượt AI, giữ đủ kết quả hai phía. Clock test kiểm mốc nửa đêm VN, không chỉnh đồng hồ máy. [Snapshot](contracts/snapshot-freshness.md) · [Idempotency](contracts/risk-assessment-api.md#idempotency-và-lỗi).
3. Dùng SQL độc lập theo owner để so danh mục, cả page sau và các Project rỗng. Đo số truy vấn và kế hoạch thực thi cho nhiều cỡ fixture. Kiểm 0 inference khi mở, reload dashboard hoặc đọc history. [Metrics](contracts/portfolio-api.md).

## 3. Chuỗi Chrome closed-loop 010 mở rộng

1. Từ PM A, mở Tổng quan và Project thật. Dùng cùng ngày D Việt Nam và hai Task 010: A `IN_PROGRESS` hạn D+2, B `TODO` hạn D+7. Không có Task mở thiếu hạn ở lượt chính. Bấm đánh giá và ghi ID/capturedAt cùng bộ feature scored thứ nhất.
2. Giữ các bước 010: HR chuẩn bị Skill/Availability, PM chọn Recommendation/Optimization phù hợp, chạy What-if, ACCEPT, Apply rồi giao A cho DEV đủ điều kiện. Xác nhận eligibility trước/sau Apply, hai thao tác giữ ý nghĩa riêng. Sau Apply đo digest Allocation/Availability/Decision và kiểm Assignment không đổi quỹ. Ngay sau Assignment chỉ đổi assignee, refresh Risk vẫn còn phù hợp nếu cùng ngày và model.
3. DEV đúng phiên đổi A sang `DONE`, reload vẫn thấy trạng thái; DEV khác không ghi được. PM mở/refresh thấy tiến độ 0/2 → 1/2 và assessment cũ cần đánh giá lại vì khác input. Bấm đánh giá lần hai. Lượt hai có ID khác và cả hai đều scored trên cùng profile. Kiểm feature theo thứ tự 004 chuyển `[2,0,1,1,4.5]` → `[1,0,1,0,7]` theo fixture. Tính score từ response/model hiện hành; không dùng sẵn probability trong UI.
4. PM mở history, detail/XAI và so sánh trước/sau. Kiểm delta có hướng và hai snapshot bất biến. Trend đọc đúng hai mốc. Dùng Project phụ cho lượt unscored và model/schema không tương thích đã mô phỏng trong HTTP/fixture, giữ nguyên artifact thật. Reload, logout/login cùng owner kiểm hai ID và so sánh lại; PM B có scope độc lập. Kiểm V4 ở 1366×768 và 390 px, trạng thái loading/empty/error/stale, tab thật và prototype.

## 4. Hồi quy và hồ sơ bằng chứng

| Thành phần | Lệnh từ thư mục thành phần | Gate 2 chạy lại trên Windows |
| --- | --- | ---: |
| Frontend | `npm test` hoặc lệnh Node trong `scripts.test` | 65/65 |
| Backend unit | `npm test` hoặc `node ./node_modules/vitest/vitest.mjs run` | 213/213 |
| Backend HTTP E2E dùng doubles | `npm run test:e2e` hoặc `node ./node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts` | 54/54 |
| AI | `.venv/Scripts/python.exe -B -m unittest discover -q` | 15/15 |
| **Tổng baseline** | Node 24.22.3 và Python 3.12.9, chạy từ repo trên `1f532f3` | **347/347** |

Ở Gate 2, ba SHA-256 AI artifacts khớp tham chiếu 004. Ở Gate 3, chạy thêm suite 011, `npm run build` và `npm run lint` cho Backend/Frontend, so lại checksum, kiểm diff/links và đối chiếu manifest ứng viên. Lưu JSON/ảnh/SQL test ở đường dẫn local riêng, ghi kết quả 20 AT tại Chapter 8/9. Gate 2 chưa chạy migration, Chrome hay các ca tích hợp thực cho 011. [Checksum 004](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

## 5. Runner và kết quả Gate 3

1. Từ Git baseline `1f532f3`, trích `backend/` và `frontend/` vào `.local/mvp011/baseline/`, cài hoặc liên kết dependency đúng lockfile trong bản sao, build Backend 010. Build Backend ứng viên ở `backend/` trước khi chạy runner.
2. Tạo ba datadir riêng `.local/mvp011/gate3/db`, `db-chrome`, `db-compat` bằng `mysql_install_db.exe` của MariaDB test. Đặt `RMS009_XAMPP_MYSQL` trỏ thư mục MySQL của XAMPP. Runner giữ kiểm tra port/datadir/server theo kết nối thực trước khi tạo schema ngẫu nhiên. Ba bộ dùng cổng DB 38481, 33342, 38482 tương ứng.
3. Từ `backend/`, chạy `node test/runtime/risk-intelligence.mariadb.mjs`, `node test/runtime/risk-intelligence.chrome.mjs` và `node test/runtime/risk-intelligence.compatibility.mjs`. Các bộ ghi `result.json` dưới `.local/mvp011/gate3/evidence/`; Chrome ghi 18 PNG ở `chrome/`. Hồi quy ứng viên đạt 357/357 và 20/20 AT. [Báo cáo](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

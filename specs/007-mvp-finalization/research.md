# Nghiên cứu và quyết định kỹ thuật 007

[Product Audit Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md) · [Đặc tả](spec.md).

## Node và dependency

Đọc `package-lock.json` và dùng semver hiện có trong npm để đối chiếu **297** mục `engines.node` ở Backend và **60** ở Frontend, bao gồm dependency bắc cầu. Ba mục sau lệch ở Node 24.14.1. Cả hai lockfile đạt toàn bộ mục ở 24.15.0 và 24.22.3.

| Dependency khóa | Yêu cầu Node | Kết luận |
| --- | --- | --- |
| `@angular-devkit/core`, `schematics`, `schematics-cli` 22.1.5 | `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` | Gate 1 dùng 24.14.1 nên phát `EBADENGINE`. Nhánh 24 cần tối thiểu 24.15.0. |
| NestJS CLI 12.0.0 / core 12.0.1 | `>=20.11` / `>=20` | Nhánh 24 đã chọn đáp ứng. |
| Vite 8.2.2 / Vitest 4.1.11 | Vite từ 22.12.0 trên nhánh 22+, Vitest nhận nhánh 24 | Nhánh 24 đã chọn đáp ứng. |

Chọn **Node 24 LTS, `>=24.15.0 <25`** cho Windows demo. Khuyến nghị bản vá 24.x mới còn được phân phối trong nhánh. Node 24.15.0 là ngưỡng tương thích đã đối chiếu từ lockfile, không phải bản vá mới nhất. [Angular version compatibility](https://angular.dev/reference/versions) · [Node.js 24.15.0 LTS](https://nodejs.org/en/blog/release/v24.15.0).

**Đã kiểm tại Gate 2.** Trên bản `git archive` của baseline giải nén mới vào thư mục ignored, Windows x64, chạy `npm ci --engine-strict --offline --no-audit --no-fund` rồi `npm run build` ở cả Backend/Frontend bằng Node **24.22.3** có sẵn và npm **11.11.0**. Cài 375 gói Backend và 27 gói Frontend, hai build đạt, không phát `EBADENGINE`. Backend còn cảnh báo deprecation của `tsconfck@3.1.6`. Lượt này dùng cache, xác nhận tương thích toolchain và lockfile; kiểm cài theo runbook, browser và full regression trên ứng viên 007 thuộc Gate 3.

## Bằng chứng Gate 1 đã đối chiếu

- `.local/mvp007-audit/evidence.json` ghi Chrome 158, MariaDB 10.4.32, 8 migration, 67 API responses ở Chrome, 19 lượt HTTP trực tiếp, 5 lượt POST vào FastAPI, 16 layout. D = 2026-12-04, tuần = 2026-11-30. Ca Risk có logit `-1.0267118229935226`, probability `0.2637220822888594`. Ảnh 02/03 chỉ điểm vào prototype, 11 đối chiếu history, 14 xác nhận HR còn 18 giờ, 15 minh chứng DEV thiếu ngữ cảnh công việc.
- Audit ghi 2 quyết định, 1 Allocation, 2 Application Result sau khi thử thêm Apply cho REJECT và replay thành công. Hash/count Project và Task giữ nguyên. Đây là mốc trước thay đổi 007. Không dùng schema, phiên, token hay DB username từ lần audit làm mặc định cho demo.
- Gate 1 kiểm Python 3.12.9, fresh install FastAPI 0.165.1, Uvicorn 0.55.0, scikit-learn 1.8.0; hai gói đầu không pin nên cần ghi phiên bản lần chạy. 311 ca và SHA-256 là kết quả baseline Gate 1. [Bằng chứng runtime Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md#browser-và-database) · [Runbook thiết kế](quickstart.md).

## Lựa chọn có tác động

| Vấn đề | Chọn | Lý do |
| --- | --- | --- |
| Default PM và prototype | Giữ deep link Project thật, point vào `#prototype` có nhãn phụ | Tận dụng view và session hiện hành. Tách state prototype và giữ được minh chứng thiết kế. |
| Fixture nhiều ngày | Định danh ổn định trong một schema/ngày, dùng schema mới mỗi rehearsal hoặc khi xung đột | Không cần thêm metadata table, dọn dữ liệu hoặc ghi đè kết quả trước. Chạy lại cùng ngày có thể kiểm no-op. |
| Tạo account demo | Dùng hash và kiểm policy đang có, đưa insert vào cùng transaction của bộ fixture | Đảm bảo schema không bị seed dở, tránh gọi các endpoint hoặc subcommand mở transaction riêng. |
| Tài liệu hiện trạng | Addendum và link vào spec/contract hiện có | Giữ lịch sử và giảm chỗ trùng thường lệch. |
| Rubric học phần | Chưa thấy tệp rubric/đề cương chính thức trong repo. Các README và Chapter 5 ghi mục tiêu UML/pattern | Chưa có căn cứ repo để kết luận một trong ba AC D3 là điều kiện bắt buộc. Phase A xác nhận nguồn với Technical Lead, chặn nghiệm thu nếu nguồn bắt buộc xung đột. [Truy vết Chapter 5](../../chapter-05-ai-for-software-design-architecture/docs/chapter-05-traceability-matrix.md). |

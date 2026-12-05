# Runbook nghiệm thu Gate 3 — Milestone 009

Đây là kịch bản nghiệm thu trên môi trường riêng. Bằng chứng 008 xác nhận baseline. Các ca ghi mới, race và DEV Allocation có runner và bằng chứng riêng của 009. [Ma trận nghiệm thu](plan.md#ma-trận-nghiệm-thu)

## 1. Xác nhận checkout và toolchain

Ứng viên triển khai phải có tổ tiên là release 008 `61173abff4779f022e507abf5618d7e72c03fb5c`. Ghi lại SHA/tree ứng viên, phiên bản Node, npm, Python, Chrome và MariaDB. Dùng Node 24 LTS từ 24.15.0 đến trước 25 và Python 3.12 như Quickstart 007. Bản release đã xác minh với Node 24.22.3 và MariaDB 10.4.32. [Runbook Windows](../007-mvp-finalization/quickstart.md)

```powershell
git merge-base --is-ancestor 61173abff4779f022e507abf5618d7e72c03fb5c HEAD
if ($LASTEXITCODE -ne 0) { throw 'Ứng viên không dựa trên release 008.' }
git rev-parse HEAD 'HEAD^{tree}'
git status --short --branch
node --version
npm --version
```

Nếu chạy Spec Kit, đặt `SPECIFY_FEATURE_DIRECTORY=specs/009-hr-dev-workspace-completion` và `SPECIFY_FEATURE_NO_PERSIST=1` trong phiên PowerShell dùng cho milestone. Cấu hình feature repo đang ghim mốc cũ và được giữ riêng.

## 2. Dựng fixture cô lập và dịch vụ thật

1. Dùng instance MariaDB loopback trên cổng riêng và databasedir riêng, schema mới dạng `rms_ai_showcase_008_009_<run>` để seed showcase 008 chấp nhận. Xác minh `SELECT DATABASE(), @@port, @@datadir, VERSION()`, quyền user giới hạn trên schema đích và InnoDB cho các bảng nghiệp vụ. Không dùng schema người dùng hoặc instance đang mở cho review V4.
2. Dùng `backend/.env.example` làm mẫu để tạo file Gate 3 local ngoài Git, tùy chọn `.local/mvp009/private/runtime.env`. DB/Origin/port và khóa Risk/What-if dành riêng lượt thử. Kiểm biến môi trường kế thừa và guard schema như Quickstart 007. Build Backend trước lệnh migration. Chạy tám migration baseline trên schema rỗng. P0 không thêm migration.
3. Dùng `dist/database/seed-showcase.js --schema <schema>` với file môi trường đích và bốn `SHOWCASE_*_PASSWORD` đúng [runbook showcase](../008-professional-ui-ux/visual-revision-v3.md#showcase). Tạo fixture DEV thứ hai bằng công cụ quản trị hiện có hoặc harness test trên schema cô lập. Hai DEV có Employee khác nhau; có hai PM với hai Project khác chủ, một HR thử nghiệm. Dùng Employee đã liên kết DEV cho ca personal allocation. Dùng một Employee mới khác để kiểm thao tác HR tạo hồ sơ không sinh UserAccount.
4. Khởi động Vite, NestJS và FastAPI theo Quickstart 007 với cổng/Origin riêng. Vite proxy cùng origin. Kiểm health và một ca Risk `scored` qua UI, vì health chỉ là liveness. Đối chiếu DB target của ứng dụng từ harness trước mỗi tác vụ ghi.

## 3. Kiểm thử mới trên MariaDB thật

Hai runner tự khởi động NestJS và MariaDB cô lập. Runner Chrome cũng
khởi động Vite, FastAPI và Chrome headless. Tạo thư mục mới
`.local/mvp009/gate3-<run>` và copy bộ datadir XAMPP pristine vào hai thư
mục con `db` và `db-chrome`. Dùng bản sao ứng viên có `backend/`, `frontend/`
và dependencies tương ứng, build Backend trước khi chạy. Runner tạo
schema, cấu hình test và secret riêng trong process sau khi đối chiếu
loopback, cổng và datadir. Dùng 33329/3029 cho MariaDB runner,
33330/3030/5200/8030 cho Chrome runner. Đặt `RMS009_XAMPP_MYSQL` trỏ vào
thư mục cài MariaDB của XAMPP. Có thể đặt `RMS009_AI_ROOT`,
`RMS009_AI_PYTHON` và `RMS009_CHROME` để chọn cây mã AI, Python và Chrome
dùng cho lượt kiểm. Chạy lệnh từ `backend/` của ứng viên. [Tác vụ](tasks.md)

```powershell
$env:RMS009_RUN_DIR = '<đường dẫn tuyệt đối tới .local/mvp009/gate3-<run>>'
$env:RMS009_XAMPP_MYSQL = '<đường dẫn tới thư mục mysql của XAMPP>'
node test/runtime/hr-dev-workspace.mariadb.mjs
if ($LASTEXITCODE -ne 0) { throw 'Kiểm chứng MariaDB 009 chưa đạt.' }
node test/runtime/hr-dev-workspace.chrome.mjs
if ($LASTEXITCODE -ne 0) { throw 'Kiểm chứng Chrome 009 chưa đạt.' }
```

- **T01 — HR writes.** Chạy AT-009-01/02/04/06 bằng request authenticated. Kiểm 201 và SQL, ca trùng link 201/409, quỹ thiếu/0, số không hợp lệ và chặn xuống dưới tổng. Mở UI xác nhận lỗi minh bạch và dữ liệu mới sau reload.
- **T02 — Concurrency.** Dùng hai request với phiên độc lập và hai connection. Dừng có kiểm soát sau khi một transaction lấy khóa Employee, xác minh request kia đang đợi khóa, rồi tiếp tục theo cả hai thứ tự. Khởi tạo quỹ 10, PM có ACCEPT hỗ trợ 6, HR PATCH 5 từ quỹ 10. HR trước thì 200 và Apply thiếu giờ. Apply trước thì 201 và HR nhận lỗi thấp hơn tổng. Bổ sung hai PM khác Project, hai HR cùng snapshot, deadlock victim hoặc lock timeout, rollback sau UPDATE, và mất phản hồi sau commit. Ghi hàng Employee, Allocation, ApplicationResult và SQL đối chiếu cho từng pha. Dùng barrier/lock quan sát được, tránh khẳng định tranh chấp chỉ vì hai promise được tạo cùng lúc.
- **T03 — Mốc tuần.** Harness điều khiển đồng hồ server trong khi giữ engine thật. Chạy qua 00:00 thứ Hai theo giờ Việt Nam ở ba điểm của AT-009-05. Dùng fixture độc lập cho từng ca và kiểm committed rows. Dữ liệu rollback phải đọc lại bằng connection mới.
- **T04 — Chrome xuyên vai trò.** Đăng nhập HR, thêm Employee/Skill/link và cập nhật quỹ, reload. Đăng nhập PM đúng Project, Risk scored rồi chạy cả Recommendation và Optimization, đi What-if → REJECT và What-if → ACCEPT. Thu ảnh/SQL trước Apply. Gây stale với một thay đổi HR đã lưu, kiểm thất bại và tạo phương án mới. Apply hợp lệ cho Employee có DEV thử, replay và reload. Đăng nhập DEV kiểm allocated/quỹ và đối chiếu SQL, DEV khác không thấy dòng đó. Kiểm hồ sơ/công việc và chặn HTTP sai quyền của mỗi role.

Lưu ảnh, kết quả HTTP không có cookie/proof/credential, phiên bản dịch vụ và SQL snapshot theo AT vào `.local/mvp009/<run>/`. Giữ cả ca negative và rollback. Tách unit/double khỏi HTTP+MariaDB thật và Chrome. Các test data đều synthetic.

## 4. Hồi quy và bàn giao

| Nơi chạy | Lệnh và bằng chứng |
| --- | --- |
| `frontend/` | `npm ci --engine-strict`, `npm test`, `npm run build`, `npm run lint`. Giữ 61 test baseline, báo test mới theo nhóm. |
| `backend/` | `npm ci --engine-strict`, `npm test -- --maxWorkers=2`, `npm run test:e2e -- --maxWorkers=2`, `npm run build`, `npm run lint`. Giữ 198 unit và 52 HTTP E2E baseline. |
| `ai-service/` | `& .venv/Scripts/python.exe -B -m unittest discover -v`, `Get-FileHash artifacts/*.json -Algorithm SHA256`. Giữ 15 unittest và đối chiếu [ba SHA-256](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu). |
| Repo | `git diff --check`, liên kết tài liệu, kiểm danh sách file và bề mặt API. Báo P0/P1, kết quả thực của từng AT, caveat và vấn đề Critical/High. |

Gate 3 chỉ PASS khi P0 đủ chứng cứ, ca concurrency và ghi mới dùng MariaDB thật, cả 326 test baseline đạt cùng build/lint/checksum và browser E2E. Kết luận giữ AC-US-06-02 mở và ghi phạm vi giới hạn Availability.

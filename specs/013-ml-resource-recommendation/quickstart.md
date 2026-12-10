# Quickstart kiểm chứng — Milestone 013

**Kịch bản dành cho gate triển khai đã được duyệt.** Gate 2 chỉ rà soát tài liệu và baseline. Các lệnh kiểm toàn hệ thống dưới đây cần ứng viên đã có mã, migration, model được duyệt và môi trường phù hợp.

## Baseline và môi trường

- Windows PowerShell, Node 24 LTS ≥24.15.0, Python 3.12, scikit-learn 1.8.0, MariaDB và Chrome. Node tại Gate 2 là 24.14.1. Ghi phiên bản, SHA ứng viên và config theo tên biến, không ghi giá trị bí mật.
- Dùng checkout/runner test với datadir, port, schema MariaDB và account thử nghiệm cô lập. Từ kết nối dự kiến chạy migration, kiểm `SELECT DATABASE(), @@port, @@datadir, VERSION()`, ledger và tên schema. Backup và thử restore trên clone trước DDL. Reuse cấu hình env, seed và startup [walkthrough 012](../../chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows), cùng [runner 012](../012-multi-week-resource-planning/quickstart.md).
- Chuẩn bị Task TODO chưa giao cần 12 giờ, ngày hạn trong W0, Skill xác nhận, một DEV đủ 12 giờ exact, một DEV chỉ 5 giờ, một DEV đã có Allocation cùng Project–Week sau khi tăng declaration để quỹ còn nguyên, một DEV chỉ có Allocation W+1 và một DEV không active. Có thêm Task sai revision/hạn/owner và Task đã giao. Kiểm danh sách hiện hành cho hỗ trợ một phần.
- Tạo bộ dữ liệu synthetic bằng quy trình và manifest được duyệt ở [Research](research.md#r02--dữ-liệu-synthetic-và-chia-tập). Khi đạt Q1–Q3, deploy artifact ứng viên đã xác thực và độc lập với Risk vào clone để đo Q4/Q5 và nghiệm thu Q6. Chuẩn bị thêm profile sai checksum hoặc timeout để kiểm fallback. Không dùng Enterprise Showcase làm dữ liệu training.

## Lệnh dự kiến sau triển khai

Với venv và dependency phù hợp đã được cấp, chạy từ thư mục tương ứng:

| Thư mục | Lệnh | Bằng chứng |
| --- | --- | --- |
| `ai-service/` | `.\.venv\Scripts\python.exe -B -m unittest discover -q` | Các ca Risk và Recommendation, manifest/parity, XAI và batch/schema. |
| `backend/` | `npm.cmd test`, `npm.cmd run test:e2e`, `npm.cmd run build`, `npm.cmd run lint` | Unit, HTTP test fixture, build/lint. |
| `frontend/` | `npm.cmd test`, `npm.cmd run build`, `npm.cmd run lint` | State, request races, decoder, build/lint. |

Trên clone đã xác minh, build NestJS và chạy TypeORM theo runbook bằng tệp env riêng. Dùng `node --env-file="$rmsCloneEnv" node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js` từ `backend/` sau khi đặt `$rmsCloneEnv` trỏ đến cấu hình thử nghiệm đã kiểm. Nếu rehearsal down, dùng clone disposable riêng và quy trình [phục hồi](data-model.md#di-trú-và-phục-hồi). Khởi động FastAPI từ `ai-service/` bằng `.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port <cổng-AI-test>`, NestJS bằng `node --env-file="$rmsCloneEnv" dist/main.js` và Vite dùng proxy cấu hình của clone. Hãy giữ credential runtime của Recommendation tách cấu hình Risk. Node và AI venv dùng phiên bản đã duyệt.

## Kịch bản Chrome và MariaDB

1. Đăng nhập HR tạo hoặc sửa declaration fixture, chuyển PM owner mở Project. Chế độ Skill–Week vẫn trả đủ/thiếu giờ theo logic cũ. Chụp scope và digest Task, Decision, Allocation, journal và Risk trước lượt AI.
2. Chạy inference Task-based và đối chiếu requestId, artifact checksum, feature vector QA synthetic và điểm cùng fixture golden. Điều chỉnh một feature hợp lệ có độ nhạy đã được kiểm trước trên artifact, chạy lại và đối chiếu với prediction thật; test dữ liệu khác task/skill bị stale. Snapshot DB sau inference giống snapshot trước ở bảng nghiệp vụ. Đánh giá chất lượng theo cổng Q1–Q6.
3. Mô phỏng với receipt rồi so exact Task/Allocation/journal trước và sau. Ghi ACCEPT, xác nhận chỉ Decision/evidence đổi. Apply riêng và kiểm idempotency. REJECT và không ACCEPT không Apply được. Dùng hai kết nối/barrier thử Apply v3 hai lần khác Decision hoặc legacy Apply xen vào rồi tăng declaration từ HR. Guard cùng Project–Week phải chặn v3 ngay cả khi remaining quay về giá trị cũ.
4. PM giao Task bằng luồng 010, dùng Allocation W0, rồi DEV được giao cập nhật status, PM có thể reopen. Đối chiếu một event mỗi revision trở thành công, log lỗi phải rollback cùng Task; retry/rollover không ghi thêm. Kiểm timeline UTC qua cutoff, episode pending/unknown/censored và thay deadline. Đối chiếu hồ sơ legacy Task DONE rỗng timestamp.
5. Thử HR, DEV, PM ngoài Project, session hết hạn, receipt sai chữ ký, request lặp, mạng lỗi, sai artifact, batch sai, response muộn và bàn phím trên Chrome tại 1366×768, 1440×900 và 1920×1080. Dùng cùng fixture xác nhận Risk scoring/XAI, Exact Max Flow, PM Decision legacy và Assignment không bị tác động bởi lỗi Recommendation.

## Bàn giao bằng chứng

Báo SHA, phiên bản môi trường, fixture và experiment ID, command, PASS/FAIL/SKIP theo lớp, output test, hashes, parity report, SQL trước/sau đã lược danh tính, ảnh Chrome và kết quả rollback. Model NO-GO dùng fallback có nhãn và ghi rõ AC inference thật chưa nghiệm thu. Chỉ bật ML khi model + runtime cùng đạt cổng đã duyệt. [Checklist nghiệm thu](checklists/acceptance.md)

## Runner Gate 3

Chạy trong backend sau npm run build bằng Node 24 LTS đáp ứng README. Các runner yêu cầu RMS009_XAMPP_MYSQL trỏ đến thư mục cài MariaDB, Chrome thật và Python venv repo. Chuẩn bị hai datadir bản sao riêng trong .local/rms013-gate3/db và .local/rms013-gate3/db-chrome từ datadir demo đã dừng và xác minh nguồn synthetic. Runner bind 127.0.0.1 ở port DB 33354/33355, đối chiếu realpath, dựng schema mới từ seed-showcase 012 và sao lưu qua mysqldump trước khi bật Gate 3. Tên database một mình không dùng để chứng minh nguồn dataset.

- node test/runtime/ai-task-closed-loop.mariadb.mjs
- node test/runtime/ai-task-closed-loop.chrome.mjs

Kết quả ghi dưới .local/rms013-gate3/evidence. Nếu DDL bị gián đoạn, giữ schema lỗi và restore backup vào schema cô lập mới để đối chiếu ledger rồi migrate lại. Chỉ chạy down khi đã dừng ghi và journal, taskContext, aiTaskId đều rỗng. Việc tắt closed-loop giữ dữ liệu đã commit.

Các runner Final Gate 3 kiểm AT-013-03/05/06/11/14/15 và báo Q6 từ bằng chứng độc lập. Chrome chỉ lưu ảnh ba viewport desktop theo D013-09. Outcome runner ghi cận đọc UTC của kết nối autocommit, ánh xạ cửa sổ đồng hồ thật sang cutoff của fixture bằng offset cố định và giữ UNKNOWN nếu không đủ bằng chứng commit. [Kết quả](final-acceptance-report.md)

## Tái lập 013 từ checkout mới

Cài hai package Node bằng `npm ci --engine-strict`, tạo Python 3.12 venv ở `ai-service/.venv` và cài `requirements.txt` như hướng dẫn [chạy dự án](../../README.md#chạy-dự-án). Kiểm Node mà npm thực sự dùng từ 24.15.0, rồi chạy `npm run build` trong `backend/`. Dùng Chrome desktop và bản MariaDB cho Windows có `mysql_install_db.exe` hoặc trình khởi tạo tương đương.

Nếu PowerShell gọi npm qua bộ cài Node cũ, chạy `npm-cli.js` bằng executable Node LTS đang chọn hoặc mở terminal của trình quản lý phiên bản. Runner 013 tự chọn phép thay đổi đầu vào vẫn hợp lệ trong W0. Vào Chủ nhật, fixture thay giờ ước lượng thay vì dời deadline sang tuần sau.

Từ repository root, đặt `$env:RMS009_XAMPP_MYSQL` trỏ tới thư mục MariaDB có `bin/mysql_install_db.exe`. Tạo hai datadir mới dưới checkout. Runner tự tạo schema và tài khoản thử nghiệm cho từng lần chạy, dùng hai cổng loopback 33354/33355 và FastAPI 8054/8055.

```powershell
$rms013DataRoot = Join-Path (Get-Location) '.local/rms013-gate3'
New-Item -ItemType Directory -Force -Path $rms013DataRoot | Out-Null
$rms013Init = Join-Path $env:RMS009_XAMPP_MYSQL 'bin/mysql_install_db.exe'
foreach ($rms013Instance in @(@('db', 33354), @('db-chrome', 33355))) {
  $rms013Data = Join-Path $rms013DataRoot $rms013Instance[0]
  if (Test-Path -LiteralPath $rms013Data) { throw 'Datadir đã tồn tại. Chọn checkout thử nghiệm mới hoặc dùng lại datadir 013 đã xác minh.' }
  & $rms013Init "--datadir=$rms013Data" "--port=$($rms013Instance[1])"
  if ($LASTEXITCODE) { throw 'Khởi tạo MariaDB 013 thất bại.' }
}
Push-Location backend
try {
  node test/runtime/ai-task-closed-loop.mariadb.mjs
  if ($LASTEXITCODE) { throw 'Kiểm thử MariaDB 013 thất bại.' }
  node test/runtime/ai-task-closed-loop.chrome.mjs
  if ($LASTEXITCODE) { throw 'Kiểm thử Chrome 013 thất bại.' }
} finally { Pop-Location }
```

Runner chạy 11 migration, seed dữ liệu 012, sao lưu, sau đó mở gate 013 và kiểm migration thứ 12 cùng rollback trên schema dùng một lần. `RECOMMENDATION_DEMO_ENABLED`, `RECOMMENDATION_CLOSED_LOOP_ENABLED`, `RECOMMENDATION_DEMO_SCHEMA`, `RECOMMENDATION_GATE3_DATADIR` và token test do runner cấp riêng theo instance. Chạy demo thủ công cần cùng nguyên tắc xác minh, một schema mới `rms_ai_showcase_008_013_*` và token Recommendation tách Risk. Dữ liệu runtime, `.env`, ảnh và log nằm ngoài danh sách commit.

Để chạy đủ 66 ca HTTP E2E, đặt `RMS013_LIVE_AI_URL` trỏ tới FastAPI loopback riêng với credential test của suite `backend/test/ai-task-recommendation.e2e-spec.ts`. Credential fixture được tạo từ byte 0 đến 31, encode base64url, chỉ dùng cho FastAPI test riêng. Chạy `npm run test:e2e` từ `backend/`. Nếu thiếu URL này, ca nối FastAPI thật sẽ báo skip.

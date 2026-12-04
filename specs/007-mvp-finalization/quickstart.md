# Quickstart Gate 3 — Windows fresh clone và demo 007

Runbook thiết kế. Node/npm strict install và build đã kiểm trên baseline tại Gate 2. Seed, điều hướng 007 và full browser theo quy trình này được nghiệm thu ở Gate 3. [Ma trận AT](plan.md#ma-trận-fr-ac-và-kiểm-thử) · [CLI seed dự kiến](contracts/demo-seed-cli.md).

## 1. Chuẩn bị checkout và toolchain

Checkout sạch ứng viên 007 đã review, trên thư mục riêng. Ghi SHA, `node --version`, `npm --version`, `py -3.12 --version`, Chrome và phiên bản DB. Dùng **Node 24 LTS, từ 24.15.0 đến trước 25**. Cặp đã kiểm ở Gate 2 là Node 24.22.3 và npm 11.11.0. Nếu máy có nhiều Node, kiểm `Get-Command node -All` và PATH của terminal. [Bằng chứng chọn phiên bản](research.md#node-và-dependency).

Chạy lần lượt trong từng thư mục:

```powershell
# backend/
npm ci --engine-strict
npm run build

# frontend/
npm ci --engine-strict
npm run build

# ai-service/
py -3.12 -m venv .venv
& .venv/Scripts/python.exe -m pip install -r requirements.txt
& .venv/Scripts/python.exe -m pip check
```

Nếu gặp `EBADENGINE`, chọn đúng binary Node 24 và chạy lại strict install. Ghi phiên bản Python package của lần chạy với `pip list` hoặc `pip freeze` lưu ngoài Git. Khi npm registry không truy cập được, dùng cache đã chuẩn bị và ghi rõ lượt `--offline`.

Bộ dependency chính của bản rehearsal Windows đã chạy với Python 3.12.9,
FastAPI 0.165.1, Uvicorn 0.55.0 và scikit-learn 1.8.0. Lưu kết quả
`pip freeze` từ venv đã kiểm vào thư mục evidence local của lượt chạy.
Để đối chiếu một lần cài khác, dùng danh sách đó làm constraints với
`pip install -r requirements.txt -c <đường-dẫn-freeze>`, rồi chạy
`pip check`, Python unittest và một ca `scored` qua PM. Hai lockfile
JavaScript vẫn là nguồn cài đặt của Node.

## 2. Schema, secret, migration và seed

1. Trên instance MariaDB dev/demo loopback, người vận hành tạo schema rỗng, thí dụ `rms_ai_demo_007_rehearsal1`, và user DB chỉ có quyền migration/đọc/ghi trên schema đó. Runtime đã kiểm với MariaDB 10.4.32. Migration Auth 002 kiểm tên dòng MariaDB khi chạy. Kiểm host, port, schema, DB user và phạm vi quyền, rồi chạy `SELECT DATABASE(), VERSION()` trong đúng kết nối đích. [Migration Auth](../../backend/src/database/migrations/1791240000000-add-auth-and-project-owner.ts).
2. Trong checkout demo, copy `backend/.env.example` thành **`backend/.env.demo`**. Điền `DB_HOST` loopback, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`; dùng `AUTH_MODE=local`, `AUTH_FRONTEND_ORIGIN=http://127.0.0.1:5173`, `AI_SERVICE_URL=http://127.0.0.1:8001`. Kiểm `git check-ignore backend/.env.demo` trước khi điền. Cấp riêng bốn biến `DEMO_*_PASSWORD` theo contract CLI, giữ ngoài Git.
3. Tạo `RISK_SERVICE_TOKEN`, `WHAT_IF_CONTEXT_SECRET` và `WHAT_IF_DECISION_SIGNING_KEY` riêng từng giá trị, định dạng 32 byte ngẫu nhiên base64url. Có thể dùng `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"` và gán output vào biến local để điền file, tránh in bí mật lên màn hình trình diễn. Giữ các khóa không đổi qua restart trong cùng lượt. FastAPI và NestJS dùng cùng Risk token.
4. Dùng file demo tường minh cho migration và seed. Mở terminal mới dành cho
   demo. Biến môi trường sẵn có được Node ưu tiên trước file `--env-file`.
   Nếu kiểm tra dưới đây báo trùng, dùng terminal sạch hoặc sửa cấu hình
   demo đã được xác nhận trước khi chạy. Trong `backend/`, sau build:

```powershell
$demoInherited = @('DB_HOST','DB_PORT','DB_USERNAME','DB_PASSWORD','DB_DATABASE',
    'AUTH_MODE','AUTH_FRONTEND_ORIGIN','AI_SERVICE_URL','RISK_SERVICE_TOKEN',
    'WHAT_IF_CONTEXT_SECRET','WHAT_IF_DECISION_SIGNING_KEY',
    'DEMO_PM_PASSWORD','DEMO_OTHER_PM_PASSWORD','DEMO_HR_PASSWORD','DEMO_DEV_PASSWORD') |
    Where-Object { Test-Path "Env:$_" }
if ($demoInherited) { throw ('Biến môi trường trùng file demo: ' + ($demoInherited -join ', ')) }
node --env-file=.env.demo -e "const e=process.env;if(e.DB_DATABASE!=='rms_ai_demo_007_rehearsal1'||e.DB_HOST!=='127.0.0.1')process.exit(1);console.log(e.DB_HOST,e.DB_PORT,e.DB_DATABASE)"
if ($LASTEXITCODE -ne 0) { throw 'Đích migration không khớp schema demo kỳ vọng.' }
node --env-file=.env.demo node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js --transaction each
if ($LASTEXITCODE -ne 0) { throw 'Migration demo chưa đạt.' }
npm run seed:mvp:local -- --schema rms_ai_demo_007_rehearsal1
if ($LASTEXITCODE -ne 0) { throw 'Seed demo chưa đạt.' }
npm run seed:mvp:local -- --schema rms_ai_demo_007_rehearsal1
```

Lượt đầu trên schema rỗng có 8 migration và seed `created`, lượt hai `unchanged`. Đối chiếu tuần, D, counts và hash khi cần. Khi muốn bắt đầu lại hoặc đổi ngày diễn tập, tạo và cấu hình **schema demo mới** rồi làm lại bước 1–4. Không trỏ lệnh migration vào database người dùng. [Mô hình seed](data-model.md) · [CLI và điều kiện đích](contracts/demo-seed-cli.md).

## 3. Khởi động bốn thành phần

Database đã chạy và migrate. Mở terminal riêng cho từng ứng dụng. Trong `ai-service/`, cấp riêng giá trị Risk token của `.env.demo` cho tiến trình hiện tại:

```powershell
$demoRiskLine = @(Get-Content -LiteralPath ../backend/.env.demo | Where-Object { $_ -match '^RISK_SERVICE_TOKEN=[A-Za-z0-9_-]{43}$' })
if ($demoRiskLine.Count -ne 1) { throw 'Kiểm tra cấu hình RISK_SERVICE_TOKEN của demo.' }
$env:RISK_SERVICE_TOKEN = $demoRiskLine[0].Substring('RISK_SERVICE_TOKEN='.Length)
& .venv/Scripts/python.exe -B -m uvicorn main:app --host 127.0.0.1 --port 8001
```

Trong `backend/`, xác minh terminal dùng cùng đích demo và các biến
không trùng như bước 2 trước khi chạy:

```powershell
node --env-file=.env.demo dist/main.js
```

Trong `frontend/`:

```powershell
$env:BACKEND_URL = 'http://127.0.0.1:3000'
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Kiểm cổng thật từ log Backend và cập nhật `BACKEND_URL` nếu phải dùng cổng khác. Kiểm `http://127.0.0.1:3000/health`, `http://127.0.0.1:8001/health`, và mở đúng `http://127.0.0.1:5173` đã cấu hình Origin. Một ca PM `scored` xác nhận token/backend/proxy/DB/artifact phối hợp.

## 4. Browser smoke và kiểm dữ liệu

1. Dùng Chrome 1280×900. Login PM từ root → danh sách thật → Project happy → Sprint/Task → Risk/XAI. Đối chiếu ngày và nhãn synthetic. Mở riêng prototype, thực hiện lựa chọn minh họa, so network và dữ liệu trước/sau rồi quay lại Project thật.
2. Trong cùng Project mở Recommendation để xem ứng viên, chạy What-if và REJECT. Mở Optimization với 2 giờ Thanh toán và 3 giờ Kiểm thử, chọn đúng gợi ý Thanh toán có context, chạy What-if rồi ACCEPT. So quỹ trước Apply và chỉ sau thao tác Apply mới đối chiếu Allocation đã ghi. Kiểm replay, reload, lịch sử quyết định và lịch sử áp dụng.
3. Logout → HR: đọc đúng Skill, declared/allocated/remaining. Logout → DEV: xem hồ sơ và Skills, Work context vẫn báo chưa có. PM ngoài Project, HR và DEV được kiểm route theo quyền 002 bằng HTTP thật. Kiểm rằng logout thu hồi phiên.
4. PM đổi Project sang thiếu hạn và cửa sổ rỗng, cần thông báo đúng và không hiện xác suất. Dừng FastAPI trên instance audit, chấm lại báo lỗi, khởi động rồi retry thấy kết quả mới. Chụp ảnh các mốc, dùng 390×844 để kiểm mobile và P1 nếu có.
5. Ghi SQL count/digest trước-sau cho Project, Task, quyết định và Allocation theo từng khoảng. Risk/What-if không thay đổi trong khoảng đo tương ứng, ACCEPT ghi Decision riêng, Apply thêm đúng Allocation và Application Result. Lấy quỹ HR từ dữ liệu thật. Lưu log, ảnh và fixture manifest không chứa bí mật dưới `.local/mvp007/`.

## 5. Full regression và checksum

| Thư mục | Lệnh |
| --- | --- |
| `backend/` | `npm run build`, `npm run lint`, `npm test -- --maxWorkers=2`, `npm run test:e2e -- --maxWorkers=2` |
| `frontend/` | `npm test`, `npm run build`, `npm run lint` |
| `ai-service/` | `& .venv/Scripts/python.exe -m pip check`, `& .venv/Scripts/python.exe -B -m unittest discover -v`, `Get-FileHash artifacts/*.json -Algorithm SHA256` |
| Repo | `git diff --check`, whitespace cho file mới, liên kết/anchor, trạng thái và phạm vi diff, scan secrets và binary dữ liệu local. |

Giữ 191 Backend unit, 52 Backend HTTP E2E có double, 53 Frontend, 15 AI gốc. Báo test mới riêng. Đối chiếu ba SHA-256 với [Quickstart 004](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu) và xác minh có browser thật trên cùng phiên bản code đang nghiệm thu.

## 6. Khắc phục lỗi thường gặp

| Dấu hiệu | Kiểm và xử lý |
| --- | --- |
| DB/migration/seed báo lỗi | Đọc thông báo, kiểm schema thực, quyền user và 8 migration. Với fixture khác ngày hoặc xung đột, tạo schema demo mới. |
| Login 401/403, workspace sai | Kiểm đúng account và Origin, không trộn `localhost` với `127.0.0.1`. Kiểm browser session bằng logout/login, đối chiếu role/ownership trên server. |
| FastAPI health đạt nhưng Risk 503 | Kiểm token hai tiến trình, URL, artifact và SHA-256, thực hiện một ca `scored` qua PM rồi retry. Liveness không thay thế smoke inference. |
| Không có ứng viên hoặc không Apply | Kiểm đúng ngày/tuần Việt Nam, Skill và quỹ còn lại. Tách `REJECT`, phương án stale và Apply chưa xác nhận; dùng history và đọc lại kết quả trước retry theo 006. |
| DEV không có công việc | Trạng thái hiện hành theo 002. Đối chiếu hồ sơ/Skills, giữ AC-US-06-02 mở theo D3. |

[Checklist nghiệm thu](checklists/acceptance.md).

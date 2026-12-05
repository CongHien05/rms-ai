# Quickstart nghiệm thu — Milestone 012

Dành cho ứng viên được phép ở Gate 3. Baseline release 011 `527a20eb294881a7bf48517cfa0eb9f8783397b1`. [Kế hoạch](plan.md) · [Checklist](checklists/acceptance.md).

## Chuẩn bị và kiểm schema

1. Checkout ứng viên và trích riêng baseline để dựng/seed bằng code 011. Dùng Node 24 LTS, Python 3.12, MariaDB loopback và Chrome. Chuẩn bị datadir, port, schema, user và origin riêng cho clone migration, race và Chrome. Kiểm `SELECT DATABASE(), @@port, @@datadir, VERSION()` trong chính kết nối test. Dùng guard của runner có sẵn và backup clone. [Runner 011](../011-ai-risk-intelligence/quickstart.md#5-runner-và-kết-quả-gate-3).
2. Migrate baseline đủ 10 migration, seed rồi tạo fixture hợp lệ gồm 0, `0.301`, >168, tuần lịch sử, tương lai ngoài horizon, over-allocated và Allocation thiếu declaration. Dùng clone lỗi riêng cho half-pair, ngày sai hoặc case schema/ledger mismatch. Chụp digest 011, chạy preflight và migration của ứng viên đã review. So bảng, FK/index, exact driver và digest legacy; thử restore và chạy lại. Thử guarded down trước ghi và sau khi có mutation/multiple weeks trên clone disposable. [Migration policy](migration.md).
3. Chạy các runner 012 từ `backend/` sau build, với `RMS009_XAMPP_MYSQL` trỏ tới XAMPP MariaDB. Dựng bản Backend và Frontend 011 từ baseline trong `.local/mvp012/baseline/`. Dùng các datadir test đã khởi tạo trong `.local/mvp012/gate3/`. Quá trình chạy tự tạo schema test mới sau khi xác nhận cổng, datadir và MariaDB loopback. [Runner migration](../../backend/test/runtime/resource-planning-migration.mjs) · [Runner MariaDB](../../backend/test/runtime/resource-planning.mariadb.mjs).

   | Runner từ `backend/` | Datadir riêng | Cổng MariaDB |
   | --- | --- | ---: |
   | `node test/runtime/resource-planning-migration.mjs` | `db-migration` | 38491 |
   | `node test/runtime/resource-planning.mariadb.mjs` | `db` | 38492 |
   | `node test/runtime/resource-planning.chrome.mjs` | `db-chrome` | 38493 |
   | `node test/runtime/resource-planning.compatibility.mjs` | `db-compat` | 38494 |

   Hai kết nối MariaDB và barrier sau khóa Employee xác nhận lock waits, row commit/rollback, revision, exact capacity và receipt. Runner Chrome dùng FastAPI cùng Chrome, mặc định dùng venv trong `ai-service/` và bản Chrome Windows cài sẵn. Có thể cấu hình `RMS009_AI_PYTHON` và `RMS009_CHROME`. [Runner Chrome](../../backend/test/runtime/resource-planning.chrome.mjs) · [Runner tương thích](../../backend/test/runtime/resource-planning.compatibility.mjs).

## Chrome HR–PM–DEV và Risk 011

1. Mở showcase 012 với Backend/V4 và FastAPI thật, profile riêng cho HR, hai PM và hai DEV. Tạo mẫu W0/W+1, cùng Employee/Skill liên kết đúng DEV. HR nhập hai lượng khác nhau; đối chiếu summary cả bốn tuần và roster từng tuần, có thêm Employee thiếu declaration với Allocation lịch sử.
2. PM lấy Recommendation và Optimization từng tuần. Mở phương án W+1, thử dùng proof W0 cho W+1 và xác nhận bị từ chối. Chạy What-if đúng W+1, đối chiếu digest quỹ/Allocation giữ nguyên trước ACCEPT. Apply từ ACCEPT, kiểm receipt đúng W+1 và replay cùng ID. Assignment tuần hiện tại chưa nhận eligibility chỉ từ W+1.
3. HR refresh, DEV chính mở Allocation W+1 và kiểm allocated/remaining đúng quỹ. Đối chiếu W0 giữ nguyên cho cả hai vai trò. DEV khác và PM khác không xem được dữ liệu ngoài scope. Reload và logout/login từng role để đọc lại cả hai tuần. Kiểm desktop 1366×768, mobile 390 px, các trạng thái loading/empty/error/conflict.
4. Kiểm tiếp luồng Assignment/status 010 và Risk 011 trên fixture synthetic với FastAPI thật. Chỉ đổi quỹ giữ Assessment digest/freshness theo input Task. DEV đổi Task đúng quyền và khi input thay đổi, Risk stale theo rule 011. Mở Dashboard/History và đối chiếu không inference tự động. [Nghiệm thu 010](../010-task-assignment-closed-loop/quickstart.md) · [Nghiệm thu 011](../011-ai-risk-intelligence/quickstart.md).

## Regression và bằng chứng

| Lớp | Lệnh từ thư mục tương ứng | Gate 2 |
| --- | --- | ---: |
| Frontend | `npm test` hoặc Node chạy script tương ứng | 68/68 |
| Backend unit | `npm test` hoặc `node node_modules/vitest/vitest.mjs run --maxWorkers=3` | 220/220 |
| Backend HTTP E2E dùng doubles | `npm run test:e2e` hoặc Vitest config e2e tương ứng | 54/54 |
| AI | `.venv/Scripts/python.exe -B -m unittest discover -q` | 15/15 |
| **Baseline** | Node 24.22.3, Python 3.12.9, Windows | **357/357** |

Gate 3 giữ 357 ca baseline và thêm 7 ca mới, tổng **364/364**. Chạy `npm run build` và `npm run lint` trong từng ứng dụng. Ba SHA-256 AI artifact khớp tham chiếu 004. Manifest ứng viên và bằng chứng SQL/runtime/ảnh nằm ở `.local/mvp012/gate3/evidence/`. Runner lịch sử 009–011 dùng với baseline ghi trong hồ sơ từng milestone. [Checksum 004](../004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu) · [20 kết quả AT](../../chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3).

# Quickstart nghiệm thu Risk 004

Chạy sau phê duyệt D1–D3. Thực hiện D4 sau quyết định riêng. Sử dụng dev cô lập hoặc clone MySQL/MariaDB và cấu hình đã được kiểm. Ghi commit, phiên bản runtime, cổng, schema đích, thời điểm và kết quả từng AT. [Ma trận](plan.md#ma-trận-fr-acceptance-criteria-và-kiểm-thử)

## 1. Artifact và điểm tham chiếu

Chạy ở `ai-service/` trước và sau nghiệm thu, đối chiếu SHA-256 với các giá trị sau.

| Tệp | SHA-256 |
| --- | --- |
| `artifacts/model.json` | `2b5063fce9352e2207d30fbdcdac9b3cfa49bc807be92bf4713c0dd0b9cc8139` |
| `artifacts/input-schema.json` | `2f2b01f21425b9a74a330abcfba9b2d6a394f7f83f96ad464cf0cef885f33c7d` |
| `artifacts/metrics.json` | `7adfe4e51bc1887cff1e7464cbc34468e9cc43ded4abf570cc791201bd20151e` |

```powershell
Get-FileHash artifacts/*.json -Algorithm SHA256
& .venv/Scripts/python.exe -B -m unittest discover -v
```

Tái lập offline với `generate_samples()` và `split_samples()`, lấy hệ số bằng `load_model()` và score qua `model_probability()`. Lấy lớp dương khi `p > 0.5` như lần tái lập và dùng đối chứng lớp phổ biến của tập train. So sánh 424 mẫu test, precision/recall/F1 và confusion matrix với `metrics.json`. Đối với D4, so sánh trên cả 1.734 mẫu như [research](research.md#bằng-chứng-chạy-tại-gate-2), dùng thêm fixture có hệ số âm, đóng góp 0 và JSON qua Backend. Chạy suy luận từ model cố định và giữ ba tệp làm oracle.

## 2. Khởi động luồng dev

1. Xác nhận đích DB và phiên bản schema từ cấu hình dev/clone, chuẩn bị PM chủ, PM khác, HR, DEV và hai Project có dữ liệu phân biệt được. Đặt bí mật trong cấu hình local. Backend và FastAPI dùng cùng `RISK_SERVICE_TOKEN`. [Cấu hình Backend](../../backend/.env.example) · [Auth/RBAC](../002-auth-rbac/contracts/auth-rbac-api.md)
2. Chạy FastAPI bằng `& .venv/Scripts/python.exe -B -m uvicorn main:app --host 127.0.0.1 --port 8001` tại `ai-service/`. Tại `backend/`, `npm run build` rồi chạy bản build với cấu hình local tương ứng schema dev/clone. Tại `frontend/`, `npm run dev -- --host 127.0.0.1`. Đối chiếu `BACKEND_URL`, `AI_SERVICE_URL` và `AUTH_FRONTEND_ORIGIN` với các cổng đã mở.
3. Trước khi dùng browser, kiểm trực tiếp ví dụ FastAPI từ [README AI Service](../../ai-service/README.md#gọi-inference) với D cố định. Kết quả `BLOCKED` D+7 phải là `0.2637220822888594`. Khi kiểm trên browser, tạo fixture tương đối theo ngày D hiện hành tại Việt Nam. Không truyền ngày đóng băng vào route PM.

## 3. Kiểm chứng browser và DB

1. Chuẩn bị một Project có `BLOCKED` D+7 duy nhất để đối chiếu trực tiếp, một Project có Task mở thiếu hạn kèm Task đủ điều kiện, một Project cửa sổ rỗng hoặc đổi fixture giữa các đợt kiểm độc lập. Thêm fixture biên D/D+1/D+7/D+8 và DONE cho kiểm tra đếm. Ghi dataset đã sắp xếp theo khóa của `projects`, `tasks`, `project_allocations` và `application_results` sau khi chuẩn bị fixture.
2. Đăng nhập PM chủ và mở trang chi tiết Project thật. Bấm đánh giá, lấy response NestJS, đối chiếu FastAPI bằng cùng D và snapshot từ DB. So `projectId`, hai count, status, model và xác suất thô với response, rồi so xác suất đã định dạng với UI. Với ca không điểm, xác nhận UI giải thích đúng, không hiện phần trăm. Nếu D4 vào phạm vi, đối chiếu feature, dấu và giá trị UI với wire và kiểm nhánh fallback.
3. Dừng riêng FastAPI dev, giữ NestJS và browser. Bấm đánh giá để quan sát lỗi và tránh hiện điểm cũ. Khởi động lại FastAPI với artifact đã kiểm hash, thử `scored` rồi bấm **Thử lại** ở UI. Đổi Project khi có lượt trước và xác minh kết quả thuộc Project mới. Kiểm riêng 502/504 bằng test double ở ranh giới Risk Client, bao gồm body JSON sai và phản hồi tới sau timeout.
4. Dùng các tài khoản dev kiểm role/ownership, phiên thiếu hoặc hết hạn và Origin tại HTTP theo AT-08. Ghi status và đối chiếu lượt gọi FastAPI qua log kiểm thử tối thiểu. Test double có thể xác minh `fetch` không được gọi trong các ca bị chặn. Kiểm ID sai tại HTTP và một ca Project không tồn tại.
5. Chụp lại dữ liệu nghiệp vụ ở bốn bảng từ cùng schema, cùng truy vấn/khóa và cùng fixture. So count và digest hoặc values từng dòng. Chạy riêng từng đợt nếu cần chỉnh fixture giữa các đợt. So lại artifact và lưu bằng chứng vào Chapter 8. Không dùng DB production.

## 4. Hồi quy MVP

```text
backend/   npm test -- --maxWorkers=2
backend/   npm run test:e2e -- --maxWorkers=2
frontend/  npm test
ai-service/ .venv/Scripts/python.exe -B -m unittest discover -v
```

Chạy build/lint bên có mã thay đổi sau duyệt. Ghi số test thực tế theo suite và kiểm lại luồng 001 What-if, 002 Auth/RBAC, 003 Decision, 005 Optimization và 006 Apply bằng kịch bản dev/clone hiện có. Chạy hồi quy có ghi với fixture riêng, ngoài khoảng so sánh chỉ đọc AT-09. [Bằng chứng và kịch bản hồi quy](../../chapter-08-ai-software-testing/README.md) · [005 Quickstart](../005-resource-allocation-optimization/quickstart.md) · [006 Quickstart](../006-apply-allocation/quickstart.md)

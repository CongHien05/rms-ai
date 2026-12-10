# Baseline trễ hạn Task — PROPOSED DEMO

Ứng viên 013 bổ sung API Recommendation độc lập dùng `rms013-mlp0-v1-A-forest`, Feature Set A và artifact JSON gzip được khóa SHA-256. Risk tiếp tục dùng artifact cùng hợp đồng hiện tại. Recommendation synthetic dùng `RECOMMENDATION_SERVICE_TOKEN` riêng; runner 013 cấp token cục bộ cho lượt test. [Quickstart 013](../specs/013-ml-resource-recommendation/quickstart.md#tái-lập-013-từ-checkout-mới) · [Hợp đồng inference](../specs/013-ml-resource-recommendation/contracts/ml-inference-api.md)

Để kiểm luồng RMS-AI qua FastAPI, NestJS, Vite và MariaDB showcase, dùng [runbook Windows hiện hành](../chapter-09-ai-technical-documentation/docs/product-walkthrough.md#khởi-động-windows). Phạm vi nghiên cứu trên dữ liệu thật và calibration thuộc Post-MVP.

Mô hình ước lượng liệu có ít nhất một Task đang mở tại D, đến hạn từ D+1 đến
D+7 (gồm hai đầu), vẫn ở trạng thái khác `DONE` vào cuối ngày đến hạn. Rủi ro
bàn giao Project là một chỉ số riêng. Xác suất trên màn PM chưa được kiểm
chứng hoặc hiệu chuẩn trên dữ liệu thật.

Trong huấn luyện synthetic, snapshot tại D lấy trạng thái cuối ngày. Hạn được
gán khi tạo Task và giữ cố định. Lịch sử tới D dựng snapshot, phần sau D xác
định nhãn. Khi PM bấm đánh giá, NestJS đọc trạng thái và hạn hiện hành của các
Task thuộc Project và lấy D theo `Asia/Ho_Chi_Minh` sau lượt đọc. Hệ thống dùng
snapshot của lượt đó, chưa có lịch sử để tái dựng lại ngày cũ.

Chạy model đã lưu trong `ai-service/` bằng môi trường Python 3.12 hiện có.
Cấp `RISK_SERVICE_TOKEN` từ cấu hình ngoài Git cho cả FastAPI và NestJS.

```powershell
& .venv/Scripts/python.exe -m unittest discover -v
& .venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8001
```

Training dùng seed 42. Bốn ngày đánh giá trên mỗi dự án được lấy cách nhau
một tuần. Chỉ các snapshot có Task đủ điều kiện mới vào tập huấn luyện. Chia
train/test theo `projectId` trước khi fit StandardScaler và Logistic Regression.
Baseline đoán lớp phổ biến của train. Kết quả test dùng ngưỡng 0,5, confusion
matrix theo thứ tự `[[TN, FP], [FN, TP]]`.

Kết quả sinh ra gồm [model](artifacts/model.json) (hệ số và intercept đã gộp
bước chuẩn hóa), [schema request và thứ tự feature](artifacts/input-schema.json)
và [metric test](artifacts/metrics.json). Các metric chỉ phản ánh dữ liệu tổng
hợp. Ca `test_saved_model_reproduces_synthetic_holdout_metrics` tái lập metric
trên 424 mẫu holdout bằng inference với trọng số đã lưu.

## Gọi inference

Trong môi trường ngoài loopback, giữ endpoint trong mạng nội bộ với HTTPS.
Frontend dùng endpoint Risk của NestJS. Để kiểm tra tích hợp từ một terminal
nội bộ đã có token, gửi toàn bộ snapshot Task biết tại D. `status` và
`dueDate` là giá trị tại D.

```powershell
$body = '{"projectId":"demo","assessmentDate":"2026-11-18","tasks":[{"status":"BLOCKED","dueDate":"2026-11-25"}]}'
$headers = @{ 'X-Risk-Service-Token' = $env:RISK_SERVICE_TOKEN }
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8001/risk/predict -ContentType application/json -Headers $headers -Body $body
```

Các trường core của phản hồi mẫu có giá trị sau.

```json
{"projectId":"demo","status":"scored","probability":0.2637220822888594,"modelVersion":"synthetic-logreg-v1","eligibleTaskCount":1,"openTasksMissingDeadline":0}
```

- `missing_deadlines` khi có Task mở chưa khai báo hạn, kể cả khi đồng thời có
  Task đủ điều kiện. Kết quả trả `probability` và `modelVersion` bằng `null`.
- `no_tasks_due_in_window` khi mọi Task mở có hạn nhưng không Task nào thuộc
  cửa sổ, kể cả snapshot không còn Task mở. Kết quả không có xác suất mô hình.
- Payload sai schema trả HTTP 422. Ca có thể chấm điểm nhưng thiếu artifact trả 503.
- Header dịch vụ thiếu, sai hoặc lặp trả 401. Cấu hình khóa chưa khả dụng
  trả 503. `GET /health` chỉ kiểm tra dịch vụ đang chạy. Kiểm ca `scored` qua
  HTTP để xác nhận model có thể nạp và chấm điểm.

Khi `scored`, FastAPI trả thêm `explanation` với intercept, logit và năm tích
có dấu từ hệ số và feature của cùng lượt chấm. Các trạng thái không chấm điểm
bỏ trường này. Panel PM có thể hiển thị yếu tố tăng và giảm điểm mô hình,
giữ xác suất tổng hợp riêng. [Hợp đồng và ví dụ đầy đủ](../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md#phần-mở-rộng-d4).

## Khôi phục model

Nếu FastAPI báo lỗi model, lấy `model.json` từ bản phát hành được duyệt và
kiểm SHA-256 của cả ba artifact theo [Quickstart 004](../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).
Khởi động lại FastAPI, kiểm ca mẫu `scored` và thử lại từ panel PM. Dùng đúng
artifact đã duyệt để khôi phục kết quả tái lập của demo.

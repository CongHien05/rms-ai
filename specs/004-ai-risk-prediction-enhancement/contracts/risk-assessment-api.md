# Hợp đồng Risk Assessment 004

## Hiện hành và MVP D1–D3

- Browser gọi `POST /api/projects/:projectId/risk-assessments`, proxy bỏ `/api`. NestJS nhận UUID và kết hợp phiên PM, quyền sở hữu, Origin. Body của browser không xác định Task hoặc ngày đánh giá.
- NestJS gọi `POST /risk/predict` qua `X-Risk-Service-Token` với `{projectId, assessmentDate, tasks: [{status, dueDate}]}`. Timeout 4 giây, không theo redirect. FastAPI trả `projectId`, `status`, `probability`, `modelVersion`, `eligibleTaskCount`, `openTasksMissingDeadline`; NestJS kèm `assessmentDate`.
- `scored` có probability hữu hạn `[0,1]`, model version, ít nhất một Task đủ điều kiện, không thiếu hạn. `missing_deadlines` có số Task mở thiếu hạn dương và có thể đồng thời có Task đủ điều kiện. `no_tasks_due_in_window` có cả hai count bằng 0. Hai trạng thái sau trả `probability: null`, `modelVersion: null`.
- Hợp đồng lỗi được bảo toàn. Ở FastAPI, key thiếu/sai/lặp với cấu hình hợp lệ trả 401, payload sai với auth hợp lệ trả 422, thiếu cấu hình token hoặc model không khả dụng khi cần chấm trả 503. `GET /health` là liveness. Risk Client trả 502 cho HTTP upstream ngoài 2xx hoặc sai nội dung, 503 khi cấu hình/kết nối không khả dụng, 504 khi timeout. UUID sai trả 400, phiên thiếu/hết hạn trả 401, role/ownership/Origin sai trả 403, Project không tồn tại trả 404. Các lỗi có thể kết hợp được thử từng điều kiện độc lập. D1–D3 chỉ cập nhật câu hướng dẫn khôi phục của lỗi model ở FastAPI. UI lỗi dùng nhánh retry hiện hành.

## Phần mở rộng D4

D4 thêm object tùy chọn `explanation` ở nhánh `scored` trên **cả hai response**. Trường vắng hoàn toàn với `missing_deadlines`, `no_tasks_due_in_window` và lỗi. Giữ request, đường dẫn, HTTP status, thứ tự xét trạng thái và trường core. NestJS chỉ chuyển các trường giải thích đã kiểm. Frontend kiểu cũ tiếp tục đọc core.

Ví dụ phần trường bổ sung của ca `BLOCKED` D+7. Core `probability` của ca này là `0.2637220822888594`.

```json
{
  "explanation": {
    "intercept": 0.17176573870114065,
    "logit": -1.0267118229935226,
    "contributions": [
      { "featureName": "eligible_task_count", "featureValue": 1, "contribution": 0.38775679253811374 },
      { "featureName": "blocked_task_count", "featureValue": 1, "contribution": 1.5982452756635226 },
      { "featureName": "todo_task_count", "featureValue": 0, "contribution": 0 },
      { "featureName": "due_within_two_days_count", "featureValue": 0, "contribution": 0 },
      { "featureName": "mean_days_to_due", "featureValue": 7, "contribution": -3.1844796298962996 }
    ]
  }
}
```

1. **FastAPI.** Tính và trả giải thích bằng cùng năm feature và tích dùng trong score. Serialize với `response_model_exclude_unset=True`, gán tường minh hai giá trị core bằng `null` cho hai trạng thái không chấm điểm và để `explanation` chưa được gán. Kiểm response thực để giữ cả hai trường core trên wire. `input-schema.json` là schema request cố định.
2. **Risk Client.** Kiểm core trước theo logic hiện hành. Khi `scored` với model `synthetic-logreg-v1`, kiểm shape, đúng 5 mã/thứ tự trong artifact, số hữu hạn, feature không âm, sau đó đối chiếu `logit` và sigmoid với payload. Risk Client và Frontend cộng bù sai số như Python cho tổng contribution và dùng sai số tuyệt đối tối đa `1e-12`. Logit và probability bên AI dùng cùng một phép tính, kiểm bằng `==` với baseline trên bộ synthetic. Chỉ forward nhánh hợp lệ. Nếu vắng, `null`, sai schema/sai tổng hoặc khác model hỗ trợ, bỏ riêng trường `explanation` và giữ score đã kiểm. Với core sai, duy trì 502.
3. **Frontend.** Kiểm core gồm Project ID, ngày, trạng thái, count và các trường điểm theo trạng thái. Core sai chuyển sang trạng thái lỗi có retry. Chỉ hiển thị `explanation` hợp lệ cùng `scored`; trường tùy chọn thiếu hoặc sai thì vẫn hiện core. Hiển thị số lượng hoặc số ngày tương ứng cùng chiều tăng/giảm điểm mô hình. Bỏ đóng góp 0 khỏi tóm tắt. Trình bày giới hạn synthetic, tránh diễn giải nguyên nhân hoặc phần trăm riêng theo yếu tố.
4. **Phạm vi dữ liệu.** Không phát task ID, tên, trạng thái từng Task, token hoặc định danh mới trong `explanation`. Giữ access policy và `no-store` của 002. Không lưu kết quả hoặc phép giải thích vào DB.

Kiểm mix phiên bản gồm FastAPI cũ → Backend mới → UI mới, FastAPI mới → Backend cũ → UI mới, và payload mới cho UI cũ. Khi cả ba lớp cùng phiên bản mới, `scored` hợp lệ thiếu explanation là ca nghiệm thu trượt dù fallback lúc vận hành vẫn cho xem điểm hợp lệ. [Nguồn auth 002](../../002-auth-rbac/contracts/auth-rbac-api.md) · [Mô hình dữ liệu](../data-model.md) · [Ca tích hợp](../plan.md#ma-trận-fr-acceptance-criteria-và-kiểm-thử)

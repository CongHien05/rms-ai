# Contract — Recommendation batch inference

**Endpoint nội bộ** · `POST /recommendation/predict` trong FastAPI hiện hành, chỉ Backend gọi.
**Schema đã khóa từ ML-P0** · `recommendation-mlp0-features-v1`. `/risk/predict`, Risk ready state và artifact Risk giữ contract hiện hành. Endpoint `GET /recommendation/ready` dùng cùng xác thực, trả 200 cho profile đã xác minh, 503 khi unavailable.

## Request

```json
{
  "requestId": "8bea7a8a-4c53-47fa-8fdc-2efd2068fe39",
  "featureSchemaVersion": "recommendation-mlp0-features-v1",
  "candidates": [{
    "candidateKey": 0,
    "estimatedHours": 12,
    "daysUntilDeadline": 3,
    "remainingHours": 26,
    "workloadRatio": 0.35,
    "activeTaskCount": 7
  }]
}
```

`requestId` UUID; batch 1–100 item trong ≤64 KiB JSON. `candidateKey` là số nguyên duy nhất 0…99 được gán riêng cho batch. Backend giữ mapping sang Employee và kiểm quyền/eligibility. Nguồn inference chỉ nhận feature trong [Research](../research.md#r01--đơn-vị-học-và-nguồn-feature), không nhận tên, ID Employee/Task, email, deadline text, Skill text hay lịch sử cá nhân. Reject extra fields, bool giả số, non-finite values, wrong types, range sai, duplicates và schema không khớp. Feature thiếu bắt buộc được Backend xử lý trước gọi. API model không tự điền dữ liệu giả.

## Response

```json
{
  "requestId": "8bea7a8a-4c53-47fa-8fdc-2efd2068fe39",
  "featureSchemaVersion": "recommendation-mlp0-features-v1",
  "modelVersion": "rms013-mlp0-v1-A-forest",
  "trainingSource": "SYNTHETIC",
  "provenanceId": "3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0",
  "predictions": [{
    "candidateKey": 0,
    "status": "SCORED",
    "probability": 0.8522619833506583,
    "explanation": {
      "kind": "MEAN_TREE_PATH",
      "basis": "RAW_PROBABILITY",
      "baseValue": 0.5705401903305294,
      "rawValue": 0.8522619833506583,
      "factors": [
        {"feature": "estimatedHours", "contribution": 0.11373330370632276},
        {"feature": "daysUntilDeadline", "contribution": 0.20160161558457598},
        {"feature": "remainingHours", "contribution": 0.050252461450713166},
        {"feature": "workloadRatio", "contribution": 0.038080343377982655},
        {"feature": "activeTaskCount", "contribution": -0.12194593109946543}
      ]
    }
  }]
}
```

Ví dụ feature và prediction đã được kiểm bằng fixture synthetic với Random Forest đã huấn luyện. `provenanceId` là SHA-256 của artifact đã duyệt. Backend chỉ nhận profile trên, response tối đa 256 KiB, lặp đúng `requestId` và schema. Mỗi key xuất hiện đúng một lần. Profile hiện tại chấm xác suất thô và giải thích `MEAN_TREE_PATH`; tổng contribution cộng base phải khớp xác suất trong `1e-8`. Backend hỗ trợ trạng thái `UNSCORED` theo thiết kế cho một upstream response đầy đủ. Profile HTTP hiện hành trả `SCORED` toàn bộ batch hợp lệ hoặc lỗi cả batch.

## Xác thực, vận hành và lỗi

- Dùng cùng mẫu header xác thực nội bộ kiểu bearer entropy cao và compare constant-time như Risk, nhưng credential riêng, tên cấu hình đề xuất `RECOMMENDATION_SERVICE_TOKEN` và header `X-Recommendation-Service-Token`. Header thiếu/sai/trùng → 401; thiếu cấu hình server → 503. Chỉ gọi URL allow-listed nội bộ, tắt redirect và giữ secret ngoài Git.
- Strict input/schema/size sai → 422/413 với thông báo không echo dữ liệu. Batch quá tải → 429. Artifact vắng, sai manifest, hash/version/golden hoặc lỗi predict → 503. Backend dùng timeout 1,5 s bao gồm body, giới hạn kích thước, không tự retry trong cùng request. Dùng giới hạn 1 batch đang chạy cho mỗi PM ở Backend và mặc định 2 batch đồng thời mỗi process FastAPI cho Recommendation, có thể điều chỉnh sau đo và review. Không khóa tài nguyên Risk theo hạn mức này.
- Tách artifact profile Recommendation. Load một lần lúc dùng đầu theo lock, kiểm digest cố định và profile trước khi serving. Nếu load lỗi, Recommendation unavailable đến khi khôi phục artifact đã duyệt và restart. Risk tiếp tục hoạt động. Kiểm goldens/parity qua HTTP ở test, không load artifact mỗi request. Phản hồi `408` khi hết thời gian đọc body, `415` khi content-type sai, hoặc `503` khi scoring vượt ngân sách.
- Backend validate response theo output schema, batch cap, provenance allow-list triển khai, probability, explanation và đầy đủ keys. Missing/duplicate/extra key hoặc partial transport hỏng làm cả batch bị bỏ. Trạng thái UNSCORED hợp lệ có key đầy đủ vẫn dùng được theo [API nghiệp vụ](ai-task-recommendation-api.md). Không phát sinh model artifact, quyết định hay assignment từ endpoint này.

# Nghiên cứu Gate 2 — Giải thích `synthetic-logreg-v1`

## Dữ liệu và quyết định có điều kiện

Kết luận Technical Lead cho phép chuẩn bị MVP dùng baseline synthetic. [Final Dataset Feasibility](../../chapter-05-ai-for-software-design-architecture/docs/milestone-004-final-dataset-decision-gate.md) là bằng chứng nguồn. D4 đề xuất phép tính trực tiếp tại FastAPI theo cùng lần inference. Phương án không đổi artifact và có thể tách khỏi lịch MVP nếu chưa duyệt hoặc phát sinh thay đổi rộng. SHAP, LLM, dịch vụ mới và giải thích bằng nội dung gán sẵn không nằm trong thiết kế.

## Phép tính từ artifact

`train.py` đã gộp bước chuẩn hóa vào hệ số và intercept trước khi xuất JSON. `features_for` tính trên các Task đủ điều kiện từ roster hiện hành. `load_model` kiểm model version, thứ tự feature, số hệ số và tính hữu hạn. `model_probability` nhân từng cặp theo thứ tự, cộng intercept rồi dùng sigmoid ổn định theo dấu logit. [Artifact](../../ai-service/artifacts/model.json) · [Inference](../../ai-service/risk.py) · [Export](../../ai-service/train.py)

Intercept `0.17176573870114065` là hằng số của mô hình. Với một `scored`, đặt `contribution_i = coefficient_i × feature_i`, `logit = intercept + sum(contribution_i)`, `probability = sigmoid(logit)`. Tích có dấu làm thay đổi **logit** theo chiều tương ứng. Intercept đứng riêng. Dùng chung các tích, cùng thứ tự cộng và cùng sigmoid ở đường trả score hiện hành và đường giải thích. Các số giữ nguyên độ chính xác trên wire. UI định dạng sau cùng.

| `featureName` theo artifact | Hệ số | Giải thích tiếng Việt |
| --- | ---: | --- |
| `eligible_task_count` | `0.38775679253811374` | Số Task mở có hạn trong cửa sổ |
| `blocked_task_count` | `1.5982452756635226` | Số Task đủ điều kiện đang bị chặn |
| `todo_task_count` | `1.0400511236595587` | Số Task đủ điều kiện chưa làm |
| `due_within_two_days_count` | `0.340202197411605` | Số Task đủ điều kiện đến hạn trong 2 ngày |
| `mean_days_to_due` | `-0.45492566141375707` | Số ngày trung bình còn lại đến hạn của Task đủ điều kiện |

Các feature tổng hợp có thể chồng lấp. Ví dụ một Task vừa thuộc tổng số đủ điều kiện vừa thuộc nhóm bị chặn. Phép giải thích mô tả thành phần đại số của điểm tại đầu vào hiện tại. Điểm mô hình được học trên dữ liệu giả lập, nên công bố giới hạn về nguyên nhân thực tế và tránh quy đổi từng thành phần thành phần trăm xác suất riêng. UI phân nhóm tăng/giảm điểm, hiển thị yếu tố khác 0 có độ lớn lớn nhất mỗi nhóm, phá hòa theo thứ tự artifact. Nếu nhóm rỗng thì bỏ nhóm. Dùng cùng giá trị feature của wire và mô tả chiều tác động, giữ xác suất tổng hợp riêng.

## Bằng chứng chạy tại Gate 2

Ngày 2026-12-04, chạy Python 3.12.9 trong `ai-service/.venv` bằng `python -B -` với probe chỉ đọc. Đọc `model.json` trực tiếp, đối chiếu `FEATURE_NAMES`, `load_model()` và dùng `features_for` cho fixture. Tính `terms` theo `zip(..., strict=True)`, `z = intercept + sum(terms)` và sigmoid hai nhánh như baseline. So sánh `==` với `model_probability` và `predict(...).probability` trên fixture. Gọi `generate_samples` và `split_samples` để so sánh **1734/1734** xác suất, tái lập 424 mẫu holdout và hai bộ metric bằng artifact. F1 Logistic Regression `0.8007736943907157`, ma trận `[[114,47],[56,207]]`, F1 đối chứng `0.7656477438136827`. Không gọi `train()` hoặc `fit()`.

| Fixture, D = 2026-11-18 | Vector feature | Đóng góp theo thứ tự | Logit | Xác suất |
| --- | --- | --- | ---: | ---: |
| `BLOCKED` D+7 | `[1,1,0,0,7]` | `[0.38775679253811374,1.5982452756635226,0,0,-3.1844796298962996]` | `-1.0267118229935226` | `0.2637220822888594` |
| `TODO` D+1, `IN_PROGRESS` D+7, `BLOCKED` D+2, cộng ca biên `DONE` D+7, `TODO` D và D+8 | `[3,1,1,2,3.3333333333333335]` | `[1.1632703776143412,1.5982452756635226,1.0400511236595587,0.68040439482321,-1.5164188713791902]` | `3.137318039082583` | `0.9584060987589171` |
| `IN_PROGRESS` D+2 | `[1,0,0,1,2]` | `[0.38775679253811374,0,0,0.340202197411605,-0.9098513228275141]` | `-0.010126594176654735` | `0.49746837309021996` |

Gate 2 chứng minh tính khả thi số học từ code/artifact. Hợp đồng mở rộng và UI D4 chưa được cài hoặc chạy. Môi trường nghiệm thu phải kiểm thêm parity qua JSON và qua trình duyệt. [Quickstart](quickstart.md)

## Phương án tương thích và ngưỡng hoãn

- **Ưu tiên nếu D4 được duyệt.** Thêm một trường `explanation` tùy chọn vào nhánh `scored` của hai response đang có. AI Service là nguồn giải thích. Risk Client hiện bỏ trường ngoài whitelist, vì vậy cần thay cả projection của Risk Client và phần dùng trong UI. Có thể triển khai theo thứ tự Backend/Frontend đọc được trường tùy chọn rồi cập nhật AI Service. [Contract đề xuất](contracts/risk-assessment-api.md)
- **MVP tối thiểu.** D1–D3 trả cùng contract hiện hành. Nếu D4 chưa được duyệt, cần thay schema lưu trữ hoặc cần thêm thời gian ngoài ngân sách, hoãn cả nhánh US2 và giữ điểm demo. Tài liệu số học này vẫn dùng cho review. Không thay bằng nguyên nhân suy đoán hoặc điểm dựng sẵn.

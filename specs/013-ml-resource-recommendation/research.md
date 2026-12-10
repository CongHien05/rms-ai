# Nghiên cứu kỹ thuật — ML Resource Recommendation 013

**Ngày** · 2026-12-10
**Trạng thái** · Đề xuất Gate 2. Thiết lập protocol trước training; chưa sinh dataset, fit model hay đo metric.

## R01 — Đơn vị học và nguồn feature

**Quyết định đề xuất.** Xếp hạng cặp Employee–Task đủ điều kiện tại thời điểm chụp trước Apply. Nhãn là trạng thái tại cutoff của assignment episode, theo D013-03. Lát cắt học ban đầu cũng bắt đầu từ TODO chưa giao và đủ điều kiện D013-05. Năng lực của model chỉ được đánh giá trong phạm vi giả lập đã công bố.

| Feature | Loại | Ý nghĩa và nguồn | Kiểu / miền hợp lệ | Thời điểm và biến đổi | Thiếu dữ liệu, leakage và parity |
| --- | --- | --- | --- | --- | --- |
| estimatedHours | Bắt buộc | Giờ kế hoạch từ `Task.estimatedHours` | Số hữu hạn >0, giới hạn hiệu dụng 168 bởi quy tắc capacity | Snapshot Task, dùng giờ gốc; guard đổi sang decimal exact theo helper hiện có | Thiếu/không hợp lệ dừng trước inference. Chỉ dùng revision lúc đọc, loại estimate sửa sau mốc khỏi feature. |
| daysUntilDeadline | Bắt buộc, suy ra | Chênh ngày lịch Việt Nam giữa deadline và ngày snapshot | Số nguyên 0–6 trong lát cắt | Ngày địa phương, không chia millisecond theo giờ máy | Thiếu/hạn ngoài tuần hoặc đã qua ngày dừng. Simulator và Backend cùng vector chuẩn và goldens rollover. |
| declaredWeeklyHours | Nguồn eligibility, thử ablation | Quỹ khai báo từ `employee_availability` | Decimal exact 0–168; riêng ca được xếp hạng phải >0 | Cùng Employee–Week và snapshot với Allocation | Thiếu khác 0. Dùng cho eligibility, tỷ lệ và provenance, mặc định không đưa riêng vào vector. |
| remainingHours | Bắt buộc, suy ra | Quỹ chưa phân bổ từ `RemainingAvailabilityService` | Decimal exact >0 và ≥ estimate khi đủ điều kiện; giá trị ML hữu hạn trong (0,168] | Giữ exact cho guard. Projection sang float chỉ tại biên vector, cùng quy tắc runtime và generator | MISSING/EXHAUSTED/OVER_ALLOCATED loại trước inference. Không dùng quỹ sau Apply. |
| allocatedHours | Nguồn eligibility, thử ablation | Tổng Allocation đã Apply cho Employee–Week | Decimal exact ≥0, ≤ declaration trong ca hợp lệ | Tổng mọi Project tại snapshot, dùng cho provenance/tỷ lệ | Query không đầy đủ khác với zero. Không đếm Allocation sau snapshot. Mặc định không dùng riêng trong vector. |
| workloadRatio | Bắt buộc, suy ra | Giờ đã phân bổ / giờ khai báo dương | Float hữu hạn [0,1] | Tính từ cùng snapshot và làm tròn đến 6 chữ số thập phân, dùng chung golden | Mẫu số thiếu/0 loại bởi eligibility. Tránh đếm giờ làm thực tế suy diễn. |
| activeTaskCount | Bắt buộc | Đếm Task đang giao `TODO/IN_PROGRESS/BLOCKED` trong mọi Project từ `tasks`, trừ Task mục tiêu | Số nguyên ≥0, tối đa `2^31-1` | Cùng snapshot, chỉ dùng aggregate; không trả nội dung Task Project khác | Zero khi truy vấn đủ phạm vi. Lỗi đọc dừng ML; fallback chỉ khi có thể xác nhận bằng tập đọc eligibility độc lập. Dùng dữ liệu trước giao. |
| historicalTaskCount | Tùy chọn, tắt ở model P0 | Số episode trước đó đủ quan sát từ journal | Số nguyên ≥0 hoặc null | Truy xuất as-of, chỉ episode đã chín trước snapshot | 0 khi biết cohort đủ quan sát nhưng chưa có episode; null nếu thiếu phạm vi lịch sử. Không backfill. |
| historicalOnTimeRate | Tùy chọn, tắt ở model P0 | Số label 1 / số episode chín | Float [0,1] hoặc null | Dùng mẫu số và cutoff đã lưu, không dùng Task mục tiêu | Mẫu số 0 hoặc thiếu bằng chứng → null; giá trị 0 chỉ khi mẫu số dương và không có label 1. |

Skill match, DEV active, PM owner, TODO chưa giao, phân bổ cùng Project–Week, thời điểm và tính chính xác số giờ là eligibility-only. `historyState` (`NO_OBSERVED_HISTORY | UNKNOWN | OBSERVED`) là metadata về độ phủ, luôn cùng nghĩa ở train/runtime và không vào vector P0. Khi journal chưa đủ bằng chứng, dùng `UNKNOWN`. Model base được đánh giá riêng trên cold-start nên có thể chấm nếu cổng cold-start đạt và 5 feature bắt buộc hợp lệ. Khi cổng chưa đạt, build không phát hành ML. Runtime thiếu feature bắt buộc trả không chấm và fallback có nhãn nếu eligibility đầy đủ. Các indicator missing/historical chỉ được đưa vào schema phiên bản sau nếu runtime cung cấp, đánh giá riêng và được duyệt.

**Lý do.** Có quan hệ đại số `remaining = declared − allocated` và `ratio = allocated / declared`. Kiểm phân phối, Spearman correlation, lệch dữ liệu và ablation theo cặp `remainingHours/estimatedHours`, `workloadRatio`, `activeTaskCount` trên train/validation. Nếu rút feature, vẫn giữ nguồn exact cho nghiệp vụ; cập nhật schema version, parity và hợp đồng trước khi khóa holdout. Thuộc tính latent về kinh nghiệm, proficiency, complexity chỉ làm biến mô phỏng. Actual worked hours chưa có trong schema và không đưa vào P0.

## R02 — Dữ liệu synthetic và chia tập

**Quyết định đề xuất.** Module generator riêng của Recommendation, xuất offline theo phiên bản vào tệp. Manifest ghi seed, generator version/commit, cấu hình phân phối, hash dữ liệu và split, schema/label policy, cutoff và tỷ lệ thiếu dữ liệu. Không nạp hàng nghìn bản ghi synthetic vào MariaDB nghiệp vụ. Enterprise Showcase chỉ dùng chạy luồng sản phẩm.

- Sinh Employee, bằng chứng Skill, Project, Task và calendar W0, declaration/allocation và các episode. Mô phỏng độ khó, thời gian làm, gián đoạn và nhiễu theo Task/Project/Employee, rồi phát sinh timeline TODO → IN_PROGRESS → DONE, cùng ca BLOCKED, reopen và đổi người. Sinh episode được chọn theo chính sách phân công có thiên lệch và nhiễu. Label lấy từ timeline tại cutoff gốc, không dùng shortcut dựa thẳng vào công thức nhãn.
- Snapshot tính đúng eligibility và feature tại mốc đề xuất trước Apply. Lưu riêng snapshot cần cho label, thời điểm quan sát và lịch sử trước prediction. Ghi ca missing, pending, unknown, censored, cùng ca capacity không hợp lệ để test hợp đồng. Chỉ episode được giao, đủ quan sát và đủ điều kiện mới vào tập classifier. Synthetic counterfactual nếu có được tách khỏi bảng episode và chỉ chấm ranking trong simulator.
- Dùng cohort thời gian theo Project, toàn bộ Task/episode cùng Project ở một tập. Train sớm, validation sau, test độc lập muộn hơn. Validation chia tuning/calibration theo Project hoặc cross-fit có nhóm. Nhãn train/validation phải chín trước boundary tập kế tiếp. Giữ `taskId/projectId/employeeId` chỉ làm join/group audit; không đưa vào vector. Đo cohort lịch sử mới và Employee hoàn toàn disjoint tách khỏi phép đo có Employee quen.
- Final holdout có seed và nhóm Project riêng. Cold-start bổ sung nhóm Employee mới với lịch sử không có hoặc không biết. Stress dùng cấu hình và seed riêng cho workload, deadline pressure, missingness, tỷ lệ label và chính sách giao; không dùng để chọn hyperparameter. Khoá manifest và cổng trước training. Đọc test chính một lần cho bản ứng viên đã chọn; nếu cần đợt cải tiến thì xác lập holdout độc lập mới.
- Lập quy mô theo số episode chín và độ bất định, thay vì đặt số row để trình bày. Đề xuất tối thiểu 30 Project holdout chính để bootstrap theo nhóm và ≥100 episode mỗi lớp ở từng lát cold-start và stress. Báo số nhóm/lớp, độ tương quan và khoảng tin cậy. Nếu không đạt độ phủ mà không đổi luật trước training, kết luận bằng chứng chưa đủ. Các ngưỡng này là đề xuất để review.

## R03 — Model selection và tiêu chí phát hành đề xuất

| Ứng viên | Lý do đưa vào | Kiểm soát |
| --- | --- | --- |
| DummyClassifier (prior) | Baseline xác suất và Brier theo prevalence train | Fit chỉ trên train. So cùng episode, cùng lát và nhãn với model được chọn. |
| Logistic Regression | Mốc đơn giản, nhanh, signed logit có thể truy vết | StandardScaler fit train. Lưới C nhỏ, kiểm calibration và tương tác phi tuyến còn thiếu. |
| Decision Tree | Mốc phi tuyến dễ giải thích | Giới hạn depth/min-leaf bằng grouped validation, kiểm lá hiếm và ổn định. |
| Random Forest | Ưu tiên nghiên cứu tương tác phi tuyến | Khóa seed/số luồng; thử tập depth, min-leaf và số cây hữu hạn. Kiểm calibration, XAI, size, inference latency. |

Dùng sklearn `Pipeline` theo schema cố định. Validate range, thứ tự input và finite values trước fit/predict. Chọn model/hyperparameter bằng validation theo Brier và AUROC, dùng parsimony khi khác biệt trong độ bất định. Thử calibration sigmoid trên tập disjoint/cross-fit nếu validation cho thấy cải thiện; chỉ xem isotonic nếu đủ dữ liệu. Khóa threshold phân lớp từ validation để báo precision/recall/F1; thứ tự ứng viên dùng xác suất đã hiệu chuẩn của model được phát hành. Đo Accuracy, Precision, Recall, F1, ROC-AUC, PR-AUC, Brier, confusion matrix và reliability plot, kèm prevalence và khoảng tin cậy.

| Cổng đề xuất để Technical Lead duyệt trước training | Điều kiện và căn cứ |
| --- | --- |
| Q1 · Holdout chính | Cận dưới bootstrap 95% theo Project của `Brier(Dummy) − Brier(model)` >0 và AUROC >0,50. Cổng này yêu cầu cải thiện xác suất và khả năng phân biệt vượt ngẫu nhiên với độ bất định đã báo. |
| Q2 · Calibration | ECE với 10 bin đồng số lượng ≤0,10 trên holdout chính, kèm Brier và reliability plot theo bin, hỗ trợ phát hiện xác suất lệch có ý nghĩa. Nếu thiếu mẫu thì kết luận thiếu bằng chứng, giữ ML tắt. |
| Q3 · Cold-start và stress | Mỗi lát đủ ≥100 positive và ≥100 negative, Brier model không cao hơn Dummy quá 0,02 và AUROC điểm >0,50. Ngưỡng suy giảm giới hạn mức đánh đổi chấp nhận cho demo, cần duyệt cùng cấu hình stress. |
| Q4 · Hiệu năng và vận hành | Batch 1/32/100, tối thiểu 200 lượt mỗi cỡ sau warmup, concurrency 1 và CPU tham chiếu Windows/Python 3.12 do reviewer ghi cụ thể. Warm p95 ≤300 ms tại 100; đo cold load riêng, đề xuất ≤2 s, bundle ≤10 MiB. Phần dư để Backend timeout 1,5 s bao gồm vận chuyển. Đo RAM và ảnh hưởng endpoint Risk. |
| Q5 · Tái lập và giải thích | Dataset và split hash tái lập với cùng setup. Golden predictions khớp `abs ≤1e-8` trên cùng môi trường pin, thứ tự tie-break cố định. Manifest/checksum/schema hợp lệ, lời giải thích tính được từ model và mẫu thực. |
| Q6 · Nghiệp vụ | Toàn bộ eligibility, auth, proof, decimal, fallback, ghi outcome và hồi quy 001–012 trong acceptance plan đạt. Số ca regression không là ngưỡng chất lượng mô hình. |

Sau khi đạt cổng thống kê Q1–Q3, có thể đóng gói **artifact ứng viên** để kiểm Q4/Q5 và chạy acceptance Q6 trong môi trường cô lập. Chỉ công nhận artifact phát hành sau khi đạt cả sáu cổng và được duyệt. Nếu mọi ứng viên trượt validation hoặc model đã khóa trượt một cổng holdout/release, kết luận **MODEL NO-GO**, ghi lý do và dùng rule-based có nhãn. Không thử tiếp model trên cùng tập cuối. Rule-based hiện hành là baseline đáp ứng giờ hỗ trợ. Chỉ đo NDCG/Top-K nếu simulator cung cấp relevance cho toàn bộ pool theo đúng mục tiêu và công bố rõ đây là phản thực synthetic. Data thật chỉ có kết quả của người đã được giao nên real-data validation/release vẫn **NO-GO** đến khi có tập đủ bằng chứng và review riêng.

## R04 — XAI và artifact

- **Logistic Regression** · Tính từng hệ số nhân giá trị feature sau preprocessing, cộng intercept thành raw logit. Diễn giải theo tên feature gốc.
- **Decision Tree** · Trả đường đi quyết định theo các ngưỡng thật và xác suất lá lớp dương. Có thể tóm tắt yếu tố dọc đường đi nếu vẫn kiểm được đường đầy đủ.
- **Random Forest** · Lấy chênh lệch tỷ lệ lớp dương từ node cha đến node con trên mỗi đường đi. Cộng theo feature rồi lấy trung bình qua cây. Tổng đóng góp cộng trung bình root probability phải tái tạo raw forest probability trong dung sai. Ánh xạ lớp dương và weighting theo estimator thực tế. Khi calibration biến đổi raw score, UI gắn rõ explanation áp dụng trước calibration.
- **Global importance** dùng cho review, chẳng hạn permutation importance trên validation với lưu ý feature tương quan. Local explanation lấy từ prediction đang hiển thị. Không suy luận quan hệ nhân quả và không bắt buộc SHAP. Fallback chỉ dùng explanation nguồn quy tắc.
- Đề xuất `joblib` đã có qua sklearn, mô hình đóng gói từ pipeline pin version. Chỉ nạp artifact build nội bộ với manifest tin cậy qua deploy và SHA-256 của binary, schema, goldens. Kiểm digest theo manifest được ghim tin cậy trước deserialize, kiểm estimator/profile sau nạp, chạy golden startup. Không mở đường tải artifact từ request hay nguồn không tin cậy. Recommendation có thư mục, schema, metrics và readiness riêng. Risk giữ profile và checksum hiện hành.

Nguồn phương pháp · [Calibration v1.8](https://scikit-learn.org/1.8/modules/calibration.html) · [Model persistence v1.8](https://scikit-learn.org/1.8/model_persistence.html) · [RandomForestClassifier](https://scikit-learn.org/1.8/modules/generated/sklearn.ensemble.RandomForestClassifier.html#sklearn.ensemble.RandomForestClassifier.predict_proba).

## R05 — Lựa chọn tích hợp

Chọn endpoint nghiệp vụ riêng để giữ DTO, proof và thứ tự Skill–Week. Adapter AI tái dùng What-if với proof legacy phát hành nội bộ. Đề xuất evidence Decision v3 chỉ cho nguồn AI để tái kiểm Task và cùng Project–Week ở Apply. Nếu dùng legacy v2 cho nguồn AI, một lần tăng declaration có thể làm remaining exact trở về giá trị cũ sau Allocation khác. Khi đó guard bằng remaining đơn thuần không phát hiện trùng ngữ cảnh Project–Week. Journal một bảng theo Task revision đủ tái dựng episode và dễ rollback logic hơn nhiều bảng trạng thái/outcome. [Kế hoạch](plan.md) · [Data model](data-model.md) · [Quyết định](decisions.md)

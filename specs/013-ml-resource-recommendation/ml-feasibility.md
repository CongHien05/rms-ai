# Milestone 013 — ML Feasibility

**Kết luận Gate 1** · Demo synthetic khả thi có điều kiện. Schema hiện hành chưa cung cấp tập nhãn thật có thể kiểm chứng. Việc chọn model và đặt ngưỡng thuộc Gate 2 trước training.

**Phạm vi** · Nghiên cứu yêu cầu và tính khả thi. Bảng so sánh là dự kiến, chưa có kết quả training hay đánh giá 013.

**Cập nhật Gate 2** · [Research](research.md) là bản kỹ thuật chi tiết cho D013-05, vector runtime, cổng Q1–Q6 và chiến lược chọn model. Các điểm bên dưới ghi căn cứ feasibility của Gate 1. Ứng viên có Allocation cùng Project–Week được loại khỏi AI P0 theo lát cắt thiết kế mới.

## Bài toán và nhãn

- **Mục tiêu** · Supervised binary classification, `P(on-time completion | employee, task, assignment context)`. Prediction unit là một cặp Employee–Task trong ngữ cảnh đủ điều kiện. Prediction timestamp là lúc chụp bối cảnh dùng để xếp hạng.
- **Training unit** · Một assignment episode bắt đầu khi thay đổi giao việc có hiệu lực. Snapshot dùng để học phản ánh bối cảnh ngay trước lần giao. Nếu điều kiện thay đổi sau inference, snapshot lúc xếp hạng và snapshot trước lúc giao được giữ riêng. Task có thể có nhiều episode, nhưng cùng Task không được chia qua các tập đánh giá.
- **Cửa sổ quan sát** · Từ lúc giao đến cuối ngày deadline gốc theo `Asia/Ho_Chi_Minh`. Nhãn chín khi đã qua cutoff và lịch sử đủ để xác lập trạng thái, người được giao và phạm vi quan sát. Đề xuất loại episode mở sau deadline gốc khỏi lát cắt học cho đến khi có quy tắc được duyệt.
- **Label 1/0** · Với episode quy kết được và quan sát đầy đủ, trạng thái DONE tại cutoff nhận 1, trạng thái khác DONE tại cutoff nhận 0. DONE rồi reopen trước cutoff lấy trạng thái tại cutoff. Sự kiện phát sinh sau cutoff không thay đổi trạng thái đã được xác lập tại cutoff. Deadline sửa được lưu riêng để đối chiếu.
- **Unknown và censored** · Task thiếu hạn, thiếu lịch sử hoặc chưa đến hạn giữ unknown. Đổi người hoặc bỏ giao trước khi outcome có thể xác định thì đóng episode và censor. Episode mới chụp ngữ cảnh mới. Schema Task dùng TODO, IN_PROGRESS, BLOCKED, DONE; nếu có nghiệp vụ hủy trong tương lai thì cần chính sách censor riêng. ACCEPT/REJECT, Allocation và trạng thái DONE cũ thiếu thời điểm không cung cấp nhãn.
- **Selection bias** · Chỉ quan sát outcome của người thực sự được giao. Popularity, cơ hội được giao và chính sách PM có thể chi phối mẫu. Báo độ phủ và kết quả theo ngữ cảnh; để ứng viên chưa được giao ở trạng thái chưa quan sát. Xác suất phản ánh Task và bối cảnh, không dùng làm căn cứ đánh giá nhân sự tự động. [Data Audit](data-audit.md) · [D013-03](decisions.md#quyết-định-đã-xác-nhận)

## Feature tối thiểu và độ phủ vận hành

| Nhóm | Đề xuất | Điều kiện |
| --- | --- | --- |
| Eligibility và Skill | Skill đã xác nhận, match, giờ đủ cho trọn Task và quyền phù hợp | Match và đủ giờ là điều kiện cứng. Nếu match luôn đúng trong tập inference, dùng cho lọc và bỏ khỏi vector khi không có biến thiên hữu ích. |
| Bối cảnh Task | Estimated hours và thời lượng đến deadline gốc tại mốc dự đoán hoặc trước giao | Bắt buộc hợp lệ theo P0. Chốt cách đo thời lượng theo ngày Việt Nam trong protocol. |
| Bối cảnh Employee–Week | Quỹ còn lại và tỷ lệ giờ đã phân bổ nếu mẫu số dương, cùng số Task khác đang mở | Snapshot as-of, giữ missing indicator khi phù hợp. Capacity exact dành cho guard nghiệp vụ. Mọi biến đổi feature số phải ghi rõ và có thể tái lập. |
| Lịch sử tùy chọn | Số episode đã chín, tỷ lệ đúng hạn theo phạm vi được duyệt | Chỉ đưa vào khi logging và inference cung cấp được. Dùng unknown khi thiếu bằng chứng và phân biệt với số 0 đã quan sát. |
| Ngoài P0 | Experience years, proficiency, complexity và độ tương tự theo taxonomy chưa có | Có thể xuất hiện dưới dạng biến mô phỏng ẩn để tạo outcome đa dạng. Không chuyển thành feature training nếu runtime thiếu nguồn và chính sách xử lý. |

Tách tập định danh phục vụ join, phân nhóm và đối chiếu khỏi model input. Employee ID, tên, tuổi, giới tính, dân tộc và dữ liệu cá nhân không liên quan nằm ngoài vector. Rule eligibility được kiểm trước khi inference, còn giới hạn capacity cho Allocation đã có thuộc [TBD-013-01](decisions.md#tbd-013-01--chứng-minh-đủ-giờ-cho-task).

## Ứng viên model

| Ứng viên | Điểm phù hợp | Điều cần đo |
| --- | --- | --- |
| DummyClassifier | Baseline xác suất từ tỷ lệ nhãn train, chi phí thấp | Sensitivity với thay đổi prevalence và hiệu năng từng nhóm |
| Existing Rule-based Recommendation | Baseline theo Skill, tuần và giờ hỗ trợ | Đo theo ứng dụng nghiệp vụ. Chỉ so xếp hạng trên cùng mục tiêu khi có relevance hợp lệ. |
| Logistic Regression | Baseline gọn, có đóng góp dấu và độ lớn vào logit | Calibration theo thời gian, tương tác phi tuyến còn bỏ sót, latency và kích thước artifact |
| Decision Tree | Có thể giải thích theo đường quyết định | Độ ổn định của nhánh và xác suất lá giữa nhóm, thời gian và cỡ mẫu |
| Random Forest Classifier | Ưu tiên nghiên cứu tương tác giữa effort, deadline và workload | Generalization, calibration, cold-start, độ ổn định của giải thích cục bộ, latency, RAM, artifact và bảo trì |

Chọn phương án theo chất lượng dự đoán, calibration, generalization, cold-start, explainability, latency, kích thước và maintainability trên cùng protocol. Logistic Regression có thể dùng đóng góp theo logit. Decision Tree có thể chỉ ra điều kiện trên nhánh. Random Forest cần đánh giá cách giải thích cục bộ và độ ổn định dưới feature tương quan; có thể dùng permutation importance trên tập đánh giá để mô tả toàn cục, với thông báo rõ phạm vi. Các yếu tố giải thích chỉ mô tả điểm trong bối cảnh dự đoán. P0 giữ phương án giải thích đủ để PM hiểu yếu tố đầu vào và nguồn của kết quả.

## Chiến lược dữ liệu

### Phase A — PROPOSED DEMO — SYNTHETIC DATA

Đề xuất sinh timeline tái lập từ seed, cấu hình và phiên bản simulator. Tạo khác biệt về kỹ năng, kinh nghiệm, độ khó, nhịp workload, áp lực deadline, lịch sử, chất lượng quan sát và chính sách chọn người. Mô phỏng gián đoạn, reassignment, reopen, cold-start và outcome ngẫu nhiên. Có ca hợp lệ và không hợp lệ để kiểm ranh giới eligibility. Lấy label từ trạng thái tại cutoff của timeline mô phỏng. Dùng cấu hình holdout khác và báo mức nhạy theo giả định sinh. Bộ feature dùng huấn luyện chỉ gồm dữ liệu runtime cung cấp hoặc có xử lý missing được kiểm chứng. Enterprise Showcase phục vụ demo giao diện và luồng nghiệp vụ. [Enterprise Showcase](../../chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md)

### Phase B — Real Outcome Collection

Chỉ thu thập từ rollout được duyệt. Ghi tối thiểu episode, timestamp, Task revision, deadline gốc, snapshot trước giao, thay đổi status/assignee/deadline, inference version/context nếu có, outcome quan sát và provenance. Đánh giá độ phủ, sai lệch lựa chọn và khoảng quan sát trước khi dùng dữ liệu thật. Dùng truy cập theo vai trò, giả danh dữ liệu phân tích, kiểm soát export và phê duyệt dataset trước retraining. Retention và quy tắc export còn TBD. [Ma trận dữ liệu](data-audit.md) · [TBD-013-03](decisions.md#tbd-013-03--quản-trị-snapshot-và-outcome)

## Protocol đánh giá đề xuất

1. Khóa tập test độc lập theo thời gian, dùng train/validation để chọn model, preprocessing, calibration và ngưỡng. Loại overlap Task/episode qua các tập và chỉ dùng outcome đã chín trước cutoff mỗi fold. Dùng group holdout theo Project hoặc Employee để kiểm generalization; báo riêng lát cắt nhân sự mới, Project mới và missing dữ liệu.
2. So classifier với DummyClassifier cùng tập và cùng nhãn. Báo Accuracy, Precision, Recall, F1, ROC-AUC, PR-AUC, Brier Score, biểu đồ calibration và confusion matrix. Báo class prevalence, số episode và độ bất định theo từng lát cắt. Đo latency theo batch và percentile trong môi trường dự kiến, RAM, kích thước artifact và chi phí giải thích.
3. Dùng holdout synthetic khác seed và phân phối để stress test workload, missing data, cold-start và cách chọn người. So rule-based theo mục tiêu giờ hỗ trợ. NDCG@K hoặc Top-K Success Rate chỉ dùng khi có relevance cho các ứng viên theo đúng mục tiêu. Nếu simulator cấp nhiều potential outcomes, ghi rõ nguồn giả lập. Dữ liệu outcome thật chỉ của người được giao không đủ để tuyên bố chất lượng toàn danh sách.
4. Trước training, duyệt tiêu chí về lợi ích so baseline, calibration, độ phủ, latency, reproducibility, giới hạn giải thích và regression. Cỡ mẫu, metric quyết định, ngưỡng model, acceptance latency và tiêu chí loại model tiếp tục TBD-013-04. Test cuối chỉ dùng đánh giá một lần theo protocol đã khóa; demo và real-data release có bằng chứng riêng.

Nguồn phương pháp · [Calibration](https://scikit-learn.org/stable/modules/calibration.html) · [Cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html).

## Tích hợp và giới hạn P0

Recommendation hiện hành xếp theo số giờ hỗ trợ exact giảm dần rồi theo tên và Employee ID. Proof ký ngữ cảnh Project–Employee–Skill–Week–RequiredHours. What-if kiểm proof, đọc lại Skill và capacity rồi cấp evidence cho luồng Decision. Exact Max Flow cũng có thể cấp proof cùng định dạng. Các consumer đang dựa vào những contract này, nên phương án B giữ ảnh hưởng của điểm ML trong chế độ Task-based và dùng lại kiểm tra nghiệp vụ tại điểm chuyển luồng. [Recommendation](../../backend/src/projects/project-resource-recommendation.service.ts) · [Proof](../../backend/src/projects/recommendation-context.ts) · [What-if](../../backend/src/projects/project-simulation.service.ts) · [UI của PM](../../frontend/src/projects/ProjectDetailView.tsx)

Chế độ Task-based riêng dùng kết quả lọc từ Backend và xếp hạng bằng model đã huấn luyện có artifact/version độc lập. Backend giữ eligibility, quyền PM owner và kiểm ngữ cảnh chuyển What-if. D013-05 chỉ dùng quỹ chưa phân bổ đủ trọn Task. Ca có Allocation cùng Project–Week giữ ngoài AI P0. Frontend trình bày nguồn xếp hạng, model, phạm vi demo và trạng thái dữ liệu/lỗi. Ghi nhận episode thuộc luồng thay đổi Task được duyệt. Fallback khi AI Service lỗi vẫn cần đủ capacity. [Thiết kế Gate 2](plan.md)

Risk hiện dùng FastAPI `/risk/predict`, `synthetic-logreg-v1` và bộ artifact riêng. Kiểm model/version/schema, xác thực service-to-service và XAI theo cùng snapshot là các ranh giới đã có. 013 cần giữ nguyên contract và artifact Risk, đồng thời giữ mục tiêu Exact Max Flow, decimal hours, transaction/locking, Decision/Apply tách riêng và current-week Assignment. Thiết kế cụ thể, dependency và migration thuộc Gate 2. [Risk inference](../../ai-service/risk.py) · [Risk service](../../ai-service/main.py) · [Risk training](../../ai-service/train.py) · [Optimization](../../backend/src/projects/optimization/project-resource-optimization.service.ts)

P0 ưu tiên một Task trong một tuần, bộ feature khả dụng, demo có nhãn và logging tối thiểu đang chờ quy tắc dữ liệu. Rủi ro lớn nhất là chứng minh đủ giờ với Allocation sẵn có, thiếu nhãn thật, lệch giữa simulator và runtime, cùng tác động của selection bias. [Đặc tả](spec.md) · [Quyết định](decisions.md)

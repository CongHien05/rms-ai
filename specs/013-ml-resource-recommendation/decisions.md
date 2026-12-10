# Milestone 013 — Quyết định Gate 1 và Gate 2

**Trạng thái review** · MODEL GO FOR SYNTHETIC DEMO INTEGRATION — WITH CONDITIONS. Production deployment, Evidence v3, migration và outcome collection chờ review riêng.

**Căn cứ** · Phản hồi Technical Lead cho Milestone 013 và quyền Git do Project Owner cấp.

**Baseline đã xác minh** · `4cd3f96fd330935644e86a08b264a7a5288b26db`.

## Quyết định đã xác nhận

| ID | CONFIRMED | Ranh giới |
| --- | --- | --- |
| D013-00 | Đồng bộ local `main` từ `f46e9d6dfa068cdda6ea9ed032b27fc817308303` đến `4cd3f96fd330935644e86a08b264a7a5288b26db` bằng fast-forward khi đúng điều kiện. Tạo nhánh local `codex/013-ml-resource-recommendation` sau khi kiểm tên. | Chênh lệch đúng commit README, +269/−16. Quyền Git giới hạn ở đồng bộ baseline và tạo nhánh local. |
| D013-01 | Chọn B. Giữ Recommendation Skill–Week–RequiredHours và bổ sung chế độ AI Task-based riêng. PM owner chọn Task, xác nhận Skill khi thiếu và chỉ chuyển What-if sau xác thực ngữ cảnh phân bổ ở Backend. | A thay chế độ cũ sẽ đổi đơn vị kết quả. C mở rộng cùng contract làm hai ngữ nghĩa cùng tồn tại trên một luồng. B giữ hai điểm vào rõ ràng và vẫn dùng điều kiện downstream hiện có. |
| D013-02 | P0 dự đoán trọn Task chưa DONE, deadline hợp lệ từ hôm nay đến hết tuần Việt Nam hiện tại, estimatedHours hữu hạn dương, Skill đã xác nhận, Skill match và đủ giờ đã chứng minh. Nếu hỗ trợ giao Task thì cần DEV active. | Tách nguồn giờ lập kế hoạch, Allocation đã Apply và eligibility Assignment. Đề xuất trước Apply có thể dùng quỹ giờ còn lại nếu chứng minh đủ. Hỗ trợ một phần thuộc chế độ cũ và không dùng điểm trọn Task. |
| D013-03 | Ước lượng khả năng ở trạng thái DONE tại deadline gốc theo assignment episode, cutoff cuối ngày `Asia/Ho_Chi_Minh`. Nhãn cần quan sát đầy đủ và quy kết được. Đổi hoặc bỏ người trước khi xác định outcome thì censor; reopen trước hạn dùng lịch sử tại cutoff. Thu thập tiến về phía trước. | Chưa đến hạn, thiếu bằng chứng và DONE cũ thiếu timestamp giữ unknown. Deadline sửa được lưu riêng. ACCEPT/REJECT không dùng làm ground truth. |
| D013-04 | Demo synthetic có điều kiện và nhãn `PROPOSED DEMO — SYNTHETIC DATA`. So sánh DummyClassifier, Logistic Regression, Decision Tree, Random Forest. Random Forest được ưu tiên nghiên cứu. | Rule-based là baseline nghiệp vụ. Khóa protocol và tiêu chí phát hành trước training. Real-data release cần review/validation riêng. |

Nguồn đối chiếu Git · [GitHub Compare](https://github.com/CongHien05/rms-ai/compare/f46e9d6dfa068cdda6ea9ed032b27fc817308303...4cd3f96fd330935644e86a08b264a7a5288b26db). Kết quả được kiểm chứng trực tiếp bằng Git sau fetch.

## Đề xuất và các TBD cần đóng trước bước liên quan

### D013-05 — Lát cắt capacity Gate 2

**Phạm vi eligibility đã được Technical Lead chấp nhận cho ML-P0.** PM owner chọn Task TODO chưa giao, trong tuần Việt Nam hiện tại, deadline từ hôm nay đến Chủ nhật, estimatedHours hữu hạn dương, Skill do PM xác nhận. Ứng viên cần DEV active, có Skill và đủ quỹ chưa phân bổ exact cho toàn bộ estimatedHours. Thiết kế P0 loại mọi ứng viên đã có Allocation cùng Project–Week vì schema chưa chứng minh được phần giờ còn dành riêng cho Task. Không thêm Task-level Capacity Ledger. Allocation các Project khác được trừ đúng một lần trong quỹ tuần. Task khác đang mở có thể ảnh hưởng dự đoán, chưa cung cấp lượng giờ để cộng hoặc trừ lại. Kết quả là ảnh chụp khả thi theo ngữ nghĩa lập kế hoạch, không giữ chỗ và không bảo đảm outcome. ML-P0 chỉ mô phỏng các ràng buộc này.

Tác động so Gate 1 gồm thu hẹp Task từ chưa DONE thành TODO chưa giao, bắt buộc DEV active và loại đường dùng lại Allocation cũ trong chế độ AI P0. Đánh đổi là ít ứng viên hơn và cần PM dùng luồng cũ cho hỗ trợ một phần hoặc ca đã Apply. Không thấy mâu thuẫn chặn lát cắt nếu đánh giá lại Task/tuần/eligibility trước What-if và giữ kiểm tra Apply/Assignment đã được duyệt. Đối chiếu AC-013-03/04/09/10/12/14/15/16. [Đặc tả](spec.md#yêu-cầu)

### D013-06 — Hai bộ feature nghiên cứu

Technical Lead phê duyệt Feature Set A gồm năm feature sẵn có và Feature Set B nghiên cứu synthetic gồm A cộng proficiency, experience liên quan và lịch sử. Skill match chỉ lọc. Chạy ablation theo nhóm để đo phần đóng góp của feature chuyên môn và history. Set B mang nhãn `RESEARCH ONLY — RUNTIME FEATURES NOT AVAILABLE`. Quyết định chọn ứng viên nghiên cứu dựa trên validation khóa trước; ngưỡng Q1–Q6 dùng với trạng thái provisional. [Protocol khóa trước training](ml-p0-protocol.md)

### TBD-013-01 — Chứng minh đủ giờ cho Task

**Lịch sử Gate 1.** D013-05 thu hẹp lát cắt dùng trong kế hoạch. Các lựa chọn dùng Allocation cũ và ledger dưới đây thuộc phạm vi mở rộng, chờ phê duyệt riêng.

- **Đề xuất lát cắt an toàn.** Khi chưa có Allocation cho cặp Employee–Project trong tuần và không có Task khác đang chiếm nguồn giờ chưa định lượng được, chỉ xem xét lập phương án mới nếu quỹ giờ tuần còn lại sau các Allocation đã ghi đủ trọn estimatedHours. Nếu có Task khác hoặc có Allocation cùng Project mà chưa quy được giờ còn dùng, trả trạng thái chưa đủ bằng chứng và giữ Recommendation theo giờ sẵn có. Không coi ca thiếu bằng chứng là ứng viên khả thi hay cấp ngữ cảnh Apply bổ sung.
- **Trường hợp Allocation sẵn có.** Nếu có bằng chứng được duyệt rằng phần giờ đã phân bổ còn đủ và chưa được tính cho Task khác, phương án có thể dùng giờ hiện có. Khi đó PM đi tiếp theo kiểm tra Assignment, không tạo Apply mới.
- **Lựa chọn cần review.** Giữ lát cắt bảo thủ sẽ giảm độ phủ và phạm vi thay đổi. Chứng minh bằng sổ phân bổ giờ cho từng Task có thể tăng độ phủ nhưng cần yêu cầu và thiết kế riêng. Tổng Allocation theo Project hoặc tổng estimatedHours hiện tại thiếu căn cứ để tự động suy ra phần giờ còn dùng.
- **Cần chốt trước khi mở ca liên quan.** Quy tắc định lượng giờ cho Task đang diễn ra, phạm vi xét xung đột cùng/khác Project, nguồn chứng minh đủ giờ và cách đối chiếu lại khi capacity đổi. Nếu chưa được duyệt, chỉ xem xét lát cắt bảo thủ.

### TBD-013-02 — Độ phủ feature, thiếu dữ liệu và giải thích

Đề xuất bắt đầu với Skill match, estimatedHours snapshot, khoảng thời gian đến hạn, capacity, tỷ lệ giờ đã phân bổ và số Task đang mở. Lịch sử cá nhân chỉ dùng khi đủ episode đã chín. Giữa việc bắt buộc lịch sử và model cho phép history unknown, ưu tiên đánh giá phương án thứ hai trên holdout cold-start. Cần chốt đâu là feature bắt buộc, điều kiện được chấm, cách thể hiện fallback và yêu cầu giải thích theo kết quả đo. Không đưa field chỉ tồn tại trong simulator vào input vận hành.

### TBD-013-03 — Quản trị snapshot và outcome

Cần duyệt vai trò/cấp quyền đọc mục nghiệp vụ, quyền analyst sử dụng dữ liệu giả danh, bảng đối chiếu định danh, thời hạn lưu giữ/xóa, quyền xuất và quy trình xử lý yêu cầu xóa. Đề xuất giữ dữ liệu tối thiểu, dùng export được duyệt và ghi nhận lượt xuất. Chốt quy tắc khi Task đã quá hạn tại thời điểm giao, khi mất lịch sử một đoạn, khi điều chỉnh sự kiện và khi xuất hiện hủy Task. Schema hiện hành chưa có trạng thái hủy. Đề xuất loại khỏi lát cắt học các episode ngoài P0 cho đến khi có quy tắc được duyệt.

### TBD-013-04 — Điều kiện chọn model và phát hành

Technical Lead duyệt split, cỡ mẫu, lát cắt, metric quyết định, cổng Q1–Q6, cấu hình máy đo và điều kiện rollback trước training. Đề xuất dùng Logistic Regression làm mốc và chọn ứng viên bằng validation, ưu tiên model đơn giản hơn khi khác biệt chưa chắc chắn. Mở holdout sau khi đã khóa model và protocol. Demo synthetic và real-data validation có điều kiện phát hành riêng. [Các cổng đề xuất](research.md#r03--model-selection-và-tiêu-chí-phát-hành-đề-xuất)

## Đề xuất kỹ thuật Gate 2 chờ duyệt

- **Nguồn Apply v3.** Dùng Task-origin trong evidence riêng và cột nullable để recheck Task, W0 và same-Project Allocation xuyên Apply. Giữ v1/v2, route/response legacy và replay contract. Cần duyệt giao dịch/lock order và rollback xử lý v3 trước migration. [API nghiệp vụ](contracts/ai-task-recommendation-api.md)
- **Outcome.** Journal append-only theo Task revision và derive label khi đủ watermark. Dùng nguồn Decision/Allocation để đối chiếu inference nếu liên hệ duy nhất. Demo dùng dữ liệu synthetic cô lập. Quyền, retention và xử lý xóa dữ liệu thật vẫn thuộc TBD-013-03. [Data model](data-model.md)
- **Feature/runtime.** Ưu tiên 5 feature có nguồn, tắt history feature P0 và giữ metadata độ phủ. Endpoint FastAPI riêng dùng profile tách Risk, batch tối đa 100, thời hạn receipt 5 phút, timeout 1,5 s và cổng latency trước phát hành. Đây là tham số đề xuất. [Research](research.md) · [Inference contract](contracts/ml-inference-api.md)

## Giới hạn review

ML-P0 chỉ triển khai T005–T007 và phần harness cô lập T023. Giữ v3, lock order, journal/migration, retention, logging thật, tích hợp và release ở trạng thái chờ duyệt. Q1–Q6 vẫn là tiêu chí nghiên cứu provisional cho lượt này. [Đặc tả](spec.md) · [Data Audit](data-audit.md) · [Checklist](checklists/requirements.md)

## Kết quả thực nghiệm ML-P0

Validation chọn A-forest và B-forest trước khi xem final. A-forest đạt Q1–Q5 dự thảo và Q6 cô lập. Đề xuất **ML RESEARCH GO WITH CONDITIONS** cho Technical Lead review; Set B tiếp tục chỉ dùng nghiên cứu. Ngưỡng release, approval tích hợp và acceptance runtime vẫn ở trạng thái chờ. [Kết quả và bằng chứng](ml-p0-results.md)

## D013-07 — Tích hợp synthetic demo có điều kiện

Technical Lead cho phép T008/T009, T010/T011 và T016. Chỉ dùng `rms013-mlp0-v1-A-forest`, 48 cây, max_depth 9, min_samples_leaf 12, xác suất thô như ML-P0. Giữ nguyên dataset, protocol, artifact, feature schema và calibration đã khóa. Set B chỉ dùng nghiên cứu.

Backend chỉ mở ranking trong môi trường demo được bật rõ ràng, có tên schema showcase khớp cấu hình. Scope PM owner, D013-05, snapshot trước/sau inference và dữ liệu exact giữ ở Backend. UI chọn ứng viên để xem xét; `selectionReceipt` và `expiresAt` là null trong phase này. Không mở route handoff hoặc cấp proof legacy cho kết quả AI. T012–T015/T017, migration/journal, triển khai production và nghiệm thu toàn hệ thống chờ bước riêng. [Kế hoạch](plan.md) · [Review Evidence v3](evidence-v3-review.md) · [Review outcome](outcome-collection-review.md)

## D013-08 — Conditional GO cho Closed-loop và Gate 3

Technical Lead duyệt Evidence v3, What-if, PM Decision, Apply, giao Task riêng, Outcome Collection và migration additive trên MariaDB cô lập đã xác minh synthetic. Triển khai và nghiệm thu theo T002–T022. Không duyệt phát hành hay sử dụng dữ liệu thật. Giữ nguyên D013-03, D013-05, model A-forest đã khóa, protocol Q1–Q6 và Risk hiện hành.

- Chỉ cấp selection receipt cho kết quả ML có snapshot còn hiệu lực. Ký khác domain với proof v1. What-if tái dùng phép tính exact và chỉ trả v3. Không đưa probability vào impact.
- Decision v3 lưu origin trong evidence nullable. Bổ sung khóa duy nhất Project–Task–Week cho Allocation nguồn AI. Allocation legacy để NULL ở khóa Task. Quyết định, Apply và Assignment là ba thao tác độc lập.
- Luồng ghi mới xác thực PM và khóa tài khoản theo UUID trước Project. Khóa Sprint/Task trước Employee/Skill. Reconcile receipt đã commit sau kiểm quyền và trước các điều kiện chỉ áp dụng khi ghi mới. Không giữ khóa trong khi gọi AI.
- Journal append-only trong giao dịch Task CAS, chỉ bật với demo đã xác minh. Projection dùng bằng chứng quan sát commit tại cutoff. Retention, quyền export và thu thập dữ liệu thật tiếp tục TBD.
- Acceptance cần MariaDB nhiều kết nối, Chrome desktop/mobile và full regression. Chỉ đóng Q6 sau khi có đủ bằng chứng. Backup/restore dùng target riêng, không thay đổi showcase gốc.

## D013-09 — Final Gate 3 desktop-first

Project Owner chốt giao diện tối ưu cho laptop/desktop, nghiệm thu ba viewport 1366×768, 1440×900 và 1920×1080. Mobile/tablet là minh chứng lịch sử; dùng bố cục hiện tại. Technical Lead giao hoàn thành T020–T022 và các ca còn thiếu trên MariaDB synthetic cô lập. Giữ model, ngưỡng, RBAC, exact hours, giao dịch và chính sách real-data NO-GO. AT-013-07 xác nhận protocol/model độc lập; Q6 được tổng hợp từ bất biến và bằng chứng runtime sau đó.

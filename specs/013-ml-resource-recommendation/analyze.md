# Spec Kit Analyze — Milestone 013 Gate 2

**Ngày** · 2026-12-10
**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db`
**Phạm vi** · Đối chiếu chỉ đọc giữa spec, plan, tasks, data model, contracts, Constitution và checklist nghiệm thu. Đây là báo cáo review tài liệu, không ghi PASS cho triển khai.

## Kết quả và điều kiện review

| ID | Mức | Phát hiện | Trạng thái / bước cần đóng |
| --- | --- | --- | --- |
| A013-01 | HIGH | Gate 1 cho Task chưa DONE nói chung và để mở việc dùng Allocation cũ. D013-05 giới hạn TODO chưa giao và dựa trên quỹ chưa phân bổ. | Đã thống nhất trong thiết kế và AC-013-03/04/14/16, có AT-013-03/08/10. Technical Lead xác nhận lát cắt và đánh đổi độ phủ tại review. |
| A013-02 | HIGH | Giờ remaining exact có thể quay về cùng giá trị sau một Allocation nếu HR tăng declaration. Chỉ kiểm exact chưa chứng minh AI-origin còn phù hợp tại Apply. | Thiết kế v3 bổ sung Task revision và same-Project guard dưới khóa Employee, giữ replay trước ghi mới. T012–T014 và AT-013-08/10/12 bao phủ. Chờ review lock order, tương thích và rollback v3. |
| A013-03 | HIGH | Thiết kế đầu dùng điều kiện “đạt Q1–Q6 mới xuất artifact”. Q6 yêu cầu runtime với artifact nên tạo phụ thuộc vòng. | Đã sửa ở R03, T007, T021/T022 và Quickstart. Có artifact ứng viên sau Q1–Q3; phê duyệt phát hành chỉ sau Q1–Q6. Ngưỡng và máy tham chiếu chờ duyệt trước training. |
| A013-04 | HIGH | Event timestamp trong transaction có thể đứng trước cutoff dù transaction commit sau cutoff. Watermark sau cutoff chưa chứng minh thứ tự commit. | Đã thêm điều kiện unknown, test transaction sát cutoff và yêu cầu bằng chứng quan sát nếu trường hợp có thể đổi nhãn. Phạm vi rollout thật và cơ chế watermark cần phê duyệt trước khi thu mẫu thật. |
| A013-05 | MEDIUM | Feature sau Apply khác ngữ cảnh trước Apply. Dữ liệu ứng viên không được giao thiếu outcome. | R01/R02 và outcome contract giữ hai snapshot khác nguồn, không dùng dữ liệu sau Apply hoặc ứng viên chưa giao như bằng chứng huấn luyện runtime. Đã map T004–T007/T015 và AT-013-07/14–16. |
| A013-06 | MEDIUM | Môi trường local Node 24.14.1 thấp hơn yêu cầu demo 24.15.0, real-data retention/export chưa chốt. | Gate 2 dùng kiểm tra tài liệu. Cần môi trường phù hợp tại F. Giữ demo cô lập, dữ liệu thật chưa mở. |

Không phát hiện vi phạm Constitution mức CRITICAL trong thiết kế đã rà. Điều kiện HIGH chưa được thực chứng bằng runtime. Quyền sở hữu, phạm vi ghi, fallback, selection bias, exact hours, giới hạn ứng viên, calibration, versioning và dependency được dẫn tới tasks và nghiệm thu.

## Coverage và field citations

| Hạng mục | Kết quả |
| --- | --- |
| Functional / non-functional | 14 FR, 4 NFR. Tất cả có AC và tác vụ liên quan. |
| Acceptance | 23/23 AC có tác vụ và ca nghiệm thu tương ứng. 16 AT tại checklist runtime đều chưa đánh dấu. |
| Tasks | 22 tác vụ trong sáu phase. ID duy nhất, dependency trỏ tới tác vụ trước và không có vòng theo thứ tự triển khai. |
| Trường canonical | 8/8 field bị ràng buộc trong data model có citation ở tác vụ triển khai. T002 dẫn bảy field TaskWorkflowEvent và `DecisionAvailabilityEvidence.taskContext`. T013/T015 bổ sung citation cho xử lý provenance. |
| Requirements checklist | 14/16 ở self-check. CHK007 chờ duyệt ngưỡng, CHK015 chờ nghiệm thu sau triển khai. Checklist thiết kế do reviewer đánh dấu. |

## Kết luận phân tích

**READY WITH CONDITIONS.** Đủ hồ sơ để Technical Lead review. Cần chốt D013-05 và contract v3 trước triển khai phần tương ứng, duyệt cổng Q1–Q6 trước training, và duyệt quản trị dữ liệu trước rollout logging thật. Luồng PM, quyền, hồi quy và mọi tiêu chí runtime vẫn cần nghiệm thu theo checklist.

[Kế hoạch](plan.md) · [Tác vụ](tasks.md) · [Nghiệm thu](checklists/acceptance.md) · [Constitution 1.0.0](../../.specify/memory/constitution.md)

## Đối chiếu ML-P0 trước và sau thực nghiệm

Trước triển khai, prerequisite `-RequireSpec -RequireTasks -IncludeTasks` xác nhận feature 013. Phạm vi chỉ gồm T005, T006, T007 và T023. T006 mô phỏng label D013-03 độc lập với projection T004. Giữ nguyên 23 AC và checklist nghiệm thu của ứng dụng. Requirements 14/16, design 0/15 và acceptance 0/16. Quyền từ Technical Lead cho phép chạy phần nghiên cứu có điều kiện.

Convergence được giới hạn ở bốn tác vụ được phép. T005 đối chiếu schema A/B, eligibility và test. T006 đối chiếu generator, hai manifest khớp digest và split audit. T007 đối chiếu model, khóa validation và một final evaluation. T023 đối chiếu harness, XAI, inference thật, model failures và benchmark. Không phát sinh tác vụ sửa lỗi còn thiếu trong lát cắt đã được phép. T001–T004 và T008–T022 còn các phần ngoài ML-P0. Evidence v3, lock order, migration, logging thật, retention và release chưa được phê duyệt triển khai. [Bằng chứng ML-P0](ml-p0-results.md)

## Analyze và Convergence Application Integration

Prerequisite xác nhận đúng feature directory, spec và tasks. Đã đối chiếu approval D013-07 với contract và 23 AC. Giữ artifact schema version `recommendation-mlp0-features-v1` dù draft Gate 2 từng dùng tên khác. Quyền tích hợp tách khỏi Evidence/Apply v3; T010 dùng phần D013-05/07 đã duyệt của T001 và T016 không phụ thuộc T017 để chọn phương án chỉ đọc.

Convergence giới hạn ở T008/T009/T010/T011/T016/T024/T025. HTTP FastAPI thực, Nest HTTP với datasource fixture, UI state tests, build/lint và toàn bộ 406 ca là bằng chứng cho phần đã làm. T024 cung cấp hai tài liệu review. Không cần thêm remediation trong phạm vi code cô lập hiện tại. MariaDB/Chrome và Q6 toàn hệ thống chưa đạt vì chưa chạy trong môi trường đáp ứng điều kiện. Các task v3, migration, logging và release vẫn chờ phê duyệt. [Bằng chứng tích hợp](application-integration-results.md) · [Checklist ứng dụng](checklists/acceptance.md#bằng-chứng-application-integration)

## Analyze trước triển khai Gate 3

Prerequisite v1.4.4 chạy với -RequireSpec -RequireTasks -IncludeTasks và xác nhận feature 013. Không có cấu hình extension hooks. Đối chiếu 23/23 AC có task, 25 ID duy nhất và contract What-if, Decision, Apply, journal. Hai chênh lệch đã xử lý theo D013-08: scope ghi v3 thôi ở trạng thái đề xuất và uniqueness AI Project–Task–Week chuyển thành ràng buộc DB nullable, có citation T002. T001 khóa quyết định trước code. T018–T022 giữ bằng chứng runtime và review riêng.

Đối chiếu Constitution I, III, IV, VI, IX–XI và XIV. TaskWriter khóa tài khoản và session trước Project/Sprint/Task; Decision/Apply hiện khóa PM, Project, Employee, Skill; HR khóa HR rồi Employee và không quay lại Project hoặc Task. V3 cần biết target để lấy khóa Accounts theo UUID trước Project. Reconcile có thể bỏ các kiểm tra stale sau khi xác nhận quyền. Không có vòng khóa trong sơ đồ được duyệt; thứ tự và interleaving phải kiểm bằng MariaDB thật. Không thấy xung đột nghiêm trọng cản trở implementation tại bước đọc mã. Acceptance, Q6, release và quyền dữ liệu thật vẫn mở.

## Analyze và Convergence Gate 3

Prerequisite xác nhận spec, contracts và tasks của 013. Đối chiếu 23 AC với D013-08, context v3, ma trận khóa, migration additive, journal và 16 AT. Source và runtime cho thấy 9 AT có bằng chứng đủ trong synthetic demo, còn 7 PARTIAL. Q6 chưa đóng. Hai mục convergence T026/T027 gom phần còn thiếu về cutoff thật, journal edge cases và ma trận runtime eligibility/cold-start/stale/Assignment. Convergence không phát sinh thay đổi model, Risk hoặc phạm vi dữ liệu. [Kết quả Gate 3](gate3-completion-report.md) · [Tác vụ](tasks.md)

## Clarify, Analyze và Converge Final Gate 3

Clarify tích hợp quyết định desktop-first đã được Project Owner cung cấp vào spec, plan, T020 và AT-013-06. Không cần hỏi thêm. Tách kiểm độc lập Q1–Q5 ở AT-013-07 khỏi kết luận Q6 để bỏ vòng phụ thuộc. Requirements checklist từ 14/16 lên 15/16 sau bằng chứng triển khai. CHK007 còn giữ trạng thái review ngưỡng phát hành ngoài điều kiện nghiên cứu và synthetic demo.

Analyze trước thực thi kiểm 23 AC có tác vụ, 27 task ID và không có xung đột Constitution cản trở. Một lỗi thực thi được phát hiện từ ca session expiry sau journal DML. TaskWriter bổ sung kiểm hạn ngay trước commit, giao dịch lỗi trả 401 và digest giữ nguyên.

Converge sau implementation kiểm lại cả 23 AC theo artifact và code, 16 AT theo bằng chứng thực tế và phạm vi D013-09. T020–T022/T026–T027 hoàn tất, Q6 PASS trong synthetic demo. Không phát sinh tác vụ convergence. Không có extension hooks. [Final Acceptance Report](final-acceptance-report.md)

## Pre-release audit

Analyze và Converge đối chiếu 23 AC, 16 AT, 27 task và 9 citation field trên hồ sơ D013-09. Không có extension hooks. Phần hướng dẫn tái lập đã bổ sung cách khởi tạo datadir MariaDB mới. Fixture Chrome kiểm biến thiên đầu vào trong cùng W0 kể cả Chủ nhật. Trên checkout độc lập từ baseline, hai runner MariaDB mới và Chrome desktop đều PASS, 413 ca hồi quy PASS, build/lint PASS, Recommendation 18/18 và Risk 3/3. Không còn việc implementation trong phạm vi ứng viên synthetic, không thêm task Convergence. Project Owner duyệt trước thao tác Git tiếp theo.

## Final Review Remediation — PR #38

Analyze đối chiếu code và hợp đồng ở mốc `63600b1`. P1 là thiếu kiểm phiên sau khi chờ khóa và tại commit trong Decision/Apply. P2 là shape snapshot trong tài liệu lệch với journal đang lưu. Converge thêm T028 và T029 để truy vết hai finding về AT-013-02/09/10/14/15. Giữ D013-09, dữ liệu synthetic và model đã khóa. [Kết quả kiểm chứng](final-acceptance-report.md#final-review-remediation--pr-38)

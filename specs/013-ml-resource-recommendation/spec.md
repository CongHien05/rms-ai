# Đặc tả tính năng — ML-Powered Resource Recommendation

**Feature Branch** · `codex/013-ml-resource-recommendation`

**Ngày tạo** · 2026-12-10

**Trạng thái** · GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL. D013-09 xác nhận desktop-first cho synthetic demo.

**Đầu vào** · Yêu cầu Milestone 013 và quyết định D013-00 đến D013-06. D013-05/D013-06 được xác nhận cho ML-P0 cô lập.

**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db`

## Bài toán và mục tiêu

Recommendation hiện hành cho PM biết ai có thể hỗ trợ một Skill trong một tuần và hỗ trợ bao nhiêu giờ. Khi lập phương án cho một Task cụ thể, PM còn cần biết ứng viên nào đủ điều kiện nhận trọn Task và mức độ tin cậy của dự đoán đúng hạn trong bối cảnh đó. 013 bổ sung chế độ AI Task-based riêng và giữ chế độ Skill–Week–RequiredHours hiện hành.

PM owner chọn Task, cân nhắc kết quả và quyết định mọi thao tác nghiệp vụ. HR tiếp tục duy trì nguồn lực. DEV cập nhật trạng thái Task của mình trong quyền hiện hành. Project Owner và Technical Lead duyệt phạm vi, chính sách dữ liệu và điều kiện phát hành.

## Clarifications

### Session 2026-12-10

- Q: Thiết bị nào nằm trong nghiệm thu giao diện Final Gate 3? → A: Desktop-first, kiểm Chrome ở 1366×768, 1440×900 và 1920×1080. Mobile/tablet ngoài phạm vi nghiệm thu 013. Bàn phím, nghiệp vụ, bảo mật và dữ liệu áp dụng nguyên phạm vi D013-08. [D013-09](decisions.md#d013-09--final-gate-3-desktop-first)

- D013-00 đã chốt baseline Git `4cd3f96…` và cho phép tạo nhánh local 013 sau fast-forward đã xác minh.
- D013-01 chốt chế độ Task-based riêng, có điểm chuyển sang What-if sau khi Backend xác thực ngữ cảnh phân bổ.
- D013-02 chốt P0 cho trọn Task trong tuần Việt Nam hiện tại, đồng thời để ngỏ bằng chứng đủ giờ từ Allocation đã có hoặc workload Task khác.
- D013-03 chốt supervised binary classification theo assignment episode và trạng thái tại deadline gốc; thu thập tiến về phía trước.
- D013-04 chốt demo synthetic có điều kiện; tiêu chí đánh giá và phát hành được khóa trước training. [Biên bản quyết định](decisions.md)
- D013-05 dùng Task `TODO` chưa giao, Skill do PM xác nhận và DEV active có đủ quỹ giờ chưa phân bổ trong tuần Việt Nam hiện tại. Lát cắt loại ứng viên đã có Allocation cùng Project–Week. Kết quả chỉ phản ánh snapshot tại thời điểm đánh giá. [D013-05](decisions.md#d013-05--lát-cắt-capacity-gate-2)
- D013-06 cho phép so sánh hai bộ feature bằng synthetic data. Chỉ Set A là ứng viên tích hợp P0. [D013-06](decisions.md#d013-06--hai-bộ-feature-nghiên-cứu)
- D013-07 duyệt tích hợp ranking từ A-forest trong synthetic demo. Chọn ứng viên chỉ để xem xét trong UI. AC liên quan handoff, ghi dữ liệu và acceptance end-to-end còn mở. [D013-07](decisions.md#d013-07--tích-hợp-synthetic-demo-có-điều-kiện)

## Kịch bản người dùng và kiểm thử

### US-013-01 — PM owner cân nhắc nhân sự cho một Task (P0)

PM chọn một Task thuộc Project mình sở hữu, xác nhận Skill còn thiếu và xem nguồn của thứ hạng, số giờ khả thi và giải thích của kết quả.

**Giá trị** · PM có thêm bằng chứng để cân nhắc giao trọn Task.

**Kiểm thử độc lập** · Dùng một Task và ứng viên có đủ dữ liệu, rồi thay đổi role, capacity, deadline và tình trạng model. Đối chiếu AC-013-01 đến AC-013-09.

### US-013-02 — PM chuyển một phương án hợp lệ sang luồng nghiệp vụ (P0)

PM chọn ứng viên P0. Khi ngữ cảnh và nhu cầu cấp giờ trọn Task được xác thực, PM có thể mô phỏng, quyết định rồi áp dụng riêng. Task Assignment vẫn do PM thực hiện qua luồng hiện hành.

**Giá trị** · PM xem tác động theo giờ và chỉ ghi phần phân bổ thực sự cần.

**Kiểm thử độc lập** · Dùng một phương án đủ quỹ chưa phân bổ và một ứng viên đã có Allocation cùng Project–Week. Đối chiếu trạng thái loại và dữ liệu trước và sau What-if, Decision, Apply, Assignment theo AC-013-10 đến AC-013-16.

### US-013-03 — Ghi nhận outcome để đánh giá mô hình sau này (P0)

PM phân công, DEV cập nhật trạng thái theo quyền hiện hành và hệ thống lưu được bằng chứng đúng thời điểm để đối chiếu outcome của một assignment episode.

**Giá trị** · Người được cấp quyền có thể kiểm tra nguồn và thời điểm của từng nhãn.

**Kiểm thử độc lập** · Theo dõi episode có hoàn thành, đổi người, reopen, sửa hạn và thiếu dữ liệu theo AC-013-17 đến AC-013-19.

### Trường hợp biên

- Task khác TODO hoặc đã giao, deadline thiếu/quá hạn/ngoài tuần, giờ ước lượng trống hoặc không dương, Skill chưa xác nhận.
- Không có ứng viên đạt eligibility, thiếu declaration, quỹ giờ hết, dữ liệu over-allocated, tài khoản DEV bị vô hiệu hoặc chỉ có giờ hỗ trợ một phần.
- Có Allocation cùng Project–Week trong lát cắt P0. Có ứng viên đã nhận Task khác, có Allocation ở Project khác hoặc chỉ có Allocation tuần tương lai.
- Task hoặc revision đổi khi đang chờ kết quả. Tuần Việt Nam đổi trước khi dùng phương án. Capacity đổi sau mô phỏng hoặc đồng thời với Apply.
- Thiếu lịch sử hợp lệ, thiếu feature bắt buộc, model không khả dụng, gửi lại thao tác ghi hoặc phản hồi đến muộn.
- Task đổi người, bỏ giao, thay hạn, DONE rồi reopen, hoặc thiếu quan sát đến deadline gốc.

## Yêu cầu

### Yêu cầu chức năng và tiêu chí chấp nhận

Các AC mô tả hành vi cần nghiệm thu sau triển khai. Mỗi dòng nêu điều kiện, thao tác và kết quả quan sát được.

| Yêu cầu | Tiêu chí chấp nhận | Truy vết |
| --- | --- | --- |
| FR-013-01 · Chế độ Task-based riêng cho PM owner | **AC-013-01** · Khi PM owner chọn Task thuộc Project mình và xác nhận Skill nếu thiếu, hệ thống đánh giá đúng Employee–Task đó. PM vẫn chọn được luồng Skill–Week–RequiredHours với kết quả theo contract cũ. | D013-01 · US-013-01 · AC-US-02-01 |
| FR-013-02 · Kiểm soát quyền truy cập | **AC-013-02** · Khi HR, DEV, PM ngoài Project hoặc phiên không hợp lệ yêu cầu kết quả, yêu cầu bị từ chối. Task thuộc Project khác cũng bị từ chối và không lộ ứng viên, điểm hay snapshot. | D013-01 · US-013-01 · 002 |
| FR-013-03 · Phạm vi Task và eligibility | **AC-013-03** · PM owner chỉ được xếp hạng cho Task TODO chưa giao, deadline từ hôm nay đến hết tuần Việt Nam hiện tại, estimatedHours hữu hạn dương và Skill đã xác nhận. Danh sách chỉ gồm DEV active có Skill và đủ quỹ chưa phân bổ theo D013-05. Task ngoài phạm vi hoặc danh sách rỗng có trạng thái rõ. | D013-02/05 · US-013-01 · AC-US-02-03/05 |
| FR-013-04 · Phân biệt trọn Task và hỗ trợ một phần | **AC-013-04** · Với Task cần 12 giờ và ứng viên hỗ trợ tối đa 5 giờ, Recommendation cũ có thể đề xuất 5 giờ. Chế độ AI loại khỏi danh sách trọn Task và không gắn xác suất hoàn thành cho phần hỗ trợ. | D013-02/05 · US-013-01 · AC-US-03-01 · 001 |
| FR-013-05 · Inference và nguồn kết quả | **AC-013-05** · Với bối cảnh hợp lệ được chấm, bằng chứng kiểm thử đối chiếu được kết quả với lượt inference trên model đã huấn luyện và phiên bản đang dùng. Điểm mock hay gán sẵn không được gắn nhãn ML. **AC-013-06** · Kết quả ML nêu model version, nguồn dữ liệu huấn luyện, ý nghĩa xác suất theo Task và yếu tố giải thích. Demo hiển thị `PROPOSED DEMO — SYNTHETIC DATA`. | D013-01/04 · US-013-01 · AC-US-02-01 · Constitution IX |
| FR-013-06 · Thiếu dữ liệu, cold-start và fallback | **AC-013-07** · Khi ứng viên có 0 episode đã quan sát đầy đủ, lịch sử không rõ hoặc dữ liệu cần thiết bị thiếu, ba trường hợp được phân biệt. Chỉ chấm khi chính sách missing/cold-start của model đã được kiểm chứng cho trường hợp đó. **AC-013-08** · Khi AI Service không khả dụng hoặc không thể chấm, kết quả rule-based nếu có được gắn nhãn rõ, giữ đúng phạm vi eligibility và không kèm xác suất hay XAI ML. Nếu fallback trọn Task không đủ điều kiện, PM nhận trạng thái phù hợp và vẫn có thể chọn chế độ Skill–Week riêng. | D013-02/04 · US-013-01 · AC-US-02-03/04/05 |
| FR-013-07 · Độ mới của ngữ cảnh | **AC-013-09** · Khi revision, Task, Skill, tuần hoặc điều kiện liên quan thay đổi sau yêu cầu, phản hồi cũ không được dùng để tạo phương án mới. Hệ thống yêu cầu đánh giá lại và kiểm ngữ cảnh hiện hành trước chuyển What-if. | D013-01/02 · US-013-01 · AC-US-03-05 |
| FR-013-08 · Chuyển What-if có điều kiện | **AC-013-10** · Khi PM chọn phương án cần thêm giờ, What-if chỉ được mở với đúng Project, Employee, Skill, tuần và giờ đã qua xác thực nghiệp vụ. Kết quả giả định đối chiếu được với đúng snapshot. Trước/sau mô phỏng thành công, lỗi hay gửi lại, dữ liệu Allocation và Task giống nhau. | D013-01/02 · US-013-02 · AC-US-03-01/02/03 · 001 |
| FR-013-09 · Quyết định và áp dụng riêng | **AC-013-11** · Khi PM ACCEPT, hệ thống chỉ ghi quyết định. Chỉ thao tác Apply riêng mới có thể tạo Allocation khi còn đủ điều kiện. REJECT hoặc thiếu ACCEPT không tạo Allocation. | D013-01/02 · US-013-02 · AC-US-04-01/02/03 · 003/006 |
| FR-013-10 · Toàn vẹn capacity và giờ exact | **AC-013-12** · Khi capacity thay đổi, có thao tác đồng thời hoặc gửi lại, Apply kiểm lại capacity trong giao dịch; lỗi hoặc retry không tạo giờ thừa hay Allocation trùng. **AC-013-13** · Với đầu vào thập phân hợp lệ, số giờ What-if, bằng chứng Decision, Allocation và quỹ còn lại bảo toàn giá trị exact qua luồng hiện hành. | D013-02 · US-013-02 · AC-US-04-04/05/06/07 · 006/012 |
| FR-013-11 · Dùng đúng nguồn giờ | **AC-013-14** · Khi ứng viên đã có Allocation cùng Project–Week, chế độ AI P0 loại ứng viên và không đề nghị Apply thêm. Với Allocation ở Project khác, dùng quỹ tuần chưa phân bổ sau khi đã trừ các Allocation đã ghi. Trường hợp dữ liệu thiếu hoặc không chứng minh đủ giờ không được xếp hạng như phương án khả thi. | D013-02/05 · US-013-02 · 006/010/012 |
| FR-013-12 · Quyền chủ động của PM và eligibility Assignment | **AC-013-15** · Với chỉ Allocation tuần tương lai hoặc tài khoản DEV không active, giao mới không thành công theo điều kiện 010. Allocation dương đúng Project và tuần Việt Nam hiện tại chỉ đáp ứng phần kiểm tra phân bổ. Revision, role và trạng thái Task vẫn được kiểm. **AC-013-16** · Inference, hiển thị và chọn ứng viên không đặt giữ giờ, tạo Apply hay giao Task. PM thực hiện từng thao tác riêng. | D013-01/02/05 · US-013-02 · AC-US-06-02/04 · 010/012 |
| FR-013-13 · Dữ liệu outcome có thể truy vết | **AC-013-17** · Khi giao, đổi, bỏ giao hoặc đổi trạng thái, người được cấp quyền truy vết được episode, timestamp, deadline gốc, revision, nguồn và snapshot trước giao, lịch sử status và outcome. Model version và inference context được gắn khi có liên hệ thực. Gửi lại thay đổi đã hoàn tất không tạo bản ghi episode trùng. | D013-03 · US-013-03 · AC-US-06-04 · Constitution IX/XI |
| FR-013-14 · Gán nhãn theo cutoff | **AC-013-18** · Với episode quy kết được và quan sát đầy đủ, DONE tại cutoff nhận 1, chưa DONE tại cutoff nhận 0. Reopen trước cutoff ảnh hưởng trạng thái tại cutoff. Sự kiện sau cutoff và deadline sửa được lưu riêng. **AC-013-19** · Ca chưa chín là pending, thiếu bằng chứng hoặc DONE cũ thiếu thời điểm là unknown. Đổi/bỏ người trước khi xác định outcome đóng episode ở trạng thái censored. ACCEPT/REJECT không sinh nhãn. | D013-03 · US-013-03 · Constitution IX |

### Yêu cầu phi chức năng

| Yêu cầu | Tiêu chí chấp nhận | Truy vết |
| --- | --- | --- |
| NFR-013-01 · Bảo toàn Risk | **AC-013-20** · Bộ hồi quy Risk hiện hành kiểm scoring, XAI, lịch sử và contract; ba artifact Risk khớp SHA-256 đã duyệt sau thay đổi 013. | 004/011 · Constitution III/IV |
| NFR-013-02 · Hồi quy và tương thích | **AC-013-21** · Bộ hồi quy hiện hành chạy trong môi trường phù hợp và các consumer cũ nhận đúng Recommendation, What-if, Decision, Apply, Assignment, HR/DEV và kết quả Exact Max Flow cho cùng đầu vào. | 001–012 · Constitution III/VII/VIII |
| NFR-013-03 · Chất lượng mô hình trước phát hành | **AC-013-22** · Trước training, Technical Lead duyệt protocol, tiêu chí phát hành và ngưỡng đo; trước bật ML, bằng chứng độc lập cho thấy đạt tiêu chí đã duyệt, gồm calibration, cold-start và latency. | D013-04 · Constitution VI/IX |
| NFR-013-04 · Sử dụng dữ liệu đúng mục đích | **AC-013-23** · Khi rà soát input, snapshot và quyền đọc/export, thấy chỉ dữ liệu phục vụ mục đích đã duyệt. Thuộc tính nhận dạng hoặc cá nhân không liên quan không nằm trong feature. Quyền đọc được kiểm tra và điểm không dẫn tới tự động tuyển dụng, thưởng, phạt hoặc đánh giá nhân sự. | D013-03 · US-013-03 · Constitution IX/XI |

### Thực thể chính

- **Ngữ cảnh Employee–Task** gồm Task, phiên bản/ngày hạn, Skill đã xác nhận, tuần thực hiện và dữ liệu nguồn lực ở thời điểm xếp hạng.
- **Phương án trọn Task** cần đủ giờ có thể chứng minh và nêu phần giờ cần bổ sung nếu có. Điều kiện giao Task vẫn do luồng Assignment xác nhận.
- **Kết quả đề xuất** ghi nguồn xếp hạng, thời điểm, trạng thái và nguồn gốc của điểm nếu được chấm bằng ML.
- **Assignment episode** ghi khoảng quan sát của một lần giao cho một nhân sự, snapshot trước giao, deadline gốc, sự kiện và trạng thái nhãn.

## Tiêu chí thành công

### Kết quả đo được

- **SC-013-01** · Toàn bộ kịch bản vai trò, eligibility, hỗ trợ một phần, fallback và kết quả cũ trong AC-013-01 đến AC-013-09 có kết quả quan sát đúng.
- **SC-013-02** · Không phát sinh ghi Allocation hay Assignment từ inference hoặc What-if. Một lần Apply hợp lệ tạo tối đa một Allocation cho quyết định. Hồi quy giờ exact, đồng thời, replay và rollover đạt các AC liên quan.
- **SC-013-03** · Mỗi episode mới đủ bằng chứng trong bộ nghiệm thu truy được snapshot và outcome theo cutoff. Tất cả ca thiếu quan sát quy định trong AC-013-19 giữ đúng trạng thái.
- **SC-013-04** · Model phiên bản demo đáp ứng điều kiện phát hành được duyệt trước training. Khi chưa đạt, người dùng chỉ thấy chế độ có nguồn được xác thực và trạng thái phù hợp.

## Giả định, phạm vi và phụ thuộc

- P0 áp dụng một Task trọn vẹn, một tuần Việt Nam hiện tại và demo synthetic có điều kiện. Nguồn thời gian và chính sách deadline dùng `Asia/Ho_Chi_Minh`.
- Dùng quyền PM/HR/DEV hiện hành và các đầu vào nghiệp vụ đã có. D013-05 dựa vào quỹ chưa phân bổ và loại ứng viên có Allocation cùng Project–Week. Chứng minh phần giờ Task từ Allocation cũ thuộc mở rộng sau P0. [D013-05](decisions.md#d013-05--lát-cắt-capacity-gate-2)
- Đề xuất logging cần phê duyệt quyền truy cập, kỳ lưu giữ và export. Những tham số đánh giá và xử lý feature thiếu thuộc các TBD đã ghi. [Quyết định và TBD](decisions.md)
- Ngoài P0 gồm dự đoán hỗ trợ một phần, Task nhiều tuần, HR Analytics, tự động đánh giá nhân sự, retraining tự động, Learning to Rank, LLM/chatbot, SHAP dashboard, streaming và hạ tầng MLOps mới. Real-data release có review riêng.
- Hồ sơ Gate 2 mô tả thiết kế UI/API, migration và protocol chọn model để review. Việc huấn luyện, chọn model theo kết quả và triển khai thuộc gate sau. [Kế hoạch](plan.md)

Nguồn truy vết · [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md) · [MVP Traceability](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md) · [Constitution 1.0.0](../../.specify/memory/constitution.md) · [Data Audit](data-audit.md) · [ML Feasibility](ml-feasibility.md) · [Checklist](checklists/requirements.md)

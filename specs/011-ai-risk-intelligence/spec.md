# Đặc tả Milestone 011 — AI Risk Intelligence & Portfolio Dashboard

**Gate 2 · 06/12/2026 · Chờ Technical Lead review.** Baseline `1f532f361fc3505e9c2df6d3502634da7317bb9b`. Review Gate 1 **APPROVED WITH SCOPE ADJUSTMENT** cho phép lập đặc tả. Phạm vi được xác nhận và các phương án kỹ thuật cần review ghi theo D011-01–D011-06. [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md#milestone-011-sau-release-010) · [Decision Log](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-milestone-011) · [Tiêu chí nguồn](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md#tiêu-chí-nguồn-milestone-011).

## Kịch bản người dùng và kiểm thử

### US-011-01 — PM lưu Risk và nhận biết độ mới (P0)

PM đánh giá trên Project mình sở hữu và nhận kết quả đã lưu. Sau Apply và Assignment theo 010, DEV cập nhật Task. Khi PM mở lại Risk, kết quả đã lưu giữ dữ liệu gốc và cho biết có cần đánh giá lại. PM chủ động chạy lượt mới. Một lỗi đọc Task cho biết chưa xác định được độ mới. **Kiểm độc lập:** lưu đủ ba trạng thái, đọc lại sau reload, kiểm ca thay đổi dữ liệu trong lúc chờ và qua nửa đêm Việt Nam. [AT-011-01–10 và 15](checklists/acceptance.md).

### US-011-02 — PM đọc lịch sử, chi tiết, so sánh và xu hướng (P0)

PM xem lịch sử sau logout/login, mở chi tiết, đọc feature và XAI có provenance, chọn hai lượt cùng Project để so sánh. Biểu đồ của Project dùng các điểm số đã lưu và cho thấy khoảng ngắt. **Kiểm độc lập:** chuẩn bị lượt scored cùng model, lượt scored model khác và lượt unscored; đối chiếu thứ tự, delta, lý do thiếu và ngắt đường. [AT-011-10–14 và 16](checklists/acceptance.md).

### US-011-03 — PM điều hành danh mục Project mình sở hữu (P0)

PM mở Tổng quan, đọc tổng Project, Sprint, Task và tiến độ, nắm trạng thái Risk gần nhất rồi mở Project nghiệp vụ. **Kiểm độc lập:** đối chiếu hai PM, Project rỗng và ba trạng thái assessment theo dữ liệu nghiệp vụ, kể cả khi đổi trang. Lần mở hoặc tải lại chỉ đọc. [AT-011-17–19](checklists/acceptance.md).

### Trường hợp biên

- `missing_deadlines` có thể đi cùng Task đủ điều kiện; `no_tasks_due_in_window` có cả hai count bằng 0. Cả hai giữ probability/model version trống. Điểm scored có giá trị 0 là điểm hợp lệ.
- Snapshot được chụp trước khi Task thay đổi hoặc trước nửa đêm giữ dữ liệu/ngày đã dùng. Lượt hoàn thành muộn vẫn xếp theo lúc chụp. Đổi assignee, tiêu đề, số giờ ước tính hoặc revision đơn thuần giữ độ mới theo input Task.
- Phản hồi sai, lỗi ghi, mất phản hồi sau commit, retry cùng thao tác và hai lượt chủ động đồng thời có xử lý riêng. Lỗi đọc freshness không được trình bày thành chưa từng đánh giá.
- Hai lượt khác model/schema, unscored hoặc thiếu XAI vẫn xem được, delta tương ứng để trống với lý do. Thiếu feature giữ trống. Biến động feature/contribution giải thích điểm mô hình; chuỗi trước/sau không chứng minh tác động nhân quả hoặc việc Apply luôn làm giảm Risk.

## Yêu cầu

### Yêu cầu chức năng và tiêu chí chấp nhận

| FR | Yêu cầu | AC và kết quả quan sát được | AT | Truy vết |
| --- | --- | --- | --- | --- |
| FR-011-01 | Chỉ PM có quyền hiện hành với Project được đánh giá, đọc, đối chiếu retry hoặc so sánh. Danh mục giới hạn theo PM đăng nhập. | AC-011-01 · Hai PM chỉ đọc đúng scope; HR/DEV, phiên hết hạn và ID thuộc Project khác bị chặn. Request mất quyền trước khi ghi không tạo assessment. | 10, 17, 19 | AC-US-07-01, AC-US-011-01/02/03. |
| FR-011-02 | Chỉ lưu kết quả Risk hợp lệ dưới dạng assessment bất biến. | AC-011-02 · Ba trạng thái có ID, actor, hai mốc server và ngày VN; chỉ scored có score/model. Khi AI hoặc ghi lỗi, UI phân biệt lỗi/xác nhận chưa rõ và chỉ báo đã lưu sau khi có commit. | 02, 03, 04, 05 | AC-US-011-01, AC-004-01/02/03. |
| FR-011-03 | Gắn assessment với đúng canonical input thực đã gửi, giữ số Task trùng và metadata model/schema. | AC-011-03 · Fingerprint khớp đầu vào đã gửi, giữ semantics `status`/`dueDate`. Khi Task đổi trong lúc chờ, snapshot vẫn đúng dữ liệu đã gửi và bỏ các trường cá nhân không cần thiết. | 02, 08, 09, 15 | D011-02/03, AC-US-011-01. |
| FR-011-04 | Làm cho retry cùng thao tác có thể đối chiếu, cho phép hai lượt PM chủ động riêng và giữ tương thích release 010. | AC-011-04 · Replay sau commit trả cùng ID; hai request cùng thao tác tạo tối đa một row. Hai thao tác riêng giữ hai row. Kết quả commit đến muộn không thay latest mới hơn; caller 010 vẫn đọc response core. | 05, 06, 07, 19 | D011-04, AC-004-04/08. |
| FR-011-05 | Nêu độ mới theo input Task, ngày Việt Nam, model và chính sách input tại mốc đọc. | AC-011-05 · Tách phù hợp, cần đánh giá lại, chưa xác định được và chưa đánh giá; cho biết lý do. DEV đổi status hoặc PM đổi deadline làm thay đầu vào. Thay assignee/thông tin ngoài input giữ độ mới. | 07, 08, 09, 15, 17 | AC-US-011-01/03, D010-04. |
| FR-011-06 | Cho xem lịch sử bền vững có phân trang theo Project. | AC-011-06 · Sau reload/logout/login, cùng owner xem được đúng ID, thứ tự và các lượt qua nhiều trang. Project chưa đánh giá có kết quả rỗng. | 10, 11, 12 | AC-US-011-02. |
| FR-011-07 | Hiển thị chi tiết snapshot, score, phiên bản, feature với provenance và XAI hợp lệ. | AC-011-07 · Chi tiết có thời gian, cửa sổ, count và thông tin được lưu. Thiếu/sai phần XAI tùy chọn giữ score hợp lệ, feature thiếu hiển thị trống, giá trị 0 được giữ khi có dữ liệu xác thực. | 02, 03, 04, 12 | AC-004-06/07/08, AC-US-011-02. |
| FR-011-08 | So sánh hai lượt cùng Project với hướng base → target. | AC-011-08 · Cặp tương thích hiển thị delta probability theo điểm phần trăm, feature cùng đơn vị và contribution cùng thang logit nếu XAI đủ. Cặp không tương thích giữ hai bản chi tiết, có lý do và delta phù hợp để trống. | 10, 13, 14 | AC-US-011-02, AC-US-01-04. |
| FR-011-09 | Biểu đồ xu hướng từng Project dựa trên lịch sử đã lưu. | AC-011-09 · Hiển thị mốc theo thời điểm chụp. Điểm unscored và ranh giới không tương thích làm ngắt đường. Biểu đồ phân biệt số 0 với dữ liệu thiếu và có lịch sử dạng chữ đối chiếu được. | 16, 18 | D011-01/05, AC-US-011-02. |
| FR-011-10 | Tổng hợp Project, Sprint, Task, bốn nhóm status và tỷ lệ DONE của đúng PM. | AC-011-10 · Khớp dữ liệu nghiệp vụ. Tổng toàn danh mục độc lập với trang. Tỷ lệ dùng tử DONE và mẫu số all Task, mẫu số 0 hiện chưa có Task. | 17, 18 | AC-US-011-03, AC-US-07-01. |
| FR-011-11 | Danh mục có latest Risk từng Project, số Project chưa đánh giá/cần đánh giá lại/unscored và lối mở Project thật. | AC-011-11 · Lượt unscored mới nhất giữ nhãn riêng. Không xác định được freshness có nhãn riêng. Mở và tải lại dashboard không gọi inference. | 07, 15, 17, 18 | D011-05, AC-US-011-03. |
| FR-011-12 | Tuân thủ Design System V4 và các trạng thái đọc phù hợp. | AC-011-12 · Ba bề mặt P0 có loading, empty, error/retry và state Risk liên quan. Điều hướng Project thật, giữ prototype riêng và ngăn response của phiên/Project cũ cập nhật màn hiện tại. | 11, 12, 16, 18, 19 | D011-05, AC-US-07-01, V4. |
| FR-011-13 | Nâng cấp additive, dữ liệu 010 và hành vi đã phát hành được bảo toàn. | AC-011-13 · Clone 010 nâng cấp và phục hồi được, lịch sử bắt đầu rỗng. Closed-loop thật đi hết, 347 ca baseline và checksum AI đạt, Auth/Allocation/Task Workflow giữ invariant. | 01, 08, 18, 19, 20 | D011-06, AC-010-08/09/11. |

### Thực thể chính

- Assessment bất biến chứa Project, actor, snapshot, identity, tính điểm và giải thích. Lịch sử là các assessment đã commit theo mốc chụp.
- Trạng thái freshness là kết quả đọc tại một mốc quan sát, có thể thay đổi độc lập với bản ghi lịch sử.
- Danh mục PM là dữ liệu tổng hợp từ Project/Sprint/Task và assessment gần nhất, giới hạn theo owner hiện tại.

## Tiêu chí thành công

1. PM hoàn thành trọn luồng đã có của 010 rồi xem hai lượt đánh giá trong lịch sử, so sánh và xác minh cùng hai ID sau đăng nhập lại.
2. 100% fixture đã commit có snapshot/timestamp và dữ liệu kết quả đối chiếu được. Mọi fixture unscored giữ xác suất trống.
3. Toàn bộ số đếm và tỷ lệ của fixture hai PM khớp nghiệp vụ. Mở, tải lại và điều hướng dashboard tạo 0 lượt inference.
4. Lịch sử, xu hướng và comparison hiển thị đúng ca điểm 0, unscored, thiếu XAI và model/schema không tương thích. Các kiểm thử bảo toàn release đạt trước nghiệm thu.

## Phạm vi, giả định và nhãn

- **P0** gồm ba lát cắt nghiệp vụ trên, kể cả biểu đồ xu hướng. **P1/deferred** gồm risk tier classification, advanced filters, export CSV/PDF, scheduled inference, realtime notification, automatic retention policy và AI chatbot.
- **PROPOSED DEMO** giữ semantics 004 cho tín hiệu ít nhất một Task mở trễ hạn trong D+1–D+7 trên model synthetic. `AC-US-01-01` vẫn OPEN. Không suy ra xác suất trễ danh mục từ trung bình điểm từng Project.
- **PROPOSED UI** giữ App Shell và V4. **TBD để review kỹ thuật** gồm các mặc định định lượng, FK và rollout nêu trong plan/data model; phạm vi P0 đã đủ để lập hồ sơ.
- Gate 2 là đặc tả/kế hoạch. Gate 3 cần phép riêng. [Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-audit.md) · [Plan](plan.md) · [Checklist](checklists/requirements.md).

## Kết quả Gate 3

Technical Lead duyệt Gate 2 và người phụ trách xác nhận triển khai. **13/13 FR/AC đạt** theo ma trận ở trên và **20/20 AT** trong checklist. Bằng chứng gồm migration/rollback clone 010, MariaDB thật, Chrome hai viewport và FastAPI thật, compatibility 010/011, regression 357/357 và checksum AI. [Checklist nghiệm thu](checklists/acceptance.md) · [Báo cáo Gate 3](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

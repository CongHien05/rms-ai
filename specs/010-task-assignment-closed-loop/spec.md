# Đặc tả Milestone 010 — Task Assignment & Closed-loop Workflow

**Gate 2 · 05/12/2026 · Chờ Technical Lead review.** Người phụ trách xác nhận D010-01–D010-05 sau Gate 1 APPROVED WITH CONDITIONS. Baseline 009 là `3383bc3bb0f1a018d7b9e2ed909d51559b442565`, tree `f7f39e49692791737e57271ec5f19addb3b7d9ea`. Regression baseline chạy lại ở Gate 2 đạt 343/343, gồm 63 Frontend, 211 Backend unit, 54 Backend HTTP E2E dùng doubles và 15 AI. [Gate 1 Audit](../../chapter-09-ai-technical-documentation/docs/milestone-010-task-assignment-audit.md) · [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [Decision Log](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-task-assignment-cho-milestone-010-2026-12-05) · [AC nguồn](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md).

## Kịch bản người dùng và kiểm thử

### US-010-01 — PM phân công công việc (P0)

Sau Apply, PM chủ Project chọn một Employee đủ điều kiện trong Sprint & Task. PM xem, đổi hoặc bỏ người phụ trách của Task chưa DONE. Tải lại cho thấy Assignment đã lưu. Người nhận mới có Allocation đã Apply đúng Project trong tuần Việt Nam hiện tại và tài khoản DEV active đã liên kết. ACCEPT chưa Apply, REJECT, Allocation khác Project hoặc khác tuần không đủ điều kiện. Deadline có thể rỗng hoặc ở tuần khác. Task đang DONE giữ assignee cho đến khi PM chủ động chuyển trạng thái. PM có thể bỏ phân công trên Task chưa DONE dù không còn ứng viên.

### US-010-02 — DEV làm việc trên Task được giao (P0)

DEV đăng nhập và mở Công việc của tôi để xem Task của mình cùng tên Project, tên Sprint, deadline và trạng thái. Task còn được giao qua chuyển tuần vẫn có hiệu lực. Khi đổi hoặc bỏ phân công, DEV cũ mất quyền. DEV chỉ có thao tác đổi `status` theo [ma trận](contracts/status-transitions.md), dựa trên dữ liệu đã tải. Không có Task thì thấy empty state thật. Một tài khoản khác, kể cả DEV thuộc cùng Project, không đọc hoặc sửa được Task này qua không gian DEV.

### US-010-03 — PM đối chiếu tiến độ và đánh giá lại Risk (P0)

HR cập nhật dữ liệu nguồn lực. PM đọc Recommendation và Optimization mới, chạy What-if, ghi ACCEPT và Apply, sau đó giao Task trên cùng Project. DEV hoàn thành Task. PM làm mới Sprint, thấy trạng thái và tiến độ từ dữ liệu lưu, sau đó chủ động đánh giá lại Risk. Kết quả cũ có thời điểm đánh giá, kết quả mới sử dụng snapshot Task mới và giữ giải thích của mô hình hiện có. Assignment và `estimatedHours` không dùng để suy ra xác suất hoặc giờ đã sử dụng.

### Trường hợp biên

- Task legacy chưa phân công vẫn hoạt động ở PM. Allocation lịch sử không tạo Assignment. Phân công không trừ quỹ hoặc đụng dữ liệu Decision/Apply.
- Tuần đổi trong lúc PM chờ ghi phân công mới. Yêu cầu cũ bị từ chối và cần tải lại ứng viên. Assignment đã lưu và quyền DEV trên Task đó giữ hiệu lực qua tuần nếu tài khoản vẫn active và Task vẫn được giao.
- PM và DEV thao tác từ cùng phiên bản. Sau khi một ghi thật được lưu, yêu cầu cũ bị từ chối hoặc mất quyền nếu Task đã đổi/bỏ assignee. Tải lại trước khi người dùng xác nhận thao tác tiếp theo. Phiên bản hiện hành và cùng trạng thái có thể no-op.
- Một Task mở thiếu hạn hoặc hết Task đến hạn tiếp tục trả trạng thái Risk hiện hành. Kết quả cũ luôn có ngữ cảnh thời điểm, và app không có cập nhật realtime từ phiên khác.

## Yêu cầu và truy vết

AC-010 ghi kết quả mong đợi, toàn bộ đang chờ nghiệm thu. AC-US-06-02 và AC-US-06-04 đã chốt yêu cầu trong lát cắt này, trạng thái nghiệm thu **OPEN**. TBD-12 được giải quyết cho cập nhật `status` của Task hiện được giao. Các quyền ghi DEV khác nằm ngoài phạm vi. [Ma trận nghiệm thu](checklists/acceptance.md).

| FR | Yêu cầu P0 | AC | Kết quả quan sát được | AT-010 | Nguồn |
| --- | --- | --- | --- | --- | --- |
| FR-001 | PM quản lý assignee trên Task thuộc Project mình sở hữu | AC-010-01 | Một assignee hoặc chưa phân công, hiển thị đúng sau reload. PM khác, HR và DEV không thể quản lý; DONE chặn thao tác assignment. | 01, 02, 10 | D010-01, US-07 |
| FR-002 | Kiểm điều kiện người nhận mới và tuần | AC-010-02 | Chỉ Employee có tài khoản DEV active và Apply đúng Project/tuần được chọn. Từ chối tuần cũ chờ khóa, giữ phân công trước đó qua tuần. | 03, 09, 10 | D010-02, US-04 |
| FR-003 | DEV đọc Task cá nhân, giới hạn metadata | AC-010-03 | Hai DEV thấy tập Task của mình và chỉ có context cần thiết. Không Task thì rỗng. Thu hồi Assignment hoặc vô hiệu tài khoản làm mất quyền. | 05, 07, 10 | D010-03, AC-US-06-02/03, AC-US-07-03 |
| FR-004 | DEV cập nhật status theo ma trận | AC-010-04 | Chuyển hợp lệ lưu, payload ngoài phạm vi hoặc chuyển sai bị chặn. DEV không reopen DONE, PM vẫn đổi status theo hành vi đã có. | 02, 06, 14 | D010-03, AC-US-06-04/05 |
| FR-005 | Đồng bộ mọi đường ghi Task | AC-010-05 | Reassign/unassign và PM edit tranh chấp DEV đúng ở cả hai thứ tự. Kiểm lại quyền sau khóa. Chỉ cột yêu cầu đổi, không mất dữ liệu sau refresh và xác nhận lại. | 07, 08, 14 | D010-05, Constitution III/IV/XI |
| FR-006 | Xử lý xung đột, replay và lỗi ghi | AC-010-06 | Một revision dùng cho tối đa một thay đổi thật. No-op giữ revision. Request cũ, lỗi giao dịch và việc thử lại không tạo ghi thừa hoặc dở dang. | 09, 14 | D010-05, Constitution XI |
| FR-007 | Bảo toàn dữ liệu khi nâng cấp hoặc phục hồi | AC-010-07 | Bản sao 009 giữ toàn bộ cột legacy, Task chưa phân công hoạt động. Seed 007 và showcase 008/009 vẫn tương thích trên schema nâng cấp. Diễn tập phục hồi giữ dữ liệu đã xác nhận. | 04, 13 | D010-01, Constitution III/IV |
| FR-008 | Giữ nguyên Allocation, Availability và quy trình Apply | AC-010-08 | Digest dữ liệu nguồn lực, quỹ, Allocation và Decision giữ nguyên trong pha Assignment/status. Apply replay giữ kết quả trước đó. | 09, 11, 13 | D010-04, AC-US-04-04/05, AC-US-05-03/04 |
| FR-009 | Làm mới tiến độ và Risk trên Task đã commit | AC-010-09 | PM thấy tiến độ mới đúng Sprint. Hai lượt Risk có snapshot và đầu ra inference truy vết được. Kết quả đã có luôn nêu thời điểm và nút đánh giá lại. | 12, 15 | D010-04, US-01, AC-US-01-02 trong lát cắt hiện hành |
| FR-010 | Giao diện V4 theo vai trò | AC-010-10 | PM Sprint & Task và DEV Công việc của tôi hiển thị loading/empty/error/conflict/success rõ tại 1366×768 và 390 px. | 01, 05, 12, 16 | D010-01/03, US-06/07, V4 |
| FR-011 | Giữ hồi quy và bằng chứng phát hành | AC-010-11 | Toàn bộ 343 ca baseline, ca 010, build/lint, checksum và tài liệu đạt. Có bằng chứng di trú/tranh khóa trên MariaDB và vòng lặp trên Chrome + FastAPI thật. | 04, 08, 09, 12, 13 | Constitution VI–XIII |

## Thực thể chính

- Task là đơn vị công việc của Sprint, có người phụ trách tùy chọn và phiên bản cập nhật. Project là phạm vi PM và Allocation.
- Employee là nhân sự được giao Task. Tài khoản DEV đang hoạt động liên kết Employee cung cấp danh tính và quyền.
- ProjectAllocation là kết quả Apply đã ghi của đúng Project/Employee/tuần. Availability là quỹ tuần do HR duy trì theo 009.
- Risk assessment sử dụng snapshot trạng thái và deadline của Task toàn Project. Tiến độ Sprint sử dụng Task thuộc Sprint đang chọn. [Mô hình dữ liệu](data-model.md).

## Tiêu chí thành công

- SC-001. AT-010-01–16 đạt. Hai DEV được kiểm cô lập, tất cả ca tranh khóa và migration có bằng chứng từ MariaDB thật.
- SC-002. Một lượt Chrome ba vai trò trên cùng Project đi từ HR maintenance đến PM Risk reassessment. Hai response FastAPI được đối chiếu từ Task snapshot tới feature và probability. PM nhìn thấy tiến độ trước/sau và phân biệt hai lần đánh giá.
- SC-003. 343 ca baseline giữ ý nghĩa, ba artifact giữ checksum và các đường đọc/ghi không liên quan vẫn hoạt động. Working tree của Gate 2 chỉ là tài liệu.

## Phạm vi và giả định

P0 cung cấp một assignee, một form phân công, danh sách công việc cá nhân và refresh chủ động. Hoãn lịch sử phân công, nhiều assignee, notification, Kanban, chat, attachment, UI cấp tài khoản, giờ thực tế, Availability nhiều tuần, HR rename/unlink và AI trên dữ liệu thật. Giữ V4, Auth/RBAC, Recommendation/Optimization, What-if, Decision và Apply của 009. Đặc tả này không đóng AC-US-01-01 cho dự báo bàn giao toàn Project. Các lựa chọn kỹ thuật và thay đổi PM PATCH được trình Technical Lead duyệt tại [kế hoạch](plan.md) và [API contract](contracts/task-workflow-api.md).

## Kết quả Gate 3

**GATE 3 PASS — CLOSED-LOOP WORKFLOW COMPLETE.** Technical Lead đã duyệt Gate 2 và người phụ trách xác nhận triển khai. Hoàn tất 18/18 task P0, xác minh 11/11 FR/AC và 16/16 AT, regression 347/347. AC-US-06-02 và AC-US-06-04 đạt trong phạm vi đọc Task được giao và cập nhật `status` theo ma trận đã duyệt. Áp dụng PM PATCH có `expectedRevision` trong tất cả caller và fixture thuộc mốc. [Minh chứng Gate 3](../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

Task Assignment không thay đổi Allocation/Availability. PM chủ động refresh và đánh giá lại Risk theo snapshot, kết quả có thời điểm và chưa có realtime invalidation. Forecast và calibration dùng dữ liệu thật vẫn Post-MVP. Availability nhiều tuần, HR rename/unlink và P1/P2 của audit tiếp tục hoãn. Nhánh local `codex/010-task-assignment-closed-loop` chờ Technical Lead Final Review.

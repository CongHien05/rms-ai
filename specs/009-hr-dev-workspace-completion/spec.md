# Đặc tả Milestone 009 — HR & DEV Workspace Completion

**Gate 2 · 05/12/2026** · Nhánh `codex/009-hr-dev-workspace` · Baseline 008 `61173abff4779f022e507abf5618d7e72c03fb5c`.

Người phụ trách xác nhận D1–D7 trong yêu cầu Gate 2 sau review có điều kiện của Technical Lead. 008 đã merge qua PR #30 và xác minh release. Tree `7a5978d0f60bec8b7212cefa056fe59def74494e` là cây đã đạt 326 ca, build/lint, Chrome và ba checksum AI. Đây là bằng chứng baseline. Các AC và AT của 009 chờ thực thi ở Gate 3. [GitHub merge](https://github.com/CongHien05/rms-ai/commit/61173abff4779f022e507abf5618d7e72c03fb5c) · [Gate 1 Audit](../../chapter-09-ai-technical-documentation/docs/milestone-009-hr-dev-audit.md) · [V4](../008-professional-ui-ux/visual-refinement-v4.md)

## Kịch bản người dùng và kiểm thử

### US-009-01 — HR duy trì dữ liệu nguồn lực (P0)

HR tạo hồ sơ Employee, thêm Skill cần cho RMS-AI, chọn và gắn Skill, rồi khai báo quỹ giờ tuần hiện tại. Bảng hiển thị khai báo, đã phân bổ và còn lại. Sau reload, HR thấy dữ liệu đã lưu. Employee mới có thể được PM cân nhắc khi đủ kỹ năng và giờ theo quy tắc hiện hành. Một tài khoản DEV thử nghiệm đã liên kết từ trước được dùng riêng để kiểm luồng phân bổ cá nhân.

### US-009-02 — PM dùng quỹ giờ mới trong luồng quyết định (P0)

PM phụ trách Project có thể tính lại Recommendation và Optimization sau khi HR lưu. What-if đọc dữ liệu hiện hành. Khi dữ liệu đã thay đổi, PM thấy lỗi theo hợp đồng của bước đang thực hiện. PM có thể chạy lại What-if, ghi ACCEPT và Apply riêng khi đủ điều kiện. Hai thao tác HR và PM cùng Employee/tuần luôn tuân thủ tổng quỹ đã cam kết.

### US-009-03 — DEV xem phân bổ của mình (P0)

DEV đăng nhập, xem quỹ tuần và danh sách dòng đã Apply gồm tên Project, tên Skill, tuần và giờ. Tuần đang xem mặc định là tuần hiện tại. Với tuần có Allocation cũ mà khai báo đã được thay bằng tuần mới, DEV vẫn xem được số giờ đã Apply. Hồ sơ và Kỹ năng tiếp tục hoạt động. Mục Công việc tiếp tục báo thiếu ngữ cảnh Project/Sprint/Task cho đến mốc có nguồn giao việc được duyệt.

### Trường hợp biên

- Giờ 0 khác chưa khai báo. Khai báo bằng tổng đã phân bổ cho kết quả còn lại 0. Mọi lần ghi dưới tổng bị từ chối.
- Request nhắm tuần cũ hoặc tương lai bị từ chối. Ghi tuần mới có thể thay slot đã hết tuần, giữ nguyên Allocation đã ghi. Slot tương lai có sẵn do dữ liệu legacy được giữ lại. Giới hạn một slot được công bố trong UI và hợp đồng.
- Hai HR từ cùng trạng thái khai báo gửi giá trị khác nhau. Một yêu cầu cập nhật thành công và yêu cầu còn lại nhận phản hồi xung đột. So trạng thái đã đọc theo giá trị. Cách xử lý khi mất xác nhận là tải lại trước khi gửi lại.
- Các luồng REJECT, ACCEPT chưa Apply và lỗi Apply không thêm dòng cho DEV. Phiên và role thực quyết định quyền.

## Yêu cầu

### Các quyết định đã khóa

| ID | Trạng thái | Phạm vi được xác nhận |
| --- | --- | --- |
| D1 | APPROVED | Tái sử dụng API tạo Employee, Skill và gắn Skill cho HR. Employee và UserAccount có lifecycle riêng. |
| D2 | CURRENT WEEK ONLY | Chỉ ghi quỹ tuần hiện tại theo `Asia/Ho_Chi_Minh`. Dữ liệu đã qua tuần được đọc theo semantics một slot. |
| D3 | APPROVED | Giờ khai báo tuần tương ứng phải ít nhất bằng tổng giờ đã Apply của Employee. Allocation cũ được bảo toàn. |
| D4 | READ-ONLY | DEV đọc quỹ tuần và Allocation đã Apply của chính mình. |
| D5 | APPROVED WITH CONDITIONS | Tận dụng schema hiện tại nếu giữ được D2/D3. Availability nhiều tuần nằm ngoài 009. |
| D6 | DEFERRED TO 010 | Task Assignment và ngữ cảnh Project/Sprint/Task theo hợp đồng đã duyệt thuộc 010. |
| D7 | CONDITIONAL P1 | Rename Employee, rename Skill và gỡ link được xét sau khi P0 đạt và người phụ trách chốt điều kiện mở P1. |

Hard delete, UI cấp tài khoản và HRM mở rộng được hoãn. Giữ nhận diện V4 và các luồng PM hiện hành. **AC-US-06-02 tiếp tục mở.** AC-US-05-02 được đối chiếu trong lát cắt maintenance 009 sau khi Gate 3 có bằng chứng. [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md)

### FR, AC và test mapping

AT dưới đây là mã trong [ma trận nghiệm thu](plan.md#ma-trận-nghiệm-thu). AC-009 là tiêu chí của milestone, có căn cứ nghiệp vụ ghi ở cột nguồn.

| FR | Yêu cầu | AC | Kết quả quan sát được | AT | Nguồn |
| --- | --- | --- | --- | --- | --- |
| FR-001 | HR tạo Employee | AC-009-01 | HR nhập tên hợp lệ thì có Employee mới sau reload. Tên trống bị từ chối. Số UserAccount không tăng do thao tác này. | AT-009-01, AT-009-03, AT-009-12 | D1, AC-US-05-01/02, AC-US-07-03 |
| FR-002 | HR tạo Skill và gắn Skill | AC-009-02 | Skill hợp lệ được lưu và chọn để gắn. Quan hệ mới xuất hiện sau reload. Link lặp nhận phản hồi xung đột và chỉ có một bản ghi. | AT-009-02, AT-009-03, AT-009-12 | D1, AC-US-05-01/02 |
| FR-003 | HR khai báo và sửa Availability tuần hiện tại | AC-009-03 | Tuần hợp lệ và giờ trong miền được lưu. Giờ 0 hiển thị rõ khác chưa khai báo. Từ chối giờ sai và tuần khác tuần hiện hành. Chuyển tuần giữ Allocation và phản ánh trạng thái của tuần đang chọn. | AT-009-04, AT-009-05 | D2/D5, AC-US-05-02/03 |
| FR-004 | Giữ quỹ và phân bổ nhất quán khi có tranh chấp | AC-009-04 | Cho phép bằng tổng giờ đã cấp. Giá trị dưới tổng và cập nhật dựa trên khai báo đã đổi bị từ chối. Sau lỗi hoặc tranh chấp, không có giờ vượt quỹ, ghi nửa giao dịch hoặc Allocation bị sửa. | AT-009-06, AT-009-07, AT-009-08 | D3/D5, AC-US-04-04/05/06/07 |
| FR-005 | PM dùng dữ liệu HR vừa lưu, giữ freshness và replay | AC-009-05 | Lượt tính mới dùng Skill/link/quỹ đã commit. What-if dùng dữ liệu đọc lại. Khi snapshot lệch, Decision hoặc Apply trả kết quả theo hợp đồng cũ. Replay đã Apply vẫn trả cùng bản ghi. | AT-009-09, AT-009-10, AT-009-13 | AC-US-02-01/02/03, AC-US-03-01/02, AC-US-04-01/02/04/05 |
| FR-006 | DEV đọc phân bổ và quỹ của mình | AC-009-06 | Dòng xuất hiện sau Apply thành công và còn sau reload, gồm đúng tên Project/Skill, tuần, giờ và quỹ cá nhân. Empty rõ ràng khi chưa có Allocation. ACCEPT chưa Apply, REJECT và Apply thất bại không thêm dòng. | AT-009-11, AT-009-12, AT-009-13 | D4/D6, AC-US-06-01/03, AC-US-07-03 |
| FR-007 | Giữ RBAC, quyền Project và phạm vi dữ liệu | AC-009-07 | HR ghi nguồn lực, PM phụ trách quyết định và DEV chỉ xem cá nhân. Phiên/role ngoài phạm vi và định danh Employee tự khai không lấy được dữ liệu. DEV thiếu ngữ cảnh sẽ thấy đúng trạng thái Công việc. | AT-009-12, AT-009-13 | D1/D4/D6, AC-US-05-04, AC-US-06-03/05, AC-US-07-01/02/03 |
| FR-008 | UI V4 báo tải, lỗi, kết quả và giữ đúng dữ liệu | AC-009-08 | Form có validation, pending chống gửi lặp và feedback thành công chỉ sau xác nhận. Lỗi thấp hơn tổng ghi rõ lý do. Lỗi mạng yêu cầu đối chiếu khi kết quả chưa rõ. Reload lấy dữ liệu server. | AT-009-03, AT-009-08, AT-009-11, AT-009-13 | D1/D2/D4, AC-US-05-02/03, AC-US-04-07 |
| FR-009 | Bảo toàn hành vi baseline 008 | AC-009-09 | Các luồng PM/HR/DEV hiện hành và kết quả mô hình giữ hành vi. Hồ sơ nghiệm thu có 326 ca baseline, build, lint, ba checksum và kịch bản xuyên vai trò trên dịch vụ thật. | AT-009-10, AT-009-13 | V4, Constitution VII–XI, D5 |
| FR-010 | Rename và unlink có điều kiện (P1) | AC-009-10 | Nếu được mở, tên được cập nhật theo contract được duyệt. Unlink bị chặn nếu cặp còn Allocation hiện tại/tương lai, giữ lịch sử và không cho Apply dùng link đã gỡ. | AT-009-14 | D7, AC-US-05-02, AC-US-04-04 |

### Thực thể chính

- Employee và UserAccount định danh hồ sơ nguồn lực và danh tính đăng nhập. UserAccount DEV liên kết Employee qua cơ chế của 002.
- Skill và EmployeeSkill mô tả kỹ năng, liên kết có định danh riêng theo cặp.
- Availability là khai báo của một Employee cho một tuần. Capacity theo tuần tổng hợp khai báo và Allocation đã ghi xuyên Project/Skill.
- ProjectAllocation là sự kiện Apply đã commit; PMDecision là quyết định được lưu riêng. [Mô hình dữ liệu](data-model.md)

## Tiêu chí thành công

- Ba thao tác maintenance và một thao tác khai báo quỹ của HR có dữ liệu xác nhận lại sau reload. Hai luồng tính mới của PM dùng thay đổi HR đã lưu.
- Hai thứ tự race HR/Apply, hai HR cùng cập nhật và các lỗi trước/sau commit đều có bằng chứng. Không có ca nghiệm thu nào ghi vượt quỹ hoặc làm sai trạng thái Allocation.
- Hai DEV được chứng minh cách ly nhau. Trước/sau REJECT, ACCEPT và Apply, lịch sử cá nhân khớp dữ liệu đã commit.
- 100% AT thuộc P0 đạt, giữ 326 ca 008, có build/lint, ba checksum và browser E2E trên dịch vụ thật. Không còn Critical/High cản release.

## Giả định và lựa chọn thiết kế

- Chọn miền đầu vào khai báo mới **0–168 giờ, tối đa 2 chữ số thập phân** làm giới hạn kỹ thuật của form tuần. So giờ exact theo 006, dữ liệu legacy vẫn đọc theo semantics cũ. Quy tắc này không định nghĩa hợp đồng giờ làm, năng suất hoặc SLA.
- Slot đã qua tuần có thể được thay bằng khai báo tuần hiện tại sau khi xác nhận tính nhất quán của slot cũ. Không có lịch sử khai báo nhiều tuần. Áp dụng lịch sử thuộc ProjectAllocation và giữ nguyên.
- Thời điểm gán tuần cho thao tác ghi là lần kiểm cuối khi còn giữ khóa ngay trước khi gửi commit. Request đang chờ hoặc còn có thể rollback khi máy chủ sang tuần sẽ bị từ chối theo hợp đồng. [API](contracts/hr-maintenance-api.md) · [Transaction](plan.md#transaction-và-lock-ordering)

## Kết quả Gate 3

**GATE 3 PASS — P0 COMPLETE, P1 DEFERRED.** Người phụ trách duyệt miền 0–168 giờ,
tối đa hai chữ số thập phân, và hoãn rename/unlink để dành thời gian cho 010.
FR-001–FR-009, AC-009-01–AC-009-09 và AT-009-01–AT-009-13 đã đạt trên ứng viên.
FR-010, AC-009-10 và AT-009-14 giữ trạng thái deferred.

AC-US-05-02 đạt trong phạm vi tạo Employee/Skill, gắn Skill và duy trì
Availability tuần hiện tại, có bằng chứng dữ liệu đi vào Recommendation
và Optimization. AC-US-06-02 vẫn mở cho 010. [Minh chứng Gate 3](../../chapter-08-ai-software-testing/README.md#milestone-009--kiểm-chứng-gate-3)

## Phạm vi phát hành

| Yêu cầu | Trạng thái 009 |
| --- | --- |
| AC-US-05-02 | **ĐẠT TRONG PHẠM VI 009**. HR tạo Employee, Skill, gắn Skill và khai báo/cập nhật Availability tuần hiện tại. Recommendation và Optimization đọc dữ liệu mới sau commit. |
| AC-US-06-02 | **OPEN**. DEV đọc quỹ và Allocation đã Apply của mình. Task Assignment và quyền đọc Project/Sprint/Task theo giao việc thuộc 010. |
| AC-US-06-04 | **CHƯA TRIỂN KHAI** quyền ghi của DEV. |
| FR-010, AC-009-10, AT-009-14 | **DEFERRED**. Rename, unlink và phạm vi HR CRUD đầy đủ nằm ngoài release 009. |
| Availability nhiều tuần | **CHƯA HỖ TRỢ**. Khai báo dùng một slot và chỉ ghi tuần hiện tại. Allocation lịch sử giữ nguyên. Khi không còn khai báo của tuần đã chọn, declared/remaining là null. |
| AI thực tế | **POST-MVP**. Huấn luyện hoặc hiệu chỉnh trên dữ liệu thật nằm ngoài 009. Artifact và phạm vi Risk synthetic tiếp tục theo 004. |

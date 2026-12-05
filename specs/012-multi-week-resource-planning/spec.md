# Đặc tả Milestone 012 — Multi-week Resource Planning

**Gate 2 · 06/12/2026 · Chờ Technical Lead review.** Baseline `527a20eb294881a7bf48517cfa0eb9f8783397b1`, release 011. Technical Lead review Gate 1 **APPROVED WITH CONDITIONS**. [D012-01–D012-06](decisions.md) · [Audit Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-012-resource-planning-audit.md).

## Kịch bản người dùng và kiểm thử

### US-012-01 — HR lập kế hoạch và duy trì quỹ giờ (P0)

HR xem bốn tuần từ thứ Hai hiện tại theo giờ Việt Nam và khai báo quỹ cho từng Employee–Week. HR thấy declared, allocated, remaining và trạng thái của từng người, có thể mở tuần lịch sử để đọc. Dashboard nêu rõ tổng, mẫu số và phạm vi. **Kiểm độc lập:** cùng Employee có hai declaration, đổi một tuần giữ nguyên tuần kia, hai form cạnh tranh cùng revision, ngày chuyển tuần và reload.

### US-012-02 — PM lập phương án nguồn lực theo tuần (P0)

PM tạo Recommendation hoặc Optimization cho tuần đã chọn, chạy What-if, ghi ACCEPT/REJECT và Apply theo contract đang có. Tuần gắn với bản ghi trên mọi màn hình. **Kiểm độc lập:** dùng hai tuần có quỹ khác nhau, proof tuần thứ nhất không dùng cho tuần thứ hai, Apply tuần tương lai giữ quỹ tuần hiện tại, Task Assignment giữ điều kiện tuần hiện tại.

### US-012-03 — DEV đối chiếu quỹ giờ và phân bổ cá nhân (P0)

DEV chọn tuần, đọc declared, allocated, remaining và Allocation đã Apply của chính mình. **Kiểm độc lập:** so DEV đúng người và DEV khác, tuần đã có Allocation nhưng thiếu declaration, phân trang và reload/logout/login.

### Trường hợp biên

- `MISSING` giữ allocated exact, declared/remaining null. Declared 0 là dữ liệu thật. Legacy over-allocated vẫn hiển thị và chặn cấp thêm.
- Tuần quá khứ chỉ đọc. Declaration tương lai ngoài bốn tuần giữ và xem được. Một request chờ khóa qua ranh giới tuần chỉ có thể ghi tuần đã chọn nếu tuần đó còn trong horizon.
- Update A→B→A làm cũ form A trước đó. Hai request vào tuần khác nhau có revision và kết quả tuần độc lập. Rollback hoặc mất xác nhận commit phải có cách đối chiếu dữ liệu thật.

## Yêu cầu

### Yêu cầu chức năng và tiêu chí chấp nhận

| FR | Yêu cầu | AC và kết quả quan sát được | AT | Truy vết |
| --- | --- | --- | --- | --- |
| FR-012-01 | Mỗi Employee có declaration riêng cho từng tuần, dùng một nguồn có thẩm quyền. | AC-012-01 · Mỗi cặp có tối đa một row, đúng Employee và thứ Hai; hai tuần độc lập, tuần cũ còn sau rollover/reload. | 01, 04, 17 | D012-02, AC-US-05-02. |
| FR-012-02 | Bảo toàn declaration và dữ liệu 011 khi thay nguồn. | AC-012-02 · Hợp lệ, zero, precision sâu và tuần cũ/tương lai giữ giá trị; các bảng cũ khớp digest. Allocation thiếu declaration tiếp tục có lịch sử và quỹ thiếu. | 01, 02, 19 | D012-03, Constitution III/IV. |
| FR-012-03 | Dừng cutover khi không thể di trú an toàn; rollback có thể kiểm chứng. | AC-012-03 · Dữ liệu lỗi không bị tự chỉnh, trạng thái trước/sau có thể phục hồi. Sau khi có nhiều tuần, down từ chối nếu dữ liệu sẽ mất. | 03, 19 | D012-03, Constitution III/XI. |
| FR-012-04 | HR chỉ tạo hoặc sửa từ tuần Việt Nam hiện tại đến hết ba tuần sau. | AC-012-04 · Hai đầu horizon ghi được với phiên HR; tuần quá khứ, tuần thứ tư sau W0 và caller sai role không ghi được. GET vẫn đọc đúng các tuần ngoài horizon hợp lệ. | 04, 05, 09, 13, 18 | D012-04, AC-US-05-02, AC-US-07-01. |
| FR-012-05 | Tính quỹ exact và giữ bốn trạng thái capacity. | AC-012-05 · Missing có declared/remaining null và allocated thật; declared zero là dữ liệu hợp lệ; giá trị mới trong 0–168, tối đa 2 chữ số thập phân và không giảm dưới tổng Apply. | 02, 05, 06, 14 | D012-02/05, AC-US-05-03. |
| FR-012-06 | Ghi HR chống stale và ABA, giữ trạng thái nhất quán qua lỗi ghi hoặc rollover. | AC-012-06 · Revision scoped theo Employee–Week; hai lần tạo không sinh trùng, no-op giữ revision, lượt A cũ bị từ chối sau A→B→A. Lỗi khóa/rollback/commit chưa rõ được đối chiếu. | 07, 09, 18 | D012-05, Constitution XI. |
| FR-012-07 | HR và Apply cùng dùng quỹ đã commit đúng Employee–Week. | AC-012-07 · Hai thứ tự HR/Apply, tạo row vắng, hai PM và hai tuần không làm vượt quỹ mới hoặc trừ chéo; receipt và replay vẫn đúng. | 08, 09, 12 | D012-05, AC-US-04-04/05/06. |
| FR-012-08 | Resource Planning hiển thị số liệu bốn tuần và trạng thái đọc/ghi của HR. | AC-012-08 · Tổng bốn tuần khớp SQL, gồm Allocation của người thiếu khai báo; tỷ lệ nêu tử/mẫu cùng tập, mẫu 0 có tỷ lệ null. Loading/empty/error/conflict rõ. | 04, 14, 17, 20 | D012-01/05, AC-US-05-02/03. |
| FR-012-09 | Giữ cùng tuần xuyên Recommendation, Optimization một tuần và What-if. | AC-012-09 · Đổi tuần bỏ dữ liệu và response cũ. Proof sai tuần bị chặn. What-if đúng tuần chỉ đọc; hai tuần có capacity riêng. | 10, 11, 15, 17 | D012-01, AC-US-02-01, AC-US-03-01/02/05. |
| FR-012-10 | Decision và Allocation giữ tuần đã lưu và tương thích record cũ hợp lệ. | AC-012-10 · Ghi mới đối chiếu remaining exact sau khóa; Apply tuần quá khứ bị chặn cho lần mới. Future Apply cập nhật đúng tuần, replay giữ ID/receipt sau rollover. | 08, 11, 12, 15, 17 | D012-04/05, AC-US-04-04/05/06/07. |
| FR-012-11 | DEV đọc quỹ và Allocation theo tuần, đúng dữ liệu cá nhân. | AC-012-11 · Scope từ phiên, không cho lấy bằng Employee/Project tùy chọn. Các trang giữ cùng tổng tuần, đã Apply và history đọc đúng sau đăng nhập lại. | 13, 17 | D012-01, US-06, AC-US-07-01/03. |
| FR-012-12 | Giữ Task Assignment và status scope của 010. | AC-012-12 · Allocation tương lai chưa cấp eligibility tuần này. Assignment cũ giữ khi chuyển tuần; chỉ DEV được giao mới cập nhật status theo revision/ma trận cũ. | 16, 19 | D012-01, AC-US-06-02/04, D010-02/04/05. |
| FR-012-13 | Giữ Risk 011 và hồi quy 001–011. | AC-012-13 · Lịch sử/so sánh/xu hướng, dashboard và ownership Risk hoạt động. Chỉ sửa quỹ không đổi Risk snapshot. 357 baseline và ba checksum AI đạt. | 19, 20 | D012-06, AC-US-011-01/02/03. |

### Thực thể chính

- **Employee–Week Availability** lưu khai báo exact và revision độc lập theo tuần.
- **Capacity** chiếu declaration, Allocation đã commit và remaining của đúng Employee–Week. `MISSING` có thể đi cùng Allocation lịch sử.
- **Decision/Allocation** giữ tuần và bằng chứng lịch sử theo 003/006. **Resource Planning** là tổng hợp tập Employee từ các bản ghi có thẩm quyền.

## Tiêu chí thành công

1. HR, PM và DEV hoàn thành kịch bản từ khai báo hai tuần đến Apply tương lai, sau đó thấy cùng bản ghi sau reload/logout/login.
2. Toàn bộ fixture di trú an toàn có giá trị đối chiếu được, gồm `0.301h`, zero và các tuần ngoài horizon. Không ghi một declaration mới cho fixture chỉ có Allocation.
3. Tổng HR theo tuần khớp oracle độc lập và số giờ của tuần hiện tại giữ nguyên khi Apply tương lai. Tranh chấp đã thử không phát sinh over-allocation mới.
4. Giữ quyền/luồng hiện hành và toàn bộ 357 ca baseline, xác minh đủ 20 AT trước nghiệm thu.

## Giả định và giới hạn

- P0 theo D012-01. HR rename/unlink, nghỉ phép, recurring schedule và solver nhiều tuần deferred. 013 thuộc quyết định riêng.
- **PROPOSED UI** giữ App Shell và V4. Các lựa chọn rollout, field projection và mã lỗi là thiết kế chờ Technical Lead review. [Kế hoạch](plan.md) · [Checklist nghiệm thu](checklists/acceptance.md).

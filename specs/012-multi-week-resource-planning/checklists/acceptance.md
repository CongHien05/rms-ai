# Checklist nghiệm thu Gate 3 — Milestone 012

20 ca dự kiến, gồm 17 ca Gate 1 và các nhánh tách riêng cho compatibility, ABA và future Apply. Đánh dấu khi có bằng chứng thật từ ứng viên. Gate 2 chưa chạy các ca 012. [FR/AC](../spec.md) · [Quickstart](../quickstart.md) · [Tasks](../tasks.md).

## A. Schema, migration và exact

- [ ] **AT-012-01** · Migrate clone 011 có Employee hợp lệ ở nhiều mốc tuần. Đối chiếu row/tuple, PK unique/FK/index/ledger và digest các bảng cũ, gồm Risk, Task và Allocation. Chạy seed đúng phiên. **AC-012-01/02.**
- [ ] **AT-012-02** · Dữ liệu 0, `0.301`, precision sâu, >168, quá khứ/tương lai và over-allocated giữ exact. Allocation không có declaration vẫn hiện giờ đã cấp và remaining `null`. So helper 011 và SQL trên clone. **AC-012-02/05.**
- [ ] **AT-012-03** · Preflight half-pair, ngày sai, âm, dữ liệu không round-trip, lỗi DDL/ledger và cutoff race đều fail closed. Restore backup, kiểm dữ liệu gốc. Thử down trước cutover và từ chối down sau single-row delta hoặc nhiều tuần. **AC-012-03.**

## B. HR và concurrency

- [ ] **AT-012-04** · HR tạo W0 và W+1, sửa một tuần, đọc/reload cả hai. Vào tuần quá khứ và tuần tương lai ngoài horizon thấy dữ liệu đã lưu với trạng thái chỉ đọc. Snapshot summary mặc định có đủ W0…W+3. **AC-012-01/04/08.**
- [ ] **AT-012-05** · Kiểm thứ Hai hợp lệ/timezone, W0/W+3 cho ghi, W−1/W+4 từ chối, 0 và 168 hợp lệ, âm/>168/scale>2/số JSON hoặc null bị chặn. Ghi lỗi không thay scope/row. **AC-012-04/05.**
- [ ] **AT-012-06** · Nhiều Allocation trên Project/Skill cùng tuần, `0.1+0.2` đối chiếu chính xác. Giờ bằng floor được phép, thấp hơn không ghi. Thử declaration mới khi tuần đã có Allocation, zero/missing và remaining âm. **AC-012-05.**
- [ ] **AT-012-07** · Hai HR create hoặc update đồng thời, kiểm unique/expected revision và no-op dưới khóa. A→B→A: revision mới làm form A cũ stale. Hai tuần cùng Employee vẫn commit độc lập. **AC-012-06.**
- [ ] **AT-012-08** · Barrier MariaDB ở cả hai thứ tự HR create/Apply, HR giảm/Apply và hai PM cùng Employee–Week. Apply khác tuần không trừ chéo, không có over-allocation mới. Receipt/replay đúng ID, evidence theo tuần. **AC-012-07/10.**
- [ ] **AT-012-09** · Clock thứ Hai VN qua lúc chờ khóa/sau DML, tuần cũ rollback, future thành current vẫn đúng cặp. Lock timeout, deadlock, rollback và lost ACK cho HR/Apply có read/reconcile. Điểm chốt Apply giữ 006. **AC-012-04/06/07.**

## C. PM/DEV và UI

- [ ] **AT-012-10** · Cùng Employee/Skill có quỹ khác nhau ở hai tuần. Recommendation và Optimization khớp quỹ đã commit, solver một tuần. Đổi tuần loại state/proof cũ và response đến muộn. **AC-012-09.**
- [ ] **AT-012-11** · What-if proof tuần khác bị từ chối, đúng tuần chỉ đọc. REJECT/ACCEPT chưa Apply không ghi Allocation. Sửa declaration đúng tuần làm stale Decision/Apply mới khi remaining đổi, sửa tuần khác giữ hợp lệ. **AC-012-09/10.**
- [ ] **AT-012-12** · Apply W+1 trừ đúng tuần, W0 giữ nguyên. Apply mới cho tuần quá khứ bị từ chối, replay đã commit giữ ID, tuần, exact và receipt. Decision/Allocation history giữ tuần đã lưu khi rollover. **AC-012-07/10.**
- [ ] **AT-012-13** · Hai DEV với hai linkage khác nhau, tuần chọn có quỹ đúng, tổng không đổi theo page, missing giữ Allocation. Cấm Employee/Project query giả và mutation HR từ PM/DEV. HR mới chỉ ghi trong horizon. **AC-012-04/11.**
- [ ] **AT-012-14** · Dùng oracle roster bốn tuần gồm zero, missing có Allocation, over-allocation và tổng > miền một `DOUBLE`. Kiểm total allocated thật, tỷ lệ/tử/mẫu cùng tập, mẫu 0 trả null và trang/lọc roster không đổi totals. **AC-012-05/08.**
- [ ] **AT-012-15** · Caller PM/DEV 011 giữ response và miền tuần. UI 012 mặc định W0…W+3, legacy future ngoài cửa sổ đọc được. Decision tuần ngoài cửa sổ còn hợp lệ vẫn xử lý đúng 006, và What-if đúng tuần vẫn kiểm proof. **AC-012-09/10.**
- [ ] **AT-012-16** · Future Apply không tạo eligibility hoặc tự giao Task W0. Qua rollover kiểm Assignment đã có, Account DEV active, scope và status/revision matrix 010. **AC-012-12.**
- [ ] **AT-012-17** · Chrome trên MariaDB/FastAPI thật, HR hai tuần → PM Recommendation/Optimization từng tuần → What-if → ACCEPT → future Apply → HR/DEV kiểm quỹ → W0 nguyên → reload/logout/login. SQL khớp và history đúng tuần. **AC-012-01/08/09/10/11.**
- [ ] **AT-012-18** · UI 011 → Backend 012 đọc được shape cũ, PATCH thiếu revision nhận 428 và không ghi. UI 012 → Backend 011 với thiếu metadata không dò ghi không token. UI 012/Backend 012 có trạng thái conflict, refresh revision và rollover bằng đúng cặp. **AC-012-04/06.**

## D. Hồi quy và bằng chứng

- [ ] **AT-012-19** · Xác minh backup/down của clone và hồi quy runtime 010/011. Giữ baseline data, Assignment/status, Risk blob/hash, freshness khi chỉ sửa quỹ, history/comparison/latest/trend và danh mục PM. FastAPI thật cho Risk và không tự gọi inference khi đọc dashboard. **AC-012-02/03/12/13.**
- [ ] **AT-012-20** · Chạy lại 357 baseline, ca mới, build/lint, ba AI checksum, link/diff và manifest. Chrome 1366×768/390 px kiểm V4, loader, empty, lỗi, conflict, điều hướng và thao tác bàn phím. **AC-012-08/13.**

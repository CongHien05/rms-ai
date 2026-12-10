# Checklist chất lượng đặc tả — ML-Powered Resource Recommendation

**Mục đích** · Rà soát chất lượng yêu cầu trước khi lập kế hoạch.

**Ngày tạo** · 2026-12-10

**Feature** · [Đặc tả 013](../spec.md)

**Nguồn** · Lifecycle `speckit-specify` / `speckit-clarify`, dùng cấu trúc template đã resolve.

**Ý nghĩa** · `[x]` ghi kết quả tự kiểm chất lượng văn bản có căn cứ. Technical Lead quyết định chấp thuận hồ sơ. Các AC triển khai đang chờ nghiệm thu.

## Chất lượng nội dung

- [x] CHK001 · Yêu cầu mô tả kết quả nghiệp vụ; lựa chọn model, API và migration được để ở tài liệu nghiên cứu hoặc gate sau. [Đặc tả](../spec.md) · [Khả thi](../ml-feasibility.md)
- [x] CHK002 · Bài toán nêu ranh giới giữa hỗ trợ theo giờ và giao trọn Task, cùng giá trị cho PM. [Đặc tả](../spec.md#bài-toán-và-mục-tiêu)
- [x] CHK003 · Stakeholder đọc được mục tiêu, quyền quyết định và các trạng thái chính. [Kịch bản](../spec.md#kịch-bản-người-dùng-và-kiểm-thử)
- [x] CHK004 · Có kịch bản, ngoại lệ, yêu cầu, thực thể, tiêu chí thành công và giả định như template yêu cầu. [Đặc tả](../spec.md)

## Độ đầy đủ của yêu cầu

- [x] CHK005 · Phản hồi phê duyệt được ghi theo D013-00…04. Những câu hỏi còn mở có ID TBD, phạm vi, đề xuất và điều kiện cần chốt. [Quyết định](../decisions.md)
- [x] CHK006 · Yêu cầu có quy tắc nghiệm thu cho lát cắt được đề xuất. AC-013-14 loại cùng Project–Week và kiểm đủ quỹ chưa phân bổ, nên không cần dự báo phần giờ trong Allocation cũ cho P0. [D013-05](../decisions.md#d013-05--lát-cắt-capacity-gate-2)
- [ ] CHK007 · Mọi ngưỡng SC-013-04 đã được xác nhận. Gate 2 có cổng Q1–Q6 đề xuất; điều kiện trước training là Technical Lead phê duyệt chúng. [Các cổng đề xuất](../research.md#r03--model-selection-và-tiêu-chí-phát-hành-đề-xuất)
- [x] CHK008 · Tiêu chí thành công dùng kết quả do PM hoặc reviewer quan sát được và độc lập với lựa chọn model hay triển khai. [Tiêu chí thành công](../spec.md#tiêu-chí-thành-công)
- [x] CHK009 · Các kịch bản nêu tác nhân, thao tác, kết quả và dẫn đến AC, gồm cả fallback và dữ liệu thiếu. [Kịch bản](../spec.md#kịch-bản-người-dùng-và-kiểm-thử) · [Yêu cầu](../spec.md#yêu-cầu)
- [x] CHK010 · Có ca biên về giờ một phần, ứng viên rỗng, stale context, rollover, ghi đồng thời, lịch sử thiếu và reopen. [Trường hợp biên](../spec.md#trường-hợp-biên)
- [x] CHK011 · Giới hạn P0 là trọn Task trong tuần hiện tại và demo có điều kiện. Phần mở rộng và gate sau có ranh giới cụ thể. [Phạm vi](../spec.md#giả-định-phạm-vi-và-phụ-thuộc)
- [x] CHK012 · Phụ thuộc 001–012, nguồn feature/nhãn và giới hạn schema audit được ghi nhận. [Data Audit](../data-audit.md) · [Phạm vi](../spec.md#giả-định-phạm-vi-và-phụ-thuộc)

## Mức sẵn sàng của đặc tả

- [x] CHK013 · 14 FR và 4 NFR đều có AC đánh số và nguồn truy vết. Bộ AC mô tả quyền, nghiệp vụ, dữ liệu, XAI, Risk và hồi quy. [Yêu cầu](../spec.md#yêu-cầu)
- [x] CHK014 · Các luồng chính có kịch bản độc lập cho PM xem kết quả, PM thực hiện nghiệp vụ và ghi nhận outcome. [Kịch bản](../spec.md#kịch-bản-người-dùng-và-kiểm-thử)
- [x] CHK015 · Bằng chứng triển khai xác nhận tính năng đạt tiêu chí thành công. Mục này chờ nghiệm thu sau triển khai.
- [x] CHK016 · Yêu cầu về quyền, exact hours, nhãn và provenance có tiêu chí quan sát và lý do nghiệp vụ. Cách thực hiện thuộc gate sau. [Đặc tả](../spec.md#yêu-cầu) · [Constitution 1.0.0](../../../.specify/memory/constitution.md)

## Ghi chú

- Gate 1 đạt **13/16**. Gate 2 rà lại đạt **14/16** khi đưa D013-05 vào thiết kế. CHK007 còn chờ duyệt ngưỡng, CHK015 chờ nghiệm thu. Retention và quyền export thật chưa được phê duyệt. [Quyết định](../decisions.md) · [Review thiết kế](design.md)
- Regression đã chạy trên `f46e9d6dfa068cdda6ea9ed032b27fc817308303`, đạt **368 PASS, 0 FAIL, 0 SKIP** gồm Frontend 75, Backend unit 223, Backend HTTP E2E với test fixtures 55 và AI Service 15. Lệnh lần chạy trước lần lượt là `npm.cmd test`, `npm.cmd test -- --cache=false`, `npm.cmd run test:e2e -- --cache=false` và `.\.venv\Scripts\python.exe -B -m unittest -q` trong thư mục tương ứng. Windows/PowerShell, Node 24.14.1, npm 11.11.0 và Python 3.12.9.
- Git xác minh baseline `4cd3f96fd330935644e86a08b264a7a5288b26db` chỉ thêm commit sửa README. Kết quả 368 ca được tái sử dụng trên cơ sở mã nguồn và test tương đương. Lượt hoàn tất hồ sơ chưa chạy lại test trên SHA mới. Node 24.14.1 thấp hơn yêu cầu 24.15.0 của README cho demo; runtime acceptance cần môi trường phù hợp.
- Gate 1 dùng schema/source audit và bằng chứng hồi quy trên baseline cũ. Nghiệm thu 013, DB trực tiếp, browser runtime, training và model metrics chưa được thực hiện.

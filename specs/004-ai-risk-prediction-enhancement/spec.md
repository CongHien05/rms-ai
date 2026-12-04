# Đặc tả AI Risk Prediction Enhancement 004

**Baseline** `7ddfb09abe7f0f242255a61a6ef12a3647bf2e18` trên `main` · **Ngày** 2026-12-04 · **Nhánh** `codex/004-ai-risk-prediction-enhancement` · **Trạng thái** FINAL REVIEW PASS — RELEASE READY, chờ duyệt thao tác release. [Bằng chứng](../../chapter-08-ai-software-testing/README.md#final-review-ai-risk-prediction-enhancement-004-2026-12-04).

Technical Lead đã kết luận Dataset Feasibility **PASS**, huấn luyện thật **NO-GO**, hướng MVP synthetic **GO WITH CONDITIONS**. Việc tìm nguồn mới dừng trong phạm vi kỳ thi. [Decision Gate](../../chapter-05-ai-for-software-design-architecture/docs/milestone-004-final-dataset-decision-gate.md) · [Quyết định nguồn US-01](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-ai-risk-prediction-enhancement-004-2026-12-04)

## Quyết định phê duyệt

Technical Lead review Gate 2 **PASS**. Người phụ trách duyệt D1–D3 (**APPROVED**) và Synthetic MVP (**GO**). D4 **CONDITIONAL APPROVAL**, chỉ được bắt đầu sau khi Phase A đạt toàn bộ điều kiện nghiệm thu và đánh giá lại tiến độ. Nếu D4 phát sinh thay đổi lớn, blocker hoặc đe dọa deadline, ghi **DEFERRED** và bàn giao MVP.

| ID | Phạm vi và điều kiện |
| --- | --- |
| D1 | Giữ `synthetic-logreg-v1`, ba artifact và target có ít nhất một Task mở tại D, có hạn trong D+1…D+7, chưa `DONE` vào cuối ngày hạn. Gắn **PROPOSED DEMO** và nguồn dữ liệu giả lập. Mục tiêu trễ bàn giao Project và AC-US-01-01 vẫn chưa được nghiệm thu đầy đủ. Không retrain, đổi trọng số, model version hoặc target. |
| D2 | Dùng roster Task hiện hành của đúng Project lúc PM yêu cầu, ngày D theo `Asia/Ho_Chi_Minh` từ lượt đọc của Backend. Dữ liệu huấn luyện synthetic dùng snapshot cuối ngày. `DONE` bị loại và D+1/D+7 tính cả hai đầu. Task mở thiếu hạn ưu tiên `missing_deadlines`; tiếp theo là `no_tasks_due_in_window` nếu cửa sổ rỗng; còn lại `scored`. Hai trạng thái đầu có `probability` và `modelVersion` bằng `null`. Dùng giá trị hiện hành, chưa có lịch sử deadline, reopen hoặc cancellation để hồi cứu. |
| D3 | Khóa ba SHA-256, tái lập inference và metric synthetic, đối chiếu FastAPI–NestJS–UI, chạy ca lỗi/thử lại, quyền và chỉ đọc trên MySQL/MariaDB dev hoặc clone với FastAPI thật. Chạy hồi quy 001/002/003/005/006. Duyệt test và checklist trước triển khai. |
| D4 · CONDITIONAL APPROVAL | Giải thích cục bộ bằng tích có dấu của feature và hệ số của cùng lần inference. Giữ ngữ nghĩa, UI và contract đã review. Có thể hoãn độc lập. [Bằng chứng D4](research.md) · [Contract đề xuất](contracts/risk-assessment-api.md) |

## Kịch bản và kiểm thử

### US1 — PM đọc và tái lập kết quả demo (P1)

PM muốn biết ước lượng trễ hạn Task đang mở của Project được giao để đánh giá tín hiệu với đúng phạm vi dữ liệu. Kiểm độc lập bằng Project dev hoặc clone có Task ở biên cửa sổ, thiếu hạn và cửa sổ rỗng, rồi gây gián đoạn AI Service và phục hồi.

| AC | Given / When / Then | Công việc và nguồn |
| --- | --- | --- |
| AC-004-01 | Có phiên PM hợp lệ và Project chấm được. Khi PM đánh giá, panel cho biết **PROPOSED DEMO**, huấn luyện bằng dữ liệu giả lập, ý nghĩa Task mở đến hạn D+1…D+7 và giới hạn với bàn giao Project; hiện xác suất, ngày đánh giá và model version của lượt hiện hành. | Điều chỉnh nội dung panel và tài liệu. US-01, AC-US-01-01 một phần. |
| AC-004-02 | Dịch vụ lỗi hoặc model không khả dụng. Khi PM đánh giá, panel báo chưa có kết quả và có nút thử lại. Khi dịch vụ hồi phục và PM thử lại, UI hiển thị kết quả của lượt mới. Tài liệu và thông báo cho vận hành hướng dẫn khôi phục artifact đã kiểm checksum. | Điều chỉnh hướng dẫn khôi phục FastAPI và tài liệu. UI lỗi/retry là hồi quy. AC-US-01-02/04, TBD-07. |
| AC-004-03 | Có Task với hạn D/D+1/D+7/D+8, `DONE` hoặc hạn null. Khi chạy trên đúng snapshot, chỉ Task mở ở D+1…D+7 đủ điều kiện. Task mở thiếu hạn chặn cả lượt; cửa sổ rỗng có thông báo riêng; hai trạng thái đều không hiện phần trăm. | Hồi quy D2, AC-US-01-04. |
| AC-004-04 | Có hai Project và các vai trò/phiên khác nhau. Khi gọi Risk, server chỉ cho PM chủ Project có phiên và Origin hợp lệ đọc đúng Project. Ca bị chặn không gọi AI. Ca thành công, lỗi, retry và chuyển Project không ghi thay đổi Task, Project hoặc Allocation. | Hồi quy 002 và tính chỉ đọc. US-07, AC-US-07-01, Constitution XI. |
| AC-004-05 | Có ba artifact đã khóa và tập synthetic cùng seed/split. Khi chạy kiểm thử bằng suy luận, kết quả ba lớp khớp cùng snapshot, metric holdout khớp artifact, ba SHA-256 khớp, các suite 001/002/003/005/006 đạt. | Nghiệm thu D3. Bao gồm test tích hợp và browser thật. |

### US2 — PM xem yếu tố ảnh hưởng đến điểm mô hình (P2, có điều kiện D4)

PM muốn hiểu yếu tố nào làm điểm mô hình cao hơn hoặc thấp hơn trên lần đánh giá đang xem. Kiểm độc lập trên ca `scored` có đóng góp dương, âm và bằng 0, rồi lặp với trạng thái không chấm điểm và với phản hồi cũ thiếu giải thích.

| AC | Given / When / Then | Công việc và nguồn |
| --- | --- | --- |
| AC-004-06 | Có ca `scored` từ model đã lưu. Khi trả giải thích, từng đóng góp bằng hệ số nhân giá trị feature của chính lượt đó. Tổng có dấu cộng intercept cho đúng logit, áp sigmoid cho đúng xác suất. Có đủ năm feature theo đúng thứ tự trong artifact, kể cả đóng góp bằng 0. | Hành vi bổ sung khi D4 được duyệt. US-01 và thành phần giải thích của AC-US-01-01 ở phạm vi Task demo. |
| AC-004-07 | Có giải thích hợp lệ. Khi xem panel, PM đọc được nhãn tiếng Việt, giá trị đầu vào và chiều tăng/giảm điểm mô hình, kèm giới hạn dữ liệu giả lập. Bỏ yếu tố bằng 0 khỏi phần tóm tắt và diễn giải như tác động lên điểm mô hình. | Hành vi bổ sung khi D4 được duyệt. TBD-02. |
| AC-004-08 | Có kết quả không chấm điểm, phản hồi phiên bản cũ hoặc phần giải thích không hợp lệ kèm điểm hợp lệ. Khi hiển thị, panel bỏ khối giải thích. Điểm hợp lệ và thông báo cũ vẫn sử dụng được. Dữ liệu chính sai hợp đồng vẫn đi qua nhánh lỗi hiện hành. | Tương thích và phục hồi khi D4 được duyệt. AC-US-01-02/04. |

### Ca biên

- Task thiếu hạn đã `DONE` được bỏ qua. Project rỗng, toàn `DONE` hoặc chỉ có Task mở ngoài cửa sổ trả `no_tasks_due_in_window` nếu không có Task mở thiếu hạn.
- Backend dùng ngày Việt Nam tại lượt đọc. Chuyển ngày lúc 17:00 UTC. Yêu cầu đánh giá mới đọc dữ liệu mới. Không giả định replay trạng thái lịch sử hoặc khóa dữ liệu toàn Project tại lúc trình duyệt bắt đầu gửi request.
- Sai `projectId`, lỗi định dạng, timeout và dịch vụ không kết nối được đi qua luồng lỗi. Khi đổi Project, kết quả cũ không xuất hiện trên Project mới.

## Yêu cầu

| FR | Yêu cầu mới đề xuất cho 004 | Acceptance Criteria | Kiểm thử |
| --- | --- | --- | --- |
| FR-001 | Làm rõ ý nghĩa, thời điểm và giới hạn của kết quả Task 7 ngày tại panel Risk và tài liệu demo. | AC-004-01 | AT-01, AT-05 |
| FR-002 | Khi model thiếu hoặc hỏng, hướng dẫn người vận hành khôi phục artifact cố định đã kiểm checksum. Hướng dẫn PM thử lại qua hành vi hiện có. | AC-004-02 | AT-06, AT-07, AT-10 |
| FR-003 · D4 | Cung cấp giải thích theo đúng phép tính của mô hình và tóm tắt có dấu bằng tiếng Việt khi chấm được, với khả năng đọc kết quả cơ bản qua các phiên bản tương thích. | AC-004-06, AC-004-07, AC-004-08 | AT-12, AT-13, AT-14 |

AC-004-03/04/05 là tiêu chí bảo toàn và nghiệm thu D2/D3. Chúng không đặt thêm chức năng cho Risk, Auth hoặc Allocation. Ma trận đầy đủ gồm lớp chạy và bằng chứng tại [kế hoạch](plan.md#ma-trận-fr-acceptance-criteria-và-kiểm-thử).

### Dữ liệu nghiệp vụ

- Snapshot Risk gồm Project, ngày đánh giá và roster Task hiện hành với trạng thái, hạn. Kết quả là dữ liệu trả về theo lượt, có thể có phần giải thích D4 từ các feature tổng hợp. [Mô hình dữ liệu](data-model.md)

## Tiêu chí thành công

- **SC-001** Tất cả ca scored, dữ liệu thiếu, cửa sổ rỗng, lỗi và hồi phục trong checklist có kết quả phù hợp ở từng lớp và trên browser runtime.
- **SC-002** Ba checksum, xác suất mẫu, ma trận nhầm lẫn và metric synthetic khớp nguồn đã lưu. Không có thay đổi dữ liệu nghiệp vụ từ lượt đánh giá. Các hồi quy bắt buộc đều đạt.
- **SC-003 · D4** Tất cả ca giải thích có đóng góp khớp trọng số và đúng xác suất. Các ca không có giải thích tiếp tục cho kết quả cơ bản đúng hợp đồng.

## Hiện trạng, giả định và Post-MVP

**Đã có.** Inference synthetic, các cửa sổ và trạng thái nêu tại D2, cổng quyền PM, kiểm phản hồi ở Risk Client, lỗi và retry ở panel. Mô hình tổng hợp theo Project. **Cần sửa sau duyệt.** Nhãn phạm vi/thời điểm, tài liệu vận hành và hướng dẫn khôi phục model; chỉ triển khai phần giải thích khi D4 được duyệt.

**Giả định.** Môi trường dev hoặc clone có fixture, nhiều role và cấu hình Risk hợp lệ trước nghiệm thu. Phần review sử dụng baseline hiện tại; đánh giá trên dữ liệu thật và calibration chưa có bằng chứng.

**Post-MVP.** Thu thập lịch sử, dự báo thực, dự báo bàn giao, giải thích nhân quả, ngưỡng mức rủi ro, lưu kết quả và độ mới tự động. Chức năng tối ưu, What-if, quyết định PM và Apply nằm ngoài phạm vi chỉnh sửa. [Yêu cầu gốc](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md#ac-us-01--xem-và-hiểu-rủi-ro-bàn-giao-dự-án)

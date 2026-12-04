# Checklist nghiệm thu và review Gate 2 — 004

**Ngày** 2026-12-04 · [Spec](../spec.md) · [Ma trận test](../plan.md#ma-trận-fr-acceptance-criteria-và-kiểm-thử)

## Review yêu cầu và quyết định

- [x] CHK001 D1 phân biệt rõ Task overdue và Project delivery delay, giới hạn bằng chứng của AC-US-01-01 và artifact cần giữ.
- [x] CHK002 D2 xác định nguồn D, thứ tự trạng thái, split nghĩa runtime/training và giới hạn lịch sử.
- [x] CHK003 D3 quy định đủ lớp thực thi, kiểm quyền, bất biến DB, các ca lỗi và đủ hồi quy.
- [x] CHK004 D4 được duyệt có điều kiện. Mở sau khi Phase A đạt hết điều kiện và kiểm tra thời gian còn lại.
- [x] CHK005 Người phụ trách duyệt spec và kết quả review plan/tasks trước khi mở triển khai.

## Nghiệm thu sau khi triển khai

Môi trường, số ca và bằng chứng runtime của từng Phase ghi tại [Chapter 8](../../../chapter-08-ai-software-testing/README.md#kiểm-chứng-gate-3-ai-risk-prediction-enhancement-004-2026-12-04). Bằng chứng số học Gate 2 và test baseline được ghi riêng với kết quả Gate 3.

- [x] CHK006 AT-01: `scored` khớp FastAPI–NestJS–browser, có giới hạn dữ liệu và đúng Project.
- [x] CHK007 AT-02–05: D/D+1/D+7/D+8, DONE, thiếu hạn ưu tiên, cửa sổ rỗng và ngày Việt Nam đạt.
- [x] CHK008 AT-06–07: dịch vụ không có, core sai, timeout, cảnh báo, thử lại và phục hồi có bằng chứng phân lớp.
- [x] CHK009 AT-08: auth, role, ownership, Origin, ID và service token được kiểm theo contract.
- [x] CHK010 AT-09: so DB trước/sau, có bằng chứng không ghi Task, Project hoặc Allocation.
- [x] CHK011 AT-10: ba checksum và điểm/metric đối chứng khớp artifact cố định.
- [x] CHK012 AT-11: hồi quy đủ 001/002/003/005/006, build/lint phần có sửa, runtime browser trên DB dev/clone và FastAPI thật.
- [x] CHK013 AT-12–14: giữ probability, tích có dấu đúng, xử lý 0, tiếng Việt, trường chỉ có ở `scored` và fallback phiên bản.

Final Review xác minh lại CHK006–013 bằng 311 test tự động và lượt chạy
Chrome, NestJS, MariaDB và FastAPI. Bổ sung hồi quy Frontend cho AT-13/14
và ca 10.000 Task cho đối chiếu logit giữa Python và JavaScript.
[Ma trận và bằng chứng](../../../chapter-08-ai-software-testing/README.md#final-review-ai-risk-prediction-enhancement-004-2026-12-04).

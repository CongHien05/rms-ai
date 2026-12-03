# 005 — Quyết định đã phê duyệt và Gate 2 Review

Phê duyệt ngày 2026-12-03 theo yêu cầu *Clarification Approval & Gate 2*.
[Quyết định nguồn](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-resource-allocation-optimization-005-2026-12-03).

| Mã | Trạng thái | Hệ quả thiết kế |
| --- | --- | --- |
| Q01-A | APPROVED | Một Project do PM phụ trách, một tuần, nhiều Skill, quỹ chung D1. |
| Q02-B | APPROVED | Mỗi Skill chia giờ cho nhiều Employee. Một gợi ý đi một vòng What-if → ACCEPT → Apply. |
| Q03-A | APPROVED | Tối thiểu hóa tổng giờ thiếu, tương đương tối đa hóa tổng giờ đáp ứng. |
| Q04-A | APPROVED | Skill đúng, một dòng mỗi Skill, tuần hiện tại/tương lai, số giờ exact trong quỹ và nhu cầu. |
| Q05-A | APPROVED | Giờ đáp ứng/thiếu và phân biệt rỗng, thiếu dữ liệu, hết giờ, quỹ âm, lỗi. |
| Q06-A | APPROVED | Các giờ có cùng trọng số. |
| Q07-A | APPROVED | Cùng đầu vào chuẩn hóa cho cùng lời giải. Phân xử đồng hạng theo Skill, tên, Employee ID, giữ giá trị mục tiêu. |
| Q08-A | APPROVED | Giải thích số giờ, căn cứ chọn và mức bảo đảm tối ưu của tổng giờ. |
| Q09-A | APPROVED | Dừng solver sau 2 giây, giữ đầu vào, retry hoặc mở Recommendation từng nhu cầu. |
| Q10-A | APPROVED | Sau Apply đã xác nhận, giữ lịch sử và đánh dấu phương án cần tính lại, PM xác nhận phần còn cần. |
| Q11-A | APPROVED | Chỉ dữ liệu ứng viên tối thiểu/quỹ tổng hợp trong Project của PM, giữ quyền 002/006. |
| Q12-A | APPROVED | Khóa fixture, seed và tiêu chí nghiệm thu trước implementation. |

## Căn cứ lựa chọn

Q02-B coi nhu cầu là số giờ hỗ trợ chia được. Vì mỗi Employee dùng một quỹ,
bài toán đủ điều kiện dùng Maximum Flow. Hướng chính trình review là Dinic
TypeScript và BigInt, có pha phân xử tie riêng. Bảo đảm tối ưu giới hạn ở
tổng giờ trên snapshot. Recommendation hiện hành và greedy ít ứng viên
là đối chứng; không dùng xác suất synthetic trong hàm mục tiêu.
[Nghiên cứu](research.md) · [Benchmark](benchmark.md).

Trước approval, ba ca nhỏ nguyên giờ được kiểm bằng liệt kê. Ở phản ví dụ,
hai baseline giới hạn một người đạt 6 giờ, nghiệm một người đạt 9 giờ,
nghiệm chia được đạt 10 giờ. Sau Q02-B, quy tắc đối chứng đã mở rộng cho
cùng mô hình chia giờ, cùng ca cho 8 giờ đối chứng và 10 giờ tối ưu.
Đây là kết quả fixture, chưa phải số đo solver hoặc API.

## Sau Apply

001 đọc snapshot mới cho từng gợi ý. 003 lưu lựa chọn, 006 ghi phân bổ
riêng. Với quỹ 8 giờ và hai gợi ý 5/3 cùng Employee, Apply 5 làm snapshot
8 của dòng kia hết hiệu lực dù 3 giờ vẫn đủ. Giữ stale/replay và lịch sử.
Chỉ trừ nhu cầu khi đã đối chiếu `APPLIED` và chỉ một lần theo allocation
ID. Nếu chưa rõ commit, giữ số giờ đến khi 006 đối chiếu.
[API và reconciliation](contracts/resource-optimization-api.md#sau-decision-và-apply).

## Điều kiện Gate 2 đã duyệt

- **TBD-005-01 · APPROVED.** 32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Hạn solver 2.000 ms, p95 solver ≤500 ms và p95 HTTP ≤1.500 ms.
- **TBD-005-02 · APPROVED.** Giữ giờ exact ở 005 và chặn What-if nếu giờ cần hoặc giờ gợi ý không round-trip nguyên vẹn qua 001. Hiện lý do và mở luồng Recommendation/What-if hiện hành.

[Đặc tả](spec.md) · [Kế hoạch](plan.md) · [Tác vụ](tasks.md).

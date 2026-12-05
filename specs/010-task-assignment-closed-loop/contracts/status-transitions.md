# Ma trận chuyển trạng thái Task — Milestone 010

Gate 2 · [D010-03](../../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-task-assignment-cho-milestone-010-2026-12-05) · [API và lỗi](task-workflow-api.md).

| Từ / Đến | `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE` |
| --- | --- | --- | --- | --- |
| `TODO` | No-op | Cho phép | Cho phép | Từ chối |
| `IN_PROGRESS` | Cho phép | No-op | Cho phép | Cho phép |
| `BLOCKED` | Cho phép | Cho phép | No-op | Từ chối |
| `DONE` | Từ chối | Từ chối | Từ chối | No-op |

Ma trận áp dụng cho DEV hiện đang được giao Task. Sau khóa, kiểm slot assignee, account/Employee link, phiên và revision. No-op trả `200` chỉ khi các điều kiện còn đúng, không đổi revision. Nếu request cũ đã mất quyền thì `404`, nếu vẫn có quyền nhưng revision cũ thì `409`, kể cả status giống giá trị hiện tại. Payload status ngoài enum hoặc thêm trường bị từ chối trước khi ghi.

PM chủ Project tiếp tục chuyển trạng thái theo hợp đồng PM hiện hành, bao gồm reopen DONE. PM PATCH vẫn cần revision. Đổi/bỏ người phụ trách trên Task DONE phải thực hiện sau khi PM đã chủ động đưa Task về trạng thái chưa DONE. `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` giữ nguyên giá trị dùng cho Risk. Ma trận chỉ thêm kiểm soát thay đổi nguồn trạng thái từ DEV.

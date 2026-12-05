# Checklist chất lượng đặc tả — Milestone 010

**Đối chiếu Gate 2 · 05/12/2026.** Dấu hoàn thành xác nhận câu chữ và độ phủ của hồ sơ. [Spec](../spec.md) · [Plan](../plan.md) · [AT chờ chạy](acceptance.md).

## Nghiệp vụ và phạm vi

- [x] CHK001 Mỗi story xác định vai trò, hành động và kết quả có thể quan sát. Phần kỹ thuật có hợp đồng riêng. [Spec](../spec.md).
- [x] CHK002 Xác định rõ quyền đọc/ghi DEV, ownership PM, một assignee và DONE. Nêu giới hạn đối với Skill, Allocation và quyết định AI. [Spec](../spec.md) · [Ma trận](../contracts/status-transitions.md).
- [x] CHK003 Quy tắc tuần/chờ khóa, dữ liệu legacy, người nhận thiếu/disabled và giữ Assignment cũ có hành vi cụ thể. [Plan](../plan.md) · [Data model](../data-model.md).

## Tính nhất quán và khả năng kiểm chứng

- [x] CHK004 AC có kết quả quan sát được, 11 FR có nguồn và AT. Mọi AT có task và lớp bằng chứng. [FR/AC](../spec.md#yêu-cầu-và-truy-vết) · [Tasks](../tasks.md).
- [x] CHK005 PM PATCH có caller migration, validation và cách xác nhận lại. Revision, no-op, replay và rollback được chỉ rõ. [API](../contracts/task-workflow-api.md) · [Rollout](../plan.md#tương-thích-pm-task-api-và-rollout).
- [x] CHK006 Migration và concurrency yêu cầu MariaDB thật. Vòng lặp có fast feedback UI, hai snapshot và inference thật với fixture synthetic. [AT](acceptance.md) · [Quickstart](../quickstart.md).
- [x] CHK007 Giữ ranh giới Result Risk theo thời điểm, model và checksum. Quyết định người phụ trách được truy về Decision Log, AC nguồn chờ nghiệm thu theo Gate 3. [Spec](../spec.md) · [Risk](../plan.md#giao-diện-v4-và-vòng-lặp-risk).

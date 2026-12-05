# Kế hoạch triển khai — Milestone 012

**Gate 2 · 06/12/2026.** P0 theo [D012-01–D012-06](decisions.md) và [spec](spec.md). Baseline release 011 `527a20eb294881a7bf48517cfa0eb9f8783397b1`. Mã nằm ở NestJS/TypeORM/MariaDB và React/TypeScript V4, tái dùng exact arithmetic, API, module và runtime harness. FastAPI dùng để nghiệm thu hồi quy Risk hiện hành. Không cần dependency mới.

## Lát cắt và mốc kiểm chứng

| Lát cắt | Phạm vi và mốc kiểm |
| --- | --- |
| A · Schema và migration | `backend/src/database/`, `backend/src/employees/`, các seed và clone harness. Schema mới, preflight, staged backfill, parity, recovery và guarded down. Mốc kiểm là clone 011 có digest legacy khớp và đọc được 0.301h sau migrate. [Migration](migration.md). |
| B · HR maintenance và capacity service | Đổi nguồn `RemainingAvailabilityService` sang bảng mới, truyền transaction manager. HR GET/PATCH/summary dùng cùng semantics. Mốc kiểm là hai tuần độc lập, ABA bị chặn và tổng exact trước/sau reload. [API HR](contracts/hr-availability-api.md). |
| C · PM/DEV integration và Resource Planning UI | Dùng `weekStart` qua workflow hiện có, tuần V4, dùng lại DEV API. Mốc kiểm là future Apply và dashboard khớp SQL, tuần hiện tại giữ số giờ cũ. [PM/DEV](contracts/pm-dev-compatibility.md) · [Dashboard](contracts/resource-planning-dashboard.md). |
| D · Concurrency, Browser E2E và regression | Chạy race thật, kiểm migration/rollback, full browser ba vai trò và regression 010/011. Mốc kiểm là đủ 20 AT, 357 baseline, ba checksum và bằng chứng ứng viên. [Quickstart](quickstart.md). |

## Constitution Check

- I–IV. D012 ghi điều kiện đã xác nhận và khác biệt với audit. Hồ sơ có FR/AC/AT. Đề xuất thay hợp đồng ghi HR được nêu cùng caller, trình tự rollout và lỗi phục hồi.
- V–VIII. Dùng TypeORM/MariaDB, helper thời gian/exact, UI V4 và runtime harness sẵn có. Giữ assertion exact/capacity, lock/idempotency, mismatch và sandbox clone. Không ghi PASS cho AT chỉ từ review tài liệu.
- IX–XI. Tổng hợp lấy từ dữ liệu nghiệp vụ. What-if giữ tính chỉ đọc, ACCEPT và Apply tách riêng. Auth/RBAC lấy scope từ phiên. Branch fixture synthetic và dữ liệu clone chỉ dùng test, giữ Risk 011 và artifact 004.
- XII–XIV. Bàn giao Gate 2 qua Chapter 9 và tiến độ, phân biệt test vừa chạy với ca dự kiến. Gate 3 chờ phép riêng. [Constitution](../../.specify/memory/constitution.md) · [AGENTS](../../AGENTS.md).

## Transaction và lock ordering

1. HR `READ COMMITTED`: Account share lock → Employee write lock → đọc declaration và tổng đã Apply của cặp tuần bằng cùng manager → so `expectedRevision` và expected exact → so floor → ghi row. Khóa Employee có sẵn cả khi row tuần chưa tồn tại. Unique Employee–Week chặn duplicate cuối cùng. Dùng thứ tự này cho mọi writer quỹ gồm fixture chạy cùng nghiệp vụ; seed khi tạo schema trống không chạy đồng thời với live writes.
2. Decision/Apply giữ Account → Project → Employee → EmployeeSkill theo 003/006 và đọc declaration/tổng Allocation sau khóa. Apply ghi Allocation và `APPLIED` cùng giao dịch. Replay đã commit đi trước eligibility/freshness, giữ quy tắc unique và xuất receipt. Các giao dịch của hai tuần có thể chờ cùng khóa Employee hoặc Project nhưng luôn đọc/ghi đúng cặp.
3. Chuỗi 010 Account → Session → Project → Sprint → Task giữ nguyên. Assignment đọc Allocation đã commit của tuần hiện tại qua Project, không khóa child declaration. Risk 011 giữ capture, inference ngoài transaction ghi và transaction Account → Session → Project. Các read HR/DEV/Optimization thường dùng `REPEATABLE READ`; giữ Recommendation/What-if chỉ đọc và kiểm lại lúc Decision/Apply.
4. HR kiểm tuần VN lúc nhận, sau khóa và ngay trước commit. Nếu tuần mục tiêu thành quá khứ thì 409/rollback khi còn trước commit; tuần tương lai vừa thành hiện tại có thể ghi đúng tuần cũ nếu token/giới hạn vẫn thỏa. Apply giữ mốc `appliedAt` 006, không thêm điều kiện mới trước commit trong P0. Khi commit đã gửi, đối chiếu xác nhận thay vì tự báo thất bại theo giờ.

| Ca tranh chấp | Kỳ vọng |
| --- | --- |
| Hai HR cùng tuần | Cùng precondition, nhiều nhất một mutation. Nếu row vắng, một create rồi đối thủ nhận stale. Sau A→B→A, form có revision cũ bị từ chối dù giờ trùng. |
| Hai HR khác tuần | Tuần tự qua Employee nếu trùng người, revision và giờ hai cặp độc lập. |
| HR tạo/giảm đồng thời Apply | Nếu Apply vào trước khi có declaration, fail theo contract 006. Nếu HR đã commit, PM đọc quỹ mới và kiểm exact. Nếu Apply thắng khi đã có quỹ, HR phải dùng tổng đã commit, không hạ dưới đó. |
| Hai PM cùng tuần/khác tuần | Cùng Employee–Week chia một tổng xuyên Project/Skill, request sau thấy dữ liệu commit. Khác tuần không trừ chéo. Giữ replay idempotent cho cùng Decision kể cả rollover. |
| Deadlock, lock timeout, rollback/lost ACK | Không để row dở hoặc Allocation vượt quỹ mới. Trả lỗi theo hợp đồng và đối chiếu authoritative GET/reconcile trước khi người dùng xác nhận thao tác lại. |

[Writer 009](../../backend/src/employees/availability-update.service.ts) · [Apply 006](../../backend/src/projects/allocations/project-allocations.service.ts) · [Task writer 010](../../backend/src/tasks/task-writer.service.ts) · [Risk 011](../../backend/src/projects/project-risk.service.ts).

## Compatibility và rollout

- Trước cutover, snapshot và backup slot gốc, thử preflight trên clone. Tạm dừng ghi quỹ/Apply/Decision mới và CLI liên quan, backfill cuối và kiểm parity. Đưa toàn bộ backend sang nguồn mới trước khi mở write. Chuyển cùng UI HR để precondition bắt buộc hoạt động. Caller 011 thiếu revision nhận 428, UI 012 gặp backend 011 chỉ mời đọc theo khả năng và giữ ghi 012 không khả dụng. [Migration](migration.md) · [Hợp đồng HR](contracts/hr-availability-api.md).
- Giữ PM/DEV contract và proof `remaining-v1`. Migration giữ các declaration cũ ngoài horizon, nên API hiện có vẫn đọc và xử lý record hợp lệ theo contract cũ. Bỏ các projection slot nội bộ chỉ dùng lấy danh tính/Skill, giữ projection legacy API chỉ đọc từ nguồn mới. Kiểm mọi seed/fixture trực tiếp đọc/ghi cột cũ. [PM/DEV](contracts/pm-dev-compatibility.md).
- Khả năng rollback phụ thuộc cặp dữ liệu 011 ↔ 012 và manifest. Sau khi có dữ liệu mới, dừng rollback không biểu diễn được, giữ bảng có thẩm quyền và phương án phục hồi rõ. Diễn tập restart, backup/restore và guarded down trước nghiệm thu. [Backup và rollback](migration.md#backup-rollback-và-fail-closed).

## Ước lượng P0 sau Gate 2

| Lát cắt | Ngày công |
| --- | ---: |
| A · Schema, migration, fixture và phục hồi | 2–3 |
| B · Capacity, HR API và revision | 2–3 |
| C · PM/DEV và Dashboard V4 | 2–3 |
| D · Race, Chrome, regression và minh chứng | 2–3 |
| **Tổng** | **8–12** |

Gate 1 ước lượng 8–14 ngày gồm 1–2 ngày khóa Gate 2. Ước lượng này tính triển khai và nghiệm thu sau khi hồ sơ được duyệt. Giữ một solver, một key lock chung, reuse DEV selector và bốn tuần cố định. Thời gian xử lý dữ liệu bất thường, triển khai vào môi trường sử dụng thật và chờ review nằm ngoài số ngày trên. Không có blocker để hoàn thiện hồ sơ. Thiết kế cần Technical Lead review trước Gate 3. [Tác vụ A–D](tasks.md) · [20 AT](checklists/acceptance.md).

# Evidence v3 — Hồ sơ review trước Gate 3

**Trạng thái** · Đề xuất kỹ thuật chờ Technical Lead duyệt. Phase Application Integration trả `handoff: REVIEW_PENDING`, `selectionReceipt: null`, `expiresAt: null`. AI mode chưa mở endpoint What-if riêng. Evidence v1/v2, Decision, Apply, Assignment và Exact Max Flow hiện hành giữ contract.

## Đề xuất signed selection và handoff

| Hạng mục | Contract đề xuất |
| --- | --- |
| Request | Sau khi APPROVED, `POST /projects/:projectId/ai-task-recommendations/what-if` chấp nhận đúng `{runId: UUID, selectionReceipt: string}`. Phải có PM owner, phiên/Origin và scope Project hợp lệ. Reject trường bổ sung, proof v1/v2, context tự khai từ client. |
| Receipt | `ai-selection-v1.<base64url(canonical UTF-8 JSON)>.<base64url(HMAC-SHA-256)>`, tối đa 4096 ký tự, MAC 43 ký tự. Domain ký riêng `rms-ai/ai-task/selection/v1`. Dùng key server được duyệt, canonical base64url, strict JSON object, đối chiếu MAC constant-time, giữ key và token ngoài log. Không dùng score làm quyền. |
| Claims bắt buộc | `pmAccountId`, `projectId`, `taskId`, `taskRevision` uint32, `employeeId`, `skillId` đều đúng kiểu (ID UUID), `weekStart` thứ Hai và `observedDate` theo Việt Nam. `requiredHoursExact`, `remainingHoursExact` canonical positive decimals, remaining ≥ required. `snapshotDigest` SHA-256 hex của canonical context server. `issuedAt`, `expiresAt` UTC ISO. |
| Claims provenance | `source: ML | RULE_BASED`. Với nguồn ML gửi `modelVersion`, `featureSchemaVersion`, `provenanceId` là SHA artifact, `datasetVersion`, `probability` hữu hạn 0–1. Với fallback dùng các key ML null. Nếu lưu vector thì dùng snapshot đã authorize bên server trong schema bounded, chỉ Set A, không nhận vector từ client. Digest dùng profile/context thay vì nhét danh sách Employee vào token. |
| TTL và giá trị | Tối đa 5 phút hoặc trước nửa đêm Việt Nam, ngày Task/W0 đổi thì yêu cầu đánh giá mới. Có thể retry What-if trước expiry với runId riêng. Receipt không đặt giữ quỹ giờ. |
| Ràng buộc What-if | Recheck owner, PM/DEV, Task còn TODO chưa giao và đúng revision, Skill/Week, candidate và Allocation cùng Project–Employee–Week. Dùng exact support = exact estimate. Cấp proof v1 nội bộ chỉ để tái dùng phép tính, không trả proof hoặc evidence v1/v2 ra browser cho luồng AI. Đối chiếu snapshot mô phỏng với context mới và postcheck freshness. Mismatch hoặc rollover trả 409. Ký thiếu hoặc payload quá dài trả 503. What-if chỉ đọc. |

## Decision evidence v3 và Apply

- Frame Decision đề xuất `v3.<base64url(canonical UTF-8 JSON)>.<MAC>` với domain riêng `rms-ai/what-if/decision/v3` và cap tổng 4096 ký tự. Kiểm strict shape, version, MAC, anti-replay scope và dữ liệu exact như v2. Claims giữ `simulationId`, `projectId`, `pmAccountId`, `snapshot`, `expectedImpact`, `snapshotExact` và `availabilityBasis` kế thừa, thêm `taskContext` theo `ai-task-origin-v1` từ claims receipt đã kiểm. Sinh simulation ID mới server-side. Nếu serializer vượt cap, từ chối an toàn thay vì chuyển version cũ. Validate model version/provenance và bound dữ liệu ngay khi issue/verify. Giữ `v1/v2` validator/decoder và round-trip legacy.
- Khi Decision mới, xác thực owner và exact snapshot/Task context trong transaction, sau đó lưu Decision + evidence + nullable `taskContext` atomically. Request ACCEPT/REJECT như hiện hành. Replay cùng simulation ID cần đúng actor và token digest, trả quyết định đã commit. Chọn khác trạng thái trả conflict. Không dùng Decision như tín hiệu ground truth.
- Apply mới đòi Decision ACCEPT, evidence v3 chuẩn từ DB và capacity được đọc lại sau khóa. Kiểm lại Task TODO chưa giao, revision, deadline và W0, DEV active, Skill, không có Allocation cùng Project–Employee–Week, remaining exact và support. Đề xuất thêm kiểm **một Allocation nguồn AI cho cùng Project–Task–Week**, dưới khóa Task, để hai Decision cho hai Employee khác nhau không cùng cấp giờ cho trọn một Task. Kiểm bằng nguồn DB đã xác thực, kể cả đã chỉnh revision. Điều kiện bổ sung này cần Technical Lead duyệt và kiểm index/query plan trước rollout.
- Dùng khóa Employee hiện hành để đọc lại Allocation cùng Project–Employee–Week và capacity sau lần ghi legacy/HR xen vào. Kiểm không trùng theo decision ID, không bỏ unique constraint hiện có. Existing receipt replay trả ID/result đã commit khi người gọi còn quyền trên Project. Không lấy trạng thái Task mới, DEV inactive hoặc rollover để làm hỏng replay đã có. APPLY không giao Task.
- Transaction lỗi thì rollback cả Allocation và ApplicationResult thành công. Khi commit outcome không rõ, dùng GET reconcile hiện hành và đối chiếu lại receipt trước retry. V3 mới dùng lỗi `STALE_ALLOCATION` cho sai ngữ cảnh và `INSUFFICIENT_AVAILABILITY` khi thiếu giờ. Ghi failure theo contract đã duyệt của Apply.

## Lock-order matrix

S = shared/read lock, X = write lock. Mũi tên biểu thị thứ tự lấy lock, các đọc nonlocking chỉ giúp xác định scope và phải đọc lại sau khi đã lấy lock cần thiết.

| Luồng | Source và transaction | Thứ tự khóa | Đối chiếu |
| --- | --- | --- | --- |
| TaskWriter hiện hành | READ COMMITTED, CAS Task và precommit | Accounts S theo UUID đã sort → AuthSession S → Project S → Sprint S → Task X | W0 check trước commit cho Assignment. Ghi không lấy khóa Employee. [TaskWriter](../../backend/src/tasks/task-writer.service.ts) |
| HR Availability hiện hành | READ COMMITTED, revision + declared exact | HR account S → Employee X → ghi EmployeeAvailability | Recheck W0 và allocated dưới cùng khóa Employee với Apply. Không khóa Project/Task sau Employee. [HR Availability](../../backend/src/employees/availability-update.service.ts) |
| Decision hiện hành | READ COMMITTED | PM account S → Project X → Employee X → EmployeeSkill X | Replay Decision cùng proof/digest trả receipt hiện có. [Decision service](../../backend/src/projects/decisions/project-decisions.service.ts) |
| Project Allocation hiện hành | READ COMMITTED, reconcile riêng | PM account S → Project X → kiểm receipt → Employee X → EmployeeSkill X → ghi Allocation/Result | Decision lookup không cần Task lock. Cùng Decision trả receipt trước fresh capacity. [Project Allocation](../../backend/src/projects/allocations/project-allocations.service.ts) |
| AI ranking đã tích hợp | Hai snapshot đọc REPEATABLE READ | SELECT thường, không khóa ghi | Transaction thứ nhất kết thúc trước FastAPI. Snapshot thứ hai recheck. |
| V3 Decision/Apply mới đề xuất | READ COMMITTED, pre-read chỉ để biết target account/Task khi đã kiểm scope | PM/target DEV Accounts S, cùng thứ tự UUID → AuthSession S → Project X → Sprint S → Task X → Employee X → EmployeeSkill X → ghi | Khóa account trước Project như TaskWriter. Đối chiếu target provenance sau khóa. Receipt có sẵn kiểm ngay sau Project và trước điều kiện Task/DEV/capacity. Không query AI trong transaction. Cần kiểm deadlock khi các luồng khác thay đổi account và Skill. |

Để replay không vô tình cần subject đã bị vô hiệu, ưu tiên lookup receipt dưới quyền PM và Project. Nếu có đường tối ưu replay riêng, nó kết thúc giao dịch trước mở đường ghi mới; đường ghi mới vẫn phải kiểm lại receipt. Không lấy thêm account lock dưới Project để đổi thứ tự.

## Ma trận race cần nghiệm thu

| Race | Kết quả đề xuất |
| --- | --- |
| 1. Hai PM session cùng chọn Employee–Task | Có thể đọc hai snapshot. Không có reservation, ghi theo guard lúc Apply. |
| 2. Hai Decision cùng Task | Hai Decision history có thể tồn tại. Cùng Task/Week chỉ một Apply nguồn AI thành công nếu guard đã duyệt. Replay cùng Decision cho đúng receipt. |
| 3. Task bị giao giữa inference và Apply | What-if/Decision mới kiểm lại. Apply mới khóa Task, từ chối khi đã giao. |
| 4. Đổi status/deadline trước Apply | Revision và trạng thái/cutoff dưới khóa Task làm evidence cũ stale. |
| 5. Capacity thay đổi | Dưới Employee lock, exact không khớp hoặc không đủ giờ làm stale/insufficient. |
| 6. Thêm Allocation cùng Project–Employee–Week | Re-read đã có Allocation trước insert, từ chối v3 mới cho ca ngoài lát cắt. |
| 7. Remaining quay lại giá trị cũ | Recheck Allocation cùng Project–Week và relevant context dưới lock, không dùng remaining equality làm điều kiện duy nhất. |
| 8. HR update đồng thời Apply | Cùng khóa Employee. Thứ tự commit nào trước cũng được đọc lại. HR floor giữ không giảm declaration dưới allocated. |
| 9. Đổi tuần Việt Nam | Chặn context W0 cũ trước dùng và precommit. Replay receipt cũ vẫn đọc được dưới quyền. |
| 10. Apply replay sau khi Task đổi | Trả receipt đã commit trước kiểm fresh; không thêm allocation hay result thành công lần nữa. |

## Rollback và điều kiện duyệt

Rollout ưu tiên đọc v1/v2/v3 có guard trước khi phát hành v3 và UI handoff. Có thể tắt issuance và mode handoff sau khi triển khai. Giữ decoder, guard và reconcile cho v3 đã ghi. Trước rollback binary cũ, liệt kê Decision v3 chưa Apply và chặn thao tác ghi cho nhóm đó theo runbook đã được phê duyệt. Sao lưu evidence nullable, kiểm clone trước DDL. Không rollback dữ liệu Task/Allocation đã commit chỉ vì tắt AI. [Proposed migration và outcome](outcome-collection-review.md)

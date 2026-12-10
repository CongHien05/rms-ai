# Contract — PM AI Task Recommendation

**Trạng thái** · Ranking chỉ đọc đã tích hợp theo D013-07. D013-08 duyệt có điều kiện contract handoff và continuation v3 bên dưới. JSON UTF-8, same-origin API proxy `/api`. Tất cả thao tác yêu cầu phiên PM hợp lệ và Project owner. Auth/Origin guards hiện hành tiếp tục áp dụng. Body từ chối trường lạ. Task phải nằm trên Sprint thuộc đúng Project.

## POST /projects/:projectId/ai-task-recommendations

Request chỉ gồm `{taskId: UUID, expectedRevision: uint32, skillId: UUID, requestId: UUID}`. `skillId` do PM xác nhận; Backend xác minh Skill tồn tại và tự xác định ngày/tuần, giờ Task, tập ứng viên và feature. Response `Cache-Control: no-store`. Operation chỉ đọc dù dùng POST.

Demo yêu cầu `RECOMMENDATION_DEMO_ENABLED=true` và `RECOMMENDATION_DEMO_SCHEMA` khớp database hiện tại theo mẫu `rms_ai_showcase_008_*`. Vận hành phải xác minh instance, datadir, schema và dữ liệu synthetic trước bật. Khi closed-loop chưa bật, response giữ `handoff: REVIEW_PENDING`, `selectionReceipt: null`, `expiresAt: null`. Trả aggregate `exclusions`, `workloadRatio` và `activeTaskCount` theo nhu cầu hiển thị. Không trả chi tiết Task ở Project khác. [Review v3](../evidence-v3-review.md)

| Thành phần response 200 | Ràng buộc |
| --- | --- |
| `requestId`, `projectId`, `taskId`, `taskRevision`, `skillId` | Khớp yêu cầu đã xác thực. |
| `capturedAt`, `weekStart`, `deadline`, `estimatedHours`, `estimatedHoursExact`, `eligibleCount` | UTC ISO timestamp; ngày lịch Việt Nam; tuần là thứ Hai; numeric projection đi cùng canonical exact string hiện hành; số ứng viên sau lọc. |
| `outcome` | `ML_RANKED`, `RULE_BASED_FALLBACK`, `NO_ELIGIBLE_CANDIDATE`, `CANDIDATE_LIMIT`. |
| `model` | `null` ngoài `ML_RANKED`; trong ML có `modelVersion`, `featureSchemaVersion`, `trainingSource: SYNTHETIC`, `datasetVersion`, `provenanceId`, `displayLabel: PROPOSED DEMO — SYNTHETIC DATA`. |
| `reason` | `null` khi ML đầy đủ hoặc rỗng. Các mã gồm `AI_UNAVAILABLE`, `INVALID_MODEL_RESPONSE`, `NO_SCORED_CANDIDATE`, `PARTIALLY_UNSCORED`, `FEATURE_UNAVAILABLE`, `CONTEXT_SIGNING_UNAVAILABLE`, `OVER_CANDIDATE_LIMIT`. |
| `candidates[]` | `employeeId`, `displayName`, `remainingHoursExact`, `workloadRatio`, `activeTaskCount`, `historyState: UNKNOWN`, `source: ML/RULE_BASED`, `score`, `explanation`, `selectionReceipt` và `expiresAt`. ML score là xác suất thô hữu hạn [0,1]. Rule-based dùng `score:null`, explanation về Skill và quỹ đủ giờ. |
| `unscoredCount` | Với `ML_RANKED` dùng số item được FastAPI trả `UNSCORED` hợp lệ; các item này không chen vào bảng xếp hạng. Ngoài ML, dùng 0 khi không gọi inference hoặc đã dùng fallback cho toàn pool, và `eligibleCount` khi toàn bộ pool chưa được chấm và không có fallback. |

ML sort theo score giảm dần, tie-break remaining exact giảm dần → tên locale vi → UUID. Rule fallback trong chế độ AI chỉ xếp ứng viên **đã qua toàn bộ D013-05**, dùng remaining exact giảm dần → tên locale vi → UUID và gắn nhãn nguồn. Khi mô phỏng chưa thể ký proof/evidence, ứng viên có thể đọc nhưng receipt/expiry null. Không có ứng viên → mảng rỗng. Vượt 100 → `CANDIDATE_LIMIT`, count thật, không chấm pool cắt. Response thiếu/đúp/ngoài danh sách ứng viên, sai revision/ID/scope hoặc trường sai → bỏ toàn bộ response ML; fallback chỉ sau khi tái xác minh trạng thái. Partial hợp lệ trả `ML_RANKED` khi còn ít nhất một item SCORED, nêu count chưa chấm. Toàn bộ UNSCORED cho phép fallback đã gắn nhãn hoặc `UNSCORED` nếu không thể tạo thứ tự. Giữ `/resource-recommendations` hiện hành cho mọi ca Skill–Week, kể cả hỗ trợ một phần.

| HTTP | Mã nghiệp vụ và hành vi |
| --- | --- |
| 400 | Request sai schema/UUID, receipt sai định dạng, chữ ký hoặc mismatch đối tượng. |
| 401/403 | Phiên không hợp lệ hoặc sai role/origin/owner theo guard hiện hành. |
| 404 | Scope Project/Sprint/Task/Skill không tồn tại hoặc không nằm trong phạm vi quan hệ đã xác thực. |
| 409 | `STALE_TASK_CONTEXT` nếu revision/context đổi; `WEEK_ROLLOVER` nếu đổi W0. Tải lại; không trả ranking cũ. |
| 422 | `INVALID_TASK_CONTEXT` với Task sai trạng thái hoặc thiếu estimate/deadline/Skill xác nhận; field lỗi chỉ ở scope đã cấp quyền. |
| 429 | `RECOMMENDATION_BUSY` nếu vượt giới hạn concurrent, đề nghị thử lại thủ công. |
| 503 | `RECOMMENDATION_UNAVAILABLE` nếu authoritative eligibility không thể đọc/kiểm chứng. Lỗi chỉ ở AI Service trả fallback/UNSCORED nếu eligibility còn hợp lệ. |

## POST /projects/:projectId/ai-task-recommendations/what-if

Request `{runId: UUID, selectionReceipt: string}`. Receipt signed `ai-selection-v1`, tối đa 4096 ký tự, bind PM account, Project, Task/revision, Skill, Employee, ngày và W0, estimate/remaining exact, snapshot fingerprint, issuedAt và model provenance nếu có. Hết hiệu lực sau tối đa 5 phút hoặc tại nửa đêm Việt Nam/rollover nếu sớm hơn. Chữ ký tách domain với recommendation proof v1, giữ secret server-side. So sánh chữ ký constant-time. Xác thực lại scope, row Skill/DEV, Task, ngày/tuần, exact và Allocation cùng Project–Week từ nguồn. Nếu thay đổi hoặc hết hạn, trả `409 STALE_TASK_CONTEXT/WEEK_ROLLOVER`. Không dùng giờ hoặc score từ client.

Tạo recommendation proof v1 **nội bộ** cho đúng bộ Project–Employee–Skill–Week–requiredHours rồi gọi phép mô phỏng exact hiện hành, với supportHours = estimatedHours và supportHoursExact cùng giá trị canonical. Kiểm response snapshot khớp read-back đã xác thực và postcheck Task/quyền/tuần; trả shape [Simulation DTO](../../../backend/src/projects/dto/resource-simulation.dto.ts) với evidence v3. Không trả proof v1 ra browser cho đường AI. Nếu thiếu signing config hoặc token sau encode vượt 4096 ký tự, trả `503 RECOMMENDATION_UNAVAILABLE`; không hạ xuống v2 cho phương án AI. What-if thành công, lỗi hoặc retry không ghi Allocation. REJECT chỉ ghi quyết định.

## Continuation — Decision, Apply và Assignment

- **Decision.** Route và request envelope [hiện hành](../../../backend/src/projects/decisions/project-decisions.controller.ts). Thêm `v3` vào version validator ở Backend và decoder What-if của Frontend. V3 ký strict claims v2 + `taskContext` theo schema `ai-task-origin-v1`. Claims v2 gồm PM/Project/simulation ID, snapshot số/exact, expected impact và availability basis; v3 thêm Task ID/revision, issuedAt, ngày/tuần, exact context/fingerprint, model metadata + vector pre-Apply khi có nguồn. V3 vẫn giữ cap 4096 ký tự của token. Chữ ký, shape và domain được kiểm trước dùng. V1/v2 behavior/shape cũ giữ nguyên. Khi có Decision đã ghi, replay cùng bằng chứng trả kết quả cũ; lần ghi v3 mới kiểm Task/role/W0/Skill/capacity như ở handoff và lưu provenance cùng exact evidence.
- **Apply.** `POST /projects/:projectId/decisions/:decisionId/apply` tiếp tục là thao tác độc lập. Trong lần ghi mới v3, lấy origin chuẩn từ DB, khóa accounts theo thứ tự chuẩn trước Project rồi khóa Task trước Employee/EmployeeSkill. Có thể đọc trước target DEV và origin bằng scope PM đã xác thực để xác định thứ tự lock, sau đó tái đọc liên kết dưới lock. Khóa Employee bảo vệ kiểm cùng Project–Week và remaining exact sau lần ghi đồng thời của luồng legacy/HR. Chỉ origin v3 mới cần Task còn TODO chưa giao, revision đúng, deadline còn hợp lệ, W0 và không có Allocation cùng Project–Week. Trả mã `STALE_ALLOCATION` hiện hành khi origin không còn hợp lệ, `INSUFFICIENT_AVAILABILITY` khi thiếu giờ, đúng receipt đã ghi khi replay. Không đổi response/history shape của route cũ. Không suy ra provenance v3 từ dữ liệu client.
- **Assignment.** Giữ nguyên request, role, lock, mã lỗi, current-week và revised CAS của `PUT /sprints/:sprintId/tasks/:taskId/assignment`. Sau Apply, PM vẫn chọn giao việc rõ ràng. Nếu có đúng một Allocation AI-origin đã Apply và khớp đủ context, TaskWriter có thể ghi provenance theo [outcome contract](outcome-collection.md). Không lấy điểm hoặc receipt làm quyền giao việc.

Decision và Apply POST khóa phiên PM trong transaction sau khóa tài khoản và trước khóa Project. Backend kiểm lại hạn sau khi chờ khóa, trước khi trả replay và ngay trước commit. Nếu hết hạn ở ranh giới này, trả `401 UNAUTHENTICATED` và rollback các ghi trong transaction, kể cả ApplicationResult có outcome `FAILED`. Sau khi có phiên hợp lệ, PM có thể gửi lại cùng bằng chứng hoặc Decision ID theo quy tắc idempotency hiện hành.

## Giới hạn công khai dữ liệu

Không log payload/receipt/signature, không gửi feature liên Project thô ra browser và không ghi Ranking như một nghiệp vụ phân bổ. Chỉ ghi metric không có dữ liệu cá nhân như mã lỗi, latency, version và count. Khi client chuyển Task, Skill, revision hoặc mode, huỷ request và bỏ response không khớp generation hiện tại. Giữ component What-if/Decision và contract resource-only cũ cho caller hiện hành.

Với closed-loop bật theo D013-08, chỉ ứng viên ML có receipt. Database thực thi unique Project–Task–Week cho Allocation nguồn v3. Apply cũ đọc lại receipt đã commit sau khi kiểm quyền PM, trước điều kiện ghi mới.

### Chi tiết triển khai D013-08

- Trong token nội bộ, issuedAt và expiresAt là số nguyên epoch millisecond. Trường expiresAt trả cho UI là ISO UTC. Chỉ trả receipt khi có hai khóa ký và token hợp lệ, dưới 4096 ký tự. Backend kiểm đủ required/support exact, remaining, digest capacity có revision, DEV account và model Set A.
- Bật closed-loop cần RECOMMENDATION_CLOSED_LOOP_ENABLED, cấu hình demo, schema rms_ai_showcase_008_013_* và MariaDB loopback có datadir đã xác minh. Khi khởi động, NestJS đối chiếu nhận dạng instance và ledger trước khi bật luồng ghi.
- Khi handoff, Backend kiểm feature fingerprint trước/sau What-if. Khi ghi Decision/Apply, kiểm Task, deadline, owner, DEV, Skill, capacity và tuần theo lock order. Model score lưu provenance từ lượt đã chấm.
- Evidence mới dùng remaining-ai-v3 cùng taskContext. Migration duy trì CHECK remaining-v1 đồng thời yêu cầu taskContext cho v3. Unique index UQ_alloc_ai_task_week theo aiTaskId, projectId và weekStart, với FK Task. Apply cùng decision chỉ có một receipt commit. Khi tắt tính năng, v3 mới không được Apply và receipt đã commit vẫn đối chiếu dưới quyền hiện hành.

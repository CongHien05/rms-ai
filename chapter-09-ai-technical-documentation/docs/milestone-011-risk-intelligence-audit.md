# Milestone 011 — AI Risk Intelligence & Portfolio Dashboard

**GATE 1 READY — AI RISK INTELLIGENCE & PORTFOLIO DASHBOARD**

**Ngày audit:** 06/12/2026 · **Trạng thái:** Chờ Technical Lead review.

Người phụ trách mở lại Feature Freeze riêng cho phạm vi 011 và giao Codex audit, đối chiếu hồi quy và lập phương án Gate 1. Release 010 là baseline ổn định. Gate 1 xác lập khoảng trống và phương án để duyệt. Các hợp đồng, giới hạn vận hành và tiêu chí mới trong báo cáo là đề xuất Gate 2.

## 1. Baseline và nguồn yêu cầu

`main` sạch trước audit và `HEAD` là `1f532f361fc3505e9c2df6d3502634da7317bb9b`. Hồ sơ release và ma trận truy vết dùng `f1028ec6b613240cf6fd286263b3a528703a6637`, commit merge ứng dụng 010. `git diff --name-status f1028ec 1f532f3` chỉ có 11 tệp Markdown. Hai SHA tương ứng mốc release ứng dụng và mốc bàn giao tài liệu. [Release và Freeze 010](milestone-010-release-and-freeze.md) · [Truy vết hiện hành](../../chapter-03-ai-for-requirements-product-analysis/docs/mvp-traceability-current.md).

PRD và `US-01` đặt mục tiêu dự báo bàn giao Project. Decision Log 004 duyệt điểm rủi ro **PROPOSED DEMO** trên dữ liệu synthetic cho Task và giữ `AC-US-01-01` **OPEN** cho bàn giao toàn Project. D010-04 duyệt PM làm mới tiến độ rồi chủ động đánh giá lại. `AC-US-01-03` vẫn **TBD** về độ mới, còn dashboard và báo cáo ngoài lát cắt MVP cần yêu cầu riêng. Brief 011 mở đúng khoảng trống theo dõi lịch sử và danh mục PM. [AGENTS.md](../../AGENTS.md) · [Constitution 1.0.0](../../.specify/memory/constitution.md) · [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories và Decision Log](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md).

Các tài liệu milestone dùng để đối chiếu hợp đồng inference/Risk, workspace V4 và vòng lặp Task → Risk. [Spec 004](../../specs/004-ai-risk-prediction-enhancement/spec.md) · [Plan 004](../../specs/004-ai-risk-prediction-enhancement/plan.md) · [Spec 008](../../specs/008-professional-ui-ux/spec.md) · [Plan 008](../../specs/008-professional-ui-ux/plan.md) · [V4 đã duyệt](../../specs/008-professional-ui-ux/visual-refinement-v4.md) · [Spec 010](../../specs/010-task-assignment-closed-loop/spec.md) · [Plan 010](../../specs/010-task-assignment-closed-loop/plan.md).

## 2. Current capability matrix

| Năng lực | Audit bản `1f532f3` | Căn cứ |
| --- | --- | --- |
| PM đánh giá từ Project thật | `POST /projects/:projectId/risk-assessments` trả 200. Controller kiểm PM và `requireOwned`. Global guard kiểm phiên, Origin cho POST và đặt `Cache-Control: no-store`. Service đọc `status` và `dueDate` của Task qua mọi Sprint của Project, lấy ngày Việt Nam và gọi `RiskClient`. | Mã nguồn [ProjectsController](../../backend/src/projects/projects.controller.ts), [ProjectRiskService](../../backend/src/projects/project-risk.service.ts), [AuthenticationGuard](../../backend/src/auth/authentication.guard.ts), [AuthOriginGuard](../../backend/src/auth/auth-origin.guard.ts). |
| Kết quả và XAI | `RiskClient` chờ tối đa 4 giây, kiểm Project ID, core và miền giá trị, loại XAI sai hoặc model ngoài danh sách hỗ trợ. FastAPI tính năm feature và XAI từ cùng snapshot khi `scored`. `missing_deadlines` và `no_tasks_due_in_window` có probability/model version `null`. | Mã nguồn [RiskClient](../../backend/src/projects/risk-client.ts), [FastAPI](../../ai-service/main.py), [feature và inference](../../ai-service/risk.py). Tài liệu [hợp đồng 004](../../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md). |
| Lưu lịch sử | Xác nhận thiếu. `assess()` kết thúc bằng `return { ...prediction, assessmentDate }`. Module, cấu hình entity/migration và routes Risk chưa có bảng, thao tác ghi, danh sách, chi tiết hay so sánh assessment. Hai snapshot trong hồ sơ 010 là bằng chứng fixture ngoài Git. | Mã nguồn [ProjectsModule](../../backend/src/projects/projects.module.ts), [danh sách entity/migration](../../backend/src/database/database.config.ts), [ProjectsController](../../backend/src/projects/projects.controller.ts). Bằng chứng lịch sử [Chapter 8](../../chapter-08-ai-software-testing/README.md#chrome-và-hai-snapshot-risk). |
| Độ mới trong UI | `ProjectRiskAssessment` giữ kết quả và `receivedAt` của trình duyệt trong React state. `taskDataVersion` do `ProjectDetailView` tăng theo thao tác Task/refresh trong workspace đang mở. Late Risk response sau thao tác đó vẫn mang phiên bản lúc gửi. Reload toàn trang hoặc rời Project làm mất state. Thay đổi từ DEV/tab khác chỉ được phản ánh khi PM làm mới dữ liệu. | Mã nguồn [ProjectRiskAssessment](../../frontend/src/projects/ProjectRiskAssessment.tsx), [ProjectDetailView](../../frontend/src/projects/ProjectDetailView.tsx). Bằng chứng lịch sử Chrome 010 ghi nhận nhãn kết quả lần trước sau refresh. [Chapter 8](../../chapter-08-ai-software-testing/README.md#chrome-và-hai-snapshot-risk). |
| Tổng quan PM thật | `#overview` dùng `ProjectsView` với `overview=true`. `GET /projects` lọc `pmAccountId`, trả `id` và `name`. Số Project và bộ chọn công cụ là dữ liệu thật. Project Overview hiện tính số Sprint của Project và Task/tiến độ của Sprint đang chọn. Chưa có API tổng hợp danh mục, trạng thái Task toàn danh mục hoặc Risk gần nhất bền vững. | Mã nguồn [App](../../frontend/src/App.tsx), [ProjectsView](../../frontend/src/projects/ProjectsView.tsx), [ProjectsService](../../backend/src/projects/projects.service.ts), [tính tiến độ](../../frontend/src/projects/taskProgress.ts). Bằng chứng lịch sử [V4](../../specs/008-professional-ui-ux/visual-refinement-v4.md). |
| `OperationsOverview` | Xác nhận còn `MockProjectRiskViewModel`. Component được cấp `mockProjectRisks` từ nhánh `#prototype` riêng. Khoảng trống 011 nằm ở `#overview` thật, nơi cần mở rộng từ dữ liệu Project đã có. | Mã nguồn [OperationsOverview](../../frontend/src/operations-overview/OperationsOverview.tsx), [App](../../frontend/src/App.tsx), [test điều hướng](../../frontend/test/project-navigation.test.mjs). |
| Task Workflow và Allocation | 010 dùng `workflowRevision` cho ghi Task, kiểm quyền/revision trong transaction và cập nhật theo cột. Quyết định ACCEPT/REJECT, điều kiện Apply, Allocation và Availability theo hợp đồng release. 011 chỉ đọc dữ liệu nghiệp vụ này để tạo snapshot hoặc chỉ số. | Mã nguồn [TaskWriterService](../../backend/src/tasks/task-writer.service.ts). Hợp đồng [Task Workflow 010](../../specs/010-task-assignment-closed-loop/contracts/task-workflow-api.md) · [Apply 006](../../specs/006-apply-allocation/spec.md) · [Auth/RBAC 002](../../specs/002-auth-rbac/contracts/auth-rbac-api.md). |

## 3. Requirements gaps và phạm vi

| Mục | Khoảng trống và kết quả P0 đề xuất | Truy vết |
| --- | --- | --- |
| P0.1 · Persistent Risk Assessment | Lượt hợp lệ có ID bền vững, Project, người chạy, timestamp server, ngày Việt Nam, trạng thái, score/model khi có, provenance feature và fingerprint chính xác. Lỗi upstream hoặc persist có trạng thái lỗi riêng. | `US-01`, `AC-US-01-02/04`, `AC-004-01…08`, `D010-04`, `AC-010-09`. |
| P0.2 · Risk History & Comparison | PM owner xem danh sách phân trang, chi tiết bất biến và so sánh hai lượt cùng Project. Kết quả tiếp tục xem được sau reload hoặc đăng nhập lại. So sánh áp dụng điều kiện tương thích và nêu rõ mốc dữ liệu. | `US-01`, `AC-US-01-03` (TBD), `AC-004-06/07/08`, `AC-010-09`. |
| P0.3 · Real Portfolio Dashboard | Tổng quan PM trên dữ liệu đang quản lý, có Project/Sprint/Task, trạng thái, tiến độ, lượt Risk gần nhất và nhóm cần chú ý. UI điều hướng đến Project thật và chỉ gọi API đọc khi mở. | `US-07`, `AC-US-07-01`, V4 Tổng quan Workspace, brief 011. |
| P1 · Có điều kiện | Bộ lọc lịch sử theo thời gian, biểu đồ xu hướng Risk từng Project, xuất CSV/báo cáo tổng hợp và cảnh báo cần đánh giá lại. Cần duyệt riêng sau khi P0 đạt. | Brief 011. |

Mục tiêu bàn giao toàn Project tiếp tục **OPEN** theo `AC-US-01-01`. 011 giữ ý nghĩa xác suất synthetic của 004, UI V4 và các hợp đồng Auth, Allocation, What-if và Task Workflow. Phạm vi Gate 1 là audit và báo cáo. Thay đổi production code, migration, AI artifacts và các milestone 012–014 nằm ngoài lượt này.

## 4. Mô hình dữ liệu và provenance đề xuất

| Phương án | Lợi ích | Chi phí và giới hạn |
| --- | --- | --- |
| A · Chỉ lưu score và metadata | Nhẹ, truy vấn lịch sử đơn giản. | Thiếu bằng chứng gắn với đúng payload, thiếu feature độc lập với lớp trình bày, khó xác định đầu vào đã đổi. |
| B · Bản ghi bất biến + hai fingerprint + feature/XAI versioned **(đề xuất)** | Truy vết đầu vào đã gửi, so sánh theo phiên bản, tính độ mới từ dữ liệu hiện tại và giới hạn dữ liệu được lưu. | Kiểm lại một payload đã biết bằng hash. Tái tạo payload từ lịch sử cần nguồn dữ liệu gốc bên ngoài. Việc đối chiếu đầu vào hiện tại cần đọc Task. |
| C · Lưu cả snapshot đầy đủ hoặc từng hàng Task của lượt | Tái tạo chính xác payload nếu giữ cả phiên bản serialization và thứ tự. Có thể audit từng Task khi nghiệp vụ cần. | Dữ liệu, chi phí chỉ mục và quyền truy cập tăng theo số Task × số lượt. Thêm yêu cầu xóa/retention và bảo vệ dữ liệu chi tiết. Chỉ cân nhắc khi có nhu cầu tái hiện đã duyệt. |

**Bảng `risk_assessments` đề xuất.** `id` UUID, `projectId`, `assessedByAccountId` lấy từ `Principal`, `capturedAt` UTC có phần lẻ, `assessmentDate` kiểu `DATE`, `persistedAt` UTC và khóa sắp xếp có tie-break. Kết quả gồm `status`, `eligibleTaskCount`, `openTasksMissingDeadline`, `probability` kiểu số đủ precision cho score 004, `modelVersion` và định danh hợp đồng `inputPolicyVersion`, `featureSchemaVersion`, `explanationSchemaVersion` tương ứng. XAI typed/versioned lưu `intercept`, `logit` và các contribution hợp lệ. Chỉ `scored` có probability hữu hạn `[0,1]` và model version. Hai trạng thái unscored có probability, model version và XAI `NULL`. Giữ `taskCountAtCapture`, `inputPayloadDigest`, `taskInputFingerprint` và phiên bản thuật toán; hai hash chỉ dùng nội bộ. Nhà chạy suy luận cụ thể được nhận diện bằng model version do FastAPI trả và ánh xạ release đã xác minh theo quy trình triển khai, vì wire 004 hiện chưa trả artifact digest.

**Feature provenance.** Chính sách 004 xét Task mở có `dueDate` từ D+1 đến D+7; Task mở thiếu hạn ưu tiên `missing_deadlines` dù có Task đủ điều kiện. Đối với `scored` thuộc `synthetic-logreg-v1`, lưu năm giá trị có tên và đơn vị. `eligible_task_count`, `blocked_task_count`, `todo_task_count`, `due_within_two_days_count` là số Task đủ điều kiện tương ứng; `mean_days_to_due` là trung bình ngày đến hạn của tập đủ điều kiện. Suy lại các giá trị từ đúng payload đã gửi bằng quy tắc 004 và kiểm parity với FastAPI. Khi XAI đã qua kiểm shape/toán học 004 và feature khớp snapshot, gắn source đã đối chiếu từ inference. Khi thiếu hoặc XAI sai, giữ core hợp lệ và đánh dấu feature là dẫn xuất từ payload theo policy 004; XAI để trống. Nếu core mâu thuẫn với status/count suy từ payload theo policy 004, trả 502 và không ghi. Với model chưa đăng ký, giữ core hợp lệ theo hợp đồng cũ và hiển thị nguồn model version; vector feature của mô hình và khả năng so sánh để `unavailable` cho tới khi có schema đã xác minh. Unscored lưu count chẩn đoán, để vector model trống. [Quy tắc gốc](../../ai-service/risk.py) · [Kiểm response 004](../../backend/src/projects/risk-client.ts).

**Bảng yêu cầu idempotent đề xuất.** `risk_assessment_requests` giữ scope `(projectId, actorAccountId, idempotencyKey)` duy nhất, token sở hữu lượt xử lý, trạng thái `pending`/`completed`/`failed`, thời hạn và liên kết assessment nếu thành công. Bảng này phục vụ đối chiếu thao tác gửi và dọn TTL. Chỉ `risk_assessments` tham gia lịch sử/metrics. Với caller cũ thiếu header, có thể dùng ID nội bộ cho từng lượt để chung luồng lưu, nhưng không thể nối hai HTTP request độc lập thành cùng thao tác của người dùng.

## 5. Snapshot, độ mới và concurrency

### Chụp snapshot và lưu kết quả

1. Xác thực PM, Origin, UUID, key và quyền sở hữu trước khi đọc Task hoặc gọi AI. Với cùng key, đối chiếu yêu cầu cũ trước khi cấp quyền xử lý. Dùng transaction ngắn giữ quyền Project và chiếm key; đọc toàn bộ cặp `{status,dueDate}` qua Sprint trong một câu truy vấn nhất quán. Chốt `capturedAt` từ đồng hồ DB UTC tại mốc truy vấn snapshot, kể cả Project không có Task, rồi suy ra `assessmentDate` ở `Asia/Ho_Chi_Minh`. Kết thúc transaction trước HTTP FastAPI.
2. Đóng băng dữ liệu đã đọc và serialize request một lần. SHA-256 của đúng bytes UTF-8 gửi đi là `inputPayloadDigest`. Hash riêng `taskInputFingerprint` dùng multiset đã sắp xếp chuẩn của cặp `status/dueDate` từ chính payload, giữ số lần xuất hiện, giữ `null` và bỏ trường ngày đánh giá. Có thể chuẩn hóa bằng dãy `[status, dueDate, count]` theo thứ tự mã/giá trị cố định. Bất kỳ bước retry nào có cùng key đã nhận phải tra kết quả/trạng thái của lượt đó thay vì đọc một snapshot mới.
3. Gọi FastAPI một lần cho mỗi lượt đang xử lý, giữ timeout upstream hiện tại 4 giây và giữ transaction DB đã đóng. Giới hạn kích thước request/response trước parse hoặc persist. Phản hồi hợp lệ được kiểm trạng thái, định danh, domain, count, status so với snapshot và XAI theo phiên bản. Sau xác thực, mở transaction ghi ngắn, kiểm lại Account/Session → Project theo thứ tự khóa 010, kiểm token/trạng thái/thời hạn nhận lượt rồi insert assessment và đánh dấu request hoàn tất cùng commit. Timestamp lưu và snapshot độc lập. Không cần khóa Task để ghi vì row lịch sử thuộc dữ liệu đã gửi. [Thứ tự khóa 010](../../specs/010-task-assignment-closed-loop/plan.md#transaction-và-lock-ordering).
4. Ưu tiên thứ tự `capturedAt DESC, id DESC` cho latest, history và cursor, trong đó `id` chỉ phân định hai mốc trùng timestamp. Project nhận được response nhanh/chậm theo thứ tự bất kỳ vẫn hiển thị latest theo mốc snapshot đã commit. Dashboard chọn latest hợp lệ kể cả unscored. Một lần FastAPI lỗi không thay lượt hợp lệ gần nhất. UI đọc lại latest/history sau POST và loại response cũ khi Project, phiên hoặc truy vấn đang xem thay đổi.

### Nghĩa của stale

| Nhãn hoặc lý do | Điều kiện tại mốc đọc `asOf` từ server |
| --- | --- |
| Chưa đánh giá | Chưa có assessment hợp lệ được lưu kể từ khi bật 011. Sau khi hết retention, giữ riêng trạng thái **Hết lịch sử lưu** nếu có dấu vết đã từng lưu, xem §8. |
| `TASK_INPUT_CHANGED` | Fingerprint hiện tại của toàn bộ `status/dueDate` qua mọi Sprint khác fingerprint lưu. Bảo thủ với thay đổi ngoài cửa sổ nhưng thuộc payload. Đổi tên/giờ/assignee đơn thuần giữ fingerprint; dữ liệu đổi A→B→A có cùng multiset và được coi là khớp tại mốc đọc. |
| `ASSESSMENT_DATE_CHANGED` | `assessmentDate` khác ngày Việt Nam tại `asOf`, kể cả khi các Task giữ nguyên. Lượt bắt đầu trước 00:00 và hoàn tất sau 00:00 vẫn mang ngày của snapshot và đã cũ khi đọc sau nửa đêm. |
| `INPUT_POLICY_CHANGED` | Phiên bản chính sách đầu vào đã biết ở thời điểm đọc khác chính sách của snapshot. Thay model là chiều riêng cho khả năng so sánh. Đề xuất thêm nhãn `MODEL_SUPERSEDED` nếu cấu hình triển khai nhận diện đáng tin model hiện hành; thiếu thông tin thì hiển thị model lưu và để trạng thái model hiện hành là chưa xác định. |
| Hiện hành tại mốc đọc | Có assessment và các kiểm tra độ mới thực hiện được đều khớp. API nêu `asOf`; nếu thiếu đầu vào để xác minh thì hiển thị không xác minh được độ mới. |

Độ mới được suy ra khi GET, dùng cùng snapshot đọc với metrics. Sau khi DEV commit đổi `status`, lần refresh kế tiếp của PM thấy cả tiến độ mới và lý do `TASK_INPUT_CHANGED`. Nếu thay đổi xảy ra trong khi FastAPI đang chờ, vẫn lưu lượt cũ đúng với payload và gắn stale khi đọc. UI làm mới khi mở, sau đánh giá thành công và khi PM bấm tải lại. P0 giữ thao tác chủ động, không chạy lại inference theo timer, mount hoặc sự kiện DEV. Các bản ghi lịch sử giữ nguyên XAI và feature gốc; UI hiển thị dữ liệu Task hiện tại ở vùng riêng.

### Rủi ro ghi và cách phục hồi

| Tình huống | Xử lý đề xuất |
| --- | --- |
| Hai lượt cùng Project, khác key | Mỗi lượt nắm snapshot riêng, có thể cùng hợp lệ và lưu hai ID. Response về đảo thứ tự không đổi quy tắc chọn latest. Dùng hạn mức bounded inflight đã duyệt để tránh quá tải. |
| Duplicate, reload hoặc mất response | Key UUID do UI tạo một lần cho một thao tác, scoped theo actor và Project. Cùng key đang chạy trả `409 ASSESSMENT_IN_PROGRESS` kèm `Retry-After`; retry sau commit trả 200 với cùng ID và snapshot sau khi kiểm lại quyền. UI giữ key cho lần đối chiếu, kể cả qua reload nếu phiên/Project khớp và key còn hạn. Hai lần PM chủ động bấm đánh giá mới dùng hai key riêng. |
| Timeout, core sai, upstream lỗi hoặc worker kết thúc | Giữ mapping 004 `502/503/504`. Nếu outcome thất bại đã xác nhận, key được kết thúc và client chỉ mở lượt mới bằng key mới khi PM thử lại. Khi worker mất, lease hết và token cũ mất quyền persist; key cũ trả lỗi kết thúc sau đối chiếu. Thiết kế cho tối đa một bản ghi hợp lệ cho cùng key trong cửa sổ hỗ trợ. |
| Inference thành công nhưng persistence lỗi | Khi rollback đã xác nhận, UI báo lỗi 503 và lịch sử không có row mới. Có thể thử lại transaction ghi có giới hạn trên **cùng** payload/kết quả nếu token còn hạn. Khi chưa biết commit đã xảy ra, tra bằng key trước khi kết luận; nếu DB vẫn lỗi, trả 503 có mã outcome unknown. Retry cùng key khi DB hồi phục kiểm trạng thái trước mọi inference; commit đã có thì trả lại ID. |
| Quyền đổi hoặc phiên hết hạn đang chạy | Kiểm lại quyền ở transaction ghi trước insert. Lượt mất quyền trả lỗi tương ứng và không ghi assessment. GET/list/compare/replay kiểm quyền hiện tại theo Project, thay vì quyền của actor đã được lưu làm provenance. Mapping 010 hiện cấp owner cho Project chưa có chủ và từ chối đổi sang PM khác; ca thay đổi ownership nếu có được mô phỏng trên clone/test double. [Project mapping](../../backend/src/auth/project-mapping.service.ts). |
| Model/schema thay đổi | Lưu version trên từng row. So sánh core chỉ cho hai `scored` cùng target, horizon, input policy và model/comparison contract đã đăng ký. Delta feature yêu cầu cùng định nghĩa và đơn vị. Delta contribution yêu cầu XAI hợp lệ ở cả hai và cùng schema/model. Snapshot khác ngày thể hiện hai cửa sổ thời gian khác nhau, kể cả khi cùng phiên bản model. |

Các yêu cầu GET dùng auth/RBAC hiện hành, `no-store`, server lấy owner từ `Principal`. Query path và join luôn theo Project đã được phép, kể cả khi biết UUID assessment. HR/DEV, PM khác và `Role Preview` không nhận dữ liệu lịch sử hoặc danh mục PM. Actor trong response chỉ có định danh/nội dung hiển thị tối thiểu đã được duyệt. Không đưa session token, idempotency key, fingerprint, payload thô hoặc thông tin Task/Employee ngoài phạm vi vào response công khai hay log.

## 6. Thiết kế API đề xuất

Các đường dẫn sau là đường dẫn NestJS; UI dùng lớp proxy `/api`. Đọc mới dùng DTO/cursor có giới hạn, truy vấn tham số và kiểm shape đầu ra.

| Route | Hợp đồng đề xuất |
| --- | --- |
| `POST /projects/:projectId/risk-assessments` | Giữ HTTP 200 và toàn bộ trường 004 gồm `projectId`, `assessmentDate`, `status`, `probability`, `modelVersion`, counts và `explanation` tùy chọn. Bổ sung `assessmentId` và `capturedAt` sau khi commit khi bật 011. Body vẫn không nhận Task, ngày, score hay actor từ browser. Header `Idempotency-Key` tùy chọn cho caller cũ, UI 011 luôn gửi. Key sai trả 400. Lỗi ghi có thể trả 503 có mã hợp đồng mới kể cả khi FastAPI đã thành công. Replay đã hoàn tất trả cùng payload core và ID. |
| `GET /projects/:projectId/risk-assessments?limit=&cursor=` | Tóm tắt assessment đã commit gồm ID, thời gian, ngày Việt Nam, status, counts, score/model khi có. Cursor theo cặp `capturedAt/id` giảm dần, mặc định 25, tối đa 100 (**TBD**). Vượt giới hạn hoặc cursor sai/trái scope trả 400. Trả `items`, `nextCursor`, `asOf`. Pagination đọc danh sách đang thay đổi giữa request; tải lại từ trang đầu để thấy lượt mới commit hoặc commit muộn vượt qua cursor. |
| `GET /projects/:projectId/risk-assessments/:assessmentId` | Metadata, actor tối thiểu, feature/provenance được hỗ trợ, XAI hợp lệ, thời gian/cửa sổ và trạng thái độ mới tại `asOf`. Assessment thiếu hoặc nằm ở Project khác trả 404 khi Project trong path đã được phép. |
| `GET /projects/:projectId/risk-assessments/comparison?baseId=&targetId=` | Đặt route tĩnh trước route `:assessmentId`. Cả hai ID khác nhau, UUID hợp lệ và cùng Project trong path. Trả hai snapshot, `comparability` và lý do nếu có hạn chế. Với cặp tương thích, `probabilityDelta = target - base` và hiển thị theo điểm phần trăm, kèm giá trị tuyệt đối của từng lượt. Từng feature/contribution có delta khi tương thích. Thiếu XAI vẫn so sánh score nếu đủ điều kiện. Unscored hoặc model khác hiện hai snapshot, delta tương ứng để `null`. |
| `GET /portfolio/overview?limit=&cursor=` | Lấy `Principal.accountId` để giới hạn Project. Trả `asOf`, tổng toàn scope, danh sách Project thật được phân trang theo ID ổn định, top cần chú ý và latest assessment summary của từng row. Không nhận PM ID từ query. GET chỉ đọc MariaDB. `GET /projects` và các route Sprint/Task giữ nguyên shape. |

Ca lỗi nền 004 vẫn theo contract gồm UUID sai 400, chưa xác thực 401, role/ownership hoặc Origin của POST sai 403 và Project không tồn tại 404. Lỗi mới do key, giới hạn input (`422 RISK_INPUT_LIMIT` đề xuất) hoặc storage cần tài liệu caller và test tương thích. `assessmentId` là trường additive để parser cũ vẫn đọc score. UI mới gặp backend 010 tiếp tục hiển thị Risk 004 khi endpoint cũ trả 200, còn bề mặt lịch sử/dashboard báo chưa khả dụng hoặc giữ tổng quan V4. [Hợp đồng Risk 004](../../specs/004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md) · [Parser UI hiện hành](../../frontend/src/projects/riskAssessmentResponse.ts).

## 7. Định nghĩa chỉ số danh mục

| Chỉ số | Công thức và nguồn |
| --- | --- |
| Tổng Project | Số `projects` có `pmAccountId = Principal.accountId`, gồm Project chưa có Sprint hoặc chưa đánh giá. |
| Tổng Sprint | Số `sprints` có `projectId` thuộc tập Project đó, gồm Sprint rỗng. |
| Tổng Task và theo status | Đếm mỗi Task một lần qua `tasks.sprintId → sprints.projectId`, trên mọi Sprint. Nhóm bằng `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE`; nhóm thiếu trả 0. Kiểm tổng bốn nhóm bằng tổng Task. Nếu dữ liệu legacy ngoài enum, xử lý lỗi chất lượng dữ liệu có thể quan sát được thay vì gán sang status khác. |
| Tiến độ danh mục và từng Project | `DONE / totalTasks` trong scope tương ứng. Tổng danh mục là tỷ lệ đếm gộp; API trả tử số/mẫu số, UI làm tròn để hiển thị. Mẫu số 0 hiển thị **Chưa có Task** và tỷ lệ `null`. Chỉ số V4 trong Sprint đang chọn tiếp tục dùng mẫu số riêng. |
| Risk từng Project | Lấy assessment hợp lệ có thứ tự mới nhất tại `asOf`, gồm trạng thái, ngày, model/version và stale reasons. Lượt unscored mới hơn vẫn là latest; score cũ còn đọc trong lịch sử. Chỉ score `scored` hiển thị phần trăm với nhãn **PROPOSED DEMO**. |
| Chưa đánh giá, cũ và hết lưu trữ | Đếm riêng Project chưa từng lưu từ khi bật 011; Project có latest còn lưu và có ít nhất một stale reason; Project từng có lượt nhưng hết retention. Project hết lưu giữ nhãn riêng và có thể cần đánh giá lại. Thuộc tính stale có thể đi cùng `scored` hoặc unscored. |
| Cần chú ý | **TBD** đề xuất lý do theo thứ tự ưu tiên `missing_deadlines`, latest stale hoặc hết lưu trữ, chưa đánh giá, có Task `BLOCKED`. Mỗi Project xuất hiện một lần, hiện mọi lý do, sắp theo lý do ưu tiên rồi Project ID để ổn định. Top 10 đề xuất, có số Project thỏa điều kiện trên toàn scope và lối mở Project thật ở tab Risk hoặc Sprint & Task theo lý do. |

Tổng scope độc lập với trang dự án đang xem. Nếu sau này cần nhãn cao/trung bình/thấp, ngưỡng là **PROPOSED DEMO**, chưa calibration và phải được duyệt. Đề xuất P0 dùng lý do vận hành, hiển thị score theo Project và bỏ chỉ số xác suất toàn danh mục. Trung bình score giữa các Project không có nghĩa là xác suất trễ toàn danh mục.

Thiết kế SQL dùng scope owner làm đầu vào, gom Sprint/Task và chọn latest theo Project trước khi join để tránh nhân bản đếm. Dùng số truy vấn cố định trong snapshot đọc ngắn; gom cặp `status/dueDate` theo Project có latest còn lưu và tính cùng fingerprint như khi POST. Đối chiếu kế hoạch truy vấn và kích thước nhóm trên MariaDB/MySQL thử nghiệm, gồm Project rỗng, hai PM và data lớn. Mục tiêu P0 là tính chính xác và tránh N+1; SLO, dung lượng và giới hạn nhóm cần khóa ở Gate 2. [Entity Project](../../backend/src/projects/project.entity.ts) · [Entity Sprint](../../backend/src/sprints/sprint.entity.ts) · [Entity Task](../../backend/src/tasks/task.entity.ts).

## 8. Migration, dung lượng và retention

- Đề xuất migration additive trên InnoDB cho assessment và request ledger, FK kiểu đồng nhất với UUID hiện có, `RESTRICT` tới Project và chính sách actor cần duyệt cùng vòng đời tài khoản. Thêm marker tối thiểu theo Project, ví dụ `risk_assessment_presence(projectId, firstPersistedAt)`, chỉ phục vụ phân biệt đã từng đánh giá khi lịch sử đã hết hạn. Cập nhật marker cùng transaction ghi assessment. Kiểm quyết định xóa Project/tài khoản nếu tương lai có yêu cầu và giảm tiếp dữ liệu khi hết thời hạn đã duyệt.
- Chỉ mục chính đề xuất `(projectId, capturedAt, id)`, unique cho scope idempotency, index expiry/retention theo batch. Kiểm index `pmAccountId`, `sprints.projectId` và `tasks.sprintId` đang có trước khi thêm. Kiểm `NULL`, enum/status, số hữu hạn, chiều dài model và JSON bằng TypeORM/DTO cùng constraint DB phù hợp phiên bản. Giữ `synchronize: false` và `migrationsRun: false`. [Cấu hình DB](../../backend/src/database/database.config.ts).
- Schema bắt đầu trống. Không suy diễn dữ liệu lịch sử từ prototype, kết quả browser hoặc fixture 004/010. Đề xuất thử ngưỡng 10.000 Task hoặc 1 MiB request UTF-8 mỗi lượt, tối đa 64 KiB response AI, tối đa 8 KiB feature/XAI đã chuẩn hóa và model version tối đa 128 ký tự. Giới hạn được đo trên dữ liệu clone và cần duyệt, vì chạm ngưỡng có thể đổi hành vi caller 010. Ghi log có cấu trúc theo mã lỗi, ID nội bộ và thời gian, kèm metric timeout, drop XAI, mismatch, lỗi commit và replay; không lưu body thô. Hạn chế đọc vật hóa vô hạn bằng query tối đa `maxTasks + 1` trong lần chụp.
- Mức thử để ước lượng **TBD** gồm 180 ngày lịch sử, 7 ngày cửa sổ replay, lease thử 30 giây (phải dài hơn ngân sách read + 4 giây AI + persist), dọn theo batch có số hàng giới hạn. Retry tự động từ UI chỉ trong cửa sổ hỗ trợ. Khi ledger đã được dọn, key UUID cũ có thể được tiếp nhận như yêu cầu mới, vì vậy việc replay ngoài cửa sổ không có bảo đảm chống trùng. Dọn marker theo vòng đời Project và chính sách lưu vết được duyệt. Purge row/ledger theo thứ tự FK an toàn, thử job lặp và bảo vệ request đang chạy. Công thức sizing là lượt hợp lệ/ngày × ngày lưu × số byte trung bình đã đo, cộng index, ledger và backup. Ví dụ `200 × 180 × 4 KiB ≈ 141 MiB` dữ liệu assessment, chưa tính các phần cộng thêm. Đây là kịch bản sizing, chưa phải số đo môi trường.
- Khi triển khai, diễn tập backup/restore và migration trên clone 010. Kiểm timestamp/ngày round-trip, reconcile DDL/ledger sau lỗi, digest bảng legacy và khả năng chạy app 010 với schema additive. Rollout theo DB → Backend đã hỗ trợ cả caller cũ và mới → UI; chỉ bật ghi khi các instance Backend sẵn sàng, tránh có đường chạy POST qua node cũ làm hổng lịch sử. Rollback app giữ bảng 011 để phục hồi và ghi rõ khoảng gián đoạn. `down` xóa dữ liệu 011 nếu có dữ liệu, chỉ kiểm trên clone và cần phương án restore trước thao tác thực tế. Lượt audit này không chạy migration hoặc thao tác trên database người dùng.

## 9. Kế hoạch UI · PROPOSED UI

| Bề mặt | Component và hành vi đề xuất | Nguồn nghiệm thu |
| --- | --- | --- |
| Tổng quan PM `#overview` | Thêm `PortfolioOverview` bên trong V4 shell, dùng `PageHeading`, panel số liệu, `Pagination` và bảng/card responsive. Giữ đường vào danh sách và công cụ Project thật. Chỉ số, latest và lý do chú ý dùng API. Phân biệt chưa có Project, Project rỗng, chưa đánh giá, unscored, stale và kết quả hết lưu. Lỗi API có retry, không thay bằng số 0 giả. | `US-07`, `AC-US-07-01`, V4 Tổng quan Workspace, P0.3. |
| Tab Risk của Project | Mở rộng `ProjectRiskAssessment` bằng latest bền vững, thời gian server và stale reasons. Sau POST mới refresh dữ liệu đọc. Giữ kết quả gần nhất đang hiển thị nếu lần đánh giá mới lỗi và báo lỗi của lượt mới ở vùng riêng; thêm đối chiếu cho outcome unknown. | `US-01`, `AC-US-01-02/03/04`, `AC-004-02/03`, `AC-010-09`. |
| Lịch sử và chi tiết | Thêm `RiskAssessmentHistory` và `RiskAssessmentDetail` trong khu vực Risk, tách khỏi tab lịch sử Decision/Apply. Hiện loading, rỗng, error/retry, danh sách có trang và chi tiết có snapshot timestamp, model version, ngày, counts, nguồn feature và XAI. Dùng trình bày XAI hai chiều của V4, có nhãn cho contribution bằng 0 và feature vắng. | `US-01`, `AC-004-06/07/08`, `AC-010-09`, P0.2. |
| So sánh trước/sau | `RiskAssessmentComparison` cho chọn hai lượt cùng Project, xác định base/target, có đổi chiều. Hai cột trên desktop và xếp dọc trên mobile. Nêu ngày, model, lý do không có delta và đơn vị điểm phần trăm/logit. Delta diễn tả biến động của snapshot và điểm mô hình, chưa chứng minh quan hệ nhân quả. | `AC-US-01-04`, `AC-004-06/07`, P0.2. |

Giữ shell, luồng đăng nhập, paths V4 và các tab nghiệp vụ. Kiểm bàn phím, focus khi đổi chi tiết, thông báo loading/error, nhãn trạng thái đọc được khi không có màu và bố cục 1366×768, 390 px. [V4 đã duyệt](../../specs/008-professional-ui-ux/visual-refinement-v4.md) · [Điều hướng Project](../../frontend/src/projects/projectNavigation.ts).

## 10. Acceptance test matrix đề xuất

Các ca dưới đây dành cho triển khai sau khi duyệt; kết quả hồi quy baseline ở §12.

| Ca | Given / When / Then quan sát được | Mức kiểm |
| --- | --- | --- |
| AT-011-01 · P0.1 | Project với Task D, D+1, D+7, D+8, DONE và hạn `null`. Ba lượt khác nhau trả đủ ba status; DB có ID/actor/ngày/count/version đúng, chỉ `scored` có probability; SHA-256 khớp bytes upstream thật. | Unit parity, HTTP, MariaDB, FastAPI. |
| AT-011-02 · P0.1 | XAI đủ năm feature, bằng 0, thiếu, sai schema hoặc khác snapshot. Chỉ XAI hợp lệ được giữ; core hợp lệ vẫn đọc được với provenance phù hợp. Sai Project/count/status, JSON, upstream HTTP, timeout hoặc vượt giới hạn không tạo assessment. | RiskClient, FastAPI, HTTP, đọc SQL. |
| AT-011-03 · P0.1/P0.2 | Anon, HR, DEV và PM B gọi POST/list/detail/compare/replay của PM A. Guard và owner lọc đúng với request hợp lệ/sai Origin; ở Project của A, truyền ID assessment từ Project B trả 404. Dashboard hai PM có tập Project và số đếm tách biệt; ca bị chặn không gọi AI hoặc leak dữ liệu. | HTTP, hai persona PM trên clone, kiểm `no-store`. |
| AT-011-04 · P0.1/P0.3 | Dùng barrier tại FastAPI, DEV commit `DONE` giữa capture và persist. Snapshot, feature và hash khớp đầu vào cũ; GET sau đó thấy tiến độ mới và `TASK_INPUT_CHANGED`. Đổi assignee/giờ hoặc trả A→B→A tuân theo quy tắc fingerprint. | MariaDB, FastAPI, Chrome. |
| AT-011-05 · P0.1/P0.2 | Hai key khác nhau; A chụp trước B nhưng A commit sau. Cả hai có ID, latest vẫn B; xử lý cả timestamp trùng nhau. In-flight DB instrumentation xác nhận transaction capture đã đóng và Task writer có thể commit. | HTTP/MariaDB với barrier. |
| AT-011-06 · P0.1 | Cùng key đồng thời, retry sau mất response, cùng key ở Project khác, key hết hạn và lease hết. Trong scope/cửa sổ chỉ một assessment, replay đúng ID, worker quá hạn không ghi. Khởi động lại hoặc hết phiên không làm triệt tiêu kiểm quyền. | HTTP, MariaDB, đếm lượt AI. |
| AT-011-07 · P0.1 | Tiêm lỗi insert, lỗi giữa insert và mark completed, và mất xác nhận sau commit. Kiểm rollback marker/bản ghi, 503 có đúng nghĩa, replay đối chiếu đúng ID khi commit đã xảy ra và không sinh lượt trùng. | MariaDB, HTTP, kiểm DB sau sự cố. |
| AT-011-08 · P0.1/P0.2 | Lượt chụp ở 23:59:59 và xong sau 00:00 theo Việt Nam. Giữ đúng ngày/cửa sổ và stale reason đổi ngày. Vô hiệu account hoặc thu hồi session trong lúc inference thì transaction ghi từ chối. | Đồng hồ cố định, HTTP/MariaDB. |
| AT-011-09 · P0.2 | Có đủ dữ liệu qua nhiều trang. Reload và đăng nhập lại vẫn thấy đúng lịch sử. Cursor có nhóm timestamp trùng không trùng ID; cursor sai hoặc thuộc Project khác bị từ chối. Lượt mới commit muộn lấy được sau refresh trang đầu. | HTTP, Chrome. |
| AT-011-10 · P0.2 | Cặp cùng model/schema và cặp khác model/schema, unscored, XAI thiếu. Kiểm phép trừ có chiều, điểm phần trăm, delta feature/contribution có đơn vị, lý do bị giới hạn và snapshot bất biến. | Unit hợp đồng, HTTP, Chrome. |
| AT-011-11 · P0.3 | Fixture hai PM, nhiều Sprint gồm rỗng, bốn status, Project zero Task, chưa đánh giá, latest unscored, latest cũ và hết lưu. Đối chiếu tổng, mẫu số, page-independent totals, top chú ý và links với SQL. Mount, tải lại và xem lịch sử gọi 0 lần FastAPI. | MariaDB, spy upstream, Chrome. |
| AT-011-12 · P0.1/P0.3 | Nâng schema clone 010, mô phỏng lỗi DDL một phần, chạy lại migration/restore, kiểm purge batch và marker. Dữ liệu App 010 giữ digest và schema additive tương thích rollout. | MariaDB, TypeORM, kế hoạch thực thi truy vấn. |
| AT-011-13 · P0 | UI 010 → Backend 011, UI 011 → Backend 010 và end-to-end phiên bản mới. Kiểm phản hồi 004, 347/347 hồi quy, Auth/Allocation/Task invariant và checksum AI. Kiểm Chrome 1366×768/390 px với loading/empty/error/stale, session switch và response đến muộn. | Regression, HTTP, Chrome, FastAPI. |

## 11. Công sức và quyết định cần duyệt

Ước lượng theo ngày công sau Gate 1, dựa trên tái sử dụng module, guard, UI V4 và runner clone đang có. Chưa bao gồm thời gian chờ duyệt, vận hành production hoặc thay đổi yêu cầu sau Gate 2.

| Hạng mục | Ngày công |
| --- | ---: |
| Khóa nghiệp vụ và hợp đồng Gate 2 | 1–2 |
| Snapshot, storage, migration, idempotency và consistency | 3–5 |
| API đọc lịch sử, chi tiết và comparison | 1–2 |
| Portfolio API, định nghĩa metrics và đo truy vấn | 2–3 |
| UI V4, lịch sử, chi tiết, so sánh và dashboard | 3–4 |
| Nghiệm thu clone/Chrome/FastAPI, hồi quy và tài liệu | 3–4 |
| **Tổng P0** | **13–20** |
| P1 nếu duyệt đầy đủ, ước lượng riêng | 4–8 |

| Quyết định | Khuyến nghị và câu hỏi cần khóa ở Gate 2 |
| --- | --- |
| D011-01 · Phạm vi sản phẩm | Duyệt P0.1–P0.3 cho PM owner, giữ P1 có cổng riêng. Bổ sung US/AC nguồn cho persistence, danh mục và độ mới. Giữ `AC-US-01-01` ở trạng thái OPEN. |
| D011-02 · Dữ liệu và lifecycle | Chọn phương án B, actor disclosure/FK và retention cho assessment, ledger, marker; duyệt ý nghĩa khi hết hạn, cách xử lý yêu cầu xóa và yêu cầu tái hiện payload. |
| D011-03 · Thời gian và so sánh | Chốt thứ tự latest theo timestamp snapshot, semantics A→B→A, stale theo Task/ngày/policy, nhận diện model hiện hành và tiêu chí tương thích probability/feature/XAI. |
| D011-04 · Hợp đồng ghi và rollout | Chốt key tùy chọn cho caller 010, giới hạn lease/replay, HTTP lỗi ghi và retry; chọn ngân sách payload/response, giới hạn đồng thời, cách đo latency và trình tự rollout/rollback. |
| D011-05 · Danh mục và UI | Duyệt công thức tiến độ với zero Task, thứ tự lý do cần chú ý, số mục, filter đưa vào P0 nếu có và nhãn V4. Chốt giữ P0 không có ngưỡng điểm nếu chưa hiệu chuẩn. |
| D011-06 · Nghiệm thu | Duyệt fixture hai PM, barrier cho concurrency, môi trường MariaDB độc lập, tiêu chí parity/SQL/Chrome và các AT trước khi triển khai. |

## 12. Kiểm chứng Gate 1 và bàn giao

Hồi quy chạy lại trên Windows ở `1f532f3`, với Node 24.22.3 từ launcher local và Python 3.12.9 trong `ai-service/.venv`.

| Lớp | Lệnh hoặc script đã chạy từ thư mục tương ứng | Kết quả |
| --- | --- | ---: |
| Frontend | Lệnh `node --test` theo `scripts.test` trong `frontend/package.json` | 65/65 |
| Backend unit | `node ./node_modules/vitest/vitest.mjs run` | 213/213 |
| Backend HTTP E2E với test doubles | `node ./node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts` | 54/54 |
| AI | `.venv/Scripts/python.exe -B -m unittest discover -q` | 15/15 |
| **Tổng** | | **347/347** |

Lượt này kiểm diff và liên kết Markdown. Chrome, MariaDB và FastAPI qua mạng thật dẫn lại từ nghiệm thu 010, gồm hai snapshot trước/sau cập nhật DEV và ca response đến muộn. Chưa chạy lại các ca runtime đó trong Gate 1. Các hợp đồng và nghiệm thu 011 ở trên chờ Technical Lead quyết định D011-01–D011-06 trước khi lập hồ sơ Gate 2. [Minh chứng runtime 010](../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

**GATE 1 READY — AI RISK INTELLIGENCE & PORTFOLIO DASHBOARD**

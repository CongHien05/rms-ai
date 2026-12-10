# Milestone 013 — Data Audit

**Phạm vi** · Audit schema/mã nguồn trên `f46e9d6dfa068cdda6ea9ed032b27fc817308303`, tái sử dụng sau khi Git xác nhận baseline `4cd3f96fd330935644e86a08b264a7a5288b26db` chỉ đổi README.

**Kiểm chứng** · Không có truy vấn DB trực tiếp trong lượt audit. Chưa đo độ phủ, class balance hoặc chất lượng dữ liệu thật. Số liệu Enterprise Showcase là bằng chứng lịch sử.

## Inventory và bằng chứng nguồn

| Dữ liệu | Schema và ý nghĩa hiện hành | Bằng chứng |
| --- | --- | --- |
| Employee, Skill, EmployeeSkill | `employees` có ID và tên. `skills` có ID và tên Skill. `employee_skills` là quan hệ cặp ID. Account liên kết Employee cung cấp role và trạng thái hoạt động. | [Employee](../../backend/src/employees/employee.entity.ts) · [Skill](../../backend/src/skills/skill.entity.ts) · [EmployeeSkill](../../backend/src/employee-skills/employee-skill.entity.ts) · [UserAccount](../../backend/src/auth/user-account.entity.ts) |
| EmployeeAvailability | `employee_availability` có Employee–Week, `declaredHoursExact`, revision, `updatedAt`. Mốc cập nhật của row hiện tại thiếu chuỗi các giá trị trước đó. | [Entity](../../backend/src/employees/employee-availability.entity.ts) · [Migration 012](../../backend/src/database/migrations/1791290000000-add-weekly-employee-availability.ts) |
| Project, Sprint, Task | Project có PM owner, Sprint thuộc Project, Task thuộc Sprint. Task có trạng thái hiện tại, `dueDate` và `estimatedHours` nullable, một assignee nullable và `workflowRevision`. | [Project](../../backend/src/projects/project.entity.ts) · [Sprint](../../backend/src/sprints/sprint.entity.ts) · [Task](../../backend/src/tasks/task.entity.ts) · [Migration 010](../../backend/src/database/migrations/1791270000000-add-task-assignment.ts) |
| ProjectAllocation | `project_allocations` lưu Project, Employee, Skill, tuần, giờ exact, decision ID và thời điểm Apply. Allocation theo tuần cấp điều kiện nghiệp vụ cho Assign khi đúng Project và tuần, chưa phân rã giờ đến từng Task. | [Allocation](../../backend/src/projects/allocations/project-allocation.entity.ts) · [Tasks service](../../backend/src/tasks/tasks.service.ts) · [Migration 006](../../backend/src/database/migrations/1791260000000-add-apply-allocation.ts) |
| PMDecision | `pm_decisions` lưu lựa chọn, timestamp và snapshot tác động giả định. Decision và Apply có bằng chứng tồn tại riêng. | [PMDecision](../../backend/src/projects/decisions/pm-decision.entity.ts) · [Migration 003](../../backend/src/database/migrations/1791250000000-add-pm-decisions.ts) |
| RiskAssessment | `risk_assessments` lưu lần đánh giá, timestamp, model, snapshot và XAI theo Project. Snapshot Risk gửi status/dueDate từng dòng và thiếu khóa Employee–Task cùng lịch sử sự kiện. | [Risk entity](../../backend/src/projects/risk-assessment.entity.ts) · [Risk snapshot](../../backend/src/projects/risk-snapshot.ts) · [Migration 011](../../backend/src/database/migrations/1791280000000-add-risk-assessments.ts) |
| Assignment history và task outcome history | Task writer cập nhật bản ghi Task và revision. Không thấy entity/migration ghi assignment episode, `assignedAt`, `completedAt` cấp Task hoặc chuỗi chuyển trạng thái. | [Task writer](../../backend/src/tasks/task-writer.service.ts) · [Task workflow](../../backend/src/tasks/task-workflow.ts) · [Migration 010](../../backend/src/database/migrations/1791270000000-add-task-assignment.ts) |
| Seed và Enterprise Fixture | Seed tạo dữ liệu minh họa. Enterprise runner đặt estimatedHours, hạn và trạng thái theo fixture, chạy luồng phân bổ và giao Task cho nhóm phù hợp. Báo cáo trước ghi 360 Task, 224 Task được giao và 106 Risk Assessment. | [Showcase seed](../../backend/src/database/seed-showcase.ts) · [Fixture](../../scripts/showcase/enterprise-fixture.json) · [Runner](../../scripts/showcase/seed-enterprise.mjs) · [Báo cáo Enterprise](../../chapter-09-ai-technical-documentation/docs/enterprise-showcase-report.md) |

## Ma trận khả dụng

| Feature | Ý nghĩa nghiệp vụ | Bảng/tệp nguồn | Có sẵn? | Chất lượng | Xử lý thiếu | Leakage risk | Thay đổi cần thiết |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Skill match | Employee có kỹ năng yêu cầu | `skills`, `employee_skills` | Có tại lúc đọc | Liên kết nhị phân; Task thiếu field required Skill | PM xác nhận Skill. Thiếu xác nhận thì chưa chấm | Quan hệ được thêm sau thời điểm dự đoán | Chụp Skill và nguồn xác nhận đúng thời điểm |
| Experience years | Kinh nghiệm công việc | `employees` | Chưa có | Thiếu nguồn | Ngoài feature P0 | Tính bằng thông tin sau cutoff | Chỉ bổ sung với nguồn và rubric được duyệt |
| Skill proficiency | Mức thành thạo Skill | `employee_skills` | Chưa có | Thiếu rubric, mốc hiệu lực | Dùng Skill match cho lọc | Đo sau outcome | Hoãn |
| Historical completed tasks | Số Task hoàn thành trước mốc | `tasks.status`, `assigneeEmployeeId` | Chỉ ảnh hiện tại | Thiếu episode và thời điểm DONE | Unknown khi thiếu lịch sử | Dùng DONE/assignee tương lai hoặc chính Task mục tiêu | Đếm episode chín có thể quy kết |
| Historical on-time rate | Tỷ lệ episode đúng hạn trước mốc | Task workflow | Chưa suy ra đáng tin cậy | Thiếu deadline gốc và trạng thái tại cutoff | Unknown nếu thiếu quan sát. Cold-start có bộ kiểm riêng | Dùng outcome chưa chín hoặc sau mốc | Ghi cohort và tính từ episode đã chín |
| Similar task experience | Lịch sử công việc tương tự | `tasks.title`, Sprint, Project | Chưa đủ | Tiêu đề tự do, thiếu taxonomy và episode | Ngoài feature P0 | Sửa phân loại sau kết quả, trùng Task | Hoãn đến khi có taxonomy và provenance |
| Remaining weekly hours | Quỹ chưa phân bổ của tuần | `employee_availability`, `project_allocations` | Suy ra tại lúc đọc | Giờ exact, xét mọi Allocation cùng Employee–Week. Thiếu khác với 0 | Tách `MISSING`, `EXHAUSTED`, `OVER_ALLOCATED` | Dùng declaration hoặc Allocation sau mốc | Chụp quỹ và các thành phần tại lúc đọc |
| Workload ratio | Giờ đã phân bổ chia giờ khai báo | Hai bảng capacity | Suy ra khi mẫu số dương | Đo cam kết giờ phân bổ | Unknown khi thiếu mẫu số hoặc mẫu số 0 | Gộp Allocation tương lai vào đặc trưng quá khứ | Chụp tử số/mẫu số cùng tuần và mốc |
| Active task count | Số Task chưa DONE đang giao | `tasks` | Suy ra tại lúc đọc | Đếm số việc, thiếu định lượng giờ dành cho mỗi việc | Chỉ ghi 0 khi nguồn bao phủ đầy đủ | Dùng assignee/status sau mốc | Chụp count với phạm vi rõ và loại Task mục tiêu khỏi workload nền |
| Task complexity | Độ khó Task | `tasks` | Chưa có | Estimated hours có ngữ nghĩa riêng | Ngoài feature P0 | Suy độ khó từ thời gian hoàn thành sau đó | Hoãn đến khi có rubric |
| Estimated hours | Giờ ước lượng cho Task | `tasks.estimatedHours` | Có, nullable | Có thể đổi. P0 cần hữu hạn, dương | Thiếu thì Task ngoài điều kiện chấm | Giá trị sửa sau mốc | Chụp giá trị và revision |
| Deadline và thời gian đến hạn | Ngày hạn và thời lượng lập kế hoạch | `tasks.dueDate` | Có, nullable | Dạng date, có thể đổi | Thiếu/quá hạn/ngoài tuần thì ngoài P0 | Dùng deadline sau gia hạn | Chụp hạn, timezone, ngày thực hiện và lịch sử đổi |
| Assigned timestamp | Mốc bắt đầu episode | Task writer | Chưa có | Revision chỉ thể hiện phiên bản | Unknown cho lịch sử cũ | Dùng nhầm `appliedAt` hoặc mốc extract | Ghi timestamp và revision khi giao |
| Completed timestamp | Mốc sự kiện DONE cấp Task | Task workflow | Chưa có | `risk_assessments.completedAt` chỉ thuộc lượt đánh giá Risk | Không gán outcome nếu thiếu bằng chứng | Dùng DONE hiện tại hoặc dữ liệu Risk để suy thời điểm | Ghi transition DONE/reopen trong lịch sử |
| Assignment snapshots | Ngữ cảnh trước lúc giao | Task workflow, Decision và Risk snapshot | Chưa có snapshot Employee–Task | Snapshot hiện hành phục vụ mục đích khác | Thu thập từ rollout | Join theo row mới nhất hoặc episode sai | Lưu snapshot tối thiểu, thời gian và schema/provenance |

## Capacity, chất lượng và nhãn

`RemainingAvailabilityService` tính quỹ theo Employee–Week từ declaration trừ tổng giờ đã Apply. Task Assignment kiểm tồn tại Allocation dương đúng Project và tuần hiện hành cùng trạng thái DEV và revision. Nguồn này chưa cho biết Allocation đã dùng cho Task nào hoặc còn bao nhiêu giờ dành cho Task. D013-05 đề xuất loại ứng viên đã có Allocation cùng Project–Week khỏi lát cắt AI, so remaining exact với estimate và dùng số Task đang mở làm thông tin bối cảnh. Ghi giờ dành riêng cho Task thuộc phạm vi mở rộng. [Capacity service](../../backend/src/employees/remaining-availability.service.ts) · [D013-05](decisions.md#d013-05--lát-cắt-capacity-gate-2)

Eligibility và Skill match cần có dù Employee chưa có lịch sử. **Cold-start** là thiếu quan sát phù hợp cho người mới hoặc bối cảnh mới. **Unknown** là dữ liệu không có hoặc chưa xác định được. **Zero** là giá trị đo được bằng 0 trong phạm vi đã kiểm chứng. Tỷ lệ đúng hạn khi mẫu số 0 là unknown. Trạng thái DONE hiện tại thiếu bằng chứng thời gian để backfill.

Nhãn chỉ hình thành khi trạng thái tại deadline gốc và người chịu trách nhiệm trong episode đều có thể truy vết. Chỉ quan sát được outcome của người được giao. Dữ liệu chịu selection bias theo cách PM chọn người, kiểu Task và quyền tiếp cận cơ hội; không dùng ứng viên chưa được chọn làm negative. Không tính feature lịch sử từ outcome xảy ra sau prediction timestamp hoặc từ chính episode cần dự đoán.

## Thu thập tối thiểu đề xuất

- Lưu episode cùng timestamp và revision lúc giao, deadline snapshot, snapshot feature trước giao và provenance. Lưu inference timestamp, model version và nguồn khi có liên kết hợp lệ với lượt đề xuất. Khi ngữ cảnh đổi, giữ snapshot lúc dự đoán và lúc giao riêng biệt.
- Ghi chuyển trạng thái, DONE/reopen, thay deadline, reassignment/unassignment và kết quả quan sát có cutoff. Dùng tính nhất quán của luồng ghi Task để truy nguyên sự kiện và loại ghi trùng khi gửi lại. Thu thập từ ngày logging có hiệu lực.
- Đề xuất pseudonymization cho dữ liệu phân tích, giữ mapping định danh trong phạm vi được cấp quyền và kiểm soát export. Retention, xóa, phạm vi đọc và export tiếp tục TBD-013-03. Tên, ID nhân sự và thuộc tính cá nhân không liên quan nằm ngoài tập feature. [Quyết định](decisions.md#tbd-013-03--quản-trị-snapshot-và-outcome)

Đối chiếu · [Đặc tả](spec.md) · [ML Feasibility](ml-feasibility.md) · [Quyết định](decisions.md)

# Milestone 009 — HR & DEV Workspace Completion — Gate 1

**Ngày 05/12/2026 · GATE 1 READY — HR & DEV WORKSPACE COMPLETION**

Hồ sơ audit đã đủ để Technical Lead review. **Điểm chặn triển khai Gate 2 là release 008 chưa merge vào `main` và phạm vi 009 chưa được duyệt.** Người phụ trách đã chọn 009 cho HR maintenance và DEV personal allocations, sau đó mới làm Task Assignment ở 010. Theo prompt Gate 1, Codex đối chiếu yêu cầu, rà mã, chạy lại hồi quy và kiểm bằng Chrome với showcase. Các mục gắn **PROPOSED** hoặc **TBD** là quyết định chờ duyệt.

## 1. Git baseline và release status

| Kiểm tra | Kết quả ngày 05/12 |
| --- | --- |
| Local branch, HEAD, working tree | `codex/008-professional-ui-ux`, HEAD `e2400b8e11c1ad4c5e84d6ca2917a080b04ee2c4`. Lúc bắt đầu có 43 mục thay đổi/chưa theo dõi, gồm frontend V4, seed showcase và hồ sơ 008. V4 được audit trên cây làm việc này. |
| `origin/main` | Ref local và GitHub cùng SHA `e2400b8…`, merge PR #29 của 007. Git CLI trực tiếp không kết nối được cổng 443. Connector GitHub đọc được commit `main` và truy vấn PR theo head `codex/008-professional-ui-ux` trả rỗng. [Commit trên GitHub](https://github.com/CongHien05/rms-ai/commit/e2400b8e11c1ad4c5e84d6ca2917a080b04ee2c4) |
| Release 008 | Tài liệu xác nhận **VISUAL REVISION V4 — READY FOR FINAL APPROVAL**. So với `main` trên GitHub, V4 chưa merge. Trạng thái nghiệm thu nội bộ trong V4 và trạng thái release là hai mốc riêng. [Kế hoạch 008](../../specs/008-professional-ui-ux/plan.md) · [Hồ sơ V4](../../specs/008-professional-ui-ux/visual-refinement-v4.md) |
| Regression thực tế trên V4 | **326/326** đạt. Frontend 61, Backend unit 198, HTTP E2E có test double 52, AI 15. Frontend và Backend lint đạt. TypeScript/Vite build frontend và TypeScript emit backend đạt với đầu ra tạm. Ba SHA-256 khớp tham chiếu 004. Lượt test dùng Node 24.14.1 và dependency local có sẵn. Build dùng Node 24.22.3 trong dải Quickstart 007. Fresh install chưa chạy trong audit. [Quickstart 007](../../specs/007-mvp-finalization/quickstart.md) · [Checksum 004](../../specs/004-ai-risk-prediction-enhancement/quickstart.md) |

### Showcase dataset, XAMPP và startup

**RT-09** là bằng chứng chạy lại trong lượt này. **RT-008/007** là lần chạy đã ghi trong hồ sơ tương ứng. **CODE** là kết quả đọc mã hiện hành. **AUTO** là tập hồi quy chạy lại, với HTTP E2E có test double.

- **RT-09 · môi trường.** Chrome 158.0.8127.108 ở 1366×768, Vite `127.0.0.1:5195`, NestJS `3021`, FastAPI `8021`, MariaDB 10.4.32 trên `127.0.0.1:33321`. Vite và hai health endpoint trả 200. `SELECT DATABASE(), VERSION(), @@port` xác nhận schema review `rms_ai_showcase_008_309fc60d` có 8 migration, 12 Employee, 10 Skill, 35 EmployeeSkill, 4 UserAccount, 7 Project, 5 Sprint, 18 Task và 0 Decision/Allocation/ApplicationResult. Đếm lại sau smoke cho kết quả như cũ. Đăng nhập/đăng xuất dùng phiên thử nghiệm của schema này.
- **RT-09 · HR/DEV.** Chrome chạy qua Tổng quan → Nhân sự/Kỹ năng của HR và Tổng quan → Kỹ năng → Công việc của DEV. HR thấy tuần `2026-11-30`, phân biệt `EXHAUSTED` với ba số 0 và `MISSING` với declared/remaining null. GET Employee, Skill, link và Availability đều trả 200 đúng role. Ba POST HR trả 400 với input sai. PATCH Availability dự kiến trả 404 trên baseline. DEV thấy hồ sơ, 4 Skill, `workContext.status=unavailable` và `Cache-Control: no-store`. Query tự khai Employee trả 400. DEV gọi danh mục HR, Project và lịch sử Apply của PM trả 403. HR/DEV gọi POST Decision và Apply đều trả 403. PM gọi Availability của HR trả 403.
- **RT-09 · PM.** Qua API cùng Origin trong Chrome trên Project showcase **Hệ thống cổng thanh toán**, Risk trả `scored`, Recommendation cho Thanh toán có 3 ứng viên, Optimization đáp ứng 5 giờ với thiếu 0. What-if trả `available`, snapshot còn `16e0` đúng ứng viên. Decision/Apply hợp lệ thuộc lượt Chrome trước. SQL đọc lại schema minh chứng `rms_ai_showcase_008_ecf36896` xác nhận 2 Decision và 1 Allocation `2e0` của Employee có khai báo 16 giờ tuần đó. **RT-008** ghi 14 giờ còn lại trên HR, Apply lặp trả cùng bản ghi và hồ sơ DEV giữ trạng thái thiếu ngữ cảnh Công việc. Ba POST HR thành công có bằng chứng **RT-007**. Lượt này xác minh validation thật cùng các unit/HTTP E2E tương ứng. [Audit 007](milestone-007-product-audit.md) · [Chrome V4](../../specs/008-professional-ui-ux/visual-refinement-v4.md)
- **CODE + kiểm tiến trình · startup.** XAMPP tại `D:/ADMIN/App/xampp`; `mysql/bin/my.ini` cấu hình `3306` và datadir `mysql/data`, có `mysqld` lắng nghe. Instance showcase đã chạy riêng trên loopback `33321`. `.local/PREPARE-DEMO.bat` và `prepare-rms-demo.cjs` chuẩn bị schema demo **007** qua XAMPP `3306`. `.local/START-RMS-AI.bat` gọi `RMS-AI.bat` cho ba dịch vụ ở `8001/3000/5173`, dùng file môi trường demo và Vite proxy. V4 dùng script showcase riêng, cổng và schema riêng, cùng user DB giới hạn theo schema. Đã đọc cấu hình các script và kiểm instance V4 đang chạy. Việc khởi chạy lại, migration và seed mới thuộc hồ sơ 007/008, không được lặp trong Gate 1. [Hướng dẫn 007](../../specs/007-mvp-finalization/quickstart.md) · [Seed showcase](../../specs/008-professional-ui-ux/visual-revision-v3.md)

Hai chênh lệch tài liệu cần giữ khi review. Spec 008 mô tả thay đổi frontend và hồ sơ, còn working tree V4 có thêm seed **local** trong Backend cùng test. Các controller HR và DEV đang dùng hợp đồng 002–006. PRD đặt mục tiêu DEV có Project/Sprint/Task được cấp, trong khi hợp đồng 002 và V4 chỉ có profile/skills với `workContext.unavailable`. [Spec 008](../../specs/008-professional-ui-ux/spec.md) · [Auth 002](../../specs/002-auth-rbac/contracts/auth-rbac-api.md)

## 2. Requirements traceability

| Nguồn yêu cầu | Trạng thái V4 | Mục tiêu 009 |
| --- | --- | --- |
| PRD phạm vi MVP HR, US-05, AC-US-05-01/02/03, TBD-01 | Xem có bằng chứng. AC-US-05-02 **PARTIAL** vì có API tạo/link, UI chỉ đọc và thiếu Availability write. | P0 đưa các thao tác tạo/link và khai báo vào workspace. Nghiệm thu downstream, tính hợp lệ và reload. Disposition AC-US-05-02 theo phạm vi được duyệt. |
| US-02, AC-US-02-01/02/03/05, TBD-03/04, FR của 005 | Cả hai luồng đọc Skill/link/quỹ còn lại. Có trạng thái không đủ dữ liệu. | Tính lại sau mỗi lần HR lưu. Giữ ranking/solver và hành vi kết quả rỗng. |
| US-03/04, AC-US-03-01/02/05 và AC-US-04-01/02/03/04/05/06/07, 001/003/006 | Luồng mô phỏng, quyết định và Apply được xác nhận theo hợp đồng từng milestone. | Giữ ranh giới ghi, freshness, replay và tính đúng quỹ khi HR thay đổi. |
| PRD quyền DEV, US-06, AC-US-06-01/02/03/04/05 | Profile và empty work context có bằng chứng. AC-US-06-02 **NOT IMPLEMENTED**, AC-US-06-04 **TBD**. | Allocation và quỹ tuần cá nhân là lát cắt chỉ đọc mới. AC-US-06-02 tiếp tục mở cho tới khi cung cấp đủ Project/Sprint/Task theo hợp đồng đã duyệt. |
| US-07, AC-US-07-01/02/03, AC-US-05-04, AC-US-06-05, D1–D3 của 002 | Role/ownership từ session và Backend. | HR chỉ bảo trì dữ liệu nguồn lực, DEV đọc cá nhân, PM giữ quyền Decision/Apply. |
| US-01, AC-US-01-01 | 004 có Risk/XAI synthetic ở phạm vi Task. Dự báo bàn giao Project còn mở. | 009 chỉ hồi quy Risk hiện hành. Đánh giá lại Risk sau tiến độ mới là dependency 010. |

[Constitution](../../.specify/memory/constitution.md) · [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories và quyết định đã duyệt](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md) · [Kế hoạch 007](../../specs/007-mvp-finalization/plan.md)

## 3. Capability matrix HR và DEV

Đường dẫn dưới đây là của NestJS. Browser dùng prefix `/api`.

| Capability | Backend | Frontend V4 | RBAC | Data model | Test evidence | Remaining gap |
| --- | --- | --- | --- | --- | --- | --- |
| Employees | `GET/POST /employees`, `GET /employees/:employeeId`. POST trim tên, tạo Employee. | `EmployeesView` dùng Availability directory, tìm theo tên/kỹ năng. | HR | `employees`, UUID, `displayName`, hai trường khai báo nullable. | AUTO validation/service/permission. RT-09 GET 200, POST sai 400. RT-007 tạo và đọc. | Form tạo, lỗi và reload. Rename P1. |
| Skills | `GET/POST /skills`, `GET /skills/:skillId`. Tên rỗng bị từ chối. | `HrSkillsView` tải và phân trang. | HR ghi/đọc chi tiết. Danh mục GET cho HR/PM. | `skills`, UUID, tên. Không có unique theo tên. | AUTO service/HTTP. RT-09 danh mục và chi tiết 200, POST sai 400. RT-007 tạo. | Form tạo và quy tắc trùng tên TBD. |
| EmployeeSkills | `GET/POST /employees/:employeeId/skills`. Kiểm hai bản ghi tồn tại và xung đột 409 khi link lặp. | Hiện liên kết trong danh sách HR và hồ sơ DEV. | HR qua directory. DEV chỉ qua endpoint cá nhân. | `employee_skills`, khóa kép `(employeeId, skillId)` và FK. | AUTO service và HR authorization. RT-09 GET 200, POST sai 400. RT-007 link. | Form chọn Skill, xử lý 409 và reload. Gỡ link P1 có điều kiện. |
| Availability | `GET /employees/availability` tổng hợp tuần hiện tại. Cặp khai báo được trả kèm để nhận biết tuần đang lưu. | HR hiện tuần, declared/allocated/remaining và trạng thái, có loading/lỗi/retry. | HR đọc danh mục. | Một cặp `availabilityWeekStart DATE NULL` và `availableHours DOUBLE NULL` trên Employee. | RT-09 Chrome + HTTP phân biệt 0/thiếu, PATCH 404. AUTO tính tuần. | API ghi và chính sách tuần. |
| RemainingAvailabilityService | `forEmployee(s)` nhận manager tùy chọn. JOIN Allocation theo Employee/tuần, cộng mọi Project/Skill bằng exact. | HR dùng capacity exact. PM dùng snapshot/kết quả. DEV chưa có capacity. | Qua service/route theo mỗi role. | `project_allocations(employeeId, weekStart)`, `hoursExact`. | AUTO missing/0/âm và biên số. RT-008 Chrome cùng SQL 16/2/14. RT-09 đọc lại Allocation. | Ghi HR cùng giao thức khóa, reuse trên DEV. |
| Resource Recommendation | `POST /projects/:projectId/resource-recommendations`, kiểm Skill/link/quỹ, xếp theo giờ hỗ trợ. | Luồng Nguồn lực, hiển thị thiếu dữ liệu hoặc không có ứng viên. | PM phụ trách. | Skill/link, khai báo và Allocation. Context ký theo tuple. | AUTO dịch vụ, RT-09 3 ứng viên trên fixture. | Xác nhận dữ liệu vừa tạo/lưu vào kết quả tính mới. |
| Resource Allocation Optimization | `POST /projects/:projectId/resource-optimizations`. Đọc snapshot `REPEATABLE READ`, giới hạn input và tính Max Flow exact. | Nhu cầu nhiều Skill, tổng đáp ứng/thiếu và đường sang What-if. | PM phụ trách. | Cùng nguồn quỹ, một Employee có một tổng capacity/tuần. | AUTO solver/backend, RT-09 5 giờ đáp ứng, 0 thiếu. | Hồi quy thay đổi Skill/link/Availability. |
| What-if | `POST /projects/:projectId/simulations` xác minh context, đọc lại link/quỹ và tính tác động giả định. | Kết quả exact, Decision chỉ mở từ mô phỏng hợp lệ. | PM phụ trách. | Snapshot/evidence ký, không ghi Allocation. | AUTO invalid/stale UI và HTTP. RT-09 mô phỏng trả `available`, số bảng nghiệp vụ giữ nguyên. | Xác nhận thay đổi giữa Recommendation, What-if và Decision. |
| ACCEPT / Apply Allocation | `POST …/decisions` lưu Decision sau kiểm freshness. `POST …/decisions/:decisionId/apply` ghi Allocation cùng ApplicationResult, GET đối chiếu và lịch sử. | Nút Apply riêng, phiếu kết quả và history theo Project. | Chủ Project hiện hành, role PM. | `pm_decisions`, evidence, `project_allocations`, `application_results`. | AUTO Decision, Apply và replay. RT-008 ACCEPT → Apply; RT-09 SQL 2 Decision/1 Allocation trên schema minh chứng. | Tích hợp concurrent HR update với hợp đồng 003/006. |
| DEV profile và skills | `GET /auth/me/employee` dùng `Principal.employeeId`, `DevProfileService` đọc Employee và Skills. | `DevWorkspaceView`, decoder kiểm `workContext.status === 'unavailable'`. | DEV có liên kết hợp lệ, self-only. | `UserAccount.employeeId` unique, liên kết Employee. | AUTO `dev-profile.e2e-spec.ts` và decoder, RT-09 Chrome/HTTP. | Giữ tương thích. |
| DEV personal allocations và capacity | Chưa có endpoint cá nhân cho hai dữ liệu này. Endpoint lịch sử Allocation hiện theo quyền PM. | Công việc hiện empty theo hợp đồng. Chưa có danh sách Allocation hoặc quỹ. | Đề xuất DEV self-only và quyền công bố trường chi tiết ở D3. | Có `projectId`, `employeeId`, `skillId`, `weekStart`, `hoursExact` trên Allocation. | CODE và RT-09: profile chỉ có ba trường cấp cao, route lịch sử PM trả 403 cho DEV. | Read endpoint, DTO/decoder, policy tên Project và UI. |

[Controller Employee](../../backend/src/employees/employees.controller.ts) · [Controller Skill](../../backend/src/skills/skills.controller.ts) · [EmployeeSkill service](../../backend/src/employee-skills/employee-skills.service.ts) · [RemainingAvailabilityService](../../backend/src/employees/remaining-availability.service.ts) · [Project routes](../../backend/src/projects/projects.controller.ts) · [DevProfileService](../../backend/src/auth/dev-profile.service.ts)

## 4. API và data model gaps

| Hạng mục | PROPOSED cho Gate 2 |
| --- | --- |
| HR create/link | Tái sử dụng ba POST. Validate tên trim, UUID, Skill tồn tại. Giữ 201 theo API hiện hành, 400 input sai, 404 bản ghi đích thiếu, 409 link lặp. Chốt giới hạn độ dài và chính sách trùng tên trước khi đổi DTO. `Employee` là hồ sơ nguồn lực. `UserAccount` là danh tính xác thực với lifecycle riêng của 002. Tạo Employee chỉ ghi `employees`. |
| HR Availability | Đề xuất `PATCH /employees/:employeeId/availability` chỉ HR, với tuần thứ Hai và giờ khai báo exact theo miền D1. Phản hồi khai báo và capacity tuần đã ghi sau commit. Giữ nguyên `GET /employees/availability` cho legacy. Cân nhắc GET theo tuần hoặc additive query theo lựa chọn D1, với tuần mặc định như hiện tại. TBD mã lỗi cho quỹ thấp, đổi tuần bị chặn, dữ liệu đã sửa và retry. |
| DEV profile mở rộng hay endpoint riêng | Thêm field tùy chọn vào response profile có thể tương thích miễn giữ nguyên `workContext.unavailable`. Cách đó gộp truy vấn/lỗi phân trang Allocation với profile và có nguy cơ làm hỏng decoder nếu đổi workContext. **Khuyến nghị** `GET /auth/me/allocations?weekStart=…` riêng, chỉ nhận tuần/phân trang hợp lệ, mặc định tuần hiện tại. Giữ profile hiện hành và giải mã payload mới riêng. |
| Payload DEV | Trả capacity cho tuần chọn và các dòng `{id, projectName, skillName, weekStart, hoursExact}` theo D3. Bản ghi đọc từ `project_allocations`, lọc `employeeId` từ Principal trước khi join và chọn cột. Phân trang ổn định nếu cần, với giới hạn server. Dùng cùng read snapshot cho danh sách và capacity để một lần Apply đồng thời không làm hai phần lệch nhau. |

## 5. Availability invariants

**PROPOSED invariant.** Với mọi Employee/tuần đã có Allocation, giữ được khai báo nền của tuần và `declared ≥ SUM(hoursExact)` trên tất cả Project và Skill. Thay đổi của HR giữ nguyên giờ, tuần và liên kết của từng bản ghi đã Apply. Dữ liệu cũ thiếu hoặc vượt quỹ phải được báo và sửa bằng khai báo đủ, qua quyết định nghiệp vụ rõ ràng.

| Tình huống | Đề xuất và hệ quả |
| --- | --- |
| Tuần hiện tại | Theo `getAvailabilityWeek`: thứ Hai đến Chủ nhật theo `Asia/Ho_Chi_Minh`. API xác thực ngày thực, định dạng `YYYY-MM-DD`, ngày thứ Hai và cửa sổ sửa theo giờ server. Ca biên Chủ nhật/Thứ Hai VN phải chạy với đồng hồ cố định. |
| Tuần tương lai và tuần cũ | 005 và Apply chấp nhận tuần hiện tại/tương lai theo điều kiện của chúng. Recommendation/What-if hiện kiểm thứ Hai hợp lệ. Với một slot, ghi tuần khác thay thế ngữ cảnh của tuần cũ, kể cả khi bảng Allocation còn dữ liệu. P0 một slot đề xuất ưu tiên nhập/sửa tuần hiện tại, chưa cho đặt trước tuần tương lai. Rollover chỉ cho phép khi slot cũ đã qua, không có Allocation tuần cũ, và người dùng hiểu khai báo cũ sẽ bị thay. Với slot tương lai có sẵn do seed/dữ liệu cũ, từ chối ghi đè tự động. |
| Slot cũ đã có Allocation | Từ chối rollover trên schema hiện tại. Cách này giữ lịch sử khai báo và cũng chặn HR khai báo tuần mới cho Employee đó. Nếu rollover qua nhiều tuần có Allocation là tiêu chí nghiệm thu, chọn bảng Availability nhiều tuần trước khi chốt phiên bản hoàn chỉnh hoặc chia mốc. |
| 0 và thiếu | `0` hợp lệ nếu tổng Allocation bằng 0, hiển thị `EXHAUSTED`. Thiếu hoặc sai tuần là `MISSING`, declared/remaining null. `allocated` vẫn lấy được từ Allocation cùng tuần khi thiếu. P0 nên bỏ thao tác xóa/clear. |
| Giá trị sai và giờ exact | Chấp nhận giờ không âm, hữu hạn, trong giới hạn và độ chính xác được duyệt. Từ chối null, âm, định dạng sai, quá ngưỡng, sai scale hoặc giá trị mất chính xác qua round-trip. Với `DOUBLE` cũ, giới hạn miền nhập và yêu cầu `decimalFromNumber` của số lưu bằng chính decimal đã chuẩn hóa. Dùng `parseDecimalHours`/`compareHours` thay vì cộng/trừ IEEE-754; dùng trường exact cho quyết định, number cho trường legacy. TBD giới hạn giờ và scale. |
| Giảm giờ | Cho phép giảm bằng tổng đã cấp, khi đó quỹ còn 0. Dưới tổng thì 409 và hiển thị tổng đang ràng buộc, yêu cầu tải lại và điều chỉnh. Không lấy `remaining` client gửi làm căn cứ. Khi phát hiện dữ liệu cũ `OVER_ALLOCATED` hoặc `MISSING` có Allocation, hiển thị lỗi dữ liệu, kiểm SQL và chỉ sửa đúng tuần với khai báo đủ theo D1. |

[Quy tắc tuần](../../backend/src/employees/availability-week.ts) · [Giờ exact](../../backend/src/employees/decimal-hours.ts) · [Hợp đồng Apply 006](../../specs/006-apply-allocation/contracts/apply-allocation-api.md)

## 6. Transaction và concurrency

**CODE.** Apply tại `READ COMMITTED` lấy khóa chia sẻ UserAccount của PM → khóa ghi Project → đọc Decision/replay → khóa ghi Employee → khóa ghi EmployeeSkill → đọc lại quỹ qua cùng manager → kiểm và ghi Allocation/ApplicationResult trong transaction. Unique theo `decisionId` giữ replay. Decision 003 dùng thứ tự account → Project → Employee → EmployeeSkill khi ghi mới, rồi kiểm quỹ exact. 005 dùng snapshot đọc nhất quán, trong khi Recommendation và What-if đọc lại ở thời điểm request. [Apply service](../../backend/src/projects/allocations/project-allocations.service.ts) · [Decision service](../../backend/src/projects/decisions/project-decisions.service.ts) · [Optimization input](../../backend/src/projects/optimization/optimization-input.service.ts)

- **PROPOSED HR update.** Kiểm role/Origin. Trong transaction `READ COMMITTED`, nếu cần kiểm lại account thì khóa account trước. Khóa `Employee FOR UPDATE`; đọc cặp khai báo và tổng Allocation của cả tuần được sửa lẫn tuần bị thay thế qua cùng manager; kiểm invariant và precondition rồi ghi và commit. Nhánh HR tránh lấy khóa Project sau Employee. P1 unlink dùng thứ tự Employee → EmployeeSkill và thủ tục kiểm an toàn đã duyệt. Khóa Employee là điểm đồng bộ chung kể cả khi chưa có Allocation nào cho tuần.
- **Hai thứ tự commit.** Nếu Apply giữ khóa trước, HR chờ rồi tính lại tổng đã cấp và bị từ chối khi giảm quá mức. Nếu HR giữ khóa trước và thay quỹ, Apply chờ rồi kiểm quỹ mới, trả lỗi thiếu/không đủ/vượt quỹ hoặc stale theo thứ tự của 006. Nếu quỹ exact còn khớp và mọi ràng buộc cùng đạt, Apply có thể ghi. Kiểm cả hai thứ tự, hai Project tranh cùng quỹ và số thập phân sát biên.
- **Lost update và deadlock.** Khóa giúp tuần tự hóa các transaction, còn hai form từ snapshot cũ cần precondition của khai báo (ví dụ đối chiếu cả tuần và giờ exact dưới khóa) để phát hiện ghi đè. Nếu cập nhật đổi rồi quay về giá trị cũ, precondition theo giá trị vẫn khớp. Nếu D2 yêu cầu phát hiện mọi lần sửa, cần version monotonic và đánh giá schema. Xử lý deadlock/lock timeout bằng rollback, retry có giới hạn với toàn bộ transaction khi biết chắc chưa commit và đọc lại trước khi gửi lại khi kết quả chưa rõ. Mỗi lần thử phải kiểm lại policy/quỹ. Giữ đường replay và reconciliation của Apply.
- **Recommendation và What-if stale.** Recommendation proof ký theo tuple Project/Employee/Skill/tuần/giờ cần, không ký quỹ và không giữ chỗ. Lượt Recommendation/Optimization tiếp theo đọc nguồn mới. What-if đọc lại link và quỹ, có thể hợp lệ với giá trị mới hoặc trả lỗi theo 001/006. Nếu mô phỏng cũ đã phát evidence, Decision ghi mới sẽ trả `STALE_SIMULATION` khi link/quỹ không còn khớp.
- **ACCEPT đã lưu trước khi HR sửa.** Giữ nguyên lịch sử và phân biệt với Allocation. Lần Apply đầu tiên kiểm đúng tuần, link và quỹ exact lại. Khi thất bại do thay đổi dữ liệu, PM chạy What-if và ACCEPT mới theo hợp đồng 006. Replay đã APPLIED trả bản ghi cũ, không trừ giờ thêm. Freshness hiện so trạng thái hiện tại với snapshot. Điều kiện vô hiệu hóa ngay cả sau khi giá trị đổi rồi quay về như cũ cần quyết định riêng.

[What-if 001](../../specs/001-what-if-simulation/contracts/what-if-api.md) · [Decision 003](../../specs/003-pm-decision-workflow/contracts/pm-decision-api.md) · [Optimization 005](../../specs/005-resource-allocation-optimization/contracts/resource-optimization-api.md)

## 7. RBAC và data privacy

- `UserAccount.employeeId` liên kết duy nhất với Employee của DEV. `AuthenticationGuard` nạp Principal server-side. `AuthController` từ chối query identity tại `GET /auth/me/employee`. Endpoint mới lấy Employee từ Principal, từ chối path/query nhận diện người khác, giữ role guard, session và `no-store`. Request HR ghi theo cookie/Origin và validation của 002. PM vẫn phải qua ownership ở mọi route Project.
- Đề xuất chỉ công bố tên Project và Skill gắn với chính Allocation của DEV khi Technical Lead duyệt cách chiếu trường này. Nếu quyền xem tên Project cần grant riêng, dùng chính sách đó và hiển thị nhãn giới hạn theo thiết kế đã duyệt. Suy quyền từ phân bổ cho đúng dòng, giữ Project/Sprint/Task APIs của PM theo scope hiện tại. Chặn việc tra theo ID Employee/Project bên ngoài và loại các trường actor, PM khác, decision token, metadata Project và phân bổ của người khác khỏi response. Capacity tổng theo Employee/tuần không cần chi tiết các nguồn khác.
- Ghi log lỗi với mã lỗi, correlation và thời gian khi cần truy lỗi. Giữ secret, thông tin tài khoản và payload nội bộ ngoài log và phản hồi UI. Kiểm thử với hai DEV và hai Project để chứng minh cách ly theo Principal, cả trường hợp DEV thiếu link hoặc session bị thu hồi.

[UserAccount](../../backend/src/auth/user-account.entity.ts) · [Principal và policy](../../backend/src/auth/auth-policy.ts) · [AuthController](../../backend/src/auth/auth.controller.ts) · [ProjectAllocation](../../backend/src/projects/allocations/project-allocation.entity.ts)

## 8. PROPOSED UI · component plan

Giữ V4 navy/blue và dùng `PageHeading`, bảng/danh sách, control, focus, trạng thái đọc và App Shell hiện hành. PM dùng workspace V4 với hợp đồng hiện hành.

| View | Bố cục và trạng thái | Truy vết |
| --- | --- | --- |
| HR · Nhân sự | Tiêu đề và nút **Thêm nhân sự** → form một trường tên hiển thị. Bảng giữ bộ lọc và cột Skill, tuần, khai báo/đã phân bổ/còn lại. Chọn dòng mở chỉnh Skill và khai báo. Màn hình nhỏ xếp dọc các chỉ số. | US-05, AC-US-05-01/02/03 |
| HR · Kỹ năng và liên kết | Kỹ năng có nút **Thêm kỹ năng**; từ hồ sơ Employee, chọn Skill hiện có và gửi **Gắn kỹ năng**. Trạng thái pending khóa submit lặp, field có lỗi inline, 409 link lặp giữ dữ liệu form. Thành công cập nhật từ response/GET rồi hiển thị kết quả, reload từ server. | AC-US-05-02, AC-US-02-01 |
| HR · Quỹ giờ | Form hiển thị tuần theo giờ Việt Nam, giờ nhập và quỹ đã phân bổ. Nêu rõ thiếu/0, phản hồi lỗi 409 khi giờ thấp hơn mức yêu cầu hoặc tuần bị chặn. Lỗi mạng giữ draft để thử lại, đọc lại quỹ khi kết quả chưa được xác nhận. | AC-US-05-03, AC-US-04-04 |
| DEV · Tổng quan và Phân bổ của tôi | Tổng quan đề xuất hiển thị quỹ tuần, lịch sử theo tuần chọn nếu D1 cho phép, cùng phần phân bổ đã áp dụng. Danh sách tên Project/Skill theo D3, tuần và giờ exact. Empty “Tuần này chưa có phân bổ đã áp dụng”; lỗi, loading và retry riêng với profile. Tạo mục điều hướng khi đã có màn hoạt động. | US-06, AC-US-06-01/03, AC-US-07-03 |
| DEV · Hồ sơ, Kỹ năng và Công việc | Hỗ trợ profile/Skills hiện hành. Công việc giữ trạng thái thiếu context tới khi có nguồn Task Assignment đã duyệt. | AC-US-06-01/02/03 |

[HR views](../../frontend/src/hr-workspace/HrWorkspaceViews.tsx) · [Danh sách nhân sự](../../frontend/src/employees/EmployeesView.tsx) · [DEV view](../../frontend/src/dev-workspace/DevWorkspaceViews.tsx) · [Decoder](../../frontend/src/dev-workspace/dev-profile.ts)

## 9. Backlog và ước lượng ngày 05/12

Ước lượng giờ làm của một kỹ sư sau khi 008 merge và phạm vi Gate 2 được khóa. Mốc cùng ngày phụ thuộc thời gian còn lại sau hai điều kiện này.

| Ưu tiên | Công việc và kết quả | Công sức |
| --- | --- | --- |
| P0 | Form tạo Employee/Skill và gắn Skill dùng API hiện hành, hiển thị validation/loading/error/success. | 1,5–2 giờ |
| P0 | Availability một slot theo D1/D2, kiểm exact, khóa chung và lỗi dưới tổng/đổi tuần. | 2–2,5 giờ |
| P0 | Endpoint DEV self-only, quỹ tuần, danh sách APPLIED và empty state. | 1,5–2 giờ |
| P0 | Hồi quy 008, test race và cross-role, Chrome thật, SQL, persistence và cập nhật hồ sơ. | 2,5–3 giờ |
| P1 có điều kiện | Rename Employee, rename Skill khi chốt uniqueness/hiển thị tên lịch sử. Với unlink, đề xuất chặn nếu cặp Employee–Skill có Allocation đã Apply ở tuần hiện tại hoặc tương lai, giữ lịch sử và kiểm stale dưới cùng khóa. | 2–4 giờ thêm |
| P2/hoãn | Bảng nhiều tuần nếu chưa được duyệt trong P0, hard delete, provisioning UI và mở rộng payroll/attendance/recruitment/HRM. | Bảng nhiều tuần thêm 3–5 giờ ước tính. Các mục còn lại ngoài timebox. |

P0 một slot khoảng **7,5–9,5 giờ**. Cắt P1 trước. Nếu dự trù còn ngắn hoặc cần lịch sử nhiều tuần ngay, chia nghiệm thu thành HR create/link + DEV đọc trên quỹ hiện hành, rồi Availability có rollover và cross-role write đầy đủ. Ghi rõ phần Availability và AC-US-05-02 còn mở cho tới khi chứng minh dữ liệu HR lưu đi qua downstream; những nhánh khóa, exact và privacy vẫn là điều kiện nghiệm thu phần tương ứng.

## 10. Acceptance test matrix

Các AT-009 dưới đây chờ Gate 2 chốt. Cổng hồi quy giữ **326 ca V4** và ý nghĩa assertions. Chạy build/lint và checksum AI, báo riêng ca 009. Các ca thay đổi dữ liệu dùng schema thử riêng với NestJS/FastAPI/MariaDB thật.

| ID | Kịch bản | Kết quả phải quan sát · tầng kiểm |
| --- | --- | --- |
| AT-009-01 | HR tạo Employee, Skill và link hợp lệ | 201, danh sách/Skill xuất hiện sau reload, SQL đúng, UserAccount giữ nguyên. UI pending/success. HTTP + SQL + Chrome. |
| AT-009-02 | Tên/ID sai, bản ghi thiếu, gắn lặp hoặc gửi hai link đồng thời | 400/404/409 theo contract, chỉ có một link. UI báo đúng lỗi và giữ draft khi phù hợp. UNIT + HTTP + MariaDB. |
| AT-009-03 | Giờ dương, 0, missing, ngày sai và giờ ngoài miền | Chặn input sai và tuần sai, hiển thị null khác 0. Kiểm múi giờ ở ranh giới Thứ Hai, hiện tại/tương lai và rollover theo D1. UNIT + HTTP + Chrome. |
| AT-009-04 | Allocation có sẵn, đặt giờ bằng hoặc thấp hơn tổng, hoặc thay tuần có phân bổ | Bằng tổng trả remaining 0, dưới tổng/ghi đè bị cấm trả 409 theo D1. Allocation và khai báo gốc nguyên vẹn sau từ chối. Kiểm exact như `0.1 + 0.2` so với `0.3`. UNIT + MariaDB. |
| AT-009-05 | Đồng thời HR/Apply, hai PM và hai form HR | Dùng hai connection và điểm đồng bộ để kiểm cả hai thứ tự. Tổng committed hợp lệ, không ghi nửa transaction, precondition chặn form cũ. Kiểm rollback/retry sau deadlock hoặc timeout và Apply replay. MariaDB + HTTP. |
| AT-009-06 | HR tạo/link/khai báo rồi PM tính lại Recommendation và Optimization | Kết quả thấy skill/link mới và đúng số giờ còn. Job đã lấy snapshot giữ hành vi hiện tại. Dữ liệu thiếu/0 có phản hồi đúng. HTTP + SQL + Chrome. |
| AT-009-07 | Đổi quỹ trước What-if, sau What-if và sau ACCEPT | What-if đọc quỹ mới; Decision stale trả 409 khi snapshot lệch. Apply cũ trả đúng mã 006 và chưa tạo Allocation khi không đạt. Chạy lại mô phỏng, ACCEPT và Apply hợp lệ, xác minh đúng lịch sử/replay. HTTP + SQL + Chrome. |
| AT-009-08 | Cùng Employee gắn sẵn DEV thử nghiệm: REJECT, ACCEPT chưa Apply, Apply thành công | Trước Apply DEV thấy empty, quỹ chưa đổi. Sau Apply đúng Project/Skill được phép, tuần, giờ exact và quỹ mới. Reload vẫn khớp SQL. Chuẩn bị fixture liên kết DEV riêng với test HR tạo Employee. Chrome + SQL. |
| AT-009-09 | Hai DEV, lựa chọn Employee/Project tự khai, PM/HR/DEV gọi sai role | DEV A chỉ thấy dữ liệu của A, DEV B chỉ thấy dữ liệu của B. Query identity lỗi validation. Thiếu phiên 401, sai role/Origin 403, Project/Sprint/Task tiếp tục theo policy. HR/DEV không thao tác PM, PM/DEV không maintenance HR, HR/PM không đọc endpoint DEV. HTTP + Chrome. |
| AT-009-10 | Xuyên vai trò và hồi quy đầy đủ | Chrome → Vite/NestJS/MariaDB/FastAPI với schema riêng. Đi HR → PM Risk/Recommendation/Optimization/What-if/Decision/Apply → DEV → reload. Kiểm lỗi tải/ghi, refresh, lần Apply không đủ quyền, và các hành vi V4, gồm PM, mobile, phiên và prototype. Regression + builds/lint/checksum + Chrome + SQL. |

## 11. Migration impact

| Phương án | Tác động và điều kiện duyệt |
| --- | --- |
| Dùng schema hiện tại | Không migration. Dùng Employee làm khóa tuần tự và giữ cả cặp trường khai báo nullable cho caller hiện hành. Audit dữ liệu sai tuần/cặp null/giờ âm và Allocation cũ trước rollout. Giới hạn một tuần và rollover được mô tả tại mục 5. |
| Bảng Availability nhiều tuần | Đề xuất khóa `(employeeId, weekStart)`, FK Employee, một biểu diễn exact nhất quán với miền đã duyệt. Dùng khóa Employee ngay cả khi row tuần chưa tồn tại. Lập báo cáo trước migration về cặp field hợp lệ, cặp thiếu, giờ sai, và Allocation của tuần không còn khai báo. Backfill chỉ từ cặp hợp lệ, giữ 0, chuyển DOUBLE bằng round-trip đã kiểm. Lịch sử đã mất không suy ra từ `SUM(Allocation)`. Đánh dấu thiếu và chờ xử lý theo quy tắc duyệt. |
| Chuyển tiếp và rollback nhiều tuần | Giữ cột legacy trong cửa sổ tương thích. Dùng nguồn khai báo mới thống nhất sau khi backfill và đối chiếu, cập nhật SQL/bên đọc HR, Recommendation, What-if, Decision, Apply, Optimization và DEV. Giữ response legacy tương thích theo default tuần đã chốt. Thử dry run trên clone với migration/counters và kiểm dữ liệu tương đương, kể cả restart. Rollback ứng dụng về một slot chỉ có thể dùng dữ liệu chiếu của một tuần. Giữ bảng mới và bản sao trong rollback để không đánh mất dữ liệu nhiều tuần. Cần duyệt kế hoạch triển khai trước mọi thay đổi schema. |

## 12. Ranh giới với Milestone 010

**009** cung cấp nguồn lực do HR bảo trì, quỹ tuần, phân bổ đã Apply của chính DEV và chứng cứ xuyên HR → PM → DEV. **010** cần hợp đồng Task–Employee, PM giao việc đúng quyền và DEV xem Task được giao, cập nhật đúng trạng thái được phép, PM đọc tiến độ mới và đánh giá lại Risk. 010 có thể tái sử dụng danh tính Employee, danh mục, luồng Project và quyền của 009. 010 cần quyết định riêng về quan hệ Allocation với assignment, grant Project/Sprint/Task tối thiểu, status transition và dữ liệu dùng trong Risk. **AC-US-06-02 vẫn mở** cho đến khi Project/Sprint/Task được cấp và kiểm chứng theo hợp đồng.

## 13. Quyết định cần phê duyệt để khóa Gate 2

| ID | Technical Lead cần chốt | Khuyến nghị |
| --- | --- | --- |
| D0 | Baseline release để bắt đầu | Dùng SHA 008 đã merge và chạy lại hồi quy phù hợp trên SHA đó trước production code 009. |
| D1 | Tuần được sửa, rollover và miền số | Chọn một slot cho P0 chỉ khi giới hạn rollover đã được chấp thuận. Nếu khai báo tương lai hoặc giữ nhiều tuần có Allocation là tiêu chí bắt buộc, duyệt bảng nhiều tuần và timebox tương ứng. Chốt max/scale và cách xử lý dữ liệu legacy lỗi. |
| D2 | Hợp đồng lỗi, stale và tranh chấp | Giữ semantics 003/006, chọn precondition update HR và cơ chế retry/reconcile. Chốt lỗi 409 cụ thể và nhu cầu version nếu phải phát hiện mọi lần thay đổi. |
| D3 | Quyền xem tên Project/Skill và shape màn DEV | Duyệt endpoint cá nhân riêng, phạm vi định danh được chiếu từ Allocation và hợp đồng phân trang/tuần. Giữ empty Công việc theo 002. |
| D4 | Mức nghiệm thu 05/12 và ưu tiên P1 | Duyệt P0, bộ AT và fixture tách biệt. Nếu cần chia Availability, ghi phần còn mở trong milestone. Xét P1 sau khi đã có bằng chứng P0. |

**GATE 1 READY — HR & DEV WORKSPACE COMPLETION.** Bàn giao cho Technical Lead review D0–D4. Báo cáo này là hồ sơ audit trên V4 local. Release 008 và phê duyệt phạm vi là điều kiện trước triển khai 009.

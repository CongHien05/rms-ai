# Hợp đồng và chỉ số Portfolio Dashboard — 011

Hợp đồng hiện hành của Tổng quan PM trong phiên bản 011. Workspace cần phiên PM, mỗi Project hiển thị phải có `pmAccountId` thuộc caller. [Risk API và route history](risk-assessment-api.md) · [Release notes](../../../chapter-09-ai-technical-documentation/docs/milestone-011-release-notes.md).

`GET /portfolio/overview?limit=&cursor=` nhận PM từ phiên xác thực, `Cache-Control: no-store`. Không nhận PM ID từ query. Namespace đọc mới dùng cùng quyền với workspace PM. Giữ API `GET /projects` của `ProjectsView` cho luồng danh sách, bộ chọn hiện hành và dữ liệu fallback V4. `#prototype` giữ dữ liệu minh họa. [V4](../../008-professional-ui-ux/visual-refinement-v4.md).

Response gồm `asOf` UTC, `totals` trên toàn bộ scope, `items` mỗi Project có `projectId`, `name`, số Sprint, số Task, `tasksByStatus`, tiến độ, `latestAssessment` nullable và `freshness`. `nextCursor` cho bảng Project thật sắp ổn định theo ID, mặc định 25, tối đa 100. Cursor và query whitelist giới hạn scope owner từ `Principal`. ID Project hiển thị dùng navigation V4, có thể mở trực tiếp tab Risk. Không chọn lọc theo score hay loại các Project có dữ liệu rỗng khỏi tổng scope.

| Chỉ số | Định nghĩa, mẫu số và nguồn |
| --- | --- |
| `projectCount` | Count `projects` với `pmAccountId` của PM. PM không có Project nhận `items: []` và tổng 0. |
| `sprintCount` | Count `sprints` thuộc các Project đó, gồm Sprint không Task. |
| `taskCount`, `tasksByStatus` | Count Task qua `tasks.sprintId → sprints.projectId`, mỗi Task một lần. Đếm riêng `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE`; nhóm thiếu có 0. Legacy status bất hợp lệ đưa về lỗi chất lượng dữ liệu, không đưa vào nhóm tự gán. |
| `completion` | `{ doneCount, totalTaskCount, ratio }` toàn scope hoặc từng row Project, `ratio = doneCount / totalTaskCount` với mẫu số dương. Nếu 0 Task, tỷ lệ `null`, UI hiện **Chưa có Task (0/0)**. `0/n` với `n > 0` hiện 0%. Tỷ lệ danh mục tính từ tổng Task gộp, không lấy trung bình tỷ lệ từng Project. |
| `latestAssessment` | Lượt hợp lệ đã commit có `(capturedAt, id)` lớn nhất, kể cả unscored. Trả ID, ngày, mốc snapshot, status và score/model khi có. Latest unscored giữ probability/model `null`, điểm trước còn ở lịch sử. `null` cho Project chưa có lượt lưu. |
| `neverAssessedProjectCount`, `needsReassessmentProjectCount`, `unknownFreshnessProjectCount` | Đếm theo trạng thái freshness của từng Project tại `asOf`, cùng scope với tổng. `current` là trạng thái còn lại. Lỗi dữ liệu freshness phân biệt với không có assessment. |
| `unscoredProjectCount` | Đếm Project có latest là một trong hai trạng thái unscored. Chỉ số này độc lập với freshness và có thể chồng lên nhóm cần đánh giá lại hay unknown. UI không trình bày chúng như các phần của cùng một tổng cộng. |

**Aggregation.** Dùng read snapshot ngắn và mốc `asOf` server. Lấy scope owner qua `IDX_projects_pmAccountId`. Gom Sprint và Task riêng theo Project trước khi nối. Chọn một latest/Project bằng truy vấn theo tập hợp dùng index `(projectId, capturedAt, id)`; lọc owner trước khi lấy kết quả. Lấy multiset hiện hành qua một truy vấn nhóm `(projectId, status, dueDate, count)` cho các Project đã có latest cần so input, không query lặp theo mỗi Project. So canonical multiset cùng policy và giữ count lặp; có thể kiểm hash bằng cách tuần tự hóa với ngày gốc, không cần gắn ID từng Task. Tách truy vấn metadata khỏi blob, đọc theo nhóm khi cần kiểm đối chiếu. Tổng trạng thái tính trên toàn scope, không chỉ items của trang. Kiểm số truy vấn không tăng theo số Project, `EXPLAIN` trên MariaDB clone và kết quả so bằng truy vấn SQL độc lập.

**Lỗi và UI.** Nếu totals/latest chưa xác nhận được, trả lỗi tải danh mục có retry. Nếu totals/latest đã xác nhận nhưng freshness read riêng thất bại, giữ số liệu quan sát được và báo `unknown` cho Project bị ảnh hưởng theo hợp đồng. Giữ empty/loading/error, thời điểm `asOf` và nút tải lại của V4. Không tính xác suất chung danh mục, risk tiers, Top 10 theo heuristic hoặc suy luận khi mở/tải lại. [Freshness](snapshot-freshness.md#nghĩa-của-freshness-tại-thời-điểm-đọc) · [Risk API](risk-assessment-api.md) · [AT-011-17](../checklists/acceptance.md).

# Truy vết yêu cầu và phạm vi MVP 007

Bảng lịch sử này ghi trạng thái tại mốc **007**. Xem [ma trận yêu cầu hiện hành](mvp-traceability-current.md) để đối chiếu release 010. Nguồn yêu cầu là [PRD](PRD.md), [User Stories](user-stories.md) và [Acceptance Criteria](acceptance-criteria.md). D3 do người phụ trách duyệt theo [Gate 2](../../specs/007-mvp-finalization/spec.md). Bằng chứng nguồn và phạm vi ca chạy gốc tại [Product Audit](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md) và [Chapter 8](../../chapter-08-ai-software-testing/README.md).

| Yêu cầu | Hiện trạng và giới hạn | Chứng cứ và nghiệm thu 007 |
| --- | --- | --- |
| US-01 / AC-US-01-01 | **OPEN** với dự báo bàn giao Project. Runtime đã có Task overdue D+1…D+7 synthetic và XAI. | [004](../../specs/004-ai-risk-prediction-enhancement/spec.md), AT-07/08. |
| AC-US-01-02/03/04 | Hai trạng thái không chấm, lỗi và retry có hành vi. Theo dõi độ mới lịch sử và cảnh báo tự động còn mở. | Risk trên Project thật; AT-07/08. |
| US-02 / AC-US-02-01–05 | Recommendation theo Skill/tuần/giờ. Optimization 005 dùng quỹ chung và tối đa tổng giờ đáp ứng. Lát cắt thật đang dùng, còn mục mở rộng scoring. | [005](../../specs/005-resource-allocation-optimization/spec.md), AT-07. |
| US-03 / AC-US-03-01–05 | What-if tính cho phương án cụ thể và chỉ đọc. Lỗi/stale có cơ chế theo contract, chưa dùng để dự báo thời hạn bàn giao. | [001](../../specs/001-what-if-simulation/spec.md), AT-07/12. |
| US-04 / AC-US-04-01–07 | ACCEPT/REJECT lưu riêng, Apply mới ghi Allocation. Kiểm quyền, retry và đối chiếu lịch sử. | [003](../../specs/003-pm-decision-workflow/spec.md) · [006](../../specs/006-apply-allocation/spec.md), AT-07/09/12. |
| US-05 / AC-US-05-01/03/04 | HR xem Employee, Skill, Availability, thiếu tuần và phần quỹ đã dùng/còn lại. Quyết định thuộc PM. | HR đọc dữ liệu thật; AT-07/09. |
| AC-US-05-02 | **PARTIAL**. Backend có API tạo Employee, Skill, link. Workspace HR chỉ đọc. Quy trình HR CRUD đầy đủ ngoài phạm vi. | Audit runtime về HTTP tạo/link; AT-06/07 đối chiếu giới hạn. |
| AC-US-06-01/03/05 | DEV xem hồ sơ/Skill của mình và thông báo thiếu Work context. Quyền không cấp action PM. | [002](../../specs/002-auth-rbac/spec.md), AT-07/09. |
| AC-US-06-02/04 | **NOT IMPLEMENTED** cho Work context. DEV write vẫn nằm ngoài phạm vi duyệt. | [DevProfileService](../../backend/src/auth/dev-profile.service.ts), AT-06/07/09. |
| US-07 / AC-US-07-01–03 | Vai trò đi qua Auth/RBAC và scope Project; PM mặc định vào Project thật. Bản minh họa tách khỏi dòng nghiệp vụ. | [007](../../specs/007-mvp-finalization/spec.md), AT-01/02/09. |
| Nền tảng Project/Sprint/Task | Tạo, đọc và cập nhật theo phạm vi hiện hành; progress từ Task. Không mở rộng thành công cụ quản trị dự án đầy đủ. | AT-01/07/12, nguồn và ca baseline tại [Audit](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md). |

Repo chưa có rubric chính thức xác nhận yêu cầu bắt buộc ở mức toàn bộ PRD. Nếu đối chiếu nguồn học phần xác nhận một AC còn mở là bắt buộc, ghi blocker trước khi xác nhận nghiệm thu. Real-data training/calibration, ngữ cảnh phân công việc DEV và HR CRUD rộng hơn là hướng phát triển.

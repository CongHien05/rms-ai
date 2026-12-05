# Truy vết yêu cầu hiện hành — RMS-AI release 010

Baseline `f1028ec6b613240cf6fd286263b3a528703a6637`, Milestone 001–010 đã phát hành, Feature & UI Freeze có hiệu lực. Đây là đối chiếu theo các lát cắt đã nghiệm thu. Nguồn yêu cầu và quyết định được giữ trong [PRD](PRD.md), [User Stories](user-stories.md) và [Acceptance Criteria](acceptance-criteria.md). [Ảnh chụp lịch sử 007](mvp-traceability-007.md).

| Nhóm yêu cầu | Phạm vi sản phẩm hiện hành | Truy vết và bằng chứng |
| --- | --- | --- |
| US-01, AC-US-01-01 | **OPEN** cho dự báo bàn giao toàn Project. Risk hiện chấm tín hiệu trễ hạn Task mở D+1…D+7, có XAI và các trạng thái thiếu dữ liệu/lỗi. PM có thể đánh giá lại trên snapshot mới. Chưa có cập nhật Risk tự động. | [004](../../specs/004-ai-risk-prediction-enhancement/spec.md) · [010](../../specs/010-task-assignment-closed-loop/spec.md) |
| US-02 | Recommendation theo Skill/tuần/giờ, Optimization dùng quỹ theo tuần để tính mức đáp ứng. | [005](../../specs/005-resource-allocation-optimization/spec.md) |
| US-03 | What-if tính cho một phương án, bảo toàn dữ liệu thật, xử lý snapshot cũ theo contract. | [001](../../specs/001-what-if-simulation/spec.md) |
| US-04 | PM owner lưu ACCEPT/REJECT, sau đó Apply có điều kiện. Có đối chiếu lịch sử và chống tạo Allocation trùng. | [003](../../specs/003-pm-decision-workflow/spec.md) · [006](../../specs/006-apply-allocation/spec.md) |
| US-05, AC-US-05-02 | **ĐẠT trong 009** cho tạo Employee và Skill, gắn Skill và duy trì Availability tuần hiện tại. HR đối chiếu giờ khai báo, đã phân bổ và còn lại. Rename/unlink deferred. | [009](../../specs/009-hr-dev-workspace-completion/spec.md#phạm-vi-phát-hành) |
| US-06, AC-US-06-01/03/05 | DEV xem hồ sơ, Skill, quỹ giờ và Allocation đã Apply của mình. Có trạng thái rỗng. Quyết định AI thuộc PM. | [002](../../specs/002-auth-rbac/spec.md) · [009](../../specs/009-hr-dev-workspace-completion/spec.md) |
| AC-US-06-02 | **ĐẠT trong 010** cho ngữ cảnh Project/Sprint/Task hiện được giao cho DEV. | [010](../../specs/010-task-assignment-closed-loop/spec.md#kết-quả-gate-3) |
| AC-US-06-04, TBD-12 | **ĐẠT trong 010** cho `status` của Task hiện được giao và theo ma trận chuyển trạng thái. Các quyền ghi DEV khác chưa được duyệt. | [Ma trận DEV](../../specs/010-task-assignment-closed-loop/contracts/status-transitions.md) |
| US-07, Project/Sprint/Task | Auth/RBAC theo 002. PM có workspace nghiệp vụ thật và lối vào bản minh họa. PM owner tạo Project/Sprint/Task, cập nhật kế hoạch và quản lý một assignee theo eligibility. V4 áp dụng trên workspace hiện hành. | [007](../../specs/007-mvp-finalization/spec.md) · [008](../../specs/008-professional-ui-ux/spec.md) · [010](../../specs/010-task-assignment-closed-loop/contracts/task-workflow-api.md) |

Availability nhiều tuần chưa hỗ trợ. Huấn luyện/hiệu chỉnh mô hình bằng dữ liệu thật thuộc Post-MVP. Các cải tiến ngoài lát cắt nghiệm thu vẫn theo Decision Log. [Kiểm chứng 010](../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

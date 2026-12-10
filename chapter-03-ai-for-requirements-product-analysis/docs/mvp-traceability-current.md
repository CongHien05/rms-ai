# Truy vết yêu cầu hiện hành — RMS-AI 012

Milestone 012 kế thừa baseline 011 `527a20eb294881a7bf48517cfa0eb9f8783397b1`. Nguồn yêu cầu và quyết định nằm trong PRD, User Stories và Acceptance Criteria. [PRD](PRD.md) · [User Stories](user-stories.md) · [Acceptance Criteria](acceptance-criteria.md) · [Ảnh chụp lịch sử 007](mvp-traceability-007.md).

| Nhóm yêu cầu | Phạm vi sản phẩm hiện hành | Truy vết và bằng chứng |
| --- | --- | --- |
| US-01, AC-US-01-01 | **OPEN** cho dự báo bàn giao toàn Project. `synthetic-logreg-v1` chấm tín hiệu trễ hạn Task mở D+1…D+7, có XAI và trạng thái chưa chấm điểm khi thiếu hạn hoặc rỗng cửa sổ. PM chủ động đánh giá lại. | [004](../../specs/004-ai-risk-prediction-enhancement/spec.md) · [011](../../specs/011-ai-risk-intelligence/spec.md) |
| US-011-01, AC-US-011-01 | **ĐẠT**. Chỉ lưu assessment hợp lệ với canonical snapshot, SHA-256, model/schema identity và kết quả. Freshness xét ngày Việt Nam, input và profile model tại `asOf`. Replay cùng key đối chiếu bản ghi đã commit. | [Risk API](../../specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [Snapshot và freshness](../../specs/011-ai-risk-intelligence/contracts/snapshot-freshness.md) |
| US-011-02, AC-US-011-02 | **ĐẠT**. PM owner đọc lịch sử có phân trang, chi tiết, XAI, comparison và trend. Delta score chỉ cho lượt tương thích. Trend ngắt qua unscored hoặc model/schema không tương thích. | [20 AT](../../specs/011-ai-risk-intelligence/checklists/acceptance.md) |
| US-011-03, AC-US-011-03 | **ĐẠT**. Portfolio tổng hợp Project/Sprint/Task theo PM, hiển thị `DONE / tổng Task`, latest assessment và các trạng thái freshness. Mở dashboard chỉ đọc dữ liệu. | [Portfolio API](../../specs/011-ai-risk-intelligence/contracts/portfolio-api.md) |
| US-012-01, AC-012-01…08 | HR đọc declaration theo tuần, sửa trong W0…W+3, thấy tổng bốn tuần. Revision, floor exact và khóa Employee giữ nhất quán với Apply. | [HR API](../../specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Dashboard](../../specs/012-multi-week-resource-planning/contracts/resource-planning-dashboard.md) |
| US-012-02, AC-012-09/10 | PM dùng tuần chung giữa Recommendation, Optimization và What-if. Future Apply cập nhật đúng tuần Decision và replay đúng receipt. | [Tương thích PM/DEV](../../specs/012-multi-week-resource-planning/contracts/pm-dev-compatibility.md) |
| US-012-03, AC-012-11…13 | DEV thấy quỹ và phân bổ của mình theo tuần. Task eligibility vẫn xét tuần hiện tại; Risk giữ contract 011. | [13 FR/AC](../../specs/012-multi-week-resource-planning/spec.md#yêu-cầu-chức-năng-và-tiêu-chí-chấp-nhận) · [20 AT](../../specs/012-multi-week-resource-planning/checklists/acceptance.md) |
| US-02 | Recommendation theo Skill/tuần/giờ, Optimization dùng quỹ theo tuần để tính mức đáp ứng. | [005](../../specs/005-resource-allocation-optimization/spec.md) |
| US-03 | What-if tính cho một phương án, bảo toàn dữ liệu thật, xử lý snapshot cũ theo contract. | [001](../../specs/001-what-if-simulation/spec.md) |
| US-04 | PM owner lưu ACCEPT/REJECT, sau đó Apply có điều kiện. Có đối chiếu lịch sử và chống tạo Allocation trùng. | [003](../../specs/003-pm-decision-workflow/spec.md) · [006](../../specs/006-apply-allocation/spec.md) |
| US-05, AC-US-05-02 | **ĐẠT trong 009** cho tạo Employee và Skill, gắn Skill và duy trì Availability tuần hiện tại. HR đối chiếu giờ khai báo, đã phân bổ và còn lại. Rename/unlink deferred. | [009](../../specs/009-hr-dev-workspace-completion/spec.md#phạm-vi-phát-hành) |
| US-06, AC-US-06-01/03/05 | DEV xem hồ sơ, Skill, quỹ giờ và Allocation đã Apply của mình. Có trạng thái rỗng. Quyết định AI thuộc PM. | [002](../../specs/002-auth-rbac/spec.md) · [009](../../specs/009-hr-dev-workspace-completion/spec.md) |
| AC-US-06-02 | **ĐẠT trong 010** cho ngữ cảnh Project/Sprint/Task hiện được giao cho DEV. | [010](../../specs/010-task-assignment-closed-loop/spec.md#kết-quả-gate-3) |
| AC-US-06-04, TBD-12 | **ĐẠT trong 010** cho `status` của Task hiện được giao và theo ma trận chuyển trạng thái. Các quyền ghi DEV khác chưa được duyệt. | [Ma trận DEV](../../specs/010-task-assignment-closed-loop/contracts/status-transitions.md) |
| US-07, Project/Sprint/Task | Auth/RBAC theo 002. PM có workspace nghiệp vụ thật và lối vào bản minh họa. PM owner tạo Project/Sprint/Task, cập nhật kế hoạch và quản lý một assignee theo eligibility. V4 áp dụng trên workspace hiện hành. | [007](../../specs/007-mvp-finalization/spec.md) · [008](../../specs/008-professional-ui-ux/spec.md) · [010](../../specs/010-task-assignment-closed-loop/contracts/task-workflow-api.md) |

Solver chỉ chạy từng tuần. Scheduled inference chưa hỗ trợ. Biến động Risk mô tả hai snapshot và điểm mô hình. Huấn luyện/hiệu chỉnh mô hình bằng dữ liệu thật thuộc Post-MVP. [Hồ sơ kiểm chứng](../../chapter-08-ai-software-testing/README.md).

## Ứng viên synthetic demo 013

D013-08 bổ sung US-013-01 cho xếp hạng trọn Task trong W0, US-013-02 cho What-if v3 và Apply riêng, US-013-03 cho journal theo revision và projection tại cutoff. AC-013-01…23 và 16 AT có bằng chứng riêng trong hồ sơ Gate 3. Tính năng thử nghiệm mặc định tắt. Việc phát hành và thu thập dữ liệu thật tiếp tục chờ phê duyệt. [Đặc tả 013](../../specs/013-ml-resource-recommendation/spec.md) · [Checklist](../../specs/013-ml-resource-recommendation/checklists/acceptance.md).

Final Gate 3 kết thúc với 16/16 AT và Q6 PASS trong phạm vi synthetic desktop-first. Bảng truy vết AC-013-01…23 dẫn tới từng AT và kết quả runtime. [Truy vết Final Gate 3](../../specs/013-ml-resource-recommendation/final-acceptance-report.md#truy-vết-23-ac).

# Mô hình dữ liệu Risk 004

Phạm vi là các giá trị đang truyền tại lần đánh giá và các trường dẫn xuất được đề xuất cho D4. Không có migration hoặc lưu kết quả.

| Entity.field | Ràng buộc |
| --- | --- |
| `RiskSnapshot.projectId` | Khớp Project trong route và phạm vi PM hiện hành. AI Service echo cùng giá trị. |
| `RiskSnapshot.assessmentDate` | Ngày ISO theo `Asia/Ho_Chi_Minh` ở Backend. Đánh giá gọi ở thời điểm hiện tại. |
| `RiskSnapshot.tasks` | Roster `status`/`dueDate` từ các Sprint của Project. Dùng enum hiện có và hạn kiểu ngày hoặc `null`. |
| `RiskResult.status` | `scored`, `missing_deadlines`, `no_tasks_due_in_window` theo thứ tự lọc tại D2. |
| `RiskResult.probability` | Số hữu hạn từ 0 đến 1 khi `scored`, `null` cho hai trạng thái còn lại. |
| `RiskResult.modelVersion` | `synthetic-logreg-v1` khi chạy artifact của 004, `null` khi không chấm điểm. Risk Client cũ nhận string khác rỗng cho core `scored`. |
| `RiskResult.explanation` | Tùy chọn ở `scored` và vắng ở các trạng thái khác. Chỉ bổ sung khi duyệt D4. |
| `RiskExplanation.intercept`, `RiskExplanation.logit` | Số hữu hạn từ phép tính của cùng lần inference. |
| `RiskExplanation.contributions` | Đúng 5 phần tử theo thứ tự artifact, gồm phần tử bằng 0. |
| `RiskContribution.featureName`, `RiskContribution.featureValue`, `RiskContribution.contribution` | Khóa feature có thật, giá trị feature tổng hợp hữu hạn không âm và đóng góp logit có dấu hữu hạn. |

[Contract và xử lý lỗi](contracts/risk-assessment-api.md) · [Task entity](../../backend/src/tasks/task.entity.ts)

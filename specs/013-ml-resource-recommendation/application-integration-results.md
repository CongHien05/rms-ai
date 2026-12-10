# Milestone 013 — Application Integration

**Trạng thái** · Đã hoàn tất phạm vi synthetic demo theo D013-07. Chờ Technical Lead review Evidence v3, outcome và runtime acceptance.
**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db` · `codex/013-ml-resource-recommendation`.

## Tích hợp đã thực hiện

- FastAPI có `POST /recommendation/predict` và readiness riêng tại `GET /recommendation/ready`. Cùng dùng credential Recommendation riêng. Chỉ load profile JSON Set A đã ghim SHA-256, lazy load một lần. Batch hợp lệ tối đa 100 ứng viên. Profile thiếu hoặc sai hash trả 503. Risk vẫn trả đúng phiên bản qua HTTP trong cùng process.
- NestJS có `POST /projects/:projectId/ai-task-recommendations`, xác thực PM owner và demo marker. Task TODO chưa giao, deadline W0, Skill khớp, DEV active, đủ giờ exact sau mọi Allocation và không có Allocation cùng Project–Week. Backend dùng snapshot đọc REPEATABLE READ, thả transaction trước fetch và đọc lại sau. Phân biệt các nhóm loại; ghi số tổng hợp active Task mà không trả Task ngoài Project. Tỷ lệ allocated/declared được làm tròn half-even sáu chữ số, theo ML-P0. Response inference phải chứa đúng model version, schema và digest; score/XAI và candidate mapping được kiểm.
- PM Workspace giữ hai luồng cũ và thêm chế độ AI Task. Bảng hiển thị score synthetic, model, dataset, giải thích, quỹ exact, tỷ lệ workload, số Task mở và snapshot. Tự vô hiệu khi context đổi hoặc quá thời hạn hiển thị 5 phút/nửa đêm VN. UI chỉ chọn để xem xét. Handoff bị khóa, Endpoint What-if AI chưa đăng ký. Tính năng có thể tắt bằng cờ demo.
- `RECOMMENDATION_DEMO_ENABLED=true` và `RECOMMENDATION_DEMO_SCHEMA` phải khớp database đang chạy và mẫu `rms_ai_showcase_008_*`. Tên schema là chốt cấu hình, vốn cần xác minh instance, datadir và tính synthetic trước khi bật. Không mở production.

## Bằng chứng thực tế HTTP

Harness chạy NestJS HTTP với **datasource synthetic** và gọi FastAPI thật qua loopback. FastAPI nạp artifact Set A `rms013-mlp0-v1-A-forest`. Backend tạo batch sau kiểm exact, rồi trả ranking theo probability. Fixture kiểm chỉ gọi SELECT, Task writer không được gọi và route AI What-if trả 404. Chưa có truy vấn MariaDB thật hoặc Browser flow trong lượt này.

| Candidate key | EstimatedHours | DaysUntilDeadline | RemainingHours | WorkloadRatio | ActiveTaskCount | Probability từ FastAPI | Thứ hạng NestJS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 12 | 3 | 26 | 0,35 | 7 | 0,8522619833506583 | 2 |
| 1 | 12 | 3 | 20 | 0,166667 | 1 | 0,9613915410395366 | 1 |

Candidate 0 có XAI raw base `0.5705401903305294`. Đóng góp tương ứng năm feature trên là `+0.11373330370632276`, `+0.20160161558457598`, `+0.050252461450713166`, `+0.038080343377982655`, `-0.12194593109946543`. Tổng cùng base khớp raw score trong dung sai `1e-8`. Request/response HTTP của fixture synthetic đầy đủ được lưu trong gói review.

## Kiểm thử hiện tại

| Lớp | Lệnh | PASS / FAIL / SKIP |
| --- | --- | ---: |
| Backend unit | `npm.cmd test -- --cache=false --maxWorkers=3` trong `backend/` | 223 / 0 / 0 |
| Backend HTTP | `node node_modules/vitest/vitest.mjs run --config vitest.config.e2e.ts --cache=false --maxWorkers=3` trong `backend/`, với FastAPI loopback và `RMS013_LIVE_AI_URL` từ harness | 66 / 0 / 0 |
| Frontend | `npm.cmd test` trong `frontend/` | 82 / 0 / 0 |
| AI Service | `.\.venv\Scripts\python.exe -B -m unittest discover -v` trong `ai-service/` | 35 / 0 / 0 |
| Tổng | Bao gồm 15 test Risk và 5 ca Recommendation HTTP qua FastAPI thật | **406 / 0 / 0** |

Backend và Frontend `npm.cmd run build` và `npm.cmd run lint` đều thành công. Model manifest 18/18 checksum, Risk 3/3 checksum. Golden Alpha khớp harness. Protocol, metrics, dataset manifest và source ML-P0 được kiểm theo digest đã khóa. Model loader lúc chạy dùng artifact nội bộ đã ghim digest. Set B không được tích hợp. Không train lại.

Lượt Backend HTTP đầu có một ca rollover nhận 401 do đồng hồ fixture chạy qua thời hạn phiên. Đã gia hạn **phiên fixture** tại mốc test, giữ expectation 409 và không đổi assertion sản phẩm. Lượt cuối 66/66. Frontend đã sửa cảnh báo purity/ref ở lượt lint đầu, lượt cuối không có cảnh báo đó. Môi trường Windows, Python 3.12.9, sklearn 1.8.0 và Node 24.14.1. Chưa đủ Node 24.15.0 theo runbook để nghiệm thu stack. Không kết nối hay ghi MariaDB và không chạy Browser acceptance trong phase.

## Spec Kit và phần còn mở

T005–T007/T023 là bằng chứng ML-P0. Hoàn thành thêm T008/T009/T010/T011/T016/T024/T025 trong phạm vi D013-07. Checklist acceptance ứng dụng giữ 16 ca đang mở. Evidence từng lớp ghi trong [ma trận](checklists/acceptance.md#bằng-chứng-application-integration). Evidence v3, lock order và migration chỉ ở dạng thiết kế.

[Quyết định](decisions.md) · [AI API](contracts/ml-inference-api.md) · [PM API](contracts/ai-task-recommendation-api.md) · [Evidence v3 và lock-order matrix](evidence-v3-review.md) · [Proposed migration và outcome](outcome-collection-review.md)

# Kế hoạch AI Risk Prediction Enhancement 004

**Ngày** 2026-12-04 · **Nhánh** `codex/004-ai-risk-prediction-enhancement` · **Baseline** `7ddfb09abe7f0f242255a61a6ef12a3647bf2e18` · [Đặc tả](spec.md)

## Tóm tắt và bối cảnh kỹ thuật

Giữ suy luận Logistic Regression JSON hiện có, làm rõ phạm vi demo và từ chối chấm điểm đúng điều kiện, sửa hướng dẫn khôi phục model. Kiểm tra trọn luồng PM qua React/Vite, NestJS/TypeORM, FastAPI/Pydantic và MySQL/MariaDB dev hoặc clone. D4 là phần mở rộng tùy duyệt theo [nghiên cứu](research.md) và [contract](contracts/risk-assessment-api.md).

Chạy Python 3.12 và TypeScript với dependency, Vitest, unittest, Node test runner và môi trường dev của repo. Target kiểm thử là máy local hoặc clone cô lập. Giữ timeout Risk Client 4 giây và thao tác thử lại thủ công. Hai bước D4 cần đánh giá riêng là chia sẻ phép tính score và truyền object từ AI Service qua whitelist của Risk Client. Backend lấy ngày sau lượt đọc Task, nên tại giao ngày Việt Nam nó phản ánh ngày phía server của lần đọc; UI chỉ ghi **Ngày đánh giá**, không hiện giờ cụ thể. [Mô hình dữ liệu](data-model.md)

## Constitution Check

| Nguyên tắc | Kết luận thiết kế và điều kiện |
| --- | --- |
| I–II, VI | Scope demo bám US-01. D1–D3 và spec phải có duyệt trước sửa mã. D4 có quyết định riêng. FR bổ sung chỉ mô tả thay đổi thực sự. |
| III–V | Giữ các client, 4 giây, đường dẫn và trạng thái hiện hành. D4 chỉ thêm trường tùy chọn, có rollout/rollback. Dùng artifact, UI, hạ tầng và dependencies sẵn có. |
| VII–IX, XIII | Kiểm tính nhất quán dữ liệu và score xuyên ba lớp, ca âm, artifact, hồi quy và browser thật. Tách bằng chứng baseline và kiểm thử nghiệm thu. Chỉ công bố metric synthetic. |
| X–XI | Risk chỉ đọc. Không dùng score/explanation làm đầu vào solver, What-if, Decision hoặc Apply. Duy trì ownership, role, phiên, Origin, service token và no-store. Đối chiếu DB trước/sau và ca bị chặn trước khi gọi AI. |
| XII, XIV | Ghi tiến độ và kết quả theo chapter, kèm diff. Technical Lead quyết định D1–D4 và phạm vi triển khai. |

Technical Lead review Gate 2 PASS. D1–D3 được duyệt. D4 chỉ mở sau khi Phase A nghiệm thu đầy đủ và đánh giá lại khối lượng. Final Dataset Feasibility đóng theo review.

## File dự kiến thay đổi sau phê duyệt

| Phạm vi | File và thay đổi |
| --- | --- |
| D1–D3 · Nội dung | `frontend/src/projects/ProjectRiskAssessment.tsx` làm rõ ý nghĩa và ngày. `ai-service/README.md` đồng bộ snapshot runtime, mô tả metric và khôi phục từ checksum. `ai-service/main.py` bỏ chỉ dẫn chạy training khỏi thông báo model lỗi, hướng tới phục hồi artifact đã duyệt, giữ HTTP 503. |
| D1–D3 · Kiểm thử | `ai-service/test_risk.py` kiểm suy luận/metric, điều kiện lỗi. `backend/src/projects/risk-client.spec.ts`, `backend/test/app.e2e-spec.ts` chỉ bổ sung những kiểm tra Risk còn thiếu nếu suite có sẵn chưa bao phủ. Kịch bản browser thực hiện theo [quickstart](quickstart.md). |
| D4 · Tùy duyệt | `ai-service/risk.py`, `ai-service/main.py` dùng chung phép tính và serialize khi scored. `backend/src/projects/risk-client.ts` kiểm/forward trường tùy chọn. `frontend/src/projects/ProjectRiskAssessment.tsx` tóm tắt có dấu trong panel hiện có. Test tại `ai-service/test_risk.py`, `backend/src/projects/risk-client.spec.ts`, `backend/test/app.e2e-spec.ts` và browser. |
| Hợp đồng và bàn giao | Trong hồ sơ này có spec, plan, research, data-model, quickstart, tasks, contract và checklists. Sau nghiệm thu, lưu bằng chứng thực tế vào `chapter-08-ai-software-testing/README.md`, cập nhật Chapter 5 và `COURSE_PROGRESS.md`. |

`ProjectRiskService`, controller, quyền, entity/migration, danh sách dependency và cả ba artifact không cần thay đổi. Nếu D4 được duyệt, kiểu `ProjectRiskAssessment` của service kế thừa trường tùy chọn qua `RiskPrediction`; route và input giữ hợp đồng. [Đặc tả contract](contracts/risk-assessment-api.md)

## Ma trận FR, Acceptance Criteria và kiểm thử

Các ID dưới đây dành cho nghiệm thu sau duyệt. Cột phạm vi ghi nguồn FR hoặc quyết định bảo toàn. Các ca D4 chỉ bắt buộc nếu D4 được duyệt.

| Test | FR hoặc quyết định / AC | Kịch bản và bằng chứng đạt | Lớp tối thiểu |
| --- | --- | --- | --- |
| AT-01 | FR-001 / AC-004-01, AC-004-05 | Một Task BLOCKED D+7 cho probability `0.2637220822888594`, đúng model, counts, Project ID. Browser hiển thị điểm đã định dạng `26,37%` và giới hạn demo. So cùng body snapshot tại cả ba lớp. | FastAPI thật, NestJS, browser + DB |
| AT-02 | D2 / AC-004-03 | Task mở hạn D, D+1, D+7, D+8 và DONE hạn D+7. Đếm đúng 2 nếu chỉ có hai Task mở trong cửa sổ. Schema từ chối field kết quả tương lai với 422. | AI unit và HTTP |
| AT-03 | D2 / AC-004-03 | Task mở thiếu hạn cùng Task đủ điều kiện. Trả `missing_deadlines`, đúng hai count, probability/modelVersion null, UI không có %. | AI unit, HTTP, browser + DB |
| AT-04 | D2 / AC-004-03 | Roster rỗng hoặc chỉ DONE và ngoài cửa sổ, kể cả DONE thiếu hạn. Trả `no_tasks_due_in_window`, counts 0, probability/modelVersion null, UI thông báo riêng. | AI unit, HTTP, browser + DB |
| AT-05 | FR-001, D2 / AC-004-01, AC-004-05 | Xác minh ngày tại 16:59:59Z và 17:00:00Z, server bỏ ngày do caller gửi. Đọc Task xuyên Sprint của đúng Project. Retry là lượt đọc mới. | NestJS unit/E2E, đối chiếu ngày ở browser |
| AT-06 | FR-002 / AC-004-02 | Model mất/hỏng và scored trả 503 với chỉ dẫn khôi phục model cố định, không lộ secret. FastAPI thực sự dừng → NestJS 503; upstream non-2xx hoặc core sai/JSON sai → 502; chậm quá 4 giây → 504. | FastAPI test double model, Risk Client unit/HTTP test double, FastAPI thật cho ca dừng |
| AT-07 | FR-002 / AC-004-02, AC-004-04 | Browser đang có lượt thành công, gọi khi FastAPI dừng → UI lỗi + Thử lại, không show điểm cũ. Khởi động lại, thử lại, rồi chuyển Project và kiểm không lẫn kết quả. | Browser + DB + FastAPI thật |
| AT-08 | D3 / AC-004-04 | PM chủ đúng Project được phép. PM khác, HR, DEV, Origin sai → 403; phiên thiếu/hết hạn → 401; UUID sai → 400, không tồn tại → 404. Ca bị chặn trước lượt gọi AI, sai Project ID trong core upstream → 502. Service key thiếu/sai/lặp với cấu hình hợp lệ → 401. | HTTP E2E có kiểm spy, smoke runtime dev/clone |
| AT-09 | D3 / AC-004-04 | Chốt fixture, so giá trị toàn bộ dòng theo khóa ổn định tại `projects`, `tasks`, `project_allocations`, `application_results` trước và sau các lượt Risk scored, fallback, lỗi, retry, bị chặn. So count và digest hoặc diff từng dòng. Lượt chạy phải cô lập khỏi thao tác ghi khác. | DB dev/clone thật |
| AT-10 | FR-002, D3 / AC-004-02, AC-004-05 | Đối chiếu ba SHA-256 trước/sau. Dựng lại generator và split, chỉ suy luận từ artifact. Tái lập đủ metric và đối chứng trên 424 mẫu. | Python local, log digest/kết quả |
| AT-11 | D3 / AC-004-05 | Chạy đầy đủ backend unit/E2E, frontend và AI unit. Ghi nhận 001, 002, 003, 005, 006 qua suite và đối chiếu các luồng tích hợp dev/clone theo kịch bản hiện hành. | CI/local + runtime kiểm tập trung |
| AT-12 | FR-003 / AC-004-06 | Từ artifact kiểm tích từng feature, dấu, 0, đúng thứ tự. Logit và xác suất tái lập đúng score trên 1.734 snapshot. Qua wire đối chiếu số thực với sai số ≤ `1e-12`, D4 mới luôn có explanation trên scored hợp lệ. | AI unit, JSON HTTP, NestJS E2E |
| AT-13 | FR-003 / AC-004-07 | Browser hiển thị nhãn tiếng Việt, giá trị dẫn xuất, chiều tăng/giảm, bỏ 0 và giới hạn synthetic. Đối chiếu yếu tố lớn nhất từng chiều với cùng payload. | Frontend unit, browser + DB + FastAPI thật |
| AT-14 | FR-003 / AC-004-08 | Hai trạng thái không chấm điểm vắng explanation. Cũ/mới, trường malformed, số không hữu hạn, thiếu feature/sai tổng và core sai được xử lý theo contract. Hồi quy kiểm explanation hợp lệ từ Python với 10.000 Task. | AI HTTP, Risk Client unit/E2E, Frontend unit, browser fallback |

## Rủi ro, điều kiện và thứ tự

- Panel ghi ngày đánh giá theo giờ Việt Nam. README đối chiếu snapshot tại lượt đọc runtime với snapshot cuối ngày của generator. Fixture browser dựa theo ngày chạy.
- Một payload ngoài 2xx từ FastAPI hiện thành 502 ở NestJS. Không dùng `/health` làm bằng chứng model sẵn sàng, thử ca `scored` sau restart.
- D4 có thể mất dữ liệu ở whitelist hoặc lộ số làm PM hiểu sai. Bật parser tùy chọn qua Backend rồi UI, và cuối cùng bật producer FastAPI. Khi cần rollback có thể ngừng phát trường mới trước, core vẫn dùng được. Test tương thích theo contract.
- Blocker trước triển khai là duyệt D1–D3/spec/plan và thiết lập dev hoặc clone đủ role/fixture. D4 thiếu duyệt không chặn MVP. Nếu browser không thể chạy với FastAPI và DB thật, D3 chưa nghiệm thu dù test double đạt.
- Dự kiến **13–18 giờ công** cho MVP D1–D3 gồm 4–5 giờ tài liệu/tái lập, 4–6 giờ sửa nhỏ và kiểm thử ranh giới, 5–7 giờ runtime/hồi quy. D4 thêm **4–6 giờ** nếu duyệt và còn thời gian. Chọn ưu tiên D1–D3, hoãn D4 khi lấn thời gian nghiệm thu. [Thứ tự tác vụ](tasks.md)

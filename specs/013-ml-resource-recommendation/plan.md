# Kế hoạch triển khai — ML Resource Recommendation 013

**Nhánh** · `codex/013-ml-resource-recommendation` · **Ngày** · 2026-12-10
**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db` · **Trạng thái** · D013-09 hoàn tất Final Gate 3 desktop-first trong phạm vi synthetic demo.
**Đầu vào** · [Đặc tả 013](spec.md), D013-00…06. Quyền triển khai ML-P0 chỉ áp dụng cho nghiên cứu độc lập.

## Tóm tắt

Giữ chế độ xếp hạng theo Skill–Week. Thêm chế độ AI Task cho PM owner với lát cắt TODO chưa giao, trọn estimatedHours trong tuần Việt Nam hiện tại. Backend chọn ứng viên và tạo feature. FastAPI suy luận trên artifact độc lập đã được phê duyệt. PM có điểm chuyển xác thực sang What-if và tiếp tục Decision, Apply, Assignment riêng. Journal theo Task revision cho phép tái dựng outcome sau thời điểm thu thập được duyệt.

## Technical Context

| Hạng mục | Thiết kế |
| --- | --- |
| Runtime | React/TypeScript/Vite, NestJS/TypeORM, MariaDB/MySQL, Python 3.12/FastAPI/scikit-learn 1.8.0. Windows PowerShell cho acceptance. Node tối thiểu 24.15.0 theo README, workspace Gate 2 đang 24.14.1. |
| Phụ thuộc | Tận dụng package và module hiện có, joblib là dependency của scikit-learn. Dùng chuẩn JSON, crypto, Pydantic và test runner hiện hành. Không yêu cầu SHAP, microservice, queue, registry hay feature store mới. |
| Lưu trữ | Dataset/model synthetic offline, Recommendation artifact tách Risk. Bổ sung journal theo Task revision và một cột provenance nullable bên evidence Decision. |
| Giới hạn | 100 ứng viên/request, một batch đầy đủ, cap trước khi scoring, không cắt âm thầm. Đề xuất timeout nội bộ 1,5 s cho fetch kể cả đọc body, giới hạn payload và concurrency; đo theo [Research](research.md#r03--model-selection-và-tiêu-chí-phát-hành-đề-xuất). |
| Kiểm thử | Frontend node:test, Backend Vitest/Supertest, Python unittest. Nghiệm thu tương lai trên MariaDB clone, NestJS/FastAPI thực và Chrome. |

## Constitution Check

| Nguyên tắc | Kiểm trước nghiên cứu và sau thiết kế |
| --- | --- |
| I–II, XIV | Gate 1 approved with conditions, Gate 2 giữ tài liệu. D013-05 và đề xuất kỹ thuật cần final review. Git metadata và workflow quản trị không đổi. |
| III–V | Hợp đồng Skill–Week/proof/Exact Max Flow/Risk giữ nguyên. Bổ sung endpoint và provenance có phiên bản riêng. Tái dùng auth, decimal, capacity, TaskWriter, UI và Python runtime. |
| VI–VIII, XIII | 23 AC quan sát được, kế hoạch mapping và test có dữ liệu xác định. Lượt này dùng bằng chứng source/test lịch sử rõ SHA. Checklist runtime để mở. |
| IX–X | Model synthetic có nguồn và cổng NO-GO. PM điều khiển lựa chọn, What-if, Decision, Apply, Assignment. |
| XI | Scope server-side và evidence có chữ ký; giữ các lock nghiệp vụ. Journal ghi nguyên tử. Quyền dữ liệu, retention và export thật cần duyệt trước khi mở logging thật. |
| XII | Hồ sơ feature được dẫn từ Chapter 9 và chỉ mục tiến độ. |

Kết quả kiểm thiết kế dự kiến đáp ứng Constitution nếu đóng các cổng review đã nêu. [Constitution](../../.specify/memory/constitution.md)

## Project Structure

### Tài liệu feature

[Spec](spec.md) · [Decisions](decisions.md) · [Research](research.md) · [Data model](data-model.md) · [Quickstart](quickstart.md) · [API nghiệp vụ](contracts/ai-task-recommendation-api.md) · [Inference API](contracts/ml-inference-api.md) · [Outcome contract](contracts/outcome-collection.md) · [Tasks](tasks.md) · [Acceptance](checklists/acceptance.md)

### Thư mục triển khai dự kiến

| Thành phần | Tái sử dụng | Bổ sung sau approval |
| --- | --- | --- |
| Backend | `backend/src/projects/`, [ProjectsController](../../backend/src/projects/projects.controller.ts), [RemainingAvailabilityService](../../backend/src/employees/remaining-availability.service.ts), [TaskWriter](../../backend/src/tasks/task-writer.service.ts), auth guards và decimal helpers | Service/controller DTO AI Task, client FastAPI, encoder receipt và bridge What-if. Evidence v3 và provenance, guard AI-origin ở Decision/Apply. Ánh xạ journal, migration additive. |
| Frontend | [ProjectDetailView](../../frontend/src/projects/ProjectDetailView.tsx), [ProjectWhatIfSimulation](../../frontend/src/projects/ProjectWhatIfSimulation.tsx), [simulationRun](../../frontend/src/projects/simulationRun.ts), `frontend/src/components/ui/` | Chế độ AI dùng design system, ứng viên/explanation, nguồn điểm, trạng thái stale/fallback. Dùng adapter transport của What-if cho route mới và giữ parser legacy. |
| AI Service | [FastAPI main](../../ai-service/main.py), [Risk client](../../backend/src/projects/risk-client.ts) làm mẫu guard/network, dependency pin hiện có | `ai-service/recommendation/{schemas,features,synthetic,train,evaluate,predict,explain}.py`, `ai-service/artifacts/recommendation/` và `test_recommendation.py`. |

## Kiến trúc và chi tiết P0

### Capacity và eligibility

| Khái niệm | Ý nghĩa trong thiết kế |
| --- | --- |
| Declared availability | Tổng giờ HR khai báo theo Employee–Week. Declaration 0 tách khỏi chưa khai báo. |
| Remaining unallocated capacity | Declaration trừ **tất cả** Allocation đã Apply đúng Employee–Week, tính bằng số decimal exact. |
| Applied project allocation | Giờ cam kết cho Project trong tuần, có nguồn Decision; chưa chia giờ cho Task. |
| Estimated task hours | Ước lượng Task. D013-05 cần đủ trọn lượng này từ quỹ chưa phân bổ. |
| Actual worked hours | Schema chưa có. `activeTaskCount` và tỷ lệ allocated/declared mô tả bối cảnh chứ không đo giờ làm. |
| Assignment eligibility | Điều kiện riêng 010, gồm Allocation dương đúng Project và tuần Việt Nam hiện tại, DEV active và Task revision. |

Kiểm Task thuộc PM owner qua Project→Sprint→Task, TODO chưa giao, deadline từ ngày Việt Nam hiện tại tới Chủ nhật, estimatedHours hữu hạn dương, Skill server xác minh từ ID do PM xác nhận. Đọc eligibility và feature trong giao dịch chỉ đọc REPEATABLE READ ngắn, hoàn tất trước gọi HTTP. Lọc DEV active, skill link, `AVAILABLE`, remaining exact ≥ estimate và không có Allocation trên cùng Project–Week. Không yêu cầu đã có Allocation để xếp hạng P0. Task khác đang mở chỉ dùng đếm bối cảnh; hệ thống chưa có ledger Task. Không cấp reservation. Kiểm lại quyền và fingerprint của Task/tập ứng viên đủ điều kiện sau inference bằng snapshot mới, bao gồm revision declaration, exact capacity, active DEV, Task count, Skill và tuần/ngày địa phương. Nếu thay đổi, trả stale thay vì trộn snapshot. Với >100 ứng viên hợp lệ, chế độ AI trả trạng thái vượt giới hạn có số lượng, giữ điểm vào Skill–Week riêng.

### Handoff, Decision và Apply

Receipt ký riêng cho việc chọn ứng viên gắn PM, Project, Task/revision, Skill, Employee, ngày/tuần, exact hours, fingerprint và model provenance khi có. What-if adapter kiểm receipt, tái đọc context, chạy mô phỏng trọn estimatedHours và thu proof cũ bên trong Backend. Phản hồi mô phỏng phát hành evidence v3 cho nguồn AI, giữ shape cũ của kết quả, xác thực exact. Decision lưu provenance nullable cùng bằng chứng giờ sau xác thực. Apply giữ receipt replay trước nhánh ghi mới, tái kiểm Task/revision và cùng Project–Week đối với AI-origin. Kiểm trùng cùng Project–Week dưới khóa Employee kể cả remaining exact trùng lại. Existing v1/v2 và luồng nguồn lực theo Skill–Week tiếp tục qua policy cũ. Thiết kế v3 cần review ảnh hưởng decoder, signing và thứ tự lock. [API nghiệp vụ](contracts/ai-task-recommendation-api.md)

### Luồng PM và outcome

```mermaid
sequenceDiagram
    actor PM
    participant UI as PM Workspace
    participant BE as NestJS
    participant AI as FastAPI Recommendation
    participant DB as MariaDB
    actor DEV
    PM->>UI: Chọn Task và xác nhận Skill
    UI->>BE: Yêu cầu AI Task Recommendation
    BE->>BE: Kiểm phiên PM và ownership
    BE->>DB: Đọc Task, eligibility và feature snapshot
    BE->>AI: Gửi batch Employee–Task
    AI->>AI: Kiểm schema, chạy model và giải thích
    AI-->>BE: Trả score, provenance và giải thích
    BE->>DB: Tái kiểm scope và độ mới
    BE-->>UI: Trả ranking hoặc trạng thái fallback
    PM->>UI: Chọn ứng viên và yêu cầu What-if
    UI->>BE: Gửi receipt và runId
    BE->>DB: Xác thực lại Task, tuần và capacity
    BE-->>UI: Tác động giả định và evidence v3
    PM->>BE: ACCEPT hoặc REJECT
    BE->>DB: Ghi Decision và provenance
    opt PM chủ động Apply sau ACCEPT
        PM->>BE: Apply
        BE->>DB: Khóa và kiểm lại rồi ghi Allocation
    end
    opt PM chủ động Assignment hợp lệ
        PM->>BE: Assign Task
        BE->>DB: Ghi Task và journal trong một transaction
        DEV->>BE: Cập nhật status theo quyền hiện hành
        BE->>DB: Ghi Task và journal trong một transaction
    end
    Note over BE,DB: Chỉ dùng episode đã chín và dataset đã được duyệt
```

Timeout hoặc batch invalid → fallback có nhãn nếu snapshot eligibility còn hợp lệ. Context cũ → tải lại Task và xếp hạng, không dùng receipt cũ. Apply không rõ kết quả → dùng route đối chiếu hiện hành. Assignment lỗi commit → đọc lại Task/revision trước retry. Ghi journal lỗi → rollback cùng Task. [Outcome contract](contracts/outcome-collection.md)

### Frontend và tác động

Trong tab Nguồn lực của PM, dùng hai điểm vào có nhãn rõ. AI mode có selector Task và Skill xác nhận, estimate, deadline, W0, timestamp, số ứng viên eligible và bảng/ranking có giờ exact, provenance, cold-start và XAI. Trạng thái gồm chưa chọn, loading, thiếu/ngữ cảnh ngoài P0, rỗng, ML, fallback, không chấm, stale và lỗi. Tắt handoff khi receipt hết hiệu lực, Task đã đổi hoặc quyền mất. Huỷ request cũ và dùng generation ID + Task/revision/Skill/mode để bỏ response muộn. Dùng state, thư viện UI và decimal formatter hiện có, hỗ trợ bàn phím và live region trạng thái. D013-09 kiểm Chrome desktop tại 1366×768, 1440×900 và 1920×1080, theo giao diện hiện có. HR/DEV giữ workspace hiện hành. DEV status bổ sung journal ở Backend. Nguồn contextual inference không gửi nội dung Task liên Project cho browser khác scope.

## Phases và chiến lược kiểm thử

**Phê duyệt có điều kiện ML-P0.** Thực hiện T005–T007 và T023 độc lập trong `ai-service/recommendation/`, dùng hai bộ feature theo D013-06 và mô phỏng D013-05. Training chỉ đọc TRAIN / validation trước khi khóa ứng viên; final holdout mở một lần theo protocol. Dataset lưu ngoài database nghiệp vụ. Inference và XAI kiểm qua harness Python. T004 là projection nghiệp vụ tương lai, generator chỉ tái hiện semantics D013-03 để T006 có thể chạy độc lập. Các thiết kế tích hợp dưới đây phục vụ review tiếp theo. [Protocol ML-P0](ml-p0-protocol.md)

**Phê duyệt tích hợp D013-07.** T008/T009 dùng profile JSON đã duyệt, T010/T011 cung cấp ranking chỉ đọc và T016 hiển thị lựa chọn ứng viên. Sau inference không cấp selection receipt hay evidence. Các bước What-if v3, thay đổi Apply/Assignment, migration và outcome collection trong sequence vẫn thuộc thiết kế chờ duyệt. T024 xuất hai gói review, T025 chạy kiểm tra tích hợp cô lập trong môi trường hiện có. [Quyết định](decisions.md#d013-07--tích-hợp-synthetic-demo-có-điều-kiện)

1. **A · Data foundation** — schema, repository, TaskWriter và policy label.
2. **B · Dữ liệu/model** — khóa protocol, generator, parity, train/evaluate ở gate sau và quyết định GO/NO-GO.
3. **C · Inference FastAPI** — artifact, XAI, guard, lỗi và readiness cô lập với Risk.
4. **D · Backend** — snapshot, recheck, fallback, receipt, What-if và các kiểm tra AI-origin sau Decision.
5. **E · Frontend** — tích hợp chế độ mới và giữ consumer cũ chạy.
6. **F · Nghiệm thu** — migration/rollback trên clone, stack thật, read-only checks, regression, evidence và review.

Map ca Unit/HTTP/AI/Browser/DB đến 23 AC trong [Acceptance](checklists/acceptance.md). Dùng bộ 368 ca làm mốc source tương đương, bổ sung ca theo AC và không đổi kỳ vọng cũ để đạt PASS. [Quickstart](quickstart.md)

## Rủi ro và rollback

- **Selection bias và khác biệt thời điểm.** Chỉ lấy outcome episode quan sát được, tách snapshot trước Apply và trước Assignment. Real data ngoài demo. Gate model thất bại giữ rule-based.
- **Race và source giờ.** Dùng snapshots ngắn, postcheck, expiry và check lúc ghi thật. Ledger Task và reuse Allocation cùng Project ở ngoài P0. V3 có tình huống rollover, expiry và concurrent same-Project allocation cần test riêng.
- **Quyền và thời gian lưu.** Chưa mở logging trên dữ liệu thật hoặc API export khi chưa có chính sách. Demo dùng instance synthetic cô lập. Retention/biên vận hành chờ review.
- **Rollback vận hành.** Tắt AI mode và giữ khả năng đọc/xử lý Decision v3 đã có. Có thể tắt inference riêng và giữ đọc provenance, guard Apply v3 và journal. Rollback binary cũ chỉ khi chặn xử lý Decision v3 chưa Apply hoặc có phương án duy trì guard. Đánh dấu khoảng trống quan sát nếu writer cũ chạy. Giữ bảng additive trong rollback thường và bảo toàn Task/Allocation đã commit. Chỉ down migration trên clone đã thử restore và sau khi lưu artifact có thẩm quyền. [Data model](data-model.md#di-trú-và-phục-hồi)

## Complexity Tracking

Không đề xuất ngoại lệ Constitution. V3 thêm provenance vì guard remaining exact hiện hành không đủ phát hiện hai phương án AI cùng Project–Week khi quỹ khai báo được tăng xen giữa. Một cột nullable và một journal đủ cho các luồng cần bảo toàn. [Research R05](research.md#r05--lựa-chọn-tích-hợp)

### Gate 3 — Closed-loop được duyệt có điều kiện

D013-08 tiếp nối lát cắt chỉ đọc D013-07. Bật issuance và journal bằng opt-in riêng, cùng ràng buộc demo hiện hành và xác minh fixture ở runtime. Receipt nguồn ML giữ exact required/support, capacity và provenance. Việc ghi Decision và Apply áp dụng matrix khóa trong review v3. T018 cần chứng minh chỉ một Apply nguồn AI theo Project–Task–Week và replay không phụ thuộc context đã đổi. Down chỉ dùng khi dữ liệu mới còn rỗng. Khi đã có dữ liệu Gate 3, giữ schema và bằng chứng, chỉ diễn tập restore trên đích cô lập.

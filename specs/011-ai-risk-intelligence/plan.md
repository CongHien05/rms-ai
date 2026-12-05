# Kế hoạch Milestone 011 — AI Risk Intelligence & Portfolio Dashboard

**Gate 2 · 06/12/2026.** Baseline `1f532f361fc3505e9c2df6d3502634da7317bb9b`. [Đặc tả](spec.md) · [Research](research.md) · [Tasks](tasks.md) · [Nghiệm thu](checklists/acceptance.md).

## Tóm tắt và bối cảnh kỹ thuật

Dùng NestJS, TypeORM, MariaDB/MySQL, React/TypeScript V4, FastAPI và bộ test hiện có. P0 thêm một bảng bất biến, GET Risk và Portfolio, một bề mặt danh mục trong PM `#overview`, lịch sử/XAI, comparison và trend trong Risk của Project. Giữ mô hình, artifact, hợp đồng upstream, Auth/RBAC, Allocation, Availability, Task Workflow và prototype. Ưu tiên module hiện có và biểu đồ code-native với lịch sử dạng chữ, không cần thư viện biểu đồ mới.

| Lát cắt | Đường triển khai và điểm kiểm chứng độc lập |
| --- | --- |
| A · Persistence và migration | `backend/src/projects/` tái dùng `ProjectRiskService`, `RiskClient`, ownership/locks 010. `backend/src/database/` thêm migration additive và entity. Điểm kiểm chứng là POST 200 chỉ sau commit, chính xác bytes/score và replay cùng ID trên clone. [Data model](data-model.md). |
| B · History và Comparison | API trong Projects module. V4 Risk panel giữ CTA đánh giá, thêm history/detail/comparison và trend. Điểm kiểm chứng là reload/login đọc lại đúng ID, comparison hợp lệ, chart gap đúng. [Risk API](contracts/risk-assessment-api.md) · [Snapshot và độ mới](contracts/snapshot-freshness.md). |
| C · Portfolio Dashboard | API đọc riêng trong phạm vi PM, aggregate Sprint/Task và latest theo tập hợp. `frontend/src/projects/` mở rộng `#overview`; dùng navigation và danh sách Project V4. Điểm kiểm chứng là số liệu SQL khớp và mở dashboard có 0 inference. [Portfolio contract](contracts/portfolio-api.md). |
| D · Integration và regression | `backend/test/runtime/` tái dùng [runner 010](../010-task-assignment-closed-loop/quickstart.md#5-runner-gate-3-trên-windows), fixture 007/008–010 và Chrome profile cô lập. Điểm kiểm chứng là đủ ma trận AT, 347 baseline, build/lint và checksum. [Quickstart](quickstart.md). |

## Constitution Check

- I–IV. PRD, Decision Log và AC nguồn đã ghi đúng nội dung brief. 13 FR/AC có truy vết D011 và AT. Thay đổi migration/caller có contract và kịch bản chuyển phiên bản.
- V–VIII. Tái sử dụng stack, parser, scoped authentication và harness 010. Ghi các ca chuẩn, lỗi, đua ghi, migration và bằng chứng cần lưu. Không thay assertion baseline ngoài thay đổi đã chốt trong contract.
- IX–XI. Dữ liệu danh mục lấy từ nghiệp vụ, score có nhãn synthetic 004. PM vẫn quyết định đánh giá, What-if, Accept và Apply giữ invariant. Scope owner được kiểm phía server ở đọc, ghi và replay. Không nạp session/secrets vào snapshot hoặc minh chứng.
- XII–XIV. Gate 2 cập nhật hồ sơ và tiến độ, ghi rõ hồi quy hiện tại so với AT chưa chạy. Gate 3 và các thao tác phát hành cần quyết định riêng. [Constitution](../../.specify/memory/constitution.md) · [AGENTS](../../AGENTS.md).

## Transaction, consistency và rollout

1. **Capture.** Xác thực và kiểm owner theo Principal. Tra replay đã commit. Nếu cần suy luận, một SELECT owner-scoped đọc Project/Task qua Sprint kể cả khi không có Task, cùng mốc UTC tại câu truy vấn. Serialize một lần, SHA-256 trên chính bytes gửi đi. Kết thúc đọc DB trước HTTP FastAPI.
2. **In-flight.** Giữ timeout 4 giây và validation 004. DEV hoặc PM có thể sửa Task trong khi chờ; payload đã chốt và kết quả lưu vẫn thuộc snapshot cũ. Qua nửa đêm VN giữ ngày đã capture. Late response không đổi latest vì GET xếp theo `capturedAt DESC, id DESC`.
3. **Commit.** Dùng transaction ngắn `READ COMMITTED`; thứ tự lock Account → Session → Project theo 010, kiểm actor/role/phiên/owner lần nữa rồi insert. Dùng chế độ khóa đọc tương thích MariaDB hiện có. Không khóa Task ở giai đoạn ghi lịch sử. Unique race rollback rồi tra winner bằng fresh authorized read. Nếu chưa xác định commit, trả outcome unknown, dùng lại key để đối chiếu. [Idempotency và lỗi](contracts/risk-assessment-api.md#idempotency-và-lỗi).
4. **Reads.** List/query luôn scope theo Project hiện thuộc owner. Dashboard gom theo scope và dùng snapshot đọc nhất quán ngắn cho totals, latest, dữ liệu freshness. Giữ `asOf`; độ mới không ghi đè lịch sử. Nếu kiểm thêm dữ liệu freshness thất bại, ghi unknown theo contract. [Freshness](contracts/snapshot-freshness.md).
5. **Rollout.** Migration trên clone trước, kiểm digest legacy và chạy app 010 với schema additive. Khi triển khai được phép, chuyển theo DB → tất cả Backend hỗ trợ lưu → UI mới, tạm dừng POST Risk trong cửa sổ fleet mixed nếu cần để tránh lỗ hổng lịch sử. Khi rollback ứng dụng, giữ bảng và ghi mốc gián đoạn. Chỉ thử `down` phá hủy dữ liệu 011 trên clone. [Migration](data-model.md#nâng-cấp-và-khôi-phục).

## Ma trận caller

| Caller | Lát cắt tương thích |
| --- | --- |
| `ProjectRiskAssessment`/parser 010, HTTP suites/rehearsal 004/010 | Giữ POST path, status 200 và core, ngày, XAI tùy chọn. Response 011 thêm ID/thời gian khi đã lưu. Không có header mới vẫn chạy, mỗi POST là thao tác độc lập. Mã lỗi AI 004 giữ nguyên. Ghi lỗi dùng 503 hiện có với mã chi tiết. |
| UI 011 và Backend 010 | POST 004 vẫn chấm được và có `assessmentDate`. UI báo điểm hiện tại và bề mặt lưu chưa khả dụng khi thiếu ID hoặc API đọc 011. Tổng quan fallback V4 đọc `GET /projects`, giữ navigation và không biến lỗi đọc thành totals 0. |
| AI service 004 | Giữ đường dẫn, token, kiểu dữ liệu, file artifact và rule scored/unscored. Payload được chuẩn hóa thứ tự trước khi gửi nhưng giữ nguyên multiset và semantics. Kiểm parity thật và checksum. |
| Task, Apply, Auth, `#prototype` | Không có thay đổi hợp đồng. Closed-loop đảm bảo Apply chỉ sau ACCEPT, Assignment theo 010, DEV status theo quyền/revision và freshness cập nhật khi PM làm mới. |

## Tổ chức nghiệm thu và ước lượng cập nhật

Ma trận có **20 AT**, giữ baseline **347/347** và bổ sung suite 011. Mỗi lát cắt độc lập về bằng chứng; C dùng kết quả A và hàm freshness dùng chung, có thể chuẩn bị UI/API contract song song khi A ổn định. D chạy sau A, B, C. [Tasks](tasks.md) · [Checklist](checklists/acceptance.md).

| Lát cắt | Ngày công triển khai và nghiệm thu |
| --- | ---: |
| A · Một bảng, canonical snapshot, xử lý replay và migrate | 3–4 |
| B · List/detail, compare, freshness, trend trong Risk | 2–3 |
| C · Aggregate API và Tổng quan V4 | 2–3 |
| D · Clone, closed-loop, compatibility và regression | 3–4 |
| **Tổng P0 sau Gate 2** | **10–14** |

Gate 1 dự kiến 13–20 ngày công gồm 1–2 ngày khóa Gate 2. Ước lượng mới tính từ sau khi duyệt Gate 2, tái dùng V4/runner, thêm trend từ dữ liệu đã có và bỏ ledger/lease, Top 10, automatic retention. Chưa có số đo truy vấn 011. Cần review các mặc định ở [research](research.md#các-mặc-định-cần-technical-lead-review). Không có blocker lập hồ sơ. Việc triển khai và nghiệm thu phụ thuộc quyết định của Technical Lead và quyền Gate 3.

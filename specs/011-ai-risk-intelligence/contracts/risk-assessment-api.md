# Hợp đồng API Risk Assessment — 011

Hợp đồng hiện hành cho 011. Bốn route Risk trong bảng giữ PM owner ở phía server. Hợp đồng upstream 004 vẫn áp dụng giữa NestJS và FastAPI. [Danh mục PM](portfolio-api.md) · [Release notes](../../../chapter-09-ai-technical-documentation/docs/milestone-011-release-notes.md).

Path dưới đây là NestJS; Vite proxy `/api`. Truy cập bằng phiên PM hiện hành, `Cache-Control: no-store`, kiểm Origin cho POST theo 002. Mọi query đánh giá, list, detail, compare và replay buộc scope owner ở server. Actor và Project lấy từ `Principal` và path sau kiểm UUID, không lấy từ body tùy chỉnh. [Auth 002](../../002-auth-rbac/contracts/auth-rbac-api.md) · [Risk 004](../../004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md).

| Route | Request và kết quả 200 |
| --- | --- |
| `POST /projects/:projectId/risk-assessments` | Giữ cách gọi 004, không nhận input model từ browser. Header tùy chọn `Idempotency-Key`. Giữ `projectId`, `assessmentDate`, `status`, `probability`, `modelVersion`, hai count và `explanation` tùy chọn. Chỉ sau commit bổ sung `assessmentId`, `capturedAt`, `completedAt` UTC. Hai unscored có hai trường score/model `null` và không có XAI. Replay trả cùng fields/values của lượt đã lưu. |
| `GET /projects/:projectId/risk-assessments?limit=&cursor=` | `items`, `nextCursor`, `asOf` và `latest` trên trang đầu. Mỗi item có ID, ngày/mốc capture/completion, status, counts, probability/model nullable và identity so sánh nếu được xác minh. `latest` gồm item và `freshness`, `null` khi không có row; trang tiếp theo bỏ field `latest`. `items: []` khi Project rỗng lịch sử. Mặc định 25, tối đa 100 row. |
| `GET /projects/:projectId/risk-assessments/:assessmentId` | Item + `actorAccountId`, target/cửa sổ và versions, `taskCount`, feature/provenance, XAI hợp lệ, `freshness`, `asOf`. Không trả snapshot bytes, hash, key, tên Task, danh tính tài khoản khác hay secrets. Chi tiết thuộc Project đã scoping; ID assessment có ở Project khác trả 404 giống ID không tồn tại. |
| `GET /projects/:projectId/risk-assessments/comparison?baseId=&targetId=` | Đặt route tĩnh trước detail. Hai UUID khác nhau của cùng Project trong path. Trả hai detail thuộc scope, `compatibility` kèm lý do và delta theo contract dưới đây. Input UUID sai/trùng trả 400, ID thiếu/sai Project trả 404 sau khi kiểm owner. |

Cursor lịch sử keyset dùng cặp `(capturedAt, id)` giảm dần, kiểm project và giới hạn/shape, không tin account từ cursor. Có thể đọc tiếp trên danh sách đang cập nhật; quay lại trang đầu để thấy các commit đến muộn nằm trước cursor. Detail lịch sử lưu dữ liệu trước đó, GET nêu `asOf` riêng để không lẫn dữ liệu hiện hành. [Canonical và freshness](snapshot-freshness.md).

## Idempotency và lỗi

1. UI 011 tạo một UUID `Idempotency-Key` mới cho mỗi lần PM chủ động bắt đầu, giữ cùng key cho retry khi mất phản hồi, lỗi timeout hoặc outcome unknown. Chỉ giữ trạng thái pending tối thiểu theo actor/Project, có thể qua reload cùng phiên, dọn khi đã xác nhận hoặc kết thúc phiên. Trùng header, key không đúng hoặc key ngoài UUID trả 400. Caller cũ thiếu key mỗi POST có identity server riêng và không có đảm bảo dedupe giữa hai request HTTP độc lập.
2. Tra row đã commit bằng scope `(projectId, actorAccountId, requestKey)` sau kiểm quyền, replay 200 trước capture/FastAPI. Chưa có row thì có thể suy luận trên snapshot của lần xử lý. Hai lần cùng key in-flight có thể cùng gọi FastAPI, unique constraint cho tối đa một row. Nếu insert đụng đúng constraint key, rollback rồi đọc winner bằng lần đọc mới sau kiểm quyền và trả 200 cùng assessment. Hai key khác nhau là hai thao tác riêng, có thể lưu hai snapshot.
3. Một timeout/rollback đã xác nhận và chưa có row cho phép retry cùng key. Trước mọi retry, tra row mới nhất theo **key**; nếu vẫn chưa có, lần thực hiện lại có thể chụp input mới. Snapshot được ghi là của lần thắng commit. Mất xác nhận commit thì tra DB có thẩm quyền; nếu chưa đối chiếu được, trả `503 RISK_OUTCOME_UNKNOWN`. UI giữ key, báo chưa xác nhận và dùng lại key để đối chiếu. Không báo kết quả đã lưu dựa trên riêng response FastAPI. Key chống lặp miễn là row còn lưu, P0 không có policy tự hết hạn.
4. Giữ `400` path sai, `401` phiên thiếu/hết hạn, `403` role/owner hoặc Origin không đạt, `404` Project thiếu theo 004. Giữ `502` upstream non-2xx/sai nội dung, `503` upstream không khả dụng và `504` timeout 4 giây; core sai hoặc response vượt **64 KiB** đề xuất đi 502. `503 RISK_PERSISTENCE_FAILED` khi xác nhận rollback/lỗi ghi. Đề xuất `422 RISK_INPUT_LIMIT` nếu Project vượt **10.000 Task hoặc 1 MiB** canonical, trước inference. Giới hạn mới cần review vì có thể thêm nhánh lỗi cho caller 010; UI cũ dùng nhánh retry/lỗi sẵn có. XAI tùy chọn sai hoặc vượt dung lượng bị bỏ riêng nếu core hợp lệ. Lỗi ở đây không tạo row hợp lệ.

## So sánh và trend

| Giá trị | Có delta khi | Cách hiển thị |
| --- | --- | --- |
| Probability | Hai lượt scored và cùng identity đã xác minh, cùng target D+1…D+7, input policy và model/schema tương thích. | `target - base` từ số gốc. UI đổi sang điểm phần trăm và ghi giá trị gốc của hai lượt. Ngày khác nhau được ghi là hai cửa sổ thời gian. |
| Feature | Cặp tương thích và cùng định nghĩa, đơn vị, có giá trị ở cả hai lượt. | Delta theo số Task hoặc ngày. Feature vắng trả `null` và lý do, giữ 0 khi là giá trị thực. |
| Contribution | Cặp tương thích và XAI đã xác minh ở cả hai với schema tương thích. | Delta theo logit. Thiếu XAI ở một lượt thì contribution delta `null`; score delta vẫn khả dụng nếu đạt điều kiện. |

Lý do điển hình `UNSCORED`, `MODEL_OR_SCHEMA_MISMATCH`, `IDENTITY_UNVERIFIED`, `FEATURE_UNAVAILABLE`, `XAI_UNAVAILABLE`. Hiển thị hai snapshot với lý do khi thiếu delta. Chỉ diễn giải sự khác nhau của đầu vào/điểm mô hình, giữ nhãn **PROPOSED DEMO** và không quy kết tác động của Apply.

**PROPOSED UI.** Trong Risk History hiển thị trend của **tối đa 25 lượt gần nhất đã lưu** từ trang đầu. Dùng thứ tự `capturedAt, id` tăng dần cho các điểm theo trục thời gian (label Việt Nam), xác suất từ 0–100%. Nếu thời gian trùng, giữ tie-breaker và đọc được từng điểm từ danh sách đi kèm. Unscored tạo khoảng trống có nhãn trạng thái; ngắt đường khi model/schema chưa được xác minh tương thích. Vai trò giải thích khác nhau của điểm thật 0%, unscored, chưa đánh giá, toàn unscored và lỗi đọc được thể hiện bằng chữ. Biểu đồ chỉ đọc lịch sử, không có route hoặc inference riêng và dùng được với bàn phím qua lịch sử dạng bảng. [Spec](../spec.md) · [AT-011-16](../checklists/acceptance.md).

## Làm rõ khi triển khai Gate 3

- Với request có key, body có trường hoặc query param bất kỳ trả 400. Caller 010 không có key vẫn giữ hành vi bỏ qua input từ body. Cùng scope/key với row có canonical schema hoặc input policy không tương thích trả `409 RISK_REQUEST_INCOMPATIBLE`. Thay đổi Task trong Project vẫn là replay hợp lệ nếu cùng key và cùng hợp đồng. Response luôn dùng snapshot đã commit của thao tác đó.
- Metadata history cung cấp `scoringIdentity`, `snapshotSchemaVersion`, `inputPolicyVersion` và `featureSchemaVersion` cho phép UI ngắt trend theo cùng ranh giới model/schema với comparison. Cấu hình Backend `RISK_SCORING_PROFILE=004` dùng profile release đã đối chiếu artifact. Đặt `unverified` khi không xác minh được profile đang chạy. [Snapshot và identity](snapshot-freshness.md#provenance-và-identity).

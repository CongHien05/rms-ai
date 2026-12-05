# Checklist nghiệm thu Gate 3 — Milestone 011

**Kết quả Gate 3 · 06/12/2026:** 20/20 AT đạt theo bộ kiểm tự động, MariaDB clone, Chrome và FastAPI thật. Bằng chứng và phân biệt lớp kiểm được ghi trong báo cáo. [Spec và FR/AC](../spec.md) · [Quickstart](../quickstart.md) · [Tasks](../tasks.md) · [Báo cáo Gate 3](../../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-gate3.md).

## A. Persistence và migration

- [x] **AT-011-01** · Nâng clone 010. So digest/count legacy, schema và migration ledger. Kiểm bảng mới rỗng, FK/index/NULL, đọc ghi bằng code 010 trên schema additive, UTC và round-trip dưới 1 ms. Diễn tập lỗi DDL/ledger, restore và down/up trên clone disposable. **AC-011-13.**
- [x] **AT-011-02** · PM owner chấm ca `scored` gồm cặp Task lặp và hạn D/D+1/D+7/D+8. So trace HTTP thực, blob, SHA-256, actor, hai mốc UTC, ngày VN, count, probability, model, feature và XAI với artifact. **AC-011-02/03/07.**
- [x] **AT-011-03** · Lưu `missing_deadlines` khi cùng tồn tại Task đủ điều kiện; lưu `no_tasks_due_in_window` khi rỗng cửa sổ hoặc rỗng Task. Reload xác nhận ID, counts, probability/model `null`, không XAI và không score 0 giả. **AC-011-02/07.**
- [x] **AT-011-04** · FastAPI lỗi HTTP, offline, timeout, JSON/body vượt giới hạn, core/Project/status/count sai. Đối chiếu lỗi theo contract, không có row cho thất bại. XAI tùy chọn sai chỉ bị bỏ; score hợp lệ vẫn lưu và feature có provenance phù hợp. Snapshot vượt giới hạn bị chặn trước FastAPI. **AC-011-02/07.**
- [x] **AT-011-05** · Tiêm lỗi ghi trước commit, mất ACK sau commit và lỗi đọc để đối chiếu. Kiểm rollback không có row; chưa xác định trả `503 RISK_OUTCOME_UNKNOWN`, giữ key; DB phục hồi trả đúng ID đã commit khi retry. UI chỉ báo đã lưu khi có kết quả xác nhận. **AC-011-02/04.**
- [x] **AT-011-06** · Hai request đồng thời cùng key trên hai kết nối, replay sau commit và retry theo key sau timeout upstream. Chỉ một row cho cùng scope/key; khi chưa có commit retry có thể chụp input mới. Kiểm key ở Project khác được xử lý riêng, key lặp header/bất hợp lệ bị từ chối, replay đã commit gọi 0 inference. **AC-011-04.**
- [x] **AT-011-07** · Hai key riêng, A chụp trước B nhưng B commit trước A. Cả hai row còn; latest history/dash vẫn B. Test capturedAt trùng bằng tie-breaker và mốc completion khác, kể cả latest unscored. **AC-011-04/05/11.**
- [x] **AT-011-08** · Dừng ở inference bằng barrier, DEV commit đổi status rồi cho AI trả. Task writer không bị giữ khóa do Risk, blob và score vẫn khớp snapshot cũ. Lần đọc sau báo cần đánh giá lại. Digest Allocation/Availability giữ nguyên qua cập nhật DEV. **AC-011-03/05/13.**
- [x] **AT-011-09** · Chụp ngay trước 00:00 VN, commit hôm sau theo clock kiểm soát. Ngày gốc giữ nguyên, freshness có lý do đổi ngày; test riêng đổi model/profile đã biết, identity chưa xác minh và unscored không dùng model. **AC-011-03/05.**
- [x] **AT-011-10** · Hai PM, HR, DEV, expired/revoked session, Origin sai và guessed assessment ID khác Project. Kiểm POST/GET/list/detail/compare/replay/dashboard cùng `no-store`. Thu hồi phiên hoặc quyền giữa inference và insert thì không tạo assessment. **AC-011-01/06/08.**

## B. History, Comparison và trạng thái Risk

- [x] **AT-011-11** · Reload/logout/login PM thấy cùng ID, chronology và chi tiết. Đổi phiên hoặc Project khi GET cũ bị trì hoãn không hiển thị dữ liệu cũ. History chưa có lượt có empty state. **AC-011-06/12.**
- [x] **AT-011-12** · Lịch sử nhiều hơn một trang, timestamp trùng, cursor sai scope và commit muộn. Kiểm không lặp ID trong traversal không có ghi mới, refresh thấy lượt mới, detail đúng provenance và feature vắng giữ trống. **AC-011-06/07/12.**
- [x] **AT-011-13** · So hai scored tương thích cùng Project và đổi base/target. Kiểm điểm phần trăm, feature số lượng/ngày, contribution logit và dấu với response/SQL. Giữ hai ngày và ngữ cảnh PROPOSED DEMO. **AC-011-08.**
- [x] **AT-011-14** · So cặp khác model/schema, identity chưa biết, unscored, feature thiếu và XAI vắng. Kiểm delta theo lý do, thiếu XAI vẫn xem score tương thích, giữ ô vắng thay vì gán 0. Dùng fixture test version, giữ artifact release. **AC-011-08.**
- [x] **AT-011-15** · DEV đổi Task, PM refresh thấy freshness mới cùng tiến độ. Thử chỉ đổi assignee/giờ/title/revision, đổi hạn, A→B→A và lỗi query Task. Phân biệt current, needs reassessment, unknown và never assessed. **AC-011-03/05/11.**
- [x] **AT-011-16** · Chart trang đầu có score 0, unscored giữa hai scored, điểm khác model/schema và hai điểm trùng timestamp. Kiểm chronology, khoảng ngắt, legend/chữ, all-unscored, empty, error và bàn phím. **AC-011-09/12.**

## C. Portfolio và D. Integration

- [x] **AT-011-17** · Đối chiếu totals/từng row với SQL cho hai PM, Project/Sprint rỗng, đủ status và latest unscored có thể đồng thời stale. Kiểm page-independent totals, mẫu số 0, unknown, owner và điều hướng. Mount/refresh/đọc history gọi 0 inference. Đo số truy vấn và `EXPLAIN` trên nhiều kích thước fixture. **AC-011-01/05/10/11.**
- [x] **AT-011-18** · Browser E2E V4 qua MariaDB + FastAPI thật. PM Risk → What-if/ACCEPT → Apply → Assignment → DEV cập nhật → PM xem stale → reassess → lịch sử → so sánh → reload và login. SQL có hai assessment, dashboard/trend khớp, giữ quyền vai trò. Kiểm 1366×768 và 390 px cùng các trạng thái và tab thật. **AC-011-09/10/11/12/13.**
- [x] **AT-011-19** · UI 010 → Backend 011, UI 011 → Backend 010 và full stack 011. Kiểm POST 200/core 004, lỗi hiện hành, key optional, fallback V4, không rò scope, giữ `#prototype`, Auth/Allocation/Task contracts. **AC-011-01/04/12/13.**
- [x] **AT-011-20** · Chạy lại 347 ca baseline, ca mới 011, build/lint hai app, SHA-256 ba AI artifact và `git diff --check`/links. Kiểm manifest và minh chứng thực tế trước khi xác nhận Gate 3. **AC-011-13.**

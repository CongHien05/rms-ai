# Milestone 011 — Báo cáo Gate 3 AI Risk Intelligence

**GATE 3 PASS — AI RISK INTELLIGENCE COMPLETE** · 06/12/2026. Chờ Technical Lead Final Review.

Technical Lead duyệt Gate 2 và người phụ trách xác nhận triển khai P0. Codex triển khai, đối chiếu với yêu cầu, thử lỗi/tranh chấp trên MariaDB cô lập và chạy luồng Chrome ba vai trò. Nhánh `codex/011-ai-risk-intelligence` bắt đầu ở `1f532f361fc3505e9c2df6d3502634da7317bb9b` và chứa thay đổi trong working tree. [Báo cáo Gate 1](milestone-011-risk-intelligence-audit.md) · [Đặc tả Gate 2](../../specs/011-ai-risk-intelligence/spec.md).

## Phạm vi hoàn tất

| Lát cắt | Kết quả | Đối chiếu |
| --- | --- | --- |
| A · Persistence và migration | `risk_assessments` bất biến qua API, lưu một bản ghi hợp lệ theo Project/actor/key. Blob canonical UTF-8 và SHA-256 khớp input FastAPI. Giữ hai mốc UTC `DATETIME(6)`, ngày VN, provenance và XAI hợp lệ. Cả hai unscored lưu probability/model `NULL`. Caller 010 vẫn dùng POST và đọc core 004. | T011-01–04 · AT-011-01–10, 19. [Data model](../../specs/011-ai-risk-intelligence/data-model.md) · [Write service](../../backend/src/projects/project-risk.service.ts). |
| B · History, Detail, Comparison, Trend | PM owner mở lịch sử có cursor, chi tiết feature/XAI, so sánh hai lượt cùng Project và giữ kết quả sau reload/login. Delta score theo điểm phần trăm. Feature/XAI thiếu được giữ vắng. Trend trang đầu đánh dấu điểm scored và ngắt tại unscored hoặc model/schema không tương thích. | T011-05–08 · AT-011-10–16, 18/19. [Risk API](../../specs/011-ai-risk-intelligence/contracts/risk-assessment-api.md) · [UI](../../frontend/src/projects/ProjectRiskHistory.tsx). |
| C · Portfolio Dashboard | Tổng hợp theo PM owner từ Project/Sprint/Task thật. Tiến độ gộp theo `DONE / tổng Task`. Tách chưa đánh giá, unscored, cần đánh giá lại và freshness chưa xác định. Điều hướng vào Project thật và giữ `#prototype` riêng. Mở/tải lại chỉ thực hiện đọc. | T011-09–12 · AT-011-17–19. [Portfolio API](../../specs/011-ai-risk-intelligence/contracts/portfolio-api.md) · [UI](../../frontend/src/projects/PortfolioOverview.tsx). |
| D · Integration và regression | MariaDB clone, Chrome 1366×768 và 390 px, FastAPI thật, chạy chéo UI/Backend 010–011, regression/build/lint/checksum và minh chứng. | T011-13–16 · AT-011-01–20. [Checklist nghiệm thu](../../specs/011-ai-risk-intelligence/checklists/acceptance.md) · [Tasks](../../specs/011-ai-risk-intelligence/tasks.md). |

## Migration, quyền và tính nhất quán

- Bản sao baseline 010 dựng từ Git, 9 migration và fixture có Assignment/revision cùng Allocation lịch sử. Backup và restore clone khớp digest legacy. Migration `AddRiskAssessments1791280000000` nâng 9→10, tạo bảng rỗng, xác nhận FK `RESTRICT`, unique key, index latest và timestamp microsecond. `down` rồi `up` và phục hồi tình huống DDL còn nhưng ledger thiếu đều kiểm trên clone. Backend 010 vẫn đọc/ghi Task trên schema additive. Guard datadir và port đã từ chối kết nối khi phát hiện cổng thuộc phiên 010, trước bước tạo schema thử. [Migration](../../backend/src/database/migrations/1791280000000-add-risk-assessments.ts) · [Runner](../../backend/test/runtime/risk-intelligence-runtime.mjs).
- Hai request cùng key cùng vào inference, trả cùng ID, SQL có một row. Lỗi DML trước commit rollback; mất xác nhận commit trả `RISK_OUTCOME_UNKNOWN` và replay cùng key trả row đã lưu qua lần đọc mới. Timeout thử lại với cùng key có thể chụp snapshot mới nếu chưa có lượt commit. Body/query thêm dữ liệu ở request có key bị chặn, key cũ khác hợp đồng nhận 409. Caller 010 thiếu key vẫn có thể đánh giá; mỗi POST của caller đó là một thao tác riêng. [Kiểm MariaDB](../../backend/test/runtime/risk-intelligence.mariadb.mjs).
- Capture kết thúc trước HTTP FastAPI. Trong ca barrier, PM cập nhật deadline giữa hai lần chụp, và lượt chụp sau hoàn tất trước. SQL giữ cả hai row, latest vẫn là lượt chụp sau. Tie-break theo ID giữ thứ tự ổn định khi timestamp trùng. Ca chênh một microsecond đọc đúng qua cursor. Lượt qua nửa đêm giữ ngày capture; lần đọc sau gắn lý do đổi ngày. Đổi assignee, tiêu đề, giờ và revision giữ Task fingerprint. Đổi status/deadline hoặc thêm Task làm đổi fingerprint. Lỗi đọc và model/schema chưa xác minh hiển thị trạng thái phù hợp theo hợp đồng. [Freshness](../../specs/011-ai-risk-intelligence/contracts/snapshot-freshness.md).
- Guard giữ `no-store`, PM owner và kiểm Origin cho POST. HR/DEV, PM khác, ID assessment khác Project và phiên bị thu hồi bị chặn trước khi ghi hợp lệ. Transaction ghi kiểm Account → Session → Project theo thứ tự 010. Digest Allocation/Availability/Decision sau Apply giữ nguyên qua Assignment và DEV cập nhật status. [Ma trận AT](../../specs/011-ai-risk-intelligence/checklists/acceptance.md).

## Portfolio và Browser E2E

Oracle SQL ở schema thử của PM cho **9 Project, 9 Sprint, 27 Task**, gồm `TODO=16`, `IN_PROGRESS=4`, `BLOCKED=2`, `DONE=5`, tiến độ `5/27`. Totals khớp ở các trang, PM thứ hai có scope riêng và PM không có Project nhận mẫu số 0, tỷ lệ `null`. Truy vấn dùng gom theo tập hợp, không có vòng lặp query theo Project. Ba lần gọi có 26 statement qua instrumentation, gồm quản lý transaction và xác thực. `EXPLAIN` chọn `IDX_risk_assessment_latest` cho lookup latest. Việc mở/tải lại dashboard và xem lịch sử không gọi inference. [Oracle và ca so SQL](../../backend/test/runtime/risk-intelligence.mariadb.mjs).

Chrome 158.0.8127.108 chạy V4 trên MariaDB 10.4.32 và FastAPI thật. HR sửa Skill/Availability, PM chạy Risk lượt đầu, Recommendation/Optimization, What-if → ACCEPT → Apply → Assignment, DEV hoàn thành Task. PM xem Dashboard gắn nhãn cần đánh giá lại, chấm lượt thứ hai, mở lịch sử, detail/XAI, comparison và trend. Cả hai điểm được tính từ snapshot fixture bằng artifact đang chạy. Reload và đăng nhập lại vẫn có hai ID. Chạy thêm ca chưa đánh giá, unscored, dừng FastAPI, loading, lỗi tải và phục hồi, thứ tự điều hướng và scope PM/HR/DEV. [Chrome runner](../../backend/test/runtime/risk-intelligence.chrome.mjs) · [Tương thích 010/011](../../backend/test/runtime/risk-intelligence.compatibility.mjs).

Minh chứng local trong `.local/mvp011/gate3/evidence/`. `mariadb/result.json`, `chrome/result.json` và `compatibility/result.json` ghi các kết quả. Chrome lưu **18 PNG**, trong đó có cặp `portfolio`, `history`, `detail`, `comparison` và `trend` ở 1366×768 và 390 px. Manifest SHA-256 của ứng viên lưu cùng thư mục minh chứng. [Quickstart](../../specs/011-ai-risk-intelligence/quickstart.md).

## Regression và bàn giao

| Lớp | Baseline 010 | Gate 3 ứng viên |
| --- | ---: | ---: |
| Frontend | 65 | 68 |
| Backend unit | 213 | 220 |
| Backend HTTP E2E dùng doubles | 54 | 54 |
| AI | 15 | 15 |
| **Tổng** | **347/347** | **357/357** |

Build/lint Frontend và Backend đạt. Ba SHA-256 AI khớp tham chiếu 004. `git diff --check` và kiểm liên kết/truy vết hồ sơ nghiệm thu đạt. 16/16 task, 13/13 FR/AC và 20/20 AT hoàn tất. [Bằng chứng kiểm thử](../../chapter-08-ai-software-testing/README.md#milestone-011--kiểm-chứng-gate-3) · [Checksum 004](../../specs/004-ai-risk-prediction-enhancement/quickstart.md#1-artifact-và-điểm-tham-chiếu).

Risk vẫn dùng model synthetic, giữ giới hạn D+1–D+7 và chưa calibration trên dữ liệu thật. `AC-US-01-01` về dự báo bàn giao Project vẫn **OPEN**. Availability vẫn theo tuần hiện tại. Freshness phản ánh `asOf`; PM chủ động tải lại hoặc đánh giá. Các giới hạn tổng hợp mới được kiểm trên fixture clone, chưa có benchmark production hoặc chính sách tự động dọn lịch sử. Không có blocker P0. Dừng để Technical Lead Final Review.

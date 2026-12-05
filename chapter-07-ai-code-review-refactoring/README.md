# Chapter 7 — Tái cấu trúc & Review Mã nguồn cùng AI

## Review Milestone 008

V3 tiếp tục review viền focus, thứ tự điều hướng dọc, Project isolation và độ mới khi quay lại từ Apply. Test bổ sung kiểm điều hướng Workspace, số giờ thiếu chính xác và điều kiện an toàn của seed showcase. [Nghiệm thu V3](../specs/008-professional-ui-ux/visual-revision-v3.md).

Review V4 đối chiếu phạm vi chỉ số, tính chính xác của chênh lệch giờ và hành động Apply sau khi lưu quyết định. [Kết quả V4](../specs/008-professional-ui-ux/visual-refinement-v4.md).

Review tập trung vào vòng đời các panel, áp dụng/cập nhật stale khi quỹ giờ thay đổi, và API đọc/ghi theo Project. Các panel đã mở giữ instance khi chuyển tab. Dữ liệu của Project khác dùng instance riêng. Test parser giữ các assertion cũ và bổ sung xác nhận dữ liệu đóng góp XAI và giờ trước mô phỏng. [Kế hoạch](../specs/008-professional-ui-ux/plan.md) · [Nghiệm thu](../specs/008-professional-ui-ux/verification.md).

## Vòng hiệu chỉnh 007

Product Audit phát hiện PM có thể vào luồng minh họa từ menu mặc định và chưa có fixture demo ba vai trò. Tách điểm vào, thêm CLI có preflight/rollback và bổ sung ca kiểm hành vi. Vòng hiệu chỉnh có kiểm compile, test và chạy Chrome sau thay đổi. PRD và các giới hạn còn mở được ghi ở ma trận. [Backlog](../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md#7-backlog-p0p1p2) · [Kiểm chứng](../chapter-08-ai-software-testing/README.md#milestone-007--kiểm-chứng-gate-3).

## 1. Mục tiêu theo đề cương

Sử dụng AI để hỗ trợ phát hiện vấn đề chất lượng, dấu hiệu bất thường trong mã,
rà soát mã nguồn và tái cấu trúc có kiểm soát; con người xác nhận phát hiện trước
khi sửa.

## 2. RMS-AI áp dụng chương này như thế nào

Repository đã có quy tắc yêu cầu rà soát diff, kiểm tra xác nhận và chỉ sửa trong
phạm vi được giao. Lịch sử Git có các vòng triển khai rồi merge và một đợt thiết
kế lại Frontend, nhưng chưa có bộ tài liệu rà soát/tái cấu trúc mã nguồn riêng.

## 3. Tài liệu hiện có

- [Quy tắc repository](../AGENTS.md)
- [Backend có unit test hỗ trợ thay đổi hiệu chỉnh](../backend/src/app.controller.spec.ts)
- [Nền tảng sản phẩm Frontend hiện tại](../frontend/src/App.tsx)

## 4. Tiến độ

- [x] Thiết lập quy tắc rà soát, kiểm soát phạm vi và kiểm tra xác nhận.
- [x] Có lịch sử thay đổi và merge để truy vết các vòng triển khai.
- [ ] Lưu phát hiện rà soát mã nguồn theo mức độ ưu tiên.
- [ ] Lưu bằng chứng phân tích dấu hiệu bất thường và tái cấu trúc đã được xác nhận.
- [ ] Thực hiện rà soát tổng kết cho Chapter 7.

## 5. Bằng chứng quy trình có AI hỗ trợ

Hiện có quy tắc rà soát và lịch sử Git của các lần triển khai/merge. Chưa tập
trung bằng chứng rà soát mã nguồn, vòng hiệu chỉnh và tái cấu trúc vào chapter
này, vì vậy Chapter 7 chưa được xem là hoàn thành.

### Review race condition và API trạng thái Task (2026-11-17)

- Phát hiện GET task trả muộn có thể ghi đè trạng thái PATCH vừa thành công.
  Quyết định sửa: vô hiệu hóa response GET cũ và chặn GET mới trong lúc PATCH;
  vẫn giữ hủy request đang chạy để giảm công việc thừa.
- Tìm caller trong `frontend/` và `backend/` xác nhận chỉ có
  `PATCH /sprints/:sprintId/tasks/:taskId` được dùng. Quyết định bỏ ba alias,
  `TasksDirectController` và `updateStatusDirect` để tránh hai đường cập nhật
  không kiểm tra quan hệ Task thuộc Sprint.
- Bằng chứng xác nhận nằm ở test race Frontend, unit/e2e Backend và kết quả
  build/lint được ghi tại Chapter 8. Chờ human review; Chapter 7 vẫn đang thực hiện.

## 6. Việc tiếp theo

Ở lần rà soát mã nguồn kế tiếp, lưu phát hiện, quyết định của người rà soát, diff
sửa lỗi và kết quả kiểm tra xác nhận; không tái cấu trúc ngoài phát hiện đã được
xác nhận.

### Review What-if 001 (2026-11-25)

Rà soát HMAC với tuple chuẩn hóa, phiên bản, độ dài và so sánh constant time.
Proof xác nhận ngữ cảnh ứng viên do server phát, còn trạng thái kỹ năng và
availability được đọc lại trong lượt chạy. Kiểm tra số giờ trước khi tính
tác động, gồm số thập phân, số mũ, giới hạn sát giờ trống và giờ hỗ trợ
vượt nhu cầu.

Rà soát guard revision/run ID trong component thật. Test deferred promise
bao phủ success, error và finally cũ khi lượt mới đang chờ hoặc đã xong.
Kiểm tra trình duyệt có trì hoãn phản hồi và chuyển dự án. Trạng thái tải
lại đề xuất khi proof cũ hết hiệu lực và độ chính xác biểu diễn JSON number
được ghi trong contract. Hồi quy luồng mock mở Quyết định đạt.
[Chiến lược kiểm thử](../specs/001-what-if-simulation/plan.md#ma-trận-kiểm-thử)
· [Bằng chứng Chapter 8](../chapter-08-ai-software-testing/README.md).

Final code review đối chiếu với baseline `e45d4c6` và phát hiện lượt
What-if có thể giữ trạng thái chờ nếu request hoặc body không trả xong.
Đặt giới hạn 10 giây cho từng lượt, hủy request khi hết hạn và giữ guard
cho phản hồi đến muộn. Hai regression mới bao phủ cả request treo trước
header và body treo sau header, cùng khả năng thử lại với run ID mới.
### Review Authentication & RBAC 002 (2026-11-26)

AI rà soát diff theo D1–D3, Constitution 1.0.0 và contract Gate 2 do người
phụ trách phê duyệt. Đã kiểm session, thu hồi, CSRF, rate limit, quyền
Project, CLI, migration recovery, FastAPI, phản hồi Frontend đến muộn và
phạm vi Git.

- Quyền đặt trên từng handler. Ca Supertest xác nhận handler mới thiếu
  policy trả 401 khi thiếu phiên và 403 khi đã xác thực.
- What-if giữ 400 cho proof sai và 404 `INVALID_SCENARIO` khi Project mất
  sau khi tạo proof. Project tồn tại ngoài quyền trả 403 trước khi kiểm
  proof hoặc đọc nguồn lực. Các assertion cũ vẫn chạy với guard thật.
- Logout trả cookie hết hạn, thu hồi cụ thể một phiên. Reset/disable khóa
  Account và thu hồi mọi phiên. Hai ca race đã được tái hiện trên clone.
  Metadata index và FK được xác minh khi chạy lại DDL trên clone phục hồi.

Không còn finding CRITICAL/HIGH trong phạm vi diff. Kết quả này dùng cho
Gate 3 review và không thay thế kiểm chứng ở môi trường triển khai.
[Minh chứng](../chapter-08-ai-software-testing/README.md#kiểm-chứng-authentication--rbac-002-2026-11-26).

### Review PM Decision Workflow 003 (2026-11-26)

AI đối chiếu diff và các điểm rủi ro của D1–D3. Quyền Project được kiểm
trước replay và freshness. Chữ ký dùng khóa riêng cho kết quả mô phỏng.
Unique constraint, khóa hàng và kiểm commit có bằng chứng trên MariaDB
clone. Thử nghiệm lỗi dùng proxy và trigger của clone, ngoài API vận hành.
Hai truy vấn khóa chia sẻ đã được sửa để dùng cú pháp MariaDB trên driver
baseline. Các bằng chứng và phần review của người phụ trách ghi tại
[Chapter 8](../chapter-08-ai-software-testing/README.md#kiểm-chứng-pm-decision-workflow-003-2026-11-26)
và [Chapter 9](../chapter-09-ai-technical-documentation/README.md#bàn-giao-gate-3-pm-decision-workflow-003-2026-11-26).

### Review Apply Allocation 006 (2026-11-27)

AI đối chiếu D1–D4 với khóa liên Project, giao dịch, exact hours,
provenance, quyền và trạng thái UI. GET đối chiếu bị từ chối giữ trạng
thái chưa xác nhận. Kịch bản gây lỗi chạy trong bộ nghiệm thu clone.
Writer khai báo giờ hiện có chỉ chèn Employee mới. Cập nhật quỹ của
Employee đã tồn tại về sau phải dùng cùng hàng khóa.
[Nghiệm thu](../chapter-08-ai-software-testing/README.md#kiểm-chứng-apply-allocation-006-2026-11-27).

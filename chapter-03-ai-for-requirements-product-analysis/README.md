# Chapter 3 — AI trong Phân tích Yêu cầu & Sản phẩm

Các mốc dưới đây lưu quyết định và kết quả theo thời điểm review. Kết quả 011 bổ sung truy vết từ US-011-01–03 đến bằng chứng nghiệm thu. [Ma trận yêu cầu hiện hành 011](docs/mvp-traceability-current.md).

## Quyết định Gate 2 Milestone 010

Người phụ trách xác nhận PM có quyền phân công và DEV chỉ cập nhật trạng thái
Task đang được giao. Codex cập nhật PRD, US-06, AC-US-06-02/04 và Decision Log.
TBD-12 được giải quyết trong phạm vi cập nhật trạng thái. Gate 3 xác minh
AC-US-06-02/04 trong phạm vi 010. [Quyết định Gate 2](docs/user-stories.md#quyết-định-task-assignment-cho-milestone-010-2026-12-05) ·
[Minh chứng Gate 3](../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3).

## Trạng thái MVP 007

Bảng truy vết 007 ghi lại các AC và bằng chứng ở mốc đó. AC-US-01-01 còn mở, AC-US-05-02 partial, AC-US-06-02 chưa triển khai tại 007. PRD và AC gốc vẫn là nguồn yêu cầu. [Ma trận 007](docs/mvp-traceability-007.md).

## 1. Mục tiêu theo đề cương

Sử dụng AI để hỗ trợ làm rõ bài toán, phạm vi MVP, nhu cầu người dùng, User
Stories và Acceptance Criteria, đồng thời giữ quyền xác nhận yêu cầu cho nhóm.

## 2. RMS-AI áp dụng chương này như thế nào

RMS-AI đã xây dựng cơ sở yêu cầu cho luồng hỗ trợ quyết định của PM: đánh giá
rủi ro, đề xuất nhân sự, mô phỏng giả định và chấp nhận hoặc từ chối phương án.
Các nội dung chưa có căn cứ tiếp tục được giữ là `TBD`.

## 3. Tài liệu hiện có

- [PRD](docs/PRD.md)
- [User Stories](docs/user-stories.md)
- [Acceptance Criteria](docs/acceptance-criteria.md)
- [Hợp đồng dữ liệu khái niệm MVP](docs/mvp-data-contract.md)
- [Prompt tạo PRD](prompts/generate-prd.prompt.md)
- [Prompt tạo User Stories](prompts/generate-user-stories.prompt.md)
- [Hướng dẫn Chapter 3](GUIDELINE.md)

## 4. Tiến độ

- [x] Xác định bài toán, người dùng mục tiêu và phạm vi MVP.
- [x] Xây dựng User Stories cho luồng quyết định cốt lõi.
- [x] Xây dựng Acceptance Criteria và ma trận truy vết.
- [x] Ghi nhận ranh giới dữ liệu khái niệm và các câu hỏi `TBD`.
- [x] Hoàn thành cơ sở yêu cầu để các chapter sau tiếp tục sử dụng.

## 5. Bằng chứng quy trình có AI hỗ trợ

Repository lưu các prompt tạo PRD và User Stories, tài liệu đã được hiệu chỉnh,
hướng dẫn về trách nhiệm rà soát của con người và lịch sử Git của các lần bổ
sung, rà soát rồi merge tài liệu. Bằng chứng chưa được tập trung thành một báo
cáo riêng cho chapter này.

## 6. Việc tiếp theo

Duy trì truy vết từ thiết kế và phần triển khai về cơ sở yêu cầu này; chỉ chuyển
các mục `TBD` thành yêu cầu đã xác nhận khi có quyết định của nhóm.

### Đặc tả Milestone 002 — Authentication & RBAC (2026-11-26)

AI đối chiếu US-05/06/07, thiết kế workspace và controller tại baseline
`75404caf` để lập [đặc tả và ma trận quyền](../specs/002-auth-rbac/spec.md).
Người phụ trách đã duyệt [D1–D3](docs/user-stories.md#quyết-định-authentication--rbac-cho-milestone-002-2026-11-26)
về tài khoản, quyền quản lý Project và quan hệ DEV với Employee/ngữ cảnh công
việc. Checklist đặc tả đạt 16/16. Tài liệu thiết kế và kiểm tra truy vết Gate 2
nằm tại [Chapter 5](../chapter-05-ai-for-software-design-architecture/README.md#gate-2-authentication--rbac-002-2026-11-26).

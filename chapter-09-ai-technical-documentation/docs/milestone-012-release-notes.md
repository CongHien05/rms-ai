# Milestone 012 — Multi-week Resource Planning

Baseline 011 là `527a20eb294881a7bf48517cfa0eb9f8783397b1`. Technical Lead phê duyệt Gate 2 có điều kiện. Người phụ trách giao Codex triển khai, kiểm chứng, Final Review và phát hành khi đạt đủ điều kiện. Phạm vi theo D012-01–D012-06. [Đặc tả](../../specs/012-multi-week-resource-planning/spec.md) · [Quyết định](../../specs/012-multi-week-resource-planning/decisions.md).

## Thay đổi sản phẩm

- HR lập kế hoạch bốn tuần, đọc cả lịch sử và các declaration legacy ngoài horizon. Mỗi Employee–Week có quỹ giờ exact và revision. Form giữ bản nháp khi stale, tải lại bản đã lưu rồi cho HR xác nhận lượt tiếp theo.
- PM dùng cùng tuần từ Recommendation qua Optimization và What-if. ACCEPT và Apply tách riêng. Receipt giữ tuần của Decision, kể cả replay sau rollover. DEV đọc quỹ và phân bổ theo tuần trong phạm vi Employee đã liên kết.
- Số liệu HR gom toàn roster. Tổng allocated gồm người thiếu khai báo. Tỷ lệ dùng giờ allocated thuộc nhóm đã khai báo chia cho tổng giờ khai báo. Dashboard hiển thị cả tử, mẫu và bốn trạng thái capacity. [Hợp đồng HR](../../specs/012-multi-week-resource-planning/contracts/hr-availability-api.md) · [Hợp đồng dashboard](../../specs/012-multi-week-resource-planning/contracts/resource-planning-dashboard.md) · [Tương thích PM/DEV](../../specs/012-multi-week-resource-planning/contracts/pm-dev-compatibility.md).

## Final Review

DDL mới tạo `employee_availability` với PK Employee–Week, index dẫn theo tuần và FK `RESTRICT`. Hai cột cũ chỉ được migration dùng để chuyển đổi và kiểm rollback. Exact `0.301h`, độ chính xác legacy, declaration 0, ngày ngoài horizon và Allocation lịch sử được bảo toàn trên clone. Backup/restore, rollback an toàn, migrate lại, DDL thiếu ledger, lỗi preflight và thay đổi nguồn trong cutover được kiểm trên MariaDB 10.4.32 cô lập. Guard từ chối rollback khi phát sinh thêm tuần, revision thay đổi hoặc dữ liệu baseline lệch digest. [ERD](../../chapter-05-ai-for-software-design-architecture/docs/resource-planning-architecture-012.md) · [Migration](../../specs/012-multi-week-resource-planning/migration.md).

HR kiểm horizon lúc nhận, sau khóa Employee và trước commit. Revision phát hiện stale kể cả ABA, còn cập nhật cùng giá trị giữ revision và timestamp. Apply dùng cùng khóa Employee và đọc quỹ exact sau khóa. Hai thao tác dùng chung quỹ của đúng tuần. Kiểm MariaDB qua hai kết nối xác nhận cả hai thứ tự HR/Apply, hai PM, rollover, deadlock, lock timeout, rollback, lost ACK và đối chiếu receipt sau lỗi. [Runner MariaDB](../../backend/test/runtime/resource-planning.mariadb.mjs).

Chrome kiểm HR–PM–DEV, Future Apply, reload và đăng nhập lại cùng FastAPI thật. Future Apply chỉ cấp eligibility khi tuần allocation trở thành tuần hiện tại. Assignment đã có vẫn đọc được qua rollover. Risk History, chi tiết/XAI, so sánh, xu hướng và Portfolio giữ quyền PM. Chỉ đổi Availability giữ freshness của Assessment khi đầu vào Task giống cũ. [Kiểm thử Gate 3](../../chapter-08-ai-software-testing/README.md#milestone-012--kiểm-chứng-gate-3) · [Walkthrough](product-walkthrough.md).

## Kiểm tra artifact

| Artifact AI 004 | SHA-256 |
| --- | --- |
| `model.json` | `2b5063fce9352e2207d30fbdcdac9b3cfa49bc807be92bf4713c0dd0b9cc8139` |
| `input-schema.json` | `2f2b01f21425b9a74a330abcfba9b2d6a394f7f83f96ad464cf0cef885f33c7d` |
| `metrics.json` | `7adfe4e51bc1887cff1e7464cbc34468e9cc43ded4abf570cc791201bd20151e` |

## Giới hạn

Project delivery prediction vẫn **OPEN**. Risk dùng `synthetic-logreg-v1`. Huấn luyện và hiệu chỉnh dữ liệu thật thuộc Post-MVP. Điểm Risk cho biết kết quả trên snapshot và không xác lập quan hệ nhân quả. PM chủ động chạy đánh giá, chưa có scheduled inference. Solver xử lý một tuần mỗi lượt. HR rename/unlink tiếp tục deferred.

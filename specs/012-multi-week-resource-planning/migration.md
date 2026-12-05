# Chính sách migration và khôi phục — 012

Baseline là release 011, 10 migration. Đề xuất expand–migrate–contract và một mốc chuyển nguồn, ưu tiên additive ở P0. [Data model](data-model.md) · [DDL và seed hiện hành](../../chapter-09-ai-technical-documentation/docs/milestone-012-resource-planning-audit.md#2-kiểm-kê-availabilityweekstart-và-availablehours).

| Legacy | Hành động preflight/copy |
| --- | --- |
| Week và giờ hợp lệ | Một row theo đúng Employee–Week. Cùng mysql2/TypeORM đọc `DOUBLE` như baseline, gọi `decimalText(decimalFromNumber(hours))`, parse lại và so round-trip, không ép `DECIMAL(...,2)` hoặc tự làm tròn. `0.301` trở thành `301e-3`. |
| Cả hai null | Không có declaration. Nếu Allocation còn thì giữ bảng gốc, capacity `MISSING` với allocated thực. |
| Thiếu một field | Báo nhóm/ID ở môi trường hạn chế quyền, chặn cutover. Không đoán giờ/tuần và không bỏ qua cặp lỗi. |
| Quá khứ, hiện tại, tương lai trong hoặc ngoài horizon | Giữ đúng ngày và exact. Hạn horizon chỉ áp dụng khi ghi sau chuyển đổi. |
| Zero | Lưu `'0'`, phân biệt với row vắng. Có allocated dương thì `OVER_ALLOCATED`. |
| >168, precision >2 hoặc over-allocated | Giữ giá trị hữu hạn, không âm, round-trip được cùng mọi Allocation. Đánh dấu trong oracle kiểm chứng. Không tạo thêm Allocation vượt quỹ. |
| Tuần sai, giờ âm/phi hữu hạn, lỗi exact, FK/duplicate, dữ liệu nguồn thay trong cutover hoặc schema/ledger sai | Dừng trước khi chuyển quyền đọc/ghi. Lưu preflight và đối chiếu backup, cần xử lý được phê duyệt riêng. |

## Thứ tự chuyển nguồn

1. Trên clone, xác nhận kết nối đích, phiên bản, schema/collation/engine và 10 migration. Backup/restore có kiểm chứng và chụp manifest số dòng/digest legacy, Assignment/revision, Auth/Skill, Decision/evidence/Allocation, Risk Assessment cùng blob/hash. Kiểm cả seed và danh sách reader/writer trong audit.
2. Expand tạo bảng additive, giữ slot có thẩm quyền. Backfill thử theo lô có khóa nguồn phù hợp hoặc snapshot, xác minh parity trên clone. Chuẩn bị recovery cho DDL có implicit commit. Nếu bảng đã tồn tại do DDL/ledger lệch, chỉ tiếp tục từ schema và digest staging khớp trạng thái được xác nhận; trường hợp khác restore clone và chạy lại.
3. Cửa sổ cutover tạm dừng tất cả ghi declaration/Apply/Decision mới dựa vào quỹ và seed/CLI có liên quan. Chạy preflight cuối, copy từ đúng ảnh nguồn, xác minh số cặp, exact và trạng thái trước/sau, unique/FK/index và digest dữ liệu ngoài bảng mới. Chuyển toàn bộ writer và reader để dùng bảng mới cùng phiên Backend/Frontend. Kiểm không còn caller 011 ghi slot trước khi mở lại thao tác ghi.
4. Sau cutover, cột cũ là ảnh lưu chỉ phục vụ đối chiếu. Không ghi, fallback hoặc dùng nó để dựng response. Seed 012 tạo dữ liệu trong bảng mới; seed baseline chỉ chạy cùng code/schema baseline. Giữ bước contract xóa cột cũ ngoài P0. [API compatibility](contracts/pm-dev-compatibility.md) · [Thứ tự thực hiện](plan.md).

## Backup, rollback và fail-closed

- Backup và restore theo ảnh nhất quán, kiểm lại dữ liệu trước khi khôi phục traffic. Trước cutover, code 011 và cột cũ còn nguồn thẩm quyền, có thể phục hồi code giữ schema additive sau khi so parity. Trước ghi 012 đầu tiên, rollback code 011 chỉ an toàn nếu chứng minh chưa có delta nghiệp vụ sau cutover ảnh hưởng dữ liệu hoặc ngữ nghĩa của 011. Giữ bảng mới để đối chiếu.
- Sau ghi 012, ưu tiên giữ bảng có thẩm quyền và sửa tiến. `down` phải từ chối nếu có hơn một tuần cho Employee, bất kỳ row/cặp/giá trị/revision hoặc thay đổi sau cutover không thể khôi phục nguyên vẹn, ledger không đúng hoặc thiếu bằng chứng backup. Ngay cả một tuần với giá trị thay đổi cũng không được tự ép về slot cũ. Trình tự kiểm được diễn tập trên clone với cả trường hợp an toàn và ca từ chối.
- Nếu cần quay về 011 sau cutover, cần quyết định phục hồi với backup/export exact 012 và reconcile mọi giao dịch đã commit sau mốc. Không tự chọn tuần thắng, ghi đè giờ hay bỏ Allocation. Chỉ thử DDL/rollback trên clone cô lập trong Gate 3. [Quickstart](quickstart.md).

### Chạy guard rollback

Khi môi trường đã dừng ghi, lưu dump baseline ngoài Git, kiểm restore vào schema cô lập và chụp SHA-256 từ tệp backup. Trên baseline trước cutover, tính digest nghiệp vụ bằng `legacyAvailabilityDigest` trong Backend 012. Helper bỏ qua ledger và bảng đích, gồm cả blob/hash Risk và Assignment. Khi thử `migration:revert` trên clone, cung cấp đường dẫn dump qua `RMS012_ROLLBACK_BACKUP`, SHA-256 dump qua `RMS012_ROLLBACK_BACKUP_SHA256` và digest baseline qua `RMS012_ROLLBACK_LEGACY_SHA256`. Kiểm tra xác nhận cả ledger, dữ liệu baseline, exact và revision trước DROP.

DDL và ledger commit riêng. Nếu có bảng staging thiếu ledger hoặc thao tác DDL dở, dùng backup đã xác minh để dựng lại clone rồi migrate. Sau thay đổi nghiệp vụ, lưu dữ liệu mới để đối chiếu trước khi cân nhắc phục hồi bản trước. [Runner migration](../../backend/test/runtime/resource-planning-migration.mjs).

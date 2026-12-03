# Đặc tả Resource Allocation Optimization 005

- **Nhánh** `codex/005-resource-allocation-optimization`
- **Baseline** `9d78646968606f67d404c7c95e5a2ee7e4a95a1a`
- **Trạng thái** 12 quyết định APPROVED · Final Review PASS · Release Ready.

PM hiện phụ trách xem phương án đáp ứng nhiều nhu cầu Skill trong một tuần của
một Project. Phương án chỉ đọc, hỗ trợ luồng What-if → quyết định PM → Apply
theo [001](../001-what-if-simulation/contracts/what-if-api.md),
[003](../003-pm-decision-workflow/contracts/pm-decision-api.md) và
[006](../006-apply-allocation/contracts/apply-allocation-api.md).

## Clarifications

### Session 2026-12-03

- Q: Mỗi lượt tối ưu bao phủ những nhu cầu nào? → A: Q01-A **APPROVED**. Một Project của PM hiện phụ trách, một tuần, nhiều nhu cầu Skill. Mỗi Employee có một quỹ giờ D1 dùng chung cho cả phương án. Tối ưu chỉ tạo phương án, không giữ chỗ, ghi allocation hay tiêu hao giờ.
- Q: Một nhu cầu có thể chia cho nhiều Employee không? → A: Q02-B **APPROVED**. Cho phép chia giờ. Mỗi gợi ý Employee/giờ đi qua What-if → ACCEPT → Apply riêng.
- Q: Tiêu chí tối ưu chính là gì? → A: Q03-A **APPROVED**. Giảm tổng giờ thiếu.
- Q: Giới hạn bắt buộc của một phương án là gì? → A: Q04-A **APPROVED**. Đúng Skill, đúng tuần, mỗi Skill một dòng, số giờ exact và các tổng không vượt nhu cầu/quỹ.
- Q: Hiển thị gì khi thiếu nguồn lực? → A: Q05-A **APPROVED**. Hiện giờ đáp ứng, giờ thiếu và trạng thái dữ liệu.
- Q: Mỗi giờ cần có trọng số thế nào? → A: Q06-A **APPROVED**. Các giờ có cùng trọng số.
- Q: Giải quyết đồng hạng thế nào? → A: Q07-A **APPROVED**. Deterministic theo Skill, tên và Employee ID, giữ giá trị mục tiêu tối ưu.
- Q: PM cần lý do nào để đọc phương án? → A: Q08-A **APPROVED**. Giải thích số giờ, căn cứ chọn và mức bảo đảm của lời giải.
- Q: Xử lý giới hạn thời gian thế nào? → A: Q09-A **APPROVED**. Solver có hạn 2 giây, ngắt thực sự. PM giữ đầu vào để thử lại hoặc mở Recommendation.
- Q: Xử lý phần còn lại sau Apply thế nào? → A: Q10-A **APPROVED**. Sau xác nhận Apply thành công, giữ kết quả, đánh dấu phương án cần tính lại và để PM xác nhận nhu cầu còn lại.
- Q: PM nhận được dữ liệu nào? → A: Q11-A **APPROVED**. Dữ liệu ứng viên tối thiểu và quỹ giờ tổng hợp.
- Q: Khi nào chốt benchmark? → A: Q12-A **APPROVED**. Khóa fixture, seed và tiêu chí nghiệm thu trước implementation.

[Quyết định nguồn Q01–Q12](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#quyết-định-phạm-vi-resource-allocation-optimization-005-2026-12-03)
· [Báo cáo quyết định](decision-review.md).

## Kịch bản người dùng và kiểm chứng

### US1 — PM xem phương án tối ưu và phần giờ còn thiếu (P1)

**Kiểm độc lập.** Gửi nhiều nhu cầu Skill của Project trong một tuần, với dữ
liệu có Employee đa Skill, quỹ đã trừ giờ commit ở Project khác và giờ thập
phân. So tổng giờ, từng giới hạn và dữ liệu trước/sau. Nguồn [US-02 và TBD](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#us-02--cân-nhắc-ứng-viên-được-đề-xuất)
· [AC-US-02](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md#ac-us-02--cân-nhắc-ứng-viên-được-đề-xuất).

1. **AC-001 · CONFIRMED.** Với nhiều nhu cầu Skill duy nhất của một Project,
   một tuần hợp lệ, mỗi gợi ý đúng Skill, có giờ exact dương. Nhiều Employee
   có thể chia một nhu cầu. Tổng giờ mỗi Skill tối đa bằng nhu cầu, tổng mỗi
   Employee tối đa bằng quỹ D1. Employee có 10 giờ khai báo và đã commit 4 giờ
   ở Project khác thì được gợi ý tối đa 6 giờ trên mọi Skill. Từ chối Skill
   trùng, đầu vào nhiều tuần hoặc nhiều Project, và giờ không hợp lệ.
2. **AC-002 · CONFIRMED.** Khi có đủ hoặc thiếu nguồn lực, trả tổng giờ đáp ứng
   tối đa và giờ thiếu theo Skill. Nêu quỹ hiện hành, kỹ năng, giờ gợi ý, lý do
   phù hợp và mức bảo đảm theo mục tiêu tổng giờ. Phân biệt không có ứng viên,
   hết giờ, dữ liệu thiếu, quỹ âm và lỗi nguồn. Dữ liệu thiếu không quy thành 0.
3. **AC-003 · CONFIRMED.** Tạo, xem, thử lại, timeout hoặc bỏ phương án không
   sửa hồ sơ, nhu cầu lưu, phân bổ hay quyết định, không giữ chỗ và không
   tiêu hao giờ. Hai PM có thể độc lập thấy cùng quỹ.
4. **AC-004 · CONFIRMED.** Cùng dữ liệu sau chuẩn hóa, kể cả đảo thứ tự nhập
   hoặc thứ tự đọc, cho cùng danh sách và giờ exact. Lượt hết hạn solver 2
   giây ngắt tính toán, giữ đầu vào, không trả nghiệm chưa xác nhận là tối ưu.
   PM có thể thử lại hoặc mở Recommendation có nhãn riêng. Phản hồi cũ không
   thay kết quả của lượt mới.
5. **AC-009 · CONFIRMED.** Bộ benchmark khóa trước implementation có ca phản
   ví dụ greedy và ca ngẫu nhiên tái lập. 100% ca nhỏ khớp oracle, không vi
   phạm ràng buộc, nghiệm hoàn tất không thấp hơn greedy trên cùng đầu vào.
   Công bố độ trễ p50/p95/max, quy mô và môi trường, tách timeout khỏi chất
   lượng nghiệm. [Tiêu chí và bộ ca](benchmark.md).

### US2 — PM xem What-if và áp dụng từng gợi ý (P1)

**Kiểm độc lập.** Một nhu cầu chia cho hai Employee. Mô phỏng và quyết định
từng gợi ý, thử Apply thành công, REJECT, stale, retry và mất phản hồi theo
[US-03](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md#us-03--đánh-giá-phương-án-bằng-mô-phỏng)
· [AC-US-04](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md#ac-us-04--quyết-định-áp-dụng-hoặc-từ-chối-phương-án).

1. **AC-005 · CONFIRMED.** Chọn gợi ý tạo một What-if mới cho đúng Employee,
   Skill, Project, tuần và giờ gợi ý. Mỗi kết quả có ba chỉ báo theo 001.
   PM quyết định rõ ràng qua 003 và Apply riêng qua 006. REJECT và thiếu
   ACCEPT không thể ghi phân bổ. Các chỉ báo thiếu từng What-if không cộng
   thành thiếu của cả nhu cầu Skill.
2. **AC-006 · CONFIRMED.** Kết quả Apply đã xác nhận làm phương án cần tính
   lại, giữ kết quả và lịch sử. Chỉ trừ giờ exact của gợi ý có liên kết xác
   thực, mỗi allocation một lần, rồi PM xác nhận phần còn cần. Refresh bỏ các
   nhu cầu đã đáp ứng. Nếu snapshot cùng Employee/tuần đã đổi, 003/006 giữ
   mã stale và yêu cầu What-if/ACCEPT mới khi cần. Retry hợp lệ sau commit trả
   bản ghi cũ. Khi chưa rõ commit, đối chiếu bằng 006, giữ khóa bản nháp cả
   khi GET mới thấy `NOT_APPLIED` và chỉ giảm giờ khi xác nhận `APPLIED`.
   Dòng Employee khác được kiểm độc lập.

### US3 — Quyền và bảo vệ dữ liệu (P1)

**Kiểm độc lập.** Dùng PM chủ Project, PM khác, HR, DEV và phiên thiếu/hết
hạn. Nguồn [Auth 002](../002-auth-rbac/contracts/auth-rbac-api.md#ma-trận-endpoint).

1. **AC-007 · CONFIRMED.** Máy chủ kiểm phiên, role, Origin và PM hiện phụ
   trách trước truy xuất dữ liệu ứng viên hoặc chạy solver. Chỉ trả danh tính
   tối thiểu, Skill liên quan và quỹ tổng hợp, không lộ Project ngoài phạm vi.
2. **AC-008 · CONFIRMED.** HR giữ quyền Employee/Skill và tổng quỹ theo tuần.
   DEV giữ dữ liệu tự thân theo 002. Phân bổ không cấp quyền Project hoặc tạo
   assignment Task. Quyền và audit 003/006 được bảo toàn.

## Yêu cầu

| ID | Yêu cầu CONFIRMED | AC |
| --- | --- | --- |
| FR-001 | Tạo/xem/thử lại phương án chỉ đọc, không giữ chỗ, đổi quỹ, ghi allocation hoặc tự quyết định. | AC-003, AC-006 |
| FR-002 | Một PM hiện phụ trách, một Project, một tuần hiện tại/tương lai, mỗi Skill một nhu cầu. Dùng đúng Skill và quỹ exact D1, tổng theo Employee và Skill trong giới hạn. | AC-001, AC-002 |
| FR-003 | Cho phép chia giờ, tối đa hóa tổng giờ đáp ứng với trọng số bằng nhau, phân xử đồng hạng ổn định và giải thích giờ, mức thiếu, tình trạng nguồn và mức bảo đảm. | AC-001, AC-002, AC-004, AC-009 |
| FR-004 | Ngắt solver khi đạt hạn 2 giây, giữ đầu vào và lỗi nguồn riêng, thử lại hoặc mở Recommendation theo từng nhu cầu, bỏ phản hồi cũ. | AC-004, AC-009 |
| FR-005 | Chuyển từng gợi ý sang What-if mới, giữ Decision/Apply riêng, freshness, idempotency, audit và đối chiếu commit. Đánh dấu phương án cần tính lại sau Apply xác nhận, khử trùng lặp giờ đã commit và để PM xác nhận nhu cầu còn lại. | AC-005, AC-006 |
| FR-006 | Thực thi quyền PM hiện phụ trách trên server, giới hạn dữ liệu ứng viên và tổng quỹ, bảo toàn PM/HR/DEV theo 002 và D4. | AC-007, AC-008 |

### Thực thể liên quan

- **Nhu cầu Skill theo Project/tuần** do PM nhập. `Task.estimatedHours` không
  làm nguồn nhu cầu. Số giờ gốc và số giờ còn cần được theo dõi riêng.
- **Employee, Skill và EmployeeSkill** xác định cạnh hợp lệ, quỹ D1 tính từ
  giờ khai báo trừ allocation đã commit trên mọi Project.
- **Phương án và gợi ý phân bổ** là kết quả tư vấn tạm thời. Mỗi gợi ý dương
  đại diện một Employee, Skill, tuần và số giờ.
- **What-if, PMDecision, ProjectAllocation** dùng các thực thể và trạng thái
  hiện hành. Apply là điểm ghi allocation sau ACCEPT.

## Tiêu chí thành công

- **SC-001.** 0 vi phạm quỹ/Skill/tuần/nhu cầu, 0 ghi ngoài luồng Apply và 0
  truy cập trái quyền hoặc lộ Project khác. (AC-001/003/007/008)
- **SC-002.** 100% ca hồi quy trong phạm vi về What-if, Decision, Apply đạt kỳ
  vọng, gồm stale, quyền, gửi lặp, đồng thời, quỹ exact và commit chưa rõ.
  (AC-005/006/007/008)
- **SC-003.** 100% ca nhỏ hoàn tất có tổng giờ bằng oracle và không thấp hơn
  greedy. Kết quả deterministic trên đầu vào chuẩn hóa. Hết hạn solver 2
  giây có bằng chứng dừng thật. Báo p50/p95/max kèm quy mô/môi trường.
  (AC-004/009)

## Giả định, giới hạn và bằng chứng

- Recommendation độc lập Risk 004. Đối chứng hiện hành xếp từng ứng viên
  theo `min(giờ còn lại, giờ cần)`, tên, ID. Baseline synthetic được giữ và
  không tham gia hàm mục tiêu. [Recommendation](../../backend/src/projects/project-resource-recommendation.service.ts#L40).
- D1–D4 của 006 có hiệu lực. Quy mô đã ghi nhận của demo đề xuất là 5 hồ sơ.
  201 test, 30 route và 12 bảng là mốc hồi quy; 201 gồm bằng chứng chạy lịch
  sử 006. [Minh chứng 006](../../chapter-08-ai-software-testing/README.md#kiểm-chứng-apply-allocation-006-2026-11-27).
- **TBD-005-01 · APPROVED.** 32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Hạn solver 2.000 ms, p95 solver ≤500 ms và p95 HTTP ≤1.500 ms.
- **TBD-005-02 · APPROVED.** Giữ giờ exact ở 005 và chặn What-if nếu giờ cần hoặc giờ gợi ý không round-trip nguyên vẹn qua 001. Hiện lý do và mở luồng Recommendation/What-if hiện hành.

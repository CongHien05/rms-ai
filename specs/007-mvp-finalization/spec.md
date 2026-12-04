# Đặc tả Milestone 007 — MVP Finalization

**Ngày** 2026-12-04 · **Baseline** `f259bc7727908c6ef2c9a0684f41c6a56cbe5848` · **Gate 1 Product Audit** PASS · **Gate 2** Technical Lead APPROVED.

001–006 đã merge. Baseline có 311/311 ca hồi quy và bằng chứng luồng chạy xuyên suốt trên một Project. Gate 2 khóa phạm vi hoàn thiện và điều kiện nghiệm thu. [Product Audit 007](../../chapter-09-ai-technical-documentation/docs/milestone-007-product-audit.md) · [PRD](../../chapter-03-ai-for-requirements-product-analysis/docs/PRD.md) · [User Stories](../../chapter-03-ai-for-requirements-product-analysis/docs/user-stories.md) · [Acceptance Criteria gốc](../../chapter-03-ai-for-requirements-product-analysis/docs/acceptance-criteria.md).

Người phụ trách phê duyệt triển khai D1–D4 tại Gate 3. Nhánh local `codex/007-mvp-finalization` bắt đầu từ baseline, bảo toàn hồ sơ Gate 1 và Gate 2.

## Kịch bản người dùng và kiểm thử

### US1 — PM vào luồng dự án thật (P0)

PM đăng nhập từ trang gốc, mở danh sách và chọn một Project được cấp quyền để đánh giá rủi ro, xem phương án và quyết định. Màn minh họa vẫn có đường vào riêng cho mục đích đối chiếu thiết kế.

**Kiểm độc lập** Đăng nhập PM từ URL gốc và qua deep link hợp lệ. Mở riêng prototype, thao tác Chấp nhận/Từ chối và đối chiếu request, trạng thái sau reload và dữ liệu nghiệp vụ.

### US2 — Người vận hành tái lập demo ba vai trò (P0)

Người vận hành thiết lập môi trường demo trên Windows. PM đi hết happy path trên một Project, HR đối chiếu giờ sau Apply, DEV xem hồ sơ và kỹ năng được cấp. Một Project khác minh họa trường hợp thiếu dữ liệu.

**Kiểm độc lập** Từ bản checkout sạch, cài đặt, cấu hình, tạo schema, migration, seed, khởi động và chạy Chrome. Thử lại seed cùng ngày và tạo lượt demo mới ở ngày khác. Dùng sai schema hoặc sai phiên phải có kết quả rõ và giữ nguyên dữ liệu bảo vệ.

### US3 — Người review kiểm được phạm vi và minh chứng (P0)

Người review dùng README và Chapter 3–9 để xác định từng khả năng đã xác minh, giới hạn và yêu cầu còn mở. Có thể truy tiếp tới code, hợp đồng, báo cáo kiểm thử và chứng cứ thao tác.

**Kiểm độc lập** Theo liên kết từ README tới ma trận yêu cầu, sơ đồ, mẫu thiết kế, runbook và kết quả test. Đối chiếu các trạng thái sản phẩm với PRD gốc và kiểm chứng thật.

### US4 — Giảm vướng mắc trong diễn tập (P1 có điều kiện)

Sau khi P0 đạt, người review chọn các cải thiện nhỏ đã nêu trong 007-05 và 007-06 nếu còn thời gian nghiệm thu. PM dễ tìm thao tác tiếp theo trên Project. Người vận hành đối chiếu được phiên bản dependency đã dùng trong buổi demo.

### Ca biên

- Root, deep link Project hợp lệ, link không hợp lệ, Project của PM khác, phiên hết hạn và chuyển từ PM sang HR/DEV phải giữ ranh giới quyền hiện hành.
- Sai schema, thiếu bí mật, fixture xung đột, lỗi giữa giao dịch và chạy lại cùng ngày phải có kết quả kiểm được. Lượt mới qua ranh giới tuần dùng deadline và Availability theo D của lượt mới.
- Thiếu hạn hoặc cửa sổ rỗng có thông báo riêng. FastAPI dừng và phục hồi đi qua lỗi/retry hiện hành.
- What-if và ACCEPT giữ phân bổ thật cho đến Apply. REJECT không tạo Allocation. Apply lặp không khấu trừ lần hai. DEV không nhận phân công Task từ kết quả Apply.
- Nếu bằng chứng học phần xác nhận một AC chưa hoàn thành là tiêu chí bắt buộc, đánh dấu blocker nghiệm thu và đưa Technical Lead quyết định trước khi kết luận MVP.

## Yêu cầu

### Quyết định và phạm vi

| Quyết định | Trạng thái từ người phụ trách | Phạm vi khóa |
| --- | --- | --- |
| D1 | APPROVED WITH CONDITIONS | PM mặc định vào danh sách Project thật. Tách prototype, ghi rõ thao tác minh họa. Giữ deep link thực, quyền, dữ liệu và hợp đồng đang chạy. Chỉ chỉnh điều hướng và nhãn cần thiết. |
| D2 | APPROVED | Schema dev/demo riêng, seed ba vai trò và tình huống dữ liệu theo ngày diễn tập. Chạy quy trình dự án thật, kiểm lại Apply/reload từ HR và DEV. Khởi tạo lại an toàn và giữ secrets ngoài Git. |
| D3 | APPROVED WITH LIMITATIONS | AC-US-01-01 **mở**, AC-US-05-02 **partial**, AC-US-06-02 **chưa triển khai**. Giữ nguyên AC gốc và tách mức hoàn thành PRD khỏi MVP đã duyệt. Đánh giá điều kiện học phần trước nghiệm thu. |
| D4 | APPROVED | Đồng bộ README, COURSE_PROGRESS và Chapter 3–9. Bổ sung truy vết, kiến trúc, ERD, sequence, pattern có căn cứ, API/RBAC, AI/XAI/tối ưu, runbook, testing evidence và Hybrid SDD. Bảo toàn lịch sử. |

**Ngoài phạm vi** gồm thay đổi hợp đồng nghiệp vụ, phân quyền, database nghiệp vụ hoặc model. Dự báo bàn giao Project, real-data training, calibration, HR CRUD mở rộng và Work context của DEV thuộc phạm vi riêng. P2 007-07 hoãn.

### Functional Requirements

| FR | Yêu cầu | Acceptance Criteria | Test |
| --- | --- | --- | --- |
| FR-001 | Mặc định vào Project runtime cho PM, bảo toàn deep link và ranh giới danh tính. | AC-007-01 | AT-01, AT-09 |
| FR-002 | Đặt prototype ngoài luồng nghiệp vụ chính và ghi rõ bản chất thao tác minh họa. | AC-007-02 | AT-02 |
| FR-003 | Cấp bộ fixture demo cô lập, có thể chạy lại hoặc khởi tạo lượt mới an toàn. | AC-007-03 | AT-03 |
| FR-004 | Dựng dữ liệu tương đối theo ngày diễn tập và hỗ trợ happy path thật qua cả ba vai trò cùng ca không chấm điểm. | AC-007-04 | AT-04, AT-07, AT-08 |
| FR-005 | Cung cấp quy trình Windows fresh clone từ cài đặt tới ca `scored` thật và phiên bản Node tương thích. | AC-007-05 | AT-05, AT-07 |
| FR-006 | Công bố giới hạn đã duyệt và phát hiện AC còn mở nếu là điều kiện bắt buộc của học phần. | AC-007-06 | AT-06 |
| FR-007 | Bàn giao tài liệu đúng hiện trạng và truy được tới code, hợp đồng, bằng chứng thật và nguồn yêu cầu. | AC-007-07 | AT-10, AT-11 |
| FR-008 | Làm rõ thao tác tiếp theo quanh Project và lịch sử bằng chỉnh sửa nhỏ khi P1 007-05 được chọn. | AC-007-08 | AT-13 |
| FR-009 | Bổ sung chứng cứ tái lập phiên bản package khi P1 007-06 được chọn. | AC-007-09 | AT-14 |
| FR-010 | Nghiệm thu ứng viên cuối bằng runtime thật và giữ baseline chất lượng làm điều kiện release. | AC-007-10 | AT-07, AT-08, AT-09, AT-11, AT-12 |

### Acceptance Criteria

| AC | Given / When / Then |
| --- | --- |
| AC-007-01 | PM có phiên hợp lệ mở URL gốc hoặc đăng nhập từ URL gốc thì vào danh sách Project thật. Deep link hợp lệ mở đúng Project nếu có quyền. PM ngoài Project bị Backend từ chối, HR/DEV giữ workspace của vai trò mình. |
| AC-007-02 | PM chủ động vào bản minh họa thì thấy nhãn trước khi mở và trong mỗi bước. Thao tác tại đây chỉ mô tả lựa chọn minh họa. Các request nghiệp vụ không phát sinh và dữ liệu Project, Task, quyết định, Allocation giữ nguyên. Quay lại luồng chính về danh sách thật. |
| AC-007-03 | Sau migration ở schema demo riêng, chạy hai lần cùng lượt và D không tạo bản ghi trùng, đổi credential hay sửa quyết định và Allocation đã có. Đích ngoài phạm vi được từ chối trước INSERT. Lỗi giữa giao dịch không để lại fixture dở dang. Lượt diễn tập mới có quy trình tạo schema mới, giữ nguyên schema cũ. |
| AC-007-04 | Với ngày diễn tập D, deadline Task và Availability đủ điều kiện theo giờ Việt Nam. PM trên một Project chạy Risk/XAI, Recommendation hoặc Optimization, What-if, ACCEPT, Apply và reload. Chỉ Apply ghi Allocation. HR thấy đúng quỹ còn lại, DEV chỉ thấy phạm vi hồ sơ hiện có. Project thiếu hạn hoặc cửa sổ rỗng không được chấm. Xác suất, giải thích và phương án được tính từ dịch vụ thật. |
| AC-007-05 | Trên checkout sạch ở Windows, một người dùng khác có thể theo runbook để cài dependency tương thích, cấu hình ngoài Git, migration, seed, khởi động, đăng nhập và chấm `scored`. Cài Node đúng range trong lockfile và strict install không phát cảnh báo EBADENGINE. |
| AC-007-06 | Tài liệu/demo ghi đồng nhất trạng thái ba AC theo D3, synthetic và Post-MVP, giữ nguyên văn bản AC gốc. Reviewer ghi căn cứ yêu cầu học phần. Nếu có điều kiện bắt buộc xung đột, ghi blocker và quyết định của người phụ trách trước khi nghiệm thu. |
| AC-007-07 | Các mục tài liệu D4 có liên kết trỏ đúng nguồn. Reviewer đối chiếu số entity/migration, luồng sequence, endpoint/RBAC, pattern có symbol, metric synthetic và phân biệt kết quả test thật, test double và lịch sử. Chỉ dẫn cài/chạy/khôi phục có lệnh và điều kiện kiểm được. |
| AC-007-08 | Nếu chọn 007-05, tại 390 và 1280 px PM tìm được đường tới mô phỏng và lịch sử trên cùng Project. Hành động cũ còn dùng được, không có tràn ngang trong ca kiểm. |
| AC-007-09 | Nếu chọn 007-06, runbook có phiên bản Node/npm/Python và Python packages của lượt kiểm, cách tái lập và bước kiểm inference. Phiên bản ghi theo log; lockfile nghiệp vụ và AI artifacts giữ nguyên. |
| AC-007-10 | Ứng viên cuối có tất cả P0 đạt, browser flow từ fresh clone đạt, quyền và trạng thái lỗi đúng, 311 ca baseline được bảo toàn, build/lint đạt, ba SHA-256 khớp và không còn Critical/High ảnh hưởng release. Phase B chưa làm hoặc chỉ làm một phần thì ghi theo từng finding. |

### Thực thể chính

`DemoSeedInput` và `DemoSeedResult` là dữ liệu vào/ra của công cụ vận hành. Fixture tạo tài khoản, Employee/Skill/Availability và Project/Sprint/Task bằng mô hình hiện có. Decision, Allocation và Application Result do ứng dụng tạo trong lúc chạy demo. [Mô hình fixture](data-model.md).

## Tiêu chí thành công

- **SC-001** Cả hai cách vào PM qua root và deep link đúng ngữ cảnh. Một lượt thao tác prototype không thay đổi dữ liệu nghiệp vụ.
- **SC-002** Hai lần seed cho cùng ngày giữ cùng bản ghi. Lượt diễn tập mới sử dụng được cả ba vai trò, một happy path Project và ít nhất một ca không chấm.
- **SC-003** Một lượt full browser xác nhận Apply đúng một lần, kết quả giữ sau reload, HR thấy giờ còn lại khớp và không cấp ngữ cảnh công việc giả cho DEV.
- **SC-004** Toàn bộ P0 có chứng cứ, 311 ca hồi quy được bảo toàn, ba artifact khớp checksum và không còn Critical/High ảnh hưởng release.
- **SC-005** README và cả bảy chapter có chỉ mục hoặc trạng thái hiện hành, mọi khoảng trống D3 được công bố và liên kết tài liệu thêm/sửa hoạt động.

## Giả định

Dùng instance/sandbox demo riêng và quyền DB giới hạn schema. Ngày thực hành lấy theo đồng hồ Việt Nam. Gate 1 là bằng chứng lịch sử, còn các AT của 007 sẽ chạy ở Gate 3. Runtime production, kiểm tiếp cận toàn diện và rubric chính thức chưa có bằng chứng trong repo để tự kết luận đạt học phần. [Ma trận AT](plan.md#ma-trận-fr-ac-và-kiểm-thử) · [Checklist](checklists/acceptance.md).

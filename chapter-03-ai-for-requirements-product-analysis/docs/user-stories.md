# User Stories RMS-AI

## 1. Mục đích

Chuyển yêu cầu trong PRD thành nhu cầu, hành vi người dùng và User Stories phục vụ phân tích, kiểm thử và triển khai MVP sau khi các quyết định cần thiết được chốt. Đây không phải tài liệu thiết kế kỹ thuật.

Tài liệu phân tích thuộc Chapter 3, phần việc của Khánh: nhu cầu người dùng, User Stories và Acceptance Criteria. Nguồn phạm vi là [PRD v0.1](PRD.md); tiêu chí tương ứng nằm trong [acceptance-criteria.md](acceptance-criteria.md).

PRD vẫn ghi trạng thái bản nháp; phạm vi v0.1 được người giao việc xác nhận đã được nhóm chốt. Tài liệu này không xác nhận chức năng đã được triển khai và không thay thế PRD. Việc duyệt kế hoạch phân tích không đồng nghĩa duyệt mọi hành vi đề xuất hoặc quyết định còn thiếu.

## 2. Người dùng chính và người dùng hỗ trợ

Quản lý dự án (PM) là người dùng chính và người ra quyết định trong luồng AI của
MVP. HR và DEV là hai vai trò hỗ trợ đã được xác nhận ở mức sản phẩm:

- HR duy trì dữ liệu Employee, Skill và Employee ↔ Skill cần thiết cho RMS-AI.
- DEV xem thông tin, Skills và ngữ cảnh Project/Sprint/Task của chính mình khi
  dữ liệu đó tồn tại.

AI chỉ hỗ trợ PM, không có quyền quyết định cuối cùng. HR và DEV không thay thế
thẩm quyền Chấp nhận/Từ chối của PM. Sau khi danh tính và role được xác định,
sản phẩm phải cung cấp workspace và capability phù hợp với role; cơ chế xác
thực và phân quyền kỹ thuật vẫn là TBD.

User Account và Employee không được mặc định là cùng một khái niệm. DEV đại
diện cho một nhân sự sử dụng hệ thống; quan hệ chính xác giữa User Account và
Employee đối với DEV, PM và HR vẫn là TBD.

## 3. Nhu cầu chính của người dùng

| Mã nhu cầu | Nhu cầu được xác nhận | Giá trị với người dùng / sản phẩm | Nguồn yêu cầu |
| --- | --- | --- | --- |
| N-01 | Biết nguy cơ dự án không đáp ứng kế hoạch/thời hạn bàn giao và hiểu các yếu tố chính | Có cơ sở cân nhắc can thiệp nguồn lực | Mục tiêu sản phẩm; Phạm vi MVP — Dự báo rủi ro dự án |
| N-02 | Xem ứng viên được xếp hạng và lý do phù hợp với nhu cầu dự án | Cân nhắc phương án bù thiếu hụt kỹ năng/nguồn lực hoặc giảm rủi ro | Mục tiêu sản phẩm; Phạm vi MVP — Đề xuất nhân sự |
| N-03 | Xem trước tác động của thay đổi phân bổ mà không thay đổi dữ liệu thật | Đánh giá phương án trước khi quyết định | Phạm vi MVP — Mô phỏng giả định |
| N-04 | Chấp nhận hoặc từ chối thay đổi được đề xuất | Giữ quyền kiểm soát việc áp dụng phân bổ thật | Tổng quan sản phẩm; Phạm vi MVP — PM chấp nhận / từ chối |
| N-05 | HR xem và duy trì dữ liệu Employee, Skill và Employee ↔ Skill trong phạm vi RMS-AI | Cung cấp dữ liệu nguồn lực cho luồng Đề xuất nhân sự về sau | Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu; Phạm vi MVP |
| N-06 | DEV xem thông tin, Skills và ngữ cảnh Project/Sprint/Task của chính mình khi có dữ liệu | Tiêu thụ ngữ cảnh công việc liên quan mà không mở rộng thành bộ quản lý dự án đầy đủ | Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu; Phạm vi MVP |
| N-07 | Người dùng nhận workspace và capability phù hợp sau khi danh tính/role được xác định | Phân biệt phạm vi sản phẩm của DEV, PM và HR, đồng thời bảo toàn quyền quyết định của PM | Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu |

Phân biệt căn cứ:

- Nhu cầu đã xác nhận: N-01 đến N-07; không bảo đảm mọi đề xuất đều giảm rủi ro, trạng thái chờ phân bổ hoặc quá tải.
- Giả định chưa được xác nhận: PM tự nhập toàn bộ dữ liệu; chỉ dự án rủi ro cao mới được đề xuất; thiếu thông tin khối lượng công việc đồng nghĩa nhân sự đang rảnh. Không dùng các giả định này làm yêu cầu.
- Khoảng trống yêu cầu: PRD chưa mô tả đầy đủ trường Employee/Skill, kết quả rỗng, lỗi, dữ liệu lỗi thời, điều kiện phân bổ, thời điểm áp dụng, quan hệ User Account ↔ Employee hoặc cơ chế xác thực/phân quyền.
- TBD: các quyết định còn thiếu được quản lý trong bảng TBD bên dưới; không tự chọn hành vi để lấp khoảng trống.

## 4. User Stories

Không đặt mục tiêu số lượng story. US-01 đến US-04 bao phủ luồng quyết định AI
của PM; US-05 đến US-07 chỉ bao phủ phạm vi hỗ trợ tối thiểu đã được quyết định
cho HR, DEV và truy cập theo role. Không tách năng lực chỉ để tăng số lượng story.

### Quy ước

- Mã story: US-01 đến US-07; mã nhu cầu: N-01 đến N-07.
- Mức ưu tiên: Bắt buộc / Nên có / TBD. Chỉ gán Bắt buộc hoặc Nên có khi có căn cứ từ PRD/phạm vi MVP hoặc quyết định sản phẩm ba vai trò đã xác nhận; thiếu căn cứ thì ghi TBD. Bộ hiện tại chỉ có Bắt buộc vì các kết quả đều thuộc phạm vi sản phẩm đã chốt.
- ĐÃ XÁC NHẬN: mục tiêu nghiệp vụ có căn cứ trong PRD; không hàm ý mọi chi tiết của story đã đầy đủ.
- ĐỀ XUẤT: nội dung đề xuất cần nhóm rà soát, chưa phải cam kết đã duyệt.
- TBD: chưa đủ căn cứ xác định hành vi kỳ vọng; chưa phải tiêu chí nghiệm thu có thể kết luận đạt/trượt.
- AC được phân loại riêng; story ĐÃ XÁC NHẬN vẫn có thể chứa tình huống ĐỀ XUẤT hoặc TBD trong tài liệu AC.

### Luồng được bao phủ

Luồng cốt lõi đã chốt: Dự báo rủi ro dự án → Đề xuất nhân sự → Mô phỏng giả định → PM chấp nhận / từ chối. Áp dụng thành công là kết quả có điều kiện của chấp nhận, không thêm bước nghiệp vụ bắt buộc. Nhánh từ chối không áp dụng phương án. Sự chấp nhận rõ ràng là điều kiện cần; PRD chưa xác định toàn bộ điều kiện đủ để áp dụng.

Luồng hỗ trợ đã chốt: HR duy trì dữ liệu nguồn lực được phép để RMS-AI sử dụng
downstream; DEV là nguồn lực tham gia dự án và xem ngữ cảnh công việc của chính
mình; PM sử dụng ngữ cảnh dự án và nguồn lực trong luồng quyết định AI. Quyết
định của PM không mặc định là việc áp dụng đã thành công hoặc DEV đã nhận
assignment mới.

### US-01 — Xem và hiểu rủi ro bàn giao dự án

**Là một:** Quản lý dự án (PM)

**Tôi muốn:** Xem dự báo rủi ro bàn giao của dự án cùng các yếu tố chính giải thích kết quả.

**Để:** Có cơ sở quyết định có cần xem xét can thiệp nguồn lực hay không.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Dự báo rủi ro.

**Nguồn yêu cầu:** PRD — Mục tiêu sản phẩm; Phạm vi MVP — Dự báo rủi ro dự án.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-01. Giải thích là một phần của việc hiểu dự báo, không tách thành story khác. Bỏ story này sẽ mất bước nhận diện rủi ro trong luồng đã chốt.

### US-02 — Cân nhắc ứng viên được đề xuất

**Là một:** Quản lý dự án (PM)

**Tôi muốn:** Yêu cầu đề xuất nhân sự cho dự án và xem danh sách ứng viên được xếp hạng kèm giải thích cơ bản về mức độ phù hợp.

**Để:** Cân nhắc phương án nhân sự nhằm giảm rủi ro hoặc bù thiếu hụt kỹ năng/nguồn lực.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Đề xuất nhân sự.

**Nguồn yêu cầu:** PRD — Người dùng mục tiêu — PM; Mục tiêu sản phẩm; Phạm vi MVP — Đề xuất nhân sự.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-02. Yêu cầu đề xuất, thứ hạng và giải thích phục vụ cùng một quyết định. Thứ hạng không chứng minh ứng viên đầu tiên tối ưu tuyệt đối. Người giao việc đã xác nhận nguyên tắc phải thể hiện không có kết quả phù hợp tại AC-US-02-03 và không ép đưa ứng viên không phù hợp tại AC-US-02-05. Đây là căn cứ bổ sung cho tình huống kết quả rỗng, không phải nội dung vốn có trong PRD. Tiêu chí phù hợp và hành động tiếp theo vẫn TBD-03. Bỏ story này sẽ thiếu bước hỗ trợ tìm phương án nhân sự.

### US-03 — Đánh giá phương án bằng mô phỏng

**Là một:** Quản lý dự án (PM)

**Tôi muốn:** Mô phỏng một thay đổi phân bổ được đề xuất và xem tác động dự kiến của chính phương án đó mà không thay đổi phân bổ thật.

**Để:** Cân nhắc tác động trước khi đưa ra quyết định áp dụng.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Mô phỏng thay đổi phân bổ.

**Nguồn yêu cầu:** PRD — Mục tiêu sản phẩm; Phạm vi MVP — Mô phỏng giả định và nguyên tắc không phá hủy dữ liệu.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-03. Xác định phương án đang xem xét để mô phỏng, chạy mô phỏng và xem
tác động thuộc cùng kết quả; không thêm story chọn phương án hoặc quản lý nhiều
kịch bản. Cách hình thành/chỉnh phương án còn ở TBD-04. Bỏ story này sẽ mất bước
đánh giá trước thay đổi thật.

### US-04 — Quyết định áp dụng hoặc từ chối phương án

**Là một:** Quản lý dự án (PM)

**Tôi muốn:** Chấp nhận hoặc từ chối phương án đã xem xét; khi được phép và áp dụng thành công, thay đổi thật tương ứng với phương án tôi đã chấp nhận.

**Để:** Giữ quyền quyết định cuối cùng đối với thay đổi phân bổ thật.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** PM chấp nhận / từ chối; áp dụng khi được phép là kết quả có điều kiện của chấp nhận.

**Nguồn yêu cầu:** PRD — Tổng quan sản phẩm; Phạm vi MVP — PM chấp nhận / từ chối và nguyên tắc chấp nhận rõ ràng trước thay đổi thật.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-04. Chấp nhận và từ chối là hai kết quả của cùng quyết định, không tách story. Không mặc định chấp nhận có hiệu lực ngay hoặc luôn áp dụng thành công. Bỏ story này sẽ không khép kín luồng theo quyền quyết định của PM.

### US-05 — HR duy trì dữ liệu nguồn lực cho RMS-AI

**Là một:** HR

**Tôi muốn:** Xem và duy trì dữ liệu Employee, Skill và mối quan hệ Employee ↔ Skill trong phạm vi cần thiết cho RMS-AI.

**Để:** Hệ thống có dữ liệu nguồn lực phục vụ luồng Đề xuất nhân sự về sau.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Luồng hỗ trợ dữ liệu nguồn lực.

**Nguồn yêu cầu:** Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu; Phạm vi MVP.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-05. Story chỉ xác nhận phạm vi dữ liệu Employee, Skill và Employee ↔
Skill cần cho RMS-AI; không xác nhận availability, utilization, workload,
bench hoặc nghiệp vụ HR khác. Trường dữ liệu, quy tắc kỹ năng và hành vi dữ liệu
thiếu vẫn thuộc TBD-01 và TBD-03.

### US-06 — DEV xem ngữ cảnh công việc của bản thân

**Là một:** DEV

**Tôi muốn:** Xem thông tin cá nhân, bộ kỹ năng và ngữ cảnh Project/Sprint/Task được giao cho mình, đồng thời cập nhật trạng thái của Task hiện đang được giao.

**Để:** Hiểu ngữ cảnh công việc của bản thân trong phạm vi RMS-AI.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Luồng hỗ trợ tiêu thụ ngữ cảnh công việc.

**Nguồn yêu cầu:** Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu; Phạm vi MVP.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-06. Gate 2 Milestone 010 xác nhận quyền đọc Task được giao, trạng thái
rỗng khi chưa có Assignment và quyền cập nhật `status` giới hạn theo AC-US-06-04.
Sửa Skill, thay đổi Allocation, tự nhận Task, chạy simulation và các quyền ghi
DEV khác tiếp tục ngoài phạm vi đã duyệt. PM giữ quyền quyết định theo
AC-US-06-05 và AC-US-07-02. [Quyết định Gate 2](#quyết-định-task-assignment-cho-milestone-010-2026-12-05).

### US-07 — Truy cập workspace theo role

**Là một:** Người dùng RMS-AI có role DEV, PM hoặc HR đã được xác định

**Tôi muốn:** Được cung cấp workspace, điều hướng và capability phù hợp với role của mình.

**Để:** Sử dụng đúng phạm vi sản phẩm và giữ quyền quyết định AI thuộc về PM.

**Mức ưu tiên:** Bắt buộc

**Liên quan đến bước MVP:** Ranh giới truy cập sản phẩm liên vai trò.

**Nguồn yêu cầu:** Quyết định sản phẩm ba vai trò; PRD — Người dùng mục tiêu.

**Trạng thái yêu cầu:** ĐÃ XÁC NHẬN

Bao phủ N-07. Quy tắc danh tính, role và liên kết Employee của Milestone 002
được chốt trong [quyết định Authentication & RBAC](#quyết-định-authentication--rbac-cho-milestone-002-2026-11-26).
Cơ chế xác thực và lược đồ dữ liệu thuộc thiết kế kỹ thuật của milestone.

### Giới hạn phạm vi

Không mở rộng thành HRIS, ERP, Payroll System, Attendance System, Recruitment
Platform, Performance Review Platform hoặc bộ quản lý vòng đời nhân sự. Không
thêm vai trò Admin, quản lý dự án đầy đủ, CRUD đầy đủ Project/Sprint/Task,
dashboard, thông báo hoặc xuất báo cáo ngoài yêu cầu. Không thêm AI tự phân bổ,
quyết định thay PM hoặc quy trình phê duyệt nhiều cấp.

Không tạo story về bảng lương, tuyển dụng, chấm công, nghỉ phép, đánh giá hiệu suất, rewards, contracts, finance, lập kế hoạch dự án đầy đủ, biểu đồ Gantt, trò chuyện AI, quản lý quyền quản trị, quản lý task/sprint đầy đủ hoặc công việc kỹ thuật về API, cơ sở dữ liệu, mô hình ML và hạ tầng.

Dữ liệu hỗ trợ tối thiểu là phần phụ thuộc của cả luồng, theo PRD — Phạm vi sản
phẩm. HR được xác nhận duy trì Employee, Skill và Employee ↔ Skill trong phạm vi
RMS-AI, nhưng các trường chính xác và lifecycle vẫn là TBD. Mức độ sẵn sàng,
mức sử dụng, khối lượng công việc, trạng thái chờ phân bổ và ngữ cảnh phân bổ
không phải business rule đã chốt. Dữ liệu tổng hợp là hướng ưu tiên, chưa phải
bằng chứng bộ dữ liệu đã tồn tại.

Không có story Nên có trong bộ này. Không suy ra ngưỡng rủi ro, giới hạn phân bổ, công thức điểm, trọng số xếp hạng, màn hình, API, database hoặc model ML.

### Quyết định chưa xác định / TBD

| Mã | Nội dung cần nhóm quyết định | Ảnh hưởng | Căn cứ / khoảng trống |
| --- | --- | --- | --- |
| TBD-01 | Trường dữ liệu tối thiểu, điều kiện đủ/hợp lệ và xử lý dữ liệu thiếu; HR đã được xác nhận phụ trách dữ liệu Employee/Skill trong phạm vi RMS-AI nhưng các nguồn dữ liệu khác chưa chốt | Cả luồng; US-05, US-06 | PRD — Các vấn đề chưa quyết định; quyết định sản phẩm ba vai trò |
| TBD-02 | Cách biểu diễn rủi ro, ngưỡng phân loại nếu cần và độ cập nhật cần thiết của kết quả | US-01 | PRD chưa xác định đầu ra chi tiết |
| TBD-03 | Điều kiện ứng viên phù hợp/loại trừ, ngưỡng điểm nếu cần, số lượng ứng viên, trọng số; kết quả rỗng, thiếu thông tin sẵn sàng/khối lượng công việc, đồng hạng | US-02 | PRD xác nhận xếp hạng nhưng chưa chốt các quy tắc hoặc con số này |
| TBD-04 | Nội dung một thay đổi phân bổ; các ràng buộc và hành vi khi có khả năng vi phạm | US-03, US-04 | PRD chưa xác định quy tắc phân bổ |
| TBD-05 | Chỉ báo tác động mô phỏng, mốc so sánh và phạm vi ảnh hưởng tới dự án khác | US-03 | PRD chỉ mô tả tác động ở mức khái quát |
| TBD-06 | Điều kiện đủ và thời điểm áp dụng; có bắt buộc kết quả mô phỏng hợp lệ trước chấp nhận không | US-04 | PRD chốt quyền PM nhưng chưa chốt điều kiện chuyển bước |
| TBD-07 | Hành vi khi dự báo/đề xuất/mô phỏng/áp dụng thất bại, kể cả áp dụng không đầy đủ | Cả luồng | PRD chưa mô tả quy trình lỗi và phục hồi |
| TBD-08 | Xử lý dữ liệu hoặc phương án thay đổi sau mô phỏng, quyết định gửi lặp | US-03, US-04 | PRD chưa mô tả các tình huống này |
| TBD-09 | Hành vi khi PM không tiếp tục phương án ngoài việc không được tự áp dụng | US-03, US-04 | Không tự thêm hủy, lưu nháp hoặc hết hạn |
| TBD-10 | Nhãn huấn luyện rủi ro, chỉ số đánh giá, cách tính điểm/mô hình ghép nối, quy mô demo, dữ liệu thật/kết hợp trong tương lai | Đánh giá chất lượng và dữ liệu | Giữ nguyên các TBD tương ứng của PRD; không quyết định trong tài liệu này |
| TBD-11 | Cơ chế xác thực, kiểm tra role và thực thi quyền chi tiết thuộc thiết kế kỹ thuật | US-05, US-06, US-07 | D1–D3 chốt nguồn tài khoản, role, quyền Project và dữ liệu DEV cho Milestone 002 |
| TBD-12 | **RESOLVED trong phạm vi 010.** DEV được cập nhật `status` của Task hiện đang được giao. Sửa Skill, thay đổi Allocation, tự nhận Task, chạy simulation và các quyền ghi DEV khác còn ngoài phạm vi đã duyệt. | US-06, AC-US-06-04 | [Quyết định Gate 2](#quyết-định-task-assignment-cho-milestone-010-2026-12-05) |

Các khoảng trống không làm thay đổi bốn kết quả cốt lõi, nhưng giới hạn mức độ
hoàn chỉnh của AC. Chưa dùng tài liệu này để tuyên bố sẵn sàng triển khai toàn
bộ hoặc đã nghiệm thu MVP.

### Quyết định cho What-if đầu tiên (2026-11-25)

Người phụ trách phê chuẩn phương án A cho các mục dưới đây, ở phạm vi
**PROPOSED DEMO** của milestone What-if đầu tiên. Phạm vi đi từ ứng viên trong
kết quả đề xuất của dự án đến kết quả What-if. Các TBD ở bảng trên tiếp tục
áp dụng ngoài phần được phê chuẩn tại đây.

| TBD | Quyết định trong phạm vi PROPOSED DEMO | Truy vết |
| --- | --- | --- |
| TBD-01 | Dùng dữ liệu Project, Employee, Skill, tuần, số giờ cần và giờ trống theo tuần từ nguồn hiện có. Backend kiểm tra dự án, nhân sự, kỹ năng và tuần, rồi đọc lại availability từ nguồn dữ liệu. Giá trị giờ trống từ Frontend không có thẩm quyền. Dữ liệu thiếu có trạng thái riêng, không quy thành 0 giờ. | US-02, US-03 · AC-US-02-04, AC-US-03-01/03 |
| TBD-03 | Chọn nhân sự từ kết quả đề xuất hiện có của đúng dự án và tuần. Tiếp tục dùng bộ lọc và thứ hạng của demo. Kết quả rỗng, dữ liệu thiếu và lỗi tạo đề xuất phải phân biệt được. | US-02 · AC-US-02-01/02/03/04/05 |
| TBD-04 | Mỗi phương án gồm một nhân sự, một dự án, một tuần và một lượng giờ giả định. Số giờ hỗ trợ từ đề xuất là giá trị điền sẵn để PM xác nhận. Chặn giờ không hợp lệ hoặc vượt giờ trống mà Backend đã kiểm tra. Cho phép phương án chỉ bù một phần nhu cầu. | US-03 · AC-US-03-01/02/03 |
| TBD-05 | Tác động giới hạn ở ba chỉ báo theo tuần: số giờ hỗ trợ giả định, số giờ cần còn thiếu và giờ trống giả định còn lại. Mốc so sánh là số giờ cần đã xác nhận và số giờ trống đọc lại trước mô phỏng. | US-03 · AC-US-03-01 |
| TBD-07 | Phân biệt thiếu dữ liệu, phương án không hợp lệ và lỗi hệ thống. Giữ đầu vào khi lỗi và cho thử lại thủ công. Chỉ hiển thị kết quả mới sau khi chạy thành công. | US-02, US-03 · AC-US-02-04, AC-US-03-02/04 |
| TBD-08 | Gắn kết quả với snapshot của đúng phương án và dữ liệu đầu vào dùng để tính. Khi đầu vào đổi, lần chạy mới phải đọc lại nguồn. Kết quả cũ chỉ thuộc phương án cũ. | US-03 · AC-US-03-01/05 |

Mô phỏng chỉ đọc dữ liệu nguồn lực. Phạm vi này kết thúc ở tác động tính theo
giờ. Xác suất giảm rủi ro, tối ưu liên dự án, AI chưa được kiểm chứng, Auth/RBAC,
PM Decision và Apply Allocation nằm ngoài milestone. Bằng chứng trước/sau trên
dữ liệu hiện có chỉ nghiệm thu hành vi chỉ đọc của demo. Nghiệm thu đầy đủ trên
`ProjectAllocation` cần mô hình phân bổ vận hành được phê duyệt.
Xem [tiêu chí kiểm chứng của demo](acceptance-criteria.md#kiểm-chứng-what-if-đầu-tiên--proposed-demo).

### Quyết định Authentication & RBAC cho Milestone 002 (2026-11-26)

Người phụ trách phê duyệt trong yêu cầu **Resolve Decisions & Technical Planning**.
Các quyết định áp dụng trong Milestone 002.

| Mã | Trạng thái | Quyết định | Truy vết |
| --- | --- | --- | --- |
| D1 | APPROVED | Người vận hành cấp và thu hồi tài khoản nội bộ, cấp lại thông tin đăng nhập qua quy trình nội bộ. Mỗi tài khoản có đúng một role PM, HR hoặc DEV. Tự đăng ký, tự chọn role và quản trị tài khoản nâng cao nằm ngoài mốc. | US-07 · AC-US-07-01 |
| D2 | APPROVED | Mỗi Project có một PM phụ trách, một PM có thể phụ trách nhiều Project. Backend gán PM tạo Project làm người phụ trách. Project cũ được ánh xạ theo danh sách đã duyệt; trong lúc chưa có ánh xạ, hệ thống từ chối truy cập theo mặc định. Kiểm tra quyền Project qua route trực tiếp và tài nguyên con. | US-01/02/03/07 · AC-US-07-01 |
| D3 | APPROVED | Mỗi tài khoản DEV liên kết duy nhất với một Employee đã xác minh; Backend suy ra liên kết từ danh tính đăng nhập. DEV chỉ đọc hồ sơ, kỹ năng của mình và ngữ cảnh công việc đã được cấp. Khi chưa có nguồn giao việc thật, hiển thị thiếu ngữ cảnh. Recommendation và What-if không cấp quyền dự án; giao việc thật và ProjectAllocation nằm ngoài mốc. | US-06/07 · AC-US-06-01/02/03, AC-US-07-03 |

### Quyết định PM Decision Workflow cho Milestone 003 (2026-11-26)

Người phụ trách phê duyệt trong yêu cầu **Resolve Decisions & Planning**.
Các quy tắc sau áp dụng cho US-04 trong Milestone 003, sau What-if thành công.

| Mã | Trạng thái | Quyết định |
| --- | --- | --- |
| D1 | APPROVED | Kiểm quyền Project hiện tại. Trước khi ghi quyết định mới, Backend đọc lại availability đúng tuần và liên kết Skill. Dữ liệu khác snapshot hoặc không đủ điều kiện thì từ chối và yêu cầu mô phỏng lại. So sánh giá trị hiện hành, không theo dõi các cập nhật trung gian. Giữ nguyên snapshot PM đã xem. |
| D2 | APPROVED | Mỗi lượt đủ điều kiện có tối đa một quyết định bất biến `ACCEPT` hoặc `REJECT`. Sau xác thực và kiểm quyền, xét bản ghi đã tồn tại trước bước kiểm độ mới. Gửi lại cùng lựa chọn trả bản ghi cũ kể cả khi availability thay đổi, lựa chọn đối nghịch báo xung đột. Gửi đồng thời không tạo hai bản ghi. 003 không sửa, xóa, đảo ngược hay thay thế quyết định. |
| D3 | APPROVED | PM hiện phụ trách xem lịch sử của Project, giữ cả quyết định của PM trước và danh tính người quyết định ban đầu. HR, DEV và PM ngoài phạm vi không được xem. |
| Lý do | APPROVED | 003 không thu thập lý do cho ACCEPT hoặc REJECT. AC-US-04-02 tiếp tục là căn cứ cho Reject. |

Cả ACCEPT và REJECT chỉ lưu lựa chọn. Availability và phân bổ thật giữ
nguyên. TBD-06 và TBD-07 về Apply Allocation tiếp tục thuộc mốc riêng.

### Quyết định Apply Allocation cho Milestone 006 (2026-11-26)

**D1 — APPROVED.** Giữ giờ trống khai báo của Employee theo tuần. Giờ còn
lại bằng giờ khai báo trừ tổng giờ của ProjectAllocation có hiệu lực cho
cùng Employee và tuần trên mọi Project. ACCEPT chưa Apply không tính vào
tổng. Kiểm và ghi trong cùng giao dịch, chặn vượt quỹ giờ hiện hành. Không
làm tròn hoặc ép giá trị về 0 để che vượt mức. HR Availability,
Recommendation, What-if, kiểm freshness của quyết định PM mới và Apply
dùng cùng định nghĩa giờ còn lại. Resource Optimization 005 kế thừa quy tắc
khi được mở lại.

| Mã | Trạng thái | Quyết định |
| --- | --- | --- |
| D2 | APPROVED | PM hiện phụ trách chủ động Apply ACCEPT, kể cả của PM trước. REJECT không được Apply. Chỉ dùng tuần hiện tại hoặc tương lai có khai báo đúng tuần. Kiểm quyền Project, Employee, Skill, độ mới và quỹ giờ trước lần ghi mới. Dữ liệu đổi, thiếu điều kiện hoặc quyết định/snapshot trước 006 đều cần What-if và ACCEPT lượt mới. Backend xác minh phiên bản và giữ nguyên lịch sử. |
| D3 | APPROVED | Tối đa một phân bổ thành công mỗi ACCEPT, UNIQUE theo decisionId. Ghi nguyên tử và rollback khi giao dịch lỗi. Auth, ownership và tra bản ghi đã lưu trước freshness và quỹ giờ. Retry trả đúng bản ghi, không tiêu hao thêm. Ghi lỗi nghiệp vụ xác nhận khi DB khả dụng. Kết quả chưa xác nhận không ghi như thất bại. Không sửa, hủy hoặc hoàn tác phân bổ đã commit. |
| D4 | APPROVED | PM hiện phụ trách xem lịch sử áp dụng của Project. Giữ riêng người quyết định và người Apply. HR xem giờ khai báo, tổng phân bổ, giờ còn lại và trạng thái Employee/tuần. Quyền chi tiết Project, Sprint, Task giữ theo Auth 002. Phân bổ Project không tạo giao Task. |

D1–D4 chốt các quy tắc TBD-06 và TBD-07 trong phạm vi 006.
[Đặc tả 006](../../specs/006-apply-allocation/spec.md).

### Quyết định phạm vi Resource Allocation Optimization 005 (2026-12-03)

**Q01 — APPROVED, phương án A.** Một lượt tối ưu gồm nhiều nhu cầu Skill của
một Project do PM hiện tại phụ trách, trong một tuần xác định. Mỗi Employee
dùng chung một quỹ giờ cho tất cả nhu cầu của phương án. Quỹ giờ còn lại tính
cả phân bổ đã commit trên mọi Project theo D1 của 006. Tối ưu chỉ tạo phương
án, không giữ chỗ, ghi allocation hay tiêu hao availability. Tối ưu nhiều
Project ngoài phạm vi 005. Truy vết US-02, AC-US-02-01/02 và TBD-03/04.

**Q02–Q12 — APPROVED** theo yêu cầu *Clarification Approval & Gate 2*.

| Mã | Lựa chọn | Quyết định nguồn |
| --- | --- | --- |
| Q02 | B | Có thể chia giờ của một nhu cầu Skill cho nhiều Employee. Mỗi gợi ý Employee/giờ đi riêng qua What-if → ACCEPT → Apply. Không Apply theo gói. |
| Q03 | A | Tối thiểu hóa tổng giờ thiếu. Xác suất synthetic không dùng làm trọng số. |
| Q04 | A | Đúng Skill và tuần hiện tại/tương lai, mỗi Skill một dòng, giờ exact. Giờ gợi ý dương, tổng theo nhu cầu và Employee không vượt các giới hạn tương ứng. |
| Q05 | A | Hiển thị giờ đáp ứng, giờ thiếu, kết quả rỗng và trạng thái dữ liệu. Giờ thiếu dữ liệu khác quỹ 0 hoặc âm. |
| Q06 | A | Mỗi giờ cần cùng trọng số. Giữ phạm vi một Project của Q01. |
| Q07 | A | Kết quả deterministic theo Skill, tên và Employee ID. Bảo toàn tổng giờ tối đa khi phân xử đồng hạng. |
| Q08 | A | Giải thích số giờ, căn cứ chọn và mức bảo đảm của kết quả đối với mục tiêu tổng giờ. |
| Q09 | A | Solver có hạn 2 giây và phải ngắt được. Giữ đầu vào để thử lại hoặc mở Recommendation hiện có. |
| Q10 | A | Sau xác nhận Apply thành công, giữ kết quả dòng đã Apply, đánh dấu phương án cần tính lại và để PM xác nhận nhu cầu còn lại. Không cộng lại phần đã áp dụng, giữ nguyên lịch sử và kiểm độ mới theo 001/003/006. |
| Q11 | A | PM nhận dữ liệu ứng viên tối thiểu và quỹ tổng hợp. Giữ quyền theo 002 và D4 của 006. |
| Q12 | A | Khóa fixture, random seed và tiêu chí benchmark trước implementation. So Recommendation và greedy, kiểm các ca nhỏ bằng oracle. |

Q02–Q12 áp dụng trong 005 cho US-02/03/04 và AC-US-02/03/04. Các contract đã
duyệt của 001, 003 và 006 tiếp tục chi phối từng What-if, Decision và Apply.

**Gate 2 — APPROVED WITH CONDITIONS.** 32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Hạn solver 2.000 ms, p95 solver ≤500 ms và p95 HTTP ≤1.500 ms. Giữ giờ exact ở 005 và chặn What-if nếu giờ cần hoặc giờ gợi ý không round-trip nguyên vẹn qua 001. Hiện lý do và mở luồng Recommendation/What-if hiện hành.

### Quyết định phạm vi AI Risk Prediction Enhancement 004 (2026-12-04)

Technical Lead review Dataset Feasibility **PASS**, huấn luyện trên dữ liệu thật
**NO-GO**, dùng hướng synthetic cho MVP kỳ thi **GO WITH CONDITIONS**. Việc tìm
dataset mới dừng trong phạm vi kỳ thi. Đánh giá trễ hạn Task và trễ bàn giao
Project có mục tiêu riêng. US-01 và AC-US-01-01 vẫn theo yêu cầu bàn giao Project.
Người phụ trách duyệt D1–D3 cho Synthetic MVP ở mức **PROPOSED DEMO**.
D4 về giải thích điểm mô hình được duyệt có điều kiện sau nghiệm thu Phase A.
[Hồ sơ Gate 2](../../specs/004-ai-risk-prediction-enhancement/spec.md#quyết-định-phê-duyệt).

### Quyết định Task Assignment cho Milestone 010 (2026-12-05)

Technical Lead duyệt Gate 1 có điều kiện. Người phụ trách xác nhận các quyết định dưới đây khi yêu cầu Gate 2. Hồ sơ 010 chờ Technical Lead review trước implementation.

| ID | Quyết định đã xác nhận | Truy vết |
| --- | --- | --- |
| D010-01 | Một Task có tối đa một Employee được giao. PM chủ Project có quyền giao, đổi hoặc bỏ phân công trên Task chưa DONE và giữ quyền sửa kế hoạch/trạng thái PM hiện hành. | PRD Phạm vi MVP, US-07 |
| D010-02 | Người nhận mới có tài khoản DEV active liên kết Employee và Allocation đã Apply của đúng Project trong tuần Việt Nam hiện tại. ACCEPT chưa Apply không đủ điều kiện. Assignment cũ giữ hiệu lực qua tuần. | PRD Phạm vi MVP, US-04/06/07 |
| D010-03 | DEV chỉ đọc ngữ cảnh Project/Sprint/Task được giao và cập nhật `status` của chính Task đang được giao. TODO → IN_PROGRESS/BLOCKED. IN_PROGRESS → TODO/BLOCKED/DONE. BLOCKED → TODO/IN_PROGRESS. DONE chỉ PM có thể reopen. Request cùng trạng thái và revision hiện hành có thể no-op. | US-06, AC-US-06-02/03/04/05, TBD-12 |
| D010-04 | Assignment không thay đổi Allocation/Availability. PM làm mới tiến độ rồi chủ động chạy Risk trên snapshot Task mới. Giữ mô hình, artifact và feature schema, phân biệt lần đánh giá trước. | US-01/04/07, AC-US-01-02, AC-US-04-04/05 |
| D010-05 | Mọi Task writer dùng một hợp đồng kiểm quyền, revision và cập nhật theo cột. Đồng bộ các caller của PM PATCH khi đưa revision vào hợp đồng. | US-06/07, Constitution III/IV/XI |

### Quyết định phạm vi Milestone 011

Technical Lead review Gate 1 **APPROVED WITH SCOPE ADJUSTMENT**. Người phụ trách cho phép lập hồ sơ Gate 2 theo phạm vi dưới đây. Cột quyết định ghi nội dung brief đã xác nhận; cột đối chiếu ghi phần thay đổi và lựa chọn kỹ thuật để review. [Báo cáo Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-011-risk-intelligence-audit.md#11-công-sức-và-quyết-định-cần-duyệt) · [Lập luận thiết kế Gate 2](../../specs/011-ai-risk-intelligence/research.md).

| ID | Quyết định phạm vi từ brief Gate 2 | Đối chiếu Gate 1 và điểm cần review |
| --- | --- | --- |
| D011-01 | P0 gồm persistence, history, detail/XAI, so sánh, freshness, portfolio và trend từng Project. P1/deferred theo brief. | Trend chuyển từ P1 lên P0. `AC-US-01-01` vẫn OPEN. Không mở 012. |
| D011-02 | Assessment bất biến, giữ canonical snapshot và fingerprint, trường nghiệp vụ tối thiểu, XAI hợp lệ và provenance. Lỗi và fixture cũ không thành lịch sử. | Thay đề xuất hash-only bằng chính payload canonical đã gửi. Automatic retention deferred, vì vậy bỏ mốc 180 ngày, purge và marker hết hạn khỏi P0. Giới hạn dung lượng và FK là lựa chọn thiết kế chờ review. |
| D011-03 | Xét ngày Việt Nam, dữ liệu đầu vào và model hiện hành; tách phù hợp, cần đánh giá lại, không xác định được và chưa đánh giá. Latest theo mốc snapshot. Chỉ so sánh chỉ số tương thích. | Làm rõ trạng thái đọc lỗi và so sánh model/schema. Quy tắc hash, tie-breaker, A→B→A và nguồn nhận diện model là lựa chọn thiết kế chờ review. |
| D011-04 | Chống ghi trùng/replay ở mức phù hợp P0, mô tả retry và đồng thời; kết thúc transaction trước FastAPI; giữ tương thích Risk endpoint 004/010. | Đề xuất thay ledger/lease Gate 1 bằng khóa duy nhất trên row assessment đã commit. Giữ timeout 004, caller cũ và semantics outcome unknown. Cách xử lý xung đột và rollout chờ review. |
| D011-05 | Tổng quan PM V4 dùng dữ liệu thật, tổng theo owner, tiến độ DONE, latest và trạng thái Risk; không có risk tier, không tự inference. Trend trong Project. | Bỏ xếp hạng Top 10 theo lý do của Gate 1. Trang đầu lịch sử cấp dữ liệu cho trend, zero Task hiển thị mẫu số 0 và tỷ lệ trống. Các mặc định UI/aggregation chờ review. |
| D011-06 | Bắt buộc đủ ma trận nghiệm thu, clone 010, MariaDB/FastAPI/Chrome thật, hồi quy 347 và kịch bản closed-loop 010. | Mở rộng ma trận cho canonical snapshot, trend và unscored ở portfolio. Test đã lập kế hoạch, chờ Gate 3 được phép triển khai và nghiệm thu. |

| User Story | Nhu cầu bổ sung | Truy vết |
| --- | --- | --- |
| US-011-01 | Là PM owner, tôi muốn lượt đánh giá thực tế được lưu với thời điểm và nguồn dữ liệu để biết kết quả còn phù hợp hay cần chạy lại. | US-01, AC-US-011-01, D011-02/03/04. |
| US-011-02 | Là PM owner, tôi muốn xem lại, giải thích và so sánh kết quả theo Project để theo dõi biến động điểm đã lưu. | US-01, AC-US-011-02, D011-01/03. |
| US-011-03 | Là PM, tôi muốn thấy tiến độ và trạng thái Risk trên các Project mình sở hữu để chọn Project cần xử lý. | US-07, AC-US-011-03, D011-05. |

### Điều kiện phạm vi Milestone 012 (2026-12-06)

Technical Lead review Gate 1 **APPROVED WITH CONDITIONS**. Người phụ trách cho phép lập hồ sơ Gate 2 theo horizon bốn tuần và các giới hạn 012. Các story đề xuất gồm HR lập kế hoạch, PM chạy workflow theo tuần và DEV xem Allocation cá nhân. Quyết định kỹ thuật chờ review hồ sơ. [D012-01–D012-06](../../specs/012-multi-week-resource-planning/decisions.md) · [US-012-01–03](../../specs/012-multi-week-resource-planning/spec.md).

## 5. Ma trận truy vết

| User Story | Nhu cầu người dùng | Bước MVP | Nguồn PRD | Mức ưu tiên | Trạng thái yêu cầu |
| --- | --- | --- | --- | --- | --- |
| US-01 | N-01 — Hiểu rủi ro và yếu tố chính | Dự báo | Mục tiêu sản phẩm; Phạm vi MVP — Dự báo rủi ro dự án | Bắt buộc | ĐÃ XÁC NHẬN |
| US-02 | N-02 — Cân nhắc ứng viên và lý do phù hợp | Đề xuất | Người dùng mục tiêu — PM; Phạm vi MVP — Đề xuất nhân sự | Bắt buộc | ĐÃ XÁC NHẬN |
| US-03 | N-03 — Đánh giá tác động trước thay đổi thật | Mô phỏng | Phạm vi MVP — Mô phỏng giả định; nguyên tắc không phá hủy dữ liệu | Bắt buộc | ĐÃ XÁC NHẬN |
| US-04 | N-04 — Kiểm soát quyết định phân bổ | Quyết định và áp dụng khi được phép | Tổng quan sản phẩm; Phạm vi MVP — PM chấp nhận / từ chối; chấp nhận rõ ràng | Bắt buộc | ĐÃ XÁC NHẬN |
| US-05 | N-05 — Duy trì dữ liệu nguồn lực cho RMS-AI | Luồng hỗ trợ dữ liệu nguồn lực | Người dùng mục tiêu — HR; Phạm vi MVP | Bắt buộc | ĐÃ XÁC NHẬN |
| US-06 | N-06 — Xem ngữ cảnh công việc của bản thân | Luồng hỗ trợ DEV | Người dùng mục tiêu — DEV; Phạm vi MVP | Bắt buộc | ĐÃ XÁC NHẬN |
| US-07 | N-07 — Truy cập capability phù hợp với role | Ranh giới truy cập sản phẩm | Người dùng mục tiêu; yêu cầu workspace theo role | Bắt buộc | ĐÃ XÁC NHẬN |

# Checklist nghiệm thu P0 — Milestone 010

**Gate 3 · 05/12/2026 · 16/16 AT đạt.** Giữ nội dung 13 AT Gate 1 và tách thêm revision/replay, Risk snapshot và kiểm V4. [Minh chứng Gate 3](../../../chapter-08-ai-software-testing/README.md#milestone-010--kiểm-chứng-gate-3). [FR/AC](../spec.md#yêu-cầu-và-truy-vết) · [Tasks](../tasks.md) · [Quickstart](../quickstart.md).

## PM, DEV và hợp đồng

- [x] **AT-010-01** · PM owner giao Employee hợp lệ, đổi người và bỏ phân công Task chưa DONE. PM thấy tên người mới hoặc `Chưa phân công` sau reload. Kiểm non-null và null, revision tăng một lần mỗi ghi, UI PM và MariaDB. AC-010-01/10.
- [x] **AT-010-02** · PM khác, HR và DEV bị chặn candidates và assignment. DEV/HR không dùng PM PATCH, PM/HR không dùng DEV mutation. Sai Sprint/Project/Task, Origin sai và phiên hết hạn giữ lỗi theo scope. HTTP API và MariaDB, row không đổi. AC-010-01/04.
- [x] **AT-010-03** · Candidate và write loại wrong Project, tuần trước/tương lai, ACCEPT chưa Apply và REJECT. Loại Account thiếu, disabled, role/link sai. Applied cùng Project/tuần với DEV active được phép dù deadline thiếu hoặc khác tuần. Có nhiều Allocation phù hợp vẫn xuất hiện một lần. MariaDB thật cả list và direct write. AC-010-02.
- [x] **AT-010-04** · Nâng bản sao 009 thật, so toàn bộ digest/count legacy, kiểm Task NULL/0 và FK/index, PM list/create/update, dueDate/estimate omit/null. Chạy fixture 007, showcase 008/009 trên clone tách biệt. Diễn tập lỗi DDL/ledger, snapshot restore và rollback app/down theo [data model](../data-model.md). AC-010-07/11.
- [x] **AT-010-05** · Hai DEV đã liên kết thấy đúng Task và tổng số được cấp. Không có Task thì rỗng, actor ngoài scope nhận cùng `404`, query tự chọn Employee hoặc Project bị từ chối. Xác minh no-store, metadata vừa đủ, không cấp route Project/Sprint rộng. Kiểm disabled và sau reassign/unassign trên HTTP + MariaDB, empty/refresh trên Chrome. AC-010-03/10.
- [x] **AT-010-06** · Kiểm đủ 16 ô ma trận DEV, gồm IN_PROGRESS/BLOCKED có thể về TODO, DONE không reopen và bốn no-op đúng revision. PM giữ chuyển tiếp hiện hành. Payload thừa, `status:null`, revision ngoài miền và UUID sai không ghi. Unit + HTTP và mẫu hợp lệ/lỗi trên MariaDB. AC-010-04.

## Transaction, thời gian và bảo toàn dữ liệu

- [x] **AT-010-07** · PM reassign và unassign tranh khóa DEV update, thử cả hai thứ tự cho từng thao tác. PM đứng trước thì DEV cũ `404`, DEV đứng trước thì PM stale `409`, bao gồm trường hợp DEV vừa DONE. Chạy A→B→A, request ban đầu của A `409`. Hai kết nối MariaDB với barrier và đọc lại persisted state. AC-010-03/05.
- [x] **AT-010-08** · PM deadline/estimate và DEV status tranh khóa ở cả hai thứ tự trên MariaDB. Request đầu commit, request cùng revision sau nhận `409` và không ghi. Sau reload, người dùng xác nhận lại với revision mới, cả hai thay đổi tồn tại, kể cả deadline `null`. AC-010-05/11.
- [x] **AT-010-09** · Gây lỗi trước commit, lock timeout và deadlock có kiểm soát trên MariaDB clone, so row và revision, transaction runner được nhả. Assignment chờ khóa qua mốc thứ Hai VN theo clock test nhận `409`, sau khi DML nhưng còn rollback cũng kiểm. Apply và assignment theo cả hai thứ tự ở Project lock, đọc Allocation đã commit và xác minh replay Apply không tạo trùng. AC-010-02/06/08/11.
- [x] **AT-010-10** · Assignment đã ghi còn hiệu lực khi chuyển tuần dù không có Allocation tuần mới. DEV còn active/còn được giao vẫn đọc và thao tác theo ma trận. Assignment mới của người chỉ có Allocation tuần cũ bị chặn. PM không đổi/bỏ DONE, reopen có chủ đích cho phép thay đổi sau đó. MariaDB và clock kiểm soát trên ứng viên test. AC-010-01/02/03.
- [x] **AT-010-11** · Chụp digest Allocation, Availability, Decision/ApplicationResult sau Apply và trước Assignment. So lại sau giao/đổi/bỏ và DEV status, cả lỗi. Exact legacy giữ nguyên, không tạo bản ghi Allocation do Assignment. MariaDB thật + baseline Apply replay. AC-010-08.
- [x] **AT-010-14** · Thiếu revision trả `428`, hai status request cùng revision cho tối đa một commit, no-op đúng revision giữ revision. Replay sau commit nhận `409` hoặc `404` sau khi mất quyền, không đổi row. Khi mất xác nhận commit, GET đối chiếu trước attempt mới. Chạy cùng phiên/hai phiên cùng Employee, SQL persisted và UI refresh. AC-010-04/05/06.

## E2E, giao diện và hồi quy

- [x] **AT-010-12** · Chrome ba vai trò trên MariaDB/FastAPI thật, cùng Project theo [Quickstart](../quickstart.md). HR update → PM Recommendation và Optimization → What-if → ACCEPT → Apply → Assignment → DEV status → PM refresh progress → Risk mới. Ghi receipt JSON đã lọc, buộc cả hai Risk scored và Task còn đúng sau reload. AC-010-09/10/11.
- [x] **AT-010-13** · Full regression có 343 ca baseline và ca mới, no skipped thêm, build/lint Frontend/Backend, ba checksum AI, QA links, `git diff --check`, kiểm tree evidence và caller rollout. AC-010-07/08/11.
- [x] **AT-010-15** · Đối chiếu snapshot Risk trước/sau theo status/deadline, `assessmentDate`, feature, probability và XAI trực tiếp từ FastAPI. Kiểm kết quả trước có thời điểm, refresh không tự gọi Risk, response cũ đến muộn không thành kết quả mới. Giữ lỗi thiếu hạn/no window. AC-010-09.
- [x] **AT-010-16** · PM Sprint & Task và DEV Công việc của tôi ở 1366×768 và 390 px. Đủ loading/empty/error/conflict/success, pending chống gửi lặp, thao tác bàn phím, không tràn canvas, giữ nút PM cũ và V4. Chụp hai vai trò ở hai viewport. AC-010-10.

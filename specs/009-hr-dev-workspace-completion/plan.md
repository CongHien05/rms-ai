# Kế hoạch triển khai 009 — HR & DEV Workspace Completion

**Gate 2 · 05/12/2026** · Nhánh `codex/009-hr-dev-workspace` · Baseline release `61173abff4779f022e507abf5618d7e72c03fb5c`. [Đặc tả và D1–D7](spec.md) · [Audit Gate 1](../../chapter-09-ai-technical-documentation/docs/milestone-009-hr-dev-audit.md)

## Tóm tắt và bối cảnh kỹ thuật

| Hạng mục | Thiết kế |
| --- | --- |
| HR | React/TypeScript/Vite dùng API client, bảng, form và trạng thái V4. NestJS tái sử dụng Employee/Skill/EmployeeSkill, thêm đúng một route PATCH tuần hiện tại. |
| DEV | NestJS thêm GET cá nhân riêng. Frontend gắn Tổng quan và Phân bổ của tôi vào workspace DEV, dùng decoder mới và giữ decoder hồ sơ 002. |
| Dữ liệu | MariaDB/InnoDB, TypeORM và `RemainingAvailabilityService`. Dùng slot Employee và bảng Allocation hiện có. Không DDL, migration, backfill hoặc dependency mới. [Mô hình dữ liệu](data-model.md) |
| PM và AI | Request mới đọc dữ liệu commit. Giữ schema response, proof, freshness, phân quyền, solver, What-if/Decision/Apply, AI service và artifact của baseline. |
| Kiểm chứng | Frontend unit, Backend unit, HTTP E2E và MariaDB thật với Chrome/Vite/NestJS/FastAPI. Kiểm concurrency và các write sẽ tạo bằng chứng 009 mới. [Quickstart](quickstart.md) |
| Baseline | GitHub `main`, local `main`, `origin/main` và HEAD đầu lượt cùng SHA 008. Cây `7a5978d0…` đã có 61 Frontend, 198 Backend unit, 52 HTTP E2E với double và 15 AI đạt. Hồ sơ này dùng kết quả release để làm đối chứng. |

## Constitution Check

| Điều | Kết quả review thiết kế |
| --- | --- |
| I–II | D1–D7 xác định P0, P1 có điều kiện và ranh giới 010. Gate 2 dừng ở hồ sơ. |
| III–V | Thêm hai route, dùng DTO 006 và quyền 002. ORM, index, tài khoản và dependency hiện có. Đối chiếu kiên định dữ liệu cũ trước khi ghi. |
| VI–VIII | Mỗi FR có AC/AT. Ma trận tách bằng chứng baseline, unit/double và runtime 009 mới, giữ nguyên ý nghĩa assertion 008. |
| IX–XI | Giữ AI synthetic, PM giữ quyết định, chỉ đọc Allocation thật cho DEV. Khóa cùng Employee và kiểm quyền phía server. |
| XII–XIV | Giữ Audit Gate 1, cập nhật Chapter 9 và tiến độ. Kiểm link/diff. Git chỉ dùng đọc trong Gate 2. |

## Cấu trúc và file dự kiến

| Phần | Tệp và điểm mở rộng khi triển khai |
| --- | --- |
| Phase A HR Backend | `backend/src/employees/employees.controller.ts`, `employees.service.ts`, `employees.module.ts`, DTO `dto/update-availability.dto.ts` và service cập nhật Availability chuyên trách trong module. Giữ `remaining-availability.service.ts`, `decimal-hours.ts`, `availability-week.ts` làm nguồn chung, chỉ chỉnh khi cần reuse và giữ contract. `backend/src/employee-skills/employee-skills.service.ts` chỉ đổi save→insert nếu AT-009-02 chứng minh race. |
| Phase A HR Frontend | `frontend/src/hr-workspace/HrWorkspaceViews.tsx`, `useHrData.ts`, `frontend/src/employees/EmployeesView.tsx`. Bổ sung form hoặc handler cạnh màn dùng, tái sử dụng tập trung trạng thái read/retry hiện có. |
| Phase B DEV | `backend/src/auth/auth.controller.ts`, `auth.module.ts`, service/DTO cá nhân trong `backend/src/auth/`. `frontend/src/dev-workspace/DevWorkspaceViews.tsx` và decoder cá nhân cùng thư mục. `frontend/src/App.tsx` chỉ bổ sung điều hướng DEV khi có view hoạt động. |
| Phase C kiểm thử | `backend/src/employees/*.spec.ts`, `backend/test/`, `backend/test/runtime/hr-dev-workspace.mariadb.mjs` và runner Chrome cùng nhóm. `frontend/test/` cho decoder, response đến muộn và form. Tái dùng harness App/HTTP, MariaDB, Chrome và seed showcase baseline. |
| Phase D P1 | Controller/service Employee, Skill, EmployeeSkill và form HR tương ứng. Chỉ xác định route, validation tên và logic link cụ thể trong phần P1 được duyệt sau P0. |

## Transaction và lock ordering

**Đối chiếu CODE.** Apply 006 chạy `READ COMMITTED`. Khóa chia sẻ UserAccount PM → khóa ghi Project → đọc Decision/replay → khóa ghi Employee → khóa ghi EmployeeSkill → đọc quỹ cùng manager. Apply kiểm tuần lần nữa sau khi lấy khóa và đọc quỹ. Allocation/APPLIED result ghi chung transaction. Replay đã commit lấy bản ghi sẵn và tránh ghi thêm. Decision mới dùng thứ tự account → Project → Employee → EmployeeSkill để kiểm freshness. [Apply service](../../backend/src/projects/allocations/project-allocations.service.ts) · [Decision service](../../backend/src/projects/decisions/project-decisions.service.ts)

**HR Update Availability.** Dùng primary, `QueryRunner` với `READ COMMITTED`, mọi thao tác đọc/ghi sau bắt đầu transaction đi qua cùng manager.

1. Guard kiểm phiên, role HR và Origin. Validate DTO strict, canonical và tuần. Tuần client chỉ làm precondition.
2. Trong transaction, lấy khóa chia sẻ UserAccount của Principal và xác minh HR còn active, rồi khóa ghi hàng Employee theo PK (`pessimistic_write` / `FOR UPDATE`). HR không lấy khóa Project/Skill sau Employee. Cả Apply, ghi Decision mới và HR update cùng cạnh tranh trên hàng Employee, kể cả khi tuần chưa có Allocation.
3. Kiểm lại tuần ngay sau khi lấy khóa Employee. Kiểm slot có hợp lệ hoặc được phép rollover. Với slot cũ cần thay, kiểm khai báo hợp lệ và tổng Allocation đúng tuần cũ không cao hơn khai báo. Với tuần mục tiêu, gọi `RemainingAvailabilityService.forEmployee(employeeId, W, manager)`. So giá trị khai báo đọc được với `expectedDeclaredHoursExact`, sau đó so giờ mới với tổng exact cùng tuần bằng `compareHours`. Xét ngưỡng kể cả khi giá trị mới bằng giá trị đang lưu.
4. Ghi đúng hai cột tuần/giờ trong một `UPDATE` theo PK và đối chiếu round-trip `DOUBLE` qua cùng transaction. Dựng Capacity response từ snapshot vừa ghi. Kiểm tuần lần cuối khi còn khóa ngay trước khi phát `COMMIT`. Chỉ trả 200 sau xác nhận commit. Release runner trong mọi nhánh.
5. Khi lỗi trước commit hoặc commit chắc chắn đã rollback, trả nhánh business/validation hoặc 503 retryable tương ứng. Khi commit đã bắt đầu và outcome chưa biết, trả 503 unconfirmed. Không tự gửi lại PATCH. UI đọc lại Employee/tuần/giờ rồi mới cho thao tác lại nếu còn cần. Dữ liệu corrupted trong Allocation phát lỗi thay vì tính giả. Lỗi deadlock/lock timeout thử nghiệm bằng DB thật và xác nhận rollback cả giao dịch trước khi báo retryable.

### Tuần hiệu lực và rollover

- `W` lấy từ thứ Hai theo `Asia/Ho_Chi_Minh`. Request mang tuần hiệu lực để xác nhận ý định. Nếu lệch khi vào, sau khi đợi khóa hoặc ở bước cuối trước khi gửi commit thì 409 và rollback, kể cả UPDATE đã chạy nhưng chưa commit. Phải đọc lại form từ tuần server trả về. Test dùng đồng hồ phía server điều khiển ở ranh giới Chủ nhật/Thứ Hai. Client không thể chọn thời điểm gán tuần.
- Nếu máy chủ chuyển tuần sau lần kiểm cuối trong lúc DB đang xử lý COMMIT, giao dịch hợp lệ theo thời điểm kiểm cuối và chỉ ghi slot W đã kiểm. 200 mang W, lần refresh thuộc tuần mới. Hai thao tác chờ cùng Employee chỉ tiếp tục sau khi thấy trạng thái commit/rollback và kiểm tuần lại. DB không có primitive trong thiết kế này để bắt buộc timestamp vật lý của COMMIT nằm trước mốc. Chỉ trường hợp sản phẩm đòi ngắt tuyệt đối tại thời điểm vật lý đó mới cần thay contract.
- Tại tuần W+1, slot cũ W có khai báo hợp lệ và phủ tổng đã Apply có thể được thay bằng khai báo mới cho W+1. Khai báo cũ hết hiệu lực. Allocation lịch sử vẫn giữ ID, tuần, giờ và liên kết. Các lượt Apply mới của 006 cho W đã qua bị chặn theo rule hiện hành, ngoại trừ giao dịch 006 đã xác định tuần hiệu lực trước ranh giới và đang hoàn tất. Apply đã thành công luôn có đường replay theo 006. Slot tương lai, slot quá khứ thiếu/âm hoặc thấp hơn tổng, và dữ liệu malformed rơi vào lỗi tài liệu hóa ở contract. Dữ liệu invalid có sẵn cần kiểm tra riêng, không tự sửa lịch sử.
- Với quỹ mới trong W, invariant áp dụng trên slot đang có hiệu lực. Hệ thống không giữ khai báo lịch sử để tái dựng capacity cũ sau rollover. Báo allocated lịch sử theo Allocation và declared/remaining null khi slot không trùng tuần. [Hợp đồng HR](contracts/hr-maintenance-api.md) · [Mô hình dữ liệu](data-model.md)

### Interleaving và freshness

| Tình huống | Kết quả theo thiết kế |
| --- | --- |
| HR trước PM Apply | HR khóa Employee, xác minh tổng và commit. PM đợi, sau đó đọc quỹ mới dưới khóa. Nếu giảm 10 xuống 5 và ACCEPT hứa 6, Apply trả `INSUFFICIENT_AVAILABILITY`. Nếu giờ vẫn đủ nhưng snapshot exact khác, trả `STALE_ALLOCATION`. |
| PM Apply trước HR | PM ghi 6 từ quỹ 10 rồi commit. HR đợi, đọc tổng 6. PATCH xuống 5 trả `AVAILABILITY_BELOW_ALLOCATED`. PATCH bằng 6 đủ điều kiện, remaining 0 nếu precondition đúng. |
| Đến đồng thời hoặc hai PM khác Project | Khóa Employee là thứ tự tuần tự cho cùng Employee/tuần. Mỗi transaction sau đọc tổng đã commit. Tồn tại cấp giờ trên Project/Skill khác vẫn nằm trong tổng, dù Project đó không hiển thị với actor. |
| Hai HR cùng snapshot | Nếu cả hai dựa trên 10 và gửi lần lượt 8 và 7, yêu cầu commit sau trả `AVAILABILITY_STALE` dưới khóa. Lặp cùng giá trị hoặc đổi rồi quay về được quyết định bởi giá trị kỳ vọng tại thời điểm đọc. Không có revision riêng và không nới freshness PM. |
| Stale Recommendation hoặc Optimization | Kết quả đang mở mô tả lượt đọc trước. Recommendation và lượt Optimization mới dùng link/quỹ mới. Proof 001 ký trên tuple và không giữ chỗ. What-if đọc link/quỹ hiện hành, trả kết quả mới nếu support còn hợp lệ hoặc lỗi 001/006 nếu thiếu quỹ, link sai hoặc vượt quỹ. 005 giữ snapshot nhất quán của chính lượt tính. |
| Thay sau What-if hoặc sau ACCEPT | Decision ghi mới dùng quỹ exact hiện hành, `STALE_SIMULATION` khi lệch. ACCEPT đã lưu vẫn có trong lịch sử. Apply mới kiểm điều kiện và trả mã theo 006, số Allocation giữ nguyên nếu fail. Replay Decision/Apply đã commit giữ kết quả gốc, không chạy lại như một lần ghi mới. |
| Rollback hoặc tranh khóa | Nếu PATCH rollback thì PM đọc quỹ cũ. Nếu Apply rollback thì HR không cộng bản ghi dở. Kiểm lock timeout, deadlock bị chọn làm victim và lỗi transport sau commit trên schema riêng. Giữ một dòng Allocation cho mỗi Decision và giữ logic ghi FAILED/APPLIED theo 006. |

Điều kiện kỹ thuật là mọi bên ghi vào hai cột availability hoặc ghi Allocation đều dùng khóa Employee cho nghiệp vụ thường xuyên. CLI seed showcase chỉ chạy khi schema rỗng. Ghi SQL ngoài giao thức trên dữ liệu live nằm ngoài đường nghiệp vụ và không được dùng để minh chứng tính an toàn. [Phân tích thiết kế](research.md)

## PROPOSED UI và tương thích

- HR dùng các màn Nhân sự/Kỹ năng V4. Đặt **Thêm nhân sự**, **Thêm kỹ năng**, **Gắn kỹ năng** và **Cập nhật quỹ giờ** ngay tại ngữ cảnh thao tác. Bảng tiếp tục dùng ba số exact và trạng thái `MISSING`. Đọc metadata cùng capacity trong một snapshot khi dựng bảng, giữ payload cũ. Khi rollover, hiển thị tuần hiện tại và giới hạn một slot. Form 409 có lý do, tổng đã cấp khi áp dụng, và hành động tải lại. Ở 401, logout và lúc chuyển phiên, bỏ response đến muộn, dọn draft theo policy hiện hành.
- DEV giữ Tổng quan, Kỹ năng và Công việc. Khi endpoint mới hoạt động, mở **Phân bổ của tôi**, mặc định tuần hiện tại với bộ chọn tuần, hiển thị quỹ ở Tổng quan và danh sách ở Phân bổ. View có loading, retry, empty khi đã xác nhận và phân trang. Giữ hồ sơ hiện hành. Root shell/PM workspace giữ layout đã duyệt. Dữ liệu đều từ API và UI không đặt dữ liệu thay thế.
- Dùng wrapper session 002 và kiểm API độc lập với UI. Tên Project/Skill chỉ lấy từ liên kết Allocation của Principal, kiểm hai DEV và Project ngoài quyền. [API DEV](contracts/dev-personal-allocations-api.md)

## Ma trận nghiệm thu

Các AT là điều kiện Gate 3. Dùng test double để kiểm nhánh lỗi ở tầng nhỏ. Mọi ghi mới và race bên dưới cần thêm chứng cứ trên MariaDB thật cùng SQL trước/sau. Không dùng release 008 làm bằng chứng cho hành vi mới.

| AT | FR / AC | Kịch bản và bằng chứng phải có |
| --- | --- | --- |
| AT-009-01 | FR-001 / AC-009-01 | HR tạo Employee tên hợp lệ, thử tên rỗng/sai kiểu, xác nhận 201/400, bảng Employee đổi đúng, UserAccount không tăng. Chrome reload thấy hồ sơ. HTTP + MariaDB + Chrome. |
| AT-009-02 | FR-002 / AC-009-02 | HR tạo Skill, gắn link, thử UUID/đích sai, lặp tuần tự và đồng thời hai request. Xác minh 201/409 cho cùng cặp, chỉ một dòng SQL. HTTP + MariaDB + Chrome. |
| AT-009-03 | FR-001/002/008 / AC-009-01/02/08 | Mỗi form có validation, pending khóa double-submit, lỗi, thành công và đối chiếu reload. Mất phản hồi POST tạo yêu cầu đọc lại danh sách. Ca đổi phiên và response đến muộn. Unit + Chrome. |
| AT-009-04 | FR-003 / AC-009-03 | Trên tuần thử hiện tại, PATCH 0, 0,01, 168 rồi reload và SQL. Missing khác 0. Từ chối âm, null, số JSON, `NaN`, sai canonical, >168, >2 chữ số, ngày sai/không thứ Hai, thứ Hai của tuần khác. Unit + HTTP + MariaDB + Chrome. |
| AT-009-05 | FR-003 / AC-009-03 | Clock điều khiển trước/sau 00:00 thứ Hai VN. Một request đợi Employee lock qua mốc, một request đã UPDATE trước kiểm cuối, một request hoàn tất commit sau kiểm cuối. Kỳ vọng 409 và rollback cho hai ca đầu, ca cuối nhận 200 với tuần cũ. Kiểm rollover slot cũ có Allocation, lịch sử giữ nguyên, slot tương lai bị chặn, slot cũ hỏng bị chặn và lần đọc tuần mới đúng. HTTP + MariaDB. |
| AT-009-06 | FR-004 / AC-009-04 | Cùng Employee/tuần có 0,1 + 0,2 từ hai Project hoặc Skill. Khai báo 0,3 đạt remaining 0, 0,29 bị chặn. Test HTTP lỗi và lý do UI. Kiểm biểu diễn exact có precision legacy và legacy missing có Allocation bằng cách khai báo đủ. Unit + HTTP + MariaDB + Chrome. |
| AT-009-07 | FR-004 / AC-009-04 | Hai thứ tự HR/PM và hai PM cùng Employee khác Project. Barrier và connection thật. Đối chiếu thứ tự release lock, quỹ, số Allocation/APPLIED result, mã stale/floor và Apply replay. HTTP + MariaDB. |
| AT-009-08 | FR-004/008 / AC-009-04/08 | Hai HR cùng snapshot và giá trị khác nhau. Kiểm 200/409 và SQL. Lỗi sau UPDATE trước COMMIT, lock timeout/deadlock, mất phản hồi sau commit. Kiểm rollback, không ghi dở, đọc lại khi outcome chưa rõ. HTTP + MariaDB và Chrome cho recovery UI. |
| AT-009-09 | FR-005 / AC-009-05 | PM chạy trước/sau HR tạo Employee, Skill, link và khai báo hợp lệ. So Recommendation candidates và flow Optimization với SQL, gồm missing và 0 theo baseline. HTTP + MariaDB + Chrome. |
| AT-009-10 | FR-005/009 / AC-009-05/09 | Giữa Recommendation/What-if, giữa What-if/Decision và giữa ACCEPT/Apply, sửa quỹ có kiểm soát. Xác minh `STALE_SIMULATION`, mã Apply được phân loại theo 006, không tạo Allocation thất bại. Kiểm What-if mới, ACCEPT mới, Apply thành công và replay sau thay đổi. HTTP + MariaDB + Chrome. |
| AT-009-11 | FR-006/008 / AC-009-06/08 | DEV liên kết sẵn có empty trước Apply, giữ empty sau REJECT/ACCEPT chưa Apply hoặc lỗi. Sau Apply đọc đúng chiếu dữ liệu, quỹ và reload. Xem tuần cũ khi slot đã thay, allocated còn và declared/remaining thiếu. Kiểm phân trang trong snapshot và profile 002. HTTP + MariaDB + Chrome. |
| AT-009-12 | FR-001/002/006/007 / AC-009-01/02/06/07 | Hai DEV, hai PM và HR. Thử cookie thiếu/hết hạn, Origin sai trên ghi, role sai, replay 002, query tự khai Employee/Project và Project ngoài ownership. PM đọc GET Skills theo baseline, HR/DEV không vào Decision/Apply, DEV không gọi route ghi. SQL không có side effect từ request bị từ chối. HTTP + MariaDB + Chrome. |
| AT-009-13 | FR-005/006/007/008/009 / AC-009-05/06/07/08/09 | Browser ba role trên Vite, NestJS, MariaDB và FastAPI thật. Dữ liệu HR → Risk synthetic → Recommendation/Optimization → What-if → Decision/Apply → DEV → reload. Hồi quy 326, build/lint, checksum, PM isolation và hồ sơ V4. |
| AT-009-14 | FR-010 / AC-009-10 | Nếu P1 được mở, kiểm rename với ID/history giữ nguyên. Unlink chặn Allocation hiện tại/tương lai, đối chiếu lịch sử, race link/Apply, stale context và RBAC. HTTP + MariaDB + Chrome. |

## Phases, công sức và rủi ro

| Phase | Kết quả | Ước lượng |
| --- | --- | --- |
| A — HR Maintenance và Availability | Ba form maintenance, contract PATCH một slot, khóa và kiểm quỹ | 4–5 giờ |
| B — DEV Allocation Workspace | Endpoint cá nhân, Tổng quan, Phân bổ của tôi và các ca cách ly | 1,5–2 giờ |
| C — Cross-role E2E và regression | Race/rollback trên MariaDB, Chrome ba role, hồi quy và bằng chứng | 2,5–3 giờ |
| D — P1 có điều kiện | Rename, unlink được mở sau khi P0 đạt và có duyệt | 2–4 giờ thêm |

P0 khoảng **8–10 giờ**, chưa tính review và xử lý dữ liệu legacy ngoài phạm vi. Giữ đủ bằng chứng P0 khi timebox hẹp, đóng P0 trước P1. Rủi ro cần kiểm sớm là MariaDB rollback sau lock timeout, round-trip của DOUBLE, dữ liệu slot legacy hỏng, và boundary tuần. Nếu MariaDB thật bác bỏ giả định khóa hoặc exact, dừng release và báo blocker trước khi mở P1 hay đổi schema. Nếu yêu cầu thêm lịch sử khai báo hoặc giới hạn theo thời điểm COMMIT vật lý, mở quyết định mới. [Tác vụ](tasks.md) · [Checklist](checklists/acceptance.md)

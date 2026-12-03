# Kế hoạch triển khai Resource Allocation Optimization 005

**Nhánh** `codex/005-resource-allocation-optimization` · **Ngày** 2026-12-03
· [Đặc tả](spec.md) · **Trạng thái** Gate 2 APPROVED WITH CONDITIONS.

## Tóm tắt

Tính phương án chia nhiều nhu cầu Skill trong một tuần của một Project bằng
Dinic TypeScript và BigInt. Giữ tổng giờ tối ưu, phân xử đồng hạng trên
đồ thị dư, chứng nhận theo mục tiêu đã duyệt. Từng gợi ý đi riêng qua
001/003/006. [Nghiên cứu](research.md) · [Benchmark](benchmark.md).

## Bối cảnh kỹ thuật

- **Ngôn ngữ và stack.** Backend TypeScript 6, NestJS, Node/Nodenext và
  TypeORM/MySQL hiện hành. Frontend React/TypeScript/Vite. Dùng
  `node:worker_threads` tích hợp sẵn; kiểm đường dẫn worker ESM trong build
  `dist`, đóng worker khi app dừng. Khai báo trực tiếp Express 5.2.1 đang
  có trong lockfile để giới hạn parser riêng cho route 005. Không thêm solver ngoài.
- **Dữ liệu.** Đọc trên primary trong snapshot nhất quán, D1 dùng chung với
  HR, Recommendation, What-if, Decision, Apply. Không thêm schema hoặc lưu
  phương án. Giữ 12 bảng. Bổ sung một route chỉ đọc, 30 route cũ được giữ.
- **Giới hạn.** Solver thực sự ngắt ở 2 giây. Giới hạn input/concurrency và
  p95 đề xuất tại [benchmark](benchmark.md#giới-hạn-và-ngưỡng-đã-duyệt).
  Dùng hai lớp đo solver và HTTP; benchmark clone khi triển khai.
- **Kiểm thử.** Vitest/Supertest, Node test cho client, Chrome/MariaDB clone
  cô lập và DB before/after. Không chạy bộ 201 hồi quy trong lượt tài liệu.

## Kiểm tra Constitution 1.0.0

| Nguyên tắc | Kiểm trước và sau thiết kế |
| --- | --- |
| I–II, VI–VII | Có 12 lựa chọn được ghi nguồn, FR/AC và ma trận AT. Hai điều kiện Gate 2 đã duyệt. Gate 3 kiểm actual trước khi kết luận nghiệm thu. |
| III–IV, V | Giao diện bổ sung, tái sử dụng D1/proof 001/002/003/006. BigInt + Node chuẩn, bảng và AI Service giữ baseline. Điều kiện không round-trip ghi riêng để bảo toàn hợp đồng. |
| VIII–IX, XIII | Khóa oracle và fixture, không sửa kỳ vọng cũ để làm xanh test, tách baseline lịch sử, phép kiểm toán nhỏ và runtime chưa chạy. Chỉ chứng nhận tổng giờ trên snapshot biết được. |
| X–XI | PM kiểm soát mọi write. Quyền server trước dữ liệu, kiểm lại sau solve, no-store, không lộ dự án, không mang secret vào worker. Giữ stale, atomic Apply và retry. |
| XII, XIV | Ghi Chapter 5 và chỉ mục, Gate 2 review qua diff, giữ baseline Git. |

Kiểm tra tài liệu đạt khi FR/AC có task và không có mâu thuẫn. Implementation theo phê duyệt Gate 2.

## Cấu trúc

- Hồ sơ `spec.md`, `decision-review.md`, `plan.md`, `research.md`,
  `data-model.md`, `contracts/resource-optimization-api.md`, `benchmark.md`,
  `quickstart.md`, `tasks.md`, `checklists/requirements.md`.
- Backend add `backend/src/projects/optimization/`, DTO và service.
  Nối vào `projects.controller.ts` / `projects.module.ts`, tái dùng
  `remaining-availability.service.ts`, `recommendation-context.ts` và
  `decimal-hours.ts`.
- Frontend add `frontend/src/projects/ProjectResourceOptimization.tsx`
  và `optimizationDraft.ts`. Nối `ProjectDetailView.tsx`, What-if/Decision/
  Apply controls qua callback để đối chiếu sau Apply. Giữ đường Recommendation.
- Tests mới ở `backend/src/projects/optimization/`, `backend/test/`,
  `frontend/test/`. Tái dùng kịch bản 003/006 và viết kịch bản runtime 005
  theo [quickstart](quickstart.md).

## Thiết kế và thứ tự

1. **Phase 0.** Khóa benchmark, cap, ngưỡng và cách chặn handoff không round-trip theo phê duyệt.
2. **Phase 1.** Dùng DTO, Auth 002 và ownership. Đọc candidate/Skill/quỹ theo
   D1 từ cùng manager chỉ đọc, đóng giao dịch trước worker. Chặn input quá
   cỡ và kiểm số ID/cạnh bằng mốc cap + 1 trước tải chi tiết quỹ. Vượt mốc
   trả lỗi cho cả lượt, không tính trên tập bị cắt. Dùng `env: {}` hoặc allowlist rỗng khi tạo worker
   giải graph. Parent chặn late result, gọi terminate, xử lý exit và thu hồi
   slot. Kiểm quyền trước khi chiếu/gắn context ra response.
3. **Phase 2.** UI nhập theo Project/tuần, hiển thị trạng thái exact, lỗi,
   thiếu và fallback Recommendation riêng. Một gợi ý qua What-if mới,
   xác nhận Decision rồi Apply. Sau APPLIED dedupe theo ID và yêu cầu PM
   xác nhận phần còn lại, theo [API](contracts/resource-optimization-api.md).
4. **Phase 3.** Unit + HTTP + browser/DB clone, throughput/latency và hồi
   quy. Rà FR → AC → AT → tasks trước release.

## Ma trận nghiệm thu

| AT | Kịch bản và lớp kiểm | Truy vết |
| --- | --- | --- |
| AT-01 | Unit/HTTP B01–B08: graph, Skill/tuần, chia nhu cầu, exact D1 và xác thực đầu vào | FR-002/003 · AC-001/002 · SC-001 |
| AT-02 | Unit benchmark B01–B07, seed oracle và tải: objective, certificate, tie-vector, thống kê | FR-003/004 · AC-004/009 · SC-003 |
| AT-03 | Worker thật + HTTP/browser B09: abort thực, exit, lỗi nguồn, timeout/late response, fallback | FR-004 · AC-004/009 · SC-003 |
| AT-04 | HTTP + clone B13: 0 ghi DB sau optimize, kể cả timeout/fallback | FR-001 · AC-003 · SC-001 |
| AT-05 | HTTP/browser B10: phiên/Origin/ownership trước đọc, đổi owner trong solver, tối thiểu dữ liệu | FR-006 · AC-007/008 · SC-001/002 |
| AT-06 | HTTP/browser B03/B06: một gợi ý → What-if mới → Decision/Apply riêng, REJECT, proof và exact | FR-005 · AC-005 · SC-002 |
| AT-07 | HTTP + clone/browser B11–B12: stale, replay, rollback, lost ACK, dedupe, chuyển lại phần còn cần | FR-001/005 · AC-006 · SC-002 |

## Điều kiện Gate 2 đã duyệt

- 32 KiB/request, 30 nhu cầu, 500 Employee, 15.000 cạnh, 2 worker/instance và 1 lượt/PM. Hard timeout 2.000 ms, p95 solver ≤500 ms và p95 HTTP ≤1.500 ms.
- Giữ giờ exact ở 005 và chặn What-if nếu giờ cần hoặc giờ gợi ý không round-trip nguyên vẹn qua 001. Hiện lý do và mở luồng Recommendation/What-if hiện hành.

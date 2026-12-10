# Release candidate — RMS-AI Milestone 013

Ngày kiểm chứng 2026-12-10. Phạm vi ứng viên là demo synthetic desktop-first theo D013-09. **GATE 3 PASS — READY FOR TECHNICAL LEAD FINAL APPROVAL.**

## Hành vi của ứng viên

PM owner chọn Task TODO chưa giao, xác nhận Skill và xếp hạng DEV active có đủ quỹ chưa phân bổ cho trọn Task trong tuần Việt Nam hiện tại. Candidate đã có Allocation cùng Project–Employee–Week bị loại. UI hiển thị Random Forest Set A và XAI dưới nhãn `PROPOSED DEMO — SYNTHETIC DATA`. Fallback hiển thị nguồn rule-based và giữ điều kiện eligibility.

What-if tái dùng phép tính exact về số giờ. PM lưu ACCEPT hoặc REJECT, sau đó có thể xác nhận Apply trong lịch sử quyết định. Assignment vẫn là thao tác riêng. Score chỉ có vai trò dự đoán Task trong bộ dữ liệu synthetic. Risk tiếp tục lấy snapshot và phục vụ đánh giá lại qua workflow hiện hành.

## Triển khai demo và phục hồi

Mặc định tắt. Runner xác minh loopback, port, datadir, MariaDB, ledger và seed 012 trước migration. Migration giữ data 012, xác lập FK Task, unique index theo Project–Task–Week cho Allocation AI và journal append-only theo Task revision. Backend kiểm nhận dạng MariaDB và ledger khi khởi động với closed-loop bật. Khi có dữ liệu 013, giữ schema để hỗ trợ replay và chính sách phục hồi. Diễn tập down chỉ áp dụng khi dữ liệu 013 rỗng và các writer đã dừng. Nếu DDL lỗi giữa chừng, dùng backup đã xác minh để khôi phục trên schema cô lập mới. [Runbook](quickstart.md)

## Giới hạn

Set A giữ nguyên artifact khóa và ngưỡng protocol. P0 dùng snapshot của tuần hiện tại, trọn giờ Task và Skill do PM xác nhận. Journal chỉ ghi thay đổi sau khi bật. Projection giữ UNKNOWN nếu thiếu hai quan sát đã commit quanh cutoff hoặc không đủ bằng chứng liên tục của episode. Phase này chưa lập lịch quan sát cutoff. Retention, export và quyền đối với outcome thật vẫn TBD. **Real-data release NO-GO.** [ML-P0](ml-p0-results.md) · [Outcome contract](contracts/outcome-collection.md) · [Checklist Gate 3](checklists/acceptance.md)

## Inventory Final Gate 3

- Model A-forest đã khóa, Feature Set A, checksum Recommendation 18/18 và Risk 3/3.
- Bản build React/NestJS, FastAPI thật, migration additive 013 và hai runner MariaDB/Chrome.
- TaskWriter kiểm hạn session trước commit. Hồi quy 413 PASS. Nghiệm thu 16/16 AT trên synthetic demo, Q6 PASS, 45 ảnh Chrome desktop và dữ liệu đo cutoff.
- Phạm vi thử nghiệm desktop 1366×768, 1440×900 và 1920×1080. [Final Acceptance Report](final-acceptance-report.md)

## Merge và recovery đề xuất

1. Sau khi Project Owner duyệt, dùng danh sách file audit để stage tường minh, so `git diff --cached --check`, phạm vi và checksum. Mở draft PR từ `codex/013-ml-resource-recommendation` vào `main` và gắn báo cáo Final Gate 3 cùng bằng chứng tái lập đã loại credentials.
2. Review riêng DDL, Evidence v3, Task journal, artifact và cờ demo. Xác nhận lại `origin/main`, build/lint, 413 ca hồi quy, hai runner trên schema synthetic mới và digest ngay trước merge. Khi tất cả kiểm tra và review đạt, đề xuất squash merge một commit để có điểm hoàn nguyên mã rõ ràng.
3. Nếu demo gặp lỗi, dừng writer 013, tắt `RECOMMENDATION_CLOSED_LOOP_ENABLED` và tắt `RECOMMENDATION_DEMO_ENABLED` khi cần ngừng ranking. Giữ schema và bản sao lưu đã kiểm để replay hoặc điều tra dữ liệu đã commit. Chỉ chạy down 013 khi ứng dụng đã dừng ghi, guard xác nhận evidence/journal 013 rỗng và datadir/schema đúng môi trường cô lập.
4. Nếu migration dở dang hoặc đã có dữ liệu 013, lưu hiện trạng, khôi phục bản backup trước DDL vào **schema cô lập mới** và đối chiếu ledger, digest. Nếu cần hoàn nguyên mã đã merge, thực hiện qua PR riêng đã duyệt cùng kế hoạch tương thích dữ liệu. Giữ real-data release **NO-GO**.

## Kết quả pre-release audit

READY TO COMMIT, chờ Project Owner. Clean checkout Windows dùng Node 24.22.3, Python 3.12.9, FastAPI 0.166.0, Uvicorn 0.56.0, scikit-learn 1.8.0 và MariaDB 10.4.32. Cài lại dependency, tái lập 413 ca, build/lint, migration up/down/recovery trên datadir mới, Chrome desktop và checksum của cả hai bộ artifact. Candidate bao gồm artifact nghiên cứu để kiểm manifest, cùng một artifact A-forest được chọn cho runtime.

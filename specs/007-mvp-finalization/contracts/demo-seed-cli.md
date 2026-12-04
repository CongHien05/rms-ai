# Hợp đồng CLI demo 007 — thiết kế cho Gate 3

Entry point dự kiến trong `backend/` sau build và migration: `npm run seed:mvp:local -- --schema rms_ai_demo_007_<run>`. Script dùng `node --env-file=.env.demo dist/database/seed-mvp-demo.js`. Dấu `<run>` là placeholder cần thay bằng tên chữ thường/số/gạch dưới, thí dụ `rms_ai_demo_007_rehearsal1`.

## Đầu vào

- Một option bắt buộc `--schema`. Khớp bộ ký tự, `DB_DATABASE` và database của connection thật theo [mô hình](../data-model.md). File `.env.demo` nằm ngoài Git.
- Dùng `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` hiện có. Demo loopback, tài khoản chỉ có quyền schema đã chuẩn bị. Tên schema không tự suy ra từ tài khoản hoặc file khác.
- Password cấp ngoài Git qua `DEMO_PM_PASSWORD`, `DEMO_OTHER_PM_PASSWORD`, `DEMO_HR_PASSWORD`, `DEMO_DEV_PASSWORD`. Email fixture dùng miền `demo.rms-ai.invalid`: `pm`, `pm-other`, `hr`, `dev`. Không truyền password qua argv. Không hỗ trợ reset password bằng seed.
- Lấy ngày diễn tập từ đồng hồ ứng dụng theo giờ Việt Nam. Thử ngày khác bằng schema khác và đồng hồ test thích hợp. Risk runtime luôn tự lấy cutoff theo contract 004.

## Đầu ra và lỗi

| Tình huống | Exit và trạng thái | Hiệu ứng |
| --- | --- | --- |
| Schema riêng đã migrate, fixture chưa có | 0, `created` | Transaction ghi một bộ đầu vào demo, in schema/D/tuần và counts. |
| Lặp cùng schema và D, input fixture khớp | 0, `unchanged` | Giữ ID/count/hash, kể cả sau khi có Decision/Apply. Không duy trì lại password bằng seed. |
| Sai đích, thiếu config, fixture trùng/xung đột hoặc khác D | khác 0, lý do hữu ích | Fail trước ghi hoặc rollback toàn lô. Hướng dẫn chọn schema demo mới nếu cần khởi tạo lại. |
| Lỗi database/migration chưa đủ | khác 0 | Không có trạng thái thành công. Không in credential hay token. |

Apply, What-if hoặc Risk không được gọi từ CLI seed để tạo kết quả lưu sẵn. Kiểm 001–006 qua API hiện hành. [Auth](../../002-auth-rbac/contracts/auth-rbac-api.md) · [Risk](../../004-ai-risk-prediction-enhancement/contracts/risk-assessment-api.md) · [Optimization](../../005-resource-allocation-optimization/contracts/resource-optimization-api.md) · [What-if](../../001-what-if-simulation/contracts/what-if-api.md) · [PM Decision](../../003-pm-decision-workflow/contracts/pm-decision-api.md) · [Apply](../../006-apply-allocation/contracts/apply-allocation-api.md).

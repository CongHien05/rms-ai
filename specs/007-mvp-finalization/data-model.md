# Mô hình fixture và bất biến dữ liệu 007

Các cấu trúc dưới đây thuộc công cụ seed. Bảng và quan hệ sử dụng entity và migration đã có. [Khai báo 12 entity và 8 migration](../../backend/src/database/database.config.ts) · [CLI](contracts/demo-seed-cli.md).

| Trường | Ràng buộc và ý nghĩa |
| --- | --- |
| `DemoSeedInput.targetSchema` | Bắt buộc, danh sách ký tự theo `^rms_ai_demo_007_[a-z0-9_]{1,32}$`. Khớp `DB_DATABASE` và `SELECT DATABASE()` từ connection ghi. Chỉ loopback trên instance dev/demo, bằng DB account giới hạn đúng schema. |
| `DemoSeedInput.assessmentDate` | D dạng `YYYY-MM-DD`, ngày hợp lệ theo `Asia/Ho_Chi_Minh`, lấy một lần ở đầu lượt. Test truyền đồng hồ kiểm ranh giới. CLI mặc định theo ngày thật, không ép ngày đánh giá của Risk runtime. |
| `DemoSeedInput.credentials` | Bốn role/account demo từ biến môi trường local, hợp lệ theo chính sách password 002. Hash qua `PasswordHasher`; bí mật không in ra. DEV liên kết đúng một Employee đã xác minh, PM/HR không liên kết Employee. |
| `DemoProject.kind` | Fixture `happy`, `missing-deadline`, `empty-window`, `foreign`. Ba Project đầu thuộc PM chính. `foreign` thuộc PM đối chứng. Định danh ổn định trong schema/ngày và không đụng đối tượng ngoài fixture. |
| `DemoProject.tasks` | Happy có một Task BLOCKED D+7 và ít nhất một dòng DONE hoặc ở ngoài cửa sổ. Missing có Task mở `dueDate=null`. Empty chỉ có Task DONE hoặc Task mở ngoài D+1…D+7 (thí dụ D+8). Mọi Task thuộc Sprint của đúng Project. |
| `DemoEmployee.availability` | Nhân sự demo có hai Skill hợp lệ, 20 giờ cho tuần bắt đầu thứ Hai chứa D (giờ Việt Nam). Có người thiếu availability để HR đối chiếu. Nhu cầu PM nhập 2 và 3 giờ cho hai Skill trong demo, không seed kết quả. |
| `DemoSeedResult.status` | Chỉ `created` hoặc `unchanged` khi thành công. Cùng ngày/schema/fixture giữ ID, password hash và dữ liệu hiện có. Schema chứa fixture khác ngày hoặc fixture đầu vào đã bị sửa trả lỗi xung đột, không ghi. |
| `DemoSeedResult.summary` | Schema, D, weekStart, số bản ghi fixture và ID công khai dùng local khi cần đối chiếu. Thông tin đăng nhập nhạy cảm, hashes và token nằm ngoài output. |

Seed chỉ ghi `user_accounts`, `employees`, `skills`, `employee_skills`, `projects`, `sprints` và `tasks`. Availability dùng cột hiện có của Employee. User Account/PM owner dùng FK hiện có. Các bảng AuthSession, PM Decision, Decision Availability Evidence, Project Allocation và Application Result do luồng app tạo. Preflight ở cùng connection với commit, validate schema/migration và fixture đầu vào. Khi fixture khớp và có kết quả demo phát sinh, no-op không sửa các bảng kết quả. Khi schema lẫn dữ liệu ngoài namespace fixture, từ chối ghi mới và giữ nguyên toàn bộ dữ liệu. Cùng lô phải tạo cả fixture hoặc rollback cả lô. Nếu hai lệnh khởi tạo cùng lúc, dùng khóa duy nhất hiện hành, đọc lại trạng thái ứng viên và giữ một bộ fixture hợp lệ.

**Đối chiếu demo.** XAI lấy artifact. What-if chỉ dùng dữ liệu snapshot. Nhu cầu 2 và 3 giờ là đầu vào. Chọn gợi ý đúng Skill Thanh toán 2 giờ trước ACCEPT. Đối chiếu giờ còn lại bằng 20 trừ lượng Apply thật. PM REJECT có thể tạo một Decision và ca Apply thử với REJECT có thể ghi Application Result FAILED theo 006. Số dòng Allocation khi đó vẫn không tăng.

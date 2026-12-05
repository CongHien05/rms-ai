# Kế hoạch triển khai 008

1. Đối chiếu baseline và hồ sơ 001–007. Chạy Chrome với fixture 007 trên instance MariaDB cô lập để lưu BEFORE.
2. Dùng CSS variables, font hệ thống hỗ trợ tiếng Việt và một bộ icon nét viền nội bộ. Sidebar navy, header trắng, danh sách/bảng ngắn gọn, focus nổi bật. Dùng bố cục concept với dữ liệu và điều hướng thật.
3. Một workspace React theo Project ID. Ẩn panel khi đổi tab, giữ các component nghiệp vụ đã mở. Chuyển What-if tới panel riêng với cùng vòng đời component, giữ AbortController, snapshot và điều kiện vô hiệu hóa hiện có. Mở lịch sử theo nhu cầu, refresh khi có thao tác đã xác nhận.
4. Giữ URL Project hiện hành. Back/forward giữa Project và danh sách theo 007. Điều hướng tab bằng bàn phím và shortcut trong workspace.
5. Kiểm 317 ca gốc, regression 008, build/lint, SHA-256; chạy Chrome đầy đủ qua Vite, NestJS, FastAPI và schema demo riêng. Chụp ảnh theo cặp, kiểm viewport, đối chiếu lịch sử/quỹ với API và SQL.

[Đặc tả](spec.md) · [Tác vụ](tasks.md) · [Checklist](checklists/acceptance.md) · [Runbook môi trường](../007-mvp-finalization/quickstart.md).

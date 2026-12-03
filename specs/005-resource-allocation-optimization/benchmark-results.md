# Kết quả benchmark Resource Allocation Optimization 005

## Phạm vi và môi trường

Đo trên Windows 10.0.19045, Node v24.14.1, ICU 78.2, Intel Core i7-10510U
(8 luồng), 21,21 GB RAM. Mỗi cấu hình dùng một lượt solver tại một thời
điểm, 10 warm-up và 50 lượt đo, nearest-rank. Số đo worker bao gồm khởi tạo,
clone payload, chạy thuật toán, kiểm chứng và thoát worker. Fixture được
sinh theo [benchmark](benchmark.md), SHA-256 của chuỗi snapshot tải
`bd60688731ea80214cb06caf93a4f00f495fb9e5f378fc6e1015a8b33b34ec24`.

## Solver

| Employee | Skill | Cạnh | p50 ms | p95 ms | Max ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 1 | 1 | 87.49 | 103.93 | 147.26 |
| 5 | 1 | 5 | 87.63 | 98.13 | 99.9 |
| 50 | 5 | 54 | 89.78 | 97.03 | 100.59 |
| 50 | 5 | 250 | 112.22 | 154.53 | 183.07 |
| 100 | 20 | 391 | 103 | 115.03 | 132.5 |
| 100 | 20 | 2000 | 88.76 | 134.17 | 197.17 |
| 500 | 20 | 1992 | 91.18 | 96.07 | 96.56 |
| 500 | 20 | 10000 | 125.38 | 155.88 | 163.57 |
| 500 | 30 | 3062 | 86.35 | 92.21 | 96.13 |
| 500 | 30 | 15000 | 121.86 | 129.55 | 155.75 |

Tất cả cấu hình đo riêng đạt p95 ≤500 ms. Lượt kiểm lại cuối có p95 cao
nhất 101,91 ms ở 500 Employee, 30 Skill và 15.000 cạnh. p50/max là
92,69/116,79 ms. B02 đạt **10 giờ** so với **8 giờ** của mỗi baseline,
tăng **25% trên riêng fixture B02**. B01–B03 và 64 ca ngẫu nhiên khớp oracle,
gồm vector đồng hạng. Không có vi phạm ràng buộc trong các ca kiểm. Các
cấu hình tải có tổng giờ đáp ứng ≥ hai baseline.

Trong lượt đo chồng với tiến trình Chrome/MariaDB ở tác vụ nghiệm thu,
hai cấu hình 500 Employee có p95 **563,96 ms** (20 Skill, 10.000 cạnh) và
**510,84 ms** (30 Skill, 3.062 cạnh). Lượt đo lại dùng cùng fixture và ngưỡng,
chạy cô lập đúng phương pháp đã duyệt. Chưa benchmark production. Hai
lượt vượt ngưỡng khi đo chồng tải được giữ lại để phản ánh độ nhạy với tải
đồng thời trong môi trường kiểm thử.

## API end-to-end

Lượt clone MariaDB 10.4.32 với 500 Employee, 30 Skill và 15.000 cạnh, 10 warm-up
và 50 mẫu. Bao gồm Auth, ownership, đọc snapshot, worker và đọc response.
Lượt riêng không Chrome đạt p50/p95/max **229,52 / 288,83 / 309,08 ms**.
Lượt chạy kèm kịch bản Chrome đạt **312,65 / 586,07 / 747,79 ms**.
Lượt build/kiểm thử đạt **187,44 / 214,10 / 233,87 ms**. Lượt nghiệm thu
đo độc lập trước khi mở Chrome đạt **167,84 / 186,77 / 193,17 ms**. Lượt kiểm lại cuối đạt **151,82 / 195,83 / 198,40 ms**.
Các lượt đều dưới ngưỡng p95 1.500 ms. Runtime chuyển worker thành CPU-bound
để kiểm hai worker cùng bão hòa, timeout, exit, endpoint health đáp ứng
và yêu cầu tối ưu sau đó thành công.

Final Review giữ bằng chứng solver vì solver, worker, API và fixture không
đổi. Kịch bản clone chạy lại sau sửa UI đối chiếu Apply với cùng cấu hình,
đạt p50/p95/max **143,10 / 160,74 / 164,99 ms**.

```powershell
Set-Location backend
npm run build
node test/runtime/resource-optimization-benchmark.mjs
node --env-file=../.local/pm-allocation006/.env.clone test/runtime/resource-optimization.mariadb.mjs
```

Kết quả thô lượt cuối lưu tại `.local/pm-optimization005/runtime-and-benchmark.json`.
Xem [cách chuẩn bị clone và Chrome](quickstart.md).

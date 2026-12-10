# RMS-AI 013 — Kết quả ML Proof of Concept

**Kết luận** · ML RESEARCH GO WITH CONDITIONS.

**Nhãn** · PROPOSED DEMO — SYNTHETIC DATA. Set B và các mô hình bổ sung feature mang nhãn RESEARCH ONLY — RUNTIME FEATURES NOT AVAILABLE.

**Baseline** · `4cd3f96fd330935644e86a08b264a7a5288b26db` · **Protocol SHA-256** · `6c03a2b68ac235e4a75e6dee707bf0f3954fb1d1d2c6b9cd4316b476597717e0`.

## Dataset và kiểm soát leakage

Seed `130305`, dataset `rms013-synthetic-timeline-v1`. Generator lưu một episode cho người đã được giao trong mô phỏng. Các ứng viên bị loại hoặc không được chọn không được gán outcome. Progress theo ngày dùng pace và độ khó latent, ngân sách thời gian, gián đoạn và sự kiện reopen. Feature snapshot chốt trước giao. Label lấy trạng thái tại deadline gốc. Application database không chứa dataset nghiên cứu.

| Split | Episode | Chín P/N | Project | Employee đã thấy ở split trước | Ngày dự đoán đầu | Cutoff cuối |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| train | 4162 | 2235 / 1688 | 220 | 0 | 2025-01-06 | 2025-02-16 |
| tune | 1061 | 603 / 402 | 55 | 232 | 2025-03-31 | 2025-05-11 |
| calibration | 1044 | 594 / 388 | 55 | 236 | 2025-06-23 | 2025-08-03 |
| selection | 1040 | 542 / 432 | 55 | 232 | 2025-09-15 | 2025-10-26 |
| holdout | 1549 | 818 / 645 | 80 | 240 | 2025-12-08 | 2026-01-18 |
| cold | 1211 | 711 / 410 | 65 | 0 | 2026-03-02 | 2026-03-08 |
| stress | 1529 | 739 / 685 | 80 | 0 | 2026-05-25 | 2026-07-05 |

Project/Task/episode không trùng giữa các tập. Audit kiểm toàn bộ cutoff lịch sử có trước snapshot, chronology và Employee cold/stress tách riêng. Employee đã biết có thể lặp giữa các tập chính. Bootstrap theo Project chưa mô hình hóa đầy đủ phụ thuộc theo Employee. Cohort cold có ngày bắt đầu cố định và phân phối khác holdout; metric cold không cô lập riêng ảnh hưởng của thiếu lịch sử.

## Model comparison

Các hàng dưới dùng cùng episode chín trong mỗi split. AP là Average Precision. Confusion matrix theo thứ tự TN, FP, FN, TP. Latency là warm p95 tại batch 100; size tính theo bundle JSON nén.

| Model | Split | P/N | Accuracy | Precision | Recall | F1 | AUROC | AP | Brier | ECE | Log loss | TN/FP/FN/TP | p95 ms | Byte |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| A-dummy | holdout | 818/645 | 0.5591 | 0.5591 | 1.0000 | 0.7172 | 0.5000 | 0.5591 | 0.2466 | 0.0364 | 0.6864 | 0/645/0/818 | 0.49 | 326 |
| A-dummy | cold | 711/410 | 0.6343 | 0.6343 | 1.0000 | 0.7762 | 0.5000 | 0.6343 | 0.2361 | 0.0720 | 0.6653 | 0/410/0/711 | 0.49 | 326 |
| A-dummy | stress | 739/685 | 0.5190 | 0.5190 | 1.0000 | 0.6833 | 0.5000 | 0.5190 | 0.2522 | 0.0508 | 0.6976 | 0/685/0/739 | 0.49 | 326 |
| A-logistic | holdout | 818/645 | 0.7929 | 0.8562 | 0.7567 | 0.8034 | 0.8758 | 0.8862 | 0.1405 | 0.0405 | 0.4432 | 541/104/199/619 | 1.29 | 527 |
| A-logistic | cold | 711/410 | 0.8002 | 0.8651 | 0.8115 | 0.8374 | 0.8679 | 0.8955 | 0.1326 | 0.0670 | 0.4381 | 320/90/134/577 | 1.29 | 527 |
| A-logistic | stress | 739/685 | 0.7591 | 0.7973 | 0.7185 | 0.7559 | 0.8445 | 0.8382 | 0.1609 | 0.0302 | 0.4956 | 550/135/208/531 | 1.29 | 527 |
| A-tree | holdout | 818/645 | 0.7997 | 0.7940 | 0.8667 | 0.8288 | 0.8762 | 0.8854 | 0.1410 | 0.0300 | 0.4774 | 461/184/109/709 | 1.97 | 1700 |
| A-tree | cold | 711/410 | 0.8180 | 0.8340 | 0.8903 | 0.8612 | 0.8767 | 0.9018 | 0.1288 | 0.0479 | 0.4096 | 284/126/78/633 | 1.97 | 1700 |
| A-tree | stress | 739/685 | 0.7500 | 0.7174 | 0.8552 | 0.7802 | 0.8419 | 0.8405 | 0.1665 | 0.0593 | 0.5221 | 436/249/107/632 | 1.97 | 1700 |
| A-forest | holdout | 818/645 | 0.8011 | 0.8427 | 0.7922 | 0.8166 | 0.8912 | 0.9094 | 0.1329 | 0.0296 | 0.4116 | 524/121/170/648 | 31.45 | 84784 |
| A-forest | cold | 711/410 | 0.8314 | 0.8838 | 0.8453 | 0.8641 | 0.9058 | 0.9350 | 0.1156 | 0.0372 | 0.3699 | 331/79/110/601 | 31.45 | 84784 |
| A-forest | stress | 739/685 | 0.7626 | 0.7852 | 0.7470 | 0.7656 | 0.8596 | 0.8669 | 0.1545 | 0.0398 | 0.4663 | 534/151/187/552 | 31.45 | 84784 |
| B-dummy | holdout | 818/645 | 0.5591 | 0.5591 | 1.0000 | 0.7172 | 0.5000 | 0.5591 | 0.2466 | 0.0364 | 0.6864 | 0/645/0/818 | 1.28 | 439 |
| B-dummy | cold | 711/410 | 0.6343 | 0.6343 | 1.0000 | 0.7762 | 0.5000 | 0.6343 | 0.2361 | 0.0720 | 0.6653 | 0/410/0/711 | 1.28 | 439 |
| B-dummy | stress | 739/685 | 0.5190 | 0.5190 | 1.0000 | 0.6833 | 0.5000 | 0.5190 | 0.2522 | 0.0508 | 0.6976 | 0/685/0/739 | 1.28 | 439 |
| B-logistic | holdout | 818/645 | 0.8182 | 0.8325 | 0.8447 | 0.8386 | 0.8887 | 0.8970 | 0.1330 | 0.0453 | 0.4250 | 506/139/127/691 | 2.17 | 878 |
| B-logistic | cold | 711/410 | 0.8216 | 0.8719 | 0.8425 | 0.8569 | 0.8758 | 0.9004 | 0.1293 | 0.0741 | 0.4266 | 322/88/112/599 | 2.17 | 878 |
| B-logistic | stress | 739/685 | 0.7753 | 0.7739 | 0.8011 | 0.7872 | 0.8546 | 0.8454 | 0.1561 | 0.0414 | 0.4844 | 512/173/147/592 | 2.17 | 878 |
| B-tree | holdout | 818/645 | 0.7970 | 0.7847 | 0.8778 | 0.8286 | 0.8628 | 0.8566 | 0.1458 | 0.0298 | 0.4510 | 448/197/100/718 | 2.45 | 897 |
| B-tree | cold | 711/410 | 0.8055 | 0.8047 | 0.9156 | 0.8566 | 0.8686 | 0.8850 | 0.1279 | 0.0178 | 0.4085 | 252/158/60/651 | 2.45 | 897 |
| B-tree | stress | 739/685 | 0.7367 | 0.6912 | 0.8904 | 0.7782 | 0.8273 | 0.7987 | 0.1740 | 0.0750 | 0.5233 | 391/294/81/658 | 2.45 | 897 |
| B-forest | holdout | 818/645 | 0.8120 | 0.8275 | 0.8386 | 0.8330 | 0.8985 | 0.9161 | 0.1296 | 0.0369 | 0.4041 | 502/143/132/686 | 36.12 | 133631 |
| B-forest | cold | 711/410 | 0.8492 | 0.8604 | 0.9100 | 0.8845 | 0.9119 | 0.9382 | 0.1103 | 0.0311 | 0.3552 | 305/105/64/647 | 36.12 | 133631 |
| B-forest | stress | 739/685 | 0.7746 | 0.7561 | 0.8349 | 0.7936 | 0.8629 | 0.8643 | 0.1595 | 0.0825 | 0.4891 | 486/199/122/617 | 36.12 | 133631 |
| A+expertise-logistic | holdout | 818/645 | 0.8038 | 0.8612 | 0.7738 | 0.8152 | 0.8830 | 0.8914 | 0.1358 | 0.0453 | 0.4312 | 543/102/185/633 | 1.55 | 743 |
| A+expertise-logistic | cold | 711/410 | 0.8243 | 0.8735 | 0.8453 | 0.8592 | 0.8772 | 0.9014 | 0.1264 | 0.0665 | 0.4243 | 323/87/110/601 | 1.55 | 743 |
| A+expertise-logistic | stress | 739/685 | 0.7781 | 0.8043 | 0.7564 | 0.7796 | 0.8539 | 0.8440 | 0.1562 | 0.0390 | 0.4853 | 549/136/180/559 | 1.55 | 743 |
| A+history-logistic | holdout | 818/645 | 0.8072 | 0.8245 | 0.8325 | 0.8285 | 0.8832 | 0.8938 | 0.1371 | 0.0464 | 0.4353 | 500/145/137/681 | 1.50 | 715 |
| A+history-logistic | cold | 711/410 | 0.7895 | 0.8604 | 0.7975 | 0.8277 | 0.8668 | 0.8949 | 0.1366 | 0.0745 | 0.4424 | 318/92/144/567 | 1.50 | 715 |
| A+history-logistic | stress | 739/685 | 0.7647 | 0.7730 | 0.7740 | 0.7735 | 0.8466 | 0.8413 | 0.1604 | 0.0369 | 0.4931 | 517/168/167/572 | 1.50 | 715 |

Validation khóa hai ứng viên Forest trước khi mở final. A có Brier selection 0.1200; B có 0.1169. A dùng threshold 0.60, B dùng 0.60. A giữ xác suất thô sau khi sigmoid calibration không cải thiện đủ trên selection; B dùng sigmoid fit từ calibration cohort riêng.

## Ablation và hạn chế của feature chuyên môn

| Logistic feature set | Selection Brier | Holdout Brier | Holdout AUROC | Stress Brier |
| --- | ---: | ---: | ---: | ---: |
| A-logistic | 0.1304 | 0.1405 | 0.8758 | 0.1609 |
| A+expertise-logistic | 0.1269 | 0.1358 | 0.8830 | 0.1562 |
| A+history-logistic | 0.1281 | 0.1371 | 0.8832 | 0.1604 |
| B-logistic | 0.1252 | 0.1330 | 0.8887 | 0.1561 |

B-forest cải thiện Brier tuyệt đối 0.0033 trên holdout nhưng Brier stress cao hơn A (0.1595 so với 0.1545). Khác biệt A–B là quan sát mô tả, chưa có kiểm định cặp riêng. Chỉ Set A dùng feature có nguồn runtime đã audit.

| Feature | ∆ Brier khi hoán vị, A-forest | ∆ Brier khi hoán vị, B-forest |
| --- | ---: | ---: |
| estimatedHours | 0.0746 | 0.0781 |
| daysUntilDeadline | 0.1580 | 0.1785 |
| remainingHours | 0.0043 | 0.0029 |
| workloadRatio | 0.0075 | 0.0083 |
| activeTaskCount | 0.0119 | 0.0121 |
| skillProficiency | — | 0.0054 |
| relevantExperience | — | 0.0004 |
| historicalOnTimeRate | — | 0.0043 |
| historicalTaskCount | — | -0.0005 |

Hoán vị năm lần trên selection. Bỏ các dòng làm hỏng quan hệ estimate/remaining hoặc history denominator và đối chiếu với chính tập dòng hợp lệ. ∆ Brier chỉ mô tả độ nhạy của model ở phân phối này.

## Calibration và cổng nghiên cứu

| Bin A-forest holdout | n | Xác suất trung bình | Tỷ lệ DONE đúng hạn |
| --- | ---: | ---: | ---: |
| 1 | 147 | 0.0368 | 0.0136 |
| 2 | 147 | 0.1287 | 0.1020 |
| 3 | 147 | 0.2863 | 0.2653 |
| 4 | 146 | 0.4533 | 0.4041 |
| 5 | 146 | 0.5720 | 0.4795 |
| 6 | 146 | 0.6915 | 0.7192 |
| 7 | 146 | 0.7951 | 0.8219 |
| 8 | 146 | 0.8647 | 0.8699 |
| 9 | 146 | 0.9290 | 0.9384 |
| 10 | 146 | 0.9718 | 0.9863 |

- **Q1 PASS.** CI 95% theo Project cho ∆ Brier so Dummy [0.1044, 0.1235], AUROC [0.8756, 0.9062]. Dùng 1000 mẫu bootstrap hợp lệ và 80 Project.
- **Q2 PASS.** ECE 0.0296 với 10 bin, Brier 0.1329.
- **Q3 PASS.** Cold AUROC 0.9058, Brier 0.1156; stress AUROC 0.8596, Brier 0.1545. Mỗi lát có trên 100 cho mỗi lớp.
- **Q4 PASS.** A warm p95 1/32/100 = 0.20 / 8.65 / 31.45 ms; cold load 27.40 ms; bundle 84784 byte.
- **Q5 PASS.** Dataset replay khớp. Refit A cùng config khớp digest. Sai số parity lớn nhất trên cả batch golden của các model là 4.441e-16. XAI closure lớn nhất 1.110e-16.
- **Q6 isolated PASS.** Bảy kịch bản mô phỏng đạt, test mới và Risk đạt. Q6 application acceptance vẫn mở.

Ngưỡng và phương pháp chính xác nằm trong [protocol đã khóa](ml-p0-protocol.md).

## Inference thật và giải thích

| DEV synthetic | Estimate | Ngày đến hạn | Remaining | Workload | Active Task | P(DONE đúng hạn) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| DEV-Alpha | 12 | 3 | 26 | 0.35 | 7 | 0.8523 |
| DEV-Beta | 12 | 3 | 20 | 0.166667 | 1 | 0.9614 |
| DEV-Gamma-cold | 12 | 3 | 16 | 0.5 | 3 | 0.8724 |

Các DEV được xếp hạng đều có Skill phù hợp và đủ quỹ. Thứ tự rule-based trong fixture theo quỹ giờ là DEV-Alpha → DEV-Beta → DEV-Gamma-cold. Thứ tự từ model là DEV-Beta → DEV-Gamma-cold → DEV-Alpha. Với ca này, cả ba người cùng hỗ trợ đủ 12 giờ, nên thứ tự theo tên khi hòa trong Recommendation hiện hành cũng là Alpha, Beta, Gamma. Thay đổi thứ tự cho thấy model ảnh hưởng ranking. Dataset chỉ quan sát outcome của người được giao, nên chưa có bằng chứng NDCG/Top-K của toàn pool.

| Perturbation từ DEV-Beta | Điểm mới | ∆ xác suất |
| --- | ---: | ---: |
| activeTaskCount | 0.8385 | -0.1229 |
| daysUntilDeadline | 0.9638 | +0.0024 |
| estimatedHours | 0.8746 | -0.0868 |
| remainingHours | 0.9747 | +0.0133 |
| workloadRatio | 0.9343 | -0.0270 |

Ca remaining thay declaration và allocated theo cùng tỷ lệ. Ca workload giữ remaining bằng cách đổi declaration/allocated. Ứng viên thiếu Skill, thiếu giờ trọn Task, inactive hoặc có Allocation cùng Project–Week đều bị loại trước inference.
Hai vector giống nhau cho cùng xác suất 0.8523. Nhân sự cold-start có count 0 và rate null; model B nghiên cứu vẫn xử lý vector đó. Ca artifact thiếu, sai checksum hoặc sai schema đều phát sinh lỗi.

Ví dụ XAI A-forest cho DEV-Alpha có raw base 0.570540 và raw probability 0.852262. Đóng góp theo đường đi trung bình:

| Feature | ∆ raw probability |
| --- | ---: |
| activeTaskCount | -0.121946 |
| daysUntilDeadline | +0.201602 |
| estimatedHours | +0.113733 |
| remainingHours | +0.050252 |
| workloadRatio | +0.038080 |

Logistic Regression nêu đóng góp signed logit; Decision Tree giữ nhánh và ngưỡng thực; Forest cộng chênh xác suất node. Với B-forest đã calibration, raw explanation không được cộng trực tiếp vào xác suất đã hiệu chỉnh.

## Tái lập, lưu trữ và nghiệm thu

- Python 3.12.9, scikit-learn 1.8.0, NumPy 2.5.5. Intel Core i7-10510U @ 1.80 GHz, 8 logical CPUs, Windows 10 build 19045, one inference client. Benchmark 200 lượt mỗi batch 1/32/100 sau warmup, gồm validation, scoring và XAI; chưa gồm HTTP.
- Sinh dataset 2.774s, lượt kiểm tái lập 2.660s; training gồm tuning/selection, export/parity và refit kiểm digest 2.447s; evaluation gồm benchmark, demo, importance và final 35.881s.
- Có 10 bundle model và 9 file bằng chứng/hash, tổng 291231 byte. Model đề xuất `rms013-mlp0-v1-A-forest`, config {'max_depth': 9, 'min_samples_leaf': 12, 'n_estimators': 48}, SHA-256 `3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0`.
- Dataset JSONL lưu độc lập tại `.local/mlp0/v1-dataset/`; replay tại `.local/mlp0/v1-dataset-replay/`. Manifest, protocol, fitted parameters, metrics, timing và demonstration nằm trong thư mục artifact nghiên cứu.
- Test Python 30 PASS, 0 FAIL, 0 SKIP. Gồm 15 test ML mới và 15 test Risk hiện hành. Risk SHA-256 3/3 khớp. 368 test nền là bằng chứng lịch sử trên SHA source tương đương; lượt này chỉ chạy lại lớp Python. Không có MariaDB hoặc Browser acceptance.

Các lệnh đã chạy từ thư mục `ai-service/`. Khi tái lập, dùng output mới. `final-read.lock` của lượt này chặn mở final lần nữa vào cùng thư mục.

```powershell
.\.venv\Scripts\python.exe -B -m recommendation.synthetic --out ../.local/mlp0/v1-dataset
.\.venv\Scripts\python.exe -B -m recommendation.synthetic --out ../.local/mlp0/v1-dataset-replay
$env:OMP_NUM_THREADS='1'; $env:OPENBLAS_NUM_THREADS='1'; $env:MKL_NUM_THREADS='1'
.\.venv\Scripts\python.exe -B -m recommendation.train --dataset ../.local/mlp0/v1-dataset --out artifacts/recommendation/rms013-mlp0-v1
.\.venv\Scripts\python.exe -B -m recommendation.evaluate --dataset ../.local/mlp0/v1-dataset --replay ../.local/mlp0/v1-dataset-replay --out artifacts/recommendation/rms013-mlp0-v1 --hardware 'Intel Core i7-10510U @ 1.80 GHz, 8 logical CPUs, Windows 10 build 19045, one inference client'
$root='artifacts/recommendation/rms013-mlp0-v1'
$t=Get-Content -Raw -Encoding utf8 "$root/training.json" | ConvertFrom-Json
$selected=$t.models.PSObject.Properties[$t.selectedA].Value
.\.venv\Scripts\python.exe -B -m recommendation.predict --artifact "$root/$($selected.file)" --sha256 $selected.sha256 --input "$root/inference-example.json"
.\.venv\Scripts\python.exe -B -m unittest discover -v
```

## Phạm vi còn chờ review

T005–T007 và T023 đã có bằng chứng riêng. Thiết kế evidence v3, thứ tự khóa lúc Apply, rollback khi còn Decision v3, migration/journal, Shadow hoặc production outcome logging, retention, quyền export, ngưỡng release và tích hợp đều cần quyết định riêng. Kết quả chỉ có giá trị ở simulator đã mô tả; không đủ căn cứ đánh giá nhân sự thật.

[Quyết định](decisions.md) · [Spec Kit Analyze](analyze.md) · [Artifact manifest](../../ai-service/artifacts/recommendation/rms013-mlp0-v1/SHA256SUMS.txt) · [Metrics đầy đủ](../../ai-service/artifacts/recommendation/rms013-mlp0-v1/metrics.json) · [Inference demo](../../ai-service/artifacts/recommendation/rms013-mlp0-v1/demonstrations.json) · [Dataset manifest](../../ai-service/artifacts/recommendation/rms013-mlp0-v1/dataset-manifest.json)

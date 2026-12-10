# Checklist review yêu cầu và thiết kế — ML Resource Recommendation

**Mục đích** · Review khả năng triển khai và tính nhất quán của yêu cầu Gate 2.
**Ngày tạo** · 2026-12-10
**Feature** · [Đặc tả](../spec.md) · [Kế hoạch](../plan.md)
**Chủ sở hữu đánh dấu** · Technical Lead. Đây là checklist chất lượng được tạo theo `speckit-checklist`; trạng thái triển khai ghi tại [Acceptance](acceptance.md).

## Phạm vi và tính nhất quán

- [ ] CHK001 · D013-05 có giới hạn rõ TODO chưa giao, tuần hiện tại, DEV active, Skill và đủ giờ exact? [Coverage, Spec AC-013-03/14]
- [ ] CHK002 · Capacity, Allocation, estimate, giờ làm thực tế và eligibility được định nghĩa riêng và nhất quán qua các tài liệu? [Consistency, Plan Capacity]
- [ ] CHK003 · Yêu cầu nêu phạm vi guard v3 rõ ràng và giữ hành vi cũ cho v1/v2 cùng ca hỗ trợ một phần? [Consistency, AC-013-04/12/21]
- [ ] CHK004 · Tài liệu định nghĩa rõ trường hợp stale revision, rollover, replay và cùng Project–Week tưởng như còn đủ giờ? [Coverage, AC-013-09/12/14]
- [ ] CHK005 · Phân quyền PM owner/Task, quyền phân tích journal và cổng mở dữ liệu thật có ranh giới kiểm được? [Security, AC-013-02/23]

## Dữ liệu, model và XAI

- [ ] CHK006 · Feature bắt buộc, loại trừ, biến đổi, observation timestamp và schema parity đều có nguồn? [Completeness, Research R01]
- [ ] CHK007 · Phân biệt cold-start, unknown, zero, pending và censored đủ rõ để chuẩn bị test? [Clarity, AC-013-07/18/19]
- [ ] CHK008 · Protocol sắp xếp train/validation/test, chống leakage, độ lệch selection và ca model NO-GO có tiêu chí đo rõ? [Measurability, Research Q1–Q6]
- [ ] CHK009 · Xác suất, nguồn synthetic và explanation liên hệ đúng estimator; giải thích của fallback được định nghĩa riêng? [Consistency, AC-013-05/06/08]
- [ ] CHK010 · Thiết kế ghi event cùng Task transaction, đầy đủ no-op, retry, commit không rõ, migration và rollback? [Recovery, AC-013-17]

## Hợp đồng và điều kiện phát hành

- [ ] CHK011 · Các trạng thái no candidate, batch limit, partial model, unscored và request timeout có hành vi rõ? [Exception, API nghiệp vụ]
- [ ] CHK012 · Ranh giới inference chỉ đọc và authority PM đối với What-if, Decision, Apply, Assign có tiêu chí quan sát được? [Coverage, AC-013-10/11/15/16]
- [ ] CHK013 · Có tiêu chí riêng về tính toàn vẹn Risk, dữ liệu cũ, tương thích và hoàn nguyên triển khai? [Coverage, AC-013-20/21]
- [ ] CHK014 · Các thông số đề xuất và TBD có người duyệt và thời điểm cần đóng, gồm release gates và retention? [Dependency, AC-013-22/23]
- [ ] CHK015 · Yêu cầu UX về invalidation, lý do loại, source badge, keyboard/mobile và hồi phục khi stale đủ rõ để kiểm? [Coverage, Plan Frontend]

## Ghi chú

Marker do reviewer sở hữu. Mỗi mục kiểm chất lượng văn bản. Không dùng checklist này thay cho acceptance của ứng dụng.

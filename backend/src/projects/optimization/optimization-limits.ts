import { HttpException } from '@nestjs/common';

export const optimizationLimits = {
  payloadBytes: 32 * 1024, demands: 30, employees: 500, edges: 15_000,
  workers: 2, timeoutMs: 2000,
} as const;

const errors = {
  OPTIMIZATION_LIMIT_EXCEEDED: [413, 'Yêu cầu vượt giới hạn tối ưu. Hãy giảm số nhu cầu hoặc chọn phạm vi có ít ứng viên hơn.'],
  OPTIMIZATION_BUSY: [503, 'Đang xử lý lượt tối ưu khác. Hãy thử lại hoặc mở đề xuất nhân sự.'],
  OPTIMIZATION_TIMEOUT: [503, 'Tối ưu đã hết thời gian. Hãy thử lại hoặc mở đề xuất nhân sự.'],
  OPTIMIZATION_UNAVAILABLE: [503, 'Chưa thể tính phương án từ dữ liệu hiện tại. Hãy thử lại.'],
} as const;

export function optimizationError(code: keyof typeof errors) {
  const [statusCode, message] = errors[code];
  return new HttpException({ statusCode, code, message }, statusCode);
}

import { BadRequestException, ConflictException, HttpException, NotFoundException } from '@nestjs/common';
import { TaskStatus } from './task-status.enum.js';

export const maxTaskRevision = 4_294_967_295;

export const devTransitions: Record<TaskStatus, readonly TaskStatus[]> = {
  [TaskStatus.TODO]: [TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.TODO, TaskStatus.BLOCKED, TaskStatus.DONE],
  [TaskStatus.BLOCKED]: [TaskStatus.TODO, TaskStatus.IN_PROGRESS],
  [TaskStatus.DONE]: [],
};

export function taskNotFound() {
  return new NotFoundException({ statusCode: 404, code: 'NOT_FOUND', message: 'Không tìm thấy Task.' });
}

export function taskConflict(code: string, message: string) {
  return new ConflictException({ statusCode: 409, code, message });
}

export function requireRevision(expected: number | undefined, actual: number) {
  if (expected === undefined) {
    throw new HttpException({ statusCode: 428, code: 'TASK_REVISION_REQUIRED', message: 'Hãy tải lại Task trước khi sửa.' }, 428);
  }
  if (expected !== actual) throw taskConflict('TASK_REVISION_CONFLICT', 'Task đã thay đổi. Hãy tải lại trước khi sửa.');
}

export function taskPage(query: Record<string, unknown>) {
  if (Object.keys(query).some(key => key !== 'limit' && key !== 'offset')) {
    throw new BadRequestException('Bộ lọc Task không hợp lệ.');
  }
  function integer(value: unknown, fallback: number, min: number, max: number) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d{1,10}$/.test(value) || Number(value) < min || Number(value) > max) {
      throw new BadRequestException('Phân trang Task không hợp lệ.');
    }
    return Number(value);
  }
  return { limit: integer(query.limit, 20, 1, 100), offset: integer(query.offset, 0, 0, 2_147_483_647) };
}

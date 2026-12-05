import {
  BadRequestException, ConflictException, HttpException, HttpStatus, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { forbidden, unauthenticated, type Principal } from '../auth/auth-policy.js';
import type { UserAccount } from '../auth/user-account.entity.js';
import { availabilityHorizon, getAvailabilityWeek, isEditableAvailabilityWeek, isStoredWeekStart } from './availability-week.js';
import { compareHours, decimalFromNumber, parseDecimalHours } from './decimal-hours.js';
import { maximumAvailabilityRevision, type UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { EmployeeAvailability } from './employee-availability.entity.js';
import { Employee } from './employee.entity.js';
import { RemainingAvailabilityService } from './remaining-availability.service.js';

const maximum = decimalFromNumber(168);

export function declaredHours(value: string) {
  const hours = parseDecimalHours(value);
  if (!hours || hours.coefficient < 0n || hours.exponent < -2 ||
      compareHours(hours, maximum) > 0) {
    throw new BadRequestException('Giờ khai báo phải từ 0 đến 168, tối đa hai chữ số thập phân.');
  }
  return hours;
}

function conflict(code: string, message: string, details?: object) {
  return new ConflictException({ statusCode: 409, code, message, ...details });
}

function unavailable(unconfirmed: boolean) {
  return new ServiceUnavailableException({
    statusCode: 503,
    code: unconfirmed ? 'AVAILABILITY_UNCONFIRMED' : 'AVAILABILITY_RETRYABLE',
    message: unconfirmed ? 'Chưa xác nhận được kết quả. Hãy tải lại quỹ giờ.' : 'Chưa ghi quỹ giờ. Có thể tải lại và thử lại.',
  });
}

@Injectable()
export class AvailabilityUpdateService {
  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly availability: RemainingAvailabilityService,
  ) {}

  currentWeekStart() {
    return getAvailabilityWeek().weekStart;
  }

  async update(employeeId: string, input: UpdateAvailabilityDto, principal: Principal) {
    if (principal.role !== 'HR') throw forbidden();
    const { expectedDeclaredHoursExact: expectedExact, expectedRevision, weekStart: week } = input;
    const expectedHours = expectedExact === null ? null : parseDecimalHours(expectedExact);
    if (!isStoredWeekStart(week) || (expectedExact !== null && (!expectedHours || expectedHours.coefficient < 0n))) {
      throw new BadRequestException('Tuần hoặc giá trị đối chiếu không hợp lệ.');
    }
    const hours = declaredHours(input.declaredHoursExact);
    if (expectedRevision === undefined) {
      throw new HttpException({ statusCode: HttpStatus.PRECONDITION_REQUIRED, code: 'AVAILABILITY_REVISION_REQUIRED',
        message: 'Hãy tải lại quỹ giờ để lấy phiên bản trước khi lưu.' }, HttpStatus.PRECONDITION_REQUIRED);
    }
    if ((expectedRevision === null) !== (expectedExact === null) || (expectedRevision !== null &&
        (!Number.isInteger(expectedRevision) || expectedRevision < 1 || expectedRevision > maximumAvailabilityRevision))) {
      throw new BadRequestException('Phiên bản và giá trị đối chiếu phải cùng thuộc một khai báo.');
    }
    this.requireEditableWeek(week);
    const runner = this.database.createQueryRunner('master');
    let commitStarted = false;
    try {
      await runner.connect();
      await runner.startTransaction('READ COMMITTED');
      const manager = runner.manager;
      const [account] = await manager.query(
        'SELECT role, disabledAt FROM user_accounts WHERE id = ? LOCK IN SHARE MODE', [principal.accountId],
      ) as Pick<UserAccount, 'role' | 'disabledAt'>[];
      if (!account || account.disabledAt) throw unauthenticated();
      if (account.role !== 'HR') throw forbidden();
      const employee = await manager.getRepository(Employee).findOne({
        where: { id: employeeId }, select: { id: true }, lock: { mode: 'pessimistic_write' },
      });
      this.requireEditableWeek(week);
      if (!employee) throw new NotFoundException('Không tìm thấy Employee.');
      const current = await this.availability.entryForEmployee(employee.id, week, manager);
      if (!current) throw unavailable(false);
      const { capacity, revision } = current;
      if (revision !== expectedRevision || capacity.declaredHoursExact !== expectedExact) {
        throw conflict('AVAILABILITY_STALE', 'Khai báo đã thay đổi. Hãy tải lại trước khi lưu.', { capacity, revision });
      }
      if (compareHours(hours, current.allocated) < 0) {
        throw conflict('AVAILABILITY_BELOW_ALLOCATED', 'Giờ khai báo thấp hơn tổng giờ đã phân bổ.', {
          allocatedHoursExact: capacity.allocatedHoursExact, capacity, revision,
        });
      }
      let saved = current;
      if (input.declaredHoursExact !== capacity.declaredHoursExact) {
        if (revision === maximumAvailabilityRevision) {
          throw conflict('AVAILABILITY_REVISION_EXHAUSTED', 'Đã hết phiên bản khả dụng cho khai báo này.', { capacity, revision });
        }
        const nextRevision = (revision ?? 0) + 1;
        const key = { employeeId: employee.id, weekStart: week };
        const values = { declaredHoursExact: input.declaredHoursExact, revision: nextRevision };
        const repository = manager.getRepository(EmployeeAvailability);
        if (revision === null) await repository.insert({ ...key, ...values });
        else await repository.update(key, { ...values, updatedAt: () => 'UTC_TIMESTAMP(6)' });
        const updated = await this.availability.entryForEmployee(employee.id, week, manager);
        if (updated?.revision !== nextRevision || updated.capacity.declaredHoursExact !== input.declaredHoursExact) throw unavailable(false);
        saved = updated;
      }
      this.requireEditableWeek(week);
      commitStarted = true;
      await runner.commitTransaction();
      return { employeeId: employee.id, capacity: saved.capacity, revision: saved.revision };
    } catch (error) {
      if (runner.isTransactionActive) {
        try {
          await runner.rollbackTransaction();
        } catch {
          throw unavailable(true);
        }
      }
      if (!commitStarted && error instanceof HttpException) throw error;
      throw unavailable(commitStarted);
    } finally {
      await runner.release().catch(() => undefined);
    }
  }

  private requireEditableWeek(week: string) {
    const horizon = availabilityHorizon(this.currentWeekStart());
    if (!isEditableAvailabilityWeek(week, horizon)) {
      throw conflict('AVAILABILITY_WEEK_MISMATCH', 'Tuần nằm ngoài cửa sổ khai báo. Hãy tải lại.', horizon);
    }
  }
}

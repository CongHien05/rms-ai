import {
  BadRequestException, ConflictException, HttpException, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { forbidden, unauthenticated, type Principal } from '../auth/auth-policy.js';
import type { UserAccount } from '../auth/user-account.entity.js';
import { getAvailabilityWeek, isStoredWeekStart } from './availability-week.js';
import { compareHours, decimalFromNumber, parseDecimalHours, projectHoursNumber } from './decimal-hours.js';
import type { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { Employee } from './employee.entity.js';
import { RemainingAvailabilityService } from './remaining-availability.service.js';

const maximum = decimalFromNumber(168);

export function declaredHours(value: string) {
  const hours = parseDecimalHours(value);
  if (!hours || hours.coefficient < 0n || hours.exponent < -2 ||
      compareHours(hours, maximum) > 0) {
    throw new BadRequestException('Giờ khai báo phải từ 0 đến 168, tối đa hai chữ số thập phân.');
  }
  const numeric = projectHoursNumber(hours);
  if (compareHours(decimalFromNumber(numeric), hours) !== 0) {
    throw new BadRequestException('Không thể lưu chính xác số giờ khai báo.');
  }
  return { hours, numeric };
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
    if (!isStoredWeekStart(input.weekStart) ||
        (input.expectedDeclaredHoursExact !== null && !parseDecimalHours(input.expectedDeclaredHoursExact))) {
      throw new BadRequestException('Tuần hoặc giá trị đối chiếu không hợp lệ.');
    }
    const { hours, numeric } = declaredHours(input.declaredHoursExact);
    const week = input.weekStart;
    this.requireCurrentWeek(week);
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
      const repository = manager.getRepository(Employee);
      const employee = await repository.findOne({
        where: { id: employeeId }, lock: { mode: 'pessimistic_write' },
      });
      this.requireCurrentWeek(week);
      if (!employee) throw new NotFoundException('Không tìm thấy Employee.');
      await this.checkSlot(employee, week, manager);
      const capacity = await this.availability.forEmployee(employee.id, week, manager);
      if (!capacity) throw unavailable(false);
      if (capacity.declaredHoursExact !== input.expectedDeclaredHoursExact) {
        throw conflict('AVAILABILITY_STALE', 'Khai báo đã thay đổi. Hãy tải lại trước khi lưu.', { capacity });
      }
      const allocated = parseDecimalHours(capacity.allocatedHoursExact);
      if (!allocated) throw unavailable(false);
      if (compareHours(hours, allocated) < 0) {
        throw conflict('AVAILABILITY_BELOW_ALLOCATED', 'Giờ khai báo thấp hơn tổng giờ đã phân bổ.', {
          allocatedHoursExact: capacity.allocatedHoursExact,
        });
      }
      await repository.update({ id: employee.id }, { availabilityWeekStart: week, availableHours: numeric });
      const saved = await this.availability.forEmployee(employee.id, week, manager);
      if (saved?.declaredHoursExact !== input.declaredHoursExact) throw unavailable(false);
      this.requireCurrentWeek(week);
      commitStarted = true;
      await runner.commitTransaction();
      return { employeeId: employee.id, capacity: saved };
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

  private requireCurrentWeek(week: string) {
    const currentWeekStart = this.currentWeekStart();
    if (week !== currentWeekStart) {
      throw conflict('AVAILABILITY_WEEK_MISMATCH', 'Tuần khai báo đã thay đổi. Hãy tải lại.', { currentWeekStart });
    }
  }

  private async checkSlot(employee: Employee, week: string, manager: EntityManager) {
    const { availabilityWeekStart: slot, availableHours: hours } = employee;
    if (slot === null && hours === null || slot === week && (hours === null || Number.isFinite(hours))) return;
    if (slot !== null && isStoredWeekStart(slot)) {
      if (slot > week) {
        throw conflict('AVAILABILITY_FUTURE_SLOT', 'Đã có khai báo cho tuần tương lai. Hãy kiểm tra dữ liệu hiện có.');
      }
      if (hours !== null && Number.isFinite(hours) && hours >= 0) {
        const prior = await this.availability.forEmployee(employee.id, slot, manager);
        if (prior?.status === 'AVAILABLE' || prior?.status === 'EXHAUSTED') return;
      }
    }
    throw conflict('AVAILABILITY_LEGACY_CONFLICT', 'Khai báo cũ cần được kiểm tra trước khi cập nhật.');
  }
}

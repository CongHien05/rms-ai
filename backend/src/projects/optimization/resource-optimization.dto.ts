import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsObject, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { getAvailabilityWeek, isAvailabilityWeekStart } from '../../employees/availability-week.js';
import { exactHoursMaxLength, parsePositiveSupport } from '../../employees/decimal-hours.js';
import { optimizationError, optimizationLimits } from './optimization-limits.js';

class SkillDemandDto {
  @IsUUID()
  skillId: string;

  @IsString()
  @MaxLength(exactHoursMaxLength)
  requestedHoursExact: string;
}

export class ResourceOptimizationDto {
  @IsString()
  weekStart: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SkillDemandDto)
  demands: SkillDemandDto[];
}

export function normalizeDemands(input: ResourceOptimizationDto) {
  if (input.demands.length > optimizationLimits.demands) throw optimizationError('OPTIMIZATION_LIMIT_EXCEEDED');
  if (!isAvailabilityWeekStart(input.weekStart) || input.weekStart < getAvailabilityWeek().weekStart) {
    throw new BadRequestException('Chọn thứ Hai của tuần hiện tại hoặc tương lai.');
  }
  const demands = new Map<string, string>();
  for (const demand of input.demands) {
    const skillId = demand.skillId.toLowerCase();
    if (demands.has(skillId)) throw new BadRequestException('Mỗi kỹ năng chỉ được nhập một lần.');
    if (!parsePositiveSupport(demand.requestedHoursExact)) {
      throw new BadRequestException('Giờ cần phải dương và có định dạng exact hợp lệ.');
    }
    demands.set(skillId, demand.requestedHoursExact);
  }
  return new Map([...demands].sort(([a], [b]) => a < b ? -1 : 1));
}

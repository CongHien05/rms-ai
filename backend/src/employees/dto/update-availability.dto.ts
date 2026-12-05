import { IsString, MaxLength, ValidateIf } from 'class-validator';
import { exactHoursMaxLength } from '../decimal-hours.js';

export class UpdateAvailabilityDto {
  @IsString()
  @MaxLength(10)
  weekStart: string;

  @IsString()
  @MaxLength(exactHoursMaxLength)
  declaredHoursExact: string;

  @ValidateIf((_object, value: unknown) => value !== null)
  @IsString()
  @MaxLength(exactHoursMaxLength)
  expectedDeclaredHoursExact: string | null;
}

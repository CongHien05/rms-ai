import { IsInt, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { exactHoursMaxLength } from '../decimal-hours.js';

export const maximumAvailabilityRevision = 4_294_967_295;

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

  @ValidateIf((_object, value: unknown) => value !== null && value !== undefined)
  @IsInt()
  @Min(1)
  @Max(maximumAvailabilityRevision)
  expectedRevision?: number | null;
}

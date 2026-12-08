import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreatePlanDto {
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;

  @IsInt()
  @Min(0)
  monthlyPriceInr!: number;

  @IsInt()
  @Min(0)
  annualPriceInr!: number;

  @IsInt()
  @Min(1)
  maxStudents!: number;

  @IsInt()
  @Min(1)
  maxTeachers!: number;

  @IsInt()
  @Min(1)
  maxAdminUsers!: number;

  @IsOptional()
  @IsInt()
  @Min(256)
  storageLimitMb?: number;

  @IsOptional()
  @IsBoolean()
  isCustom?: boolean;
}

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  annualPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxStudents?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxTeachers?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxAdminUsers?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

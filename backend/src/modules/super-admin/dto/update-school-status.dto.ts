import { SchoolStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSchoolStatusDto {
  @IsEnum(SchoolStatus)
  status!: SchoolStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

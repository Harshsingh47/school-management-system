import { BoardType } from '@prisma/client';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateSchoolProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsEnum(BoardType)
  board?: BoardType;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  affiliationNumber?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  website?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  pincode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  admissionNumberPrefix?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  employeeIdPrefix?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  feeReceiptPrefix?: string;

  @IsOptional()
  @IsBoolean()
  enableParentPortal?: boolean;

  @IsOptional()
  @IsBoolean()
  enableStudentPortal?: boolean;
}

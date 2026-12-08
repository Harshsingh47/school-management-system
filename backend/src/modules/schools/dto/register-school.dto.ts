import { BoardType } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterSchoolDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  schoolName!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'School code may only contain letters, numbers, and hyphens',
  })
  schoolCode!: string;

  @IsEnum(BoardType)
  board!: BoardType;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  affiliationNumber?: string;

  @IsEmail()
  schoolEmail!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(30)
  schoolPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  website?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(255)
  addressLine1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  state!: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'Indian pincode must be 6 digits' })
  pincode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  planCode?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  adminFullName!: string;

  @IsEmail()
  adminEmail!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  adminPhone?: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  adminPassword!: string;
}

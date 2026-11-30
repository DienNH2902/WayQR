import { ArrayUnique, IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ROLES, type Role } from '../../../common/enums/role.enum';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsIn(ROLES)
  role!: Role;

  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  buildingSlugs!: string[];
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsIn(ROLES)
  role?: Role;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  buildingSlugs?: string[];

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

/** Dữ liệu người dùng trả ra ngoài (không bao giờ kèm mật khẩu/token). */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  buildingSlugs: string[];
  active: boolean;
}

import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import type { PublicUser } from '../../users/dto/user.dto';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

/** Khớp frontend/src/schemas/api.schema.ts (loginResponseSchema). */
export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: Pick<PublicUser, 'id' | 'email' | 'name' | 'role' | 'buildingSlugs'>;
}

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { ROLES, type Role } from '../../../common/enums/role.enum';

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true })
  passwordHash!: string;

  @Prop({ type: String, required: true, enum: ROLES })
  role!: Role;

  /** Slug tòa nhà được giao; '*' = tất cả. */
  @Prop({ type: [String], default: [] })
  buildingSlugs!: string[];

  @Prop({ type: Boolean, default: true })
  active!: boolean;

  /** SHA-256 của refresh token hiện hành (không lưu token gốc). */
  @Prop({ type: String, default: null })
  refreshTokenHash!: string | null;

  @Prop({ type: Date, default: null })
  refreshTokenExpiresAt!: Date | null;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

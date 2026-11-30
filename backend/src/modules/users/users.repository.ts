import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import type { Role } from '../../common/enums/role.enum';
import { User, type UserDocument } from './schemas/user.schema';

export interface CreateUserData {
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  buildingSlugs: string[];
}

export type UpdateUserData = Partial<Pick<User, 'name' | 'passwordHash' | 'role' | 'buildingSlugs' | 'active'>>;

/** Lớp duy nhất được chạm vào Model người dùng. */
@Injectable()
export class UsersRepository {
  constructor(@InjectModel(User.name) private readonly model: Model<UserDocument>) {}

  count(): Promise<number> {
    return this.model.countDocuments().exec();
  }

  findAll(): Promise<UserDocument[]> {
    return this.model.find().sort({ createdAt: 1 }).exec();
  }

  findById(id: string): Promise<UserDocument | null> {
    if (!isValidObjectId(id)) return Promise.resolve(null);
    return this.model.findById(id).exec();
  }

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.model.findOne({ email: email.trim().toLowerCase() }).exec();
  }

  findByRefreshHash(hash: string): Promise<UserDocument | null> {
    return this.model.findOne({ refreshTokenHash: hash }).exec();
  }

  create(data: CreateUserData): Promise<UserDocument> {
    return this.model.create(data);
  }

  update(id: string, data: UpdateUserData): Promise<UserDocument | null> {
    if (!isValidObjectId(id)) return Promise.resolve(null);
    return this.model.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec();
  }

  async setRefreshToken(id: string, hash: string | null, expiresAt: Date | null): Promise<void> {
    await this.model.updateOne({ _id: id }, { refreshTokenHash: hash, refreshTokenExpiresAt: expiresAt }).exec();
  }

  async delete(id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const res = await this.model.deleteOne({ _id: id }).exec();
    return res.deletedCount === 1;
  }
}

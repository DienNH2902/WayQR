import fs from 'node:fs';
import path from 'node:path';
import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { AppEnv } from '../config/env';

/**
 * Kết nối MongoDB. Nếu MONGODB_URI trống và KHÔNG phải production → tự chạy MongoDB tạm (mongodb-memory-server)
 * để thử ngay, không cần cài/đăng ký gì. Dữ liệu ghi vào backend/.data/mongo (ổ của dự án, không phải thư mục
 * Temp ổ C — tránh lỗi khi ổ C đầy) và GIỮ LẠI giữa các lần khởi động.
 */
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<AppEnv, true>) => {
        const logger = new Logger('Database');
        const uri = config.get('MONGODB_URI', { infer: true });
        if (uri) return { uri };
        if (config.get('NODE_ENV', { infer: true }) === 'production') {
          throw new Error('Thiếu MONGODB_URI ở môi trường production');
        }
        const dbPath = path.resolve(process.cwd(), '.data', 'mongo');
        fs.mkdirSync(dbPath, { recursive: true });
        logger.warn(`MONGODB_URI trống → dùng MongoDB chạy thử, dữ liệu tại ${dbPath}`);
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const memory = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
        return { uri: memory.getUri('wayqr') };
      },
    }),
  ],
})
export class DatabaseModule {}

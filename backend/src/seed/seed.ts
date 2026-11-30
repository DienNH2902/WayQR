import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';

/**
 * Khởi tạo database thật (MongoDB Atlas): tạo quản trị hệ thống + nhập dữ liệu tòa nhà nếu đang trống.
 * Chạy: npm run seed  (đọc .env)
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  await app.init();
  await app.close();
  new Logger('Seed').log('Hoàn tất.');
}

void main();

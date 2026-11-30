# Backend WayQR — context & luật

NestJS 11 · TypeScript 5.9 strict · MongoDB (Mongoose 8) · JWT · class-validator. Trả lời người dùng bằng tiếng Việt.

## Lệnh
| Lệnh | Việc |
|---|---|
| `npm run start:dev` | Chạy http://localhost:4000/api (tự reload) |
| `npm run check` | typecheck + lint — PHẢI xanh |
| `npm run build` / `npm run start:prod` | Build / chạy bản build |
| `npm run seed` | Tạo quản trị hệ thống + nhập dữ liệu tòa nhà vào DB thật (khi DB trống) |

`MONGODB_URI` trống (không phải production) → tự dùng MongoDB trong bộ nhớ, tự tạo admin từ `SEED_ADMIN_*` và tự nhập dữ liệu từ `SEED_IMPORT_DIR` (dữ liệu của frontend). Dữ liệu mất khi tắt server.

## Mỗi module (src/modules/<tên>/) gồm
- `schemas/*.schema.ts` — Mongoose schema (`@Schema`, `SchemaFactory`).
- `*.repository.ts` — **lớp duy nhất** chạm vào Model.
- `*.service.ts` — nghiệp vụ, gọi repository.
- `*.controller.ts` — HTTP, mỏng; nhận DTO đã kiểm tra.
- `dto/*.dto.ts` — class-validator; mọi thuộc tính phải có decorator (ValidationPipe bật `whitelist` + `forbidNonWhitelisted`).
- `<tên>.module.ts`.

Module hiện có: `auth`, `users`, `buildings` (public + admin controller), `feedback` (đánh giá 1–5 sao + bình luận của khách), `brand-logos` (thư viện logo dùng chung mọi tòa nhà, ảnh lưu nhị phân trong MongoDB), `health`.

## Bảo mật & phân quyền
- Guard toàn cục theo thứ tự: `ThrottlerGuard` → `JwtAuthGuard` (mọi route cần JWT trừ `@Public()`) → `PermissionsGuard` (`@RequirePermissions(...)` + kiểm tra `:slug` thuộc tòa nhà được giao).
- Ma trận quyền ở `common/enums/role.enum.ts` — PHẢI khớp `frontend/src/constants/roles.ts`.
- Access token JWT ngắn hạn qua header; refresh token ngẫu nhiên trong cookie httpOnly, DB chỉ lưu SHA-256, xoay vòng mỗi lần làm mới.
- Mật khẩu bcrypt. Login giới hạn 10 lần/phút/IP. Không bao giờ trả `passwordHash`/token hash ra ngoài.

## Hợp đồng dữ liệu
`modules/buildings/dto/building-data.dto.ts` khớp 1-1 với `frontend/src/schemas/building.schema.ts`. Sửa một bên phải sửa bên kia, rồi chạy kiểm tra cả hai.
Khách chỉ đọc bản đã xuất bản (`GET /api/public/...`). Lưu = xuất bản (`PUT /api/admin/buildings/:slug`), phiên bản do server tăng.

## Luật TypeScript
Không `any`, không `!` non-null (trừ definite assignment `prop!:` của DTO/schema), `noUncheckedIndexedAccess` bật. Biến môi trường kiểm tra bằng Zod ở `config/env.ts`, đọc bằng `ConfigService<AppEnv, true>.get(key, { infer: true })`.

## API
| Method | Đường dẫn | Quyền |
|---|---|---|
| GET | /api/health | công khai |
| POST | /api/auth/login · /api/auth/refresh | công khai |
| POST | /api/auth/logout · GET /api/auth/me | đăng nhập |
| GET | /api/public/buildings · /api/public/buildings/:slug · /api/public/qr/:code | công khai |
| GET | /api/admin/buildings · /api/admin/buildings/:slug | building:view |
| PUT | /api/admin/buildings/:slug | map:publish |
| POST | /api/public/feedback | công khai, 5 lượt/phút/IP |
| GET | /api/admin/buildings/:slug/feedback | building:view |
| PATCH | /api/admin/buildings/:slug/feedback/:id | map:edit |
| DELETE | /api/admin/buildings/:slug/feedback/:id | map:publish |
| GET | /api/public/brand-logos/:key | công khai (ảnh, cho phép tải chéo nguồn) |
| GET | /api/admin/brand-logos | building:view |
| PUT | /api/admin/brand-logos/:key | map:edit |
| DELETE | /api/admin/brand-logos/:key | map:publish |
| GET/POST/PATCH/DELETE | /api/users(/:id) | user:manage |

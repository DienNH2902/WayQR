# Frontend WayQR — context & luật

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript 5.9 strict · Tailwind 4 · TanStack Query · Zod 4 · Vitest.
Trả lời người dùng bằng tiếng Việt. Comment trong code bằng tiếng Việt.

## Lệnh
| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy http://localhost:3000 |
| `npm run dev:https` | Chạy HTTPS (thử camera trên điện thoại cùng Wi-Fi) |
| `npm run check` | typecheck + lint + test — PHẢI xanh trước khi xong việc |
| `npm run build` | Build production |
| `npm run seed` | Dựng lại dữ liệu mẫu AEON từ `scripts/seed/aeon-mall.seed.ts` (thêm `-- --debug <thư-mục>` để xuất ảnh kiểm tra) |
| `npm run check:gemini` | Kiểm tra GEMINI_API_KEY / GEMINI_MODEL |

## Cấu trúc & chiều phụ thuộc (một chiều, không vòng)
```
app/ (chỉ routing, mỏng)
 → features/ (component + hook theo tính năng: visitor, admin, map, qr, navigation, home)
   → components/ (ui/, common/ — dùng chung, KHÔNG biết nghiệp vụ, KHÔNG gọi repository)
   → hooks/ (hooks/queries = custom hook gọi dữ liệu qua TanStack Query)
     → repositories/ (nguồn dữ liệu: static JSON | API NestJS) · apis/ (hàm gọi HTTP) · constants/endpoints.ts
     → services/ (nghiệp vụ THUẦN TS, không import React → test được bằng Vitest)
       → schemas/ (Zod — nguồn sự thật của type) · types/ · lib/ · constants/ · i18n/
```
- `services/map/*`: xử lý ảnh (nhận vùng đi được theo màu, công cụ tô, dò ô cửa hàng/icon) — thuật toán xác định, KHÔNG AI.
- `services/routing/*`: lưới + Dijkstra/trường khoảng cách + làm mượt + lập lộ trình nhiều tầng.
- `services/instructions/*`: sinh bước hướng dẫn có cấu trúc → `format.ts` ra câu theo ngôn ngữ.
- `services/search/*`: tìm kiếm không dấu + đồng nghĩa + Fuse.js.
- `services/validation/*`: kiểm tra dữ liệu trước khi lưu (gồm "mọi QR tới được mọi điểm đến").
- `services/auth/*`: AuthService (mock | api), session store, phân quyền `can()`.
- `services/ai/gemini.service.ts`: CHỈ dùng trong Route Handler (server). AI chỉ đọc chữ trong ô đã đánh số.

## Dữ liệu
- Giai đoạn 1: `public/data/buildings/index.json` + `public/data/buildings/<slug>/building.json`, ảnh ở `public/maps/<slug>/`.
- Admin bấm "Lưu vào dự án" → `app/api/dev/save-building` ghi file (CHỈ khi `npm run dev`).
- `NEXT_PUBLIC_DATA_SOURCE=api` → dùng backend NestJS (`ApiBuildingRepository`, `ApiAuthService`), UI không đổi.
- Vùng đi được lưu dạng: lưới đã nén (RLE) + danh sách thao tác `edits` (để sửa lại). Lối đi chính = mảng liên thông LỚN NHẤT; mảng khác không bao giờ dùng để chỉ đường.

## Luật TypeScript (bắt buộc)
- Không `any`, không `as` ép kiểu tuỳ tiện, không `!` non-null. `noUncheckedIndexedAccess` bật → dùng `?? 0` / kiểm tra.
- Mọi dữ liệu từ ngoài (fetch, JSON, localStorage, URL) đi qua Zod. Type suy từ schema (`z.infer`).
- `switch` trên union phải đủ nhánh (`assertNever`).
- Biến môi trường đọc qua `lib/env.ts` (public) và `lib/server-env.ts` (bí mật, chỉ server). Không đặt bí mật trong `NEXT_PUBLIC_*`.

## Luật React (React Compiler lint đang bật)
- Không `setState` đồng bộ trong `useEffect`; không đọc/ghi `ref.current` khi render.
- Trạng thái lưu trình duyệt dùng `lib/external-store.ts` + `useSyncExternalStore` (an toàn SSR).
- Chuỗi giao diện LUÔN lấy từ `useI18n().m` (khai báo ở `i18n/types.ts`, cài đặt ở `i18n/messages/vi.ts`, `en.ts`). Nội dung dữ liệu dùng `t(localizedText)`.

## Luật thiết kế giao diện (bắt buộc giữ)
- Đối tượng gồm người lớn tuổi, trẻ nhỏ, người ít dùng công nghệ: chữ to (≥ text-lg cho nội dung chính), nút ≥ 44px, mỗi màn hình một việc chính.
- Mobile trước: khung `max-w-xl`; nút hành động chính nằm trong `<BottomBar>` cố định ở đáy (dễ bấm bằng ngón cái, có `pb-safe` cho iPhone).
- Bản đồ khách (`features/map/floor-map.tsx`) CHỈ có 3 ký hiệu: chấm xanh "Bạn đang ở đây", đường đi (nét liền + mũi tên cho bước hiện tại, nét đứt cho phần còn lại), cờ đỏ nơi đến. Luôn kèm `<MapLegend>`. Không thêm chấm/điểm/nhãn nào khác.
- Bản đồ luôn cắt theo `contentBounds()` (bỏ chú thích, tiêu đề của ảnh gốc) và clip ngoài vùng nhìn.
- Mũi tên trên bản đồ: thân xanh + đầu cam viền trắng (khác màu để dễ thấy hướng). Mũi tên lớn ở thẻ hướng dẫn giữ một màu trắng.
- Ảnh bản đồ hiển thị dùng `floor.image.displaySrc` (bản nét cao `@2x.webp`, tạo bằng `python scripts/make-hd-maps.py public/maps/<slug>`); thuật toán vẫn chạy trên `image.src`.
- Màn dẫn đường luôn có nút "Đổi nơi đến" ở đầu màn hình.
- Bản đồ khách dùng `ZoomableFloorMap`: kéo/2 ngón/chạm 2 lần/con lăn/nút + − bằng cách ĐỔI viewBox (trình duyệt vẽ lại từ ảnh nét cao, không phóng ảnh đã vẽ); `touch-action: none` trong vùng bản đồ; nút "Về giữa" và nút phụ đặt DƯỚI bản đồ (không che chấm vị trí). Phóng tối đa: khung ≥ max(110px, 6% chiều rộng ảnh).
- Câu hướng dẫn: mũi tên lớn (`DirectionArrow`) + câu ngắn, tên cột mốc tô nổi (`HighlightedText`) + dòng "Tiếp theo". Bước đổi tầng hiện "Tầng A → Tầng B" và gợi ý bấm nút thang máy.
- Màu dùng token trong `globals.css` (sáng/tối). Không dùng màu cứng trừ ký hiệu bản đồ và nền hero.
- Khu admin: thanh 4 bước có số việc còn lại; lớp tô vùng đi được chỉ hiện ở bước 1; đường nối thang/QR chỉ hiện khi đang chọn; lỗi gom theo loại.

## Logo cửa hàng
- `features/poi/poi-logo.tsx`: (0) logo admin tự tải lên (`poi.logoUrl`) → (1) logo chính thức trong `public/brands/` → (2) nếu không có: vùng logo/tên cắt từ chính bản vẽ (`poi.logoBox` hoặc quanh `poi.point`) → (3) tiện ích (WC, ATM…) dùng biểu tượng. KHÔNG cửa hàng nào hiện icon chung.
- `poi.logoUrl` nhận 3 dạng (`POI_LOGO_URL_PATTERN`): `/brands/<file>` (logo có sẵn), `library:<key>.<đuôi>` (thư viện dùng chung), data URL (dự phòng). `lib/logo-src.ts` đổi tham chiếu thành URL ảnh.
- Admin đổi logo ở bước "Duyệt tên" (`LogoEditor` trong `poi-panel.tsx`): **Chọn từ thư viện** (`logo-library-picker.tsx`, logo trùng tên lên đầu) hoặc **Tải logo khác** → ảnh vẽ lại qua canvas (`lib/logo-image.ts`, không giữ SVG gốc) rồi lưu vào thư viện chung với key = `brandSlug(tên)`.
- Thư viện dùng chung (`repositories/brand-logo.repository.ts`): `api` → backend `/admin/brand-logos`; `static` → `public/brands/uploaded/` + `index.json` (ghi qua `app/api/dev/brand-logos` khi dev). Commit thư mục này để mọi tòa nhà dùng lại.
- File logo đặt tên `<brandSlug(tên)>.svg|png` hoặc theo `key` trong `constants/brands.ts`. Thêm/xoá file → chạy `npm run brands:index`.
- Nguồn + giấy phép từng logo ghi ở `public/brands/SOURCES.json`. SVG tải ngoài phải được làm sạch (không script/onload/foreignObject); `/brands/*` có CSP chặn script.

## Đánh giá của khách
- Khách chấm 1–5 sao + bình luận ở màn "đến nơi" và nút "Góp ý về WayQR" (`features/feedback/feedback-form.tsx`).
- `repositories/feedback.repository.ts`: `api` → backend; `static` → `app/api/dev/feedback` ghi `frontend/.data/feedback/<slug>.json` (chỉ khi dev, đã chặn khỏi git).
- Admin xem ở `/admin/buildings/<slug>/feedback`.

## Thêm ngôn ngữ mới
1. Thêm mã vào `SUPPORTED_LOCALES` (`schemas/building.schema.ts`) và `localizedTextSchema` (thêm trường tuỳ chọn).
2. Tạo `i18n/messages/<mã>.ts` cài đặt đủ `Messages` (TypeScript báo thiếu).
3. Thêm vào `MESSAGES` và `LOCALE_LABELS` trong `i18n/index.ts`. Đồng bộ DTO backend nếu cần.

## Quy tắc nghiệp vụ không được phá
- Trục y của ảnh hướng XUỐNG: góc dương = rẽ PHẢI (có test `turns.test.ts`).
- `direction: null` của thang cuốn = không dùng để chỉ đường.
- Loại thang: `elevator`, `stairs` nối theo cụm `groupId` (2 chiều); `escalator`, `travelator` 1 chiều có `target` (`isGroupConnector`).
- Cách đi (`RouteProfile`): `fastest` | `elevator` | `escalator` (gồm băng tải) | `stairs` — chỉ đổi tầng bằng đúng loại đã chọn, không có đường thì báo `no-path` (không lén dùng loại khác). Lựa chọn chỉ hiện khi tòa nhà có ≥ 2 loại thang dùng được.
- Câu hướng dẫn: cột mốc phải nằm trong nón ±`landmarkConeDeg` phía trước; lệch bên thì ghi "(bên trái/phải)"; ra khỏi thang chỉ nói trái/phải khi vector icon → lối đi đủ dài (`minExitVectorRatio`).
- Không hiển thị mét/bước cho khách; hướng dẫn = mũi tên + cột mốc.
- Sửa dữ liệu mẫu → chạy `npm run seed` rồi `npm test` (test `seed-data.test.ts` thử MỌI QR → MỌI điểm đến).

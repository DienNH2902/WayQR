# WayQR — hướng dẫn cho Claude (gốc repo)

Hệ thống chỉ đường trong tòa nhà bằng mã QR (đồ án sinh viên, ngân sách 0 đồng). Người dùng giao tiếp bằng **tiếng Việt** — luôn trả lời tiếng Việt.

## Cấu trúc
- `frontend/` — Next.js 16 + TypeScript (trang khách + khu admin). Đọc **frontend/CLAUDE.md** trước khi sửa.
- `backend/` — NestJS 11 + MongoDB (giai đoạn 2). Đọc **backend/CLAUDE.md** trước khi sửa.
- `docs/` — phân tích & quyết định thiết kế (PHAN-TICH-HE-THONG.md, DANH-GIA-SO-DO-AEON.md, CHUAN-BI-DICH-VU.md).

## Quyết định không được tự ý thay đổi
1. **QR = vị trí**. Không dùng GPS trong nhà.
2. **Chính xác tuyệt đối trước tiên.** AI CHỈ được dùng để gợi ý đọc tên phòng/cửa hàng, admin bắt buộc duyệt. AI không bao giờ quyết định vị trí/đường đi/câu hướng dẫn.
3. **Admin tối giản**: tải ảnh → máy tự tô vùng đi được (admin sửa bằng 4 công cụ) → duyệt tên → chấm QR + chọn chiều thang cuốn. Không thêm bước bắt admin vẽ đường, nhập tỉ lệ, chấm cửa, căn tầng.
4. Hướng dẫn chỉ dùng **cột mốc + mũi tên**, không hiển thị mét/bước.
5. Thang cuốn mặc định **bên phải lên, bên trái xuống** (`services/map/escalator-defaults.ts`); `direction: null` = điểm bước xuống của thang khác, không lên thang tại đó. Không thang cuốn nào bị tắt.
9. **Mọi cửa hàng phải có logo**: logo chính thức (`public/brands/`) hoặc logo/tên cắt từ bản vẽ — không dùng icon chung cho cửa hàng.
6. TypeScript triệt để: không `any`, không `!` non-null, dữ liệu ngoài vào phải qua Zod/class-validator.
7. Đa ngôn ngữ toàn hệ thống (mặc định `vi`, có `en`).
8. Hợp đồng dữ liệu tòa nhà: `frontend/src/schemas/building.schema.ts` ⇄ `backend/src/modules/buildings/dto/building-data.dto.ts` — sửa một bên phải sửa bên kia.

## Trước khi báo "xong"
- frontend: `npm run check` (typecheck + lint + test) và `npm run build` phải qua.
- backend: `npm run check` và `npm run build` phải qua.
- Không commit `.env`, `.env.local`.

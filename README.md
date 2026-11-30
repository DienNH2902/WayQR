# WayQR — Chỉ đường trong tòa nhà bằng mã QR

Quét mã QR dán trong tòa nhà → chọn nơi muốn đến → đi theo **mũi tên + cột mốc**. Không cần cài app, không cần GPS.
Dữ liệu mẫu: **AEON Mall** (5 tầng, khoảng 160 điểm đến, 9 mã QR).

```
WayQR/
├─ frontend/   Next.js 16 — trang khách + khu admin (chạy được một mình, không cần backend)
├─ backend/    NestJS 11 + MongoDB — giai đoạn 2 (đăng nhập thật, lưu dữ liệu trên server)
└─ docs/       Phân tích, quyết định thiết kế, hướng dẫn chuẩn bị dịch vụ
```

## 1. Chạy frontend (đủ để dùng toàn bộ tính năng chính)

Yêu cầu: Node.js ≥ 22 (máy bạn đang có Node 24).

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Mở http://localhost:3000.

File `frontend/.env.local` đã được tạo sẵn với giá trị mặc định chạy được ngay. Chỉ cần điền thêm `GEMINI_API_KEY` và `GEMINI_MODEL` nếu muốn dùng AI đọc tên (xem `docs/CHUAN-BI-DICH-VU.md`), rồi kiểm tra bằng:

```powershell
npm run check:gemini
```

### Thử luồng khách
| Link | Ý nghĩa |
|---|---|
| http://localhost:3000/q/AEON1A | Vừa quét QR ở **Cửa A – Tầng 1** |
| http://localhost:3000/q/AEON4T | Vừa quét QR ở sảnh thang máy tầng 4 |
| http://localhost:3000/b/aeon-mall | Vào tòa nhà không qua QR (chọn chỗ đang đứng) |

Thử gõ: `kfc`, `nha ve sinh`, `wc`, `ga ran`, `hai di lao`, `rap phim`, `starbuck`, hoặc bấm các nút danh mục.

### Thử khu admin
http://localhost:3000/admin — tài khoản **giả lập** (chỉ dùng khi chưa có backend):

| Email | Mật khẩu | Vai trò |
|---|---|---|
| **admin@gmail.com** | **123** | Quản trị hệ thống (toàn quyền) |
| admin.aeon@wayqr.local | WayQR@2026 | Quản lý AEON Mall (được lưu) |
| editor.aeon@wayqr.local | WayQR@2026 | Biên tập viên (sửa được, không lưu được) |

Trong trình biên tập tầng có 4 tab:
1. **Vùng đi được**: máy tự tô. Sửa bằng 4 nút: Tô cả vùng, Cọ tô, Cọ xoá, Chặn cả vùng.
2. **Tên điểm đến**: tự dò ô cửa hàng, nhờ AI đọc tên giúp, rồi admin duyệt.
3. **QR & thang**: chấm mã QR, chọn chiều thang cuốn.
4. **Thử đường**: xem ngay đường đi và câu hướng dẫn.

Bấm **"Lưu vào dự án"** sẽ ghi thẳng file vào `frontend/public/data/` (chỉ khi chạy `npm run dev`).

**Thang cuốn** đã bật theo quy ước mặc định: trong mỗi cặp, chiếc **bên phải chạy lên, bên trái chạy xuống** (ở tầng thấp nhất/cao nhất, chiếc không thể đi tiếp là "điểm bước xuống"). Nếu thực tế khác, đổi chiều từng thang ở tab "QR & thang", hoặc bấm "Đặt chiều mặc định cho cả tòa nhà".

**Góp ý của khách**: khách chấm 1–5 sao + bình luận ở màn "Đã đến nơi". Admin xem ở nút "Góp ý của khách" trong trang tòa nhà. Khi chưa có backend, góp ý lưu tạm ở `frontend/.data/feedback/` (chỉ khi `npm run dev`).

**Logo cửa hàng**: logo chính thức nằm ở `frontend/public/brands/` (41 thương hiệu; nguồn và giấy phép từng file trong `SOURCES.json`, tải từ Wikimedia Commons và Wikipedia). Cửa hàng chưa có logo chính thức sẽ hiện đúng logo/tên như trên bản vẽ sơ đồ. Thêm logo: đặt file `<ten-cua-hang>.svg` hoặc `.png` vào thư mục đó rồi chạy `npm run brands:index`. Admin thấy logo nào không phù hợp thì vào bước "Duyệt tên", chọn cửa hàng → **Chọn từ thư viện** hoặc **Tải logo khác** (PNG/JPG/WebP/SVG ≤ 5 MB, máy tự thu nhỏ). Logo tải lên được lưu vào **thư viện dùng chung** (MongoDB khi chạy backend, `frontend/public/brands/uploaded/` khi chạy file tĩnh) nên mọi tòa nhà/TTTM khác chọn dùng lại được. Bấm **Dùng logo mặc định** để quay lại. Hướng dẫn đầy đủ: [docs/HUONG-DAN-SU-DUNG.md](docs/HUONG-DAN-SU-DUNG.md).

### Thử trên điện thoại (cùng Wi-Fi)

```powershell
npm run dev:https
```

Mở `https://<IP-máy-tính>:3000` trên điện thoại. Chấp nhận cảnh báo chứng chỉ tự ký. Muốn in mã QR thật thì đặt `NEXT_PUBLIC_APP_URL` thành địa chỉ đó.

### Kiểm tra chất lượng

```powershell
npm run check
```

Lệnh này chạy typecheck, lint và test. Có một test thử **mọi mã QR → mọi điểm đến** (9 mã × 161 điểm = 1.449 lộ trình) ở chế độ "Nhanh nhất" và "Thang máy"; chế độ "Thang cuốn"/"Thang bộ" được kiểm tra chỉ dùng đúng loại thang đã chọn; và kiểm tra cột mốc trong câu hướng dẫn luôn nằm phía trước hướng đi.

## 2. Chạy backend (giai đoạn 2, không bắt buộc)

```powershell
cd backend
```

```powershell
npm install
```

```powershell
npm run start:dev
```

API chạy ở http://localhost:4000/api.
- File `backend/.env` đã có sẵn (đã sinh `JWT_ACCESS_SECRET` ngẫu nhiên).
- `MONGODB_URI` để trống → tự chạy MongoDB tạm, dữ liệu lưu ở `backend/.data/mongo` (giữ lại giữa các lần chạy). Lần đầu sẽ tải khoảng 100 MB vào thư mục người dùng trên ổ C, nên cần ổ C còn trống. Server tự tạo admin `admin@gmail.com / 123` (mật khẩu ngắn chỉ được phép khi chạy thử; production bắt ≥ 8 ký tự) và tự nhập dữ liệu AEON từ frontend.
- Máy đã cài sẵn MongoDB: đặt `MONGODB_URI=mongodb://127.0.0.1:27017/wayqr`.
- Dùng MongoDB Atlas thật: dán connection string vào `MONGODB_URI`, rồi chạy `npm run seed` một lần.

Cho frontend dùng backend: trong `frontend/.env.local` đặt `NEXT_PUBLIC_DATA_SOURCE=api`, rồi khởi động lại `npm run dev`. Khi đó đăng nhập admin bằng tài khoản thật của backend.

## 3. Tài liệu
- `docs/PHAN-TICH-HE-THONG.md`: phân tích tổng thể và các quyết định đã chốt.
- `docs/DANH-GIA-SO-DO-AEON.md`: quy trình admin tối giản, thử nghiệm nhận diện trên ảnh AEON.
- `docs/CHUAN-BI-DICH-VU.md`: lấy Gemini API key, Vercel, MongoDB Atlas…
- `frontend/CLAUDE.md`, `backend/CLAUDE.md`: kiến trúc và luật code của từng phần.

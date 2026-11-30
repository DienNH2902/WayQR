# Chuẩn bị dịch vụ trước khi code

> Cập nhật 25/11/2026. Giao diện các trang web dịch vụ có thể thay đổi; nếu tên nút khác một chút thì tìm nút có ý nghĩa tương tự.
>
> ⚠️ **Quy tắc chung về key và mật khẩu:**
> - **Không dán key vào chat**, không gửi qua Zalo/Messenger.
> - Tự dán key vào file `.env.local` / `.env` trên máy (các file này được `.gitignore` chặn, không bao giờ lên GitHub).
> - Key lỡ bị lộ: **xoá key cũ và tạo key mới ngay**.

---

## Tổng quan

| # | Dịch vụ | Cần khi nào | Trạng thái trên máy bạn |
|---|---|---|---|
| 0 | Node.js, npm, Git, GitHub CLI, VS Code | Ngay | ✅ Đã có: Node 24.15, npm 11.12, Git 2.54, `gh` 2.102 (đã đăng nhập GitHub), VS Code |
| 1 | **Gemini API key** (AI đọc tên cửa hàng) | Ngay (dùng ở màn duyệt tên) | ⬜ Cần lấy |
| 2 | **GitHub repo** | Ngay | ⬜ Tạo lúc dựng repo (tôi làm bằng `gh` nếu bạn đồng ý) |
| 3 | **Vercel** (đưa web lên mạng, có HTTPS để quét QR bằng điện thoại thật) | Khi có trang khách đầu tiên | ⬜ Cần đăng ký |
| 4 | Điện thoại thật để test | Khi có trang khách | ⬜ Nên có 1 Android (Chrome) + 1 iPhone (Safari) nếu mượn được |
| 5 | MongoDB Atlas, Cloudinary, Render | **Giai đoạn 2 (backend)**, chưa cần bây giờ | — |

Gói pnpm **không cần**: repo chỉ có 2 folder độc lập, dùng npm có sẵn là đủ.

---

## 1. Lấy Gemini API key (miễn phí, không cần thẻ)

### Các bước

1. Mở **https://aistudio.google.com** và đăng nhập bằng tài khoản Google. Nên dùng tài khoản cá nhân; tài khoản trường có thể bị quản trị viên chặn.
2. Lần đầu vào, trang sẽ hỏi đồng ý điều khoản sử dụng → **bạn tự đọc và bấm đồng ý**.
3. Bấm **"Get API key"** (ở menu bên trái hoặc góc trên).
4. Bấm **"Create API key"**.
   - Nếu được hỏi chọn project: chọn project mặc định AI Studio tự tạo (thường tên là *Default Gemini Project*), hoặc tạo project mới tên `wayqr`.
5. Key hiện ra (chuỗi bắt đầu bằng `AIza...`) → bấm **Copy**.
6. **Không bấm** "Set up billing" / "Upgrade" / "Enable billing". Không gắn thẻ thì project **ở gói miễn phí**, không bao giờ bị tính tiền.

### Xem hạn mức miễn phí

- Vào **https://aistudio.google.com/rate-limit** để xem số lượt/phút và lượt/ngày **thực tế của tài khoản bạn**. Google không còn công bố một bảng cố định, và hạn mức thay đổi theo model và theo thời gian.
- Hạn mức tính **theo project**, không theo key. Tạo nhiều key trong cùng project không được thêm lượt.
- Lượt theo ngày được reset lúc 0h giờ Thái Bình Dương (khoảng 14–15h giờ Việt Nam).
- Với WayQR, mỗi lần duyệt tên **một tầng chỉ tốn khoảng 1 lượt gọi**. AEON 5 tầng chỉ cần khoảng 5–10 lượt, dư rất nhiều.

### Chọn model

- Dùng model **Flash bản ổn định (stable)** mới nhất mà AI Studio đang hiển thị. **Tránh** bản có chữ *preview*, *experimental* hay *-image*: các bản này hạn mức thấp hơn, dễ đổi, và có bản không hỗ trợ trả JSON.
- Tên model **không ghi cứng trong code**, mà để trong biến môi trường `GEMINI_MODEL`. Google ra model mới thì chỉ cần đổi một dòng.
- Khi dựng repo, tôi sẽ viết một lệnh kiểm tra gọi thử API để xác nhận key và tên model hoạt động.

### Lưu key vào dự án

Khi repo đã dựng xong, bạn tự tạo file `frontend/.env.local`:

```env
# Chỉ dùng phía server (Route Handler). KHÔNG thêm tiền tố NEXT_PUBLIC_ (sẽ làm lộ key ra trình duyệt)
GEMINI_API_KEY=dán_key_của_bạn_vào_đây
GEMINI_MODEL=tên_model_flash_ổn_định_đang_hiển_thị_trong_AI_Studio
```

### Bảo vệ key (khuyến nghị, mất 2 phút)

1. Mở **https://console.cloud.google.com** → chọn đúng project của key.
2. Vào **APIs & Services → Credentials** → bấm vào key.
3. Ở mục **API restrictions** → chọn **Restrict key** → chỉ tích **Generative Language API** → **Save**.
   Như vậy dù lộ key, người khác cũng chỉ gọi được Gemini, không dùng được dịch vụ Google Cloud nào khác.

### Lưu ý về dữ liệu
Ở gói miễn phí, Google có thể dùng dữ liệu gửi lên để cải thiện sản phẩm. **Chỉ gửi ảnh sơ đồ công khai**, như sơ đồ AEON vốn đã đăng công khai. Không gửi ảnh hay dữ liệu nhạy cảm.

---

## 2. GitHub repo

`gh` trên máy bạn **đã đăng nhập** tài khoản GitHub. Lúc dựng repo, tôi có thể:
- `git init` trong `D:\WayQR`.
- Tạo repo **private** tên `wayqr` trên tài khoản của bạn bằng `gh repo create`.

Tạo repo và đẩy code lên GitHub là thao tác ra bên ngoài, nên **tôi sẽ hỏi bạn trước khi làm**. Bạn cũng có thể tự tạo trên github.com rồi gửi tôi link.

---

## 3. Vercel (đưa frontend lên mạng)

**Vì sao cần sớm:** quét QR bằng camera điện thoại phải mở được một link **công khai, có HTTPS**. Camera và PWA trên điện thoại đều bắt buộc HTTPS. `localhost` trên máy tính thì điện thoại không mở được.

### Đăng ký (làm ngay được)
1. Mở **https://vercel.com/signup** → chọn gói **Hobby** (miễn phí, dành cho dự án cá nhân/phi thương mại, phù hợp đồ án).
2. Chọn **Continue with GitHub** → cho phép Vercel truy cập GitHub (**bạn tự bấm đồng ý**).

### Kết nối dự án (làm sau khi repo có code)
1. Vercel → **Add New… → Project** → chọn repo `wayqr` → **Import**.
2. **Root Directory**: chọn `frontend` (**quan trọng**, vì repo có 2 folder).
3. Framework tự nhận Next.js → không cần sửa lệnh build.
4. **Environment Variables**: thêm `GEMINI_API_KEY` và `GEMINI_MODEL`, giống file `.env.local`.
5. **Deploy**. Vercel cấp link dạng `https://wayqr-xxx.vercel.app`. Mã QR in thử sẽ trỏ về link này.
6. Từ đó về sau, mỗi lần push code là tự deploy lại. Mỗi nhánh có link preview riêng để thử.

### Test nhanh trên điện thoại khi chưa deploy (tuỳ chọn)
- Chạy `npm run dev -- --experimental-https` → mở trên điện thoại bằng `https://<IP máy tính>:3000`, máy tính và điện thoại cùng Wi-Fi.
- Điện thoại sẽ cảnh báo chứng chỉ tự ký → bấm "Tiếp tục".
- Cách này chỉ để thử nhanh. Test quét QR thật thì dùng link Vercel.

---

## 4. Điện thoại test

- **Android + Chrome**: đa số người dùng ở Việt Nam. Có sẵn giọng đọc tiếng Việt.
- **iPhone + Safari**: nhiều giới hạn nhất (xin quyền camera, giọng đọc, PWA). Nên mượn một máy để test trước khi demo.
- Kiểm tra giọng đọc tiếng Việt:
  - Android: **Cài đặt → Hệ thống → Ngôn ngữ → Đầu ra chuyển văn bản sang lời nói** → cài gói tiếng Việt cho Google TTS.
  - iPhone: **Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt** → tải giọng *Linh*.

---

## 5. Giai đoạn 2: backend (chưa cần làm bây giờ)

Chỉ làm khi bắt đầu viết NestJS. Ghi ở đây để biết trước.

| Dịch vụ | Dùng để | Các bước chính | Ghi vào `backend/.env` |
|---|---|---|---|
| **MongoDB Atlas** (gói M0, 512 MB) | Database | mongodb.com/cloud/atlas → đăng ký → **Create cluster → M0 Free** → region **Singapore** (gần VN nhất) → tạo *Database User* (tên + mật khẩu tự đặt) → *Network Access*: thêm IP máy bạn (khi deploy lên Render thì cho phép `0.0.0.0/0`, vì IP của Render thay đổi; bù lại bằng mật khẩu DB mạnh) → **Connect → Drivers** → copy connection string | `MONGODB_URI` |
| **Cloudinary** (gói Free) | Lưu ảnh sơ đồ, ảnh cột mốc; tự chuyển sang WebP | cloudinary.com → đăng ký (không cần thẻ) → Dashboard → copy *Cloud name*, *API Key*, *API Secret* | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Render** (Free web service) | Chạy NestJS | render.com → đăng nhập bằng GitHub → **New → Web Service** → chọn repo → Root Directory `backend` → Build `npm ci && npm run build` → Start `npm run start:prod` → điền biến môi trường | (điền trên Render) |
| JWT secret | Ký token đăng nhập admin | Tự sinh trên máy, không cần đăng ký: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` (chạy 2 lần, lấy 2 chuỗi) | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` |

Ghi chú:
- Render gói free **"ngủ" sau khoảng 15 phút không có ai dùng**, lần gọi đầu mất khoảng 30–60 giây. Khách **không bị ảnh hưởng**, vì khách đọc dữ liệu tĩnh đã xuất bản (xem PHAN-TICH-HE-THONG.md §13.2). Chỉ admin chờ lâu ở lần đăng nhập đầu.
- Không chọn Cloudflare R2 vì R2 yêu cầu thêm phương thức thanh toán dù dùng gói miễn phí. Cloudinary không cần thẻ.

---

## 6. Không cần

| Dịch vụ | Lý do không cần |
|---|---|
| Google Maps API | Tính phí, và không có sơ đồ trong nhà AEON. Sơ đồ là ảnh của mình |
| Tên miền riêng | Dùng `*.vercel.app` miễn phí. Muốn mã QR in ra trông đẹp hơn thì mua sau (khoảng 250k/năm) |
| Firebase / Supabase | Đã chọn NestJS + MongoDB cho giai đoạn 2 |
| Dịch vụ OCR riêng | Gemini đọc tên luôn |
| Tài khoản App Store / Google Play | Dùng web (PWA), không làm app cài đặt |

---

## Checklist trước khi code

- [ ] Lấy **Gemini API key**, giữ lại để tự dán vào `frontend/.env.local` sau khi dựng repo.
- [ ] (Khuyến nghị) Giới hạn key chỉ dùng **Generative Language API**.
- [ ] Xem hạn mức tại aistudio.google.com/rate-limit, ghi lại tên model Flash ổn định đang hiển thị.
- [ ] Đăng ký **Vercel Hobby** bằng GitHub.
- [ ] Đồng ý để tôi tạo **GitHub repo private `wayqr`** (hoặc tự tạo rồi gửi link).
- [ ] Chuẩn bị điện thoại test, cài giọng đọc tiếng Việt.

# Hướng dẫn sử dụng & kiểm thử WayQR

Tài liệu cho người vận hành (admin tòa nhà/TTTM) và người kiểm thử. Cách cài đặt xem `README.md`.

## 0. Chọn chế độ chạy

| Chế độ | Khi nào dùng | Dữ liệu lưu ở đâu |
|---|---|---|
| **File tĩnh** (`NEXT_PUBLIC_DATA_SOURCE=static`, mặc định) | Thử nhanh, không cần backend | `frontend/public/data/` (tòa nhà), `frontend/public/brands/uploaded/` (thư viện logo), `frontend/.data/feedback/` (góp ý) |
| **Backend** (`NEXT_PUBLIC_DATA_SOURCE=api`) | Dùng thật, nhiều admin, nhiều tòa nhà | MongoDB (tòa nhà, logo, góp ý, tài khoản) |

Chạy file tĩnh: `cd frontend` → `npm run dev` → mở http://localhost:3000.
Chạy backend: thêm `cd backend` → `npm run start:dev`, rồi đặt `NEXT_PUBLIC_DATA_SOURCE=api` trong `frontend/.env.local` và chạy lại `npm run dev`.

---

## 1. Khách (người đi trong tòa nhà)

### Chỉ cần camera điện thoại, không cần vào web trước
Mỗi mã QR chứa sẵn đường link đầy đủ, ví dụ `https://<tên-miền>/q/AEON1A`. Khách **không cần cài app, không cần đăng nhập, không cần mở trang web trước**:

1. Mở **camera** điện thoại (hoặc Zalo, Google Lens).
2. Hướng vào mã QR → điện thoại hiện đường link → **chạm vào link**.
3. Trình duyệt mở thẳng trang "Bạn đang ở · <vị trí>" → gõ nơi muốn đến.

| Điện thoại | Cách quét |
|---|---|
| iPhone (iOS 11+) | Camera gốc nhận QR sẵn → chạm vào thẻ vàng hiện ra |
| Android | Camera gốc (đa số máy), hoặc Google Lens, hoặc nút quét QR ở thanh tìm kiếm Google |
| Bất kỳ máy nào | Zalo → biểu tượng quét QR |

Tấm QR in ra đã ghi sẵn: "Mở camera điện thoại (hoặc Zalo) → hướng vào mã → chạm vào đường link hiện ra · Không cần cài app · Không cần đăng nhập". Dưới mã có **địa chỉ trang + mã chữ** (vd. `AEON1A`) cho máy không quét được.

**Điều kiện để camera mở được:** `NEXT_PUBLIC_APP_URL` phải là địa chỉ điện thoại truy cập được, **không phải `localhost`** (trang "In mã QR" có cảnh báo màu vàng nếu sai), rồi mới in mã.
- Dùng thật: triển khai lên tên miền HTTPS (vd. Vercel miễn phí, xem `docs/CHUAN-BI-DICH-VU.md`), đặt `NEXT_PUBLIC_APP_URL=https://<tên-miền>`, build lại, rồi in mã.
- Thử trong mạng nhà (máy tính và điện thoại cùng Wi-Fi): xem IP máy bằng `ipconfig` (dòng IPv4 của Wi-Fi), đặt `NEXT_PUBLIC_APP_URL=http://<IP-máy-tính>:3000` trong `frontend/.env.local`, **tắt và chạy lại** `npm run dev`, rồi mở trang "In mã QR" và quét trên màn hình bằng camera điện thoại. Không mở được thì kiểm tra: điện thoại cùng Wi-Fi, Windows Firewall cho phép Node.js, mạng công cộng/công ty có thể chặn máy nói chuyện với nhau → dùng điểm phát Wi-Fi của điện thoại.
- Đổi tên miền sau này thì **phải in lại** mã QR (link nằm trong mã).

### Các bước sau khi quét
1. **Mở trang vị trí** (thử trên máy tính: http://localhost:3000/q/AEON1A). Đầu trang hiện "Bạn đang ở · Cửa A – Tầng 1".
2. **Tìm nơi muốn đến**: gõ vào ô tìm kiếm. Không dấu, sai chính tả, viết tắt đều được (`hailidao` → Haidilao, `nha ve sinh`, `wc`, `ga ran`). Hoặc bấm nút danh mục (Nhà vệ sinh, Ăn uống…). Mỗi kết quả có **logo cửa hàng**, tầng, và nhãn "Gần nhất".
3. **Xem lộ trình**: danh sách chặng (đi bộ, thang cuốn/thang máy, tới nơi). Ở mục **Cách đi**, chọn **Nhanh nhất** (máy tự chọn), **Thang máy** (xe lăn, xe đẩy, người lớn tuổi), **Thang cuốn** (không muốn chờ thang máy) hoặc **Thang bộ** (chỉ hiện ở tòa nhà đã khai báo thang bộ). Lộ trình đổi ngay khi bấm.
4. Bấm **Bắt đầu đi**. Trên bản đồ: **kéo 1 ngón** để xem xung quanh, **2 ngón** (hoặc chạm 2 lần, nút **+ −**) để phóng to/thu nhỏ; bấm **Về giữa** (dưới bản đồ) để quay lại đúng đoạn đang đi. Sang bước mới bản đồ tự về giữa. Mỗi bước có mũi tên lớn, câu ngắn, cột mốc tô nổi và dòng "Tiếp theo". Bản đồ chỉ có chấm xanh (bạn), đường đi và cờ đỏ (nơi đến). Bấm **Tiếp** / **‹** để chuyển bước.
5. Đi lạc hoặc muốn tính lại từ chỗ đang đứng: bấm **Quét QR khác** rồi quét mã QR gần nhất — đường đi được tính lại, giữ nguyên nơi đến. Nếu trang mở bằng địa chỉ `http://` (khi thử trong mạng nhà), trình duyệt chặn camera trực tiếp → bấm **Chụp ảnh mã QR**: điện thoại mở camera gốc để chụp, máy tự đọc mã trong ảnh. Khi chạy thật trên `https://` thì quét trực tiếp được ngay.
5. Tới nơi: chấm **1–5 sao**, viết góp ý nếu muốn, bấm Gửi. Màn tìm kiếm còn có nút **Góp ý về WayQR**.
6. Góc phải trên cùng: **VI/EN** (đổi ngôn ngữ) và **AA** (chữ to).

## 2. Admin tòa nhà

Đăng nhập: http://localhost:3000/admin bằng **admin@gmail.com / 123** (cả chế độ file tĩnh và backend khi chạy thử). Trước khi đưa lên mạng thật, đổi `SEED_ADMIN_PASSWORD` thành mật khẩu mạnh (production bắt ≥ 8 ký tự).

### 2.1 Trang tòa nhà
- Thống kê: số tầng, điểm đến, mã QR, lỗi cần sửa.
- Nút **Góp ý của khách** · **In mã QR** · **Tải file JSON** · **Lưu vào dự án** (lưu = xuất bản cho khách).
- Bấm ✏️ trên từng tầng để mở trình biên tập.

### 2.2 Trình biên tập tầng (4 bước)
1. **Vùng đi được**: máy tự tô lối đi. Nếu tô thiếu hoặc thừa, sửa bằng 4 nút: Tô cả vùng, Cọ tô, Cọ xoá, Chặn cả vùng.
2. **Duyệt tên**: bấm "Tự dò ô cửa hàng", nhờ AI đọc tên nếu có Gemini key, rồi duyệt từng tên. Phím Enter = duyệt. Mỗi cửa hàng có khung **Logo hiển thị cho khách** (xem mục 3).
3. **QR & thang**: chấm vị trí dán mã QR. Thang cuốn đã có chiều mặc định (bên phải lên, bên trái xuống); sửa từng chiếc nếu thực tế khác. Có thang bộ cho khách dùng thì bấm **Thêm thang bộ**, chấm ở mỗi tầng và đặt **cùng tên cụm** (vd. TB1) cho cùng một cầu thang — khách sẽ có thêm lựa chọn "Thang bộ".
4. **Thử đường**: chọn QR và điểm đến để xem ngay câu hướng dẫn.

Sửa xong, quay lại trang tòa nhà và bấm **Lưu vào dự án**.

### 2.3 Góp ý của khách
Trang tòa nhà → **Góp ý của khách**: điểm trung bình, phân bố sao, lọc "Chưa xử lý" / "1–2 sao", đánh dấu đã xử lý, xoá.

### 2.4 In mã QR
Trang tòa nhà → **In mã QR** → in hoặc lưu PDF. Trước khi in mã thật, đặt `NEXT_PUBLIC_APP_URL` thành tên miền thật.

---

## 3. Logo cửa hàng & thư viện logo dùng chung

### Thứ tự hiển thị logo
1. Logo admin chọn cho cửa hàng (chọn từ thư viện hoặc tự tải lên).
2. Logo thương hiệu có sẵn (41 thương hiệu trong `frontend/public/brands/`, **tự khớp theo tên** ở mọi tòa nhà, ví dụ "KFC", "Highlands Coffee").
3. Logo/tên cắt đúng từ bản vẽ sơ đồ (cửa hàng chưa có logo riêng).
4. Tiện ích (WC, ATM, quầy thông tin…): biểu tượng dễ hiểu.

→ Không cửa hàng nào hiện icon chung chung.

### Đổi logo một cửa hàng
Trình biên tập tầng → bước **Duyệt tên** → bấm cửa hàng → khung **Logo hiển thị cho khách**:
- **Chọn từ thư viện**: mở thư viện gồm logo có sẵn và logo mà admin của **mọi tòa nhà** đã tải lên. Logo trùng tên cửa hàng hiện đầu tiên, có nhãn "Gợi ý". Có ô tìm kiếm không dấu.
- **Tải logo khác**: chọn ảnh PNG, JPG, WebP, SVG hoặc GIF, tối đa 5 MB. Máy tự thu nhỏ và vẽ lại ảnh (loại bỏ mã ẩn trong SVG), rồi **lưu vào thư viện dùng chung** theo tên cửa hàng, ví dụ "Phúc Long" → mã `phuc-long`. Tòa nhà khác có cửa hàng Phúc Long chỉ cần chọn trong thư viện. Tải lại logo cùng tên sẽ **cập nhật cho mọi tòa nhà** đang dùng.
- **Dùng logo mặc định**: bỏ logo đã chọn, quay về thứ tự ở trên.
- Xoá logo khỏi thư viện: bấm 🗑 ở góc ô logo trong thư viện (cần quyền xuất bản). Cửa hàng đang dùng logo đó tự quay về logo mặc định.

Cuối cùng bấm **Lưu vào dự án** để khách thấy logo mới.

### Thư viện lưu ở đâu
- Chạy backend: MongoDB, collection `brand_logos`, dùng chung cho mọi tòa nhà trên server.
- Chạy file tĩnh: `frontend/public/brands/uploaded/` (ảnh + `index.json`). **Commit thư mục này vào git** để máy khác và tòa nhà khác dùng lại.
- Thêm logo có sẵn bằng tay: chép file `<ten-thuong-hieu>.svg` hoặc `.png` vào `frontend/public/brands/`, ghi nguồn vào `SOURCES.json`, rồi chạy `npm run brands:index`.

### Bản quyền logo
Nguồn và giấy phép từng file ghi trong `frontend/public/brands/SOURCES.json`. Một số logo (Gong Cha, Haidilao, Bonchon, Crystal Jade, Xing Fu Tang, Phúc Long) là logo có bản quyền lấy từ Wikipedia theo diện "fair use". Chúng chỉ dùng để nhận diện cửa hàng trong đồ án. Khi triển khai thương mại, nên xin logo chính thức từ TTTM/cửa hàng và tải lên thay thế.

---

## 4. Danh sách kiểm thử (checklist)

### Tự động
| Lệnh | Kiểm tra |
|---|---|
| `cd frontend` → `npm run check` | typecheck + lint + 32 test, gồm thử **mọi QR → mọi điểm đến**, mỗi cách đi chỉ dùng đúng loại thang, cột mốc luôn ở phía trước, luật chiều thang cuốn, định dạng logo |
| `cd frontend` → `npm run build` | build production |
| `cd backend` → `npm run check` | typecheck + lint |
| `cd backend` → `npm run build` | build production |

### Bằng tay — khách
- [ ] `/q/AEON1A` hiện đúng vị trí "Cửa A – Tầng 1".
- [ ] Gõ `kfc`, `hailidao`, `nha ve sinh`, `starbuck` → ra đúng nơi, có logo.
- [ ] Chọn nơi ở tầng khác → lộ trình có bước thang cuốn/thang máy, "Tầng A → Tầng B".
- [ ] Đổi "Cách đi" sang Thang máy / Thang cuốn → lộ trình đổi theo, chỉ dùng đúng loại thang đó.
- [ ] Câu "... đi tới X (bên phải)" → X đúng là ở bên phải khi đi tới.
- [ ] Đi hết các bước → màn "đã đến", gửi 1–5 sao → "Cảm ơn bạn đã góp ý!".
- [ ] Đổi EN/VI, bật chữ to, xoay/thu nhỏ điện thoại → không vỡ giao diện.
- [ ] Di chuột lên mọi nút → con trỏ bàn tay + nút đổi màu.

### Bằng tay — admin
- [ ] Đăng nhập sai mật khẩu bị từ chối; đăng nhập đúng vào được.
- [ ] Biên tập viên sửa được nhưng không lưu được; quản lý tòa nhà lưu được.
- [ ] Bước "Duyệt tên": đổi tên, duyệt, đổi loại, đánh dấu cột mốc.
- [ ] **Chọn từ thư viện** → chọn logo → logo đổi ngay.
- [ ] **Tải logo khác** → thông báo "Đã lưu vào thư viện chung" → mở thư viện thấy logo vừa tải, nhãn "Gợi ý".
- [ ] Tải file sai loại (vd. .txt) → báo "Chỉ nhận ảnh PNG, JPG, WebP, SVG hoặc GIF".
- [ ] Xoá logo khỏi thư viện → cửa hàng quay về logo mặc định (sau khi tải lại trang).
- [ ] Bước "QR & thang": đổi chiều thang cuốn → bước "Thử đường" đổi theo.
- [ ] Lưu vào dự án → mở trang khách thấy thay đổi.
- [ ] Trang **Góp ý của khách**: thấy đánh giá vừa gửi, đánh dấu đã xử lý, xoá.

### Bằng tay — backend (khi chạy chế độ API)
- [ ] `GET http://localhost:4000/api/health` trả mã 200.
- [ ] Trang khách tải dữ liệu từ `localhost:4000` (xem tab Network).
- [ ] Logo tải lên ở tòa nhà A hiện trong thư viện khi sửa tòa nhà B.

# Đánh giá sơ đồ AEON Mall & quy trình admin tối giản (v3)

> Ảnh gốc: [samples/aeon-mall/](samples/aeon-mall/) (`floor-1.jpg` … `floor-5.jpg`)
> Ảnh thử nghiệm: [samples/aeon-mall/auto-detect/](samples/aeon-mall/auto-detect/)
> Cập nhật 25/11/2026:
> - v2: admin không vẽ đường, không nhập tỉ lệ, không chấm cửa, không căn tầng.
> - v3: thiết kế chi tiết công cụ **tô thêm / xoá vùng đi được**, và **AI ghi sẵn tên, admin duyệt**.

---

## 1. Tổng quan quy trình admin

```
① Tải ảnh tầng
② Xem vùng đi được máy tự tô → sửa bằng 4 công cụ (nếu cần)
③ Duyệt tên phòng/cửa hàng AI ghi sẵn → sửa chỗ sai
④ Chấm QR + chọn chiều thang cuốn
```

**Nguyên tắc an toàn (bắt buộc, không đổi):**

| Việc | Ai quyết định |
|---|---|
| Vị trí, vùng đi được, đường đi | **Thuật toán xác định** (màu ảnh, A\*) + admin sửa. **AI không bao giờ quyết định vị trí hay đường đi.** |
| Đọc tên phòng/cửa hàng | **AI gợi ý → admin duyệt.** Chưa duyệt thì không xuất bản |
| Danh mục (ăn uống, thời trang…) | Theo **màu ô** so với chú thích (xác định), admin sửa được |
| Thang máy, thang cuốn, WC, ATM | Tìm theo màu/hình icon chuẩn (xác định), admin xem lại |

Lý do: AI có thể sai. Đọc sai tên thì admin nhìn là thấy ngay và sửa trong 2 giây. Còn AI đặt sai vị trí hoặc sai đường đi thì khó phát hiện và nguy hiểm.

---

## 2. Vùng đi được: máy tô, admin sửa

### 2.1 Kết quả thử nghiệm trên ảnh AEON

| Ảnh | Kết quả |
|---|---|
| [tang4-dung.jpg](samples/aeon-mall/auto-detect/tang4-dung.jpg) | ✅ Máy tự tô gần đúng hết tầng 4, khoảng thông tầng bị loại ra đúng |
| [tang4-lot-vao-thong-tang.jpg](samples/aeon-mall/auto-detect/tang4-lot-vao-thong-tang.jpg) | ❌ Chỉnh nhạy quá thì lọt vào khoảng thông tầng, nên máy phải dùng mức an toàn (thà thiếu còn hơn lọt) |
| [tang1-dut-doan.jpg](samples/aeon-mall/auto-detect/tang1-dut-doan.jpg) | ⚠️ Tầng 1: máy tự tô bị thiếu nhiều |
| [tang1-sau-2-cu-bam-thung-son.jpg](samples/aeon-mall/auto-detect/tang1-sau-2-cu-bam-thung-son.jpg) | ✅ **Admin bấm "Tô cả vùng" 2 lần** là kín gần hết hành lang tầng 1, không lan ra ngoài trời, không lan vào cửa hàng |

### 2.2 Bốn công cụ sửa

Mỗi nút có **icon to + chữ**, dùng chuột hoặc ngón tay:

| Nút | Cách dùng | Khi nào dùng |
|---|---|---|
| 🪣 **Tô cả vùng** | Bấm 1 lần vào hành lang chưa tô → máy tô kín cả mảng hành lang cùng màu, tự dừng ở tường/cửa hàng | **Thiếu cả một đoạn hành lang** (như tầng 1). Dùng nhiều nhất |
| 🖌️ **Cọ tô** | Kéo ngón tay/chuột để tô; có 3 cỡ cọ Nhỏ/Vừa/To | Thiếu **chỗ nhỏ**: lối vào thang máy, lối vào WC, khe hở giữa hai mảng |
| 🧽 **Cọ xoá** | Kéo để xoá chỗ tô sai | Tô lấn vào cửa hàng, hoặc **cắt chỗ bị lọt** vào khoảng thông tầng |
| 🚫 **Chặn cả vùng** | Bấm 1 lần vào vùng không được đi (khoảng thông tầng, ngoài trời, khu kỹ thuật) → cả vùng bị chặn | Máy tô nhầm cả một vùng |

Thêm: **↶ Hoàn tác / ↷ Làm lại**, **🔍 Phóng to/thu nhỏ**, **👁 Ẩn/hiện lớp tô** (để nhìn ảnh gốc), **↺ Làm lại từ đầu tầng này**.

### 2.3 Máy giúp admin biết chỗ nào cần sửa

- **Màu đỏ** = lối đi chính, đã nối liền.
- **Màu cam** = mảng **tách rời**, chưa nối vào lối đi chính. Admin thấy cam là biết chỗ đó cần nối bằng cọ tô.
- **Danh sách cảnh báo** bên cạnh, bấm vào là bản đồ nhảy tới đúng chỗ. Ví dụ:
  - "Thang máy cạnh Highlands Coffee (Tầng 1) chưa nối với lối đi"
  - "KFC (Tầng 4) không có đường tới"
  - "Bảng QR Cửa A nằm ngoài vùng đi được"
- Nút **"Thử đường"**: bấm 2 điểm bất kỳ → hiện ngay đường đi để admin nhìn xem có hợp lý không.

### 2.4 Lưu ý kỹ thuật (cho dev)

- Lưu **3 lớp riêng**: `auto` (máy tô), `added` (admin tô thêm), `blocked` (admin chặn/xoá).
  - Vùng đi được cuối cùng = `(auto ∪ added) − blocked`.
  - **Chặn luôn thắng.**
  - Khi chạy lại nhận diện tự động (ví dụ đổi thuật toán), chỉ lớp `auto` bị thay. **Phần admin đã sửa không mất.**
- "Tô cả vùng" và "Chặn cả vùng" dùng flood-fill theo **màu ảnh gốc** với dung sai nhỏ. Màu khu kỹ thuật (xám đậm) và màu các ô cửa hàng **không bao giờ** được tô tự động.
- Lớp lưu dạng ảnh đen-trắng thu nhỏ (khoảng 4 px/ô), nén PNG, vài KB mỗi tầng.

---

## 3. Tên phòng / cửa hàng: AI ghi sẵn, admin duyệt

### 3.1 Cách làm để AI **chỉ đọc chữ, không đặt vị trí**

1. Máy (thuật toán màu, không phải AI) tự khoanh **từng ô cửa hàng/phòng** trên ảnh. Vị trí lấy từ đây, **chính xác tuyệt đối theo ảnh**.
2. Máy vẽ **số thứ tự lên từng ô** (1, 2, 3…), rồi gửi ảnh đã đánh số cho AI.
3. AI chỉ trả lời: **"Ô số 7 ghi chữ gì?"**, kèm mức chắc chắn. Kết quả trả về dạng JSON có cấu trúc cố định, được kiểm tra bằng Zod. Sai định dạng thì bỏ.
4. Vì AI không phải đoán toạ độ, AI **không thể đặt tên vào sai chỗ trên bản đồ**. Sai nhiều nhất là **đọc sai chữ**, và admin sửa lỗi này rất nhanh.

AI đọc được cả **tên dạng logo** (Galaxy Cinema, H&M, UNIQLO, TIMEZONE, tiNi World, 海底捞), là thứ OCR thông thường không đọc được.

### 3.2 Màn hình duyệt

```
┌───────────────────────────────────────────┬──────────────────────────────────┐
│                                           │  Tầng 4 · Đã duyệt 28/41         │
│      [Bản đồ tầng 4]                      │  [✔ Duyệt tất cả mục xanh]       │
│                                           │──────────────────────────────────│
│   ô đang chọn được viền đậm + phóng to    │ 🟢  7  KFC              Ăn uống ✔│
│                                           │ 🟢  8  CLOUD POT        Ăn uống ✔│
│                                           │ 🟡  9  CHILLI THAI   ✏️ Ăn uống  │
│                                           │ 🟡 12  POCKET TEA LEAF ✏️        │
│                                           │ ⚪ 15  (chưa đọc được) ✏️        │
│                                           │ ⛔ 21  Không phải điểm đến        │
└───────────────────────────────────────────┴──────────────────────────────────┘
```

| Màu | Ý nghĩa | Admin làm gì |
|---|---|---|
| 🟢 Xanh | AI chắc chắn | Liếc qua, bấm **"Duyệt tất cả mục xanh"** một lần |
| 🟡 Vàng | AI không chắc (chữ nhỏ, chữ nghiêng, chữ có dấu) | Bấm vào → bản đồ phóng tới ô đó → sửa hoặc giữ → **Enter** chuyển sang mục kế tiếp |
| ⚪ Trắng | AI không đọc được | Gõ tên, hoặc bấm **"Không phải điểm đến"** |
| ⛔ | Không phải điểm đến (ô trang trí, kho) | Ẩn khỏi tìm kiếm |

Thao tác bổ sung:
- **Gộp ô**: một cửa hàng bị máy cắt thành 2 ô → chọn 2 ô → "Gộp".
- **Thêm điểm**: máy bỏ sót một phòng → bấm "Thêm điểm" → chạm lên bản đồ → gõ tên.
- **Tên tiếng Anh và tên gọi khác** (ví dụ "WC" → "nhà vệ sinh, toilet"): AI gợi ý luôn, admin duyệt cùng lúc. Tên thương hiệu thì giữ nguyên.
- **Không được xuất bản khi còn mục 🟡 hoặc ⚪ chưa duyệt.**

Ước tính thời gian cho AEON 5 tầng (khoảng 150–180 ô): duyệt mục xanh mất vài giây mỗi tầng, mỗi mục vàng/trắng khoảng 5 giây → **khoảng 10–20 phút cho cả toà nhà**, so với 1–2 giờ nếu gõ tay toàn bộ.

### 3.3 Dùng AI nào (miễn phí)

| | Lựa chọn |
|---|---|
| Mô hình | **Gemini (bản Flash) qua Google AI Studio**, có gói miễn phí, đọc ảnh tốt, hỗ trợ trả JSON theo schema |
| Gọi từ đâu | **Route Handler của Next.js** (chạy phía server trên Vercel). API key nằm trong biến môi trường server, **không lộ ra trình duyệt**. Không cần NestJS cho tính năng này |
| Khi không có mạng / hết lượt miễn phí / chưa có key | Màn hình duyệt vẫn chạy, tất cả ô ở trạng thái ⚪ để admin gõ tay. Hoặc **dán danh sách tên** (từ website TTTM) rồi bấm lần lượt vào các ô |
| Lưu ý | Hạn mức gói miễn phí thay đổi theo thời gian. Dữ liệu gửi qua gói miễn phí có thể được Google dùng để cải thiện sản phẩm, nên **chỉ gửi ảnh sơ đồ công khai** |
| Chi phí khách dùng | **0**. AI chỉ chạy **một lần lúc admin nạp sơ đồ**. Khách quét QR và tìm đường không gọi AI |

---

## 4. Chấm QR + chiều thang cuốn

- **QR**: bấm vào chỗ dán → đặt tên ("Cửa A"). Hướng mặt máy tự tính; sai thì bấm xoay.
- **Thang cuốn**: máy tự tìm icon (màu cam) → admin bấm từng cái → chọn **⬆ Lên** / **⬇ Xuống**.

---

## 5. Khách sẽ thấy gì (minh hoạ)

Quét QR ở **Cửa A – Tầng 1** → chọn **KFC (Tầng 4)**:

1. ⬆ Đi thẳng tới **Highlands Coffee** ☕
2. ⬅ **Rẽ trái** tới **thang máy**
3. 🛗 Đi **thang máy lên Tầng 4**
4. ⬆ Ra khỏi thang máy, đi về phía **Galaxy Cinema** 🎬
5. 🏁 **KFC** ở **bên trái** bạn

Mỗi bước có bản đồ nhỏ với mũi tên vẽ sẵn đường đi.

---

## 6. Thay đổi kỹ thuật so với bản phân tích v1

| Phần | v1 | Hiện tại |
|---|---|---|
| Dữ liệu đường đi | Đồ thị node/edge vẽ tay | **Lưới vùng đi được** (3 lớp auto/added/blocked) |
| Tìm đường | Dijkstra trên đồ thị | **A\* trên lưới** + phạt ô sát tường + làm mượt thành đoạn thẳng |
| Khoảng cách | Mét/bước | **Không hiển thị**, chỉ dùng cột mốc |
| Cửa cửa hàng | Admin chấm | Điểm đi được gần nhất sát ô cửa hàng |
| Hướng QR | Admin kéo | Tự tính |
| Cột mốc | Admin gắn ⭐ | Tự chọn: ô lớn, thang máy, thang cuốn, quầy thông tin, WC gần chỗ rẽ |
| Tên điểm | Admin gõ | **AI đọc ô đã đánh số → admin duyệt** |
| AI | Không dùng | **Chỉ để đọc tên**, bắt buộc admin duyệt, không ảnh hưởng vị trí/đường đi |

### Giới hạn (ghi vào báo cáo đồ án)
- Tự nhận diện chạy tốt với **sơ đồ phẳng, tô màu** (AEON, Vincom, Lotte…). Với ảnh chụp hoặc bản vẽ đen trắng, admin sẽ dùng công cụ tô nhiều hơn.
- Cửa hàng có cửa ở phía khác với phía gần lối đi nhất thì đường dẫn tới cạnh gần nhất.

---

## 7. Cần thu thập tại AEON (một lần)

- [ ] Chiều của từng thang cuốn mỗi tầng.
- [ ] Vị trí dán QR: 5 cửa A–E, cạnh các cụm thang máy mỗi tầng, quầy thông tin.

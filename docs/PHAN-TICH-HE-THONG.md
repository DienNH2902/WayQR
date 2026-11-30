# WayQR — Phân tích hệ thống & thiết kế kỹ thuật

> Tài liệu nền tảng trước khi code. Mục tiêu: trả lời hết các câu hỏi "làm thế nào" về nghiệp vụ, định vị, dữ liệu bản đồ, thuật toán, UX, công nghệ, dịch vụ ngoài, AI, để lúc code không phải dừng lại suy nghĩ kiến trúc.
>
> Ngày lập: 25/11/2026 · Trạng thái: bản phân tích v1.1 (chưa có code)

---

## ✅ Quyết định đã chốt (25/11/2026)

| Chủ đề | Quyết định |
|---|---|
| Tòa nhà mẫu | **AEON Mall**, 5 tầng. Ảnh trong [samples/aeon-mall/](samples/aeon-mall/). Đánh giá chi tiết + quy trình admin tối giản: [DANH-GIA-SO-DO-AEON.md](DANH-GIA-SO-DO-AEON.md) |
| Ngôn ngữ | Mặc định **tiếng Việt**, có chọn **tiếng Anh**. Khung i18n phải mở rộng được cho ngôn ngữ khác **trên toàn hệ thống**: giao diện khách, giao diện admin, nội dung dữ liệu (tên điểm, tầng, nhãn QR) và câu hướng dẫn |
| Repo | **Một repo**, hai folder `frontend/` và `backend/`. Mỗi folder có **CLAUDE.md** riêng (context, luật, việc cần làm). Root có CLAUDE.md ngắn trỏ tới hai file kia |
| Phạm vi | Kiểu dữ liệu chừa sẵn nhiều khối nhà (`siteId?`), nhưng **trước mắt chỉ 1 tòa nhà** |
| Ưu tiên số 1 | **Luồng chính chạy trơn tru, chính xác tuyệt đối**: (a) admin nạp sơ đồ (MVP: đặt thẳng vào folder) + bổ sung dữ liệu, (b) chỉ đường cho khách |
| AI (v3) | **Chỉ dùng để đọc tên phòng/cửa hàng** (Gemini Flash gói miễn phí, gọi qua Route Handler Next.js). AI đọc chữ trong các ô đã được thuật toán màu khoanh và đánh số, **không bao giờ quyết định vị trí hay đường đi**. **Admin bắt buộc duyệt**, chưa duyệt hết thì không xuất bản. Không có AI thì admin gõ tay. Chi tiết: [DANH-GIA-SO-DO-AEON.md §3](DANH-GIA-SO-DO-AEON.md#3-tên-phòng--cửa-hàng-ai-ghi-sẵn-admin-duyệt) |
| Bổ sung (25/11/2026) | Thang cuốn mặc định **phải lên, trái xuống** (đủ trường hợp tầng thấp nhất/cao nhất/thang lẻ); **mọi cửa hàng có logo** (logo chính thức từ Wikimedia Commons, thiếu thì cắt từ bản vẽ); **đánh giá 1–5 sao + bình luận** của khách (backend module `feedback`, trang admin "Góp ý của khách") |
| Trạng thái code (25/11/2026) | **Đã triển khai** `frontend/` (khách + admin 4 tab + AI đọc tên + in QR + PWA + vi/en) và `backend/` (auth JWT, users, buildings, phân quyền). Dữ liệu mẫu AEON dựng bằng `npm run seed`. Hướng dẫn chạy: README.md |
| Admin UX (v3) | **Tải ảnh → xem/sửa vùng đi được máy tự tô** (4 công cụ: Tô cả vùng, Cọ tô, Cọ xoá, Chặn cả vùng) **→ duyệt tên AI ghi sẵn → chấm QR + chọn chiều thang cuốn**. Không vẽ đường, không nhập tỉ lệ, không chấm cửa, không căn tầng |
| Định tuyến (v2) | **A\* trên lưới vùng đi được**, tự nhận từ màu ảnh bằng thuật toán xác định, thay cho đồ thị vẽ tay. Hướng dẫn **chỉ dùng cột mốc**, không hiển thị mét/bước. **Các mục 4.3, 5.2, 6 bên dưới (đồ thị node/edge, tỉ lệ) được thay bằng [DANH-GIA-SO-DO-AEON.md §5](DANH-GIA-SO-DO-AEON.md#5-thay-đổi-kỹ-thuật-so-với-bản-phân-tích-v1)** |

---

## Mục lục

1. [Tóm tắt điều hành — 10 quyết định quan trọng nhất](#1-tóm-tắt-điều-hành--10-quyết-định-quan-trọng-nhất)
2. [Phân tích bài toán định vị trong nhà](#2-phân-tích-bài-toán-định-vị-trong-nhà)
3. [Nghiệp vụ: tác nhân, use case, luồng](#3-nghiệp-vụ-tác-nhân-use-case-luồng)
4. [Mô hình dữ liệu bản đồ (trái tim của hệ thống)](#4-mô-hình-dữ-liệu-bản-đồ-trái-tim-của-hệ-thống)
5. [Làm sao hệ thống "hiểu" sơ đồ tòa nhà](#5-làm-sao-hệ-thống-hiểu-sơ-đồ-tòa-nhà)
6. [Thuật toán tìm đường](#6-thuật-toán-tìm-đường)
7. [Sinh hướng dẫn từng bước (mũi tên + cột mốc)](#7-sinh-hướng-dẫn-từng-bước-mũi-tên--cột-mốc)
8. [Tìm kiếm thông minh](#8-tìm-kiếm-thông-minh)
9. [Mã QR: định dạng, in ấn, đặt vị trí](#9-mã-qr-định-dạng-in-ấn-đặt-vị-trí)
10. [UX cho khách: người lớn tuổi, trẻ nhỏ, low-tech](#10-ux-cho-khách-người-lớn-tuổi-trẻ-nhỏ-low-tech)
11. [Có cần AI không?](#11-có-cần-ai-không)
12. [Công nghệ & dịch vụ bên thứ ba (miễn phí)](#12-công-nghệ--dịch-vụ-bên-thứ-ba-miễn-phí)
13. [Kiến trúc theo giai đoạn: không backend → có backend](#13-kiến-trúc-theo-giai-đoạn-không-backend--có-backend)
14. [Cấu trúc thư mục Frontend (Next.js)](#14-cấu-trúc-thư-mục-frontend-nextjs)
15. [Backend NestJS (giai đoạn 2)](#15-backend-nestjs-giai-đoạn-2)
16. [TypeScript triệt để — quy tắc bắt buộc](#16-typescript-triệt-để--quy-tắc-bắt-buộc)
17. [Edge case & rủi ro](#17-edge-case--rủi-ro)
18. [Kiểm thử & đánh giá (cho đồ án)](#18-kiểm-thử--đánh-giá-cho-đồ-án)
19. [Lộ trình triển khai](#19-lộ-trình-triển-khai)
20. [Câu hỏi còn mở](#20-câu-hỏi-còn-mở)

---

## 1. Tóm tắt điều hành — 10 quyết định quan trọng nhất

| # | Quyết định | Lý do ngắn |
|---|---|---|
| 1 | **QR chính là "định vị"**. Mỗi mã QR gắn với *một điểm cố định đã biết toạ độ* trên sơ đồ + *hướng mặt người đứng đọc*. Không dùng GPS trong nhà. | GPS trong nhà lệch 10–50 m và **không biết tầng** — đúng như bạn gặp ở chung cư. QR cho vị trí chính xác 100% tại điểm quét. |
| 2 | **Ảnh sơ đồ chỉ để hiển thị; thứ để tìm đường là một ĐỒ THỊ (graph)** gồm điểm (node) và đoạn đi được (edge) vẽ chồng lên ảnh. | Máy tính không "đi" được trên ảnh. Mọi hệ thống indoor nav (Google Indoor, Apple IMDF, Mapwize…) đều dựa trên dữ liệu vector, không phải ảnh. |
| 3 | **Số hoá sơ đồ = trình biên tập (editor) do người làm, máy hỗ trợ** (human-in-the-loop). AI/xử lý ảnh chỉ *gợi ý*, admin luôn xác nhận. | Tự động hiểu sơ đồ kiến trúc vẫn là bài toán nghiên cứu chưa giải xong; sai một cạnh là chỉ đường xuyên tường. |
| 4 | **Ngay cả MVP không-backend vẫn cần làm editor** (chạy client, xuất file JSON) | Gõ tay toạ độ hàng trăm điểm vào JSON là không khả thi. Editor là công cụ để *bạn* tạo dữ liệu mẫu. |
| 5 | **Tìm đường chạy hoàn toàn trên trình duyệt** (Dijkstra, đồ thị vài trăm–vài nghìn node → < 10 ms). | Không cần server để chỉ đường → nhanh, miễn phí, chạy offline. |
| 6 | **Hướng dẫn theo cột mốc + mũi tên tương đối (trái/phải/thẳng)**, tính từ hình học của đường đi, *không cần la bàn*. | La bàn điện thoại trong nhà bị nhiễu bởi khung thép; hướng tương đối thì luôn đúng nếu người dùng đi theo bước trước. |
| 7 | **Định vị lại bằng "checkpoint"**: người dùng bấm "Tôi đã tới [mốc]" hoặc quét QR kế tiếp trên đường. Có nút **"Quét QR khác"** → quét QR gần nhất → tính lại đường. | Thay "tracking liên tục không chính xác" bằng "định vị rời rạc nhưng chính xác". |
| 8 | **PWA, không làm app native**. Khách chỉ cần camera mặc định → mở link. Cache offline dữ liệu tòa nhà. | Không bắt cài app = rào cản thấp nhất cho người lớn tuổi. Tầng hầm/thang máy thường mất sóng → cần offline. |
| 9 | **Tìm kiếm không cần AI**: chuẩn hoá tiếng Việt bỏ dấu + fuzzy search (Fuse.js) + từ đồng nghĩa/alias + danh mục. | Tập dữ liệu mỗi tòa nhà nhỏ (vài trăm điểm) → client-side fuzzy cho kết quả tức thì, chính xác, miễn phí. |
| 10 | **Kiến trúc Repository ở frontend**: `StaticRepository` (đọc JSON trong repo) ở giai đoạn 1 → `ApiRepository` (gọi NestJS) ở giai đoạn 2, **hooks/components không phải sửa**. Khi có backend, khách vẫn đọc **bản snapshot tĩnh đã publish** (CDN), chỉ admin gọi API. | Chuyển giai đoạn không phải viết lại; khách không bị ảnh hưởng khi server miễn phí "ngủ đông" (cold start). |

---

## 2. Phân tích bài toán định vị trong nhà

### 2.1 Vì sao GPS/Google Maps lệch trong nhà

- GPS cần tầm nhìn bầu trời. Trong nhà tín hiệu bị chặn và **phản xạ nhiều đường (multipath)** qua bê tông, kính → sai 10–50 m là bình thường.
- Điện thoại bù bằng định vị Wi-Fi/cell (dựa trên cơ sở dữ liệu của Google/Apple) → độ chính xác phụ thuộc mật độ dữ liệu, ở khu chung cư dày đặc thì nhảy sang lô bên cạnh — đúng hiện tượng bạn mô tả.
- **Không có thông tin tầng** (altitude GPS sai ±10–20 m, khác nhau 3–6 tầng). Với bệnh viện/TTTM, sai tầng = vô dụng.
- Trình duyệt chỉ cho `navigator.geolocation` (kết quả đã hợp nhất), **không cho truy cập dữ liệu Wi-Fi/BLE thô** → không thể tự làm Wi-Fi fingerprinting trên web.

### 2.2 Đánh giá các phương án định vị

| Phương án | Độ chính xác trong nhà | Chạy trên web? | Chi phí | Kết luận |
|---|---|---|---|---|
| GPS / Geolocation API | 10–50 m, không biết tầng | Có | 0 | ❌ Không dùng trong nhà. ⚠️ Có thể dùng *gợi ý* ở khuôn viên ngoài trời (giữa các khối nhà) khi `accuracy < 15 m`. |
| **QR làm điểm neo (anchor)** | **Chính xác tuyệt đối tại điểm quét, biết tầng** | Có (camera mặc định) | Chỉ tiền in | ✅ **Phương án chính.** |
| Xác nhận checkpoint thủ công ("Tôi đã tới…") | Chính xác nếu người dùng xác nhận đúng | Có | 0 | ✅ Kèm phương án chính. |
| PDR – đếm bước + la bàn (DeviceMotion/Orientation) | Sai ~5–10% quãng đường, hướng trôi do nhiễu từ | Có (iOS cần xin quyền) | 0 | ⚠️ Chỉ dùng **hiển thị tiến độ** ("đã đi ~18/25 bước"), *không* dùng để xác định vị trí. Giai đoạn 3, thử nghiệm. |
| Wi-Fi fingerprinting / Wi-Fi RTT | 2–5 m | ❌ Web không truy cập được; iOS cấm cả app native | Khảo sát tốn công | ❌ |
| BLE beacon | 1–3 m | ❌ Web Bluetooth không quét được trên iOS Safari | 5–15 USD/beacon + pin | ❌ Ngoài phạm vi đồ án. |
| Định vị bằng hình ảnh / AR (camera nhận diện cảnh) | Tốt nếu có model | Hạn chế (WebXR AR không hỗ trợ iOS Safari) | Cao, nặng | ❌ Hướng nghiên cứu tương lai. |

### 2.3 Chiến lược định vị được chọn: "Rời rạc nhưng chắc chắn"

```
[Quét QR tại Sảnh A]  ──►  biết chính xác: tòa nhà, tầng, node, hướng mặt
        │
        ▼
Đi theo bước 1 ──► bấm "Tiếp" / "Tôi đã tới Đài phun nước"  ──► vị trí = mốc đó
        │
        ▼
(Gặp QR khác trên đường?) ──► quét ──► vị trí cập nhật, tính lại đường nếu lệch
        │
        ▼
"Quét QR khác" ──► quét QR gần nhất ──► tính lại từ đầu
```

**Mẹo quan trọng — "hướng mặt" của QR**: khi admin đặt QR lên sơ đồ, lưu thêm `facingDeg` = hướng mà người đọc biển đang nhìn (tức hướng vuông góc ra khỏi tường). Nhờ đó bước đầu tiên nói được: *"Quay lưng lại bảng QR, đi thẳng"* hoặc *"Bảng QR ở trước mặt, rẽ trái"* — **không cần la bàn**. Đây là chi tiết giúp giải quyết triệt để vấn đề "người dùng không biết mình đang quay hướng nào" ở bước đầu.

> Về tracking liên tục: theo đúng yêu cầu "không đảm bảo thì thôi" — **không đưa vào MVP**. Thiết kế dữ liệu vẫn chừa chỗ (geo-reference cho tầng, trường `positionSource`) để sau này thêm PDR/GPS ngoài trời mà không phải đổi schema.

---

## 3. Nghiệp vụ: tác nhân, use case, luồng

### 3.1 Tác nhân & vai trò

| Vai trò | Mô tả | Giai đoạn |
|---|---|---|
| `VISITOR` (khách) | Ẩn danh, không đăng nhập. Quét QR, tìm, đi theo hướng dẫn. | 1 |
| `BUILDING_ADMIN` | Quản lý **một hoặc vài tòa nhà được giao**: upload sơ đồ, vẽ đồ thị, quản lý điểm đến, xuất QR, publish. | 1 (mock) / 2 (thật) |
| `BUILDING_EDITOR` (tuỳ chọn) | Sửa dữ liệu nhưng **không được publish** (cần admin duyệt). | 2 |
| `SUPER_ADMIN` | Tạo tòa nhà, tạo tài khoản admin, gán tòa nhà cho admin. | 2 |

Phân quyền theo 2 chiều: **vai trò** (làm được hành động gì) × **phạm vi** (trên tòa nhà nào: `user.buildingIds`).

### 3.2 Phân cấp không gian

```
Site (khuôn viên, tuỳ chọn — VD: Bệnh viện X gồm nhiều khối nhà)
 └── Building (Khối A)
      └── Floor (Tầng B1, 1, 2, …)   ← mỗi tầng 1 ảnh sơ đồ
           ├── Nodes  (waypoint, cửa, giao lộ, thang máy, cầu thang, QR…)
           ├── Edges  (đoạn đi được giữa 2 node)
           ├── POIs   (điểm đến: phòng, quầy, WC, khoa…)
           └── Landmarks (cột mốc dễ thấy: tượng, đài phun nước, quầy lễ tân…)
```

MVP: mỗi "tòa nhà" là một đơn vị; Site để ở mức tuỳ chọn (thêm trường `siteId?` sẵn trong type).

### 3.3 Use case

**Khách (VISITOR)**
- UC-V1 Quét QR → mở web → thấy *"Bạn đang ở: Sảnh chính – Tầng 1 – Bệnh viện X"* (kèm ảnh khu vực để xác nhận).
- UC-V2 Chọn điểm đến bằng: danh mục (WC, thang máy, quầy thuốc…), gợi ý phổ biến, tìm kiếm gõ tự do (không dấu, sai chính tả), (tuỳ chọn) nói.
- UC-V3 "Gần nhất": *WC gần nhất*, *lối ra gần nhất*, *ATM gần nhất*.
- UC-V4 Chọn chế độ: **Nhanh nhất** / **Không dùng cầu thang** (người già, xe lăn, xe đẩy).
- UC-V5 Đi theo từng bước: mũi tên lớn, câu ngắn, cột mốc, ảnh, số bước, đọc giọng nói.
- UC-V6 Xem bản đồ tổng (tầng hiện tại, đường đi, vị trí bước hiện tại).
- UC-V7 Bị lạc → quét QR gần nhất → tính lại.
- UC-V8 Đến nơi → "Điểm đến ở bên trái bạn" + đánh giá nhanh (👍/👎) để thu phản hồi.
- UC-V9 Chia sẻ đường đi (link chứa `from` + `to`).

**Admin**
- UC-A1 Đăng nhập, chọn tòa nhà được giao.
- UC-A2 Tạo/sửa tòa nhà, tầng (tên, thứ tự, chiều cao tầng).
- UC-A3 Upload ảnh sơ đồ tầng; (tuỳ chọn) nắn phối cảnh nếu là ảnh chụp.
- UC-A4 **Hiệu chỉnh tỉ lệ**: click 2 điểm đã biết khoảng cách thật → hệ thống tính mét/pixel.
- UC-A5 Vẽ đồ thị đường đi (node/edge), đánh dấu một chiều, cầu thang, thang máy, thang cuốn, khu hạn chế.
- UC-A6 Liên kết tầng: nối thang máy/cầu thang giữa các tầng.
- UC-A7 Quản lý POI: tên, alias, danh mục, tag, giờ mở cửa, ảnh, cửa vào (1 hoặc nhiều).
- UC-A8 Quản lý Landmark: tên, mức nổi bật (1–5), ảnh.
- UC-A9 Đặt điểm QR (node + hướng mặt) → **sinh mã QR + poster in**.
- UC-A10 **Thử đường (route tester)**: chọn A → B xem đường đi và các câu hướng dẫn được sinh ra — bắt lỗi trước khi publish.
- UC-A11 Kiểm tra dữ liệu (validator): node mồ côi, POI không tới được, tầng không có lối lên/xuống…
- UC-A12 Publish phiên bản (draft → published), rollback.
- UC-A13 Đóng tạm một đoạn/thang máy (bảo trì) → tự tránh khi tìm đường.
- UC-A14 (Giai đoạn 3) Thống kê: điểm đến hay tìm, từ khoá tìm không ra (→ thêm alias).

### 3.4 Luồng chính của khách

```mermaid
sequenceDiagram
  actor K as Khách
  participant Cam as Camera điện thoại
  participant W as Web WayQR (PWA)
  participant D as Dữ liệu tòa nhà (JSON tĩnh/CDN)
  K->>Cam: Quét QR trên biển
  Cam->>W: Mở https://wayqr.app/q/H7K2Q
  W->>D: Tải qr-index → building.json + ảnh tầng (cache offline)
  W-->>K: "Bạn đang ở Sảnh chính, Tầng 1" + ô tìm kiếm + danh mục
  K->>W: Gõ "nha ve sinh" / bấm chip "WC"
  W-->>K: Gợi ý: WC Tầng 1 (gần nhất, ~40 bước)...
  K->>W: Chọn
  W->>W: Dijkstra + sinh hướng dẫn (client)
  W-->>K: Bước 1/5: ⬆ Quay lưng lại bảng QR, đi thẳng ~20 bước tới Đài phun nước
  K->>W: Bấm "Tiếp" ... tới bước cuối
  W-->>K: 🏁 WC ở bên trái bạn
```

---

## 4. Mô hình dữ liệu bản đồ (trái tim của hệ thống)

### 4.1 Nguyên tắc

- **Toạ độ theo pixel của ảnh tầng** (gốc trên-trái, x sang phải, y xuống dưới). Đơn giản, không cần GIS.
- Mỗi tầng có `metersPerPixel` (từ bước hiệu chỉnh tỉ lệ) → đổi ra mét/bước chân.
- Các tầng **không bắt buộc căn chỉnh** với nhau: liên kết giữa tầng là **cạnh tường minh** (thang máy tầng 1 ↔ thang máy tầng 2). Vì vậy dùng Dijkstra (không cần heuristic xuyên tầng).
- Tuỳ chọn `geoReference` (3 điểm khống chế pixel ↔ lat/lng) để sau này chiếu GPS ngoài trời.
- Lấy cảm hứng từ chuẩn **Apple IMDF** và **OSM Simple Indoor Tagging** nhưng rút gọn; sau này có thể xuất GeoJSON.

### 4.2 Kiểu dữ liệu (TypeScript)

```ts
// ---- Branded IDs: không thể truyền nhầm FloorId vào chỗ cần NodeId ----
type Brand<T, B extends string> = T & { readonly __brand: B };
export type BuildingId = Brand<string, 'BuildingId'>;
export type FloorId    = Brand<string, 'FloorId'>;
export type NodeId     = Brand<string, 'NodeId'>;
export type EdgeId     = Brand<string, 'EdgeId'>;
export type PoiId      = Brand<string, 'PoiId'>;
export type QrCode     = Brand<string, 'QrCode'>;

export interface Point { readonly x: number; readonly y: number } // pixel trên ảnh tầng

// Nội dung đa ngôn ngữ: 'vi' bắt buộc, ngôn ngữ khác tuỳ chọn → thiếu thì fallback về 'vi'.
// Thêm ngôn ngữ mới = thêm vào SUPPORTED_LOCALES, không phải sửa schema.
export type Locale = 'vi' | 'en';                       // mở rộng sau: 'ko' | 'ja' | 'zh' ...
export type LocalizedText = { vi: string } & Partial<Record<Exclude<Locale, 'vi'>, string>>;
// Mọi trường hiển thị cho người dùng (Building.name, Floor.name, Poi.name, Poi.aliases, Landmark.name,
// QrAnchor.label…) dùng LocalizedText. Tên thương hiệu (KFC, H&M) chỉ cần điền 'vi'.

export interface Building {
  id: BuildingId;
  slug: string;                 // "benh-vien-x"
  name: string;
  address?: string;
  defaultLocale: 'vi' | 'en';
  floors: Floor[];
  version: number;              // tăng mỗi lần publish → cache busting
}

export interface Floor {
  id: FloorId;
  buildingId: BuildingId;
  name: string;                 // "Tầng 1", "Hầm B1"
  shortName: string;            // "1", "B1"
  level: number;                // -1, 0, 1, 2... (dùng để nói "lên/xuống")
  image: { src: string; width: number; height: number };
  metersPerPixel: number;
  geoReference?: GeoReference;
}

// Discriminated union — mỗi loại node có trường riêng
export type NavNode =
  | BaseNode & { kind: 'waypoint' }
  | BaseNode & { kind: 'door'; poiId?: PoiId }
  | BaseNode & { kind: 'connector'; connector: ConnectorKind; groupId: string } // cùng groupId = cùng 1 trục thang
  | BaseNode & { kind: 'entrance'; label: string };                             // cửa ra/vào tòa nhà

interface BaseNode { id: NodeId; floorId: FloorId; position: Point }

export type ConnectorKind = 'elevator' | 'stairs' | 'escalator' | 'travelator' | 'ramp';
// travelator = thang băng tải (AEON tầng 1↔2): dùng được với xe đẩy/xe lăn, thường một chiều như thang cuốn.

export interface Edge {
  id: EdgeId;
  from: NodeId;
  to: NodeId;
  bidirectional: boolean;       // thang cuốn = false
  kind: 'walk' | ConnectorKind;
  accessible: boolean;          // xe lăn đi được không (cầu thang = false)
  restricted?: 'staff' | 'closed';
  lengthMeters?: number;        // tự tính từ toạ độ nếu cùng tầng; với cạnh liên tầng có thể nhập
}

export type PoiCategory =
  | 'room' | 'toilet' | 'elevator' | 'stairs' | 'exit' | 'info' | 'cashier'
  | 'pharmacy' | 'food' | 'shop' | 'atm' | 'parking' | 'department' | 'cinema-hall' | 'other';

export interface Poi {
  id: PoiId;
  floorId: FloorId;
  name: string;                 // "Khoa Răng Hàm Mặt"
  aliases: string[];            // ["nha khoa", "răng", "RHM"]
  tags: string[];               // ["đau răng", "nhổ răng"]  ← tìm theo nhu cầu
  category: PoiCategory;
  entranceNodeIds: NodeId[];    // ≥1 cửa; route tới cửa gần nhất
  labelPosition: Point;
  polygon?: Point[];            // tô sáng phòng trên bản đồ
  photo?: string;
  openingHours?: OpeningHours;
  popularity?: number;          // ưu tiên trong gợi ý
}

export interface Landmark {
  id: string;
  floorId: FloorId;
  name: string;                 // "Đài phun nước", "Tượng Bác", "Quầy lễ tân"
  nodeId: NodeId;               // node gần nhất trên đồ thị
  position: Point;
  salience: 1 | 2 | 3 | 4 | 5;  // mức dễ thấy
  icon?: string;                // emoji/icon cho trẻ nhỏ: ⛲ 🗿 🛎️
  photo?: string;
}

export interface QrAnchor {
  code: QrCode;                 // mã ngắn in trên QR: "H7K2Q"
  buildingId: BuildingId;
  nodeId: NodeId;
  facingDeg: number;            // hướng người đọc biển đang nhìn (0 = lên trên ảnh, theo chiều kim đồng hồ)
  label: string;                // "Sảnh chính – cạnh quầy lễ tân"
  photo?: string;
  active: boolean;
}
```

> Ghi chú: các type trên sẽ được **sinh từ Zod schema** (`z.infer`) để vừa có type vừa validate JSON khi đọc vào — xem mục 16.

### 4.3 Quy tắc vẽ đồ thị (hướng dẫn cho admin — và cho chính bạn khi làm dữ liệu mẫu)

1. Đặt node ở **giữa hành lang**, tại **mọi giao lộ**, **mọi chỗ rẽ**, **trước mỗi cửa** POI, **trước cửa thang máy/cầu thang**.
2. Mỗi cạnh phải là **một đoạn thẳng đi được** — không xuyên tường.
3. Khu không gian mở (sảnh lớn, atrium, bãi xe): thêm **cạnh chéo** giữa các node để tránh đường zíc-zắc.
4. Thang máy: mỗi tầng 1 node `connector(elevator)` cùng `groupId`; cạnh giữa các tầng liền kề.
5. Cột mốc gắn vào node gần nhất, đặt `salience` thật lòng (đài phun nước = 5, cột điện = 1).
6. QR đặt ở: **mọi cửa vào**, **sảnh thang máy mỗi tầng**, **đầu cầu thang**, **giao lộ lớn** (để định vị lại).

### 4.4 Lưu trữ file (giai đoạn 1)

```
data/
  buildings/
    index.json                         # danh sách tòa nhà (slug, tên)
    qr-index.json                      # { "H7K2Q": { buildingSlug, nodeId } } — tra cứu nhanh
    benh-vien-x/
      building.json                    # Building + floors
      graph.json                       # nodes + edges của tất cả tầng
      pois.json
      landmarks.json
      qr-anchors.json
public/
  maps/benh-vien-x/
    floor-1.webp                       # ảnh tối ưu, ≤ 2000px cạnh dài, ~200–500 KB
    floor-2.webp
    photos/landmark-fountain.webp
```

---

## 5. Làm sao hệ thống "hiểu" sơ đồ tòa nhà

Đây là câu hỏi khó nhất, cần trả lời thẳng thắn.

### 5.1 Thực tế về "AI đọc sơ đồ kiến trúc"

- Sơ đồ có muôn kiểu: bản vẽ CAD đen trắng, sơ đồ TTTM màu mè, **sơ đồ thoát hiểm PCCC chụp bằng điện thoại**, ảnh scan mờ.
- Các mô hình nghiên cứu (CubiCasa5k, DeepFloorplan, Raster-to-Vector) được huấn luyện chủ yếu trên **căn hộ nhà ở**, chạy bằng Python/GPU, kết quả với TTTM/bệnh viện không đáng tin.
- LLM thị giác (Gemini, Claude, GPT) **đọc được chữ và hiểu bố cục chung**, nhưng **trả toạ độ pixel không chính xác** → không thể tin để tạo đồ thị đi lại.
- Một cạnh sai = chỉ người già đi xuyên tường/vào khu cấm. **Sai số không chấp nhận được.**

**⇒ Kết luận: số hoá = Editor thủ công là lõi, tự động hoá chỉ là gợi ý có thể chấp nhận/bỏ.** Đây cũng là cách các sản phẩm thương mại thật làm (họ có đội ngũ vẽ bản đồ).

### 5.2 Pipeline số hoá đề xuất

```
① Upload ảnh  →  ② Nắn phối cảnh (nếu ảnh chụp)  →  ③ Hiệu chỉnh tỉ lệ (2 điểm + khoảng cách thật)
      →  ④ [Gợi ý tự động] hành lang + nhãn phòng  →  ⑤ Admin vẽ/sửa node-edge, POI, mốc, QR
      →  ⑥ Validator  →  ⑦ Route tester  →  ⑧ Publish
```

| Bước | Cách làm | Công cụ (miễn phí) | Giai đoạn |
|---|---|---|---|
| ② Nắn phối cảnh | Admin kéo 4 góc sơ đồ trên ảnh chụp → biến đổi homography | OpenCV.js `warpPerspective` (hoặc tự viết ma trận 3×3 + canvas) | 2–3 |
| ③ Tỉ lệ | Click 2 điểm, nhập "12 m" → `metersPerPixel` | Tự viết | **1** |
| ④a Gợi ý hành lang | Nhị phân hoá → lấy vùng trống → **skeleton hoá** (Zhang-Suen) → tách điểm nhánh/điểm cuối thành node → đơn giản hoá (Douglas-Peucker) → đề xuất đồ thị | OpenCV.js (WASM, ~8 MB, tải lười) hoặc tự viết chạy trong Web Worker | 3 |
| ④b Gợi ý nhãn phòng | OCR chữ trên sơ đồ → vị trí + tên → đề xuất POI | **Tesseract.js** (hỗ trợ tiếng Việt `vie`, chạy trên trình duyệt) | 3 |
| ④c Phân loại thông minh | Gửi ảnh cho LLM thị giác: "liệt kê tên phòng, loại phòng, thang máy, WC" → **chỉ lấy danh sách & loại**, không lấy toạ độ; ghép với kết quả OCR | Gemini API free tier (tuỳ chọn) | 3 |
| ⑤ Editor | Canvas SVG chồng lên ảnh: chế độ *Thêm node / Nối cạnh / POI / Mốc / QR / Chọn-kéo*; phím tắt; snap thẳng hàng; undo/redo | React + SVG + `react-zoom-pan-pinch` | **1** |
| ⑥ Validator | Kiểm tra đồ thị liên thông; POI không tới được; tầng không có connector; cạnh dài bất thường; QR chưa có `facingDeg` | Tự viết (BFS) | **1** |
| ⑦ Route tester | Chọn A, B → vẽ đường + liệt kê câu hướng dẫn | Tái sử dụng engine của khách | **1** |

Ước lượng: một tầng TTTM trung bình ~40–80 node, vẽ tay bằng editor tốt mất **20–45 phút**. Chấp nhận được.

### 5.3 Nguồn sơ đồ để làm dữ liệu thử (miễn phí)

- **Sơ đồ thoát hiểm PCCC** treo ở mỗi tầng (bắt buộc theo quy định ở VN) → chụp thẳng, nắn lại. Nguồn tốt nhất cho chung cư/bệnh viện.
- Sơ đồ chỉ dẫn (directory) ở sảnh TTTM/rạp phim; website chính thức của TTTM thường có sơ đồ tầng.
- Tự vẽ bằng draw.io / Figma / Sweet Home 3D cho tòa nhà giả lập.
- **Khuyến nghị cho MVP**: làm 1 tòa nhà giả lập (VD "Trung tâm thương mại Demo", 2 tầng + 1 hầm) tự vẽ sạch sẽ + 1 tòa nhà thật (khu chung cư của bạn, từ sơ đồ PCCC) để demo thực địa.

---

## 6. Thuật toán tìm đường

### 6.1 Lựa chọn: Dijkstra với binary heap (tự viết, ~80 dòng TS)

- Đồ thị nhỏ (≤ vài nghìn node) → Dijkstra < 10 ms trên điện thoại yếu.
- A* không giúp nhiều vì tầng không căn chỉnh; Dijkstra **còn cho miễn phí khoảng cách tới mọi node** → dùng luôn cho "WC gần nhất" và sắp xếp gợi ý theo khoảng cách.
- Đích là POI có nhiều cửa → **đa đích**: dừng khi pop được node thuộc tập `entranceNodeIds`.
- Tự viết thay vì thư viện: kiểm soát type chặt, dễ thêm trọng số tuỳ biến, là phần "thuật toán" có giá trị trình bày trong đồ án.

### 6.2 Hàm chi phí (theo **thời gian**, không theo mét)

```
cost(edge, profile) =
  walk:       lengthMeters / walkSpeed                     (walkSpeed = 1.2 m/s; profile chậm = 0.8)
  stairs:     |Δlevel| × 20 s  (lên) / 15 s (xuống)        — profile 'accessible' → ∞ (loại bỏ)
  escalator:  |Δlevel| × 25 s                              — một chiều; 'accessible' → ∞
  elevator:   45 s (chờ, cộng 1 lần khi bước vào) + |Δlevel| × 5 s
  ramp:       lengthMeters / walkSpeed × 1.2
  restricted 'closed' | 'staff' → bỏ qua cạnh
+ phạt rẽ (tuỳ chọn): +2 s mỗi lần rẽ > 60° → đường ít rẽ hơn, dễ đi cho người già
```

Các hằng số đặt trong `constants/routing.ts`, chỉnh được.

**Profile**:
- `fastest` – mặc định.
- `accessible` – không cầu thang/thang cuốn, ưu tiên thang máy & dốc (người già, xe lăn, xe đẩy, hành lý).

### 6.3 Đầu vào/đầu ra của engine (thuần hàm, không phụ thuộc React → dễ unit test)

```ts
interface RouteRequest { from: NodeId; to: PoiId | NodeId; profile: 'fastest' | 'accessible' }
interface RouteResult {
  nodes: NodeId[];
  edges: EdgeId[];
  totalMeters: number;
  totalSeconds: number;
  floorsVisited: FloorId[];
}
type RouteOutcome =
  | { ok: true; route: RouteResult }
  | { ok: false; reason: 'NO_PATH' | 'NO_ACCESSIBLE_PATH' | 'UNKNOWN_NODE' };
```

Nếu `accessible` không có đường → báo rõ: *"Không có đường không cần cầu thang. Xem đường có cầu thang?"*.

---

## 7. Sinh hướng dẫn từng bước (mũi tên + cột mốc)

Đây là phần quyết định trải nghiệm. **Dùng template xác định (deterministic), không dùng AI sinh câu** — để câu chữ luôn nhất quán, không "bịa", phù hợp người lớn tuổi.

### 7.1 Thuật toán

1. **Rút gọn đường**: gộp các node gần thẳng hàng (góc lệch < 15°) thành một đoạn.
2. **Tính hướng đoạn**: `bearing = atan2(dy, dx)`.
3. **Tính góc rẽ** tại mỗi điểm nối: `Δ = normalize(bearing_out − bearing_in)` về (−180°, 180°].
4. **Phân loại**:

   | |Δ| | Hành động | Mũi tên |
   |---|---|---|
   | < 20° | Đi thẳng | ⬆ |
   | 20°–60° | Chếch trái/phải | ↖ ↗ |
   | 60°–135° | Rẽ trái/phải | ⬅ ➡ |
   | > 135° | Quay lại | ↩ |

   (Dấu của Δ: trục y ảnh hướng xuống ⇒ Δ > 0 là **rẽ phải**. Viết unit test riêng cho chỗ này vì rất dễ ngược.)
5. **Bước đầu tiên**: so `bearing` đoạn đầu với `QrAnchor.facingDeg`:
   - gần ngược hướng mặt → "Quay lưng lại bảng QR, đi thẳng"
   - gần cùng hướng mặt → "Đi về phía trước, qua bảng QR"
   - lệch ~90° → "Đứng nhìn bảng QR, rẽ tay trái/phải"
6. **Chuyển tầng**: chuỗi cạnh connector liên tiếp gộp thành 1 bước: *"Đi thang máy **lên Tầng 3**"* (so `level`). Bước kế: *"Ra khỏi thang máy, rẽ trái"* — hướng ra khỏi thang dùng `facingDeg` của node connector (thêm trường này giống QR) hoặc bỏ qua chữ "rẽ" nếu không có.
7. **Gắn cột mốc** cho mỗi bước (tại điểm quyết định, tức điểm phải rẽ):
   - Ứng viên: landmark trong bán kính R (~8 m) quanh điểm rẽ, trên cùng tầng.
   - Điểm = `salience × 2 − khoảngCách/4` + thưởng nếu landmark nằm **đúng phía rẽ**.
   - Chọn cao nhất → *"…tới **Đài phun nước** ⛲, rẽ phải"*.
   - Đoạn thẳng dài không có điểm rẽ: chèn mốc nhắc giữa đường *"Đi qua **Quầy lễ tân** 🛎️"* (để người dùng yên tâm mình đúng đường).
   - POI nổi bật (`popularity` cao, có tên dễ thấy) cũng có thể làm mốc: *"rẽ trái ở **Highlands Coffee**"*.
8. **Khoảng cách dễ hiểu**: hiển thị **số bước** (mét / 0.7, làm tròn 5) kèm mét: *"khoảng 30 bước (20 m)"*. Đoạn < 5 m: "vài bước".
9. **Đến nơi**: dùng tích có hướng giữa hướng đi cuối và vector tới `labelPosition` của POI → *"**Khoa Răng Hàm Mặt** ở **bên trái** bạn"*.
10. **Gộp bước quá ngắn** (< 3 m) vào bước kế bên để không có quá nhiều bước.

### 7.2 Mẫu câu (i18n key, không hard-code chuỗi trong logic)

```ts
type Instruction =
  | { type: 'start'; relation: 'back-to-sign' | 'facing-sign' | 'left-of-sign' | 'right-of-sign'; meters: number; landmark?: LandmarkRef }
  | { type: 'turn'; direction: TurnDirection; meters: number; landmark?: LandmarkRef }
  | { type: 'pass'; landmark: LandmarkRef }
  | { type: 'floor-change'; via: ConnectorKind; toFloor: FloorRef; direction: 'up' | 'down' }
  | { type: 'arrive'; side: 'left' | 'right' | 'ahead'; poi: PoiRef };
```

Engine trả về **mảng `Instruction` có cấu trúc**; tầng hiển thị dùng `formatInstruction(ins, locale)` → chuỗi + icon + câu đọc TTS. Tách như vậy giúp: đa ngôn ngữ, test dễ, đổi giọng văn không đụng thuật toán.

Ví dụ kết quả:
1. ⬆ Quay lưng lại bảng QR, đi thẳng khoảng **30 bước** tới **Đài phun nước** ⛲
2. ➡ **Rẽ phải**, đi khoảng **15 bước**
3. 🛗 Đi **thang máy** lên **Tầng 3**
4. ⬅ Ra khỏi thang máy, **rẽ trái**, đi qua **Quầy thuốc** 💊
5. 🏁 **Khoa Răng Hàm Mặt** ở **bên phải** bạn

---

## 8. Tìm kiếm thông minh

### 8.1 Yêu cầu

Người dùng gõ `nha ve sinh`, `toilet`, `wc`, `nhà vs`, `phong 101`, `p101`, `rang`, `đau răng`, `thu ngan`, gõ sai `thag may` → đều ra đúng.

### 8.2 Giải pháp (không cần AI, chạy client, < 5 ms)

1. **Chuẩn hoá tiếng Việt** (cả dữ liệu lẫn truy vấn):
   ```ts
   const normalizeVi = (s: string): string =>
     s.normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
   ```
2. **Mở rộng từ viết tắt / đồng nghĩa** (từ điển toàn cục + alias riêng từng tòa nhà):
   ```ts
   const SYNONYMS: Record<string, string[]> = {
     'nha ve sinh': ['wc', 'toilet', 'restroom', 'nha vs', 've sinh'],
     'thang may': ['elevator', 'lift', 'tm'],
     'phong': ['p', 'p.', 'room'],
     'loi ra': ['exit', 'cua ra', 'thoat hiem'],
     'thu ngan': ['tinh tien', 'thanh toan', 'cashier'],
     ...
   };
   ```
   Tiền xử lý truy vấn `p101` → `phong 101`.
3. **Fuzzy search với Fuse.js**: khoá có trọng số `name (3)`, `aliases (2)`, `tags (1.5)`, `categoryLabel (1)`; `threshold ~0.35`; `ignoreLocation: true`.
4. **Xếp hạng lai**: `điểm cuối = điểmFuse × 0.6 + gầnVịTrí × 0.3 + phổBiến × 0.1` — khoảng cách lấy từ một lần Dijkstra từ điểm xuất phát (đã nói ở 6.1).
5. **Tìm theo nhu cầu** (bệnh viện): đưa vào `tags` của POI các triệu chứng/nhu cầu (*đau răng → Khoa RHM*, *lấy thuốc → Nhà thuốc*, *đóng tiền → Thu ngân*). Đây là dữ liệu, admin nhập; không cần AI.
6. **Gợi ý khi chưa gõ gì**: chip danh mục lớn có icon (🚻 WC, 🛗 Thang máy, 🚪 Lối ra, ℹ️ Quầy thông tin, 💊 Nhà thuốc, 💵 Thu ngân…), "Phổ biến ở đây", "Đã tìm gần đây" (localStorage).
7. **"Gần nhất"**: bấm chip danh mục → tự chọn POI cùng danh mục có chi phí thấp nhất, hiển thị "gần nhất · ~40 bước" ở đầu.
8. **Không tìm thấy** → hiện danh mục + "Hỏi quầy thông tin gần nhất" (route tới POI `info`). Ghi log từ khoá (giai đoạn 2) để admin bổ sung alias.
9. **Tìm bằng giọng nói** (tuỳ chọn): Web Speech API `SpeechRecognition` — chỉ Chrome/Android hỗ trợ tốt, gửi âm thanh lên máy chủ Google; ẩn nút nếu trình duyệt không hỗ trợ.

---

## 9. Mã QR: định dạng, in ấn, đặt vị trí

### 9.1 Định dạng URL

```
https://<domain>/q/H7K2Q
```

- Dùng **mã ngắn ngẫu nhiên** (5–6 ký tự, bảng chữ không gây nhầm: bỏ 0/O, 1/I/L) thay vì nhét toàn bộ `building/floor/node` vào URL:
  - QR ít dữ liệu → **mật độ thấp, ô to, dễ quét từ xa**, quét được cả khi in nhỏ hoặc bị mờ.
  - **Di chuyển QR / sửa đồ thị không phải in lại**: chỉ đổi ánh xạ `code → nodeId`.
  - Vô hiệu hoá mã bị dán đè/hỏng (`active: false`).
- Giai đoạn 1 (không backend): ánh xạ nằm trong `qr-index.json` tĩnh — vẫn chạy bình thường.
- Trang `/q/[code]` có thể **sinh tĩnh** (`generateStaticParams`) cho mọi mã → chạy được trên hosting tĩnh, cache offline.
- Link chia sẻ đường: `/q/H7K2Q?to=<poiId>&p=accessible`.

### 9.2 Sinh QR & poster

- Thư viện `qrcode` (npm) sinh **SVG** (sắc nét khi in). Mức sửa lỗi **Q (25%)** → chịu được bẩn/xước, còn chỗ đặt logo nhỏ ở giữa.
- **Poster in (A5/A6)** sinh bằng trang React + CSS `@media print` (in ra PDF bằng trình duyệt — không cần thư viện):
  - Tên tòa nhà + **"Bạn đang ở đây: Sảnh chính – Tầng 1"**
  - QR lớn, dòng chữ **"Quét để tìm đường 📱"**
  - **Mã ngắn bằng chữ** `H7K2Q` + domain (để gõ tay nếu camera không quét được, và để người dùng thấy domain chính chủ — chống QR giả).
  - Sơ đồ mini với chấm "Bạn ở đây" (tuỳ chọn).
- Kích thước: quy tắc **cạnh QR ≥ khoảng cách quét / 10** → treo tường quét từ 1 m: tối thiểu 10 cm; cầm gần: 3–4 cm.
- Xuất hàng loạt: trang "In tất cả QR của tầng" (nhiều poster/trang).

### 9.3 Đặt QR ở đâu

Cửa vào tòa nhà · sảnh thang máy **mỗi tầng** · đầu/cuối cầu thang · giao lộ hành lang lớn · gần quầy thông tin · bãi xe (mỗi khu). Treo **ngang tầm mắt người lớn ~1.4 m** và có bản thấp hơn cho xe lăn/trẻ em ở điểm quan trọng.

### 9.4 Quét trong app

Nút **"Quét QR"** trong web (cho trường hợp "Quét QR khác"/định vị lại): dùng `BarcodeDetector` gốc nếu trình duyệt có, ngược lại dùng thư viện quét JS (VD `@yudiel/react-qr-scanner` hoặc `qr-scanner`). Quét được mã thuộc **cùng tòa nhà** → cập nhật vị trí ngay không tải lại trang; khác tòa nhà → hỏi xác nhận.

---

## 10. UX cho khách: người lớn tuổi, trẻ nhỏ, low-tech

### 10.1 Nguyên tắc

- **Một màn hình = một việc**. Chế độ dẫn đường hiển thị **một bước mỗi lần**.
- **Mũi tên to** (chiếm ~40% chiều cao màn hình), màu tương phản cao, chữ ≥ 20px, nút ≥ 56px.
- **Câu ngắn, động từ trước**: "Rẽ phải ở Đài phun nước".
- **Ảnh thật** của cột mốc/điểm rẽ (admin chụp) → hiệu quả nhất với người không đọc bản đồ.
- **Icon/emoji** cho mốc và danh mục (trẻ em, người không đọc tốt).
- **Đọc to** từng bước bằng Web Speech API `speechSynthesis` (`lang='vi-VN'`); nút 🔊 bật/tắt; phải gọi sau thao tác chạm của người dùng (giới hạn iOS). Nếu máy không có giọng tiếng Việt → ẩn nút hoặc đọc tiếng Anh nếu locale en.
- **Không bắt buộc xem bản đồ**: bản đồ là tab phụ "Xem bản đồ", không phải màn hình chính.
- **Không đăng nhập, không xin quyền vị trí**. Quyền camera chỉ xin khi bấm "Quét QR".
- Cỡ chữ A+/A++ (lưu localStorage), hỗ trợ dark mode, tôn trọng `prefers-reduced-motion`.
- **Thanh tiến độ** "Bước 2/5 · còn ~1 phút".
- Nút cố định: **◀ Bước trước · Tiếp ▶ · 📷 Quét QR khác**.

### 10.2 Màn hình

1. **Trang QR** `/q/[code]`: "Bạn đang ở: …" + ảnh khu vực → ô tìm kiếm lớn → chip danh mục → phổ biến.
2. **Xem trước đường**: thẻ tóm tắt "~3 phút · 180 bước · 1 lần đi thang máy", nút chọn chế độ (🚶 Nhanh nhất / ♿ Không cầu thang), nút lớn **"Bắt đầu"**.
3. **Dẫn đường** (từng bước) — mục 10.1.
4. **Bản đồ**: ảnh tầng + đường đi (polyline) + chấm bước hiện tại + phóng to/kéo; chuyển tầng bằng tab.
5. **Đến nơi**: 🎉 + "Đã đến" + 👍/👎 + "Tìm điểm khác".

### 10.3 Render bản đồ

- **SVG overlay trên ảnh**, `viewBox` = kích thước ảnh tầng → toạ độ pixel dùng trực tiếp, không quy đổi.
- Pan/zoom/pinch: `react-zoom-pan-pinch`.
- Không cần Google Maps/Mapbox (đắt, không có sơ đồ tòa nhà của bạn). Leaflet `CRS.Simple` là phương án thay thế nếu cần tile cho ảnh rất lớn — MVP không cần.

### 10.4 Offline / mạng yếu

- PWA với **Serwist** (kế nhiệm next-pwa) — cache app shell + JSON tòa nhà + ảnh tầng ngay khi mở từ QR đầu tiên (prefetch tất cả tầng của tòa nhà).
- Ảnh tầng WebP, ≤ 2000 px, `next/image` không dùng cho SVG overlay (dùng `<image>` trong SVG hoặc ảnh tĩnh đã tối ưu sẵn).
- Mục tiêu: mở trang từ QR **< 2 s trên 4G**, tổng tải lần đầu **< 1 MB**.

---

## 11. Có cần AI không?

**Không cần cho lõi hệ thống.** Mọi chức năng chính giải quyết tốt hơn bằng thuật toán xác định. Bảng đánh giá:

| Chỗ có thể dùng AI | Cần? | Lý do / Thay thế |
|---|---|---|
| Định vị | ❌ | QR + checkpoint chính xác hơn mọi mô hình. |
| Tìm đường | ❌ | Dijkstra là tối ưu chứng minh được. |
| Sinh câu hướng dẫn | ❌ | Template: nhất quán, không bịa, đa ngôn ngữ dễ. LLM có thể nói sai trái/phải — nguy hiểm. |
| Tìm kiếm | ❌ (MVP) | Chuẩn hoá + fuzzy + alias + tag đủ tốt. Có thể thêm semantic search (embedding đa ngôn ngữ chạy trên trình duyệt qua Transformers.js) ở giai đoạn 3 nếu muốn "điểm cộng". |
| **Hỗ trợ số hoá sơ đồ** | ⭐ **Tuỳ chọn – giá trị nhất** | OCR (Tesseract.js) + skeleton hoá hành lang (OpenCV.js) + LLM thị giác phân loại phòng → **gợi ý**, admin xác nhận. Đây là phần "AI" nên đưa vào đồ án để tăng điểm sáng tạo, đặt ở giai đoạn 3. |
| Dịch tên POI sang tiếng Anh | ⚠️ Tuỳ chọn | Dịch **một lần khi publish** (lưu kết quả), admin sửa lại; không dịch lúc khách dùng. |

Nếu dùng LLM: ưu tiên **Gemini API free tier** (Google AI Studio) cho chi phí 0. Lưu ý: hạn mức free tier thay đổi theo thời gian, và dữ liệu gửi qua free tier có thể được dùng để cải thiện sản phẩm → chỉ gửi ảnh sơ đồ công khai, không gửi dữ liệu nhạy cảm. Gọi từ **backend** (giấu API key), không gọi từ trình duyệt.

---

## 12. Công nghệ & dịch vụ bên thứ ba (miễn phí)

### 12.1 Frontend

| Hạng mục | Chọn | Ghi chú |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript strict** | Theo yêu cầu. Giai đoạn 1 có thể `output: 'export'` (tĩnh hoàn toàn). |
| UI | **Tailwind CSS + shadcn/ui** (Radix) | Miễn phí, accessible sẵn (focus, ARIA). |
| Icon | `lucide-react` + emoji cho mốc | |
| Validate dữ liệu | **Zod** | Nguồn sự thật cho type (`z.infer`). |
| Gọi API / cache | **TanStack Query** | Dùng ngay cả giai đoạn 1 (queryFn đọc static repository) → giai đoạn 2 chỉ đổi repository. |
| State phiên dẫn đường | **Zustand** (+ persist sessionStorage) | Reload trang không mất bước hiện tại. Đích/tuỳ chọn để trên URL. |
| Form admin | `react-hook-form` + `@hookform/resolvers/zod` | |
| Pan/zoom bản đồ | `react-zoom-pan-pinch` | |
| Fuzzy search | **Fuse.js** | |
| QR sinh | `qrcode` | SVG/PNG. |
| QR quét trong app | `BarcodeDetector` + polyfill/lib (`@yudiel/react-qr-scanner` hoặc `qr-scanner`) | |
| TTS | Web Speech API | Có sẵn trình duyệt. |
| PWA/offline | **Serwist** (`@serwist/next`) | |
| i18n (tuỳ chọn) | `next-intl` | vi mặc định, en sau. |
| OCR (gđ 3) | Tesseract.js | |
| Xử lý ảnh (gđ 3) | OpenCV.js trong Web Worker | Tải lười, chỉ trang editor. |
| Test | **Vitest** (engine), **Testing Library**, **Playwright** (E2E) | |
| Lint/format | ESLint `typescript-eslint` strict-type-checked + Prettier | |

### 12.2 Hạ tầng (miễn phí — kiểm tra lại hạn mức tại thời điểm triển khai)

| Nhu cầu | Lựa chọn | Lưu ý |
|---|---|---|
| Host frontend | **Vercel Hobby** hoặc **Cloudflare Pages** | Hobby dành cho dự án phi thương mại — phù hợp đồ án. HTTPS sẵn (bắt buộc cho camera/PWA). |
| Database (gđ 2) | **MongoDB Atlas M0** | Free 512 MB — dư cho đồ án. |
| Host backend (gđ 2) | Render free / Koyeb free | Render free **ngủ sau ~15 phút không dùng, khởi động lại mất ~30–60 s** → chính vì vậy khách phải đọc snapshot tĩnh, không gọi backend. |
| Lưu ảnh (gđ 2) | **Cloudinary free** hoặc **Cloudflare R2** (free 10 GB, không phí egress) | Cloudinary có resize/WebP tự động; R2 rẻ & đơn giản. Không lưu ảnh trong MongoDB. |
| Snapshot dữ liệu publish | Cùng storage trên (file JSON) | `published/{slug}/v{n}.json` + `latest.json`. |
| Domain | Subdomain miễn phí của Vercel/Cloudflare | Domain riêng ~250k/năm nếu muốn poster đẹp. |
| Analytics (tuỳ chọn) | Vercel Analytics free / Umami | Ẩn danh, không theo dõi vị trí. |
| Bản đồ nền | **Không cần** | Không dùng Google Maps API (tính phí, không có sơ đồ tòa nhà bạn). |

### 12.3 Phương án thay backend tự viết

Supabase/Firebase (free) có auth + DB + storage sẵn, giảm 60% công backend. Tuy nhiên yêu cầu của bạn là NestJS + MongoDB khi có backend → giữ NestJS; thiết kế repository ở frontend giúp đổi nguồn dữ liệu dễ dàng nếu sau này đổi ý.

---

## 13. Kiến trúc theo giai đoạn: không backend → có backend

### 13.1 Giai đoạn 1 — Frontend thuần (MVP)

```mermaid
flowchart LR
  subgraph Repo["Next.js repo"]
    D["data/buildings/*.json"]
    P["public/maps/*.webp"]
    SR["StaticBuildingRepository"]
    E["Engines: routing · instructions · search"]
    UI["Visitor pages /q/[code]"]
    ED["Admin editor (mock auth)"]
  end
  D --> SR --> UI
  E --> UI
  ED -- "Xuất JSON (download)" --> D
  UI -. "deploy tĩnh" .-> CDN["Vercel / Cloudflare Pages"]
```

- **Admin không có auth thật** → làm `MockAuthService` (user giả trong `data/mock-users.json`, role, `buildingIds`), lưu session ở localStorage. Toàn bộ guard/hook/role check **viết thật**, chỉ nguồn dữ liệu là giả → giai đoạn 2 thay `MockAuthService` bằng `ApiAuthService`.
- Editor lưu **bản nháp vào IndexedDB/localStorage** (không mất khi reload) và có nút **"Xuất JSON"** + **"Nhập JSON"**. Bạn tải file về, chép vào `data/buildings/<slug>/`, commit → deploy.
- Có thể ẩn khu admin ở production bằng biến môi trường `NEXT_PUBLIC_ENABLE_ADMIN`.

### 13.2 Giai đoạn 2 — Có backend

```mermaid
flowchart LR
  V["Khách (PWA)"] -- "đọc JSON đã publish" --> S[("Storage/CDN<br/>published/{slug}/latest.json + ảnh")]
  A["Admin (Next.js)"] -- "JWT" --> N["NestJS API"]
  N --> M[("MongoDB Atlas")]
  N -- "upload ảnh / ghi snapshot khi Publish" --> S
  V -. "ghi log tìm kiếm, feedback (không bắt buộc)" .-> N
```

**Mẫu "Publish snapshot"**: Admin sửa bản nháp (draft) trong MongoDB → bấm Publish → backend validate + gộp `building + graph + pois + landmarks + qr` thành **một file JSON** → ghi lên storage. Khách **chỉ đọc file đó** → nhanh, rẻ, offline tốt, không chịu cold start của server miễn phí, và bản đồ đang dùng không bao giờ bị "sửa dở".

Khi đó `qr-index` cũng là file tĩnh (`qr/{code}.json` hoặc một index chung). Trang `/q/[code]` chuyển sang render phía client (hoặc ISR) thay vì sinh tĩnh lúc build.

### 13.3 Giai đoạn 3 — Nâng cao
AI hỗ trợ số hoá · thống kê · đa ngôn ngữ · PDR hiển thị tiến độ · semantic search · khuôn viên nhiều tòa nhà + GPS gợi ý ngoài trời.

---

## 14. Cấu trúc thư mục Frontend (Next.js)

```
WayQR/                                  # 1 repo
├─ CLAUDE.md                            # ngắn: tổng quan + trỏ tới 2 CLAUDE.md con
├─ docs/
├─ backend/   (NestJS, có CLAUDE.md riêng — mục 15)
└─ frontend/  (Next.js, có CLAUDE.md riêng)
   ├─ CLAUDE.md
   ├─ data/                             # dữ liệu tĩnh giai đoạn 1 (xem 4.4)
├─ public/maps/…
├─ src/
│  ├─ app/                              # CHỈ routing + ghép layout, không chứa logic
│  │  ├─ (visitor)/
│  │  │  ├─ q/[code]/page.tsx           # vào từ QR
│  │  │  ├─ q/[code]/navigate/page.tsx  # dẫn đường từng bước
│  │  │  └─ b/[slug]/page.tsx           # vào tòa nhà không qua QR (chọn điểm xuất phát)
│  │  ├─ (admin)/admin/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ layout.tsx                  # <RequireAuth roles=[...]>
│  │  │  ├─ buildings/page.tsx
│  │  │  └─ buildings/[buildingId]/
│  │  │     ├─ floors/[floorId]/editor/page.tsx
│  │  │     ├─ pois/page.tsx
│  │  │     ├─ qr/page.tsx              # danh sách + in poster
│  │  │     └─ test-route/page.tsx
│  │  ├─ layout.tsx · not-found.tsx · error.tsx · manifest.ts
│  ├─ components/                       # component DÙNG CHUNG, không biết nghiệp vụ
│  │  ├─ ui/                            # shadcn: button, input, dialog, sheet…
│  │  └─ common/                        # PageHeader, EmptyState, ErrorState, Loading, BigActionButton…
│  ├─ features/                         # component + hook riêng theo tính năng
│  │  ├─ navigation/  (StepCard, DirectionArrow, ProgressBar, RouteSummary, LostButton…)
│  │  ├─ search/      (SearchBox, CategoryChips, SuggestionList…)
│  │  ├─ map/         (FloorMap, RouteOverlay, FloorTabs, YouAreHere…)
│  │  ├─ qr/          (QrScanner, QrPoster…)
│  │  └─ editor/      (EditorCanvas, Toolbar, NodeInspector, ScaleCalibrator, Validator panel…)
│  ├─ hooks/                            # hook dùng chung
│  │  ├─ queries/                       # custom hook gọi API: useBuilding, useQrAnchor, usePois, useSaveGraph…
│  │  ├─ useSpeech.ts · useMediaQuery.ts · useLocalStorage.ts
│  ├─ apis/                             # hàm gọi API theo resource (giai đoạn 2): buildings.api.ts, auth.api.ts…
│  ├─ constants/
│  │  ├─ endpoints.ts                   # API_ENDPOINTS.buildings.detail(id)…
│  │  ├─ query-keys.ts                  # khoá TanStack Query tập trung
│  │  ├─ routes.ts                      # ROUTES.visitor.qr(code)…
│  │  ├─ routing.ts                     # hằng số chi phí (tốc độ đi, thời gian chờ thang)
│  │  └─ roles.ts · permissions.ts
│  ├─ repositories/                     # NGUỒN DỮ LIỆU — đổi được
│  │  ├─ building.repository.ts         # interface BuildingRepository
│  │  ├─ static/static-building.repository.ts
│  │  ├─ api/api-building.repository.ts (gđ 2)
│  │  └─ index.ts                       # chọn impl theo env
│  ├─ services/                         # NGHIỆP VỤ thuần TS (không React) → unit test
│  │  ├─ routing/        (graph-builder.ts, dijkstra.ts, priority-queue.ts, cost.ts)
│  │  ├─ instructions/   (simplify-path.ts, turn.ts, landmark-picker.ts, instruction-builder.ts, format.ts)
│  │  ├─ search/         (normalize-vi.ts, synonyms.ts, search-engine.ts)
│  │  ├─ geometry/       (vector.ts, angle.ts)
│  │  ├─ map-validation/ (validate-graph.ts)
│  │  ├─ qr/             (qr-code.service.ts, short-code.ts)
│  │  └─ auth/           (auth.service.ts interface, mock-auth.service.ts, api-auth.service.ts, permission.service.ts)
│  ├─ lib/                              # hạ tầng: http-client.ts (fetch wrapper có type), query-client.ts, storage.ts, env.ts (zod validate env)
│  ├─ providers/                        # QueryProvider, AuthProvider, ThemeProvider
│  ├─ stores/                           # zustand: navigation-session.store.ts, editor.store.ts
│  ├─ schemas/                          # zod: building.schema.ts, graph.schema.ts, poi.schema.ts, qr.schema.ts, auth.schema.ts
│  ├─ types/                            # type suy ra từ schema + type chung (Result, Brand, ApiError)
│  ├─ i18n/                             # messages vi.json, en.json
│  └─ middleware.ts                     # gđ 2: chặn /admin khi chưa có cookie
└─ tests/ (e2e)
```

**Quy tắc phụ thuộc** (một chiều, để không rối):
```
app → features → components / hooks → repositories / services → schemas / types / lib / constants
```
- `services/` **không import React**. `components/` **không import repositories**. Chỉ `hooks/queries` chạm `repositories`.
- Xác thực & quyền: `AuthProvider` (context) + `useAuth()` + `usePermission('graph:publish', buildingId)` + component `<RequireAuth roles>` / `<Can permission>`. Ma trận quyền nằm ở `constants/permissions.ts`, dùng chung logic với backend (có thể tách package `shared` ở giai đoạn 2).

---

## 15. Backend NestJS (giai đoạn 2)

### 15.1 Module

| Module | Trách nhiệm |
|---|---|
| `auth` | Đăng nhập, JWT access (15 phút) + refresh (7 ngày, cookie httpOnly, xoay vòng), đăng xuất, `me` |
| `users` | CRUD user (SUPER_ADMIN), gán `buildingIds` |
| `buildings` | CRUD tòa nhà, tầng |
| `map-drafts` | Lưu đồ thị/POI/mốc/QR bản nháp theo tòa nhà; khoá lạc quan bằng `revision` |
| `uploads` | Nhận ảnh (multer, giới hạn loại/kích thước) → resize WebP (sharp) → storage |
| `qr-codes` | Sinh mã ngắn duy nhất, active/inactive |
| `publish` | Validate → dựng snapshot JSON → ghi storage → lưu lịch sử phiên bản, rollback |
| `analytics` (gđ 3) | Log tìm kiếm ẩn danh, feedback 👍/👎 |
| `ai-assist` (gđ 3) | Proxy gọi Gemini/OCR, giấu API key |
| `common` | Guards, decorators (`@Roles`, `@CurrentUser`), filters, interceptors, pipes |

Mỗi module: `*.schema.ts` (Mongoose) · `dto/` (class-validator) · `*.controller.ts` · `*.service.ts` · `*.repository.ts` (chỉ repository chạm Mongoose model) · `*.module.ts`.

### 15.2 Bảo mật & phân quyền

- `JwtAuthGuard` (global, có `@Public()` để mở) → `RolesGuard` → `BuildingScopeGuard` (đọc `:buildingId` từ route, kiểm tra `user.buildingIds` hoặc SUPER_ADMIN).
- Mật khẩu: argon2/bcrypt. Rate limit login (`@nestjs/throttler`). Helmet, CORS chỉ domain frontend.
- `ConfigModule` validate env bằng Zod/Joi.

### 15.3 Thiết kế collection MongoDB

| Collection | Ghi chú |
|---|---|
| `users` | email (unique), passwordHash, role, buildingIds[], refreshTokenHash |
| `buildings` | slug (unique), name, floors[] (nhúng — ít, luôn đọc cùng), publishedVersion |
| `map_drafts` | 1 document / tòa nhà: nodes[], edges[], pois[], landmarks[], revision, updatedBy — đọc/ghi cả cụm như editor dùng; giới hạn 16 MB thừa sức |
| `map_versions` | snapshot lịch sử: version, url, publishedBy, publishedAt |
| `qr_codes` | code (unique index), buildingId, nodeId, facingDeg, active |
| `search_logs` (gđ 3) | buildingId, normalizedQuery, resultCount, createdAt (TTL index 90 ngày) |

Tại sao nhúng đồ thị trong một document: editor luôn tải/lưu toàn bộ tầng/tòa nhà; tránh hàng nghìn document node nhỏ và join phức tạp.

---

## 16. TypeScript triệt để — quy tắc bắt buộc

**tsconfig**
```jsonc
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,     // arr[i] là T | undefined → hết lỗi undefined ngầm
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noPropertyAccessFromIndexSignature": true,
    "useUnknownInCatchVariables": true
  }
}
```

**ESLint** (`typescript-eslint` `strict-type-checked` + `stylistic-type-checked`): bật `no-explicit-any`, `no-unsafe-assignment/member-access/call/return/argument`, `no-floating-promises`, `switch-exhaustiveness-check`, `consistent-type-imports`, `no-non-null-assertion`.

**Quy ước**
- **Mọi dữ liệu từ ngoài vào (JSON tĩnh, API, localStorage, URL params) phải qua Zod `parse`** → `unknown` thành type an toàn. Import JSON trực tiếp sẽ cho type rộng/sai — không tin.
- Type sinh từ schema: `export type Poi = z.infer<typeof poiSchema>`; không khai báo 2 lần.
- Branded ID (mục 4.2) với Zod `.brand<'NodeId'>()`.
- Discriminated union + `switch` có `assertNever(x: never)` ở `default`.
- Lỗi nghiệp vụ trả `Result<T, E>` (`{ ok: true; value } | { ok: false; error }`) thay vì throw lung tung.
- `http-client` trả về `Promise<T>` đã validate bằng schema truyền vào: `get(url, schema)`.
- `catch (e: unknown)` → chuẩn hoá qua `toAppError(e)`.
- Không `as` ép kiểu trừ trong hàm brand/parse được kiểm soát.
- CI (GitHub Actions free): `tsc --noEmit` + `eslint` + `vitest` phải xanh.

---

## 17. Edge case & rủi ro

| Tình huống | Xử lý |
|---|---|
| Mã QR không tồn tại / đã vô hiệu | Trang lỗi thân thiện: "Mã này không còn dùng. Chọn tòa nhà / hỏi quầy thông tin" + link `/b/[slug]` nếu biết. |
| Đặt QR sai chỗ (admin nhầm) | Editor hiển thị QR trên bản đồ + ảnh; route tester từ mỗi QR; trang khách hiện ảnh khu vực để người dùng tự đối chiếu. |
| QR giả dán đè (lừa đảo) | Poster in rõ domain + mã chữ; web luôn hiển thị tên tòa nhà; mã bị báo cáo → `active:false`. |
| Không có đường (đồ thị đứt) | Validator chặn publish nếu POI không tới được; runtime báo lỗi + gợi ý quầy thông tin. |
| Thang máy bảo trì | Admin đóng cạnh (`restricted:'closed'`) → publish → tự tránh. |
| Người dùng không có đường accessible | Báo rõ, đề xuất đường có cầu thang. |
| Phòng nhiều cửa | `entranceNodeIds[]` + Dijkstra đa đích. |
| Không gian mở rộng | Cạnh chéo trong đồ thị (quy tắc 4.3). |
| Người dùng đi sai, không bấm "Tiếp" | Nút "Quét QR khác" luôn hiển thị; quét QR bất kỳ trên đường để tính lại. |
| Mất mạng tầng hầm | PWA cache; dữ liệu đã tải khi quét QR đầu. |
| Dữ liệu cũ trong cache sau khi publish | Snapshot có `version`; service worker dùng stale-while-revalidate cho JSON, ảnh có hash trong tên file. |
| iOS Safari: TTS cần thao tác người dùng, camera cần HTTPS | Kích hoạt TTS khi bấm "Bắt đầu"; luôn deploy HTTPS. |
| Máy yếu, màn hình nhỏ | Không dùng canvas/WebGL nặng; ảnh ≤ 500 KB; kiểm thử trên Android giá rẻ. |
| Tòa nhà nhạy cảm (bệnh viện) | Không thu vị trí, không đăng nhập khách, log ẩn danh, khu cấm (`staff`) không bao giờ xuất hiện trong đường đi. |
| Admin sửa đồng thời (gđ 2) | `revision` khoá lạc quan: lưu với revision cũ → 409 Conflict. |
| Ảnh tầng thay đổi kích thước sau khi đã vẽ | Chặn, hoặc yêu cầu căn lại bằng 2 điểm (tính scale + offset biến đổi toạ độ cũ). |

---

## 18. Kiểm thử & đánh giá (cho đồ án)

**Kiểm thử kỹ thuật**
- Unit (Vitest): Dijkstra (đường ngắn nhất, đa đích, một chiều, accessible, đóng cạnh), góc rẽ trái/phải (**test kỹ dấu trục y**), chọn landmark, chuẩn hoá tiếng Việt, search (bảng truy vấn → kết quả mong đợi), validator.
- Property test nhỏ: đường đi trả về luôn là chuỗi cạnh hợp lệ liên tiếp.
- E2E (Playwright): mở `/q/<code>` → tìm "wc" → bắt đầu → đi hết bước → màn "Đã đến"; chạy viewport di động.
- Lighthouse: Performance/Accessibility ≥ 90, PWA installable.

**Đánh giá người dùng (điểm cộng lớn cho đồ án)**
- Thử thực địa với 10–15 người (có người lớn tuổi): nhiệm vụ "tìm X từ QR Y".
- Đo: **tỉ lệ đến đúng**, **thời gian** so với không dùng app, số lần bấm "Quét QR khác", điểm **SUS** (System Usability Scale).
- So sánh: Google Maps trong cùng tòa nhà (minh hoạ vấn đề lệch vị trí ban đầu).

---

## 19. Lộ trình triển khai

| Sprint | Nội dung | Tiêu chí xong |
|---|---|---|
| **S0** (2–3 ngày) | Khởi tạo Next.js, TS strict, ESLint, Tailwind/shadcn, Vitest, cấu trúc thư mục, Zod schema + types, 1 tòa nhà mẫu JSON nhỏ viết tay (10 node) | `tsc`, `lint`, `test` xanh |
| **S1** (1 tuần) | Engine: graph builder, Dijkstra, cost, profile, instruction builder, normalize/search — **toàn bộ có unit test** | Test A→B ra đúng câu hướng dẫn |
| **S2** (1 tuần) | Trang khách: `/q/[code]`, tìm kiếm + chip, xem trước đường, dẫn đường từng bước, mũi tên, bản đồ SVG | Đi hết luồng trên điện thoại thật |
| **S3** (1–1.5 tuần) | **Editor**: upload ảnh (local), hiệu chỉnh tỉ lệ, vẽ node/edge, POI, mốc, QR + hướng mặt, liên kết tầng, validator, route tester, xuất/nhập JSON, mock auth + phân quyền | Tự số hoá được 1 tòa nhà thật 2 tầng |
| **S4** (1 tuần) | QR poster in, PWA offline, TTS, chế độ chữ lớn, "Quét QR khác" + quét trong app, deploy Vercel | Demo thực địa end-to-end |
| **S5** (2 tuần) | Backend NestJS: auth, users, buildings, map-drafts, uploads, qr-codes, publish snapshot; frontend chuyển sang `ApiRepository` + `ApiAuthService` | Admin thật đăng nhập, publish, khách đọc snapshot |
| **S6** (tuỳ chọn) | AI hỗ trợ số hoá (OCR + skeleton + Gemini), thống kê, đa ngôn ngữ, PDR tiến độ | Có demo "gợi ý tự động" |

Thứ tự ưu tiên: **engine → trang khách → editor** (engine là phần rủi ro thuật toán; editor là phần tốn công nhất).

---

## 20. Câu hỏi đã trả lời

Toàn bộ 5 câu hỏi đã được chốt. Xem bảng **"Quyết định đã chốt"** ở đầu tài liệu.

Hệ quả kỹ thuật:
- Repo gồm `frontend/` (Next.js) và `backend/` (NestJS), không có package `shared`. **Hợp đồng dữ liệu** giữa hai bên là định dạng snapshot JSON (mục 13.2). Định dạng này được mô tả trong tài liệu, frontend validate bằng Zod, backend validate bằng DTO/class-validator.
- i18n giao diện dùng `next-intl` (frontend) và `nestjs-i18n` cho thông báo lỗi API (giai đoạn 2). Nội dung dữ liệu dùng `LocalizedText`.
- Sprint S6 (AI) bị loại khỏi lộ trình chính.
- Sprint S3 (editor) làm theo **quy trình 5 bước** trong [DANH-GIA-SO-DO-AEON.md](DANH-GIA-SO-DO-AEON.md#5-quy-trình-admin-tối-giản-5-bước-mỗi-bước-một-màn-hình).

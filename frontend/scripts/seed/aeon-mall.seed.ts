import type { ConnectorKind, MaskEdit, PoiCategory } from '@/schemas/building.schema';

/**
 * Dữ liệu mẫu AEON Mall — nhập tay từ 5 ảnh sơ đồ (toạ độ pixel trên ảnh gốc).
 * Đây là thứ admin sẽ làm qua trình biên tập; ở giai đoạn 1 dev nhập sẵn.
 *
 * Thang cuốn: áp quy ước mặc định "bên phải lên, bên trái xuống" (services/map/escalator-defaults.ts).
 * Nếu thực tế khác, admin đổi chiều từng thang trong trình biên tập (tab "QR & thang").
 */

export interface SeedPoi {
  name: string;
  en?: string;
  cat: PoiCategory;
  x: number;
  y: number;
  landmark?: boolean;
  aliases?: string[];
  /** Không dò khung theo màu (điểm không có ô riêng, ví dụ cửa ra vào). */
  small?: boolean;
  /** Vùng logo trên bản vẽ [x0, y0, x1, y1] khi khác ô cửa hàng (vd. nhiều thương hiệu chung 1 khu). */
  logo?: [number, number, number, number];
}

export interface SeedConnector {
  kind: ConnectorKind;
  x: number;
  y: number;
  group?: string;
}

export interface SeedQr {
  code: string;
  label: string;
  en: string;
  x: number;
  y: number;
}

export interface SeedFloor {
  id: string;
  level: number;
  name: string;
  en: string;
  short: string;
  file: string;
  metersPerPixel: number;
  edits: MaskEdit[];
  pois: SeedPoi[];
  connectors: SeedConnector[];
  qrs: SeedQr[];
}

export interface SeedBuilding {
  slug: string;
  name: string;
  en: string;
  floors: SeedFloor[];
}

export const AEON_SEED: SeedBuilding = {
  slug: 'aeon-mall',
  name: 'AEON Mall',
  en: 'AEON Mall',
  floors: [
    {
      id: 'f1',
      level: 1,
      name: 'Tầng 1',
      en: 'Floor 1',
      short: '1F',
      file: 'floor-1.jpg',
      metersPerPixel: 0.26,
      edits: [
        // Máy chọn nhầm sân ngoài trời (cùng màu, diện tích lớn nhất) → chặn cả vùng.
        { t: 'block', x: 1000, y: 560 },
        // Tô các mảng hành lang trong nhà (ảnh tầng 1 độ phân giải thấp nên bị cắt vụn).
        { t: 'fill', x: 300, y: 400 },
        { t: 'fill', x: 790, y: 300 },
        { t: 'fill', x: 600, y: 365 },
        { t: 'fill', x: 760, y: 450 },
        { t: 'fill', x: 619, y: 386 },
        // Cọ tô nối các mảng (cọ chỉ tô lên nền xám, không tô lên cửa hàng).
        { t: 'brush', r: 8, pts: [595, 335, 715, 338] },
        { t: 'brush', r: 8, pts: [625, 402, 670, 402] },
        { t: 'brush', r: 8, pts: [645, 383, 645, 412] },
        { t: 'brush', r: 8, pts: [785, 328, 785, 356] },
        { t: 'brush', r: 8, pts: [575, 405, 600, 385] },
        { t: 'brush', r: 8, pts: [585, 410, 650, 410] },
        { t: 'brush', r: 8, pts: [795, 385, 780, 425] },
      ],
      pois: [
        { logo: [172, 338, 248, 400], name: 'UNIQLO', cat: 'fashion', x: 270, y: 330, landmark: true, aliases: ['uniqlo', 'quan ao'] },
        { name: 'Phúc Long', cat: 'food', x: 354, y: 305, aliases: ['tra', 'ca phe'] },
        { name: 'Highlands Coffee', cat: 'food', x: 444, y: 305, landmark: true, aliases: ['highland', 'cafe', 'ca phe'] },
        { name: 'Starbucks', cat: 'food', x: 330, y: 365, aliases: ['cafe', 'ca phe'] },
        { name: 'PNJ', cat: 'fashion', x: 371, y: 347, aliases: ['trang suc', 'vang bac'] },
        { name: 'TGKC', cat: 'fashion', x: 362, y: 387 },
        { name: 'Zhou Liu Fu', cat: 'fashion', x: 410, y: 360, aliases: ['trang suc'] },
        { name: 'Quầy thông tin', en: 'Information counter', cat: 'info', x: 448, y: 356, landmark: true },
        { name: 'Grand Hall', cat: 'event', x: 530, y: 363, landmark: true },
        { name: 'Joy Hall', cat: 'event', x: 650, y: 363, landmark: true },
        { name: 'Pedro', cat: 'fashion', x: 549, y: 296, aliases: ['giay', 'tui'] },
        { name: 'Charles & Keith', cat: 'fashion', x: 602, y: 304, aliases: ['giay', 'tui xach'] },
        { name: 'Lee', cat: 'fashion', x: 646, y: 296, aliases: ['jeans'] },
        { name: 'Gigi', cat: 'fashion', x: 681, y: 296 },
        { name: 'MLB', cat: 'fashion', x: 726, y: 296, aliases: ['mu', 'non'] },
        { name: 'Kinglomo', cat: 'fashion', x: 712, y: 336 },
        { name: 'AON Crocodile', cat: 'fashion', x: 703, y: 365 },
        { name: 'Gong Cha', cat: 'food', x: 746, y: 366, aliases: ['tra sua'] },
        { name: 'Watsons', cat: 'fashion', x: 329, y: 434, aliases: ['my pham', 'cham soc ca nhan'] },
        { name: 'Matsukiyo', cat: 'goods', x: 403, y: 433, aliases: ['my pham', 'duoc pham'] },
        { name: 'Adidas Concept Store', cat: 'fashion', x: 486, y: 435, aliases: ['adidas', 'giay the thao'] },
        { name: "Levi's", cat: 'fashion', x: 545, y: 434, aliases: ['levis', 'jeans'] },
        { name: 'Owndays', cat: 'fashion', x: 581, y: 430, aliases: ['kinh mat', 'mat kinh'] },
        { name: 'Aldo', cat: 'fashion', x: 616, y: 432, aliases: ['giay'] },
        { name: 'Giordano', cat: 'fashion', x: 669, y: 433 },
        { name: 'Himalaya', cat: 'goods', x: 703, y: 438 },
        { name: 'Megane Prince', cat: 'fashion', x: 732, y: 437, aliases: ['kinh mat', 'mat kinh'] },
        { name: 'Glam Beautique', cat: 'goods', x: 813, y: 441, aliases: ['my pham'] },
        { logo: [878, 352, 1012, 404], name: 'Siêu thị AEON', en: 'AEON Supermarket', cat: 'supermarket', x: 830, y: 300, landmark: true, aliases: ['aeon', 'sieu thi aeon'] },
        { name: 'Phòng y tế', en: 'Health station', cat: 'health', x: 418, y: 456 },
        { name: 'Nhà vệ sinh', en: 'Toilet', cat: 'toilet', x: 663, y: 494 },
        { name: 'ATM', cat: 'atm', x: 731, y: 470 },
        { name: 'Cửa A', en: 'Entrance A', cat: 'entrance', x: 505, y: 288, small: true, aliases: ['cong a', 'loi vao a'] },
        { name: 'Cửa B', en: 'Entrance B', cat: 'entrance', x: 784, y: 288, small: true, aliases: ['cong b', 'loi ra'] },
        { name: 'Cửa C', en: 'Entrance C', cat: 'entrance', x: 755, y: 486, small: true, aliases: ['cong c'] },
        { name: 'Cửa E', en: 'Entrance E', cat: 'entrance', x: 307, y: 288, small: true, aliases: ['cong e', 'loi vao'] },
      ],
      connectors: [
        { kind: 'elevator', x: 417, y: 276, group: 'TM1' },
        { kind: 'elevator', x: 821, y: 276, group: 'TM2' },
        { kind: 'elevator', x: 716, y: 498, group: 'TM3' },
        { kind: 'escalator', x: 423, y: 381 },
        { kind: 'escalator', x: 463, y: 381 },
        { kind: 'escalator', x: 757, y: 348 },
        { kind: 'travelator', x: 702, y: 385 },
      ],
      qrs: [
        { code: 'AEON1A', label: 'Cửa A – Tầng 1', en: 'Entrance A – Floor 1', x: 505, y: 270 },
        { code: 'AEON1B', label: 'Cửa B – Tầng 1', en: 'Entrance B – Floor 1', x: 784, y: 270 },
        { code: 'AEON1C', label: 'Cửa C – Tầng 1', en: 'Entrance C – Floor 1', x: 755, y: 503 },
        { code: 'AEON1E', label: 'Cửa E – Tầng 1', en: 'Entrance E – Floor 1', x: 307, y: 270 },
        { code: 'AEON1I', label: 'Quầy thông tin – Tầng 1', en: 'Information counter – Floor 1', x: 448, y: 356 },
      ],
    },
    {
      id: 'f2',
      level: 2,
      name: 'Tầng 2',
      en: 'Floor 2',
      short: '2F',
      file: 'floor-2.jpg',
      metersPerPixel: 0.2,
      edits: [
        // Hành lang phía tây (quanh khoảng thông tầng bên trái) bị máy tách rời → tô thêm và nối.
        { t: 'fill', x: 600, y: 368 },
        { t: 'fill', x: 465, y: 430 },
        { t: 'fill', x: 650, y: 487 },
        { t: 'fill', x: 450, y: 540 },
        { t: 'brush', r: 8, pts: [735, 372, 795, 372] },
        { t: 'brush', r: 8, pts: [755, 487, 825, 487] },
        { t: 'brush', r: 8, pts: [520, 372, 595, 372] },
        { t: 'brush', r: 5, pts: [520, 359, 600, 359] },
        { t: 'brush', r: 7, pts: [640, 484, 830, 484] },
        { t: 'brush', r: 6, pts: [895, 490, 940, 492] },
      ],
      pois: [
        { logo: [150, 330, 275, 418], name: 'H&M', cat: 'fashion', x: 440, y: 360, landmark: true, aliases: ['hm', 'h m', 'quan ao'] },
        { logo: [170, 482, 256, 568], name: 'Kohnan', cat: 'goods', x: 420, y: 520, landmark: true, aliases: ['do gia dung'] },
        { name: 'Opatra', cat: 'fashion', x: 516, y: 333 },
        { name: 'USPA', cat: 'fashion', x: 560, y: 335, aliases: ['us polo'] },
        { name: 'Fila', cat: 'fashion', x: 604, y: 335 },
        { name: 'Skechers', cat: 'fashion', x: 658, y: 335, aliases: ['giay'] },
        { name: 'Flying Tiger', cat: 'goods', x: 744, y: 335, aliases: ['flying tiger copenhagen'] },
        { name: 'Xtep', cat: 'fashion', x: 858, y: 335 },
        { name: 'Decathlon', cat: 'fashion', x: 956, y: 335, landmark: true, aliases: ['the thao', 'do the thao'] },
        { name: 'New Balance', cat: 'fashion', x: 1032, y: 342, aliases: ['giay'] },
        { name: 'Crocs', cat: 'fashion', x: 1083, y: 342, aliases: ['dep', 'giay'] },
        { name: "Swensen's", cat: 'food', x: 1067, y: 385, aliases: ['kem', 'swensens'] },
        { name: 'Xing Fu Tang', cat: 'food', x: 1068, y: 458, aliases: ['tra sua'] },
        { name: 'SJC', cat: 'fashion', x: 767, y: 395, aliases: ['vang', 'trang suc'] },
        { name: 'Dear Rosé', cat: 'fashion', x: 810, y: 425 },
        { name: 'Tân Tân Watch', cat: 'fashion', x: 876, y: 381, aliases: ['dong ho'] },
        { name: 'Kume', cat: 'fashion', x: 663, y: 471 },
        { name: 'Chako Lab', cat: 'fashion', x: 735, y: 471 },
        { name: 'Workshop JP', cat: 'service', x: 795, y: 467 },
        { name: 'Joven (ki-ốt)', en: 'Joven (kiosk)', cat: 'fashion', x: 858, y: 469 },
        { name: 'Stardust Hana', cat: 'fashion', x: 977, y: 471 },
        { name: 'Lemino', cat: 'fashion', x: 514, y: 529 },
        { name: 'Canifa', cat: 'fashion', x: 595, y: 529 },
        { name: 'Lamer', cat: 'fashion', x: 651, y: 540 },
        { name: 'Couple TX', cat: 'fashion', x: 695, y: 540 },
        { name: 'OLV', cat: 'fashion', x: 751, y: 529 },
        { name: 'iBasic', cat: 'fashion', x: 803, y: 518, aliases: ['do lot'] },
        { name: 'Joven', cat: 'fashion', x: 825, y: 518 },
        { name: 'Marc', cat: 'fashion', x: 858, y: 527 },
        { name: 'Hapas', cat: 'fashion', x: 900, y: 527, aliases: ['tui xach'] },
        { name: 'Pucini', cat: 'fashion', x: 969, y: 527 },
        { name: 'Mắt Việt', cat: 'fashion', x: 1013, y: 534, aliases: ['kinh mat', 'mat kinh'] },
        { name: 'Sline Fashion', cat: 'fashion', x: 1052, y: 535 },
        { name: 'Elmich', cat: 'goods', x: 1088, y: 535, aliases: ['do gia dung', 'noi chao'] },
        { logo: [1218, 412, 1396, 476], name: 'Siêu thị AEON', en: 'AEON Supermarket', cat: 'supermarket', x: 1150, y: 430, landmark: true, aliases: ['aeon', 'sieu thi aeon'] },
        { name: 'Nhà vệ sinh (phía tây)', en: 'Toilet (west)', cat: 'toilet', x: 523, y: 603 },
        { name: 'Nhà vệ sinh (giữa)', en: 'Toilet (central)', cat: 'toilet', x: 851, y: 603 },
        { name: 'Phòng mẹ & bé', en: 'Baby care room', cat: 'baby-care', x: 488, y: 600 },
      ],
      connectors: [
        { kind: 'elevator', x: 512, y: 301, group: 'TM1' },
        { kind: 'elevator', x: 1072, y: 300, group: 'TM2' },
        { kind: 'elevator', x: 925, y: 611, group: 'TM3' },
        { kind: 'escalator', x: 480, y: 424 },
        { kind: 'escalator', x: 561, y: 378 },
        { kind: 'escalator', x: 979, y: 391 },
        { kind: 'escalator', x: 921, y: 472 },
      ],
      qrs: [{ code: 'AEON2T', label: 'Sảnh thang máy – Tầng 2', en: 'Elevator lobby – Floor 2', x: 512, y: 301 }],
    },
    {
      id: 'f3',
      level: 3,
      name: 'Tầng 3',
      en: 'Floor 3',
      short: '3F',
      file: 'floor-3.jpg',
      metersPerPixel: 0.2,
      edits: [],
      pois: [
        { logo: [142, 316, 218, 362], name: 'Aeon Fantasy', cat: 'entertainment', x: 368, y: 300, landmark: true, aliases: ['khu vui choi', 'tro choi'] },
        { logo: [236, 324, 350, 364], name: 'Kidzoona', cat: 'entertainment', x: 368, y: 330, aliases: ['khu vui choi tre em'] },
        { logo: [136, 378, 222, 412], name: 'Molly Fantasy', cat: 'entertainment', x: 368, y: 410 },
        { logo: [236, 378, 348, 414], name: 'Dynalecx Paradise', cat: 'entertainment', x: 368, y: 430 },
        { logo: [160, 458, 298, 580], name: 'Cửu Vân Long Premium', cat: 'food', x: 360, y: 470, landmark: true, aliases: ['cuu van long'] },
        { name: 'Pepper Lunch', cat: 'food', x: 444, y: 337 },
        { name: 'Kohaku Sushi', cat: 'food', x: 585, y: 320, aliases: ['sushi'] },
        { name: 'Hachiban Ramen', cat: 'food', x: 675, y: 320, aliases: ['ramen', 'mi'] },
        { name: 'Quiches Ice Cream', cat: 'food', x: 744, y: 337, aliases: ['kem'] },
        { name: 'Groot', cat: 'entertainment', x: 827, y: 340 },
        { name: 'Texas Chicken', cat: 'food', x: 884, y: 320, aliases: ['ga ran'] },
        { name: 'My Kingdom', cat: 'goods', x: 967, y: 319, aliases: ['do choi'] },
        { name: 'NShop Game Hobby', cat: 'goods', x: 1048, y: 340, aliases: ['do choi', 'game'] },
        { name: 'tiNi Store', cat: 'entertainment', x: 1169, y: 332 },
        { name: 'Bigfun', cat: 'food', x: 444, y: 388 },
        { name: 'Kim Bảo Handmade', cat: 'goods', x: 653, y: 466 },
        { name: 'Workshop Dexnol', cat: 'service', x: 697, y: 466 },
        { name: 'Sugark', cat: 'food', x: 892, y: 373 },
        { name: 'Baa Baby', cat: 'fashion', x: 1081, y: 410, aliases: ['do tre em'] },
        { name: 'Rabity', cat: 'fashion', x: 1081, y: 448, aliases: ['do tre em'] },
        { name: 'ATZ Organic', cat: 'goods', x: 1128, y: 400 },
        { name: 'Poongsan & Boss', cat: 'fashion', x: 1160, y: 388 },
        { name: 'Deer Store', cat: 'goods', x: 1140, y: 452 },
        { logo: [1318, 282, 1446, 410], name: 'tiNi World', cat: 'entertainment', x: 1240, y: 300, landmark: true, aliases: ['tini', 'khu vui choi tre em'] },
        { logo: [1290, 466, 1428, 514], name: 'Haidilao', cat: 'food', x: 1250, y: 450, landmark: true, aliases: ['hai di lao', 'lau hai di lao', 'lau'] },
        { name: 'Xiang Xiang', cat: 'food', x: 1232, y: 577, aliases: ['lau'] },
        { name: 'Shogun', cat: 'food', x: 465, y: 526, aliases: ['nuong'] },
        { name: 'Gogi House', cat: 'food', x: 626, y: 526, aliases: ['nuong han quoc'] },
        { name: 'Kichi-Kichi', cat: 'food', x: 734, y: 526, aliases: ['lau bang chuyen'] },
        { name: 'City Game Plus', cat: 'entertainment', x: 823, y: 524 },
        { name: 'The Pizza Company', cat: 'food', x: 889, y: 524, aliases: ['pizza'] },
        { name: 'Crystal Jade', cat: 'food', x: 988, y: 526 },
        { name: 'Snack Kingdom', cat: 'food', x: 1049, y: 526 },
        { name: 'Photo Time', cat: 'entertainment', x: 1110, y: 526, aliases: ['chup anh'] },
        { name: 'Nhà vệ sinh (phía tây)', en: 'Toilet (west)', cat: 'toilet', x: 524, y: 605 },
        { name: 'Nhà vệ sinh (giữa)', en: 'Toilet (central)', cat: 'toilet', x: 857, y: 605 },
        { name: 'Phòng mẹ & bé', en: 'Baby care room', cat: 'baby-care', x: 488, y: 602 },
      ],
      connectors: [
        { kind: 'elevator', x: 510, y: 300, group: 'TM1' },
        { kind: 'elevator', x: 1080, y: 299, group: 'TM2' },
        { kind: 'elevator', x: 930, y: 613, group: 'TM3' },
        { kind: 'escalator', x: 562, y: 381 },
        { kind: 'escalator', x: 521, y: 469 },
        { kind: 'escalator', x: 926, y: 381 },
        { kind: 'escalator', x: 993, y: 415 },
      ],
      qrs: [{ code: 'AEON3T', label: 'Sảnh thang máy – Tầng 3', en: 'Elevator lobby – Floor 3', x: 510, y: 300 }],
    },
    {
      id: 'f4',
      level: 4,
      name: 'Tầng 4',
      en: 'Floor 4',
      short: '4F',
      file: 'floor-4.jpg',
      metersPerPixel: 0.2,
      edits: [],
      pois: [
        { logo: [164, 348, 396, 482], name: 'Galaxy Cinema', cat: 'cinema', x: 430, y: 420, landmark: true, aliases: ['galaxy', 'rap phim', 'xem phim'] },
        { name: 'Manwah Taiwanese Hotpot', cat: 'food', x: 627, y: 322, aliases: ['manwah', 'lau dai loan', 'lau'] },
        { name: 'Spicy Box', cat: 'food', x: 853, y: 315 },
        { name: 'Bonchon', cat: 'food', x: 941, y: 315, aliases: ['ga ran'] },
        { name: 'Miniso', cat: 'goods', x: 1015, y: 315 },
        { name: 'Minigood', cat: 'goods', x: 1175, y: 324 },
        { name: 'Shuyi', cat: 'food', x: 816, y: 384, aliases: ['tra sua'] },
        { name: 'Dairy Queen', cat: 'food', x: 880, y: 385, aliases: ['kem'] },
        { name: 'Pocket Tea Leaf', cat: 'food', x: 922, y: 378, aliases: ['tra'] },
        { name: 'Camellia Coffee & Tea', cat: 'food', x: 951, y: 404, aliases: ['ca phe', 'tra'] },
        { name: 'Igelato', cat: 'food', x: 948, y: 450, aliases: ['kem'] },
        { name: 'Siam Sugar', cat: 'food', x: 882, y: 465 },
        { name: 'Kem Tràng Tiền', cat: 'food', x: 808, y: 464, aliases: ['kem'] },
        { name: 'Smart RO', cat: 'goods', x: 592, y: 466 },
        { name: 'Pokemon Mezastar', cat: 'entertainment', x: 1135, y: 371 },
        { name: 'Karofi', cat: 'goods', x: 1143, y: 463 },
        { logo: [1262, 402, 1492, 472], name: 'Timezone', cat: 'entertainment', x: 1378, y: 440, landmark: true, aliases: ['khu vui choi', 'game'] },
        { name: 'Lisa Nail Spa', cat: 'service', x: 1292, y: 526, aliases: ['lam mong', 'nail'] },
        { name: 'Thai Express', cat: 'food', x: 516, y: 530, aliases: ['do thai'] },
        { name: 'KFC', cat: 'food', x: 607, y: 530, landmark: true, aliases: ['ga ran'] },
        { name: 'Cloud Pot', cat: 'food', x: 716, y: 530, aliases: ['lau'] },
        { name: 'Chilli Thái', cat: 'food', x: 861, y: 530, aliases: ['do thai', 'chilli thai'] },
        { name: 'Pizza Hut', cat: 'food', x: 1000, y: 530, landmark: true, aliases: ['pizza'] },
        { name: 'Fahasa', cat: 'goods', x: 1118, y: 530, landmark: true, aliases: ['nha sach', 'sach'] },
        { name: 'Photo Objet', cat: 'entertainment', x: 460, y: 595, aliases: ['chup anh'] },
        { name: 'Nhà vệ sinh (phía tây)', en: 'Toilet (west)', cat: 'toilet', x: 539, y: 599 },
        { name: 'Nhà vệ sinh (giữa)', en: 'Toilet (central)', cat: 'toilet', x: 857, y: 599 },
      ],
      connectors: [
        { kind: 'elevator', x: 514, y: 293, group: 'TM1' },
        { kind: 'elevator', x: 1075, y: 292, group: 'TM2' },
        { kind: 'elevator', x: 930, y: 607, group: 'TM3' },
        { kind: 'escalator', x: 490, y: 382 },
        { kind: 'escalator', x: 565, y: 361 },
        { kind: 'escalator', x: 983, y: 378 },
        { kind: 'escalator', x: 1073, y: 470 },
      ],
      qrs: [{ code: 'AEON4T', label: 'Sảnh thang máy – Tầng 4', en: 'Elevator lobby – Floor 4', x: 514, y: 293 }],
    },
    {
      id: 'f5',
      level: 5,
      name: 'Tầng 5',
      en: 'Floor 5',
      short: '5F',
      file: 'floor-5.jpg',
      metersPerPixel: 0.2,
      edits: [],
      pois: [
        { name: 'Chả Cá Đế Vương', cat: 'food', x: 411, y: 350, aliases: ['cha ca'] },
        { name: 'Reski Hotpot', cat: 'food', x: 411, y: 422, aliases: ['lau'] },
        { name: 'Anrakutei', cat: 'food', x: 411, y: 505, aliases: ['nuong nhat'] },
        { name: 'Longwang', cat: 'food', x: 612, y: 317, aliases: ['lau'] },
        { name: 'ILA', cat: 'service', x: 849, y: 317, aliases: ['tieng anh', 'hoc tieng anh'] },
        { name: 'Sushi Way', cat: 'food', x: 985, y: 317, aliases: ['sushi'] },
        { name: 'QB House', cat: 'service', x: 1067, y: 330, aliases: ['cat toc'] },
        { name: 'Lối lên hồ bơi tầng 6', en: 'Way to rooftop pool (Floor 6)', cat: 'other', x: 1122, y: 330, small: true, aliases: ['ho boi', 'be boi', 'pool'] },
        { name: 'Parc Hall', cat: 'event', x: 1283, y: 309, landmark: true },
        { logo: [1292, 382, 1380, 430], name: 'Workflow', cat: 'service', x: 1230, y: 380, aliases: ['van phong', 'coworking'] },
        { logo: [1212, 516, 1352, 574], name: 'Unity Fitness', cat: 'service', x: 1290, y: 545, landmark: true, aliases: ['gym', 'phong tap'] },
        { name: 'Atbay', cat: 'food', x: 826, y: 420 },
        { name: 'Dookki', cat: 'food', x: 912, y: 420, aliases: ['tokbokki', 'lau han quoc'] },
        { name: 'Meat & Meet (ki-ốt)', en: 'Meat & Meet (kiosk)', cat: 'food', x: 1069, y: 463 },
        { name: 'Ngõ Sài Gòn', cat: 'food', x: 507, y: 523 },
        { name: 'Sayaka', cat: 'food', x: 592, y: 523 },
        { name: 'Buffet Lẩu Lok Lok', cat: 'food', x: 670, y: 523, aliases: ['lau', 'lok lok'] },
        { name: "Italiani's Pizza", cat: 'food', x: 747, y: 523, aliases: ['pizza'] },
        { name: 'Tian Long', cat: 'food', x: 853, y: 525 },
        { name: 'Kombo Cơm Niêu Singapore', cat: 'food', x: 973, y: 536, aliases: ['com nieu'] },
        { name: 'Meat & Meet', cat: 'food', x: 1062, y: 530, aliases: ['nuong'] },
        { name: 'Nhà vệ sinh (phía tây)', en: 'Toilet (west)', cat: 'toilet', x: 519, y: 597 },
        { name: 'Nhà vệ sinh (giữa)', en: 'Toilet (central)', cat: 'toilet', x: 848, y: 597 },
      ],
      connectors: [
        { kind: 'elevator', x: 508, y: 297, group: 'TM1' },
        { kind: 'elevator', x: 1068, y: 295, group: 'TM2' },
        { kind: 'elevator', x: 920, y: 606, group: 'TM3' },
        { kind: 'escalator', x: 560, y: 382 },
        { kind: 'escalator', x: 1061, y: 373 },
      ],
      qrs: [{ code: 'AEON5T', label: 'Sảnh thang máy – Tầng 5', en: 'Elevator lobby – Floor 5', x: 508, y: 297 }],
    },
  ],
};

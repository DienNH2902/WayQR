/**
 * Hằng số chi phí tìm đường (đơn vị: giây).
 * Chỉ dùng để SO SÁNH các phương án; không bao giờ hiển thị số mét/số giây cho người dùng.
 */
export const ROUTING_COSTS = {
  /** Tốc độ đi bộ (m/s). */
  walkSpeedMps: 1.2,
  /** Thời gian chờ thang máy (tính 1 lần khi lên thang). */
  elevatorWaitS: 45,
  /** Thời gian thang máy chạy mỗi tầng. */
  elevatorPerFloorS: 5,
  /** Đi thang cuốn 1 tầng. */
  escalatorPerFloorS: 25,
  /** Đi thang băng tải 1 tầng. */
  travelatorPerFloorS: 35,
  /** Leo / xuống thang bộ 1 tầng. */
  stairsPerFloorS: 40,
} as const;

/** Tham số sinh câu hướng dẫn (tỉ lệ theo chiều rộng ảnh tầng để không phụ thuộc độ phân giải). */
export const INSTRUCTION_TUNING = {
  /** Góc rẽ nhỏ hơn mức này (độ) coi như đi thẳng, gộp lại. */
  mergeTurnDeg: 35,
  /** Đoạn ngắn hơn (tỉ lệ chiều rộng ảnh) sẽ được gộp vào đoạn kế bên. */
  minSegmentRatio: 0.028,
  /** Bán kính tìm cột mốc quanh điểm rẽ (tỉ lệ chiều rộng ảnh). */
  landmarkRadiusRatio: 0.06,
  /** Góc lệch dưới mức này coi là "ngay phía trước" khi đến nơi. */
  arriveAheadDeg: 30,
  /** Cột mốc phải nằm trong hình nón ± góc này (độ) quanh hướng đi — không chọn cột mốc ở phía sau/lệch hẳn. */
  landmarkConeDeg: 50,
  /** Cột mốc lệch quá góc này (nhìn từ điểm cuối đoạn) → ghi rõ "bên trái/bên phải". */
  landmarkSideDeg: 30,
  /** Hướng ra khỏi thang chỉ tin được khi khoảng icon thang → lối đi ≥ tỉ lệ này × chiều rộng ảnh; ngắn hơn thì không nói trái/phải. */
  minExitVectorRatio: 0.012,
} as const;

/** Bán kính tìm điểm trên lối đi gần cửa hàng / thang / QR (px). */
export const ACCESS_SEARCH_RADIUS_PX = 90;

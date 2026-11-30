import { NextResponse, type NextRequest } from 'next/server';

/**
 * ADMIN-LOCK — khoá khu quản trị trên bản thử (Vercel chỉ có frontend, chưa có backend).
 *
 * Mọi đường dẫn trong `matcher` bên dưới đều trả về trang "Không tìm thấy" (mã 404):
 *   - /admin...      : trang quản trị (đăng nhập, sửa bản đồ, in QR, xem góp ý)
 *   - /api/dev/...   : API ghi file khi chạy dev (lưu tòa nhà, logo, góp ý)
 *   - /api/ai/...    : API gọi AI đọc tên cửa hàng
 *
 * MỞ LẠI ADMIN: comment dòng nào trong `matcher` thì đường dẫn đó mở lại
 * (comment cả 3 dòng → mở hoàn toàn; hoặc xoá file này).
 * Đồng thời bỏ comment link "Dành cho quản trị" ở `features/home/home-page.tsx` (tìm chữ ADMIN-LOCK).
 */
export function proxy(request: NextRequest): NextResponse {
  // Chuyển sang một đường dẫn không tồn tại → Next hiện trang not-found với mã 404,
  // người thử không biết có khu admin.
  return NextResponse.rewrite(new URL('/__khong-ton-tai', request.url));
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/dev/:path*',
    '/api/ai/:path*',
  ],
};

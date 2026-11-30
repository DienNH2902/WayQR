import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Ẩn nút "N" của Next ở góc màn hình khi chạy dev (gây phân tâm khi thử giao diện).
  devIndicators: false,
  // Cho điện thoại cùng Wi-Fi mở bản dev qua IP máy tính (vd. https://192.168.1.4:3000) để thử quét QR bằng camera.
  // Chỉ có tác dụng khi `npm run dev`; bản build production không dùng.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*'],
  headers() {
    return Promise.resolve([
      {
        // Service worker phải được tải lại mỗi lần để cập nhật bản mới.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        // Dữ liệu tòa nhà có thể thay đổi khi admin lưu → không cache cứng.
        source: '/data/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
      {
        // Logo tải từ bên ngoài: cấm mọi script/nội dung nhúng nếu ai đó mở thẳng file SVG.
        source: '/brands/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]);
  },
};

export default nextConfig;

import type { MetadataRoute } from 'next';

/** PWA: cho phép "Thêm vào màn hình chính", mở toàn màn hình như app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WayQR – Chỉ đường trong tòa nhà',
    short_name: 'WayQR',
    description: 'Quét mã QR để được chỉ đường trong tòa nhà, không cần định vị.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f6fa',
    theme_color: '#0b6bcb',
    lang: 'vi',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}

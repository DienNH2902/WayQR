/** Đường dẫn trang — dùng hàm thay vì nối chuỗi rải rác. */
export const ROUTES = {
  home: '/',
  qr: (code: string) => `/q/${encodeURIComponent(code)}`,
  building: (slug: string) => `/b/${encodeURIComponent(slug)}`,
  admin: {
    root: '/admin',
    login: '/admin/login',
    building: (slug: string) => `/admin/buildings/${encodeURIComponent(slug)}`,
    floor: (slug: string, floorId: string) =>
      `/admin/buildings/${encodeURIComponent(slug)}/floors/${encodeURIComponent(floorId)}`,
    qrPrint: (slug: string) => `/admin/buildings/${encodeURIComponent(slug)}/qr`,
    feedback: (slug: string) => `/admin/buildings/${encodeURIComponent(slug)}/feedback`,
  },
} as const;

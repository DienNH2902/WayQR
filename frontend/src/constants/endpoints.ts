import { publicEnv } from '@/lib/env';

const api = (path: string): string => `${publicEnv.apiUrl.replace(/\/+$/, '')}${path}`;

/** Đường dẫn tập trung — không viết URL rải rác trong code. */
export const ENDPOINTS = {
  /** Dữ liệu tĩnh (giai đoạn 1) — nằm trong public/data. */
  static: {
    buildingIndex: '/data/buildings/index.json',
    building: (slug: string) => `/data/buildings/${encodeURIComponent(slug)}/building.json`,
    /** Thư viện logo dùng chung (chế độ file tĩnh). */
    brandLogoIndex: '/brands/uploaded/index.json',
    brandLogoFile: (file: string) => `/brands/uploaded/${encodeURIComponent(file)}`,
  },
  /** Route Handler nội bộ của Next.js. */
  internal: {
    saveBuilding: '/api/dev/save-building',
    aiReadLabels: '/api/ai/read-labels',
    /** Lưu góp ý vào file khi chạy dev không có backend. */
    devFeedback: '/api/dev/feedback',
    /** Ghi logo vào thư viện dùng chung public/brands/uploaded khi chạy dev. */
    devBrandLogos: '/api/dev/brand-logos',
  },
  /** Backend NestJS (giai đoạn 2). */
  api: {
    login: api('/auth/login'),
    logout: api('/auth/logout'),
    me: api('/auth/me'),
    publicBuildings: api('/public/buildings'),
    publicBuilding: (slug: string) => api(`/public/buildings/${encodeURIComponent(slug)}`),
    publicQr: (code: string) => api(`/public/qr/${encodeURIComponent(code)}`),
    adminBuilding: (slug: string) => api(`/admin/buildings/${encodeURIComponent(slug)}`),
    publicFeedback: api('/public/feedback'),
    adminFeedback: (slug: string) => api(`/admin/buildings/${encodeURIComponent(slug)}/feedback`),
    adminFeedbackItem: (slug: string, id: string) =>
      api(`/admin/buildings/${encodeURIComponent(slug)}/feedback/${encodeURIComponent(id)}`),
    adminBrandLogos: api('/admin/brand-logos'),
    adminBrandLogo: (key: string) => api(`/admin/brand-logos/${encodeURIComponent(key)}`),
    publicBrandLogo: (key: string) => api(`/public/brand-logos/${encodeURIComponent(key)}`),
  },
} as const;

/** Khoá TanStack Query tập trung. */
export const QUERY_KEYS = {
  buildings: ['buildings'] as const,
  building: (slug: string) => ['building', slug] as const,
  qr: (code: string) => ['qr', code] as const,
  feedback: (slug: string) => ['feedback', slug] as const,
  brandLogos: ['brand-logos'] as const,
};

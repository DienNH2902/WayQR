import { describe, expect, it } from 'vitest';
import { dataUrlExt, libraryRef, parseLibraryRef } from '@/schemas/brand-logo.schema';
import { POI_LOGO_URL_PATTERN } from '@/schemas/building.schema';

describe('logo thư viện dùng chung', () => {
  it('tạo và đọc lại tham chiếu library:<key>.<đuôi>', () => {
    const ref = libraryRef({ key: 'highlands-coffee', ext: 'webp' });
    expect(ref).toBe('library:highlands-coffee.webp');
    expect(parseLibraryRef(ref)).toEqual({ key: 'highlands-coffee', ext: 'webp' });
  });

  it('từ chối tham chiếu sai', () => {
    for (const bad of ['library:Bad.png', 'library:a.svg', 'library:../x.png', '/brands/kfc.svg', 'library:a-.png']) {
      expect(parseLibraryRef(bad)).toBeNull();
    }
  });

  it('logoUrl chỉ nhận data URL raster, logo có sẵn hoặc logo thư viện', () => {
    const ok = ['data:image/png;base64,iVBORw0KGgo=', '/brands/kfc.svg', '/brands/new-balance.png', 'library:uspa.webp'];
    const bad = [
      'data:image/svg+xml;base64,PHN2Zy8+',
      'https://evil.example/x.png',
      'javascript:alert(1)',
      '/brands/../secret.svg',
      '/brands/uploaded/x.png',
      'library:x.svg',
    ];
    for (const v of ok) expect(POI_LOGO_URL_PATTERN.test(v)).toBe(true);
    for (const v of bad) expect(POI_LOGO_URL_PATTERN.test(v)).toBe(false);
  });

  it('đuôi file theo data URL', () => {
    expect(dataUrlExt('data:image/webp;base64,AA==')).toBe('webp');
    expect(dataUrlExt('data:image/jpeg;base64,AA==')).toBe('jpeg');
    expect(dataUrlExt('data:image/png;base64,AA==')).toBe('png');
  });
});

"""Tạo bản sơ đồ NÉT CAO để hiển thị trên điện thoại (ảnh gốc giữ nguyên cho thuật toán nhận diện).

Ảnh sơ đồ thường chỉ rộng ~2000px cho cả tầng; khi phóng vào một đoạn đường trên màn hình điện thoại
mật độ điểm ảnh cao, chữ bị vỡ/mờ. Script phóng ×2 bằng Lanczos + làm sắc nhẹ → chữ, đường viền rõ hơn.
Kết quả: <tên>@2x.webp cạnh ảnh gốc; `npm run seed` tự gắn vào `image.displaySrc` nếu file tồn tại.

Cần Python 3 + Pillow (pip install pillow).
Dùng:  python scripts/make-hd-maps.py public/maps/aeon-mall
"""
import pathlib
import sys

from PIL import Image, ImageFilter

SCALE = 2
QUALITY = 88


def main() -> None:
    folder = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'public/maps')
    for src in sorted(folder.glob('*.jp*g')) + sorted(folder.glob('*.png')):
        if '@2x' in src.stem:
            continue
        img = Image.open(src).convert('RGB')
        w, h = img.size
        hd = img.resize((w * SCALE, h * SCALE), Image.LANCZOS)
        hd = hd.filter(ImageFilter.UnsharpMask(radius=1.6, percent=110, threshold=2))
        out = src.with_name(f'{src.stem}@2x.webp')
        hd.save(out, 'WEBP', quality=QUALITY, method=6)
        print(f'{src.name} {w}x{h} -> {out.name} {w * SCALE}x{h * SCALE} ({out.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main()

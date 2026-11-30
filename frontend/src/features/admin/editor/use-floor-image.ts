'use client';

import { useEffect, useState } from 'react';
import type { RgbaImage } from '@/services/map/image-ops';

export type FloorImageState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; img: RgbaImage };

const imageCache = new Map<string, RgbaImage>();

/** Đọc ảnh sơ đồ thành mảng pixel RGBA (canvas) để chạy thuật toán nhận diện ngay trên trình duyệt. */
export function useFloorImage(src: string): FloorImageState {
  const [state, setState] = useState<{ src: string; value: FloorImageState }>({ src: '', value: { status: 'loading' } });

  useEffect(() => {
    if (imageCache.has(src)) return;
    let cancelled = false;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        if (!cancelled) setState({ src, value: { status: 'error' } });
        return;
      }
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const img: RgbaImage = { width: data.width, height: data.height, data: data.data };
      imageCache.set(src, img);
      if (!cancelled) setState({ src, value: { status: 'ready', img } });
    };
    image.onerror = () => {
      if (!cancelled) setState({ src, value: { status: 'error' } });
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  const cached = imageCache.get(src);
  if (cached) return { status: 'ready', img: cached };
  return state.src === src ? state.value : { status: 'loading' };
}

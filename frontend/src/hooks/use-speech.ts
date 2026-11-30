'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { Locale } from '@/schemas/building.schema';

const VOICE_LANG: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US' };

const noop = (): (() => void) => () => undefined;

/** Đọc to câu hướng dẫn bằng Web Speech API (miễn phí, có sẵn trong trình duyệt). */
export function useSpeech(locale: Locale) {
  const supported = useSyncExternalStore(
    noop,
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    () => false,
  );

  const speak = useCallback(
    (text: string) => {
      if (!supported || text.trim() === '') return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = VOICE_LANG[locale];
      utterance.rate = 0.92;
      const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(locale));
      if (voice) utterance.voice = voice;
      synth.speak(utterance);
    },
    [locale, supported],
  );

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  return { supported, speak, stop };
}

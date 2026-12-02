import { hash3 } from '@/scene/motif/random';

const GLYPHS = '01<>/{}[]()=+*#_;:&%$';
const FRAMES = 28; // glyph re-roll steps across 0..1 (scrubbed, so scrolling back reverses exactly)

/**
 * "Compile" effect: characters resolve left to right (with a little jitter) from random code
 * glyphs into `text`. Pure and deterministic for (text, progress, seed): driven by scroll, not time.
 * Returns `text` at progress >= 1, and always `text` for `fa` (glyph scrambling breaks Persian
 * joining; callers use a blur/fade resolve there instead).
 */
export function scrambleResolve(text: string, progress: number, seed = 1, locale = 'en'): string {
  if (locale === 'fa' || progress >= 1) return text;
  const chars = Array.from(text);
  const n = chars.length;
  const frame = Math.floor(Math.max(0, progress) * FRAMES);
  let out = '';
  for (let i = 0; i < n; i++) {
    const ch = chars[i]!;
    if (/\s/.test(ch)) {
      out += ch;
      continue;
    }
    const pos = n > 1 ? i / (n - 1) : 0;
    const threshold = 0.05 + 0.85 * (0.75 * pos + 0.25 * hash3(i, 7, 3, seed));
    if (progress >= threshold) out += ch;
    else out += GLYPHS[Math.floor(hash3(i, frame, 11, seed) * GLYPHS.length)]!;
  }
  return out;
}

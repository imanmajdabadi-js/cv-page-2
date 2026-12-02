import { experienceStore, type DeviceTier } from './store';

/** Inputs to the tier decision (all optional signals are `undefined` when unavailable). */
export interface TierSignals {
  override?: DeviceTier | null;
  gpuTier?: number; // detect-gpu tier 0..3; undefined = unknown
  width: number; // viewport width in CSS px
  finePointer: boolean;
  cores?: number; // navigator.hardwareConcurrency
  memoryGb?: number; // navigator.deviceMemory
  isMobile?: boolean; // detect-gpu / UA hint
}

const rank: Record<DeviceTier, number> = { low: 0, medium: 1, high: 2 };
const byRank: DeviceTier[] = ['low', 'medium', 'high'];
const cap = (a: DeviceTier, b: DeviceTier): DeviceTier => byRank[Math.min(rank[a], rank[b])]!;

/**
 * Rule table (task 07 §7), first match wins:
 *  - override            -> override
 *  - phone (width < 768, or mobile + coarse pointer), GPU tier <= 1 (known), cores <= 2 or
 *    memory <= 2 GB       -> low
 *  - tablet (width < 1024 or coarse pointer), GPU tier 2, cores <= 4 or memory <= 4 GB -> medium
 *  - otherwise            -> high
 */
export function tierFromSignals(s: TierSignals): DeviceTier {
  if (s.override) return s.override;
  const phone = s.width < 768 || (!!s.isMobile && !s.finePointer && s.width < 1024);
  if (phone) return 'low';
  if (s.gpuTier !== undefined && s.gpuTier <= 1) return 'low';
  if ((s.cores !== undefined && s.cores <= 2) || (s.memoryGb !== undefined && s.memoryGb <= 2)) {
    return 'low';
  }
  let tier: DeviceTier = 'high';
  if (s.width < 1024 || !s.finePointer) tier = cap(tier, 'medium');
  if (s.gpuTier === 2) tier = cap(tier, 'medium');
  if ((s.cores !== undefined && s.cores <= 4) || (s.memoryGb !== undefined && s.memoryGb <= 4)) {
    tier = cap(tier, 'medium');
  }
  return tier;
}

/** One step down (runtime FPS downgrade). `low` stays `low`. */
export function stepDownTier(tier: DeviceTier): DeviceTier {
  return byRank[Math.max(0, rank[tier] - 1)]!;
}

/** DPR range handed to the Canvas per tier. */
export function dprForTier(tier: DeviceTier): [number, number] {
  if (tier === 'high') return [1, 2];
  if (tier === 'medium') return [1, 1.75];
  return [1, 1.5];
}

/** Reads `?tier=` and `?webgl=0` (testing overrides). */
export function parseOverrides(search: string): { tier: DeviceTier | null; webgl: boolean | null } {
  const p = new URLSearchParams(search);
  const t = p.get('tier');
  const tier = t === 'low' || t === 'medium' || t === 'high' ? t : null;
  const w = p.get('webgl');
  return { tier, webgl: w === '0' ? false : null };
}

/** Try-create-context check. Never throws. */
export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Resolves the tier from the live environment (dynamic-imports detect-gpu, 1.5 s budget). */
export async function detectTier(): Promise<DeviceTier> {
  const { tier: override } = parseOverrides(window.location.search);
  if (override) return override;

  const nav = navigator as Navigator & { deviceMemory?: number };
  let gpuTier: number | undefined;
  let isMobile: boolean | undefined;
  try {
    const { getGPUTier } = await import('detect-gpu');
    const result = await Promise.race([
      // Self-hosted benchmark tables (scripts/assets/copy-decoders.ts), not unpkg.com.
      getGPUTier({ benchmarksURL: '/detect-gpu' }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    if (result && result.type !== 'WEBGL_UNSUPPORTED') {
      gpuTier = result.tier;
      isMobile = result.isMobile;
    }
  } catch {
    // benchmark data unreachable: fall back to the other signals.
  }
  return tierFromSignals({
    gpuTier,
    isMobile,
    width: window.innerWidth,
    finePointer: window.matchMedia('(pointer: fine)').matches,
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
  });
}

let webglDone = false;
let tierPromise: Promise<void> | null = null;

/** Synchronously detects WebGL (honours `?webgl=0`) and writes `webgl` into the store. */
export function initWebgl(): boolean {
  const { webgl: forced } = parseOverrides(window.location.search);
  const ok = forced === false ? false : detectWebGL();
  // Cheap synchronous tier estimate (no GPU benchmark yet) so tier-dependent DOM variants settle
  // right after hydration instead of flipping when `initTier` resolves ~1 s later (CLS).
  const patch: { webgl: boolean; tier?: DeviceTier } = { webgl: ok };
  if (!tierPromise) {
    const nav = navigator as Navigator & { deviceMemory?: number };
    patch.tier = tierFromSignals({
      override: parseOverrides(window.location.search).tier,
      width: window.innerWidth,
      finePointer: window.matchMedia('(pointer: fine)').matches,
      cores: nav.hardwareConcurrency,
      memoryGb: nav.deviceMemory,
    });
  }
  const cur = experienceStore.getState();
  if (!webglDone || cur.webgl !== ok || (patch.tier && cur.tier !== patch.tier)) {
    cur.set(patch);
  }
  webglDone = true;
  return ok;
}

/** Detects the tier once and writes it into the store. Safe to call repeatedly. */
export function initTier(): Promise<void> {
  tierPromise ??= detectTier().then((tier) => {
    experienceStore.getState().set({ tier });
  });
  return tierPromise;
}

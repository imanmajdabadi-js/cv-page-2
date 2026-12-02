'use client';

import { useEffect, useState } from 'react';
import { getChapter } from '@/chapters/registry';
import type { ChapterKeyframe, Vec3 } from '@/chapters/types';
import { experienceStore } from '@/experience/store';
import { motifDebug } from '../motif/debug';
import { MOTIF_STATE_IDS } from '../motif/states';
import { sampleScene } from '../timeline';
import { debugStats } from './stats';

const r = (n: number) => Math.round(n * 1000) / 1000;
const rv = (v: Vec3): Vec3 => [r(v[0]), r(v[1]), r(v[2])];

/** Builds a keyframe JSON for the current pose, in LTR authoring space (un-mirrors RTL). */
export function currentKeyframe(): ChapterKeyframe {
  const s = experienceStore.getState();
  const def = getChapter(s.activeChapter);
  const flip = s.dir === 'rtl' && def.mirrorInRtl !== false ? -1 : 1;
  const p = debugStats.position;
  const t = debugStats.target;
  const sample = sampleScene(s);
  return {
    at: r(s.chapterProgress[s.activeChapter]),
    camera: {
      position: rv([p[0] * flip, p[1], p[2]]),
      target: rv([t[0] * flip, t[1], t[2]]),
      fov: r(debugStats.fov),
    },
    motif: { ...sample.motif, mix: r(sample.motif.mix) },
  };
}

/** from/to/mix inspector for the motif; "scroll" returns control to the page timeline. */
function MotifPicker() {
  const [, force] = useState(0);
  const update = (patch: Partial<typeof motifDebug>) => {
    Object.assign(motifDebug, patch);
    force((n) => n + 1);
  };
  const select = (key: 'from' | 'to', label: string) => (
    <label className="flex items-center gap-1">
      {label}
      <select
        className="bg-black text-white"
        value={motifDebug[key]}
        onChange={(e) => update({ [key]: e.target.value as typeof motifDebug.from, active: true })}
      >
        {MOTIF_STATE_IDS.map((id) => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="mt-1 border-t border-white/30 pt-1">
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          checked={motifDebug.active}
          onChange={(e) => update({ active: e.target.checked })}
        />
        motif override
      </label>
      <div className="flex gap-2">
        {select('from', 'from')}
        {select('to', 'to')}
      </div>
      <label className="flex items-center gap-1">
        mix {motifDebug.mix.toFixed(2)}
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={motifDebug.mix}
          onChange={(e) => update({ mix: Number(e.target.value), active: true })}
        />
      </label>
    </div>
  );
}

/** Developer overlay (only mounted with ?debug). English-only labels by design. */
export default function DebugOverlay() {
  const [, setTick] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  const s = experienceStore.getState();
  const kf = currentKeyframe();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(currentKeyframe(), null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      data-scene="debug"
      dir="ltr"
      className="pointer-events-auto fixed start-2 bottom-2 z-50 max-w-xs rounded bg-black/80 p-2 font-mono text-[11px] leading-tight text-white"
    >
      <div>fps {debugStats.fps.toFixed(0)}</div>
      <div>
        tier {s.tier} · webgl {String(s.webgl)} · {s.dir}
      </div>
      <div>
        chapter {s.activeChapter} @ {s.chapterProgress[s.activeChapter].toFixed(3)}
      </div>
      <div>pos {JSON.stringify(kf.camera.position)}</div>
      <div>tgt {JSON.stringify(kf.camera.target)}</div>
      <div>fov {kf.camera.fov}</div>
      <button
        type="button"
        onClick={copy}
        className="mt-1 rounded border border-white/40 px-2 py-0.5 hover:bg-white/10"
      >
        {copied ? 'copied' : 'copy keyframe JSON'}
      </button>
      <MotifPicker />
    </div>
  );
}

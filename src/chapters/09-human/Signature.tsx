'use client';

import { useEffect, useRef, useState } from 'react';
import { experienceStore } from '@/experience/store';
import styles from './Human.module.css';

/** Handwritten-style signature that draws itself based on chapter progress. */
export function Signature({ progress }: { progress: number }) {
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(0);

  useEffect(() => {
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      setPathLength(len);
      pathRef.current.style.strokeDasharray = String(len);
      pathRef.current.style.strokeDashoffset = String(len);
    }
  }, []);

  // Draw the signature as chapter progresses through the last 40%
  const drawProgress = Math.min(1, Math.max(0, (progress - 0.6) / 0.4));
  const offset = pathLength * (1 - drawProgress);

  return (
    <svg
      className={styles.signature}
      viewBox="0 0 200 60"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        ref={pathRef}
        d="M10,45 C15,40 25,30 35,25 C45,20 55,15 65,20 C75,25 85,35 95,30 C105,25 115,20 125,25 C135,30 145,35 155,30 C165,25 175,20 185,25"
        stroke="var(--accent)"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDashoffset: offset,
          opacity: drawProgress > 0.1 ? 1 : 0,
          transition: 'opacity 0.3s ease',
        }}
      />
      {/* Small dot at the end */}
      <circle
        cx="185"
        cy="25"
        r="3"
        fill="var(--accent)"
        style={{
          opacity: drawProgress > 0.9 ? 1 : 0,
          transform: `scale(${drawProgress > 0.9 ? 1 : 0})`,
          transformOrigin: 'center',
          transition: 'opacity 0.2s ease, transform 0.3s ease',
        }}
      />
    </svg>
  );
}

/** Client component that reads chapter progress and renders the signature. */
export function SignatureWrapper() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const apply = (s: ReturnType<typeof experienceStore.getState>) => {
      setProgress(s.chapterProgress.human);
    };
    apply(experienceStore.getState());
    return experienceStore.subscribe(apply);
  }, []);

  return <Signature progress={progress} />;
}
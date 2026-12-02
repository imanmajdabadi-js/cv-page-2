/** Scroll window (chapter progress) at which photo `index` starts its reveal. CSS spans 0.22 from here. */
export function revealStart(index: number): number {
  return 0.04 + index * 0.09;
}

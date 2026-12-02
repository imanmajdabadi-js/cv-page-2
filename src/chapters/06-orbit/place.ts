/** CSS size (px) of a node button before scaling. */
export const BUTTON_PX = 64;

/** Imperative DOM writes for node buttons and the core (never React state; called per frame). */
export function placeElement(
  el: HTMLElement,
  x: number,
  y: number,
  scale: number,
  opacity: number,
  depth: number,
): void {
  const style = el.style;
  style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
  style.opacity = opacity.toFixed(3);
  style.zIndex = String(Math.round(depth * 10));
  style.visibility = opacity < 0.02 ? 'hidden' : 'visible';
}

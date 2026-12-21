import { useEffect, useState } from "react";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts from 0 up to `value`. The last frame is the value itself, so the final figure is never rounded. */
export function useCountUp(value, duration = 800) {
  const [progress, setProgress] = useState(() => (reducedMotion() ? 1 : 0));
  useEffect(() => {
    if (reducedMotion()) return undefined;
    let frame, start;
    const tick = (now) => {
      start ??= now;
      const elapsed = Math.min(1, (now - start) / duration);
      setProgress(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return value == null || progress >= 1 ? value : Math.round(Number(value) * progress);
}

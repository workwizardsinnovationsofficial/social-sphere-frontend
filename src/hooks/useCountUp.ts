import { useEffect, useRef, useState } from 'react';

/**
 * Animates a number from its previous value to `target` whenever `target`
 * changes. The first render uses the target directly (no initial animation).
 */
export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(target);
  const displayedRef = useRef(target);

  useEffect(() => {
    const from = displayedRef.current;
    if (from === target) {
      setValue(target);
      return;
    }

    const start = performance.now();
    const delta = target - from;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + delta * eased;
      displayedRef.current = next;
      setValue(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        displayedRef.current = target;
        setValue(target);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

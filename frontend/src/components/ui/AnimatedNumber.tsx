import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value, decimals = 0, prefix = '', suffix = '', duration = 800, className,
}) => {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  const curRef = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(value)) { setDisplay(value); return; }
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { curRef.current = value; setDisplay(value); return; }
    const from = curRef.current;
    fromRef.current = from;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = from + (value - from) * eased;
      curRef.current = v;
      setDisplay(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  const text = Number.isFinite(display)
    ? display.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : String(display);
  return <span className={className}>{prefix}{text}{suffix}</span>;
};

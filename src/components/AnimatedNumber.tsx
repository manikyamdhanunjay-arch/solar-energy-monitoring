import { useEffect, useState } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  locale?: boolean;
  prefix?: string;
  suffix?: string;
  className?: string;
  'data-testid'?: string;
}

export function AnimatedNumber({
  value,
  decimals = 1,
  locale = false,
  prefix = '',
  suffix = '',
  className,
  'data-testid': testId,
}: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const spring = useSpring(motionVal, {
    stiffness: 180,
    damping: 26,
    mass: 0.6,
  });

  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    motionVal.set(value);
  }, [value, prefersReduced, motionVal]);

  useEffect(() => {
    if (prefersReduced) return;
    const unsubscribe = spring.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsubscribe();
  }, [spring, prefersReduced]);

  const formatted = locale
    ? display.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : display.toFixed(decimals);

  return (
    <span data-testid={testId} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

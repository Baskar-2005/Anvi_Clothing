import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, y = 26, x = 0, className = '' }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  target,
  suffix = '',
  durationMs = 1100,
}: {
  target: number;
  suffix?: string;
  durationMs?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setValue(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        const start = performance.now();

        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          setValue(Math.round(eased * target));
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            setValue(target);
          }
        };

        requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

const MARQUEE_PHRASES = [
  'Affordable Kurtis',
  'Kurti Sets',
  'Pan India Delivery',
  'Online Checkout',
  'Track Your Order',
  '@anviclothing.in',
];

export function MarqueeStrip() {
  const group = (
    <div className="flex shrink-0 items-center">
      {MARQUEE_PHRASES.map((phrase, idx) => (
        <span key={`${phrase}-${idx}`} className="flex shrink-0 items-center">
          <span className="px-6 text-[13px] font-medium tracking-[0.18em] uppercase text-[#FBF7F1] sm:px-8 sm:text-sm">
            {phrase}
          </span>
          <span aria-hidden="true" className="text-xs text-[#E4C27D]">
            ✦
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <section
      aria-label="Brand highlights ticker"
      className="anvi-marquee-wrap relative w-full overflow-hidden border-y border-[#7E131D] bg-[#A61C28] py-3.5 shadow-[0_8px_24px_rgba(126,19,29,0.12)] sm:py-4"
    >
      <div className="anvi-marquee-track">
        {group}
        {group}
        {group}
        {group}
      </div>
    </section>
  );
}

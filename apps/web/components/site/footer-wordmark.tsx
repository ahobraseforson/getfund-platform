"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const WORD = "Venture Network";

/**
 * Large faint wordmark at the foot of the page. When it scrolls into view the letters rise
 * one after another and two outline frames draw in behind them. Still for reduced motion.
 */
export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none relative mt-4 overflow-hidden select-none">
      {/* Outline frames that draw themselves in. */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 300" preserveAspectRatio="none" fill="none">
        {[
          "M 6 300 L 6 60 Q 6 30 36 30 L 250 30 Q 280 30 280 60 L 280 210",
          "M 994 300 L 994 60 Q 994 30 964 30 L 750 30 Q 720 30 720 60 L 720 210",
          "M 0 250 L 1000 250",
        ].map((d, i) => (
          <path
            key={d}
            d={d}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            className={cn(
              "stroke-navy/10 [stroke-dasharray:1] transition-[stroke-dashoffset] duration-[1600ms] ease-out motion-reduce:transition-none",
              shown ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1] motion-reduce:[stroke-dashoffset:0]",
            )}
            style={{ transitionDelay: `${i * 200}ms` }}
            strokeWidth={1.5}
          />
        ))}
      </svg>

      <p className="relative flex justify-center px-4 pt-[2vw] pb-[1.5vw] font-heading text-[clamp(1.75rem,10.4vw,10rem)] leading-[0.95] font-semibold tracking-tighter whitespace-nowrap text-navy/[0.08]">
        {WORD.split("").map((ch, i) => (
          <span
            key={i}
            className={cn(
              "inline-block transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
              shown ? "translate-y-0 opacity-100" : "translate-y-[70%] opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100",
            )}
            style={{ transitionDelay: `${150 + i * 45}ms` }}
          >
            {ch === " " ? "\u00a0" : ch}
          </span>
        ))}
      </p>
    </div>
  );
}

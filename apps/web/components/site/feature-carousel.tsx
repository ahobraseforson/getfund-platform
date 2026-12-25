"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BadgeCheck, Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Globe2, KanbanSquare, Link2, ListChecks, Pause, PenLine, Play, Quote,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "glass" | "green" | "light" | "deep";
type Feature = { title: string; tone: Tone; icon: React.ComponentType<{ className?: string }>; art: React.ReactNode };

const Bar = ({ w, className }: { w: string; className?: string }) => <span className={cn("block h-1.5 rounded-full bg-current opacity-20", className)} style={{ width: w }} />;

/** Our own feature cards. Visuals are illustrative; no statistics. */
const FEATURES: Feature[] = [
  {
    title: "We read your site", tone: "light", icon: Globe2,
    art: (
      <div className="space-y-2">
        <div className="rounded-lg border border-border bg-muted/60 p-2">
          <p className="flex items-center gap-1 text-[0.625rem] text-muted-foreground"><span className="tracking-widest">•••</span> yourstartup.com</p>
          <div className="mt-2 space-y-1.5"><Bar w="80%" /><Bar w="60%" /><span className="block h-1 w-[70%] rounded-full bg-primary" /></div>
        </div>
        <div className="flex gap-1.5 text-[0.625rem] font-medium">
          {["Sector", "Stage"].map((t) => <span key={t} className="inline-flex items-center gap-0.5 rounded-full bg-success-soft px-2 py-0.5 text-success"><Check className="size-2.5" />{t}</span>)}
        </div>
      </div>
    ),
  },
  {
    title: "Checked against the source", tone: "deep", icon: BadgeCheck,
    art: (
      <div className="flex items-center justify-center gap-2 py-2">
        {[1, 1, 1, 0].map((on, i) => (
          <span key={i} className={cn("inline-flex size-8 items-center justify-center rounded-full border-2", on ? "border-transparent bg-primary text-primary-foreground" : "border-white/25")}>
            {on ? <Check className="size-4" /> : null}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "Never miss a deadline", tone: "green", icon: CalendarDays,
    art: (
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className={cn("aspect-square rounded-[3px]", i === 17 ? "bg-amber-300" : i > 21 ? "bg-primary-foreground/10" : "bg-primary-foreground/25")} />
        ))}
      </div>
    ),
  },
  {
    title: "Eligibility, explained", tone: "light", icon: ListChecks,
    art: (
      <div className="space-y-1.5 text-[0.625rem]">
        {["Based in West Africa", "Pre-seed or seed", "Registered company"].map((t, i) => (
          <p key={t} className="flex items-center justify-between rounded-md border border-border px-2 py-1">
            {t}<span className={cn("inline-flex size-3.5 items-center justify-center rounded-full", i < 2 ? "bg-success text-white" : "border border-warning")}>{i < 2 && <Check className="size-2.5" />}</span>
          </p>
        ))}
      </div>
    ),
  },
  {
    title: "In the funder's words", tone: "glass", icon: Quote,
    art: (
      <blockquote className="border-l-2 border-primary pl-2 text-[0.6875rem] leading-snug text-foreground/80 italic">
        &ldquo;Applicants must be early-stage startups operating in Africa…&rdquo;
      </blockquote>
    ),
  },
  {
    title: "Application board", tone: "light", icon: KanbanSquare,
    art: (
      <div className="grid grid-cols-3 gap-1.5">
        {[3, 2, 1].map((n, c) => (
          <div key={c} className="space-y-1.5">
            {Array.from({ length: n }, (_, i) => <span key={i} className={cn("block h-5 rounded-md", c === 1 && i === 0 ? "bg-primary" : "bg-muted")} />)}
            {c === 2 && <span className="flex h-5 items-center justify-center rounded-md border border-success text-success"><Check className="size-3" /></span>}
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Reminders before it closes", tone: "deep", icon: Bell,
    art: (
      <div className="space-y-1.5 text-[0.625rem]">
        {["14 days left", "7 days left", "2 days left"].map((t, i) => (
          <p key={t} className={cn("flex items-center gap-1.5 rounded-md px-2 py-1", i === 2 ? "bg-primary text-primary-foreground" : "bg-white/8")}><Bell className="size-2.5" />{t}</p>
        ))}
      </div>
    ),
  },
  {
    title: "Draft help from your facts", tone: "green", icon: PenLine,
    art: (
      <div className="space-y-1.5">
        <Bar w="95%" className="opacity-30" /><Bar w="85%" className="opacity-30" /><Bar w="70%" className="opacity-30" />
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[0.625rem] font-medium">You approve it</span>
      </div>
    ),
  },
  {
    title: "Official links only", tone: "glass", icon: Link2,
    art: (
      <div className="space-y-1.5 text-[0.625rem]">
        <p className="flex items-center gap-1.5 rounded-md bg-white/8 px-2 py-1"><Link2 className="size-2.5 text-primary" /> funder.org/apply</p>
        <p className="flex items-center gap-1.5 text-muted-foreground"><Check className="size-2.5 text-primary" /> Checked against the source</p>
      </div>
    ),
  },
];

/** The cards repeat around the drum so it looks full; repeats are hidden from screen readers. */
const SLIDE_COUNT = FEATURES.length * 2;
const SLIDES = Array.from({ length: SLIDE_COUNT }, (_, i) => FEATURES[i % FEATURES.length]!);

const GAP = 16;
const CARD_W = 200;
/** Camera distance (CSS perspective, px). */
const PERSPECTIVE = 2600;

/** Drum size: cards sit edge to edge around a circle; the whole drum shrinks on narrow screens. */
function geometry(width: number, n: number) {
  const step = (2 * Math.PI) / n;
  const radius = (CARD_W + GAP) / (2 * Math.sin(step / 2));
  // Drum spans ~80% of wide screens; on phones it is clipped at the sides rather than shrunk too far.
  // How wide the drum looks after perspective: its sides sit `radius` further from the camera.
  const projected = (radius * PERSPECTIVE) / (PERSPECTIVE + radius);
  const scale = Math.max(0.6, Math.min(1, (width * 0.78) / (2 * projected + CARD_W)));
  return { cardW: CARD_W, radius, scale, step };
}

const TONES: Record<Tone, string> = {
  glass: "border-white/12 bg-white/[0.07] text-foreground backdrop-blur-md",
  green: "border-transparent bg-primary text-primary-foreground",
  light: "light border-transparent bg-card text-foreground",
  deep: "border-white/10 bg-[#0d2a24] text-foreground",
};

/**
 * Curved, slowly turning card strip ("cylinder" carousel). Drag or swipe to move it, use the
 * arrow buttons, or pause it. Autoplay is off for people who prefer reduced motion.
 */
export function FeatureCarousel() {
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const ring = useRef<HTMLUListElement>(null);
  const offset = useRef(0);
  const target = useRef<number | null>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const hovering = useRef(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => reducedQuery().matches, () => false);
  // null = automatic: plays unless the visitor prefers reduced motion.
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  const playingRef = useRef(playing);
  const n = SLIDES.length;

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const layout = () => {
      const width = stage.current?.clientWidth ?? 1200;
      const { cardW, radius, scale, step } = geometry(width, n);
      if (ring.current) ring.current.style.transform = `scale(${scale})`;
      cards.current.forEach((el, i) => {
        if (!el) return;
        let p = (((i - offset.current) % n) + n) % n;
        if (p > n / 2) p -= n;
        const a = p * step;
        const front = Math.cos(a); // 1 in the middle, 0 at the sides, negative behind
        const visible = front > 0.05;
        // Drum seen from outside: the middle card is closest, the sides wrap away.
        const x = radius * Math.sin(a);
        const z = radius * (front - 1);
        el.style.width = `${cardW}px`;
        el.style.transform = `translate3d(calc(-50% + ${x}px), -50%, ${z}px) rotateY(${a}rad)`;
        el.style.opacity = visible ? String(Math.min(1, front * 1.8)) : "0";
        el.style.filter = `brightness(${0.55 + 0.45 * Math.max(0, front)})`;
        el.style.zIndex = String(100 - Math.round(Math.abs(p) * 2));
        el.style.visibility = visible ? "visible" : "hidden";
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (target.current !== null) {
        const d = target.current - offset.current;
        offset.current += d * Math.min(1, dt / 140);
        if (Math.abs(d) < 0.002) { offset.current = target.current; target.current = null; }
      } else if (playingRef.current && !drag.current && !hovering.current) {
        offset.current += dt / 3200; // one card every ~3 s
      }
      layout();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const go = (dir: 1 | -1) => {
    target.current = Math.round(target.current ?? offset.current) + dir;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, start: offset.current, moved: false };
    target.current = null;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    const g = geometry(stage.current?.clientWidth ?? 1200, n);
    const per = (g.cardW + GAP) * g.scale;
    offset.current = drag.current.start - dx / per;
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    target.current = Math.round(offset.current);
  };

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label="What you get"
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      }}
    >
      <div
        ref={stage}
        className="relative h-[14rem] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[18rem]"
        style={{ perspective: `${PERSPECTIVE}px` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <ul ref={ring} className="absolute inset-0 [transform-style:preserve-3d]">
          {SLIDES.map(({ title, tone, icon: Icon, art }, i) => (
            <li
              key={i}
              aria-hidden={i >= FEATURES.length || undefined}
              ref={(el) => { cards.current[i] = el; }}
              aria-roledescription="slide"
              aria-label={`${(i % FEATURES.length) + 1} of ${FEATURES.length}`}
              className={cn(
                "absolute top-1/2 left-1/2 flex aspect-[5/6] flex-col justify-between rounded-[1.25rem] border p-4 shadow-float will-change-transform [backface-visibility:hidden]",
                TONES[tone],
              )}
              style={{ opacity: 0 }}
            >
              <span className={cn("inline-flex size-7 items-center justify-center rounded-full", tone === "green" ? "bg-primary-foreground/15" : tone === "light" ? "bg-navy text-white" : "bg-white/10 text-primary")}>
                <Icon className="size-3.5" />
              </span>
              <div className="my-3">{art}</div>
              <p className="font-heading text-[0.9375rem] leading-tight font-semibold">{title}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2">
        <CarouselButton label="Previous" onClick={() => go(-1)}><ChevronLeft className="size-4" /></CarouselButton>
        <CarouselButton label={playing ? "Pause" : "Play"} onClick={() => setChoice(!playing)}>
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </CarouselButton>
        <CarouselButton label="Next" onClick={() => go(1)}><ChevronRight className="size-4" /></CarouselButton>
      </div>
    </div>
  );
}

const reducedQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeReducedMotion(cb: () => void) {
  const q = reducedQuery();
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}

function CarouselButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-foreground/85 transition-colors hover:bg-white/12 hover:text-foreground focus-visible:ring-3 focus-visible:ring-primary/50 focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

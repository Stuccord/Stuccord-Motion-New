/**
 * The landing page's always-moving scenes (2026-12-19). Pure CSS 3D and
 * keyframes (styles.css, "Landing motion"), no libraries, so they stay
 * light and run smoothly. Each takes an optional `video` so real footage
 * can replace the stills later.
 *
 * - ExplodedEdit: one short pulled apart into its layers in 3D (raw take,
 *   colour, story scene, motion graphics, captions, sound), then snapped
 *   back into the finished frame. What the app does, in one picture.
 * - ShortsRing: a slowly turning 3D ring of finished shorts in different looks.
 * - EditPipeline: a clip travelling along the auto edit's steps, each one
 *   lighting up as it passes.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Captions,
  Film,
  Mic2,
  Music2,
  Palette,
  Sparkles,
  Wand2,
  Clapperboard,
  Type,
  ScanFace,
} from "lucide-react";
import { LookPreview } from "@/components/look-preview";
import type { MotionLookId } from "@/motion/looks";

/** A still, or a looping muted video when one is given. */
function Media({
  image,
  video,
  className,
  style,
}: {
  image: string;
  video?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return video ? (
    <video
      src={video}
      poster={image}
      autoPlay
      muted
      loop
      playsInline
      className={className}
      style={style}
    />
  ) : (
    <img src={image} alt="" loading="lazy" className={className} style={style} />
  );
}

/* ============================================================
   Exploded edit
   ============================================================ */
const LAYERS: { label: string; icon: typeof Film; color: string }[] = [
  { label: "Your raw take", icon: Film, color: "#13131f" },
  { label: "Colour grade", icon: Palette, color: "#f59e0b" },
  { label: "AI story scene", icon: Clapperboard, color: "#3ba7ff" },
  { label: "Motion graphics", icon: Sparkles, color: "#7b4dff" },
  { label: "Word-by-word captions", icon: Captions, color: "#ff2d87" },
  { label: "Music + sound effects", icon: Music2, color: "#ff5a1f" },
];

export function ExplodedEdit({
  image,
  storyImage,
  video,
}: {
  /** The speaker's frame (the raw take). */
  image: string;
  /** The AI story scene picture. */
  storyImage: string;
  video?: string;
}) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
      {/* The layers, lighting up one after another in step with the 3D scene */}
      <ol className="order-2 grid gap-2.5 lg:order-1">
        {LAYERS.map((l, i) => (
          <li
            key={l.label}
            className="ex-row flex items-center gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 shadow-[0_1px_2px_rgba(19,19,31,0.04)]"
            style={{ animationDelay: `${i * 0.35}s`, ["--c" as string]: l.color }}
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
              style={{ background: l.color }}
            >
              <l.icon className="h-4 w-4" />
            </span>
            <span className="font-heading text-[16px] font-bold tracking-tight text-foreground">
              {l.label}
            </span>
            <span className="ml-auto text-[12px] font-medium text-muted-foreground">
              Layer {i + 1}
            </span>
          </li>
        ))}
      </ol>

      {/* The 3D stage */}
      <div className="order-1 lg:order-2">
        <div className="relative mx-auto h-[520px] w-full max-w-[560px] [perspective:1800px] sm:h-[600px]">
          <div
            aria-hidden
            className="absolute left-1/2 top-[58%] h-[260px] w-[420px] -translate-x-1/2 rounded-full bg-brand opacity-25 blur-[80px]"
          />
          <div className="ex-scene absolute left-1/2 top-1/2 h-[400px] w-[225px] -translate-x-1/2 -translate-y-1/2 scale-[0.88] sm:h-[460px] sm:w-[259px] sm:scale-100">
            {/* 0: raw take */}
            <ExLayer i={0}>
              <Media
                image={image}
                video={video}
                className="h-full w-full object-cover"
                style={{ filter: "saturate(0.55) brightness(0.92) contrast(0.9)" }}
              />
            </ExLayer>
            {/* 1: colour grade */}
            <ExLayer i={1} clear>
              <div className="h-full w-full bg-[linear-gradient(160deg,rgba(255,140,60,0.42),rgba(255,45,135,0.12)_45%,rgba(30,120,255,0.32))] mix-blend-normal" />
            </ExLayer>
            {/* 2: story scene */}
            <ExLayer i={2} clear>
              <div className="absolute left-[8%] top-[7%] w-[56%] overflow-hidden rounded-xl border-2 border-white shadow-xl">
                <img src={storyImage} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                  That night
                </div>
              </div>
            </ExLayer>
            {/* 3: motion graphics */}
            <ExLayer i={3} clear>
              <div className="absolute right-[7%] top-[34%] rounded-2xl bg-white/95 p-2.5 shadow-xl">
                <div className="font-heading text-[22px] font-extrabold leading-none tracking-tight text-foreground">
                  10,000
                </div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                  subscribers
                </div>
                <div className="mt-1.5 flex h-8 items-end gap-1">
                  {[30, 45, 40, 62, 78, 100].map((h, k) => (
                    <span
                      key={k}
                      className="ex-bar w-2.5 rounded-sm bg-brand"
                      style={{ height: `${h}%`, animationDelay: `${k * 0.12}s` }}
                    />
                  ))}
                </div>
              </div>
              <svg
                viewBox="0 0 100 60"
                className="absolute left-[10%] top-[52%] w-[40%] overflow-visible"
              >
                <path
                  d="M2 50 C 30 50, 40 10, 92 8"
                  fill="none"
                  stroke="#ffd23f"
                  strokeWidth="5"
                  strokeLinecap="round"
                  className="ex-draw"
                />
                <path
                  d="M80 2 L 94 8 L 84 19"
                  fill="none"
                  stroke="#ffd23f"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </ExLayer>
            {/* 4: captions */}
            <ExLayer i={4} clear>
              <p className="absolute inset-x-[6%] bottom-[19%] text-center font-heading text-[23px] font-extrabold uppercase leading-[1.05] tracking-tight text-white [text-shadow:0_3px_12px_rgba(0,0,0,0.55)]">
                {["Quit", "right", "before"].map((w, k) => (
                  <span
                    key={w}
                    className="ex-word inline-block"
                    style={{ animationDelay: `${k * 0.3}s` }}
                  >
                    {w}&nbsp;
                  </span>
                ))}
                <span
                  className="ex-word inline-block text-[#ffd23f]"
                  style={{ animationDelay: "0.9s" }}
                >
                  it works
                </span>
              </p>
            </ExLayer>
            {/* 5: sound */}
            <ExLayer i={5} clear>
              <div className="absolute inset-x-[8%] bottom-[5%] flex h-9 items-center gap-[3px] rounded-full bg-black/45 px-3 backdrop-blur">
                <Music2 className="mr-1 h-3.5 w-3.5 shrink-0 text-white" />
                {Array.from({ length: 26 }).map((_, k) => (
                  <span
                    key={k}
                    className="w-[3px] flex-1 origin-center animate-waveform rounded-full bg-white/90"
                    style={{ height: `${30 + ((k * 37) % 60)}%`, animationDelay: `${-k * 0.09}s` }}
                  />
                ))}
              </div>
            </ExLayer>
          </div>

          {/* "Finished" stamp when the layers snap together */}
          <div className="ex-done absolute left-1/2 top-1 -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-white shadow-xl">
            <Wand2 className="mr-1.5 inline h-3.5 w-3.5 text-[#ffd23f]" />
            Finished edit · ready to post
          </div>
        </div>
      </div>
    </div>
  );
}

function ExLayer({ i, clear, children }: { i: number; clear?: boolean; children: ReactNode }) {
  const l = LAYERS[i];
  return (
    <div
      className={
        "ex-layer absolute inset-0 rounded-[26px] " +
        (clear ? "" : "overflow-hidden bg-black shadow-[0_30px_60px_-30px_rgba(19,19,31,0.6)]")
      }
      style={{ ["--z" as string]: `${i * 68}px` }}
    >
      {clear && (
        // A faint glass sheet, so each layer reads as its own plane when apart.
        <div
          className="ex-sheet absolute inset-0 rounded-[26px] border border-white/70 bg-white/[0.06]"
          style={{ ["--c" as string]: l.color }}
        />
      )}
      <div className="absolute inset-0 overflow-hidden rounded-[26px]">{children}</div>
      <span
        className="ex-tag absolute -right-3 top-3 translate-x-full whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg"
        style={{ background: l.color }}
      >
        {l.label}
      </span>
    </div>
  );
}

/* ============================================================
   Ring of finished shorts
   ============================================================ */
export type RingShort = {
  look: MotionLookId;
  image: string;
  line: string;
  emphasis?: string;
  label: string;
  /** A real finished short (mp4); replaces the still preview. */
  video?: string;
  /** A small tag on the card, e.g. "Real export". */
  badge?: string;
};

export function ShortsRing({ shorts }: { shorts: RingShort[] }) {
  const n = shorts.length;
  const step = 360 / n;
  // Far enough out that neighbours don't touch: card width 190 + gaps.
  const radius = Math.round(230 / (2 * Math.tan(Math.PI / n)));
  return (
    <div className="relative mx-auto h-[460px] w-full overflow-hidden [perspective:1400px] sm:h-[520px]">
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-6 mx-auto h-24 w-[70%] rounded-[50%] bg-brand opacity-30 blur-3xl"
      />
      <div className="absolute left-1/2 top-[46%] h-0 w-0 scale-[0.62] [transform-style:preserve-3d] [transform:rotateX(-6deg)] sm:scale-[0.85] lg:scale-100">
        <div className="ring-spin [transform-style:preserve-3d]">
          {shorts.map((s, i) => (
            <div
              key={s.label + i}
              className="absolute -left-[95px] -top-[169px] w-[190px] [backface-visibility:hidden]"
              style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
            >
              <div className="rounded-[24px] bg-[#13131f] p-1.5 shadow-[0_30px_60px_-28px_rgba(19,19,31,0.7)]">
                {s.video ? (
                  <div className="relative aspect-[9/16] overflow-hidden rounded-[18px]">
                    <Media
                      image={s.image}
                      video={s.video}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    {s.badge && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        {s.badge}
                      </span>
                    )}
                  </div>
                ) : (
                  <LookPreview
                    look={s.look}
                    ratio="9:16"
                    image={s.image}
                    line={s.line}
                    emphasis={s.emphasis}
                    className="rounded-[18px] border-0"
                  />
                )}
              </div>
              <div className="mt-3 text-center text-[13px] font-semibold text-foreground">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   The auto edit's pipeline
   ============================================================ */
const STEPS: { label: string; icon: typeof Film }[] = [
  { label: "Transcribe", icon: Type },
  { label: "Plan graphics", icon: Sparkles },
  { label: "Story scenes", icon: Clapperboard },
  { label: "Cut-out", icon: ScanFace },
  { label: "Captions", icon: Captions },
  { label: "Studio sound", icon: Mic2 },
  { label: "Colour", icon: Palette },
];

/** Seconds for the clip to cross the whole line (styles.css: pipe-travel). */
const PIPE_SECONDS = 9;

export function EditPipeline({ image }: { image: string }) {
  // Pause it while off screen (it's near the bottom of a long page).
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) =>
      el.classList.toggle("is-paused", !e.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="pipe relative overflow-hidden rounded-3xl border border-hairline bg-white px-5 pb-7 pt-6 shadow-[0_1px_2px_rgba(19,19,31,0.04)] md:px-8"
    >
      <div className="flex items-center justify-between text-[13px] font-semibold text-foreground">
        <span>Watch your take go through the edit</span>
        <span className="hidden items-center gap-1.5 text-[12px] font-medium text-muted-foreground sm:flex">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
        </span>
      </div>

      <div className="relative mt-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="relative mx-auto min-w-[680px] pb-2 pt-3">
          {/* The line, filling with the brand gradient as the clip moves */}
          <div className="absolute left-[7%] right-[7%] top-[52px] h-[3px] rounded-full bg-surface-2">
            <div
              className="pipe-fill h-full rounded-full bg-brand"
              style={{ animationDuration: `${PIPE_SECONDS}s` }}
            />
            {/* The clip riding the line, gaining its finish as it goes */}
            <div
              className="pipe-clip absolute -top-[58px] -ml-[24px] w-12"
              style={{ animationDuration: `${PIPE_SECONDS}s` }}
            >
              <div className="relative aspect-[9/16] overflow-hidden rounded-lg border-2 border-white shadow-[0_12px_30px_-10px_rgba(255,45,135,0.7)]">
                <img
                  src={image}
                  alt=""
                  className="pipe-clip-img absolute inset-0 h-full w-full object-cover"
                  style={{ animationDuration: `${PIPE_SECONDS}s` }}
                />
                <span
                  className="pipe-clip-cap absolute inset-x-0.5 bottom-1.5 rounded bg-[#ffd23f] text-center text-[5px] font-black uppercase leading-[8px] text-black"
                  style={{ animationDuration: `${PIPE_SECONDS}s` }}
                >
                  it works
                </span>
              </div>
            </div>
          </div>

          <ol className="relative grid grid-cols-7">
            {STEPS.map((s, i) => {
              // When the clip reaches this node: it crosses the line in the first 80% of the run.
              const at = (i / (STEPS.length - 1)) * PIPE_SECONDS * 0.8;
              return (
                <li key={s.label} className="flex flex-col items-center pt-[30px] text-center">
                  <span
                    className="pipe-node grid h-11 w-11 place-items-center rounded-2xl border border-border bg-white text-muted-foreground"
                    style={{ animationDuration: `${PIPE_SECONDS}s`, animationDelay: `${at}s` }}
                  >
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="mt-2.5 text-[12px] font-semibold text-foreground">
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Hero tilt: the product shot starts leaning back in 3D and
   straightens as you scroll down to it.
   ============================================================ */
export function ScrollTilt({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const t = Math.min(1, window.scrollY / 420);
      const tilt = 20 * (1 - t);
      const scale = 0.94 + 0.06 * t;
      el.style.transform = `perspective(1600px) rotateX(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{ transformOrigin: "50% 0%", willChange: "transform" }}
    >
      {children}
    </div>
  );
}

/* ============================================================
   Hero: the headline's last words cycle through what you get,
   and pieces of an edit float round it in 3D.
   ============================================================ */
const HERO_WORDS = [
  "finished edit.",
  "captions.",
  "story scenes.",
  "studio sound.",
  "pro graphics.",
];

export function RotatingWords({ className }: { className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % HERO_WORDS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={"relative inline-block " + (className ?? "")}>
      <span className="sr-only">{HERO_WORDS[0]}</span>
      <span key={i} aria-hidden className="word-in inline-block text-brand">
        {HERO_WORDS[i]}
      </span>
      {/* A playhead scrubbing under the word, like a timeline */}
      <span
        aria-hidden
        className="absolute -bottom-1 left-0 right-0 h-[6px] overflow-hidden rounded-full bg-foreground/[0.06]"
      >
        <span key={i} className="scrub block h-full rounded-full bg-brand" />
      </span>
    </span>
  );
}

const CUBE_FACES: { icon: typeof Film; bg: string; t: string }[] = [
  { icon: Captions, bg: "linear-gradient(135deg,#ff5a1f,#ff2d87)", t: "rotateY(0deg)" },
  { icon: Music2, bg: "linear-gradient(135deg,#ff2d87,#7b4dff)", t: "rotateY(90deg)" },
  { icon: Sparkles, bg: "linear-gradient(135deg,#7b4dff,#3ba7ff)", t: "rotateY(180deg)" },
  { icon: Film, bg: "linear-gradient(135deg,#3ba7ff,#ff5a1f)", t: "rotateY(-90deg)" },
  { icon: Mic2, bg: "linear-gradient(135deg,#ff8a4c,#ff2d87)", t: "rotateX(90deg)" },
  { icon: Palette, bg: "linear-gradient(135deg,#7b4dff,#ff5a1f)", t: "rotateX(-90deg)" },
];

/** A glossy cube turning in 3D, one tool on each face. */
export function Cube3D({
  size = 84,
  className,
  slow,
}: {
  size?: number;
  className?: string;
  slow?: boolean;
}) {
  const half = size / 2;
  return (
    <div
      className={"[perspective:700px] " + (className ?? "")}
      style={{ width: size, height: size }}
    >
      <div
        className={
          "relative h-full w-full [transform-style:preserve-3d] " +
          (slow ? "cube-spin-slow" : "cube-spin")
        }
      >
        {CUBE_FACES.map((f, k) => (
          <div
            key={k}
            className="absolute inset-0 grid place-items-center rounded-[22%] border border-white/40 text-white shadow-[inset_0_2px_10px_rgba(255,255,255,0.45)]"
            style={{ background: f.bg, transform: `${f.t} translateZ(${half}px)` }}
          >
            <f.icon style={{ width: size * 0.38, height: size * 0.38 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A card that sways gently in 3D while it floats. */
function Sway({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <div className={"absolute [perspective:900px] " + (className ?? "")}>
      <div className="sway [transform-style:preserve-3d]" style={{ animationDelay: `${delay}s` }}>
        {children}
      </div>
    </div>
  );
}

export function HeroFloaters({ image, storyImage }: { image: string; storyImage: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
      {/* Left, high: a short with its caption popping */}
      <Sway className="left-[2.5%] top-[130px]" delay={-1}>
        <div className="w-[112px] rounded-[22px] bg-[#13131f] p-1.5 shadow-[0_30px_60px_-24px_rgba(19,19,31,0.6)]">
          <div className="relative aspect-[9/16] overflow-hidden rounded-[17px]">
            <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
            <p className="absolute inset-x-1 bottom-4 text-center font-heading text-[12px] font-extrabold uppercase leading-tight text-white">
              <span className="ex-word inline-block">Stop&nbsp;</span>
              <span
                className="ex-word inline-block text-[#ffd23f]"
                style={{ animationDelay: "0.35s" }}
              >
                scrolling
              </span>
            </p>
          </div>
        </div>
      </Sway>

      {/* Left, low: a timeline with a playhead running over it */}
      <Sway className="left-[3%] top-[540px]" delay={-3}>
        <div className="w-[210px] rounded-2xl border border-hairline bg-white/90 p-3 shadow-[0_24px_50px_-24px_rgba(19,19,31,0.45)] backdrop-blur">
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
            <span>Timeline</span>
            <span className="text-primary">Auto edit</span>
          </div>
          <div className="relative space-y-1.5">
            <div className="flex gap-1">
              <span className="h-3.5 w-[38%] rounded bg-[#ff5a1f]" />
              <span className="h-3.5 w-[22%] rounded bg-[#ff2d87]" />
              <span className="h-3.5 flex-1 rounded bg-[#7b4dff]" />
            </div>
            <div className="flex gap-1">
              <span className="ml-[12%] h-3.5 w-[30%] overflow-hidden rounded">
                <img src={storyImage} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="ml-[10%] h-3.5 w-[26%] rounded bg-[#3ba7ff]" />
            </div>
            <div className="flex h-3.5 items-center gap-[2px] rounded bg-emerald-100 px-1">
              {Array.from({ length: 22 }).map((_, k) => (
                <span
                  key={k}
                  className="w-[2px] flex-1 rounded-full bg-emerald-500"
                  style={{ height: `${30 + ((k * 41) % 65)}%` }}
                />
              ))}
            </div>
            <span className="playhead absolute -bottom-1 -top-1 w-[2px] rounded-full bg-foreground">
              <span className="absolute -left-[3px] -top-1 h-2 w-2 rounded-full bg-foreground" />
            </span>
          </div>
        </div>
      </Sway>

      {/* Right, high: the turning cube */}
      <div className="absolute right-[5%] top-[120px] float-3d">
        <Cube3D size={86} />
      </div>
      <div className="absolute left-[11%] top-[400px] float-3d [animation-delay:-2s]">
        <Cube3D size={40} slow />
      </div>

      {/* Right, middle: studio voice */}
      <Sway className="right-[2.5%] top-[330px]" delay={-2}>
        <div className="w-[150px] rounded-2xl border border-hairline bg-white/90 p-3 shadow-[0_24px_50px_-24px_rgba(19,19,31,0.45)] backdrop-blur">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-purple-100 text-purple-600">
              <Mic2 className="h-3.5 w-3.5" />
            </span>
            Studio voice
          </div>
          <div className="mt-2.5 flex h-7 items-center gap-[3px]">
            {Array.from({ length: 18 }).map((_, k) => (
              <span
                key={k}
                className="w-[3px] flex-1 animate-waveform rounded-full bg-gradient-to-t from-[#7b4dff] to-[#ff2d87]"
                style={{ height: `${35 + ((k * 29) % 60)}%`, animationDelay: `${-k * 0.08}s` }}
              />
            ))}
          </div>
        </div>
      </Sway>

      {/* Right, low: a growing chart (motion graphics) */}
      <Sway className="right-[6%] top-[520px]" delay={-4}>
        <div className="w-[132px] rounded-2xl bg-brand p-3 text-white shadow-[0_24px_50px_-20px_rgba(255,45,135,0.6)]">
          <div className="font-heading text-[22px] font-extrabold leading-none tracking-tight">
            +312%
          </div>
          <div className="text-[9px] font-semibold uppercase tracking-wider text-white/80">
            views
          </div>
          <div className="mt-2 flex h-9 items-end gap-1">
            {[25, 40, 35, 58, 72, 100].map((h, k) => (
              <span
                key={k}
                className="ex-bar flex-1 rounded-sm bg-white/90"
                style={{ height: `${h}%`, animationDelay: `${k * 0.12}s` }}
              />
            ))}
          </div>
        </div>
      </Sway>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Zap,
  Type,
  Film,
  Music2,
  Volume2,
  FileText,
  Play,
  Pause,
  Check,
  Plus,
  Minus,
  Sparkles,
  Upload,
  Layers,
  Captions,
  ImagePlus,
  Palette,
  Redo2,
  Scissors,
  Undo2,
  Wand2,
  Bell,
  Settings,
  User,
  MousePointer2,
  Search,
  ChevronDown,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Youtube,
  Instagram,
  Linkedin,
  Facebook,
  Mic2,
  Download,
  ShieldCheck,
} from "lucide-react";
import logoUrl from "@/assets/logo-white.svg";
import logoDarkUrl from "@/assets/logo-black.svg";
import { PLANS, PLAN_IDS, planFeatures } from "@/lib/plans";
import { MAX_UPLOAD_MB } from "@/lib/upload-rules";
import creatorPortrait from "@/assets/creator-portrait.jpg";
import creatorPortraitGraded from "@/assets/creator-portrait-graded.jpg";
import editingDesk from "@/assets/editing-desk.jpg";
import btsStudio from "@/assets/bts-studio.jpg";
import phoneShort from "@/assets/phone-short.jpg";
import creator2 from "@/assets/creator-2.jpg";
import creator3 from "@/assets/creator-3.jpg";
import studioMics from "@/assets/studio-mics.jpg";
import deskOverhead from "@/assets/desk-overhead.jpg";
// A real Stuccord export (Monument look), web copy: 720p, silent.
import realExportVideo from "@/assets/real-export-monument.mp4";
import realExportPoster from "@/assets/real-export-monument.jpg";
import {
  EditPipeline,
  ExplodedEdit,
  HeroFloaters,
  RotatingWords,
  ScrollTilt,
  ShortsRing,
  type RingShort,
} from "@/components/landing-motion";

export const Route = createFileRoute("/")({
  component: Landing,
});

/* ============================================================
   Scroll reveal: fades and lifts its children in when they
   scroll into view (styles: .reveal / .is-in in styles.css).
   ============================================================ */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, shown };
}

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={"reveal " + (shown ? "is-in " : "") + className}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* Soft colour tints for icons, chips and cards. (violet-* is remapped to the
   orange accent in styles.css, so the purple tone uses purple-*.) */
const TONES = {
  orange: {
    tile: "bg-orange-100 text-orange-600",
    soft: "bg-orange-50",
    chip: "bg-orange-100 text-orange-700",
  },
  pink: {
    tile: "bg-pink-100 text-pink-600",
    soft: "bg-pink-50",
    chip: "bg-pink-100 text-pink-700",
  },
  purple: {
    tile: "bg-purple-100 text-purple-600",
    soft: "bg-purple-50",
    chip: "bg-purple-100 text-purple-700",
  },
  sky: { tile: "bg-sky-100 text-sky-600", soft: "bg-sky-50", chip: "bg-sky-100 text-sky-700" },
  emerald: {
    tile: "bg-emerald-100 text-emerald-600",
    soft: "bg-emerald-50",
    chip: "bg-emerald-100 text-emerald-700",
  },
  amber: {
    tile: "bg-amber-100 text-amber-600",
    soft: "bg-amber-50",
    chip: "bg-amber-100 text-amber-800",
  },
} as const;
type Tone = keyof typeof TONES;

/* ============================================================
   Nav
   ============================================================ */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={
        "sticky top-0 z-50 transition-all duration-300 " +
        (scrolled
          ? "border-b border-hairline bg-white/80 shadow-[0_8px_30px_-20px_rgba(19,19,31,0.25)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent")
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <a href="#top" className="flex items-center gap-2">
          <img
            src={logoDarkUrl}
            alt="Stuccord Motion logo"
            width={36}
            height={36}
            className="h-9 w-9"
          />
          <span className="font-heading text-[17px] font-bold tracking-tight text-foreground">
            Stuccord <span className="text-primary">Motion</span>
          </span>
        </a>
        <nav className="hidden items-center gap-1 md:flex">
          {[
            ["How it works", "#workflow"],
            ["Features", "#product"],
            ["Before / after", "#compare"],
            ["Pricing", "#pricing"],
            ["FAQ", "#faq"],
          ].map(([l, h]) => (
            <a
              key={l}
              href={h}
              className="rounded-full px-3.5 py-2 text-[14px] font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              {l}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href="/auth"
            className="hidden rounded-full px-4 py-2 text-[14px] font-medium text-foreground transition-colors hover:bg-surface-2 md:block"
          >
            Sign in
          </a>
          <a
            href="/auth"
            className="group inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[14px] font-semibold text-white transition-all hover:bg-primary"
          >
            Start free
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </header>
  );
}

function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <img
      src={logoUrl}
      alt="Stuccord Motion logo"
      width={80}
      height={80}
      className={`${className} object-contain`}
    />
  );
}

/* ============================================================
   Hero
   ============================================================ */
function HeroBackdrop() {
  // Slowly drifting colour blobs on white, with a faint dot grid on top.
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-[10%] -top-[20%] h-[620px] w-[620px] animate-blob-a rounded-full bg-[#ff8a4c] opacity-40 blur-[110px]" />
      <div className="absolute -right-[8%] top-[-10%] h-[560px] w-[560px] animate-blob-b rounded-full bg-[#ff4fa0] opacity-30 blur-[110px]" />
      <div className="absolute left-[30%] top-[25%] h-[520px] w-[620px] animate-blob-b rounded-full bg-[#8b6bff] opacity-25 blur-[120px] [animation-delay:-8s]" />
      <div className="absolute right-[15%] top-[45%] h-[320px] w-[320px] animate-blob-a rounded-full bg-[#5ab8ff] opacity-25 blur-[100px] [animation-delay:-12s]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: "radial-gradient(rgba(19,19,31,0.12) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, black, transparent 75%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 75%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-white" />
    </div>
  );
}

function Hero() {
  return (
    <section id="top" className="relative -mt-16 overflow-hidden pt-16">
      <HeroBackdrop />
      <HeroFloaters image={phoneShort} storyImage={btsStudio} />

      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-14 text-center md:pt-20">
        <a
          href="#workflow"
          className="group inline-flex animate-fade-up items-center gap-2 rounded-full border border-hairline bg-white/80 py-1 pl-1 pr-3.5 text-[13px] font-medium text-foreground shadow-sm backdrop-blur transition-colors hover:bg-white"
        >
          <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
            New
          </span>
          The edit now makes itself
          <ArrowRight className="h-3.5 w-3.5 text-ink-soft transition-transform group-hover:translate-x-0.5" />
        </a>

        <h1 className="mx-auto mt-7 max-w-5xl animate-fade-up font-heading text-[44px] font-extrabold leading-[1.02] tracking-[-0.045em] text-foreground [animation-delay:80ms] sm:text-[64px] lg:text-[84px]">
          Upload the take.
          <br />
          Get the <RotatingWords />
        </h1>

        <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-[17px] leading-relaxed text-ink-soft [animation-delay:160ms] md:text-[19px]">
          Stuccord turns a raw talking-head video into a polished motion-graphics edit: captions,
          graphics on your words, AI story scenes, zooms and studio sound. Made for you,
          automatically.
        </p>

        <div className="mt-9 flex animate-fade-up flex-col items-stretch justify-center gap-3 [animation-delay:240ms] sm:flex-row sm:items-center">
          <a
            href="/auth"
            className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-4 text-[16px] font-semibold text-white shadow-[0_14px_40px_-12px_rgba(255,90,31,0.7)] transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-12px_rgba(255,90,31,0.8)]"
          >
            <Sparkles className="h-4 w-4" />
            Make my first video, free
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
          <a
            href="#compare"
            className="inline-flex items-center justify-center gap-2.5 rounded-full border border-border bg-white px-6 py-4 text-[16px] font-semibold text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-foreground text-white">
              <Play className="ml-px h-2.5 w-2.5" fill="currentColor" />
            </span>
            See before and after
          </a>
        </div>

        <ul className="mt-6 flex animate-fade-up flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] text-ink-soft [animation-delay:320ms]">
          {["No card needed", "Free plan", "Your footage never trains AI"].map((t) => (
            <li key={t} className="flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              {t}
            </li>
          ))}
        </ul>

        {/* The product, front and centre, with live cards floating off its edges. */}
        <div className="relative mx-auto mt-16 max-w-6xl animate-fade-up text-left [animation-delay:420ms]">
          <div className="absolute -inset-x-10 -bottom-10 top-10 rounded-[40px] bg-brand opacity-25 blur-3xl" />
          <ScrollTilt className="relative">
            <div className="relative rounded-[22px] border border-white/60 bg-white/50 p-2 shadow-[0_50px_120px_-40px_rgba(19,19,31,0.45)] backdrop-blur-xl">
              <DesktopEditor />
            </div>
          </ScrollTilt>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   "Made for every feed" strip and quick stats
   ============================================================ */
/** The X (Twitter) mark: lucide only has the old bird. */
function XMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79L17.75 3Zm-1.08 16.2h1.7L7.4 4.7H5.58l11.09 14.5Z" />
    </svg>
  );
}

const FEEDS = [
  { name: "TikTok", icon: Music2, color: "text-pink-500" },
  { name: "Instagram Reels", icon: Instagram, color: "text-fuchsia-600" },
  { name: "YouTube Shorts", icon: Youtube, color: "text-red-500" },
  { name: "YouTube", icon: Youtube, color: "text-red-500" },
  { name: "LinkedIn", icon: Linkedin, color: "text-sky-600" },
  { name: "X", icon: XMark, color: "text-foreground" },
  { name: "Facebook", icon: Facebook, color: "text-blue-600" },
];

function FeedStrip() {
  const row = [...FEEDS, ...FEEDS];
  return (
    <section className="relative border-y border-hairline bg-white py-10">
      <p className="text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Made for every feed you post to
      </p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-marquee gap-12 pr-12">
          {row.map((f, i) => (
            <span
              key={f.name + i}
              className="flex items-center gap-2.5 whitespace-nowrap font-heading text-[20px] font-bold tracking-tight text-foreground/70"
            >
              <f.icon className={"h-6 w-6 " + f.color} />
              {f.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats: { v: string; l: string; tone: Tone; icon: typeof Zap }[] = [
    { v: "Automatic", l: "From upload to finished edit", tone: "orange", icon: Wand2 },
    { v: "16", l: "Motion graphic types", tone: "pink", icon: Layers },
    { v: "Word by word", l: "Captions, timed to your voice", tone: "purple", icon: Type },
    { v: "Studio", l: "Voice cleanup and mastering", tone: "sky", icon: Volume2 },
  ];
  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 py-14 md:grid-cols-4 md:gap-5">
        {stats.map((s, i) => (
          <Reveal key={s.l} delay={i * 80}>
            <div className={"lift h-full rounded-2xl p-5 md:p-6 " + TONES[s.tone].soft}>
              <span
                className={"grid h-10 w-10 place-items-center rounded-xl " + TONES[s.tone].tile}
              >
                <s.icon className="h-5 w-5" />
              </span>
              <div className="mt-4 font-heading text-[22px] font-extrabold tracking-tight text-foreground md:text-[26px]">
                {s.v}
              </div>
              <div className="mt-1 text-[14px] text-ink-soft">{s.l}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------
   The editor under the headline is a live demo on a 19 s loop,
   the way Captions and Submagic show theirs (a scripted run, not a
   static shot):
     0    – 1.2  a take uploads
     1.2  – 6    the auto edit runs: checklist, timeline fills in, render %
     6    – 14   it plays: word-by-word captions, a zoom, story scenes
     14   – 16   a pointer picks another look (the grade changes)
     16   – 19   it clicks Export; "Your video is ready"
   ------------------------------------------------------------ */
const DEMO_LOOP = 19;
const DEMO_UPLOAD = 1.2;
const DEMO_EDIT_END = 6;
const DEMO_PLAY_END = 14;
const DEMO_LOOK_CLICK = 15.1;
const DEMO_EXPORT_CLICK = 16.6;

const DEMO_CHECKS = [
  "Transcribing",
  "Planning graphics",
  "Story scenes",
  "Studio sound",
  "Colour grade",
];

/** Caption lines over the 8 s video: [start s, word] — the starred word gets the accent. */
const DEMO_LINES: [number, string][][] = [
  [
    [0, "Most"],
    [0.4, "people"],
    [0.8, "quit"],
    [1.2, "right"],
    [1.5, "before"],
    [1.9, "it"],
    [2.1, "*works."],
  ],
  [
    [3.1, "That"],
    [3.4, "night"],
    [3.8, "changed"],
    [4.2, "*everything."],
  ],
  [
    [4.9, "I"],
    [5.1, "almost"],
    [5.5, "did"],
    [5.8, "*too."],
  ],
  [
    [6.4, "Here's"],
    [6.8, "what"],
    [7.0, "I"],
    [7.3, "*learned."],
  ],
];

function useDemoClock() {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(9);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    let last = performance.now();
    let clock = 0;
    const io =
      typeof IntersectionObserver !== "undefined" && ref.current
        ? new IntersectionObserver(([e]) => (visible = e.isIntersecting))
        : null;
    if (io && ref.current) io.observe(ref.current);
    const id = setInterval(() => {
      const now = performance.now();
      if (visible) {
        clock = (clock + (now - last) / 1000) % DEMO_LOOP;
        setT(clock);
      }
      last = now;
    }, 80);
    return () => {
      clearInterval(id);
      io?.disconnect();
    };
  }, []);
  return { ref, t };
}

function DesktopEditor() {
  const { ref: rootRef, t } = useDemoClock();
  const lookRef = useRef<HTMLSpanElement>(null);
  const exportRef = useRef<HTMLSpanElement>(null);
  const [targets, setTargets] = useState<{ look?: [number, number]; exp?: [number, number] }>({});

  // Where the pointer goes: measured, since the panels change with the screen size.
  useEffect(() => {
    const measure = () => {
      const root = rootRef.current?.getBoundingClientRect();
      const at = (el: HTMLElement | null): [number, number] | undefined => {
        const r = el?.getBoundingClientRect();
        if (!root || !r || r.width === 0) return undefined;
        return [r.left - root.left + r.width / 2, r.top - root.top + r.height / 2];
      };
      setTargets({ look: at(lookRef.current), exp: at(exportRef.current) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [rootRef]);

  const uploading = t < DEMO_UPLOAD;
  const editing = t >= DEMO_UPLOAD && t < DEMO_EDIT_END;
  const editP = Math.min(1, Math.max(0, (t - DEMO_UPLOAD) / (DEMO_EDIT_END - DEMO_UPLOAD)));
  const checksDone = editing
    ? Math.floor(editP * DEMO_CHECKS.length + 0.001)
    : uploading
      ? 0
      : DEMO_CHECKS.length;
  const playing = t >= DEMO_EDIT_END && t < DEMO_PLAY_END;
  const v = playing ? t - DEMO_EDIT_END : t >= DEMO_PLAY_END ? 4.3 : 0; // video time 0–8 s
  const playP = v / 8;
  const graded = checksDone >= 5;
  const warm = t >= DEMO_LOOK_CLICK;
  const ready = t >= DEMO_EXPORT_CLICK + 0.5;
  const step = uploading ? 0 : editing ? 1 : playing ? 2 : t < DEMO_EXPORT_CLICK ? 3 : 4;

  const accent = warm ? "#f59e0b" : "#ff5a1f";
  const filter = !graded
    ? "saturate(0.45) brightness(0.92) contrast(0.92)"
    : warm
      ? "saturate(1.15) sepia(0.28) contrast(1.06)"
      : "saturate(1.1) contrast(1.05)";

  const line = [...DEMO_LINES].reverse().find((l) => v >= l[0][0]) ?? DEMO_LINES[0];
  const showCaptions = graded && (playing || t >= DEMO_PLAY_END);
  const story = v >= 3.04 && v < 6.24;
  const storyImg = v < 4.64 ? editingDesk : btsStudio;
  const zoom = v >= 1.5 && v < 2.6;
  const keyLine = graded && v >= 0.4 && v < 2.8 && playing;

  // The pointer: comes in for the look change and the export, gone otherwise.
  let cursor: [number, number] | undefined;
  let clicking = false;
  if (t >= DEMO_PLAY_END - 0.3 && t < DEMO_EXPORT_CLICK + 0.9) {
    cursor = t < DEMO_LOOK_CLICK + 0.4 ? targets.look : targets.exp;
    clicking = Math.abs(t - DEMO_LOOK_CLICK) < 0.18 || Math.abs(t - DEMO_EXPORT_CLICK) < 0.18;
  }

  const wave = [
    4, 9, 14, 8, 16, 22, 12, 18, 26, 14, 9, 20, 28, 16, 10, 6, 14, 22, 18, 12, 8, 16, 24, 12, 7, 13,
    19, 11, 6, 15, 23, 17, 9, 12, 20, 26, 14, 8, 18, 10, 6, 14, 21, 13, 9, 17, 24, 11,
  ];
  const rail = [Layers, Scissors, Type, Captions, Wand2, ImagePlus, Music2, Palette];
  const assets = [
    { src: creatorPortrait, name: "take-03.mp4" },
    { src: editingDesk, name: "story-1.png" },
    { src: btsStudio, name: "story-2.png" },
    { src: null, name: "music.mp3" },
  ];
  const ruler = ["00:00", "00:02", "00:04", "00:06", "00:08"];
  const capBlocks = [12, 16, 10, 14, 9, 13, 11];
  const fmt = (s: number) => `00:0${Math.min(8, Math.floor(s))}`;
  const steps = ["Upload", "Auto edit", "Preview", "Pick a look", "Export"];

  return (
    <div ref={rootRef} className="relative">
      {/* The steps of the run, lighting up in turn */}
      <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5 px-2 pt-1">
        {steps.map((s, i) => (
          <span
            key={s}
            className={
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold transition-all duration-500 " +
              (i === step
                ? "bg-foreground text-white shadow-[0_8px_20px_-10px_rgba(19,19,31,0.6)]"
                : i < step
                  ? "bg-white/80 text-foreground"
                  : "bg-white/50 text-muted-foreground")
            }
          >
            <span
              className={
                "grid h-4 w-4 place-items-center rounded-full text-[9px] " +
                (i < step
                  ? "bg-emerald-500 text-white"
                  : i === step
                    ? "bg-brand text-white"
                    : "bg-surface-2 text-muted-foreground")
              }
            >
              {i < step ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : i + 1}
            </span>
            {s}
          </span>
        ))}
      </div>

      <div className="relative rounded-2xl p-px [background:linear-gradient(140deg,color-mix(in_oklab,var(--color-primary)_70%,transparent),rgba(255,255,255,0.06)_35%,rgba(255,255,255,0.04)_70%,color-mix(in_oklab,var(--color-primary-glow)_50%,transparent))] shadow-[0_40px_120px_-30px_color-mix(in_oklab,var(--color-primary)_55%,black)]">
        <div className="relative overflow-hidden rounded-[15px] bg-[#0b0b10] text-white">
          {/* Title bar */}
          <div className="flex items-center gap-4 border-b border-white/[0.07] px-3 py-2 text-[11px]">
            <span className="flex items-center gap-2">
              <LogoMark className="h-6 w-6" />
              <span className="font-semibold">Editor</span>
            </span>
            <span className="hidden gap-3 text-white/55 md:flex">
              {["File", "Edit", "View", "Help"].map((m) => (
                <span key={m}>{m}</span>
              ))}
            </span>
            <span className="mx-auto hidden min-w-[220px] items-center justify-center gap-2 text-white/55 sm:flex">
              {uploading ? (
                <>
                  Uploading
                  <span className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="block h-full rounded-full bg-white/70"
                      style={{ width: `${(t / DEMO_UPLOAD) * 100}%` }}
                    />
                  </span>
                </>
              ) : editing ? (
                <>
                  Auto edit
                  <span className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${editP * 100}%` }}
                    />
                  </span>
                  <span className="w-8 tabular-nums">{Math.round(editP * 100)}%</span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-500 text-black">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  Edit ready
                </span>
              )}
            </span>
            <span className="ml-auto flex items-center gap-3 text-white/55 sm:ml-0">
              <span className="relative hidden sm:block">
                <Bell className="h-3.5 w-3.5" />
                {ready && (
                  <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </span>
              <Settings className="hidden h-3.5 w-3.5 sm:block" />
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">
                <User className="h-3 w-3" />
              </span>
              <span
                ref={exportRef}
                className={
                  "inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-foreground transition-transform duration-150 " +
                  (clicking && t > DEMO_LOOK_CLICK + 0.5 ? "scale-90" : "")
                }
              >
                <Upload className="h-3 w-3" />
                Export
              </span>
            </span>
          </div>

          <div className="flex">
            {/* Tool rail */}
            <div className="hidden flex-col items-center gap-4 border-r border-white/[0.07] px-2.5 py-4 text-white/45 md:flex">
              <MousePointer2 className="h-4 w-4 text-primary" />
              {rail.map((Icon, i) => (
                <Icon key={i} className="h-4 w-4" />
              ))}
            </div>

            {/* Assets */}
            <div className="hidden w-[210px] shrink-0 border-r border-white/[0.07] p-3 lg:block">
              <div className="text-[12px] font-semibold">Project assets</div>
              <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-white/[0.05] px-2 py-1.5 text-[10px] text-white/40">
                <Search className="h-3 w-3" />
                Search footage &amp; files
              </div>
              <div className="mt-3 flex gap-3 border-b border-white/[0.07] text-[10px] text-white/45">
                {["Footage", "All", "Pictures", "Sound"].map((tab) => (
                  <span
                    key={tab}
                    className={
                      tab === "All" ? "-mb-px border-b border-primary pb-1.5 text-white" : "pb-1.5"
                    }
                  >
                    {tab}
                  </span>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {assets.map((a, i) => {
                  // The take arrives first; the story pictures and music once the edit makes them.
                  const shown = i === 0 ? true : !uploading && checksDone >= (i === 3 ? 4 : 3);
                  return (
                    <div
                      key={a.name}
                      className={
                        "transition-all duration-500 " +
                        (shown ? "opacity-100" : "scale-95 opacity-0")
                      }
                    >
                      <div className="relative">
                        {a.src ? (
                          <img
                            src={a.src}
                            alt=""
                            loading="lazy"
                            className="h-[58px] w-full rounded-lg object-cover"
                          />
                        ) : (
                          <span className="flex h-[58px] w-full items-center justify-center gap-[3px] rounded-lg bg-white/[0.05]">
                            {[8, 16, 11, 20, 14, 9, 17].map((h, k) => (
                              <span
                                key={k}
                                className="w-[3px] animate-waveform rounded-full bg-primary-glow/80"
                                style={{ height: h, animationDelay: `${-k * 0.12}s` }}
                              />
                            ))}
                          </span>
                        )}
                        {i === 0 && uploading && (
                          <span className="absolute inset-x-1.5 bottom-1.5 h-1 overflow-hidden rounded-full bg-black/50">
                            <span
                              className="block h-full rounded-full bg-white"
                              style={{ width: `${(t / DEMO_UPLOAD) * 100}%` }}
                            />
                          </span>
                        )}
                        {i > 0 && (
                          <span className="absolute left-1 top-1 rounded bg-primary/90 px-1 text-[7px] font-bold uppercase text-white">
                            AI
                          </span>
                        )}
                      </div>
                      <div className="mt-1 truncate text-[9px] text-white/50">{a.name}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Preview */}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center justify-center gap-1 pt-2.5 text-[10px] text-white/55">
                Projects / <span className="text-white">hook-take-03</span>
                <ChevronDown className="h-3 w-3" />
              </div>
              <div className="flex flex-1 items-center justify-center px-4 py-3">
                <div className="relative aspect-[9/16] w-[150px] overflow-hidden rounded-xl ring-1 ring-white/10 sm:w-[170px]">
                  <img
                    src={creatorPortrait}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-700"
                    style={{ filter, transform: zoom ? "scale(1.16)" : "scale(1)" }}
                  />
                  {/* AI story scene */}
                  <div
                    className={
                      "absolute inset-0 transition-opacity duration-500 " +
                      (story && graded ? "opacity-100" : "opacity-0")
                    }
                  >
                    <img
                      key={storyImg}
                      src={storyImg}
                      alt=""
                      className="absolute inset-0 h-full w-full animate-[kenburns_1.8s_ease-out_both] object-cover"
                      style={{
                        filter: graded
                          ? warm
                            ? "sepia(0.28) saturate(1.1)"
                            : undefined
                          : undefined,
                      }}
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/55 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
                      Story scene
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/70" />
                  <span className="absolute right-2 top-2 rounded bg-primary px-1 py-0.5 text-[8px] font-medium text-primary-foreground">
                    1080p
                  </span>
                  {/* Key-line graphic */}
                  <div
                    className={
                      "absolute left-2 top-8 rounded-lg bg-white px-2 py-1 text-black shadow-lg transition-all duration-500 " +
                      (keyLine ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0")
                    }
                  >
                    <div
                      className="font-display text-[15px] font-extrabold leading-none"
                      style={{ color: accent }}
                    >
                      90%
                    </div>
                    <div className="text-[7px] font-semibold uppercase tracking-wider text-black/60">
                      quit too early
                    </div>
                  </div>
                  {/* Raw until the edit lands */}
                  {!graded && (
                    <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[9px] font-semibold uppercase tracking-[0.2em] text-white/70">
                      {uploading ? "Raw take" : "Editing…"}
                    </span>
                  )}
                  {/* Word-by-word captions */}
                  {showCaptions && (
                    <div className="absolute inset-x-2 bottom-5 text-center font-display text-[13px] font-bold uppercase leading-[1.1] [text-shadow:0_2px_10px_rgba(0,0,0,0.7)]">
                      {line.map(([at, w]) => {
                        const on = v >= at;
                        const star = w.startsWith("*");
                        const word = star ? w.slice(1) : w;
                        return (
                          <span
                            key={at}
                            className={
                              "mx-[2px] inline-block transition-all duration-200 " +
                              (on ? "scale-100 opacity-100" : "scale-75 opacity-0")
                            }
                          >
                            {star ? (
                              <span
                                className="inline-block -rotate-1 rounded px-1 text-white"
                                style={{ background: accent }}
                              >
                                {word}
                              </span>
                            ) : (
                              word
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              {/* Transport */}
              <div className="flex items-center justify-between border-t border-white/[0.07] px-3 py-2 text-[10px] text-white/55">
                <span className="tabular-nums">
                  <span className="text-white">{fmt(v)}</span> / 00:08
                </span>
                <span className="flex items-center gap-3">
                  <SkipBack className="h-3 w-3" />
                  <Rewind className="h-3 w-3" />
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-black">
                    {playing ? (
                      <Pause className="h-2.5 w-2.5" fill="currentColor" />
                    ) : (
                      <Play className="h-2.5 w-2.5" fill="currentColor" />
                    )}
                  </span>
                  <FastForward className="h-3 w-3" />
                  <SkipForward className="h-3 w-3" />
                </span>
                <span className="flex items-center gap-2">
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 tabular-nums">100%</span>
                  <Maximize2 className="h-3 w-3" />
                </span>
              </div>
            </div>

            {/* AI edit panel */}
            <div className="hidden w-[230px] shrink-0 border-l border-white/[0.07] p-3 lg:block">
              <div className="flex gap-3 border-b border-white/[0.07] text-[10px] text-white/45">
                {["Captions", "AI edit", "Sound", "Look"].map((tab) => (
                  <span
                    key={tab}
                    className={
                      tab === "AI edit"
                        ? "-mb-px border-b border-primary pb-1.5 text-white"
                        : "pb-1.5"
                    }
                  >
                    {tab}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold">
                <Sparkles
                  className={"h-3.5 w-3.5 text-primary " + (editing ? "animate-pulse" : "")}
                />
                Auto edit
              </div>
              {/* The run, ticking off */}
              <ul className="mt-2.5 space-y-1.5">
                {DEMO_CHECKS.map((c, i) => {
                  const done = i < checksDone;
                  const now = editing && i === checksDone;
                  return (
                    <li
                      key={c}
                      className={
                        "flex items-center gap-2 text-[10px] transition-colors " +
                        (done ? "text-white/85" : now ? "text-white" : "text-white/30")
                      }
                    >
                      <span
                        className={
                          "grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full " +
                          (done
                            ? "bg-emerald-500 text-black"
                            : now
                              ? "border border-primary"
                              : "border border-white/20")
                        }
                      >
                        {done ? (
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        ) : now ? (
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-primary" />
                        ) : null}
                      </span>
                      {c}
                      {now && <span className="ml-auto text-white/40">…</span>}
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3">
                {["Cut fillers & retakes", "Story scenes", "Studio voice"].map((label) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-[10px] text-white/75"
                  >
                    {label}
                    <span className="flex h-3.5 w-6 items-center justify-end rounded-full bg-primary p-[2px]">
                      <span className="h-2.5 w-2.5 rounded-full bg-white" />
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-[10px] text-white/45">Look</div>
              <div className="mt-1.5 flex gap-1.5">
                {["#ff5a1f", "#e5e7eb", "#f59e0b", "#22d3ee", "#f5e6c8"].map((c, i) => {
                  const selected = warm ? i === 2 : i === 0;
                  return (
                    <span
                      key={c}
                      ref={i === 2 ? lookRef : undefined}
                      className={
                        "h-4 w-4 rounded-full border transition-all duration-200 " +
                        (selected ? "border-white ring-2 ring-primary/50" : "border-white/20") +
                        (i === 2 && clicking && t < DEMO_LOOK_CLICK + 0.5 ? " scale-75" : "")
                      }
                      style={{ background: c }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="border-t border-white/[0.07]">
            <div className="flex items-center gap-3 px-3 py-1.5 text-[10px] text-white/45">
              <span className="flex items-center gap-1.5">
                Speed <span className="rounded bg-primary/20 px-1 text-primary">1.0x</span>
              </span>
              <span className="flex items-center gap-1.5">
                <ZoomOut className="h-3 w-3" />
                <span className="relative h-0.5 w-16 rounded-full bg-white/15">
                  <span className="absolute -top-[3px] left-1/2 h-2 w-2 rounded-full bg-primary" />
                </span>
                <ZoomIn className="h-3 w-3" />
              </span>
              <span className="ml-auto flex gap-2.5">
                <Undo2 className="h-3 w-3" />
                <Redo2 className="h-3 w-3" />
              </span>
            </div>
            <div className="flex">
              <div className="hidden w-[110px] shrink-0 space-y-1.5 border-r border-white/[0.07] px-3 pb-3 pt-6 text-[10px] text-white/55 sm:block">
                {[
                  [Layers, "Graphics"],
                  [Captions, "Captions"],
                  [Volume2, "Voice"],
                  [Film, "Footage"],
                ].map(([Icon, l]) => {
                  const I = Icon as typeof Film;
                  return (
                    <div key={l as string} className="flex h-6 items-center gap-1.5">
                      <I className="h-3 w-3" />
                      {l as string}
                    </div>
                  );
                })}
              </div>
              <div className="relative min-w-0 flex-1 space-y-1.5 px-3 pb-3">
                <div className="flex h-5 items-end justify-between text-[9px] tabular-nums text-white/35">
                  {ruler.map((r) => (
                    <span key={r}>{r}</span>
                  ))}
                </div>
                <div
                  className="pointer-events-none absolute bottom-2 top-1 z-10 w-px bg-primary-glow shadow-[0_0_8px_var(--color-primary-glow)]"
                  style={{ left: `calc(12px + (100% - 24px) * ${playP})` }}
                >
                  <span className="absolute -left-1 -top-0.5 h-2 w-2 rotate-45 bg-primary-glow" />
                </div>
                <Track>
                  <span
                    className="truncate rounded-md bg-primary/75 px-2 text-[9px] leading-5 transition-all duration-700"
                    style={{
                      width: checksDone >= 2 ? "30%" : "0%",
                      opacity: checksDone >= 2 ? 1 : 0,
                    }}
                  >
                    Key line
                  </span>
                  <span
                    className="ml-[8%] truncate rounded-md bg-primary-glow/60 px-2 text-[9px] leading-5 transition-all duration-700"
                    style={{
                      width: checksDone >= 3 ? "40%" : "0%",
                      opacity: checksDone >= 3 ? 1 : 0,
                    }}
                  >
                    Story · 2 scenes
                  </span>
                </Track>
                <Track>
                  {capBlocks.map((w, i) => (
                    <span
                      key={i}
                      className="mr-[2%] truncate rounded bg-white/[0.12] px-1.5 text-[8px] leading-4 text-white/60 transition-opacity duration-300"
                      style={{
                        width: `${w}%`,
                        opacity: checksDone >= 1 || (editing && editP * 5 * 7 > i) ? 1 : 0,
                      }}
                    >
                      T
                    </span>
                  ))}
                </Track>
                <Track>
                  <span className="flex h-4 w-full items-center gap-[2px]">
                    {wave.map((h, i) => (
                      <span
                        key={i}
                        className={
                          "w-full rounded-full transition-colors duration-700 " +
                          (checksDone >= 4 ? "bg-primary-glow/70" : "bg-white/20")
                        }
                        style={{ height: `${h / 2}px` }}
                      />
                    ))}
                  </span>
                </Track>
                <Track>
                  {[
                    creatorPortrait,
                    phoneShort,
                    creatorPortrait,
                    phoneShort,
                    creatorPortrait,
                    phoneShort,
                  ].map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt=""
                      loading="lazy"
                      className="mr-[1%] h-5 w-[15.6%] rounded object-cover transition-[filter] duration-700"
                      style={{ filter: graded ? undefined : "grayscale(0.7)" }}
                    />
                  ))}
                </Track>
              </div>
            </div>
          </div>

          {/* Ready */}
          <div
            className={
              "absolute right-3 top-11 z-20 flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-black shadow-2xl transition-all duration-500 " +
              (ready ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0")
            }
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500 text-white">
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
            <span>
              <span className="block text-[11px] font-semibold">Your video is ready</span>
              <span className="block text-[10px] text-black/55">hook-take-03.mp4 · 1080p</span>
            </span>
            <span className="ml-1 rounded-lg bg-foreground px-2 py-1 text-[10px] font-semibold text-white">
              Download
            </span>
          </div>
        </div>
      </div>

      {/* The pointer */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-30 hidden transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:block"
        style={{
          transform: cursor
            ? `translate(${cursor[0] - 3}px, ${cursor[1] - 2}px)`
            : "translate(70%, 60%)",
          opacity: cursor ? 1 : 0,
        }}
      >
        <MousePointer2
          className={
            "h-5 w-5 fill-white text-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] transition-transform duration-150 " +
            (clicking ? "scale-75" : "")
          }
        />
        {clicking && (
          <span className="absolute -left-2 -top-2 h-6 w-6 animate-ping rounded-full bg-white/70" />
        )}
      </span>
    </div>
  );
}

function Track({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-6 items-center overflow-hidden rounded-md bg-white/[0.04] px-1">
      {children}
    </div>
  );
}

/* ============================================================
   How it works
   ============================================================ */
function Workflow() {
  const steps: {
    k: string;
    title: string;
    body: string;
    detail: string;
    tone: Tone;
    icon: typeof Zap;
  }[] = [
    {
      k: "1",
      title: "Upload your take",
      body: "One talking-head video, or several clips. Paste your script if you have one; it is optional. Pick a look, or let the template pick it.",
      detail: "MP4 · MOV · WebM · 9:16 · 1:1 · 16:9",
      tone: "orange",
      icon: Upload,
    },
    {
      k: "2",
      title: "Stuccord makes the edit",
      body: "It transcribes you, plans motion graphics on your words, makes story scenes with AI, adds captions, zooms, sound effects and music, cleans up your voice and masters the sound. You watch it happen.",
      detail: "Automatic · no editing skills needed",
      tone: "pink",
      icon: Wand2,
    },
    {
      k: "3",
      title: "Download, or make it yours",
      body: "Get the finished MP4 straight away. Or change the look, redo the graphics, or open the editor and move, retype or delete anything the AI did.",
      detail: "MP4 · 1080p",
      tone: "purple",
      icon: Download,
    },
  ];

  return (
    <section id="workflow" className="relative overflow-hidden bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
        <SectionHeader
          center
          eyebrow="How it works"
          tone="orange"
          title={
            <>
              Three steps. <span className="text-brand">You only do the first.</span>
            </>
          }
          subtitle="No timeline, no keyframes, no plug-ins. Upload once and the whole edit is planned and made from what you say."
        />

        <div className="relative mt-16 grid gap-5 md:grid-cols-3">
          <div
            aria-hidden
            className="absolute left-[16%] right-[16%] top-[44px] hidden h-px border-t-2 border-dashed border-border md:block"
          />
          {steps.map((s, i) => (
            <Reveal key={s.k} delay={i * 120}>
              <div className="lift relative flex h-full flex-col rounded-3xl border border-hairline bg-white p-7 shadow-[0_1px_2px_rgba(19,19,31,0.04)]">
                <div className="flex items-center gap-4">
                  <span
                    className={
                      "relative grid h-[60px] w-[60px] place-items-center rounded-2xl " +
                      TONES[s.tone].tile
                    }
                  >
                    <s.icon className="h-6 w-6" />
                    <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-foreground text-[12px] font-bold text-white ring-4 ring-white">
                      {s.k}
                    </span>
                  </span>
                </div>
                <h3 className="mt-6 font-heading text-[22px] font-bold tracking-tight text-foreground">
                  {s.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{s.body}</p>
                <div
                  className={
                    "mt-auto inline-flex w-fit rounded-full px-3 py-1 pt-1 text-[12px] font-medium " +
                    TONES[s.tone].chip
                  }
                  style={{ marginTop: "1.5rem" }}
                >
                  {s.detail}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* A clip travelling through the auto edit */}
        <Reveal delay={150} className="mt-8">
          <EditPipeline image={creatorPortrait} />
        </Reveal>

        {/* What the AI picks out of a script */}
        <Reveal delay={200} className="mt-8">
          <div className="overflow-hidden rounded-3xl border border-hairline bg-white shadow-[0_1px_2px_rgba(19,19,31,0.04)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-6 py-3.5 text-[13px] font-semibold text-foreground">
              <span className={"grid h-7 w-7 place-items-center rounded-lg " + TONES.orange.tile}>
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              Your script (optional)
              <span className="ml-auto text-[12px] font-medium text-muted-foreground">
                Highlighted: what the AI turns into graphics
              </span>
            </div>
            <p className="px-6 py-6 text-[18px] leading-[1.9] text-foreground md:text-[20px]">
              Most people{" "}
              <span className="rounded-lg bg-orange-100 px-2 py-0.5 font-semibold text-orange-700">
                quit right before it works
              </span>
              . I went from zero to{" "}
              <span className="rounded-lg bg-pink-100 px-2 py-0.5 font-semibold text-pink-700">
                10,000 subscribers
              </span>{" "}
              in a year with{" "}
              <span className="rounded-lg bg-purple-100 px-2 py-0.5 font-semibold text-purple-700">
                three simple steps
              </span>
              : show up, build, launch.
              <span className="ml-0.5 inline-block h-5 w-[2px] translate-y-1 animate-blink bg-primary" />
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
   Features bento
   ============================================================ */
function Features() {
  return (
    <section id="product" className="relative bg-white">
      <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
        <SectionHeader
          center
          eyebrow="What it edits"
          tone="pink"
          title={
            <>
              Every move a top editor makes.{" "}
              <span className="text-brand">On your footage, in one pass.</span>
            </>
          }
          subtitle="Cut. Zoom. Caption. Graphics. Sound effects. Music. All planned from your words, all editable."
        />

        <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-6">
          {/* Word-by-word captions */}
          <BentoCard className="md:col-span-4 md:row-span-2" tone="orange">
            <div className="flex h-full flex-col gap-8">
              <div>
                <FeatureBadge icon={Type} tone="orange">
                  Word-by-word captions
                </FeatureBadge>
                <h3 className="mt-5 max-w-md font-heading text-2xl font-bold tracking-tight text-foreground md:text-[30px] md:leading-[1.15]">
                  Frame-accurate, pop-on captions in your brand type. Key words highlighted
                  automatically.
                </h3>
              </div>
              <CaptionDemo />
            </div>
          </BentoCard>

          {/* Zoom punches */}
          <BentoCard className="md:col-span-2" tone="pink">
            <FeatureBadge icon={Zap} tone="pink">
              Zoom punches
            </FeatureBadge>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
              Punch-ins on the words that matter, eased back out.
            </h3>
            <div className="relative mt-5 aspect-video overflow-hidden rounded-xl">
              <img
                src={creatorPortraitGraded}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full scale-110 object-cover transition-transform duration-700 group-hover:scale-[1.35]"
              />
              <div className="absolute inset-5 rounded-lg border-2 border-white/80" />
              <span className="absolute bottom-2 right-2 rounded-md bg-pink-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                Zoom 1.4×
              </span>
            </div>
          </BentoCard>

          {/* AI story scenes */}
          <BentoCard className="md:col-span-2" tone="purple">
            <FeatureBadge icon={Film} tone="purple">
              AI story scenes
            </FeatureBadge>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
              Tell a story and each beat gets its own cinematic picture.
            </h3>
            <div className="mt-5 grid grid-cols-3 gap-1.5">
              {[editingDesk, btsStudio, phoneShort].map((img, i) => (
                <div
                  key={i}
                  className="aspect-[3/4] overflow-hidden rounded-lg transition-transform duration-500 group-hover:-translate-y-1"
                  style={{ transitionDelay: `${i * 60}ms` }}
                >
                  <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-ink-soft">Made by AI, or use your own pictures.</p>
          </BentoCard>

          {/* SFX */}
          <BentoCard className="md:col-span-2" tone="sky">
            <FeatureBadge icon={Volume2} tone="sky">
              Sound effects
            </FeatureBadge>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
              Whooshes, clicks, risers and hits, placed on every graphic.
            </h3>
            <div className="mt-5 flex h-12 items-center gap-[3px]">
              {Array.from({ length: 40 }).map((_, i) => (
                <span
                  key={i}
                  className={
                    "block w-full animate-waveform rounded-full " +
                    (i % 8 === 3 ? "bg-sky-500" : "bg-sky-300")
                  }
                  style={{
                    height: `${+(20 + Math.abs(Math.sin(i * 0.4)) * 80).toFixed(2)}%`,
                    animationDelay: `${(i % 10) * 0.08}s`,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium">
              {["whoosh", "impact", "sub"].map((t) => (
                <span key={t} className={"rounded-full px-2 py-0.5 " + TONES.sky.chip}>
                  {t}
                </span>
              ))}
            </div>
          </BentoCard>

          {/* Music ducking */}
          <BentoCard className="md:col-span-2" tone="emerald">
            <FeatureBadge icon={Music2} tone="emerald">
              Music that ducks
            </FeatureBadge>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
              A music bed for each chapter, dipped under your voice.
            </h3>
            <div className="relative mt-5 flex h-12 items-end gap-[2px]">
              {Array.from({ length: 32 }).map((_, i) => {
                const ducked = i > 8 && i < 24;
                const h = Math.round(20 + Math.abs(Math.sin(i * 0.6)) * 70);
                return (
                  <span
                    key={i}
                    className="block w-full origin-bottom rounded-sm bg-emerald-400"
                    style={{
                      height: `${ducked ? Math.round(h * 0.3) : h}%`,
                      opacity: ducked ? 0.45 : 1,
                    }}
                  />
                );
              })}
              <span className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                Your voice
              </span>
            </div>
          </BentoCard>

          {/* Script-aware */}
          <BentoCard className="md:col-span-2" tone="amber">
            <FeatureBadge icon={FileText} tone="amber">
              Script-aware
            </FeatureBadge>
            <h3 className="mt-4 font-heading text-lg font-bold tracking-tight text-foreground">
              Paste your script, or don&rsquo;t. Either works.
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
              With a script, the AI plans from the lines you wrote. Without one, it works from your
              words.
            </p>
          </BentoCard>

          {/* Motion graphics on your words */}
          <BentoCard className="md:col-span-6" tone="purple">
            <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center">
              <div>
                <FeatureBadge icon={Layers} tone="purple">
                  Motion graphics on your words
                </FeatureBadge>
                <h3 className="mt-5 max-w-lg font-heading text-2xl font-bold tracking-tight text-foreground md:text-[30px] md:leading-[1.15]">
                  Say a number, it counts up. Name three things, they stack.
                </h3>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-soft">
                  The AI reads your transcript and plans key lines, numbers, lists, steps, loops,
                  comparisons, chapters, story scenes and calls to action, some drawn behind you.
                  Then move, retype or delete any graphic on its own track.
                </p>
                <div className="mt-5 flex flex-wrap gap-2 text-[12px] font-medium">
                  {[
                    ["Word-timed", "orange"],
                    ["Behind the speaker", "pink"],
                    ["Glass or paper look", "purple"],
                    ["Fully editable", "sky"],
                  ].map(([t, tone]) => (
                    <span key={t} className={"rounded-full px-3 py-1 " + TONES[tone as Tone].chip}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* A few graphics as they'd appear */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#0d0d14] p-5 text-white shadow-lg">
                  <div className="text-[11px] font-medium text-white/50">Number</div>
                  <CountUp
                    to={10000}
                    className="mt-1 font-heading text-[34px] font-extrabold tracking-tight"
                  />
                  <div className="text-[12px] text-white/60">subscribers in a year</div>
                </div>
                <div className="rounded-2xl bg-white p-5 shadow-lg ring-1 ring-hairline">
                  <div className="text-[11px] font-medium text-muted-foreground">List</div>
                  <ol className="mt-2 space-y-1.5 text-[14px] font-semibold text-foreground">
                    {["Show up", "Build", "Launch"].map((t, i) => (
                      <li key={t} className="flex items-center gap-2">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white">
                          {i + 1}
                        </span>
                        {t}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="col-span-2 rounded-2xl bg-brand p-5 text-white shadow-lg">
                  <div className="text-[11px] font-medium text-white/75">Key line</div>
                  <div className="mt-1 font-heading text-[22px] font-extrabold leading-tight tracking-tight">
                    &ldquo;Most people quit right before it works.&rdquo;
                  </div>
                </div>
              </div>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}

/** A video frame whose caption lights up word by word, like the real export. */
function CaptionDemo() {
  const words = ["You're", "editing", "YOUR", "OWN", "content"];
  const [active, setActive] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % (words.length + 2)), 650);
    return () => clearInterval(id);
  }, [words.length]);
  return (
    <div className="relative min-h-[320px] flex-1 overflow-hidden rounded-2xl bg-black shadow-[0_30px_60px_-30px_rgba(19,19,31,0.6)]">
      <img
        src={creatorPortraitGraded}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75" />
      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
        Captions track · 00:04.20
      </div>
      <div className="absolute inset-x-6 bottom-8 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-center font-heading text-[28px] font-extrabold uppercase leading-tight tracking-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.6)] md:text-[40px]">
        {words.map((w, i) => {
          const key = i === 2 || i === 3;
          const shown = i <= active;
          return (
            <span
              key={w}
              className={
                "inline-block rounded-lg px-1.5 transition-all duration-300 " +
                (shown
                  ? "translate-y-0 scale-100 opacity-100 "
                  : "translate-y-2 scale-90 opacity-0 ") +
                (key && shown ? "-rotate-2 bg-primary" : "")
              }
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Counts up to a number once it scrolls into view. */
function CountUp({ to, className }: { to: number; className?: string }) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!shown) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown, to]);
  return (
    <div ref={ref} className={"tabular-nums " + (className ?? "")}>
      {n.toLocaleString("en-US")}
    </div>
  );
}

function BentoCard({
  children,
  className = "",
  tone,
}: {
  children: React.ReactNode;
  className?: string;
  tone: Tone;
}) {
  return (
    <Reveal className={className}>
      <div
        className={
          "lift group relative flex h-full flex-col overflow-hidden rounded-3xl border border-hairline p-6 md:p-8 " +
          TONES[tone].soft
        }
      >
        {children}
      </div>
    </Reveal>
  );
}

function FeatureBadge({
  icon: Icon,
  tone,
  children,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: Tone;
  children: React.ReactNode;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 text-[13px] font-semibold text-foreground">
      <span className={"grid h-8 w-8 place-items-center rounded-xl " + TONES[tone].tile}>
        <Icon className="h-4 w-4" strokeWidth={2} />
      </span>
      {children}
    </div>
  );
}

/* ============================================================
   Studio sound
   ============================================================ */
const SOUND_POINTS = [
  {
    title: "Your voice, cleaned up",
    body: "Low rumble cut, room noise reduced, a touch of clarity and air, sibilance tamed, loud and soft words evened out.",
  },
  {
    title: "Everything set around you",
    body: "Your voice is measured and set first. Music sits well under it and dips while you talk; whooshes and pops land under your words, never over them.",
  },
  {
    title: "Ready for every app",
    body: "Every export is mastered to the loudness TikTok, Reels and YouTube play at, so it never sounds quiet next to everyone else.",
  },
];

function StudioSound() {
  const bars = [
    6, 10, 16, 24, 30, 22, 14, 26, 34, 28, 18, 12, 20, 30, 36, 26, 16, 10, 22, 28, 18, 12, 8, 14,
  ];
  return (
    <section
      id="sound"
      className="relative overflow-hidden bg-gradient-to-b from-purple-50/70 to-white"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 md:grid-cols-2 md:py-32">
        <Reveal>
          <Eyebrow tone="purple">Studio sound</Eyebrow>
          <h2 className="mt-5 text-balance font-heading text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground md:text-[52px]">
            Sounds like it came from a studio.{" "}
            <span className="text-brand">Because it went through one.</span>
          </h2>
          <ul className="mt-9 space-y-6">
            {SOUND_POINTS.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-purple-100 text-purple-600">
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                </span>
                <div>
                  <div className="text-[16px] font-semibold text-foreground">{p.title}</div>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={150}>
          <div className="rounded-3xl border border-hairline bg-white p-6 shadow-[0_40px_80px_-40px_rgba(91,52,200,0.35)]">
            {[
              {
                name: "Voice",
                hint: "Cleaned · levelled",
                scale: 1,
                tone: "from-orange-500 to-pink-500",
              },
              {
                name: "Music",
                hint: "Under the voice · ducks",
                scale: 0.35,
                tone: "from-emerald-400 to-emerald-300",
              },
              {
                name: "Sound effects",
                hint: "On the graphics",
                scale: 0.5,
                tone: "from-purple-500 to-sky-400",
              },
            ].map((t) => (
              <div key={t.name} className="border-b border-hairline py-4 first:pt-1 last:border-0">
                <div className="flex items-center justify-between text-[14px]">
                  <span className="font-semibold text-foreground">{t.name}</span>
                  <span className="text-muted-foreground">{t.hint}</span>
                </div>
                <div className="mt-3 flex h-10 items-center gap-[3px]">
                  {bars.map((h, i) => (
                    <span
                      key={i}
                      className={"w-full animate-waveform rounded-full bg-gradient-to-t " + t.tone}
                      style={{
                        height: `${Math.max(3, h * t.scale)}px`,
                        animationDelay: `${(i % 12) * 0.09}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between rounded-2xl bg-surface px-4 py-3 text-[13px]">
              <span className="text-muted-foreground">Master</span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Mastered for TikTok, Reels and YouTube
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
   Before / after
   ============================================================ */
function Compare() {
  const [pos, setPos] = useState(52);
  const diffs: [string, string, Tone][] = [
    ["Colour", "Corrected, then the Motion Explainer grade", "orange"],
    ["Cut", "Pauses trimmed", "pink"],
    ["Zoom", "1.4× punch on \u201cMORE\u201d", "purple"],
    ["Caption", "Word by word, brand yellow", "amber"],
    ["Graphic", "Key line on \u201cPost MORE\u201d", "sky"],
    ["Sound", "3 whooshes, 1 impact, 1 sub", "emerald"],
    ["Music", "A music bed, dipped under your voice", "pink"],
  ];
  return (
    <section id="compare" className="bg-white">
      <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
        <SectionHeader
          center
          eyebrow="Before / after"
          tone="sky"
          title={
            <>
              Same take. <span className="text-brand">Very different post.</span>
            </>
          }
          subtitle="Drag the handle. Left is the frame as shot. Right is the same frame through Stuccord's colour correction and grade, with the zoom, graphics, captions and sound it adds."
        />

        <Reveal className="mt-14">
          <div className="grid gap-6 md:grid-cols-[1fr_320px] md:items-center">
            <div className="relative aspect-video overflow-hidden rounded-3xl bg-black shadow-[0_50px_100px_-40px_rgba(19,19,31,0.5)]">
              <img
                src={creatorPortrait}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur">
                Raw take
              </div>

              {/* Edited side: the same frame through the renderer's real colour
                  correction and Motion Explainer grade (render-worker/colour.js). */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
              >
                <img
                  src={creatorPortraitGraded}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute left-4 top-[26%] w-24 overflow-hidden rounded-lg border-2 border-white shadow-lg">
                  <img
                    src={editingDesk}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <div className="absolute inset-x-6 bottom-8 text-center">
                  <div className="font-heading text-2xl font-extrabold leading-[1.05] tracking-tight text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.7)] md:text-4xl">
                    Post{" "}
                    <span className="inline-block -rotate-2 rounded-lg bg-primary px-2 py-0.5 text-white">
                      MORE
                    </span>{" "}
                    isn&rsquo;t the answer
                  </div>
                </div>
                <div className="absolute right-4 top-4 rounded-full bg-brand px-3 py-1 text-[12px] font-semibold text-white">
                  Edited by Stuccord
                </div>
              </div>

              <div
                className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white"
                style={{ left: `${pos}%` }}
              >
                <div className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-foreground shadow-xl">
                  <span className="text-[14px] font-bold">↔</span>
                </div>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={pos}
                onChange={(e) => setPos(Number(e.target.value))}
                aria-label="Reveal edited version"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>

            <div className="space-y-2">
              <div className="mb-2 text-[13px] font-semibold text-foreground">
                What Stuccord added, right side
              </div>
              {diffs.map(([tag, v, tone]) => (
                <div
                  key={tag}
                  className="flex items-center gap-3 rounded-2xl border border-hairline bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(19,19,31,0.04)] transition-transform hover:translate-x-1"
                >
                  <span
                    className={
                      "w-[68px] shrink-0 rounded-full px-2 py-0.5 text-center text-[11px] font-semibold " +
                      TONES[tone].chip
                    }
                  >
                    {tag}
                  </span>
                  <span className="text-[14px] text-foreground">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
   Pricing
   ============================================================ */
// The real plans and limits, from src/lib/plans.ts (what the server enforces).
const PRICING = PLAN_IDS.map((id) => {
  const p = PLANS[id];
  return {
    name: p.label,
    price: `$${p.priceMonthly}`,
    yearly: p.priceYearly ? `or $${p.priceYearly} a year` : "No card needed",
    tag: p.tagline,
    features: planFeatures(p),
    cta: id === "free" ? "Start free" : `Get ${p.label}`,
    featured: id === "creator",
  };
});

function Pricing() {
  return (
    <section id="pricing" className="bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
        <SectionHeader
          center
          eyebrow="Pricing"
          tone="emerald"
          title={
            <>
              Start free. <span className="text-brand">Upgrade when you post more.</span>
            </>
          }
          subtitle="Every limit is shown up front. Cancel any time; payments and invoices are handled by Paddle."
        />

        <div className="mx-auto mt-16 grid max-w-6xl items-stretch gap-5 md:grid-cols-3">
          {PRICING.map((p, i) => (
            <Reveal key={p.name} delay={i * 100}>
              <div
                className={
                  "h-full rounded-[28px] " +
                  (p.featured
                    ? "border-brand shadow-[0_40px_80px_-30px_rgba(255,45,135,0.45)] md:-translate-y-3"
                    : "")
                }
              >
                <div
                  className={
                    "lift relative flex h-full flex-col rounded-[27px] bg-white p-8 " +
                    (p.featured ? "" : "border border-hairline")
                  }
                >
                  {p.featured && (
                    <span className="absolute right-6 top-7 rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white">
                      Most popular
                    </span>
                  )}
                  <div className="text-[15px] font-semibold text-foreground">{p.name}</div>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-heading text-[52px] font-extrabold tracking-tight text-foreground">
                      {p.price}
                    </span>
                    {p.price !== "$0" && (
                      <span className="text-[15px] text-muted-foreground">/ month</span>
                    )}
                  </div>
                  <p className="mt-1 text-[15px] text-ink-soft">{p.tag}</p>
                  <p className="mt-1 text-[13px] text-muted-foreground">{p.yearly}</p>

                  <a
                    href="/auth"
                    className={
                      "group mt-7 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold transition-all hover:-translate-y-0.5 " +
                      (p.featured
                        ? "bg-primary text-white shadow-[0_12px_30px_-10px_rgba(255,90,31,0.7)]"
                        : "border border-border bg-white text-foreground hover:bg-surface")
                    }
                  >
                    {p.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>

                  <ul className="mt-8 space-y-3 border-t border-hairline pt-7 text-[14px] text-foreground">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FAQ
   ============================================================ */
const FAQS = [
  {
    q: "Do I really not need to know how to edit?",
    a: "No. Upload your takes and, if you like, paste your script. Stuccord transcribes you, trims the pauses, writes captions, plans motion graphics on your words, and adds zooms, sounds and music. You can export straight away or change anything first.",
  },
  {
    q: "How long does it take?",
    a: "A short is usually ready a few minutes after it finishes uploading. Longer videos take longer. You can watch each step happen, and leave the page open while it works.",
  },
  {
    q: "Can I change what the AI did?",
    a: "Yes. Every graphic sits on its own track: move it, change its words or type, delete it, or add your own. Captions, sounds and music can be edited or switched off too.",
  },
  {
    q: "What style does it edit in?",
    a: "Motion graphics on every key line, number, list and story, with zooms, sound design and music, in the look you pick: Motion Explainer (dark glass), Paper, Minimal, Cinematic, SaaS, Documentary (drawn scenes) or 3D Cinematic (AI 3D objects). You can switch the look after the video is made.",
  },
  {
    q: "What footage does it accept?",
    a: `MP4, MOV and WebM video, JPG, PNG, WebP and GIF images, and MP3, WAV, M4A, AAC and OGG audio, up to ${MAX_UPLOAD_MB} MB per file. Vertical, horizontal or square.`,
  },
  {
    q: "Do you use my footage to train AI?",
    a: "No. Your clips and scripts are only used to make your videos. Some steps use AI services (speech-to-text, graphics planning, AI pictures and voices); they process your content for that job only. See the Privacy policy for the details.",
  },
  {
    q: "What do I get when I export?",
    a: "An MP4 in 1080p in the shape you chose (9:16, 1:1 or 16:9), with the captions, graphics, sounds and music burned in, ready to post or download. You can also publish to YouTube, TikTok or Instagram from Stuccord.",
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-white">
      <div className="mx-auto max-w-7xl px-5 py-24 md:py-32">
        <div className="grid gap-12 md:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <Eyebrow tone="amber">FAQ</Eyebrow>
            <h2 className="mt-5 max-w-md text-balance font-heading text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground md:text-[52px]">
              The things creators actually ask.
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink-soft">
              Still on the fence? Start on the free plan: upload a raw take and see the edit on your
              own footage.
            </p>
            <a
              href="/auth"
              className="group mt-7 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary"
            >
              Try it on my footage
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </Reveal>

          <Reveal delay={120}>
            <div className="space-y-3">
              {FAQS.map((f, i) => {
                const isOpen = open === i;
                return (
                  <div
                    key={f.q}
                    className={
                      "rounded-2xl border transition-colors " +
                      (isOpen
                        ? "border-orange-200 bg-orange-50/60"
                        : "border-hairline bg-white hover:bg-surface")
                    }
                  >
                    <button
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-6 px-5 py-4 text-left"
                    >
                      <span className="text-[16px] font-semibold text-foreground">{f.q}</span>
                      <span
                        className={
                          "grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors " +
                          (isOpen ? "bg-primary text-white" : "bg-surface-2 text-foreground")
                        }
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>
                    <div
                      className={
                        "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] " +
                        (isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")
                      }
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 pr-14 text-[15px] leading-relaxed text-ink-soft">
                          {f.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   Final call to action
   ============================================================ */
function CTA() {
  return (
    <section id="cta" className="bg-white">
      <div className="mx-auto max-w-7xl px-5 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-brand px-8 py-16 text-center text-white md:px-16 md:py-24">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute -left-20 -top-24 h-80 w-80 animate-blob-a rounded-full bg-white/25 blur-3xl" />
              <div className="absolute -bottom-24 -right-10 h-96 w-96 animate-blob-b rounded-full bg-[#5ab8ff]/40 blur-3xl" />
              <div
                className="absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
              />
            </div>
            <div className="relative mx-auto max-w-3xl">
              <h2 className="font-heading text-[40px] font-extrabold leading-[1.02] tracking-tight md:text-[68px]">
                Your next post is one upload away.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/85 md:text-[19px]">
                Drop a raw take. Get an edited, captioned video with motion graphics back in
                minutes.
              </p>
              <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <a
                  href="/auth"
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-[16px] font-semibold text-foreground shadow-xl transition-all hover:-translate-y-0.5"
                >
                  Make my first video, free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <a
                  href="#compare"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-7 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-white/10"
                >
                  See before and after
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] text-white/90">
                {[
                  "Free plan, no card needed",
                  "MP4 exports in 1080p",
                  "Your footage never trains AI",
                  "Change anything before you export",
                ].map((l) => (
                  <li key={l} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================
   Footer
   ============================================================ */
function Footer() {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="mx-auto max-w-7xl px-5 pt-16">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <img src={logoDarkUrl} alt="" width={36} height={36} className="h-9 w-9" />
              <span className="font-heading text-[17px] font-bold tracking-tight text-foreground">
                Stuccord <span className="text-primary">Motion</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-ink-soft">
              An AI motion-graphics editor for the creator economy. Built by people who&rsquo;ve
              edited a lot of shorts at 2am.
            </p>
          </div>
          {[
            {
              title: "Product",
              links: [
                ["How it works", "#workflow"],
                ["Pricing", "#pricing"],
                ["FAQ", "#faq"],
                ["Sign in", "/auth"],
              ],
            },
            {
              title: "Legal",
              links: [
                ["Terms", "/terms"],
                ["Privacy", "/privacy"],
                ["Contact", "mailto:support@stuccord.com"],
              ],
            },
          ].map((c) => (
            <div key={c.title}>
              <div className="text-[13px] font-semibold text-foreground">{c.title}</div>
              <ul className="mt-4 space-y-2.5 text-[14px] text-ink-soft">
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="transition-colors hover:text-primary">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 overflow-hidden">
          <div className="text-brand select-none font-heading text-[16.5vw] font-extrabold leading-[0.9] tracking-[-0.06em] opacity-[0.16] md:text-[15vw]">
            STUCCORD
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-hairline py-6 text-[13px] text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} Stuccord. Your footage stays yours.</span>
          <span>Beta</span>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   Section helpers
   ============================================================ */
function Eyebrow({ children, tone }: { children: React.ReactNode; tone: Tone }) {
  return (
    <span
      className={
        "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold " +
        TONES[tone].chip
      }
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  tone,
  center = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  tone: Tone;
  center?: boolean;
}) {
  return (
    <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <h2 className="mt-5 text-balance font-heading text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground md:text-[56px]">
        {title}
      </h2>
      {subtitle && (
        <p
          className={
            "mt-5 max-w-2xl text-[17px] leading-relaxed text-ink-soft " + (center ? "mx-auto" : "")
          }
        >
          {subtitle}
        </p>
      )}
    </Reveal>
  );
}

/* ============================================================
   Inside every edit: one short, pulled apart into its layers in 3D
   ============================================================ */
function InsideTheEdit() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 top-20 h-[480px] w-[480px] animate-blob-b rounded-full bg-[#8b6bff] opacity-[0.12] blur-[110px]"
      />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:py-32">
        <SectionHeader
          center
          eyebrow="Inside every edit"
          tone="purple"
          title={
            <>
              Six layers. <span className="text-brand">Made for you in minutes.</span>
            </>
          }
          subtitle="Every short Stuccord makes is built like a pro edit: your take, a colour grade, AI story scenes, motion graphics on your words, captions and sound, stacked and timed to what you say."
        />
        <div className="mt-14">
          <ExplodedEdit image={creatorPortraitGraded} storyImage={btsStudio} />
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   Every look: a turning ring of finished shorts
   ============================================================ */
const RING: RingShort[] = [
  {
    look: "monument",
    image: realExportPoster,
    video: realExportVideo,
    line: "This isn't laziness",
    label: "Monument",
  },
  {
    look: "glass",
    image: creatorPortraitGraded,
    line: "Most people quit before it works",
    emphasis: "works",
    label: "Motion Explainer",
  },
  {
    look: "impact",
    image: creator2,
    line: "Stop scrolling",
    emphasis: "scrolling",
    label: "Impact",
  },
  {
    look: "film",
    image: btsStudio,
    line: "That night changed everything",
    emphasis: "everything",
    label: "Cinematic",
  },
  { look: "saas", image: editingDesk, line: "Ship faster", emphasis: "faster", label: "SaaS" },
  {
    look: "talk",
    image: studioMics,
    line: "Three habits that stuck",
    emphasis: "habits",
    label: "Studio Talk",
  },
  {
    look: "notebook",
    image: deskOverhead,
    line: "Write it down first",
    emphasis: "first",
    label: "Notebook",
  },
  {
    look: "noir",
    image: creator3,
    line: "Nobody saw it coming",
    emphasis: "coming",
    label: "Noir",
  },
  {
    look: "hud",
    image: phoneShort,
    line: "Data says otherwise",
    emphasis: "otherwise",
    label: "Spec HUD",
  },
];

function LooksRing() {
  return (
    <section className="relative overflow-hidden bg-surface">
      <div className="mx-auto max-w-7xl px-5 pt-24 md:pt-32">
        <SectionHeader
          center
          eyebrow="Every look"
          tone="pink"
          title={
            <>
              One take. <span className="text-brand">Fifteen ways to post it.</span>
            </>
          }
          subtitle="Pick a look, or let the template pick it. Each one has its own captions, graphics, colour and pace."
        />
      </div>
      <div className="pb-16 pt-4 md:pb-24">
        <ShortsRing shorts={RING} />
      </div>
    </section>
  );
}

/* ============================================================
   Page
   ============================================================ */
function Landing() {
  return (
    <div className="theme-bright min-h-screen overflow-x-clip bg-white text-foreground antialiased">
      <Nav />
      <main>
        <Hero />
        <FeedStrip />
        <Stats />
        <InsideTheEdit />
        <Workflow />
        <Features />
        <StudioSound />
        <LooksRing />
        <Compare />
        <Pricing />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}

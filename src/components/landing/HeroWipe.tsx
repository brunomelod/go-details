"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * "Wipe to clean" hero background. Each scene is a pair of real photos of the
 * same shot: the clean one sits underneath and a canvas on top shows the dirty
 * one. Moving the pointer, or dragging a finger, erases the dirty photo with a
 * soft brush. A short automatic stroke shows how it works, and a switcher lets
 * visitors pick what to clean.
 *
 * On touch screens (no hover) there is nothing to "pass over", so the scene
 * cleans itself: a brush sweeps the whole photo, "Spotless" shows, and after a
 * pause it moves on to the next scene, in a loop.
 *
 * Both photos of a pair must have the same framing and size (see
 * public/images/hero/*-clean.jpg and *-dirty.jpg).
 */

type SceneId = "window" | "car" | "counter";

type Scene = {
  id: SceneId;
  label: string;
  noun: string;
  src: string;
  /** "Before" photo, same framing and size as src. */
  dirtySrc: string;
  /** object-position of the photos, shared by the CSS layer and the canvas */
  fx: number;
  fy: number;
  /** demo stroke: x range and y center, as fractions of the canvas */
  demo: [number, number, number];
};

const GRID_X = 48;
const GRID_Y = 28;

const SCENES: Scene[] = [
  {
    id: "window",
    label: "Window",
    noun: "the glass",
    src: "/images/hero/window-clean.jpg",
    dirtySrc: "/images/hero/window-dirty.jpg",
    fx: 0.3,
    fy: 0.5,
    demo: [0.2, 0.8, 0.35],
  },
  {
    id: "car",
    label: "Car",
    noun: "the truck",
    src: "/images/hero/car-clean.jpg",
    dirtySrc: "/images/hero/car-dirty.jpg",
    fx: 0.6,
    fy: 0.5,
    demo: [0.15, 0.85, 0.5],
  },
  {
    id: "counter",
    label: "Counter",
    noun: "the counter",
    src: "/images/hero/counter-clean.jpg",
    dirtySrc: "/images/hero/counter-dirty.jpg",
    fx: 0.75,
    fy: 0.5,
    demo: [0.15, 0.8, 0.6],
  },
];

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
    imageCache.set(src, p);
  }
  return p;
}

export function HeroWipe() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const dirtyImg = useRef<HTMLImageElement | null>(null);
  const grid = useRef<Uint8Array>(new Uint8Array(GRID_X * GRID_Y));
  const last = useRef<{ x: number; y: number } | null>(null);
  const demoRaf = useRef(0);
  const autoMode = useRef(false);
  const [sceneId, setSceneId] = useState<SceneId>("window");
  const [touched, setTouched] = useState(false);
  const [clean, setClean] = useState(false);
  /** Auto mode: the sweep is done, fade the last bits of dirt out. */
  const [wiped, setWiped] = useState(false);
  /** Bumped to replay the current scene. */
  const [run, setRun] = useState(0);
  /** The scene whose dirt layer is painted; until then the clean photo stays hidden. */
  const [readyId, setReadyId] = useState<SceneId | null>(null);
  const scene = SCENES.find((s) => s.id === sceneId)!;

  const paintDirt = useCallback(() => {
    const c = canvas.current;
    const el = wrap.current;
    const image = img.current;
    if (!c || !el || !image) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = el.clientWidth;
    const h = el.clientHeight;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";

    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    const dirty = dirtyImg.current;
    if (!dirty) return;
    ctx.drawImage(dirty, (w - dw) * scene.fx, (h - dh) * scene.fy, dw, dh);

    grid.current = new Uint8Array(GRID_X * GRID_Y);
    setClean(false);
    setWiped(false);
  }, [scene]);

  const erase = useCallback((x: number, y: number, radius?: number) => {
    const c = canvas.current;
    const el = wrap.current;
    if (!c || !el) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const r = radius ?? (w < 640 ? 52 : 92);
    const from = last.current ?? { x, y };
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (r / 4)));
    ctx.globalCompositeOperation = "destination-out";
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, "rgba(0,0,0,0.9)");
      grad.addColorStop(0.55, "rgba(0,0,0,0.55)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      const gx = Math.floor((px / w) * GRID_X);
      const gy = Math.floor((py / h) * GRID_Y);
      const span = Math.max(1, Math.round((r / w) * GRID_X * 0.6));
      for (let yy = gy - span; yy <= gy + span; yy++) {
        for (let xx = gx - span; xx <= gx + span; xx++) {
          if (xx >= 0 && yy >= 0 && xx < GRID_X && yy < GRID_Y) grid.current[yy * GRID_X + xx] = 1;
        }
      }
    }
    ctx.globalCompositeOperation = "source-over";
    last.current = { x, y };
  }, []);

  const checkProgress = useCallback(() => {
    let done = 0;
    let total = 0;
    for (let yy = 0; yy < GRID_Y; yy++) {
      for (let xx = Math.floor(GRID_X * 0.15); xx < GRID_X; xx++) {
        total++;
        done += grid.current[yy * GRID_X + xx];
      }
    }
    if (done / total > 0.45) setClean(true);
  }, []);

  // Load the scene photo, paint the dirt, run the demo stroke; redraw on resize.
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    let nextTimer: ReturnType<typeof setTimeout>;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const auto = window.matchMedia("(hover: none)").matches;
    autoMode.current = auto;
    cancelAnimationFrame(demoRaf.current);

    Promise.all([loadImage(scene.src), loadImage(scene.dirtySrc)]).then(([image, dirty]) => {
      if (!alive) return;
      img.current = image;
      dirtyImg.current = dirty;
      paintDirt();
      setReadyId(scene.id);
      if (reduced) return;
      if (auto) {
        timer = setTimeout(() => {
          const el = wrap.current;
          if (!el) return;
          const w = el.clientWidth;
          const h = el.clientHeight;
          // Zigzag over the whole photo, row by row.
          const r = Math.max(70, Math.min(w, h) * 0.24);
          const rows = Math.max(3, Math.ceil(h / (r * 1.3)));
          const pts: [number, number][] = [];
          for (let i = 0; i < rows; i++) {
            const y = ((i + 0.5) / rows) * h;
            const xs = i % 2 === 0 ? [-0.05 * w, 1.05 * w] : [1.05 * w, -0.05 * w];
            pts.push([xs[0], y], [xs[1], y]);
          }
          const lens = pts.slice(1).map((pt, i) => Math.hypot(pt[0] - pts[i][0], pt[1] - pts[i][1]));
          const total = lens.reduce((a, b) => a + b, 0);
          const dur = 3600;
          const start = performance.now();
          last.current = null;
          const step = (t: number) => {
            const p = Math.min(1, (t - start) / dur);
            let d = p * total;
            let i = 0;
            while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
            const k = lens[i] ? d / lens[i] : 1;
            erase(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, r);
            if (p < 1) {
              demoRaf.current = requestAnimationFrame(step);
              return;
            }
            last.current = null;
            setWiped(true);
            setClean(true);
            nextTimer = setTimeout(() => {
              const idx = SCENES.findIndex((s) => s.id === scene.id);
              setSceneId(SCENES[(idx + 1) % SCENES.length].id);
            }, 3200);
          };
          demoRaf.current = requestAnimationFrame(step);
        }, 700);
        return;
      }
      timer = setTimeout(() => {
        const el = wrap.current;
        if (!el) return;
        const w = el.clientWidth;
        const h = el.clientHeight;
        const [x0, x1, yc] = scene.demo;
        const start = performance.now();
        const dur = 2200;
        last.current = null;
        const step = (t: number) => {
          const p = Math.min(1, (t - start) / dur);
          const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          erase(w * (x0 + (x1 - x0) * e), h * (yc + Math.sin(e * Math.PI * 3) * 0.13));
          if (p < 1) demoRaf.current = requestAnimationFrame(step);
          else last.current = null;
        };
        demoRaf.current = requestAnimationFrame(step);
      }, 500);
    });

    // Phones fire resize when the address bar slides while scrolling; only a
    // width change needs the dirt repainted.
    let resizeTimer: ReturnType<typeof setTimeout>;
    let lastWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(paintDirt, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      cancelAnimationFrame(demoRaf.current);
      clearTimeout(timer);
      clearTimeout(nextTimer);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, [scene, run, paintDirt, erase]);

  // Pointer wiping, listened on the whole hero section so text stays clickable.
  useEffect(() => {
    const el = wrap.current;
    const section = el?.parentElement;
    if (!el || !section) return;
    let ticking: ReturnType<typeof setTimeout> | null = null;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.buttons === 0 && e.pressure === 0) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (y < 0 || y > r.height || x < -100) return;
      if (!autoMode.current) cancelAnimationFrame(demoRaf.current);
      erase(x, y);
      setTouched(true);
      if (!ticking) {
        ticking = setTimeout(() => {
          checkProgress();
          ticking = null;
        }, 250);
      }
    };
    const onLeave = () => {
      last.current = null;
    };
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    section.addEventListener("pointerup", onLeave);
    return () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      section.removeEventListener("pointerup", onLeave);
      if (ticking) clearTimeout(ticking);
    };
  }, [erase, checkProgress]);

  return (
    <>
      <div ref={wrap} aria-hidden className="absolute inset-0 -z-10 overflow-hidden md:left-[30%]">
        <div
          key={scene.src}
          className={`absolute inset-0 bg-cover ${readyId === scene.id ? "gd-step-in" : "opacity-0"}`}
          style={{
            backgroundImage: `url(${scene.src})`,
            backgroundPosition: `${scene.fx * 100}% ${scene.fy * 100}%`,
          }}
        />
        <canvas
          ref={canvas}
          className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${wiped ? "opacity-0" : "opacity-100"}`}
        />

        <div className="pointer-events-none absolute right-5 top-[30%] md:bottom-[36%] md:right-[8%] md:top-auto [@media(hover:none)]:hidden">
          <span
            className={`flex items-center gap-2 rounded-full border border-white/25 bg-gd-ink/55 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition duration-700 ${
              touched ? "translate-y-2 opacity-0" : "opacity-100"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-gd-yellow" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3 17c3-1 4-5 7-5s3 4 6 4 4-3 5-4" />
            </svg>
            Drag across {scene.noun} to clean it
          </span>
        </div>
        <div
          className={`pointer-events-none absolute right-5 top-[22%] transition duration-700 md:right-[8%] md:top-[26%] ${
            clean ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
          }`}
        >
          <span className="rounded-full bg-gd-yellow px-4 py-2 text-sm font-semibold text-gd-ink shadow-[0_10px_40px_-10px_rgba(247,198,2,0.8)]">
            ✦ Spotless. That&apos;s the Go Details finish.
          </span>
        </div>
      </div>

      {/* What to clean */}
      <div className="absolute right-5 top-24 z-10 md:right-8 md:top-28">
        <div
          role="radiogroup"
          aria-label="Choose what to clean"
          className="flex items-center gap-1 rounded-full border border-white/15 bg-gd-ink/60 p-1 text-xs backdrop-blur-md"
        >
          <span className="hidden pl-3 pr-1 text-white/50 sm:inline">Clean the</span>
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={s.id === sceneId}
              onClick={() => {
                if (s.id === sceneId) {
                  setRun((n) => n + 1);
                } else {
                  setSceneId(s.id);
                }
                setTouched(false);
              }}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                s.id === sceneId ? "bg-gd-yellow text-gd-ink" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

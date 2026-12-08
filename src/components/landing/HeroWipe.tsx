"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * "Wipe to clean" hero background. A real photo sits underneath; a canvas on
 * top paints a layer of dirt over it (dust on the car, muddy footprints on the
 * floor, grease on the stove). Moving the pointer, or dragging a finger,
 * erases the dirt with a soft brush. A short automatic stroke shows how it
 * works, and a switcher lets visitors pick what to clean.
 */

type Box = { dx: number; dy: number; dw: number; dh: number };
type Rnd = () => number;
type SceneId = "car" | "floor" | "stove";

type Scene = {
  id: SceneId;
  label: string;
  noun: string;
  src: string;
  /** object-position of the photo, shared by the CSS layer and the canvas */
  fx: number;
  fy: number;
  filter: string;
  /** demo stroke: x range and y center, as fractions of the canvas */
  demo: [number, number, number];
  dirt: (ctx: CanvasRenderingContext2D, rnd: Rnd, w: number, h: number, b: Box) => void;
};

const GRID_X = 48;
const GRID_Y = 28;

function specks(ctx: CanvasRenderingContext2D, rnd: Rnd, w: number, h: number, density: number, light: number) {
  const n = Math.round((w * h) / density);
  for (let i = 0; i < n; i++) {
    const isLight = rnd() < light;
    const tone = isLight ? 190 + rnd() * 50 : 60 + rnd() * 50;
    ctx.fillStyle = `rgba(${tone}, ${tone - 15}, ${tone - 40}, ${0.12 + rnd() * 0.35})`;
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h, 0.4 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function blob(ctx: CanvasRenderingContext2D, rnd: Rnd, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const pts = 14;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const rr = r * (0.7 + rnd() * 0.5);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

const SCENES: Scene[] = [
  {
    id: "car",
    label: "Car",
    noun: "the car",
    src: "/images/hero/alfa-clean.jpg",
    fx: 0.72,
    fy: 0.55,
    filter: "saturate(0.3) contrast(0.7) brightness(1.05) blur(1.6px)",
    demo: [0.25, 0.85, 0.45],
    dirt(ctx, rnd, w, h) {
      ctx.fillStyle = "rgba(196, 176, 140, 0.42)";
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, h, 0, h * 0.35);
      g.addColorStop(0, "rgba(112, 88, 56, 0.7)");
      g.addColorStop(1, "rgba(112, 88, 56, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      specks(ctx, rnd, w, h, 260, 0.55);
      for (let i = 0; i < Math.round((w * h) / 9000); i++) {
        ctx.strokeStyle = `rgba(235, 225, 205, ${0.08 + rnd() * 0.14})`;
        ctx.lineWidth = 0.8 + rnd();
        ctx.beginPath();
        ctx.arc(rnd() * w, rnd() * h, 3 + rnd() * 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const x = rnd() * w;
        const y = rnd() * h * 0.7;
        const len = 30 + rnd() * 120;
        const sg = ctx.createLinearGradient(x, y, x, y + len);
        sg.addColorStop(0, "rgba(110, 88, 60, 0)");
        sg.addColorStop(0.5, `rgba(110, 88, 60, ${0.12 + rnd() * 0.15})`);
        sg.addColorStop(1, "rgba(110, 88, 60, 0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1 + rnd() * 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 6, y + len);
        ctx.stroke();
      }
    },
  },
  {
    id: "floor",
    label: "Floor",
    noun: "the floor",
    src: "/images/hero/floor-clean.jpg",
    fx: 0.5,
    fy: 0.95,
    filter: "saturate(0.5) contrast(0.8) brightness(0.92) blur(0.6px)",
    demo: [0.15, 0.85, 0.4],
    dirt(ctx, rnd, w, h) {
      ctx.fillStyle = "rgba(150, 128, 98, 0.28)";
      ctx.fillRect(0, 0, w, h);

      // Muddy footprints walking across the visible floor (bigger when closer).
      const steps = 12;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const side = i % 2 === 0 ? -1 : 1;
        const x0 = w * (0.04 + t * 0.9);
        const y0 = h * (0.8 - t * 0.2);
        const s = (w / 820) * (1.45 - t * 0.55);
        const ang = -0.22 + (rnd() - 0.5) * 0.15;
        const x = x0 + Math.cos(ang + Math.PI / 2) * side * 15 * s;
        const y = y0 + Math.sin(ang + Math.PI / 2) * side * 15 * s;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang + Math.PI / 2);
        ctx.scale(1, 0.62); // floor perspective
        ctx.fillStyle = `rgba(62, 42, 22, ${0.68 + rnd() * 0.2})`;
        ctx.beginPath();
        ctx.ellipse(0, -10 * s, 11 * s, 19 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 20 * s, 9 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(150, 120, 80, 0.35)";
        ctx.lineWidth = 1.6 * s;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(-8 * s, -10 * s + k * 6 * s);
          ctx.lineTo(8 * s, -10 * s + k * 6 * s);
          ctx.stroke();
        }
        ctx.restore();
        // mud flecks kicked off each step
        for (let k = 0; k < 6; k++) {
          blob(ctx, rnd, x + (rnd() - 0.5) * 60 * s, y + (rnd() - 0.5) * 24 * s, 1.5 + rnd() * 4 * s, `rgba(70, 48, 26, ${0.35 + rnd() * 0.35})`);
        }
      }

      // Mud splats, a coffee spill and crumbs.
      for (let i = 0; i < 18; i++) {
        const x = rnd() * w;
        const y = h * (0.5 + rnd() * 0.3);
        blob(ctx, rnd, x, y, 4 + rnd() * 14, `rgba(80, 58, 34, ${0.3 + rnd() * 0.35})`);
      }
      const sx = w * 0.7;
      const sy = h * 0.66;
      const spill = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.07);
      spill.addColorStop(0, "rgba(60, 36, 18, 0.7)");
      spill.addColorStop(0.8, "rgba(60, 36, 18, 0.45)");
      spill.addColorStop(1, "rgba(60, 36, 18, 0)");
      blob(ctx, rnd, sx, sy, w * 0.07, spill);
      specks(ctx, rnd, w, h, 380, 0.45);
    },
  },
  {
    id: "stove",
    label: "Stove",
    noun: "the stove",
    src: "/images/hero/stove-clean.jpg",
    fx: 0.5,
    fy: 0.45,
    filter: "saturate(0.75) contrast(0.88) brightness(0.94)",
    demo: [0.2, 0.85, 0.5],
    dirt(ctx, rnd, w, h, b) {
      const at = (u: number, v: number) => [b.dx + u * b.dw, b.dy + v * b.dh] as const;
      // Yellowed grease film.
      ctx.fillStyle = "rgba(196, 150, 64, 0.2)";
      ctx.fillRect(0, 0, w, h);

      // Burnt rings around each burner.
      const burners: [number, number][] = [
        [0.27, 0.45],
        [0.7, 0.45],
        [0.23, 0.63],
        [0.76, 0.64],
      ];
      for (const [u, v] of burners) {
        const [x, y] = at(u, v);
        const r = b.dw * 0.1;
        const ring = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
        ring.addColorStop(0, "rgba(40, 24, 10, 0)");
        ring.addColorStop(0.35, `rgba(70, 42, 16, ${0.45 + rnd() * 0.2})`);
        ring.addColorStop(0.6, "rgba(120, 78, 30, 0.35)");
        ring.addColorStop(1, "rgba(150, 100, 40, 0)");
        ctx.fillStyle = ring;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        // Splatter around the burner.
        for (let i = 0; i < 90; i++) {
          const a = rnd() * Math.PI * 2;
          const d = r * (0.6 + rnd() * 1.4);
          const tone = rnd() < 0.5 ? "120, 76, 24" : "70, 42, 16";
          ctx.fillStyle = `rgba(${tone}, ${0.25 + rnd() * 0.45})`;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75, 0.8 + rnd() * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // A boil-over stain and drips down the front.
      const [bx, by] = at(0.48, 0.56);
      blob(ctx, rnd, bx, by, b.dw * 0.06, "rgba(150, 100, 38, 0.4)");
      blob(ctx, rnd, bx + b.dw * 0.03, by + b.dw * 0.01, b.dw * 0.035, "rgba(100, 62, 22, 0.45)");
      for (let i = 0; i < 12; i++) {
        const [x, y] = at(0.1 + rnd() * 0.8, 0.8 + rnd() * 0.05);
        const len = b.dh * (0.04 + rnd() * 0.1);
        ctx.strokeStyle = `rgba(130, 86, 30, ${0.25 + rnd() * 0.25})`;
        ctx.lineWidth = 2 + rnd() * 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 4, y + len);
        ctx.stroke();
      }
      specks(ctx, rnd, w, h, 700, 0.2);
    },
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
  const grid = useRef<Uint8Array>(new Uint8Array(GRID_X * GRID_Y));
  const last = useRef<{ x: number; y: number } | null>(null);
  const demoRaf = useRef(0);
  const [sceneId, setSceneId] = useState<SceneId>("stove");
  const [touched, setTouched] = useState(false);
  const [clean, setClean] = useState(false);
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
    const box = { dx: (w - dw) * scene.fx, dy: (h - dh) * scene.fy, dw, dh };

    if ("filter" in ctx) ctx.filter = scene.filter;
    ctx.drawImage(image, box.dx, box.dy, dw, dh);
    if ("filter" in ctx) ctx.filter = "none";

    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    scene.dirt(ctx, rnd, w, h, box);

    grid.current = new Uint8Array(GRID_X * GRID_Y);
    setClean(false);
  }, [scene]);

  const erase = useCallback((x: number, y: number) => {
    const c = canvas.current;
    const el = wrap.current;
    if (!c || !el) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const r = w < 640 ? 52 : 92;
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
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cancelAnimationFrame(demoRaf.current);

    loadImage(scene.src).then((image) => {
      if (!alive) return;
      img.current = image;
      paintDirt();
      if (reduced) return;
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

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(paintDirt, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      cancelAnimationFrame(demoRaf.current);
      clearTimeout(timer);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, [scene, paintDirt, erase]);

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
      cancelAnimationFrame(demoRaf.current);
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
          className="gd-step-in absolute inset-0 bg-cover"
          style={{
            backgroundImage: `url(${scene.src})`,
            backgroundPosition: `${scene.fx * 100}% ${scene.fy * 100}%`,
          }}
        />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />

        <div className="pointer-events-none absolute right-5 top-[30%] md:bottom-[36%] md:right-[8%] md:top-auto">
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
                  paintDirt();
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

import { useEffect, useRef, type FC } from "react";
import { usePrefersReducedMotion } from "../../lib/use-reduced-motion";
import { CHRISTMAS_THEME } from "./config";
import "./ChristmasTheme.css";

/**
 * Pixel snowfall overlay.
 *
 * A fixed, full-viewport canvas above the page and below the navbar. It is
 * pointer-events: none, so every button, link and form underneath still
 * receives clicks. Three crisp particle families are drawn from tiny ASCII
 * sprites — 2x2 and 4x4 squares, plus-signs, and an 8-bit snowflake — all in
 * pure white, snapped to device pixels so edges stay sharp.
 *
 * The animation is skipped entirely for prefers-reduced-motion visitors.
 */

/* "#" is a white pixel, "." is transparent. */
const SPRITES = [
  { rows: ["##", "##"], cellScale: 1 }, // 2x2 square
  { rows: ["####", "####", "####", "####"], cellScale: 1 }, // 4x4 square
  { rows: [".#.", "###", ".#."], cellScale: 2 }, // pixel plus
  {
    rows: [
      "....#....",
      "....#....",
      ".#..#..#.",
      "..#.#.#..",
      "#########",
      "..#.#.#..",
      ".#..#..#.",
      "....#....",
      "....#....",
    ],
    cellScale: 2,
  }, // 8-bit snowflake
] as const;

/* Weighted mix so squares, plus-signs and flakes all stay visible. */
const SPRITE_WEIGHTS = [20, 30, 30, 20];

interface Flake {
  sprite: number;
  x: number;
  y: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

const pickSprite = (): number => {
  let roll = Math.random() * 100;
  for (let i = 0; i < SPRITE_WEIGHTS.length; i += 1) {
    roll -= SPRITE_WEIGHTS[i];
    if (roll <= 0) return i;
  }
  return SPRITE_WEIGHTS.length - 1;
};

const ChristmasSnow: FC = () => {
  const reduceMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reduceMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cell = 1;
    const flakes: Flake[] = [];
    let frame = 0;
    let last = 0;
    let paused = false;

    const makeFlake = (scatter: boolean): Flake => {
      const sprite = pickSprite();
      return {
        sprite,
        x: Math.random() * width,
        y: scatter ? Math.random() * height : -24,
        speed: 9 + Math.random() * 26,
        sway: 5 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.65,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      /* One device pixel per sprite cell keeps every edge on a real pixel. */
      cell = Math.max(1, Math.round(dpr));
      ctx.imageSmoothingEnabled = false;

      const target = Math.round(
        (width * height) / CHRISTMAS_THEME.snowAreaPerParticle
      );
      const count = Math.max(
        CHRISTMAS_THEME.snowMin,
        Math.min(CHRISTMAS_THEME.snowMax, target)
      );
      if (flakes.length > count) flakes.length = count;
      while (flakes.length < count) flakes.push(makeFlake(true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";
      for (const flake of flakes) {
        const sprite = SPRITES[flake.sprite];
        const px = cell * sprite.cellScale;
        const baseX = Math.round(flake.x * dpr);
        const baseY = Math.round(flake.y * dpr);
        ctx.globalAlpha = flake.alpha;
        for (let row = 0; row < sprite.rows.length; row += 1) {
          const pattern = sprite.rows[row];
          for (let col = 0; col < pattern.length; col += 1) {
            if (pattern[col] !== "#") continue;
            ctx.fillRect(baseX + col * px, baseY + row * px, px, px);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (paused) return;
      const delta = Math.min(48, now - last) / 1000;
      last = now;

      for (const flake of flakes) {
        flake.y += flake.speed * delta;
        flake.x += Math.sin(now * 0.0006 + flake.phase) * flake.sway * delta;
        if (flake.x < -24) flake.x = width + 24;
        else if (flake.x > width + 24) flake.x = -24;
        if (flake.y > height + 24) {
          flake.y = -24;
          flake.x = Math.random() * width;
        }
      }

      draw();
      frame = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        paused = true;
        window.cancelAnimationFrame(frame);
        return;
      }
      if (!paused) return;
      paused = false;
      last = performance.now();
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    last = performance.now();
    frame = window.requestAnimationFrame(tick);

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      paused = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion]);

  if (reduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="xmas-snow"
      aria-hidden="true"
      role="presentation"
    />
  );
};

export default ChristmasSnow;

import { useRef, useCallback, useEffect } from "react";

// reference puzzle colors plus teal and sky blue for more variety
const COLORS = ["#fb6023", "#E1BEE7", "#CE93D8", "#BA68C8", "#9C27B0", "#8E24AA", "#6A1B9A", "#f012c0", "#791168"   ];

const TARGET_PIECE_W = 150; // px, smaller = more pieces (more pieces = longer wave)
const MIN_COLS = 6;
const MAX_COLS = 18;
const DPR_CAP = 2;

// strand-style stagger: start times spread over a short window, long flights that overlap
const SEQ_IN = 2.3;         // s, window over which pieces start flying in, one after another
const FLIGHT_IN = 0.8;      // s, one piece flying in and locking (short = only a few move at once)
const HOLD = 0.8;           // s, fully assembled before section switch
const SEQ_OUT = 0.8;        // s, window over which pieces start leaving
const FLIGHT_OUT = 0.25;    // s, one piece flying out
const JITTER = 0;           // 0 = strict linear order, 1 = fully random start times

const rand = (a, b) => a + Math.random() * (b - a);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// One launch point just outside the screen for each of 8 compass directions, clockwise from
// top-left: 0 TL, 1 T, 2 TR, 3 R, 4 BR, 5 B, 6 BL, 7 L.
function launchPoint(dir, W, H) {
  const m = 200;
  switch (dir) {
    case 0: return [-m, -m];
    case 1: return [W / 2, -m];
    case 2: return [W + m, -m];
    case 3: return [W + m, H / 2];
    case 4: return [W + m, H + m];
    case 5: return [W / 2, H + m];
    case 6: return [-m, H + m];
    default: return [-m, H / 2];
  }
}

// random direction that differs from everything in `avoid`
function pickDir(avoid) {
  const options = [0, 1, 2, 3, 4, 5, 6, 7].filter((d) => !avoid.includes(d));
  return options[Math.floor(Math.random() * options.length)];
}

const randRot = () => (Math.random() < 0.5 ? -1 : 1) * rand(0.7, 3);

// One jigsaw edge from (x0,y0) to (x1,y1). s = +1 tab outward, -1 slot, 0 flat (border).
// Shape is symmetric, so the neighbour traversing it backwards with -s fits exactly.
function edge(x0, y0, x1, y1, s, K) {
  if (s === 0) return ` L ${x1} ${y1}`;
  const dx = x1 - x0, dy = y1 - y0;
  const L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  const nx = uy, ny = -ux;
  const P = (t, h) =>
    `${(x0 + ux * L * t + nx * K * h * s).toFixed(2)} ${(y0 + uy * L * t + ny * K * h * s).toFixed(2)}`;
  return (
    ` L ${P(0.4, 0)}` +
    ` C ${P(0.4, 0.06)} ${P(0.33, 0.08)} ${P(0.33, 0.15)}` +
    ` C ${P(0.33, 0.23)} ${P(0.42, 0.26)} ${P(0.5, 0.26)}` +
    ` C ${P(0.58, 0.26)} ${P(0.67, 0.23)} ${P(0.67, 0.15)}` +
    ` C ${P(0.67, 0.08)} ${P(0.6, 0.06)} ${P(0.6, 0)}` +
    ` L ${x1} ${y1}`
  );
}

function createLayout(W, H, dpr) {
  const cols = Math.min(MAX_COLS, Math.max(MIN_COLS, Math.round(W / TARGET_PIECE_W)));
  const rows = Math.max(1, Math.round(H / (W / cols)));
  const xs = Array.from({ length: cols + 1 }, (_, c) => Math.round((c * W) / cols));
  const ys = Array.from({ length: rows + 1 }, (_, r) => Math.round((r * H) / rows));
  const K = Math.min(W / cols, H / rows);
  const pad = Math.ceil(K * 0.27) + 2;

  const hE = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols }, () => (r === 0 || r === rows ? 0 : Math.random() < 0.5 ? 1 : -1))
  );
  const vE = Array.from({ length: rows }, () =>
    Array.from({ length: cols + 1 }, (_, c) => (c === 0 || c === cols ? 0 : Math.random() < 0.5 ? 1 : -1))
  );

  const colorIdx = Array.from({ length: rows }, () => []);
  const pieces = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = xs[c], x1 = xs[c + 1], y0 = ys[r], y1 = ys[r + 1];
      const d =
        `M ${x0} ${y0}` +
        edge(x0, y0, x1, y0, hE[r][c], K) +
        edge(x1, y0, x1, y1, -vE[r][c + 1], K) +
        edge(x1, y1, x0, y1, -hE[r + 1][c], K) +
        edge(x0, y1, x0, y0, vE[r][c], K) +
        " Z";

      // random color, never the same as the piece to its left or above
      const banned = new Set();
      if (c > 0) banned.add(colorIdx[r][c - 1]);
      if (r > 0) banned.add(colorIdx[r - 1][c]);
      const options = COLORS.map((_, i) => i).filter((i) => !banned.has(i));
      const ci = options[Math.floor(Math.random() * options.length)];
      colorIdx[r][c] = ci;

      pieces.push({
        d, x0, y0, x1, y1,
        w: x1 - x0, h: y1 - y0,
        cx: (x0 + x1) / 2, cy: (y0 + y1) / 2,
        color: COLORS[ci],
        sprite: null, shadow: null,
      });
    }
  }
  return { W, H, dpr, K, pad, cols, rows, pieces, built: 0 };
}

const SHADOW_SCALE = 0.3; // shadow is rendered small and upscaled, which makes it soft and cheap
const SHADOW_MARGIN = 12;

// Bakes one piece (color, shade, bevel, outline) and its soft shadow into offscreen canvases.
function renderSprites(layout, p) {
  const { dpr, pad, K } = layout;
  const path = new Path2D(p.d);

  const sw = p.w + pad * 2, sh = p.h + pad * 2;
  const c = document.createElement("canvas");
  c.width = Math.round(sw * dpr);
  c.height = Math.round(sh * dpr);
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  g.translate(pad - p.x0, pad - p.y0);

  g.fillStyle = p.color;
  g.fill(path);

  const grad = g.createLinearGradient(p.x0, p.y0, p.x1, p.y1);
  grad.addColorStop(0, "rgba(255,255,255,0.22)");
  grad.addColorStop(0.5, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.22)");
  g.fillStyle = grad;
  g.fill(path);

  // emboss: light edge top-left, dark edge bottom-right, clipped to the piece
  const bw = Math.max(3, K * 0.035);
  g.save();
  g.clip(path);
  g.lineWidth = bw;
  g.save();
  g.translate(bw / 2, bw / 2);
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.stroke(path);
  g.restore();
  g.save();
  g.translate(-bw / 2, -bw / 2);
  g.strokeStyle = "rgba(0,0,0,0.3)";
  g.stroke(path);
  g.restore();
  g.restore();

  g.lineWidth = 1.5;
  g.strokeStyle = "rgba(0,0,0,0.3)";
  g.stroke(path);
  p.sprite = c;

  const m = pad + SHADOW_MARGIN;
  const S = SHADOW_SCALE;
  const OFF = 2000;
  const s = document.createElement("canvas");
  s.width = Math.ceil((p.w + m * 2) * S);
  s.height = Math.ceil((p.h + m * 2) * S);
  const sg = s.getContext("2d");
  sg.scale(S, S);
  sg.translate(m - p.x0, m - p.y0);
  // draw the silhouette far off-canvas so only its blurred shadow lands inside
  sg.shadowColor = "#000";
  sg.shadowBlur = 4;
  sg.shadowOffsetX = OFF;
  sg.translate(-OFF / S, 0);
  sg.fillStyle = "#000";
  sg.fill(path);
  p.shadow = s;
}

/* Setup:
   1. Render <PuzzleOverlay overlayRef={overlayRef} /> once near your app root.
   2. Call play(() => switchSection()) on nav click. */

export function usePuzzleTransition() {
  const overlayRef = useRef(null);
  const layoutRef = useRef(null);
  const rafRef = useRef(0);
  const busy = useRef(false);
  const buildTimer = useRef(0);
  const lastDirs = useRef({ in: -1, out: -1 });

  // builds the puzzle + sprites ahead of time in small chunks so a click never waits on it
  const prepare = useCallback((sync) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    let layout = layoutRef.current;
    if (!layout || layout.W !== W || layout.H !== H || layout.dpr !== dpr) {
      layout = createLayout(W, H, dpr);
      layoutRef.current = layout;
    }
    const step = (limit) => {
      const end = Math.min(layout.built + limit, layout.pieces.length);
      for (; layout.built < end; layout.built++) renderSprites(layout, layout.pieces[layout.built]);
    };
    clearTimeout(buildTimer.current);
    if (sync) {
      step(Infinity);
      return layout;
    }
    const run = () => {
      if (layoutRef.current !== layout) return;
      step(8);
      if (layout.built < layout.pieces.length) buildTimer.current = setTimeout(run, 16);
    };
    buildTimer.current = setTimeout(run, 200);
    return layout;
  }, []);

  useEffect(() => {
    prepare(false);
    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!busy.current) prepare(false);
      }, 300);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      clearTimeout(buildTimer.current);
      cancelAnimationFrame(rafRef.current);
    };
  }, [prepare]);

  const play = useCallback(
    (onCovered) => {
      const overlay = overlayRef.current;
      const canvas = overlay?.querySelector("canvas");
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      // no overlay, reduced motion, or a transition already running: just switch
      if (!canvas || reduced || busy.current) {
        onCovered?.();
        return;
      }
      busy.current = true;

      const layout = prepare(true);
      const { W, H, dpr, pad, cols, rows, pieces } = layout;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext("2d");
      overlay.style.display = "block";

      // every piece: random landing slot in time, random side to come from, random side to leave to
      const n = pieces.length;
      // one continuous wave: left to right on row 1, right to left on row 2, and so on
      const snake = [];
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) snake.push(r * cols + (r % 2 === 0 ? k : cols - 1 - k));
      }
      const inOrder = snake;
      const outOrder = snake;
      const inRank = new Array(n);
      const outRank = new Array(n);
      inOrder.forEach((pi, rank) => (inRank[pi] = rank));
      outOrder.forEach((pi, rank) => (outRank[pi] = rank));

      // one launch point for the whole puzzle, different from the last click's
      const inDir = pickDir([lastDirs.current.in, lastDirs.current.out]);
      const outDir = pickDir([inDir, lastDirs.current.in, lastDirs.current.out]);
      lastDirs.current = { in: inDir, out: outDir };
      const [inX, inY] = launchPoint(inDir, W, H);
      const [outX, outY] = launchPoint(outDir, W, H);

      const st = inOrder.map((pi) => {
        const p = pieces[pi];
        // everything fires from the same spot, with a small spread so it doesn't look like one dot
        const ix = inX + rand(-50, 50) - p.cx, iy = inY + rand(-50, 50) - p.cy;
        const ox = outX + rand(-50, 50) - p.cx, oy = outY + rand(-50, 50) - p.cy;
        return {
          p,
          inDelay: ((1 - JITTER) * (inRank[pi] / Math.max(1, n - 1)) + JITTER * Math.random()) * SEQ_IN,
          outDelay: ((1 - JITTER) * (outRank[pi] / Math.max(1, n - 1)) + JITTER * Math.random()) * SEQ_OUT,
          ix, iy, ir: randRot(),
          ox, oy, or: randRot(),
          f: 0, out: false,
        };
      });

      const tCover = SEQ_IN + FLIGHT_IN + HOLD;
      const flying = [];
      let t0 = null;
      let called = false;
      let calledAt = 0;
      let waitFrames = 0;
      let exitStart = null;

      const finish = () => {
        cancelAnimationFrame(rafRef.current);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        overlay.style.display = "none";
        busy.current = false;
      };

      const tick = (now) => {
        if (t0 === null) t0 = now;
        const e = (now - t0) / 1000;

        // switch the section while the screen is fully covered, then let the page
        // settle for a few frames before pieces start leaving so the jank is hidden
        if (!called && e >= tCover) {
          called = true;
          onCovered?.();
          calledAt = performance.now();
          waitFrames = 0;
        } else if (called && exitStart === null) {
          waitFrames++;
          if (waitFrames >= 3 && performance.now() - calledAt >= 100) exitStart = now;
        }

        const eo = exitStart === null ? -1 : (now - exitStart) / 1000;
        if (exitStart !== null && eo >= SEQ_OUT + FLIGHT_OUT) {
          finish();
          return;
        }

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        flying.length = 0;

        // pass 1: pieces locked in place (cheap integer-aligned draws)
        for (let i = 0; i < st.length; i++) {
          const s = st[i];
          let f;
          let out = false;
          const te = eo - s.outDelay;
          if (exitStart !== null && te >= 0) {
            const t = te / FLIGHT_OUT;
            if (t >= 1) continue;
            f = easeIn(t);
            out = true;
          } else {
            const t = (e - s.inDelay) / FLIGHT_IN;
            if (t <= 0) continue;
            f = t >= 1 ? 0 : 1 - easeOut(t);
          }
          if (f <= 0) {
            const p = s.p;
            ctx.drawImage(p.sprite, p.x0 - pad, p.y0 - pad, p.w + pad * 2, p.h + pad * 2);
          } else {
            s.f = f;
            s.out = out;
            flying.push(s);
          }
        }

        // pass 2: pieces in flight, on top. Shadow only while landing (keeps the exit light).
        for (let i = 0; i < flying.length; i++) {
          const s = flying[i];
          const p = s.p;
          const f = s.f;
          const dx = s.out ? s.ox : s.ix;
          const dy = s.out ? s.oy : s.iy;
          const r = (s.out ? s.or : s.ir) * f;
          const sc = 1 + 0.3 * f;
          const cos = Math.cos(r) * sc, sin = Math.sin(r) * sc;
          const px = p.cx + dx * f, py = p.cy + dy * f;

          if (!s.out) {
            const shx = 4 + 26 * f, shy = 7 + 42 * f;
            const m = pad + SHADOW_MARGIN;
            ctx.globalAlpha = 0.2 + 0.3 * f;
            ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * (px + shx), dpr * (py + shy));
            ctx.drawImage(p.shadow, -p.w / 2 - m, -p.h / 2 - m, p.w + m * 2, p.h + m * 2);
            ctx.globalAlpha = 1;
          }

          ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * px, dpr * py);
          ctx.drawImage(p.sprite, -p.w / 2 - pad, -p.h / 2 - pad, p.w + pad * 2, p.h + pad * 2);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [prepare]
  );

  return { overlayRef, play };
}

export function PuzzleOverlay({ overlayRef }) {
  return (
    <div ref={overlayRef} style={{ display: "none", position: "fixed", inset: 0, zIndex: 999, pointerEvents: "none" }}>
      <canvas style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}

/* Example usage in your Nav:

import { usePuzzleTransition, PuzzleOverlay } from "./PuzzleTransition";

function Nav() {
  const { overlayRef, play } = usePuzzleTransition();

  return (
    <>
      <PuzzleOverlay overlayRef={overlayRef} />
      <button onClick={() => play(() => scrollToSection("about"))}>About</button>
    </>
  );
}
*/
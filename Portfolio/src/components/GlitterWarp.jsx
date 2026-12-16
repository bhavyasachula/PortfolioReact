import { useEffect, useRef } from "react";

/**
 * GlitterWarp — star tunnel that matches the StarField from ChromeOrbit, but fully on the GPU.
 * Stars spawn far away (faint), fly toward the camera (bright), and fade right before passing it.
 * Defaults = the original StarField settings. Transparent canvas, so any bg shows through.
 *
 * count      number of stars                       (800)
 * depth      how far back stars spawn              (70)   bigger = longer tunnel, stars look tinier/dimmer longer
 * speed      fly-in speed                          (5)
 * size       star size                             (0.05)
 * spreadX/Y  how wide/tall the star field is       (40 / 26)
 * fov        camera field of view                  (38)   bigger = stronger warp at the edges
 * nearFade   fade-out distance before camera       (1.5)
 * brightness overall brightness multiplier         (1)
 * twinkle    0..1 twinkle amount                   (0)
 * soft       round soft stars (true) or square     (true)
 * color      star color                            ("#ffffff")
 * resolution max device pixel ratio                (1)    raise to 1.5-2 for sharper, costs more
 */

const VS = `
attribute vec3 aSeed;
uniform float uTravel, uClock, uDepth, uSize, uSpreadX, uSpreadY, uTanHalf, uAspect, uHeight, uNearFade, uBright, uTwinkle, uCam;
varying float vB;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main(){
  float travel = aSeed.z * uDepth - uTravel;
  float cyc = floor(travel / uDepth);
  float dist = travel - cyc * uDepth;          // depth -> 0 as the star approaches, then respawns far away
  float cm = mod(cyc, 997.0);

  float x = (hash(vec2(aSeed.x, cm * 0.173 + 1.0)) - 0.5) * uSpreadX;
  float y = (hash(vec2(aSeed.y, cm * 0.291 + 7.0)) - 0.5) * uSpreadY;

  float dz = dist + uCam;
  gl_Position = vec4(x / (dz * uTanHalf * uAspect), y / (dz * uTanHalf), 0.0, 1.0);

  float ps = uSize * uHeight * 0.5 / dz;
  gl_PointSize = max(ps, 1.0);

  float t = 1.0 - dist / uDepth;
  float b = clamp(t * t * 1.4, 0.0, 1.0) * min(1.0, dist / uNearFade);
  b *= 1.0 - uTwinkle * 0.5 * (1.0 + sin(uClock * (2.0 + aSeed.x * 4.0) + aSeed.y * 40.0));
  vB = b * min(1.0, ps) * uBright;
}
`;

const FS = `
precision mediump float;
uniform vec3 uColor;
uniform float uSoft;
varying float vB;
void main(){
  float a = vB;
  if (uSoft > 0.5) a *= smoothstep(1.0, 0.2, length(gl_PointCoord - 0.5) * 2.0);
  gl_FragColor = vec4(uColor * a, a);
}
`;

const hexToRgb = (hex) => {
  let s = (hex || "#ffffff").replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function GlitterWarp({
  width = "100%",
  height = "100%",
  count = 1000,
  depth = 70,
  speed = 20,
  size = 0.1,
  spreadX = 40,
  spreadY = 26,
  fov = 38,
  nearFade = 1.5,
  brightness = 1,
  twinkle = 1,
  soft = true,
  color = "#ffffff",
  resolution = 1,
  autoPlay = true,
  className = "",
  style = {},
  children,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { count, depth, speed, size, spreadX, spreadY, fov, nearFade, brightness, twinkle, soft, color, resolution, autoPlay };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // additive, like the original

    const loc = gl.getAttribLocation(prog, "aSeed");
    const buf = gl.createBuffer();
    let n = 0;
    const build = (count) => {
      n = Math.max(1, Math.floor(count));
      const seeds = new Float32Array(n * 3);
      for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    };
    build(propsRef.current.count);

    const U = {};
    ["uTravel", "uClock", "uDepth", "uSize", "uSpreadX", "uSpreadY", "uTanHalf", "uAspect", "uHeight", "uNearFade", "uBright", "uTwinkle", "uCam", "uColor", "uSoft"].forEach(
      (name) => (U[name] = gl.getUniformLocation(prog, name))
    );

    let raf = 0, travel = 0, clock = 0, visible = true;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, propsRef.current.resolution);
      canvas.width = Math.max(1, Math.floor(wrap.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(wrap.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!visible || document.hidden) return;

      const p = propsRef.current;
      if (Math.floor(p.count) !== n) build(p.count);
      if (p.autoPlay) {
        travel += dt * p.speed;
        clock += dt;
      }
      const [r, g, b] = hexToRgb(p.color);
      gl.uniform1f(U.uTravel, travel);
      gl.uniform1f(U.uClock, clock);
      gl.uniform1f(U.uDepth, Math.max(p.depth, 1));
      gl.uniform1f(U.uSize, p.size);
      gl.uniform1f(U.uSpreadX, p.spreadX);
      gl.uniform1f(U.uSpreadY, p.spreadY);
      gl.uniform1f(U.uTanHalf, Math.tan((p.fov * Math.PI) / 360));
      gl.uniform1f(U.uAspect, canvas.width / canvas.height);
      gl.uniform1f(U.uHeight, canvas.height);
      gl.uniform1f(U.uNearFade, Math.max(p.nearFade, 0.01));
      gl.uniform1f(U.uBright, p.brightness);
      gl.uniform1f(U.uTwinkle, p.twinkle);
      gl.uniform1f(U.uCam, 0.8);
      gl.uniform3f(U.uColor, r, g, b);
      gl.uniform1f(U.uSoft, p.soft ? 1 : 0);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, n);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(wrap);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`overflow-hidden ${className || "relative"}`} style={{ width, height, ...style }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  );
}
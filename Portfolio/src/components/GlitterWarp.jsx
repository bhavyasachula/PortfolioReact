import { useEffect, useRef } from "react";

/**
 * GlitterWarp — WebGL starfield tunnel. Stars spawn tiny + dim far away and grow/brighten as they fly in.
 * density: higher = more stars | starSize: bigger = larger stars | focalDepth: lower = stronger 3D
 * turbulence: wavey distortion | transparent canvas (bg shows through)
 */

const VS = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FS = `
precision highp float;
uniform vec2 uRes;
uniform float uWarp, uClock, uDensity, uBright, uSize, uFocal, uTurb;
uniform vec3 uColor;

float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  uv += uTurb * 0.06 * vec2(sin(uClock * 0.7 + uv.y * 5.0), cos(uClock * 0.6 + uv.x * 5.0));

  float acc = 0.0;
  float prob = clamp(uDensity / 100.0, 0.01, 1.0);
  const int N = 10;

  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float ph = fi / float(N) + uWarp;
    float cyc = floor(ph);
    float t = fract(ph);                       // 0 = far, 1 = at camera
    float seed = mod(fi + cyc * float(N), 997.0);

    float scale = ((1.0 - t) + uFocal) * 40.0; // far = many tiny cells, near = few big ones
    vec2 p = uv * scale;
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;

    float n = h(id + seed * 1.37);
    if (n < 1.0 - prob) continue;
    float m = (n - (1.0 - prob)) / prob;       // 0..1 random per star

    vec2 off = (fract(m * vec2(37.7, 91.3)) - 0.5) * 0.7;
    float rr = fract(m * 53.1);
    vec2 q = gv - off;
    float dist = length(q);

    float r = 0.45 * uSize * (0.6 + 0.8 * rr);
    r = max(r, 0.8 * scale / uRes.y);          // never thinner than ~1px

    float core = smoothstep(r, r * 0.2, dist);
    float glow = exp(-dist / r * 2.0) * 0.12;

    float tw = 0.7 + 0.3 * sin(uClock * (2.0 + 5.0 * fract(m * 7.7)) + m * 40.0);
    float fade = smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.65, 0.95, t));
    float dep = 0.25 + 0.75 * t;               // dim far, brighter near

    acc += fade * dep * tw * (core + glow);
  }

  float v = acc * uBright;
  float I = clamp(v, 0.0, 1.0);
  vec3 col = mix(uColor, vec3(1.0), smoothstep(0.8, 1.6, v) * 0.4);
  gl_FragColor = vec4(col * I, I);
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
  speed = 1,
  color = "#B19EEF",
  density = 1,
  brightness = 1.5,
  starSize = 0.07,
  focalDepth = 0.05,
  turbulence = 0,
  autoPlay = true,
  className = "",
  children,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { speed, color, density, brightness, starSize, focalDepth, turbulence, autoPlay };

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

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {};
    ["uRes", "uWarp", "uClock", "uDensity", "uBright", "uSize", "uFocal", "uTurb", "uColor"].forEach(
      (n) => (U[n] = gl.getUniformLocation(prog, n))
    );

    let raf = 0, warp = 0, clock = 0, visible = true;
    let last = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1); // 1x is plenty for small stars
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
      if (p.autoPlay) {
        warp += dt * 0.06 * p.speed;
        clock += dt;
      }
      const [r, g, b] = hexToRgb(p.color);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uWarp, warp);
      gl.uniform1f(U.uClock, clock);
      gl.uniform1f(U.uDensity, p.density);
      gl.uniform1f(U.uBright, p.brightness);
      gl.uniform1f(U.uSize, p.starSize);
      gl.uniform1f(U.uFocal, Math.max(p.focalDepth, 0.005));
      gl.uniform1f(U.uTurb, p.turbulence);
      gl.uniform3f(U.uColor, r, g, b);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`} style={{ width, height }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  );
}
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import "./chrome.css";

const CONFIG = {
  rings: 4,
  spacing: 0.09,
  bandWidth: 0.085,
  bandThickness: 0.03,
  roughness: 0.06,
  iridescence: 0.25,
  speed: 0.5,
  tilt: 18,
  parallax: 1,
  intro: true,
  interactive: true,
  labelOffset: 0.36,
};

const SOCIALS = [
  { label: "GitHub", href: "https://github.com/bhavyasachula" },
  { label: "LinkedIn", href: "https://linkedin.com/in/bhavyasachula" },
  { label: "X", href: "https://x.com/SachulaBhavya" },
  { label: "LeetCode", href: "https://leetcode.com/SabkaBaaap" },
];

const LABEL_ANGLES = [0.2, 1.75, 3.3, 4.85];

const RING_ROTATIONS = [
  [0.1, 0.12, 0.12],
  [1.05, 0.25, 0.62],
  [0.62, 1.08, -0.42],
  [1.42, 0.82, 1.15],
];

const RING_SPEEDS = [
  [0.34, 0.22, 0.12],
  [-0.24, 0.38, -0.19],
  [0.2, -0.31, 0.27],
  [-0.37, 0.18, 0.32],
];

const R = 1.18;
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

function ChromeEnvironment() {
  return (
    <Environment resolution={256} frames={1} background={false}>
      <color attach="background" args={["#050505"]} />
      <Lightformer form="rect" intensity={6} color="#af4bed" position={[0, 5, -6]} scale={[14, 2.5, 1]} />
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[-6, 1, 2]} rotation={[0, Math.PI / 2.5, 0]} scale={[8, 1.2, 1]} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[6, 0, 3]} rotation={[0, -Math.PI / 2.5, 0]} scale={[10, 0.8, 1]} />
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[-4, -3, 4]} rotation={[0, Math.PI / 4, 0]} scale={[6, 1.5, 1]} />
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[4, 3, -4]} rotation={[0, -Math.PI / 4, 0]} scale={[6, 1.5, 1]} />
      <Lightformer form="rect" intensity={2.5} color="#ffffff" position={[0, -4, -3]} rotation={[Math.PI / 2.4, 0, 0]} scale={[8, 1, 1]} />
      <Lightformer form="ring" intensity={2.5} color="#ff0dc3" position={[0, 0, 7]} scale={4} />
    </Environment>
  );
}

function createRingGeometry() {
  const w = CONFIG.bandWidth / 2;
  const h = CONFIG.bandThickness / 2;
  const cr = Math.min(w, h) * 0.6;
  const STEPS = 4;
  const pts = [];
  const arc = (cx, cy, a0, a1) => {
    for (let i = 0; i <= STEPS; i++) {
      const a = a0 + ((a1 - a0) * i) / STEPS;
      pts.push(new THREE.Vector2(R + cx + Math.cos(a) * cr, cy + Math.sin(a) * cr));
    }
  };
  const P = Math.PI;
  arc(w - cr, -h + cr, -P / 2, 0);
  arc(w - cr, h - cr, 0, P / 2);
  arc(-w + cr, h - cr, P / 2, P);
  arc(-w + cr, -h + cr, P, (3 * P) / 2);
  pts.push(pts[0].clone());
  return new THREE.LatheGeometry(pts, 128);
}

function ChromeRing({ index, elapsed, size, speed, ui, geometry, material }) {
  const meshRef = useRef();
  const inner = useRef();
  const outer = useRef();
  const dims = useRef({ hw: 40, hh: 16, frame: 0 });

  const rs = RING_SPEEDS[index];
  const ringPosition = index - (CONFIG.rings - 1) / 2;
  const baseScale = ((R + ringPosition * CONFIG.spacing) / R) * size;
  const ang = LABEL_ANGLES[index];
  const c = Math.cos(ang);
  const s = Math.sin(ang);

  useFrame((state, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const delta = Math.min(rawDelta, 1 / 30);
    const k = CONFIG.speed * speed.current * delta;

    mesh.rotation.x += rs[0] * k;
    mesh.rotation.y += rs[1] * k;
    mesh.rotation.z += rs[2] * k;

    const p = Math.min(elapsed.current / 1.5, 1);
    mesh.scale.setScalar(CONFIG.intro ? baseScale * (1 - Math.pow(1 - p, 4)) : baseScale);

    const chip = ui.current.chips[index];
    const line = ui.current.lines[index];
    if (!chip || !line || !inner.current || !outer.current) return;
    const { camera, size: px } = state;

    // cache chip size, refresh occasionally (avoids layout reads every frame)
    const d = dims.current;
    if (d.frame++ % 60 === 0) {
      d.hw = chip.offsetWidth / 2 + 8;
      d.hh = chip.offsetHeight / 2 + 8;
    }

    inner.current.getWorldPosition(_a).project(camera);
    outer.current.getWorldPosition(_b).project(camera);
    const ix = (_a.x * 0.5 + 0.5) * px.width;
    const iy = (-_a.y * 0.5 + 0.5) * px.height;
    let ox = (_b.x * 0.5 + 0.5) * px.width;
    let oy = (-_b.y * 0.5 + 0.5) * px.height;

    ox = Math.min(px.width - d.hw, Math.max(d.hw, ox));
    oy = Math.min(px.height - d.hh, Math.max(d.hh, oy));

    chip.style.transform = `translate(${ox}px, ${oy}px) translate(-50%, -50%)`;
    line.setAttribute("x1", ix);
    line.setAttribute("y1", iy);
    line.setAttribute("x2", ox);
    line.setAttribute("y2", oy);

    const o = String(Math.max(0, (p - 0.6) / 0.4));
    chip.style.opacity = o;
    line.style.opacity = o;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      rotation={RING_ROTATIONS[index]}
      scale={CONFIG.intro ? 0.0001 : baseScale}
    >
      <object3D ref={inner} position={[c * R, 0, s * R]} />
      <object3D ref={outer} position={[c * (R + CONFIG.labelOffset), 0, s * (R + CONFIG.labelOffset)]} />
    </mesh>
  );
}

function OrbitSystem({ elapsed, offsetX, offsetY, size, ui, hover }) {
  const groupRef = useRef();
  const speed = useRef(1);

  const geometry = useMemo(() => createRingGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#d8d6d0",
        metalness: 1,
        roughness: CONFIG.roughness,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        iridescence: CONFIG.iridescence,
        iridescenceIOR: 1.3,
        iridescenceThicknessRange: [100, 600],
        envMapIntensity: 1.6,
      }),
    []
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 1 / 30);
    elapsed.current += delta;

    speed.current = THREE.MathUtils.damp(speed.current, hover.current ? 0.12 : 1, 4, delta);

    const targetX =
      THREE.MathUtils.degToRad(CONFIG.tilt) +
      (CONFIG.interactive ? state.pointer.y * CONFIG.parallax * 0.12 : 0);
    const targetZ = CONFIG.interactive ? -state.pointer.x * CONFIG.parallax * 0.12 : 0;

    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetX, 3, delta);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetZ, 3, delta);
    group.position.x = offsetX;
    group.position.y = offsetY;
  });

  return (
    <group ref={groupRef}>
      {Array.from({ length: CONFIG.rings }, (_, i) => (
        <ChromeRing
          key={i}
          index={i}
          elapsed={elapsed}
          size={size}
          speed={speed}
          ui={ui}
          geometry={geometry}
          material={material}
        />
      ))}
    </group>
  );
}

/* ---------- ASCII post-process ---------- */
const SS = 5; // scene samples per character cell (per axis)

function AsciiPass({
  cell = 8,
  chars = "uio87!$%&*()[]{}",
  color = "#e8e5dc",
  bg = "#080808",
  gain = 1.6,
}) {
  const { gl, size } = useThree();
  const dims = useRef({ x: 0, y: 0 });

  const { rt, atlas, postScene, postCam, mat, quad } = useMemo(() => {
    const N = chars.length;
    const cw = 32;
    const ch = 64;
    const cv = document.createElement("canvas");
    cv.width = cw * N;
    cv.height = ch;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${ch * 0.8}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < N; i++) ctx.fillText(chars[i], cw * i + cw / 2, ch / 2 + 2);

    const atlas = new THREE.CanvasTexture(cv);
    atlas.minFilter = THREE.LinearFilter;
    atlas.magFilter = THREE.LinearFilter;
    atlas.generateMipmaps = false;

    const rt = new THREE.WebGLRenderTarget(4, 4, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
    });

    const mat = new THREE.ShaderMaterial({
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: rt.texture },
        tAtlas: { value: atlas },
        uCells: { value: new THREE.Vector2(1, 1) },
        uN: { value: N },
        uGain: { value: gain },
        uColor: { value: new THREE.Color(color) },
        uBg: { value: new THREE.Color(bg) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform sampler2D tAtlas;
        uniform vec2 uCells;
        uniform float uN;
        uniform float uGain;
        uniform vec3 uColor;
        uniform vec3 uBg;
        void main(){
          vec2 id = floor(vUv * uCells);
          float cov = 0.;
          vec3 sum = vec3(0.);
          for (int i = 0; i < 3; i++) {
            for (int j = 0; j < 3; j++) {
              vec4 t = texture2D(tDiffuse, (id + (vec2(float(i), float(j)) + 0.5) / 3.) / uCells);
              cov += t.a;
              sum += t.rgb;
            }
          }
          vec3 outc = uBg;
          if (cov > 1.2) {
            vec3 c = sum / cov;
            float l = dot(c, vec3(.299, .587, .114));
            l = clamp(pow(l, 0.6) * uGain, 0., 1.);
            float idx = max(1., floor(l * (uN - 1.) + 0.5));
            vec2 local = fract(vUv * uCells);
            float a = texture2D(tAtlas, vec2((idx + local.x) / uN, local.y)).r;
            vec3 ink = mix(uColor, clamp(c * 1.5, 0., 1.), 0.35);
            outc = mix(uBg, ink, a);
          }
          gl_FragColor = vec4(outc, 1.);
          #include <colorspace_fragment>
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const postScene = new THREE.Scene();
    postScene.add(quad);
    const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return { rt, atlas, postScene, postCam, mat, quad };
  }, [chars, cell, color, bg, gain]);

  useEffect(
    () => () => {
      rt.dispose();
      atlas.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
    [rt, atlas, mat, quad]
  );

  useFrame(({ scene, camera }) => {
    const cx = Math.max(1, Math.floor(size.width / cell));
    const cy = Math.max(1, Math.floor(size.height / (cell * 2)));
    if (cx !== dims.current.x || cy !== dims.current.y) {
      dims.current.x = cx;
      dims.current.y = cy;
      rt.setSize(cx * SS, cy * SS);
      mat.uniforms.uCells.value.set(cx, cy);
    }

    gl.setClearColor(0x000000, 0); // transparent so only the rings get alpha
    gl.setRenderTarget(rt);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(postScene, postCam);
  }, 1);

  return null;
}

function ChromeScene({ offsetX, offsetY, size, ui, hover, cell }) {
  const elapsed = useRef(0);
  return (
    <>

      <ChromeEnvironment />
      <ambientLight intensity={0.1} />
      <directionalLight position={[4, 5, 6]} intensity={1.6} />
      <OrbitSystem elapsed={elapsed} offsetX={offsetX} offsetY={offsetY} size={size} ui={ui} hover={hover} />
      <AsciiPass cell={cell} />
    </>
  );
}

export default function ChromeOrbit({
  className = "",
  style = {},
  offsetX = 0,
  offsetY = 0,
  scale = 0.97,
  socials = SOCIALS,
  cell, // optional override: smaller = finer ascii
}) {
  const wrapRef = useRef();
  const ui = useRef({ chips: [], lines: [] });
  const hover = useRef(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;
  const cellSize = cell ?? (isMobile ? 7 : 8);
  const list = socials.slice(0, CONFIG.rings);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0,
      rootMargin: "100px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const h = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, []);

  return (
   
    <div ref={wrapRef}  className={`chrome-orbit ${className}`} style={style}>
        
      <Canvas
        frameloop={inView && tabVisible ? "always" : "never"}
        dpr={1}
        camera={{ position: [0, 0, 4.8], fov: 38 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
      >
        <ChromeScene
          offsetX={offsetX}
          offsetY={offsetY}
          size={scale}
          ui={ui}
          hover={hover}
          cell={cellSize}
        />
      </Canvas>

      <svg className="orbit-lines" aria-hidden="true">
        {list.map((s, i) => (
          <line key={s.label} ref={(el) => (ui.current.lines[i] = el)} />
        ))}
      </svg>

      {list.map((s, i) => (
        <a
          key={s.label}
          ref={(el) => (ui.current.chips[i] = el)}
          className="orbit-tag"
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          onPointerEnter={() => (hover.current = true)}
          onPointerLeave={() => (hover.current = false)}
        >
          {s.label} <span>↗</span>
        </a>
      ))}
    </div>
  );
}
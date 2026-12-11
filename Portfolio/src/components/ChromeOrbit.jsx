import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  PerformanceMonitor,
} from "@react-three/drei";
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
  labelOffset: 0.36, // distance of each chip from its ring (world units)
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
    <Environment resolution={512} frames={1} background={false}>
      <Lightformer
        form="rect"
        intensity={6}
        color="#af4bed"
        position={[0, 5, -6]}
        scale={[14, 2.5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={4}
        color="#ffffff"
        position={[-6, 1, 2]}
        rotation={[0, Math.PI / 2.5, 0]}
        scale={[8, 1.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={5}
        color="#ffffff"
        position={[6, 0, 3]}
        rotation={[0, -Math.PI / 2.5, 0]}
        scale={[10, 0.8, 1]}
      />
      {/* purple + blue reflections */}
      <Lightformer
        form="rect"
        intensity={4}
        color="#ffffff"
        position={[-4, -3, 4]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[6, 1.5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={4}
        color="#ffffff"
        position={[4, 3, -4]}
        rotation={[0, -Math.PI / 4, 0]}
        scale={[6, 1.5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={2.5}
        color="#ffffff"
        position={[0, -4, -3]}
        rotation={[Math.PI / 2.4, 0, 0]}
        scale={[8, 1, 1]}
      />
      <Lightformer
        form="ring"
        intensity={2.5}
        color="#ff0dc3"
        position={[0, 0, 7]}
        scale={4}
      />
    </Environment>
  );
}

function StarField({ count = 800, depth = 70, speed = 5 }) {
  const ref = useRef();
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 2] = 4 - Math.random() * depth;
    }
    return { positions, colors };
  }, [count, depth]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);
    const geo = ref.current.geometry;
    const p = geo.attributes.position.array;
    const c = geo.attributes.color.array;
    for (let i = 0; i < count; i++) {
      let z = p[i * 3 + 2] + speed * delta;
      if (z > 4) {
        z -= depth; // recycle far away
        p[i * 3] = (Math.random() - 0.5) * 40;
        p[i * 3 + 1] = (Math.random() - 0.5) * 26;
      }
      p[i * 3 + 2] = z;
      // faint far away, bright as it approaches, fades right before camera
      const t = 1 - (4 - z) / depth;
      const b =
        Math.max(0, Math.min(1, t * t * 1.4)) * Math.min(1, (4 - z) / 1.5);
      c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = b;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        sizeAttenuation
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function createRingGeometry() {
  const w = CONFIG.bandWidth / 2;
  const h = CONFIG.bandThickness / 2;
  const cr = Math.min(w, h) * 0.6;
  const STEPS = 6;
  const pts = [];
  const arc = (cx, cy, a0, a1) => {
    for (let i = 0; i <= STEPS; i++) {
      const a = a0 + ((a1 - a0) * i) / STEPS;
      pts.push(
        new THREE.Vector2(R + cx + Math.cos(a) * cr, cy + Math.sin(a) * cr),
      );
    }
  };
  const P = Math.PI;
  arc(w - cr, -h + cr, -P / 2, 0);
  arc(w - cr, h - cr, 0, P / 2);
  arc(-w + cr, h - cr, P / 2, P);
  arc(-w + cr, -h + cr, P, (3 * P) / 2);
  pts.push(pts[0].clone());
  return new THREE.LatheGeometry(pts, 192);
}

function ChromeRing({ index, elapsed, size, speed, ui }) {
  const meshRef = useRef();
  const inner = useRef(); // point on the ring
  const outer = useRef(); // where the chip floats
  const geometry = useMemo(() => createRingGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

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
    mesh.scale.setScalar(
      CONFIG.intro ? baseScale * (1 - Math.pow(1 - p, 4)) : baseScale,
    );

    // chip + leader line: project to screen, clamp inside the canvas
    const chip = ui.current.chips[index];
    const line = ui.current.lines[index];
    if (!chip || !line || !inner.current || !outer.current) return;
    const { camera, size: px } = state;

    inner.current.getWorldPosition(_a).project(camera);
    outer.current.getWorldPosition(_b).project(camera);
    const ix = (_a.x * 0.5 + 0.5) * px.width;
    const iy = (-_a.y * 0.5 + 0.5) * px.height;
    let ox = (_b.x * 0.5 + 0.5) * px.width;
    let oy = (-_b.y * 0.5 + 0.5) * px.height;

    const hw = chip.offsetWidth / 2 + 8;
    const hh = chip.offsetHeight / 2 + 8;
    ox = Math.min(px.width - hw, Math.max(hw, ox));
    oy = Math.min(px.height - hh, Math.max(hh, oy));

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
      rotation={RING_ROTATIONS[index]}
      scale={CONFIG.intro ? 0.0001 : baseScale}
    >
      <meshPhysicalMaterial
        color="#d8d6d0"
        metalness={1}
        roughness={CONFIG.roughness}
        clearcoat={1}
        clearcoatRoughness={0.03}
        iridescence={CONFIG.iridescence}
        iridescenceIOR={1.3}
        iridescenceThicknessRange={[100, 600]}
        envMapIntensity={1.6}
      />
      <object3D ref={inner} position={[c * R, 0, s * R]} />
      <object3D
        ref={outer}
        position={[
          c * (R + CONFIG.labelOffset),
          0,
          s * (R + CONFIG.labelOffset),
        ]}
      />
    </mesh>
  );
}

function OrbitSystem({ elapsed, offsetX, offsetY, size, ui, hover }) {
  const groupRef = useRef();
  const speed = useRef(1);

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 1 / 30);
    elapsed.current += delta;

    // hovering a chip slows the rings so it's easy to click
    speed.current = THREE.MathUtils.damp(
      speed.current,
      hover.current ? 0.12 : 1,
      4,
      delta,
    );

    const targetX =
      THREE.MathUtils.degToRad(CONFIG.tilt) +
      (CONFIG.interactive ? state.pointer.y * CONFIG.parallax * 0.12 : 0);
    const targetZ = CONFIG.interactive
      ? -state.pointer.x * CONFIG.parallax * 0.12
      : 0;

    group.rotation.x = THREE.MathUtils.damp(
      group.rotation.x,
      targetX,
      3,
      delta,
    );
    group.rotation.z = THREE.MathUtils.damp(
      group.rotation.z,
      targetZ,
      3,
      delta,
    );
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
        />
      ))}
    </group>
  );
}

function ChromeScene({ offsetX, offsetY, size, ui, hover }) {
  const elapsed = useRef(0);
  return (
    <>
      <ChromeEnvironment />
      <ambientLight intensity={0.1} />
      <directionalLight position={[4, 5, 6]} intensity={1.6} />
      <StarField />
      <OrbitSystem
        elapsed={elapsed}
        offsetX={offsetX}
        offsetY={offsetY}
        size={size}
        ui={ui}
        hover={hover}
      />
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
}) {
  const wrapRef = useRef();
  const ui = useRef({ chips: [], lines: [] });
  const hover = useRef(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const isMobile =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 768px)").matches;
  const [dpr, setDpr] = useState(isMobile ? 1 : 1.5);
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
    <div ref={wrapRef} className={`chrome-orbit ${className}`} style={style}>
      <Canvas
        frameloop={inView && tabVisible ? "always" : "never"}
        dpr={dpr}
        camera={{ position: [0, 0, 4.8], fov: 38 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <PerformanceMonitor
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(isMobile ? 1 : 1.5)}
        />
        <ChromeScene
          offsetX={offsetX}
          offsetY={offsetY}
          size={scale}
          ui={ui}
          hover={hover}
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
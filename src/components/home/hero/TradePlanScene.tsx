"use client";
/* eslint-disable react-hooks/immutability -- React Three Fiber scenes mutate three.js objects (camera, fog, uniforms, instance buffers, materials, scratch objects) inside frame loops by design; nothing here feeds React render output. */

import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, MeshReflectorMaterial, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { mulberry32 } from "./market-data";
import { buildSetups, CYCLE, FORWARD_COUNT, HISTORY_COUNT, phaseAt, T, type Phase, type TradeSetup } from "./trade-plan-data";

/**
 * Hero scene: a trade plan drawn in space.
 *
 * Opening (about 3.5 s, skippable): the world fades up out of the dark (fog lifts, grid and horizon
 * light come in, the distant market rises) while the camera glides down from an establishing shot.
 * Then the loop: a short price history arrives, an entry line is drawn, a reward zone (two units,
 * green) and a risk zone (one unit, red) extrude from it, and the following candles walk into the
 * plan until the target or the stop-loss is reached. Some setups end at the stop: the point is the
 * method, not the result. On desktop, scrolling orbits the camera in closer before the page moves on.
 * Everything is illustrative and labelled as such in the DOM.
 */
export type HeroState = {
  orbit: number; // 0 → 1 while the hero is pinned (desktop): camera moves in around the plan
  scroll: number; // 0 → 1 as the hero leaves the viewport
  px: number; // pointer −1 → 1
  py: number;
  reduced: boolean;
  skipIntro: boolean; // set by the first scroll, click, touch or key press
  phase: Phase; // written by the scene each frame for the DOM step strip
  phaseProgress: number;
};
export type Tier = "high" | "low";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOutCubic = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** Frame-rate independent damping factor: identical feel at 30, 60 or 120 fps. */
const damp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * Math.min(dt, 0.1));

// ─── Opening timeline (seconds from first frame) ────────────────────────────
const INTRO = {
  duration: 3.6, // camera glide
  world: [0, 1.6] as const, // fog lifts, grid and glow fade in
  field: [0.5, 2.4] as const, // distant market rises
  planDelay: 1.0, // the first setup's history starts as the camera approaches
};

/** Shared opening clock: advances in real time, or fast-forwards once the visitor skips. */
function useIntro(state: React.RefObject<HeroState>) {
  const t = useRef(0);
  useFrame((_, dt) => {
    const s = state.current;
    if (s.reduced) {
      t.current = INTRO.duration;
      return;
    }
    const speed = s.skipIntro && t.current < INTRO.duration ? 4 : 1;
    t.current += Math.min(dt, 0.1) * speed;
  });
  return t;
}

// ─── Layout (scene units) ───────────────────────────────────────────────────
const STEP = 0.4;
const BODY_W = 0.27;
const HISTORY_X0 = -STEP * HISTORY_COUNT;
const ZONE_X0 = -0.22;
const ZONE_X1 = STEP * FORWARD_COUNT + 0.5;
const ZONE_D = 1.1;
/** The plan sits right of the copy, angled so the history recedes and the zones come forward. */
const PLAN_POS: [number, number, number] = [2.9, 0, 0];
const PLAN_YAW = -0.3;

/**
 * Scene colours for each page theme (MES palette). WebGL can't read the site's CSS variables, so the values are
 * repeated here; the scene swaps palettes live when the visitor switches between light and dark.
 */
export type ScenePalette = {
  mode: "light" | "dark";
  bg: string;
  floor: string;
  floorMetal: number;
  floorMirror: number;
  grid: string;
  gridGain: number;
  glow: [string, string, string, string];
  glowAdditive: boolean;
  ghost: { color: string; emissive: string; emissiveIntensity: number };
  up: string;
  down: string;
  wick: string;
  reward: string;
  risk: string;
  candleEmissive: number;
  zoneOpacity: number; // multiplier on the zones' base opacity
  lines: { target: string; stop: string; entry: string; hot: boolean };
  labels: Record<"target" | "entry" | "stop" | "hit-target" | "hit-stop", string>;
  labelFill: [string, string]; // normal, strong
  particles: { color: string; additive: boolean; opacity: number };
  ambient: number;
  hemi: [string, string, number];
  key: [string, number];
  fill: [string, number, string, number]; // green point light, blue point light
  post: boolean; // bloom + vignette + filmic tone mapping (dark only)
};

export const SCENE_PALETTES: Record<"light" | "dark", ScenePalette> = {
  dark: {
    mode: "dark",
    bg: "#0E1014",
    floor: "#0a0c10",
    floorMetal: 0.6,
    floorMirror: 0.6,
    grid: "#39E27A",
    gridGain: 0.5,
    glow: ["rgba(57,226,122,0.42)", "rgba(31,174,90,0.16)", "rgba(75,123,255,0.05)", "rgba(14,16,20,0)"],
    glowAdditive: true,
    ghost: { color: "#171a20", emissive: "#10291c", emissiveIntensity: 0.5 },
    up: "#2FBF78",
    down: "#F0565F",
    wick: "#9AA3AE",
    reward: "#39E27A",
    risk: "#F0565F",
    candleEmissive: 0.6,
    zoneOpacity: 1,
    lines: { target: "#39E27A", stop: "#F0565F", entry: "#FFFFFF", hot: true },
    labels: { target: "#86F0AE", entry: "#E7E9EC", stop: "#FF8E95", "hit-target": "#39E27A", "hit-stop": "#F0565F" },
    labelFill: ["rgba(14,16,20,0.55)", "rgba(14,16,20,0.82)"],
    particles: { color: "#86F0AE", additive: true, opacity: 0.5 },
    ambient: 0.3,
    hemi: ["#2a2f37", "#050607", 0.45],
    key: ["#F0F2F5", 1.3],
    fill: ["#39E27A", 40, "#4B7BFF", 8],
    post: true,
  },
  light: {
    mode: "light",
    bg: "#EEF0F3",
    floor: "#E4E7EB",
    floorMetal: 0.1,
    floorMirror: 0.35,
    grid: "#0D8A4F",
    gridGain: 0.15,
    glow: ["rgba(57,226,122,0.30)", "rgba(57,226,122,0.10)", "rgba(38,89,230,0.04)", "rgba(238,240,243,0)"],
    glowAdditive: false,
    ghost: { color: "#D3D8DF", emissive: "#000000", emissiveIntensity: 0 },
    up: "#0D8A4F",
    down: "#D1323C",
    wick: "#69717D",
    reward: "#39E27A",
    risk: "#D1323C",
    candleEmissive: 0.12,
    zoneOpacity: 2.4,
    lines: { target: "#0D8A4F", stop: "#D1323C", entry: "#15181C", hot: false },
    labels: { target: "#0A7A45", entry: "#15181C", stop: "#B4232D", "hit-target": "#0A7A45", "hit-stop": "#D1323C" },
    labelFill: ["rgba(255,255,255,0.85)", "rgba(255,255,255,0.94)"],
    particles: { color: "#0D8A4F", additive: false, opacity: 0.22 },
    ambient: 0.75,
    hemi: ["#ffffff", "#c9ced6", 0.7],
    key: ["#ffffff", 1.5],
    fill: ["#39E27A", 10, "#2659E6", 0],
    post: false,
  },
};

/** Dark mode pushes line colours above 1.0 so only they feed the bloom pass; light mode has no bloom. */
const lineColor = (hex: string, hot: boolean, k: number) => (hot ? new THREE.Color(hex).multiplyScalar(k) : new THREE.Color(hex));

// Reduced motion shows one finished plan: the first setup, target reached.
const STILL_TIME = T.outcome[1] + 0.05;

// ─── Floor: dark, lightly reflective, with a quiet grid ─────────────────────
const gridVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const gridFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uGain;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vWorld;
  float gridLine(vec2 p, float size, float width) {
    vec2 q = p / size;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    return 1.0 - min(min(g.x, g.y) / width, 1.0);
  }
  void main() {
    vec2 p = vWorld.xz;
    float minor = gridLine(p, 1.1, 1.0);
    float major = gridLine(p, 5.5, 1.4);
    float dist = length(p - vec2(1.5, -2.0));
    float fade = 1.0 - smoothstep(4.0, 44.0, dist);
    // A slow band of light travels toward the camera along the major lines.
    float band = abs(mod(p.y - uTime * 3.0, 40.0) - 20.0);
    float pulse = smoothstep(2.5, 0.0, band) * major;
    float a = clamp((minor * 0.07 + major * 0.26 + pulse * 0.35) * fade * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(uColor * (0.6 + major * uGain + pulse * uGain), a);
  }
`;

function Floor({ tier, intro, state, pal }: { tier: Tier; intro: React.RefObject<number>; state: React.RefObject<HeroState>; pal: ScenePalette }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(pal.grid) }, uGain: { value: tier === "high" ? pal.gridGain : pal.gridGain * 0.6 }, uOpacity: { value: 0 }, uTime: { value: 0 } }),
    [tier, pal],
  );
  useFrame((_, dt) => {
    if (!mat.current) return;
    mat.current.uniforms.uOpacity.value = smooth(INTRO.world[0] + 0.2, INTRO.world[1], intro.current);
    if (!state.current.reduced) mat.current.uniforms.uTime.value += Math.min(dt, 0.1);
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -10]}>
        <planeGeometry args={[200, 200]} />
        {tier === "high" ? (
          <MeshReflectorMaterial
            key={pal.mode}
            blur={[360, 80]}
            resolution={512}
            mixBlur={1}
            mixStrength={6}
            mixContrast={1.05}
            roughness={0.92}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color={pal.floor}
            metalness={pal.floorMetal}
            mirror={pal.floorMirror}
          />
        ) : (
          <meshStandardMaterial key={pal.mode} color={pal.floor} roughness={0.7} metalness={pal.floorMetal * 0.6} />
        )}
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, -10]} renderOrder={1}>
        <planeGeometry args={[200, 200, 1, 1]} />
        <shaderMaterial key={pal.mode} ref={mat} vertexShader={gridVertex} fragmentShader={gridFragment} uniforms={uniforms} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function HorizonGlow({ intro, pal }: { intro: React.RefObject<number>; pal: ScenePalette }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(320, 256, 8, 320, 256, 320);
    g.addColorStop(0, pal.glow[0]);
    g.addColorStop(0.35, pal.glow[1]);
    g.addColorStop(0.75, pal.glow[2]);
    g.addColorStop(1, pal.glow[3]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [pal]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(() => {
    if (mat.current) mat.current.opacity = smooth(INTRO.world[0], INTRO.world[1] + 0.6, intro.current);
  });
  return (
    <mesh position={[4, 8, -64]}>
      <planeGeometry args={[180, 48]} />
      <meshBasicMaterial
        key={pal.mode}
        ref={mat}
        map={texture}
        transparent
        opacity={0}
        depthWrite={false}
        blending={pal.glowAdditive ? THREE.AdditiveBlending : THREE.NormalBlending}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** The world emerges from dense fog during the opening. */
function Atmosphere({ intro }: { intro: React.RefObject<number> }) {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    const k = easeOutCubic((intro.current - INTRO.world[0]) / (INTRO.world[1] + 0.8));
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = 2 + k * 14;
      scene.fog.far = 14 + k * 56;
    }
  });
  return null;
}

// ─── Distant market field: faint candles that rise during the opening ───────
function GhostField({ tier, intro, pal }: { tier: Tier; intro: React.RefObject<number>; pal: ScenePalette }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = tier === "high" ? 140 : 60;
  const items = useMemo(() => {
    const rand = mulberry32(9);
    return Array.from({ length: count }, () => {
      const x = -46 + rand() * 92;
      const z = -72 + rand() * 44;
      const h = 0.3 + Math.pow(rand(), 2) * 2.6;
      const base = 0.1 + rand() * 1.4;
      return { x, z, h, base, yaw: rand() * 0.6 - 0.3, delay: rand() };
    });
  }, [count]);
  const scratch = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);
  const settled = useRef(false);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh || settled.current) return;
    const t = intro.current;
    const { m, q, p, s, up } = scratch;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const start = INTRO.field[0] + it.delay * (INTRO.field[1] - INTRO.field[0] - 0.8);
      const g = easeOutCubic((t - start) / 0.8);
      const h = Math.max(it.h * g, 0.0001);
      q.setFromAxisAngle(up, it.yaw);
      m.compose(p.set(it.x, it.base * g + h / 2, it.z), q, s.set(g > 0 ? 0.32 : 0, h, g > 0 ? 0.32 : 0));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (t > INTRO.field[1] + 0.2) settled.current = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial key={pal.mode} color={pal.ghost.color} emissive={pal.ghost.emissive} emissiveIntensity={pal.ghost.emissiveIntensity} roughness={0.5} metalness={pal.mode === "dark" ? 0.4 : 0.05} />
    </instancedMesh>
  );
}

// ─── The plan: candles, entry line, reward and risk zones, labels ───────────
type LabelKind = "target" | "entry" | "stop" | "hit-target" | "hit-stop";
const LABELS: Record<LabelKind, { text: string; strong?: boolean }> = {
  target: { text: "TARGET · 2R" },
  entry: { text: "ENTRY" },
  stop: { text: "STOP-LOSS · 1R" },
  "hit-target": { text: "TARGET REACHED  +2R", strong: true },
  "hit-stop": { text: "STOPPED OUT  −1R", strong: true },
};

function fontStack() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono").trim();
  return `${v ? v + ", " : ""}ui-monospace, SFMono-Regular, Menlo, monospace`;
}

function labelTexture(kind: LabelKind, pal: ScenePalette) {
  const { text, strong } = LABELS[kind];
  const color = pal.labels[kind];
  const dpr = 2;
  const fontPx = 26;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  ctx.font = `${strong ? 600 : 500} ${fontPx}px ${fontStack()}`;
  const w = Math.ceil(ctx.measureText(text).width + 44);
  const h = 50;
  c.width = w * dpr;
  c.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = strong ? pal.labelFill[1] : pal.labelFill[0];
  ctx.strokeStyle = color + (strong ? "cc" : "55");
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, 10);
  ctx.fill();
  ctx.stroke();
  ctx.font = `${strong ? 600 : 500} ${fontPx}px ${fontStack()}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 22, h / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / h };
}

function useLabels(pal: ScenePalette) {
  const [labels, setLabels] = useState<Record<LabelKind, { texture: THREE.CanvasTexture; aspect: number }> | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let disposed = false;
    let made: Record<LabelKind, { texture: THREE.CanvasTexture; aspect: number }> | null = null;
    const make = () => {
      if (disposed) return;
      made = Object.fromEntries((Object.keys(LABELS) as LabelKind[]).map((k) => [k, labelTexture(k, pal)])) as typeof made;
      setLabels(made);
      invalidate();
    };
    if (document.fonts?.ready) document.fonts.ready.then(make);
    else make();
    return () => {
      disposed = true;
      if (made) Object.values(made).forEach((l) => l.texture.dispose());
    };
  }, [invalidate, pal]);
  return labels;
}

function Label({ kind, labels, refOut }: { kind: LabelKind; labels: NonNullable<ReturnType<typeof useLabels>>; refOut: (m: THREE.MeshBasicMaterial | null) => void }) {
  const l = labels[kind];
  const height = LABELS[kind].strong ? 0.42 : 0.34;
  return (
    <mesh>
      <planeGeometry args={[height * l.aspect, height]} />
      <meshBasicMaterial ref={refOut} map={l.texture} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Plan({ state, tier, intro, pal }: { state: React.RefObject<HeroState>; tier: Tier; intro: React.RefObject<number>; pal: ScenePalette }) {
  const setups = useMemo<TradeSetup[]>(() => buildSetups(), []);
  const labels = useLabels(pal);
  const MAX = HISTORY_COUNT + FORWARD_COUNT;

  const upRef = useRef<THREE.InstancedMesh>(null);
  const downRef = useRef<THREE.InstancedMesh>(null);
  const wickRef = useRef<THREE.InstancedMesh>(null);
  const reward = useRef<THREE.Mesh>(null);
  const risk = useRef<THREE.Mesh>(null);
  const rewardMat = useRef<THREE.MeshStandardMaterial>(null);
  const riskMat = useRef<THREE.MeshStandardMaterial>(null);
  const entryLine = useRef<THREE.Mesh>(null);
  const targetLine = useRef<THREE.Mesh>(null);
  const stopLine = useRef<THREE.Mesh>(null);
  const targetLineMat = useRef<THREE.MeshBasicMaterial>(null);
  const stopLineMat = useRef<THREE.MeshBasicMaterial>(null);
  const entryLineMat = useRef<THREE.MeshBasicMaterial>(null);
  const labelMats = useRef<Partial<Record<LabelKind, THREE.MeshBasicMaterial | null>>>({});
  const labelGroups = useRef<Partial<Record<LabelKind, THREE.Group | null>>>({});

  const scratch = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3() }), []);
  const lineColors = useMemo(
    () => ({
      target: lineColor(pal.lines.target, pal.lines.hot, tier === "high" ? 2.2 : 1.4),
      stop: lineColor(pal.lines.stop, pal.lines.hot, tier === "high" ? 1.9 : 1.3),
      entry: lineColor(pal.lines.entry, pal.lines.hot, tier === "high" ? 1.4 : 1),
    }),
    [tier, pal],
  );

  useFrame(() => {
    const s = state.current;
    const time = s.reduced ? STILL_TIME : intro.current - INTRO.planDelay;
    const { m, q, p, s: sc } = scratch;
    if (time < 0) {
      // Before the plan starts: keep everything collapsed.
      m.makeScale(0, 0, 0);
      for (const ref of [upRef, downRef, wickRef]) {
        const mesh = ref.current;
        if (!mesh) continue;
        for (let k = 0; k < MAX; k++) mesh.setMatrixAt(k, m);
        mesh.instanceMatrix.needsUpdate = true;
      }
      return;
    }
    const cycleIndex = Math.floor(time / CYCLE);
    const t = time - cycleIndex * CYCLE;
    const setup = setups[((cycleIndex % setups.length) + setups.length) % setups.length];
    const ph = phaseAt(t);
    s.phase = ph.phase;
    s.phaseProgress = ph.progress;

    // Exit: everything settles down and out together, smoothly.
    const out = smooth(T.fadeOut[0], T.fadeOut[1], t);
    const fadeOut = 1 - out;
    q.identity();

    // Candles grow upward from slightly lower, with a soft ease and no overshoot.
    let ui = 0;
    let di = 0;
    const all = [...setup.history, ...setup.forward];
    for (let i = 0; i < all.length; i++) {
      const c = all[i];
      const isHistory = i < HISTORY_COUNT;
      const start = isHistory ? T.historyStart + i * T.historyStagger : T.forwardStart + (i - HISTORY_COUNT) * T.forwardStagger;
      const g = easeOutCubic((t - start) / T.rise) * (1 - easeInOutCubic(out));
      const lift = (1 - g) * 0.35;
      const x = isHistory ? HISTORY_X0 + i * STEP : (i - HISTORY_COUNT + 1) * STEP;
      const top = Math.max(c.o, c.c);
      const bottom = Math.min(c.o, c.c);
      const mid = (top + bottom) / 2;
      const bodyH = Math.max(top - bottom, 0.06);
      const w = g > 0.001 ? BODY_W * (0.6 + 0.4 * g) : 0;
      p.set(x, mid - lift, 0);
      sc.set(w, Math.max(bodyH * g, 0.0001), w);
      m.compose(p, q, sc);
      if (c.c >= c.o) upRef.current?.setMatrixAt(ui++, m);
      else downRef.current?.setMatrixAt(di++, m);
      p.set(x, (c.h + c.l) / 2 - lift, 0);
      sc.set(g > 0.001 ? 0.035 : 0, Math.max((c.h - c.l) * g, 0.0001), g > 0.001 ? 0.035 : 0);
      m.compose(p, q, sc);
      wickRef.current?.setMatrixAt(i, m);
    }
    sc.set(0, 0, 0);
    m.compose(p.set(0, -10, 0), q, sc);
    for (let k = ui; k < MAX; k++) upRef.current?.setMatrixAt(k, m);
    for (let k = di; k < MAX; k++) downRef.current?.setMatrixAt(k, m);
    for (const ref of [upRef, downRef, wickRef]) if (ref.current) ref.current.instanceMatrix.needsUpdate = true;

    // Entry line draws left → right, then the zones extrude from it
    const draw = easeInOutCubic((t - T.entryLine[0]) / (T.entryLine[1] - T.entryLine[0])) * fadeOut;
    const zone = easeInOutCubic((t - T.zones[0]) / (T.zones[1] - T.zones[0])) * fadeOut;
    const width = ZONE_X1 - ZONE_X0;
    const rewardH = setup.target - setup.entry;
    const riskH = setup.entry - setup.stop;
    if (entryLine.current) {
      entryLine.current.scale.set(Math.max(draw, 0.0001) * width, 1, 1);
      entryLine.current.position.set(ZONE_X0 + (draw * width) / 2, setup.entry, 0);
    }
    if (reward.current) {
      reward.current.scale.set(width, Math.max(zone, 0.0001) * rewardH, ZONE_D);
      reward.current.position.set(ZONE_X0 + width / 2, setup.entry + (zone * rewardH) / 2, 0);
    }
    if (risk.current) {
      risk.current.scale.set(width, Math.max(zone, 0.0001) * riskH, ZONE_D);
      risk.current.position.set(ZONE_X0 + width / 2, setup.entry - (zone * riskH) / 2, 0);
    }
    if (targetLine.current) {
      targetLine.current.scale.set(Math.max(zone, 0.0001) * width, 1, 1);
      targetLine.current.position.set(ZONE_X0 + (zone * width) / 2, setup.entry + zone * rewardH, 0);
    }
    if (stopLine.current) {
      stopLine.current.scale.set(Math.max(zone, 0.0001) * width, 1, 1);
      stopLine.current.position.set(ZONE_X0 + (zone * width) / 2, setup.entry - zone * riskH, 0);
    }

    // Outcome: one smooth swell of light on the exit that was reached, then a gentle settle.
    const hit = smooth(T.outcome[0], T.outcome[0] + 0.45, t) * fadeOut;
    const swell = smooth(T.outcome[0], T.outcome[0] + 0.45, t) * (1 - 0.55 * smooth(T.outcome[0] + 0.45, T.outcome[1] + 0.2, t)) * fadeOut;
    const isTarget = setup.outcome === "target";
    const zoneIn = Math.min(1, zone * 1.4);
    if (rewardMat.current) {
      rewardMat.current.opacity = (0.055 + (isTarget ? 0.13 * swell : -0.025 * hit)) * zoneIn * pal.zoneOpacity;
      rewardMat.current.emissiveIntensity = 0.2 + (isTarget ? 0.9 * swell : 0);
    }
    if (riskMat.current) {
      riskMat.current.opacity = (0.06 + (!isTarget ? 0.15 * swell : -0.025 * hit)) * zoneIn * pal.zoneOpacity;
      riskMat.current.emissiveIntensity = 0.2 + (!isTarget ? 1.0 * swell : 0);
    }
    if (targetLineMat.current) targetLineMat.current.color.copy(lineColors.target).multiplyScalar(isTarget ? 1 + swell * 0.9 : 1 - hit * 0.45);
    if (stopLineMat.current) stopLineMat.current.color.copy(lineColors.stop).multiplyScalar(!isTarget ? 1 + swell * 0.9 : 1 - hit * 0.45);
    if (entryLineMat.current) entryLineMat.current.color.copy(lineColors.entry).multiplyScalar(1 - hit * 0.35);

    // Labels sit just past the right edge of the plan
    const lx = ZONE_X1 + 0.25;
    const labelIn = smooth(T.labels[0], T.labels[1], t) * fadeOut * fadeOut;
    const hitLabel = smooth(T.outcome[0] + 0.15, T.outcome[0] + 0.6, t) * fadeOut * fadeOut;
    const place: Record<LabelKind, [number, number, number]> = {
      target: [lx, setup.target, 0],
      entry: [lx, setup.entry, 0],
      stop: [lx, setup.stop, 0],
      "hit-target": [lx - 0.15, setup.target + 0.62 - (1 - hitLabel) * 0.15, 0],
      "hit-stop": [lx - 0.15, setup.stop - 0.62 + (1 - hitLabel) * 0.15, 0],
    };
    const opacity: Record<LabelKind, number> = {
      target: labelIn * (isTarget ? 1 : 1 - hit * 0.5),
      entry: labelIn * (1 - hit * 0.4),
      stop: labelIn * (!isTarget ? 1 : 1 - hit * 0.5),
      "hit-target": isTarget ? hitLabel : 0,
      "hit-stop": !isTarget ? hitLabel : 0,
    };
    for (const k of Object.keys(place) as LabelKind[]) {
      const g = labelGroups.current[k];
      if (g) g.position.set(...place[k]);
      const mat = labelMats.current[k];
      if (mat) mat.opacity = opacity[k];
    }
  });

  const upMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: pal.up,
        emissive: pal.up,
        emissiveIntensity: pal.candleEmissive * (tier === "high" ? 1.5 : 1),
        roughness: 0.3,
        metalness: pal.mode === "dark" ? 0.25 : 0.05,
      }),
    [tier, pal],
  );
  const downMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: pal.down, emissive: pal.down, emissiveIntensity: pal.candleEmissive * 0.75, roughness: 0.35, metalness: pal.mode === "dark" ? 0.4 : 0.05 }),
    [pal],
  );
  const wickMat = useMemo(() => new THREE.MeshBasicMaterial({ color: pal.wick }), [pal]);
  useEffect(() => () => [upMat, downMat, wickMat].forEach((mat) => mat.dispose()), [upMat, downMat, wickMat]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const lineGeom = useMemo(() => new THREE.BoxGeometry(1, 0.03, 0.03), []);

  return (
    <group position={PLAN_POS} rotation-y={PLAN_YAW}>
      <instancedMesh ref={upRef} args={[box, upMat, MAX]} frustumCulled={false} />
      <instancedMesh ref={downRef} args={[box, downMat, MAX]} frustumCulled={false} />
      <instancedMesh ref={wickRef} args={[box, wickMat, MAX]} frustumCulled={false} />

      <mesh ref={reward} geometry={box} renderOrder={2}>
        <meshStandardMaterial ref={rewardMat} color={pal.reward} emissive={pal.reward} emissiveIntensity={0.2} transparent opacity={0} depthWrite={false} roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh ref={risk} geometry={box} renderOrder={2}>
        <meshStandardMaterial ref={riskMat} color={pal.risk} emissive={pal.risk} emissiveIntensity={0.2} transparent opacity={0} depthWrite={false} roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh ref={targetLine} geometry={lineGeom}>
        <meshBasicMaterial ref={targetLineMat} toneMapped={false} />
      </mesh>
      <mesh ref={entryLine} geometry={lineGeom}>
        <meshBasicMaterial ref={entryLineMat} toneMapped={false} />
      </mesh>
      <mesh ref={stopLine} geometry={lineGeom}>
        <meshBasicMaterial ref={stopLineMat} toneMapped={false} />
      </mesh>

      {labels &&
        (Object.keys(LABELS) as LabelKind[]).map((k) => (
          <group key={k} ref={(g) => void (labelGroups.current[k] = g)}>
            <Billboard>
              <group position={[(LABELS[k].strong ? 0.42 : 0.34) * labels[k].aspect * 0.5, 0, 0]}>
                <Label kind={k} labels={labels} refOut={(mat) => void (labelMats.current[k] = mat)} />
              </group>
            </Billboard>
          </group>
        ))}
    </group>
  );
}

// ─── Particles: slow drift ──────────────────────────────────────────────────
function Particles({ state, tier, intro, pal }: { state: React.RefObject<HeroState>; tier: Tier; intro: React.RefObject<number>; pal: ScenePalette }) {
  const ref = useRef<THREE.Points>(null);
  const mat = useRef<THREE.PointsMaterial>(null);
  const { geometry, sprite } = useMemo(() => {
    const count = tier === "high" ? 600 : 220;
    const rand = mulberry32(5);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -36 + rand() * 72;
      pos[i * 3 + 1] = 0.3 + rand() * 13;
      pos[i * 3 + 2] = -50 + rand() * 58;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.4)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return { geometry, sprite: new THREE.CanvasTexture(c) };
  }, [tier]);
  useFrame(({ clock }, dt) => {
    if (mat.current) mat.current.opacity = pal.particles.opacity * smooth(0.6, 2.2, intro.current);
    if (ref.current && !state.current.reduced) {
      ref.current.rotation.y += Math.min(dt, 0.1) * 0.005;
      ref.current.position.y = Math.sin(clock.elapsedTime * 0.15) * 0.35;
    }
  });
  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        key={pal.mode}
        ref={mat}
        map={sprite}
        size={0.13}
        sizeAttenuation
        color={pal.particles.color}
        transparent
        opacity={0}
        depthWrite={false}
        blending={pal.particles.additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        toneMapped={false}
      />
    </points>
  );
}

// ─── Camera ─────────────────────────────────────────────────────────────────
// Desktop: establishing shot → settled three-quarter view → (scroll) closer orbit around the plan.
const SHOT = { pos: new THREE.Vector3(-1.2, 5.3, 20.2), look: new THREE.Vector3(0.1, 3.3, 0), fov: 36 };
const ORBIT = { pos: new THREE.Vector3(3.6, 4.5, 17.4), look: new THREE.Vector3(5.6, 3.2, 0) };
/** Phones: the hero is taller than the screen and keeps a band at the top for the plan. */
const PORTRAIT_SHOT = { pos: new THREE.Vector3(4.3, 4.2, 40), look: new THREE.Vector3(4.3, -5.2, 0), fov: 50 };
/** Where the opening glide starts, relative to the settled shot: higher, further back, swung left. */
const INTRO_OFFSET = { pos: new THREE.Vector3(-9, 7.5, 16), look: new THREE.Vector3(-3, 2.2, -6) };

function CameraRig({ state, intro }: { state: React.RefObject<HeroState>; intro: React.RefObject<number> }) {
  const { camera, size } = useThree();
  const v = useMemo(
    () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fwd: new THREE.Vector3(), curPos: new THREE.Vector3(), curLook: new THREE.Vector3(), started: false, px: 0, py: 0, orbit: 0 }),
    [],
  );
  useFrame(({ clock }, dt) => {
    const s = state.current;
    const portrait = smooth(1.15, 0.55, size.width / size.height);

    // Scroll orbit (desktop only), damped so wheel steps become one continuous move.
    v.orbit += (s.orbit - v.orbit) * (s.reduced ? 1 : damp(5, dt));
    const o = easeInOutCubic(v.orbit) * (1 - portrait);

    v.pos.lerpVectors(SHOT.pos, PORTRAIT_SHOT.pos, portrait).lerp(ORBIT.pos, o);
    v.look.lerpVectors(SHOT.look, PORTRAIT_SHOT.look, portrait).lerp(ORBIT.look, o);
    const fov = SHOT.fov + (PORTRAIT_SHOT.fov - SHOT.fov) * portrait;
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    if (!s.reduced) {
      // Opening glide
      const g = 1 - easeInOutCubic(intro.current / INTRO.duration);
      v.pos.addScaledVector(INTRO_OFFSET.pos, g);
      v.look.addScaledVector(INTRO_OFFSET.look, g);
      // Idle drift and pointer parallax
      const time = clock.elapsedTime;
      v.pos.x += Math.sin(time * 0.11) * 0.5;
      v.pos.y += Math.sin(time * 0.17) * 0.18;
      v.px += (s.px - v.px) * damp(2.5, dt);
      v.py += (s.py - v.py) * damp(2.5, dt);
      v.pos.x += v.px * 1.2;
      v.pos.y += -v.py * 0.6;
    }

    // Leaving the hero: push in and dip toward the plan
    v.fwd.subVectors(v.look, v.pos).normalize();
    v.pos.addScaledVector(v.fwd, s.scroll * 6);
    v.pos.y -= s.scroll * 0.8;

    // Final smoothing: the camera eases toward its target every frame, at any frame rate.
    if (!v.started || s.reduced) {
      v.curPos.copy(v.pos);
      v.curLook.copy(v.look);
      v.started = true;
    } else {
      const k = damp(6, dt);
      v.curPos.lerp(v.pos, k);
      v.curLook.lerp(v.look, k);
    }
    camera.position.copy(v.curPos);
    camera.lookAt(v.curLook);
  });
  return null;
}

/** Reduced motion renders on demand; re-render on scroll/resize so the composition still follows. */
function DemandDriver({ enabled }: { enabled: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!enabled) return;
    const on = () => invalidate();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    const id = window.setInterval(on, 400);
    const stop = window.setTimeout(() => window.clearInterval(id), 3000);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [enabled, invalidate]);
  return null;
}

/** Light mode renders the palette's exact colours (no filmic tone mapping), so the scene meets the page seamlessly. */
function ToneMappingForTheme({ pal }: { pal: ScenePalette }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    gl.setClearColor(pal.bg);
    invalidate();
    if (pal.mode !== "light") return;
    const prev = gl.toneMapping;
    gl.toneMapping = THREE.NoToneMapping;
    return () => {
      gl.toneMapping = prev;
    };
  }, [gl, pal, invalidate]);
  return null;
}

function World({ state, tier, reduced, active, pal }: { state: React.RefObject<HeroState>; tier: Tier; reduced: boolean; active: boolean; pal: ScenePalette }) {
  const intro = useIntro(state);
  return (
    <>
      <ToneMappingForTheme pal={pal} />
      <Atmosphere intro={intro} />
      <HorizonGlow intro={intro} pal={pal} />
      <Floor tier={tier} intro={intro} state={state} pal={pal} />
      <GhostField tier={tier} intro={intro} pal={pal} />
      <Plan state={state} tier={tier} intro={intro} pal={pal} />
      <Particles state={state} tier={tier} intro={intro} pal={pal} />
      <CameraRig state={state} intro={intro} />
      <DemandDriver enabled={reduced && active} />
    </>
  );
}

export default function TradePlanScene({
  state,
  tier,
  reduced,
  active,
  theme = "dark",
  onReady,
}: {
  state: React.RefObject<HeroState>;
  tier: Tier;
  reduced: boolean;
  active: boolean;
  theme?: "light" | "dark";
  onReady?: () => void;
}) {
  const pal = SCENE_PALETTES[theme];
  const maxDpr = tier === "high" ? 1.75 : 1.25;
  const [dpr, setDpr] = useState(maxDpr);
  const post = tier === "high" && pal.post;
  return (
    <Canvas
      dpr={dpr}
      frameloop={!active ? "never" : reduced ? "demand" : "always"}
      gl={{ antialias: !post, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: SHOT.fov, near: 0.1, far: 160, position: SHOT.pos.clone().add(INTRO_OFFSET.pos).toArray() as [number, number, number] }}
      onCreated={({ gl }) => {
        gl.setClearColor(pal.bg);
        onReady?.();
      }}
      aria-hidden
    >
      <color key={`bg-${pal.mode}`} attach="background" args={[pal.bg]} />
      <fog key={`fog-${pal.mode}`} attach="fog" args={[pal.bg, 2, 14]} />
      {/* Browsers in battery-saver mode cap animation at 30 fps; only step down quality below ~24 fps. */}
      <PerformanceMonitor bounds={() => [24, 55]} onDecline={() => setDpr(1)} onIncline={() => setDpr(maxDpr)} flipflops={3} onFallback={() => setDpr(1)} />

      <ambientLight intensity={pal.ambient} />
      <hemisphereLight key={`hemi-${pal.mode}`} args={pal.hemi} />
      <directionalLight position={[8, 14, 10]} intensity={pal.key[1]} color={pal.key[0]} />
      <pointLight position={[3, 7, 4]} intensity={pal.fill[1]} distance={26} decay={1.6} color={pal.fill[0]} />
      <pointLight position={[-9, 3, -8]} intensity={pal.fill[3]} distance={24} decay={1.6} color={pal.fill[2]} />

      <World state={state} tier={tier} reduced={reduced} active={active} pal={pal} />

      {post && (
        <EffectComposer multisampling={2}>
          <Bloom mipmapBlur intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.15} radius={0.6} />
          <Vignette offset={0.3} darkness={0.6} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

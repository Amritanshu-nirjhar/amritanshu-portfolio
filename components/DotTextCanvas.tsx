"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Vector2, type BufferAttribute, type BufferGeometry, type ShaderMaterial } from "three";

const COUNT = 24000; // dots

const vertex = /* glsl */ `
  uniform vec2 uSize;   // canvas size in CSS px
  uniform float uMix;   // 0: dots drifting loose, 1: all landed in the letters
  uniform float uTime;
  uniform float uDot;   // dot diameter in device px
  uniform float uWobble; // how far landed dots shimmer, in CSS px
  uniform vec2 uMouse;  // pointer, in CSS px from the canvas's top-left
  uniform float uReach; // how close the pointer has to be to push a dot
  attribute vec3 aSeed; // per-dot random numbers
  varying float vAlpha;

  void main() {
    // position.xy is this dot's landing spot inside the text, in CSS px from the canvas's top-left.
    vec2 loose = (aSeed.xy * 1.4 - 0.2) * uSize + 8.0 * vec2(sin(uTime + aSeed.z * 40.0), cos(uTime * 0.8 + aSeed.x * 40.0));
    // Each dot sets off at its own moment; all have landed by uMix = 1.
    float t = smoothstep(0.0, 1.0, clamp(uMix * 1.6 - aSeed.z * 0.6, 0.0, 1.0));
    vec2 p = mix(loose, position.xy, t);
    float a = aSeed.x * 6.2831 + uTime * 0.5;
    p += vec2(cos(a), sin(a)) * 70.0 * sin(t * 3.14159); // swirl in flight
    p += uWobble * t * vec2(sin(uTime * 1.7 + aSeed.y * 60.0), cos(uTime * 1.3 + aSeed.z * 60.0)); // landed dots keep shimmering
    // Landed dots scatter away from the pointer and settle back when it leaves.
    vec2 away = p - uMouse;
    p += normalize(away + 0.0001) * uReach * 0.5 * t * smoothstep(uReach, 0.0, length(away)) * (0.4 + aSeed.y);
    vAlpha = smoothstep(0.0, 0.4, t);
    gl_PointSize = uDot;
    gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(0.776, 0.957, 0.196, vAlpha); // lime accent
  }
`;

// Repeatable pseudo-random number in 0..1.
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// Gives every dot a landing spot inside the letters of `el`, in CSS px from the top-left of `origin`.
// Returns the text's font size in CSS px, or 0 if there was nothing to draw.
function spell(el: HTMLElement, origin: DOMRect, spots: Float32Array) {
  const box = el.getBoundingClientRect();
  if (!box.width) return 0;
  const cs = getComputedStyle(el);
  const k = Math.min(3, 1200 / box.width); // draw at about 1200px wide: sharper than the screen on phones, capped on big displays
  const cv = document.createElement("canvas");
  const w = (cv.width = Math.ceil(box.width * k)), h = (cv.height = Math.ceil(box.height * k));
  const ctx = cv.getContext("2d")!;
  ctx.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(el.textContent ?? "", w / 2, h / 2);
  const d = ctx.getImageData(0, 0, w, h).data;
  const lit: number[] = [];
  for (let s = 3; s < d.length; s += 4) if (d[s] > 128) lit.push((s - 3) / 4);
  if (!lit.length) return 0;
  // Shuffle, then deal the dots out one pixel at a time: every part of every letter gets the same share, so no clumps or holes.
  for (let i = lit.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lit[i], lit[j]] = [lit[j], lit[i]];
  }
  const x0 = box.left - origin.left, y0 = box.top - origin.top;
  for (let n = 0; n < COUNT; n++) {
    const at = lit[n % lit.length];
    spots[n * 3] = x0 + ((at % w) + Math.random()) / k;
    spots[n * 3 + 1] = y0 + (Math.floor(at / w) + Math.random()) / k;
  }
  return parseFloat(cs.fontSize);
}

function Cloud({ host, on }: { host: RefObject<HTMLDivElement | null>; on: boolean }) {
  const mat = useRef<ShaderMaterial>(null);
  const geo = useRef<BufferGeometry>(null);
  const mix = useRef(0);
  const font = useRef(60); // the text's font size: dot size, shimmer and pointer reach all scale with it
  const mouse = useRef(new Vector2(-9999, -9999));
  const size = useThree((s) => s.size);

  const [spots, seeds, uniforms] = useMemo(() => {
    const seed = new Float32Array(COUNT * 3);
    for (let i = 0; i < seed.length; i++) seed[i] = rnd(i);
    const uniforms = {
      uSize: { value: new Vector2(1, 1) }, uMix: { value: 0 }, uTime: { value: 0 }, uDot: { value: 2 },
      uWobble: { value: 0.4 }, uMouse: { value: new Vector2(-9999, -9999) }, uReach: { value: 80 },
    };
    return [new Float32Array(COUNT * 3), seed, uniforms];
  }, []);

  // Work out where the letters are whenever the canvas changes size, and again once the web font has loaded.
  useEffect(() => {
    const box = host.current;
    const el = box?.parentElement?.querySelector<HTMLElement>("[data-dots]");
    if (!box || !el) return;
    let live = true;
    const draw = () => {
      if (!live || !geo.current) return;
      const spot = geo.current.attributes.position as BufferAttribute;
      const size = spell(el, box.getBoundingClientRect(), spot.array as Float32Array);
      if (!size) return;
      spot.needsUpdate = true;
      font.current = size;
      // The dots are the letters now; the real ones stay in place for clicks and screen readers.
      el.style.color = "transparent";
    };
    draw();
    document.fonts.ready.then(draw);
    // Mouse only: a finger would leave the dots pushed aside wherever it last touched.
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = box.getBoundingClientRect();
      mouse.current.set(e.clientX - r.left, e.clientY - r.top);
    };
    window.addEventListener("pointermove", move);
    return () => {
      live = false;
      window.removeEventListener("pointermove", move);
      el.style.removeProperty("color");
    };
  }, [host, size.width, size.height]);

  useFrame((state, delta) => {
    const u = mat.current!.uniforms;
    const dt = Math.min(delta, 0.05);
    // Gather over 1.8s, let go in 0.7s. It runs on time, not scroll position, so it always finishes.
    mix.current = Math.min(1, Math.max(0, mix.current + (on ? dt / 1.8 : -dt / 0.7)));
    u.uMix.value = mix.current;
    u.uTime.value += dt;
    const dot = Math.min(2.6, Math.max(0.7, font.current * 0.035));
    u.uDot.value = dot * state.gl.getPixelRatio();
    u.uWobble.value = dot * 0.2;
    u.uReach.value = Math.max(36, font.current * 1.3);
    u.uMouse.value.lerp(mouse.current, 1 - Math.exp(-dt * 10));
    u.uSize.value.set(state.size.width, state.size.height);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[spots, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 3]} />
      </bufferGeometry>
      <shaderMaterial ref={mat} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthTest={false} depthWrite={false} />
    </points>
  );
}

// Covers its parent section and spells that section's [data-dots] text out of dots when the text scrolls into view.
export default function DotTextCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false); // section on screen: keep drawing
  const [on, setOn] = useState(false); // text on screen: gather the dots
  // Client-only component (ssr: false), so matchMedia is safe here.
  const [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const box = host.current;
    const el = box?.parentElement?.querySelector("[data-dots]");
    if (!box || !el) return;
    const section = new IntersectionObserver(([e]) => setNear(e.isIntersecting));
    // "On screen" means most of the text is above the bottom 12% of the window.
    const text = new IntersectionObserver(([e]) => setOn(e.intersectionRatio >= 0.6), { threshold: 0.6, rootMargin: "0px 0px -12% 0px" });
    section.observe(box);
    text.observe(el);
    return () => {
      section.disconnect();
      text.disconnect();
    };
  }, []);

  if (still) return null;
  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-10" aria-hidden>
      {/* R3F makes its canvas take pointer events by default; left on, it swallows every click in the section. */}
      <Canvas dpr={[1, 2]} frameloop={near ? "always" : "never"} gl={{ antialias: false, alpha: true }} style={{ pointerEvents: "none" }}>
        <Cloud host={host} on={on} />
      </Canvas>
    </div>
  );
}

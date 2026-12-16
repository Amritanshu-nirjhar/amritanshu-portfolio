"use client";

import { useEffect, useRef, useState } from "react";

// Liquid-glass tab bar (adapted from the Flow Tab Bar spec): the active tab is a bead of glass that hangs from the
// bar, sinks and travels under it as a wave when the section changes, and resurfaces with the next tab's light.
// Everything is in "stage px" (the spec's 1080 artboard); the canvas shows the crop X0..X0+CW, Y0..Y0+CH of it.

const TABS = [
  { name: "Home", id: "top" },
  { name: "About", id: "about" },
  { name: "Work", id: "work" },
  { name: "Wins", id: "wins" },
  { name: "Contact", id: "contact" },
];
const XS = [240, 390, 540, 690, 840];
const BY = 600;
const X0 = 96, Y0 = 520, CW = 888, CH = 280;
const ACC: [number, number, number][] = [
  [0.55, 0.4, 1],
  [0.2, 0.75, 1],
  [1, 0.62, 0.2],
  [1, 0.32, 0.6],
  [0.3, 1, 0.7],
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eOut = (u: number) => 1 - Math.pow(1 - clamp(u), 5);
const eIO = (u: number) => {
  u = clamp(u);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
const moveLength = (n: number) => (n <= 1 ? 0.7 : n <= 3 ? 0.9 : 1.0);

type Move = { ts: number; a: number; b: number; d: number };

// The spec's state(): where the bead is, how far it hangs, its stretch, light, ripple, sweep and icon redraw.
function state(t: number, moves: Move[]) {
  let x = XS[0], rise = 1, sx = 1, acc = ACC[0], tap: [number, number] = [0, -1], sw = 0, cur = 0, draw = 1;
  for (const { ts, a, b, d } of moves) {
    if (t < ts) break;
    const u = eIO((t - ts) / d), k = clamp((t - ts) / d);
    x = lerp(XS[a], XS[b], u);
    const dive = Math.sin(Math.PI * Math.min(1, k * 1.08));
    rise = 1 - 0.9 * Math.pow(dive, 0.7);
    if (k >= 1) rise = 1 + 0.06 * Math.exp(-(t - ts - d) * 9) * Math.sin((t - ts - d) * 22);
    sx = 1 + 0.55 * Math.sin(Math.PI * k) * (Math.abs(b - a) > 1 ? 1.25 : 1);
    acc = ACC[a].map((v, i) => lerp(v, ACC[b][i], u)) as [number, number, number];
    tap = [XS[b], t - ts];
    sw = clamp((t - ts - d * 0.9) / 0.9);
    cur = b;
    draw = k < 0.5 ? 1 - eIO((k - 0.25) / 0.25) : eOut((t - ts - d * 0.5) / 0.6);
  }
  return { x, rise, sx, acc, tap, sw, cur, draw };
}

const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

// The spec's shader, with the bead hanging below the bar (bead() y = 628 + 46 rise), a stage-crop mapping instead of
// the full-window one, and a transparent page: outside the glass only its shadow and the light's glow are drawn.
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uDpr,uT,uK;uniform vec3 uB,uAcc,uTap;uniform float uSw;
out vec4 o;
const float TAU=6.2831853;
float sq(float x){return x*x;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 bead(){return vec2(uB.x,628.+uB.y*46.);}
float shape(vec2 p){
 float bar=sdBox(p-vec2(540.,600.),vec2(404.,62.),46.);
 vec2 q=p-bead();float sx=uB.z;q.x/=sx;q.y*=mix(1.,sx,.35);
 float bd=(length(q)-46.)*min(1.,1./mix(1.,sx,.35));
 return smin(bar,bd,38.);}
vec3 bg(vec2 p){
 float ph=TAU*uT/8.;
 vec3 c=vec3(.012,.012,.018);
 vec2 u=p/1080.;
 float n=fbm(u*2.2+vec2(cos(ph),sin(ph))*.18);
 c+=vec3(.05,.06,.11)*smoothstep(.35,.85,n)*.7;
 vec2 d=p-vec2(uB.x,650.);
 c+=uAcc*exp(-dot(d*vec2(1.,1.5),d*vec2(1.,1.5))/(2.*230.*230.))*.42;
 vec2 d2=p-vec2(1080.-uB.x,430.);
 c+=uAcc.zxy*exp(-dot(d2,d2)/(2.*300.*300.))*.1;
 return c;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr/uK+vec2(${X0}.,${Y0}.);
 float d=shape(p);float e=1.5;
 vec2 g=vec2(shape(p+vec2(e,0.))-d,shape(p+vec2(0.,e))-d)/e;
 float inM=smoothstep(.8,-.8,d);
 float sh=.45*exp(-max(d,0.)/22.)*(1.-inM);
 vec2 gd=p-vec2(uB.x,700.);
 vec3 glow=1.-exp(-uAcc*exp(-dot(gd,gd)/(2.*48.*48.))*.5*clamp(uB.y,0.,1.)*1.25);
 vec3 glass=vec3(0.);
 if(inM>0.){
  float edge=exp(d/15.);
  vec2 off=-g*edge*46.;
  vec3 fr=vec3(0.);
  for(int i=0;i<4;i++){float an=float(i)*1.5708+.6;fr+=bg(p+off+vec2(cos(an),sin(an))*40.);}
  fr*=.25;
  glass=fr*.5+vec3(.03,.03,.04);
  glass+=fr*edge*.4;
  vec2 b=bead();vec2 q=p-vec2(b.x,b.y-10.);
  float l=length(q*vec2(1./uB.z,1.15));
  glass+=uAcc*(exp(-l/78.)*.5+exp(-l/26.)*.55*uB.y)+vec3(1.)*exp(-l/12.)*.12*uB.y;
  float r=length(p-vec2(uTap.x,600.));
  glass+=(uAcc*.6+.2)*exp(-sq((r-20.-uTap.y*90.)/3.))*max(0.,1.-uTap.y/.45)*.22*step(0.,uTap.y);
  float rim=exp(-sq((d+1.3)/1.1));
  float lit=.2+.8*pow(clamp(dot(normalize(g+1e-4),normalize(vec2(-.35,-.94))),0.,1.),1.4);
  glass+=(vec3(1.)*.55+uAcc*.35)*rim*lit;
  float ang=atan(g.y,g.x);
  glass+=(.5+.5*cos(ang*2.+p.x*.006+vec3(0.,2.1,4.2)))*rim*.16;
  float sx=136.+808.*uSw+(p.y-600.)*.7;
  glass+=vec3(1.)*exp(-sq((p.x-sx)/46.))*sin(3.14159*uSw)*.06;
  glass+=vec3(1.)*.05*smoothstep(-30.,-4.,d)*clamp((600.-p.y)/62.,0.,1.);
  vec2 s=p-(b+vec2(-14.,-20.)*uB.y);
  glass+=vec3(1.)*exp(-dot(s*vec2(.6,1.4),s*vec2(.6,1.4))/60.)*.22*uB.y;
  glass+=(h21(p)-.5)*.012;
  glass=1.-exp(-glass*1.25);
  glass+=(h21(p+fract(uT*7.))-.5)/255.;
 }
 float a=inM*.82;
 o=vec4(glass*a+glow*(1.-inM),a+sh);}`;

// Line icons, 44 × 44, stroked paths redraw via their dash offset (pathLength 1).
const dr = { pathLength: 1, style: { strokeDasharray: "1" } };
const ICONS = [
  <svg key="home" viewBox="0 0 44 44"><path d="M10 34V20a12 12 0 0 1 24 0v14" {...dr} /><path d="M22 34v-8" {...dr} /></svg>,
  <svg key="about" viewBox="0 0 44 44"><circle cx="22" cy="15" r="6" {...dr} /><path d="M10 35a12 12 0 0 1 24 0" {...dr} /></svg>,
  <svg key="work" viewBox="0 0 44 44"><path d="M9 12h26v17H9z" {...dr} /><path d="M5 34h34" {...dr} /></svg>,
  <svg key="wins" viewBox="0 0 44 44"><path d="M14 8h16v9a8 8 0 0 1-16 0z" {...dr} /><path d="M22 25v6M15 35h14" {...dr} /><circle cx="9" cy="13" r="2" fill="currentColor" stroke="none" /><circle cx="35" cy="13" r="2" fill="currentColor" stroke="none" /></svg>,
  <svg key="contact" viewBox="0 0 44 44"><path d="M8 12h28v20H8z" {...dr} /><path d="M8 13l14 11 14-11" {...dr} /></svg>,
];

export default function FlowNav() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const icons = useRef<HTMLDivElement[]>([]);
  const labels = useRef<HTMLDivElement[]>([]);
  const [active, setActive] = useState(0);
  const go = useRef<(i: number, lock?: boolean) => void>(() => {});

  useEffect(() => {
    const cv = canvas.current!, st = stage.current!;
    const gl = cv.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
    if (!gl) return; // no WebGL2: the tabs still work as plain links
    const DPR = Math.min(2, devicePixelRatio || 1);
    const sh = (type: number, src: string) => {
      const x = gl.createShader(type)!;
      gl.shaderSource(x, src);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x));
      return x;
    };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    const pr = gl.createProgram();
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, "a");
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(
      ["uRes", "uDpr", "uT", "uK", "uB", "uAcc", "uTap", "uSw"].map((n) => [n, gl.getUniformLocation(pr, n)]),
    );
    const strokes = icons.current.map((el) => [...el.querySelectorAll<SVGElement>("[pathLength]")]);

    let k = 0.6;
    const layout = () => {
      k = Math.min(0.62, (innerWidth - 16) / CW);
      st.style.transform = `scale(${k})`;
      cv.style.width = `${CW * k}px`;
      cv.style.height = `${CH * k}px`;
      cv.width = Math.round(CW * k * DPR);
      cv.height = Math.round(CH * k * DPR);
    };
    layout();
    addEventListener("resize", layout);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now() / 1000;
    let moves: Move[] = [], cur = 0, pending: number | null = null, lockUntil = 0;
    go.current = (i, lock) => {
      const now = performance.now() / 1000 - t0;
      if (lock) lockUntil = now + 1.6; // a tab click scrolls past other sections: don't stop at each one
      else if (now < lockUntil) return;
      if (reduce) {
        moves = [{ ts: -99, a: i, b: i, d: 1 }];
        cur = i;
        setActive(i);
      } else pending = i;
    };

    // Scroll spy: the last section whose top has passed the middle of the screen.
    const spy = () => {
      let i = 0;
      TABS.forEach((t, j) => {
        const el = document.getElementById(t.id);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.5) i = j;
      });
      go.current(i);
    };
    addEventListener("scroll", spy, { passive: true });
    spy();

    let raf = 0;
    const frame = () => {
      const now = performance.now() / 1000 - t0;
      const last = moves[0];
      if (pending !== null && (!last || now >= last.ts + last.d)) {
        if (pending !== cur) {
          moves = [{ ts: now, a: cur, b: pending, d: moveLength(Math.abs(pending - cur)) }];
          cur = pending;
          setActive(cur);
        }
        pending = null;
      }
      const s = state(now, moves);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.uRes, cv.width, cv.height);
      gl.uniform1f(U.uDpr, DPR);
      gl.uniform1f(U.uT, now % 8);
      gl.uniform1f(U.uK, k);
      gl.uniform3f(U.uB, s.x, s.rise, s.sx);
      gl.uniform3fv(U.uAcc, s.acc);
      gl.uniform3f(U.uTap, s.tap[0], s.tap[1], 0);
      gl.uniform1f(U.uSw, s.sw);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      icons.current.forEach((el, i) => {
        const w = Math.pow(clamp(1 - Math.abs(s.x - XS[i]) / 96), 1.5), a = w * clamp(s.rise);
        el.style.transform = `translate(${XS[i] - 22 - X0}px,${BY - 22 + 72 * a - Y0}px) scale(${1 + 0.1 * a})`;
        el.style.opacity = String(lerp(0.34, 1, clamp(a * 1.3)));
        const d = i === s.cur ? s.draw : 1;
        strokes[i].forEach((q) => (q.style.strokeDashoffset = String(1 - d)));
        const lb = labels.current[i], la = Math.pow(clamp((a - 0.55) / 0.45), 1.5);
        lb.style.opacity = String(la * 0.9);
        lb.style.transform = `translate(${XS[i] - 70 - X0}px,${BY - 12 + 10 * (1 - la) - Y0}px)`;
        lb.style.filter = `blur(${(1 - la) * 5}px)`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", layout);
      removeEventListener("scroll", spy);
      gl.deleteBuffer(vb);
      gl.deleteProgram(pr);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <header className="pointer-events-none fixed left-1/2 top-0 z-40 -translate-x-1/2">
      <canvas ref={canvas} aria-hidden className="block" style={{ width: CW * 0.6, height: CH * 0.6 }} />
      <div ref={stage} className="absolute left-0 top-0 origin-top-left" style={{ width: CW, height: CH, transform: "scale(0.6)" }}>
        {/* the page behind the bar, blurred: the shader's glass is slightly see-through */}
        <div className="absolute rounded-[46px] backdrop-blur-xl" style={{ left: 136 - X0, top: 538 - Y0, width: 808, height: 124 }} />
        {TABS.map((t, i) => (
          <div key={t.id} ref={(el) => void (labels.current[i] = el!)} aria-hidden className="absolute left-0 top-0 w-[140px] text-center font-mono text-[22px] uppercase tracking-widest text-white opacity-0">
            {t.name}
          </div>
        ))}
        {ICONS.map((icon, i) => (
          <div key={TABS[i].id} ref={(el) => void (icons.current[i] = el!)} aria-hidden className="absolute left-0 top-0 size-11 text-white opacity-35 [&_svg]:size-11 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:2.4]" style={{ transform: `translate(${XS[i] - 22 - X0}px,${BY - 22 - Y0}px)` }}>
            {icon}
          </div>
        ))}
        <nav aria-label="Sections">
          {TABS.map((t, i) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              onClick={() => go.current(i, true)}
              aria-current={active === i ? "true" : undefined}
              className="pointer-events-auto absolute rounded-[46px] text-transparent outline-none focus-visible:shadow-[inset_0_0_0_2px_rgba(255,255,255,0.35)]"
              style={{ left: XS[i] - 75 - X0, top: 538 - Y0, width: 150, height: 124 }}
            >
              {t.name}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

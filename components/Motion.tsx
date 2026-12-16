"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { achievements, profile, projects } from "@/lib/data";
import { sfx, startSound, stopSound } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const BOOT = [
  "AMRITANSHU OS v20.26 — booting…",
  "Mounted /dev/brain",
  "Started coffee.service",
  "Loaded DSA modules (342 problems solved)",
  "Linked node_modules (it's heavy)",
  "Reached target: Developer",
];
// Scene names for the intro's top-bar readout, with the second each one starts on.
const CHAPTERS: [number, string][] = [
  [0, "boot"], [1.6, "hello, world"], [3.2, "compile"], [4.8, "pathfinding"], [6.4, "sorting"],
  [8, "recursion"], [9.6, "neural net"], [11.2, "the work"], [14.4, "the proof"],
];
// The intro closes on real things: the projects that have a screenshot, then the results (biggest last).
const WORK = projects.filter((p) => p.image);
const PROOF = [0, 3, 1, 2].map((i) => achievements[i]).filter(Boolean);
// The intro's "source code", pre-tokenised for syntax colours.
const SRC: [string, string][][] = [
  [["kw", "class "], ["ty", "Amritanshu "], ["kw", "extends "], ["ty", "Student "], ["p", "{"]],
  [["p", "  major "], ["op", "= "], ["str", '"CSE"'], ["p", ";"]],
  [["p", "  stack "], ["op", "= "], ["p", "["], ["str", '"DSA"'], ["p", ", "], ["str", '"Web"'], ["p", ", "], ["str", '"3D"'], ["p", "];"]],
  [["kw", "  async "], ["fn", "ship"], ["p", "() { "], ["kw", "await "], ["p", "this."], ["fn", "build"], ["p", "(); }"]],
  [["p", "}"]],
];
const TOKEN: Record<string, string> = { kw: "text-[#ff2bd6]", ty: "text-lime-300", str: "text-sky-300", fn: "text-amber-200", op: "text-zinc-500", p: "text-zinc-200" };
const BARS = Array.from({ length: 28 }, (_, i) => i);
const SHUFFLED = BARS.map((i) => ((i * 11) % 28) + 1);
const SQUARES = Array.from({ length: 12 }, (_, i) => i);
// Neural net: 4 layers, nodes spread vertically around the middle.
const LAYERS = [4, 6, 6, 3].map((n, l) => Array.from({ length: n }, (_, j) => ({ l, x: 12 + l * 25.3, y: 28 + (j - (n - 1) / 2) * 8.5 })));
const LINKS = LAYERS.slice(0, -1).flatMap((layer, l) => layer.flatMap((a) => LAYERS[l + 1].map((b) => ({ l, a, b }))));
// Pathfinding field: BFS from START to END around two walls, computed once.
const GW = 32, GH = 18;
const START = 9 * GW + 4, END = 8 * GW + 27;
const WALLS = new Set([
  ...Array.from({ length: 13 }, (_, r) => r * GW + 13), // hangs from the top
  ...Array.from({ length: 13 }, (_, r) => (r + 5) * GW + 20), // rises from the bottom
]);
const DIST: number[] = Array(GW * GH).fill(-1);
const PREV: number[] = Array(GW * GH).fill(-1);
{
  const queue = [START];
  DIST[START] = 0;
  while (queue.length) {
    const c = queue.shift()!;
    const x = c % GW, y = Math.floor(c / GW);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * GW + nx;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || WALLS.has(n) || DIST[n] >= 0) continue;
      DIST[n] = DIST[c] + 1;
      PREV[n] = c;
      queue.push(n);
    }
  }
}
const PATH: number[] = [];
for (let c = END; c !== -1; c = PREV[c]) PATH.unshift(c);
const WAVE = 0.6 / Math.max(...DIST); // seconds for the search wave to move one dot outward

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const GREY = [63, 63, 70], LIME = [198, 244, 50], GREEN = [77, 124, 15];
const blend = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

// Draws the pathfinding scene `t` seconds in: dots pop in, the search wave ripples out from the start,
// then the shortest route draws itself. One canvas, because animating a few hundred elements stuttered.
function drawField(cv: HTMLCanvasElement, t: number) {
  const ctx = cv.getContext("2d")!;
  const u = cv.width / GW; // one cell, in canvas px
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc((x + 0.5) * u, (y + 0.5) * u, r * u, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.clearRect(0, 0, cv.width, cv.height);

  DIST.forEach((d, n) => {
    const x = n % GW, y = Math.floor(n / GW);
    const pop = clamp01((t - Math.hypot(x - GW / 2, y - GH / 2) * 0.008) / 0.15); // centre first
    if (!pop) return;
    if (WALLS.has(n)) {
      const side = 0.76 * u * pop;
      ctx.fillStyle = "#52525b";
      ctx.fillRect((x + 0.5) * u - side / 2, (y + 0.5) * u - side / 2, side, side);
    } else if (n === START || n === END) {
      const found = n === END ? clamp01((t - 1.28) / 0.15) : 0; // the goal swells and turns lime when the route lands
      const color = n === START || found ? "#c6f432" : "#f4f4f5";
      ctx.globalAlpha = 0.22; // halo
      dot(x, y, 0.6 * pop, color);
      ctx.globalAlpha = 1;
      dot(x, y, (0.35 + 0.18 * found) * pop, color);
    } else {
      // The wave reaches this dot `since` seconds ago: flare up to lime, then settle to a dim green "visited".
      const since = d > 0 ? t - 0.25 - d * WAVE : -1;
      const flare = since <= 0 ? 0 : since < 0.06 ? since / 0.06 : 1 - clamp01((since - 0.06) / 0.3);
      dot(x, y, 0.09 * (1 + 1.6 * flare) * pop, since <= 0.06 ? blend(GREY, LIME, flare) : blend(GREEN, LIME, flare));
    }
  });

  // The route, drawn from the start as far as it has got.
  const k = clamp01((t - 0.9) / 0.4);
  const reach = (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) * (PATH.length - 1);
  if (reach > 0) {
    const at = (i: number) => [((PATH[i] % GW) + 0.5) * u, (Math.floor(PATH[i] / GW) + 0.5) * u];
    const whole = Math.floor(reach), [ax, ay] = at(whole), [bx, by] = at(Math.min(whole + 1, PATH.length - 1));
    ctx.strokeStyle = "#c6f432";
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i <= whole; i++) ctx.lineTo(...(at(i) as [number, number]));
    ctx.lineTo(ax + (bx - ax) * (reach - whole), ay + (by - ay) * (reach - whole));
    // Glow = the same line drawn wider and fainter underneath. A real blur (shadowBlur) costs far more per frame.
    for (const [width, alpha] of [[0.9, 0.12], [0.5, 0.25], [0.22, 1]]) {
      ctx.lineWidth = width * u;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// Drives every animation on the page via data attributes, so sections stay server components:
// data-hero-title, data-fade, data-heading, data-reveal, data-scrub-words, data-count, data-line, data-magnetic, data-cursor
// Also renders the preloader and the ~20s cinematic intro that plays on the first visit only.
export default function Motion() {
  useEffect(() => {
    const loader = document.getElementById("loader")!;
    const intro = document.getElementById("intro")!;
    const q = gsap.utils.selector(intro);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set([loader, intro], { display: "none" });
    });

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ autoRaf: false, anchors: true }); // anchors: nav links glide instead of jumping
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      let seen = false;
      let playing = false; // intro on screen: the custom cursor would sit on top of it, right where "Enter" was clicked
      try {
        seen = localStorage.getItem("intro") === "1"; // the full intro plays on a first visit only
      } catch {}

      const count = { v: 0 };
      const num = loader.querySelector("span")!;
      const title = SplitText.create("[data-hero-title]", { type: "chars", mask: "chars" });
      const tl = gsap.timeline();

      // Preloader: count to 100, then wipe away.
      // Already watched this session: hide the intro now, not after the loader, or its raw layers flash through.
      if (seen) gsap.set(intro, { display: "none" });

      tl.to(count, { v: 100, duration: seen ? 0.6 : 1.4, ease: "power2.inOut", onUpdate: () => (num.textContent = String(Math.round(count.v))) });

      // First visit: wait for a click so the intro can play with sound (browsers block autoplay audio).
      if (!seen) {
        const gate = loader.querySelector("[data-gate]")!;
        tl.to(gate, { autoAlpha: 1, duration: 0.5 }).addPause().to(gate, { autoAlpha: 0, duration: 0.3 });
        gate.querySelectorAll<HTMLButtonElement>("button").forEach((btn) =>
          btn.addEventListener("click", () => {
            if (btn.dataset.sound === "1") startSound();
            playing = true;
            cursor.style.opacity = "0";
            tl.play();
          }),
        );
      }

      tl.to(loader, { yPercent: -100, duration: 0.9, ease: "expo.inOut" })
        .set(loader, { display: "none" });

      if (!seen) {
        lenis.stop();
        const intro0 = tl.duration() - 0.6;
        const time = q("[data-i=time]")[0];
        const chapter = q("[data-i=chapter]")[0];
        const progress = q("[data-i=progress]")[0] as HTMLElement;
        let chapterShown = 0;
        const at = (t: number) => `intro+=${t}`;
        const ticks = (from: number, n: number, gap: number) => {
          for (let k = 0; k < n; k++) tl.call(() => sfx.tick(), [], at(from + k * gap));
        };
        const glitch = { textShadow: "0.06em 0 #c6f432, -0.06em 0 #ff2bd6", skewX: -12 };
        const unglitch = { textShadow: "0em 0 #c6f432, 0em 0 #ff2bd6", skewX: 0, duration: 0.25, ease: "power3.out" };

        tl.addLabel("intro", intro0).call(() => sfx.music(), [], at(0));

        // A scan line sweeps the frame on every scene change (one bar of music = 1.6s), alternating direction.
        const scan = q("[data-i=scan]");
        for (let k = 1; k <= 6; k++) {
          const [from, to] = k % 2 ? [0, innerHeight] : [innerHeight, 0];
          tl.fromTo(scan, { y: from, opacity: 1 }, { y: to, duration: 0.3, ease: "power2.inOut", immediateRender: false }, at(k * 1.6 - 0.15))
            .set(scan, { opacity: 0 }, at(k * 1.6 + 0.16));
        }

        // 0–1.6s: boot log.
        const boot = q("[data-i=boot]");
        q("[data-i=bootline]").forEach((l, i) => {
          tl.call(() => sfx.tick(), [], at(0.1 + i * 0.17)).fromTo(l, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.12, immediateRender: false }, at(0.1 + i * 0.17));
        });
        tl.to(boot, { yPercent: -30, opacity: 0, duration: 0.18, ease: "expo.in" }, at(1.4));

        // 1.6–3.2s: "Hello, World." as big as the frame, one line per beat.
        const hello = q("[data-i=hello]");
        const helloLines = q("[data-i=hello-line]");
        tl.set(hello, { opacity: 1 }, at(1.6))
          .set(helloLines, { yPercent: 110 }, at(1.6))
          .fromTo(hello, { scale: 1 }, { scale: 1.04, duration: 1.5, ease: "none", immediateRender: false }, at(1.6));
        helloLines.forEach((line, i) => {
          tl.call(() => sfx.hit(0.6), [], at(1.6 + i * 0.4))
            .to(line, { yPercent: 0, duration: 0.5, ease: "expo.out" }, at(1.6 + i * 0.4));
        });
        tl.call(() => sfx.hit(0.8), [], at(2.4))
          .fromTo(helloLines, glitch, { ...unglitch, immediateRender: false }, at(2.4))
          .to(helloLines, { yPercent: -110, duration: 0.2, ease: "expo.in", stagger: 0.04 }, at(2.95))
          .set(hello, { opacity: 0 }, at(3.19));

        // 3.2–4.8s: compile. The source streams past, the counter races to 100, then BUILD SUCCESSFUL slams in.
        const pct = q("[data-i=pct]")[0];
        const prog = { v: 0 };
        tl.set(q("[data-i=compile]"), { opacity: 1 }, at(3.2))
          .fromTo(q("[data-i=src]"), { yPercent: 0 }, { yPercent: -45, duration: 1.6, ease: "none", immediateRender: false }, at(3.2))
          .fromTo(q("[data-i=bar-fill]"), { scaleX: 0 }, { scaleX: 1, duration: 0.85, ease: "power4.inOut" }, at(3.25))
          .to(prog, { v: 100, duration: 0.85, ease: "power4.inOut", onUpdate: () => (pct.textContent = `${Math.round(prog.v)}%`) }, at(3.25));
        ticks(3.25, 8, 0.1);
        tl.call(() => sfx.hit(1), [], at(4.15))
          .fromTo(q("[data-i=stamp]"), { scale: 2.6, rotate: -14, opacity: 0 }, { scale: 1, rotate: -4, opacity: 1, duration: 0.25, ease: "back.out(2.5)", immediateRender: false }, at(4.15))
          .fromTo(q("[data-i=compile-flash]"), { opacity: 0.8 }, { opacity: 0, duration: 0.3, immediateRender: false }, at(4.15))
          .to(q("[data-i=compile]"), { scale: 1.3, opacity: 0, duration: 0.18, ease: "expo.in" }, at(4.6));

        // 4.8–6.4s: pathfinding. A search wave ripples out from the start through a field of dots, then the shortest route draws itself.
        const fieldCanvas = q("[data-i=field]")[0] as HTMLCanvasElement;
        const field = [fieldCanvas, q("[data-i=bfs-label]")];
        const fieldClock = { t: 0 };
        const dpr = Math.min(devicePixelRatio, 2);
        fieldCanvas.width = fieldCanvas.clientWidth * dpr;
        fieldCanvas.height = fieldCanvas.clientHeight * dpr;
        tl.set(field, { opacity: 1, scale: 1 }, at(4.8))
          .fromTo(fieldClock, { t: 0 }, { t: 1.6, duration: 1.6, ease: "none", immediateRender: false, onUpdate: () => drawField(fieldCanvas, fieldClock.t) }, at(4.8));
        ticks(5.05, 12, 0.045);
        tl.call(() => sfx.hit(0.8), [], at(5.7))
          .to(field, { opacity: 0, scale: 1.06, duration: 0.15, ease: "power2.in" }, at(6.25));

        // 6.4–8s: quickSort. Shuffled bars, comparison sweeps, sorted, verified.
        const bars = q("[data-i=bar]");
        const sortLabel = q("[data-i=sort-label]");
        tl.fromTo(bars, { scaleY: 0, opacity: 1 }, { scaleY: (i) => SHUFFLED[i] / 28, duration: 0.2, ease: "back.out(1.5)", stagger: { each: 0.006, from: "center" }, immediateRender: false }, at(6.4))
          .fromTo(sortLabel, { opacity: 0 }, { opacity: 1, duration: 0.1, immediateRender: false }, at(6.4))
          // Comparisons flash brighter rather than change colour: GSAP can't blend Tailwind's oklch greys cleanly.
          .to(bars, { filter: "brightness(2.2)", duration: 0.04, yoyo: true, repeat: 1, stagger: 0.012 }, at(6.65))
          .to(bars, { filter: "brightness(2.2)", duration: 0.04, yoyo: true, repeat: 1, stagger: { each: 0.012, from: "end" } }, at(6.95));
        ticks(6.65, 10, 0.06);
        tl.set(bars, { clearProps: "filter" }, at(7.28))
          .call(() => sfx.hit(0.8), [], at(7.3))
          .to(bars, { scaleY: (i) => (i + 1) / 28, duration: 0.3, ease: "expo.out", stagger: 0.008 }, at(7.3))
          .to(bars, { backgroundColor: "#c6f432", duration: 0.04, stagger: 0.007 }, at(7.6))
          .to([bars, sortLabel], { scaleY: 0, opacity: 0, duration: 0.15, ease: "expo.in" }, at(7.85));

        // 8–9.6s: recursion tunnel. Nested squares zoom forever while f(n) counts down.
        const squares = q("[data-i=sq]");
        const fn = q("[data-i=fn]")[0];
        tl.fromTo(squares, { scale: 0, rotate: 0, opacity: 1 }, { scale: (i) => 0.75 ** i, rotate: (i) => i * 9, duration: 0.3, ease: "expo.out", stagger: { each: 0.02, from: "end" }, immediateRender: false }, at(8))
          .to(squares, { scale: (i) => 0.75 ** (i - 7), rotate: (i) => i * 9 + 63, duration: 1.15, ease: "power2.in" }, at(8.3));
        [6, 5, 4, 3, 2, 1, 0].forEach((n, k) => {
          tl.call(() => { fn.textContent = `f(${n})`; sfx.tick(); }, [], at(8.15 + k * 0.17));
        });
        tl.set(fn, { opacity: 1 }, at(8.15))
          .call(() => { fn.textContent = "base case ✓"; sfx.hit(0.8); }, [], at(9.35))
          .fromTo(fn, { ...glitch, scale: 1.3 }, { ...unglitch, scale: 1 }, at(9.35))
          .to([squares, fn], { opacity: 0, duration: 0.12 }, at(9.5));

        // 9.6–11.2s: neural network. Layers draw in, signals pulse through, output fires.
        const net = q("[data-i=net]");
        tl.set(net, { opacity: 1 }, at(9.6))
          .fromTo(q("[data-i=net-label]"), { opacity: 0 }, { opacity: 1, duration: 0.1, immediateRender: false }, at(9.6));
        for (let l = 0; l < LAYERS.length; l++) {
          tl.fromTo(q(`[data-i=neuron][data-l="${l}"]`), { attr: { r: 0 } }, { attr: { r: 1.7 }, duration: 0.18, ease: "back.out(3)", stagger: 0.02 }, at(9.6 + l * 0.08))
            // autoRound off: these lines are 1 unit long, and GSAP otherwise snaps px values to whole numbers.
            .fromTo(q(`[data-i=wire][data-l="${l}"]`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.2, autoRound: false, stagger: { amount: 0.1, from: "random" } }, at(9.65 + l * 0.08));
        }
        for (let wave = 0; wave < 2; wave++) {
          for (let l = 0; l < LAYERS.length - 1; l++) {
            const t = 10.05 + wave * 0.45 + l * 0.14;
            tl.call(() => sfx.tick(), [], at(t))
              // Shown only while travelling, or their resting stubs stick out of every neuron.
              .fromTo(q(`[data-i=pulse][data-l="${l}"]`), { strokeDashoffset: 0.12, opacity: 1 }, { strokeDashoffset: -1, opacity: 1, duration: 0.16, ease: "none", autoRound: false, stagger: { amount: 0.06, from: "random" }, immediateRender: false }, at(t))
              .set(q(`[data-i=pulse][data-l="${l}"]`), { opacity: 0 }, at(t + 0.23));
          }
        }
        tl.call(() => sfx.hit(0.9), [], at(10.85))
          .to(q('[data-i=neuron][data-l="3"]'), { fill: "#c6f432", attr: { r: 2.6 }, duration: 0.1, stagger: 0.03 }, at(10.85))
          .to([net, q("[data-i=net-label]")], { scale: 0.85, opacity: 0, duration: 0.15, ease: "expo.in" }, at(11.05));

        // 11.2–14.4s: the work. Each project wipes up over the last and fills the frame, slowly pushing in.
        const shots = q("[data-i=shot]");
        tl.set(q("[data-i=work]"), { opacity: 1 }, at(11.2));
        // The scene is 8 beats long. Each project gets a whole number of them so every cut lands on the beat;
        // spare beats go to the first projects, so the cuts speed up toward the end.
        let t = 11.2;
        shots.forEach((shot, i) => {
          const each = (Math.floor(8 / shots.length) + (i < 8 % shots.length ? 1 : 0)) * 0.4;
          tl.call(() => sfx.hit(0.8), [], at(t))
            .fromTo(shot, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.35, ease: "expo.out", immediateRender: false }, at(t))
            .fromTo(shot.querySelector("img"), { scale: 1.3 }, { scale: 1.08, duration: each, ease: "power2.out", immediateRender: false }, at(t))
            .fromTo(shot.querySelectorAll("[data-i=shot-text] > *"), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: "expo.out", stagger: 0.05, immediateRender: false }, at(t + 0.1));
          t += each;
        });
        tl.set(q("[data-i=work]"), { opacity: 0 }, at(14.4));

        // 14.4–16s: the proof. One result per beat, slammed in over the snare roll.
        const wins = q("[data-i=win]");
        wins.forEach((win, i) => {
          const each = 1.6 / wins.length, t = 14.4 + i * each;
          tl.call(() => sfx.hit(0.9), [], at(t))
            .fromTo(win, { opacity: 1 }, { opacity: 1, duration: each, immediateRender: false }, at(t))
            .fromTo(win.querySelector("[data-i=win-text]"), { scale: 1.3 }, { scale: 1, duration: 0.3, ease: "expo.out", immediateRender: false }, at(t))
            .set(win, { opacity: 0 }, at(t + each));
        });

        // 16–16.6s: the music breaks; a lone cursor blinks.
        tl.fromTo(q("[data-i=caret]"), { opacity: 0 }, { opacity: 1, duration: 0.05, repeat: 5, yoyo: true, repeatDelay: 0.05, immediateRender: false }, at(16))
          .set(q("[data-i=caret]"), { opacity: 0 }, at(16.58));

        // 16.6–19s: the drop. Lime panel, name lands.
        tl.call(() => sfx.impact(), [], at(16.6))
          .fromTo(q("[data-i=panel]"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.35, ease: "expo.inOut" }, at(16.6))
          .from(q("[data-i=name]"), { scale: 1.5, opacity: 0, filter: "blur(20px)", duration: 0.9, ease: "expo.out" }, at(16.75))
          .from(q("[data-i=panel-meta]"), { opacity: 0, y: 10, duration: 0.4, stagger: 0.08 }, at(17.1))
          .to(q("[data-i=name]"), { scale: 1.03, duration: 2.25, ease: "none" }, at(17.65)); // slow push-in so the hold never sits still

        // 19–20s: the whole intro wipes up to reveal the site.
        tl.call(() => sfx.whoosh(), [], at(18.9))
          .to(intro, { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut" }, at(19))
          .set(intro, { display: "none" })
          .add(() => {
            lenis.start();
            stopSound();
            playing = false;
            try {
              localStorage.setItem("intro", "1");
            } catch {}
          });

        tl.eventCallback("onUpdate", () => {
          const s = Math.max(0, Math.min(20, tl.time() - intro0));
          time.textContent = `00:${String(Math.floor(s)).padStart(2, "0")} / 00:20`;
          progress.style.transform = `scaleX(${s / 20})`;
          const n = CHAPTERS.filter(([t]) => s >= t).length;
          if (n !== chapterShown) chapter.textContent = `${String((chapterShown = n)).padStart(2, "0")} / ${CHAPTERS.length} · ${CHAPTERS[n - 1][1]}`;
        });

        q("[data-i=skip]")[0].addEventListener("click", () => {
          stopSound(); // before seeking, so skipped cues stay silent
          tl.seek("hero", false);
        });
      }

      tl.addLabel("hero")
        .from(title.chars, { yPercent: 110, duration: 1.1, stagger: 0.04, ease: "expo.out" }, seen ? "-=0.4" : "-=0.5")
        .from("[data-fade]", { opacity: 0, y: 20, duration: 0.8, stagger: 0.1 }, "-=0.7");

      // Cursor follows the pointer with a little lag and grows over anything clickable.
      const cursor = document.querySelector<HTMLElement>(".cursor")!;
      const cx = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
      const cy = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
      const move = (e: PointerEvent) => {
        cx(e.clientX);
        cy(e.clientY);
        cursor.style.opacity = playing ? "0" : "1";
        const link = (e.target as Element).closest<HTMLElement>("a, button");
        cursor.classList.toggle("big", !!link);
        cursor.dataset.label = link?.dataset.cursor ?? ""; // e.g. data-cursor="View ↗"
      };
      window.addEventListener("pointermove", move);

      // Magnetic buttons lean toward the pointer and spring back.
      if (matchMedia("(pointer: fine)").matches)
        gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((el) => {
          const x = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
          const y = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
          el.addEventListener("pointermove", (e) => {
            const r = el.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.35);
            y((e.clientY - r.top - r.height / 2) * 0.35);
          });
          el.addEventListener("pointerleave", () => {
            x(0);
            y(0);
          });
        });

      gsap.utils.toArray<HTMLElement>("[data-heading]").forEach((el) => {
        const split = SplitText.create(el, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 100, duration: 1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%" } });
      });

      // Stacked project cards: as the next card slides up over one, it shrinks and dims into the pile.
      const stackCards = gsap.utils.toArray<HTMLElement>("[data-stack]");
      stackCards.forEach((card, i) => {
        const next = stackCards[i + 1];
        if (!next) return;
        // Only transform + opacity: both run on the GPU, so no repaints while scrolling.
        gsap.timeline({ scrollTrigger: { trigger: next, start: "top bottom", end: () => `top ${parseFloat(getComputedStyle(next).top)}px`, scrub: true } })
          .to(card, { scale: 0.92 - (stackCards.length - 2 - i) * 0.02, ease: "none", force3D: true }, 0)
          .to(card.querySelector("[data-dim]"), { opacity: 0.65, ease: "none" }, 0);
      });

      // The work section takes on the colour of the card coming up (the --tint glow in globals.css).
      const work = document.getElementById("work");
      const tint = (el?: HTMLElement) => work?.style.setProperty("--tint", el?.dataset.color ?? "#bef264");
      stackCards.forEach((card, i) => {
        ScrollTrigger.create({ trigger: card, start: "top 60%", onEnter: () => tint(card), onLeaveBack: () => tint(stackCards[i - 1]) });
      });

      // Project clips play only while their card is on screen.
      const clips = new IntersectionObserver(
        (entries) => entries.forEach(({ target, isIntersecting }) => {
          const v = target as HTMLVideoElement;
          if (isIntersecting) v.play().catch(() => {});
          else v.pause();
        }),
        { threshold: 0.25 },
      );
      document.querySelectorAll("[data-clip]").forEach((v) => clips.observe(v));

      ScrollTrigger.batch("[data-reveal]", {
        start: "top 88%",
        once: true,
        onEnter: (els) => gsap.from(els, { opacity: 0, y: 60, duration: 1, stagger: 0.12, ease: "power3.out" }),
      });

      // Words light up as you scroll; any [data-scrub-color] image in the same section goes from B&W to colour in step.
      gsap.utils.toArray<HTMLElement>("[data-scrub-words]").forEach((el) => {
        const split = SplitText.create(el, { type: "words" });
        const scrub = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 50%", scrub: true } });
        scrub.from(split.words, { opacity: 0.15, stagger: 0.1 }, 0);
        const img = el.closest("section")?.querySelector("[data-scrub-color]");
        if (img) scrub.fromTo(img, { filter: "grayscale(1)" }, { filter: "grayscale(0)", ease: "none", duration: scrub.duration() }, 0);
      });

      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const n = { v: 0 };
        const end = Number(el.dataset.count);
        gsap.to(n, { v: end, duration: 2, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" }, onUpdate: () => (el.textContent = String(Math.round(n.v))) });
      });

      gsap.utils.toArray<HTMLElement>("[data-line]").forEach((el) => {
        gsap.from(el, { scaleY: 0, transformOrigin: "top", ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 60%", scrub: true } });
      });

      return () => {
        clips.disconnect();
        window.removeEventListener("pointermove", move);
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <>
      <div className="cursor" aria-hidden />
      <div id="loader" className="fixed inset-0 z-[70] flex items-end justify-end bg-black p-6 md:p-10">
        <div data-gate className="invisible absolute inset-0 grid place-content-center justify-items-center gap-5 opacity-0">
          <button data-sound="1" className="rounded-full border border-lime-300/60 px-7 py-3 font-mono text-xs uppercase tracking-widest text-lime-300 transition-colors hover:bg-lime-300 hover:text-black">
            Enter with sound ♪
          </button>
          <button data-sound="0" className="font-mono text-xs uppercase tracking-widest text-zinc-500 hover:text-white">
            Enter without sound
          </button>
        </div>
        <span className="text-[20vw] font-bold leading-none tracking-tighter">0</span>
      </div>

      <div id="intro" className="fixed inset-0 z-[60] overflow-hidden bg-[#050505]" aria-hidden>
        <div className="glow pointer-events-none absolute inset-0 opacity-50" />
        <div data-i="progress" className="absolute inset-x-0 top-0 h-[2px] origin-left bg-lime-300" style={{ transform: "scaleX(0)" }} />
        <div data-i="meta" className="absolute inset-x-4 top-5 flex justify-between font-mono text-xs uppercase tracking-widest text-zinc-500 md:inset-x-10">
          <span>{profile.name} — Portfolio</span>
          <span data-i="chapter" className="hidden text-zinc-400 md:inline" />
          <span data-i="time">00:00 / 00:20</span>
        </div>

        <div data-i="boot" className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6 font-mono text-[3.2vw] leading-relaxed md:px-[12vw] md:text-[2.2vw]">
          {BOOT.map((line, i) => (
            <p key={i} data-i="bootline" className="opacity-0">
              {i === 0 ? <span className="text-zinc-400">{line}</span> : <><span className="text-lime-300">[  OK  ]</span> <span className="text-zinc-200">{line}</span></>}
              {i === BOOT.length - 1 && <span className="ml-1 inline-block h-[1em] w-[0.6em] translate-y-[0.15em] animate-pulse bg-lime-300" />}
            </p>
          ))}
        </div>

        {/* Hello, World. One line per beat, as big as the frame. */}
        <div data-i="hello" className="pointer-events-none absolute inset-0 flex origin-left flex-col justify-center px-4 opacity-0 md:px-10">
          <p className="overflow-hidden pb-[0.1em] pt-[0.05em] text-[min(22vw,36vh)] font-bold leading-[0.9] tracking-[-0.06em]">
            <span data-i="hello-line" className="block">Hello,</span>
          </p>
          <p className="overflow-hidden pb-[0.1em] pt-[0.05em] font-serif text-[min(24vw,39vh)] italic leading-[0.9] tracking-[-0.03em] text-lime-300">
            <span data-i="hello-line" className="block">World.</span>
          </p>
        </div>

        <div data-i="compile" className="pointer-events-none absolute inset-0 overflow-hidden opacity-0">
          <div data-i="compile-flash" className="absolute inset-0 bg-lime-300 opacity-0" />
          {/* The source streams past behind the counter. */}
          <div data-i="src" className="absolute inset-x-4 top-[10vh] font-mono text-[3.6vw] leading-relaxed opacity-30 md:inset-x-10 md:text-[1.9vw]">
            {Array.from({ length: 6 }, (_, k) =>
              SRC.map((line, i) => (
                <p key={`${k}-${i}`} className="whitespace-pre">
                  <span className="mr-6 select-none text-zinc-700">{String(k * SRC.length + i + 1).padStart(2, "0")}</span>
                  {line.map(([t, txt], j) => <span key={j} className={TOKEN[t]}>{txt}</span>)}
                </p>
              )),
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[75vh] bg-gradient-to-t from-[#050505] via-[#050505]/85 to-transparent" />
          <div className="absolute inset-x-4 bottom-[9vh] md:inset-x-10">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">tsc amritanshu.ts --build</p>
            <p data-i="pct" className="text-[min(26vw,44vh)] font-bold tabular-nums leading-[0.95] tracking-[-0.06em]">0%</p>
            <div className="mt-2 h-1 w-full bg-zinc-800">
              <div data-i="bar-fill" className="h-full w-full origin-left bg-lime-300" />
            </div>
            <p data-i="stamp" className="absolute bottom-[105%] right-0 md:bottom-[22%] rounded-md border-4 border-lime-300 bg-lime-300 px-5 py-3 font-mono text-[4.4vw] font-bold uppercase text-black opacity-0 md:text-[2.8vw]">
              Build successful
            </p>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p data-i="bfs-label" className="absolute top-[6%] font-mono text-[3.4vw] text-zinc-400 opacity-0 md:text-[1.6vw]">bfs(start, goal) → shortest path</p>
          {/* A field of dots, drawn by drawField: small ones are open ground, blocks are walls, the big two are start and goal. */}
          <canvas data-i="field" className="aspect-[16/9] w-[min(92vw,140vh)] opacity-0" />
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-end justify-center gap-[0.8vw] pb-[18vh]">
          <p data-i="sort-label" className="absolute top-[12%] font-mono text-[3.4vw] text-zinc-400 opacity-0 md:text-[1.6vw]">quickSort(arr) → O(n log n)</p>
          {BARS.map((i) => (
            <div key={i} data-i="bar" className={`h-[60vh] w-[2vw] origin-bottom opacity-0 ${i % 5 === 0 ? "bg-zinc-100" : "bg-zinc-500"}`} />
          ))}
        </div>

        <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
          {SQUARES.map((i) => (
            <div key={i} data-i="sq" className={`col-start-1 row-start-1 size-[80vmin] opacity-0 ${i % 2 ? "border-2 border-zinc-100" : "border-[3px] border-lime-300"}`} />
          ))}
          <p data-i="fn" className="col-start-1 row-start-1 font-mono text-[8vw] font-bold text-white opacity-0">f(6)</p>
        </div>

        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p data-i="net-label" className="absolute top-[8%] font-mono text-[3.4vw] text-zinc-400 opacity-0 md:text-[1.6vw]">model.fit(curiosity)</p>
          <svg data-i="net" viewBox="0 0 100 56" className="w-[min(92vw,150vh)] overflow-visible opacity-0">
            {LINKS.map(({ l, a, b }, k) => (
              <line key={k} data-i="wire" data-l={l} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#3f3f46" strokeWidth="0.15" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
            ))}
            {LINKS.map(({ l, a, b }, k) => (
              <line key={k} data-i="pulse" data-l={l} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c6f432" strokeWidth="0.4" strokeLinecap="round" pathLength={1} strokeDasharray="0.12 1" strokeDashoffset="0.12" opacity="0" />
            ))}
            {LAYERS.flat().map((nd, k) => (
              <circle key={k} data-i="neuron" data-l={nd.l} cx={nd.x} cy={nd.y} r="0" fill="#f4f4f5" />
            ))}
          </svg>
        </div>

        {/* The work: each project takes the whole frame. */}
        <div data-i="work" className="pointer-events-none absolute inset-0 opacity-0">
          {WORK.map((p, i) => (
            <div key={p.name} data-i="shot" className="absolute inset-0 overflow-hidden bg-black [clip-path:inset(100%_0_0_0)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt="" className="absolute inset-0 size-full object-cover object-top" />
              <div className="absolute inset-0 bg-gradient-to-t from-black from-20% via-black/75 to-black/35" />
              <div data-i="shot-text" className="absolute inset-x-4 bottom-20 md:inset-x-10 md:bottom-[9vh]">
                <p className="font-mono text-xs uppercase tracking-[0.3em] text-lime-300">
                  Shipped · {String(i + 1).padStart(2, "0")} / {String(WORK.length).padStart(2, "0")}
                </p>
                <p className="mt-3 text-[min(15vw,24vh)] font-bold uppercase leading-[0.85] tracking-[-0.06em]">{p.name}</p>
                <p className="mt-4 font-mono text-xs uppercase tracking-widest text-zinc-300">{p.tags?.join(" · ")}</p>
              </div>
            </div>
          ))}
        </div>

        {/* The proof: one result per beat. */}
        <div className="pointer-events-none absolute inset-0">
          {PROOF.map((a, i) => (
            <div key={a.title} data-i="win" className="absolute inset-0 overflow-hidden bg-[#050505] opacity-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.image} alt="" className="absolute inset-0 size-full object-cover opacity-25 grayscale" />
              <div data-i="win-text" className="absolute inset-x-4 bottom-20 origin-bottom-left md:inset-x-10 md:bottom-[9vh]">
                {/* Sized so the longest rank still fits the width, and the shortest doesn't outgrow the height. */}
                <p className={`font-bold uppercase leading-[0.8] tracking-[-0.06em] ${i % 2 ? "" : "text-lime-300"}`} style={{ fontSize: `min(${Math.round(Math.min(44, 75 / (a.rank.length * 0.6)))}vw, 56vh)` }}>
                  {a.rank}
                </p>
                <p className="mt-[3vh] font-mono text-[3vw] uppercase tracking-widest text-zinc-200 md:text-[1.5vw]">
                  {a.of} · {a.title}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div data-i="scan" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-lime-300 opacity-0 shadow-[0_0_24px_4px_rgb(198_244_50/0.6)]" />

        <p data-i="caret" className="pointer-events-none absolute inset-0 grid place-items-center font-mono text-[14vw] font-bold text-lime-300 opacity-0">_</p>

        <div data-i="panel" className="absolute inset-0 grid place-items-center bg-lime-300 text-black [clip-path:inset(100%_0_0_0)]">
          <p data-i="name" className="whitespace-nowrap text-[16.4vw] font-bold tracking-[-0.06em]">{profile.name.toUpperCase()}</p>
          <div className="absolute inset-x-4 top-5 flex justify-between font-mono text-xs uppercase tracking-widest md:inset-x-10">
            <span data-i="panel-meta">{profile.role}</span>
            <span data-i="panel-meta">Hello, World.</span>
          </div>
        </div>

        <div className="grain" />
        <button data-i="skip" className="absolute bottom-6 right-4 z-10 rounded-full border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-widest text-zinc-300 mix-blend-difference hover:bg-white hover:text-black md:right-10">
          Skip intro →
        </button>
      </div>
    </>
  );
}

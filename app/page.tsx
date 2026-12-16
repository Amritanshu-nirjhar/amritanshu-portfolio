import type { CSSProperties } from "react";
import DotText from "@/components/DotText";
import FlowNav from "@/components/FlowNav";
import Hero from "@/components/Hero";
import Motion from "@/components/Motion";
import { achievements, experience, profile, stack, stats } from "@/lib/data";
import { getProjects } from "@/lib/vercel";

const screenshot = (url: string) =>
  `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`;

// One serif italic word per heading.
function Em({ children }: { children: string }) {
  return <em className="font-serif text-[1.12em] font-normal tracking-[-0.03em]">{children}</em>;
}

function Label({ n, children }: { n: string; children: string }) {
  return (
    <p className="mb-6 font-mono text-xs uppercase tracking-[0.3em] text-lime-300/70">
      {n} / {children}
    </p>
  );
}

export default async function Home() {
  const projects = await getProjects();

  return (
    <main>
      <Motion />
      <FlowNav />
      <div className="scroll-progress fixed inset-x-0 top-0 z-50 h-px bg-lime-300" />

      <Hero />

      <section id="about" className="mx-auto max-w-6xl px-4 py-32 md:px-10 md:py-48">
        <Label n="01">About</Label>
        <div className="grid items-center gap-12 md:grid-cols-[1fr_280px]">
          <p data-scrub-words className="text-3xl font-medium leading-tight tracking-tight md:text-5xl">
            {profile.bio}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-reveal data-scrub-color src="/me.jpg" alt={profile.name} className="tilt aspect-[4/5] w-full rounded-2xl border border-white/10 object-cover" />
        </div>
      </section>

      <section aria-label="Tech stack" className="overflow-hidden border-y border-white/10 py-8">
        <div className="marquee flex w-max gap-12 text-4xl font-semibold tracking-tight text-zinc-600 md:text-6xl">
          {[...stack, ...stack].map((s, i) => (
            <span key={i} aria-hidden={i >= stack.length} className="transition-colors hover:text-white">
              {s} <span className="text-lime-300">✦</span>
            </span>
          ))}
        </div>
        <div aria-hidden className="marquee marquee-reverse mt-4 flex w-max gap-12 text-4xl font-semibold tracking-tight text-transparent [-webkit-text-stroke:1px_#52525b] md:text-6xl">
          {[...stack, ...stack].reverse().map((s, i) => (
            <span key={i}>{s} ✦</span>
          ))}
        </div>
      </section>

      {/* --tint follows the project card on screen (Motion sets it), so the whole section takes on its colour. */}
      <section id="work" className="work-tint mx-auto max-w-6xl px-4 py-32 md:px-10 md:py-48">
        <Label n="02">Selected work</Label>
        <h2 data-heading className="mb-16 text-5xl font-bold tracking-tighter md:text-8xl">Things I&apos;ve <Em>shipped</Em></h2>
        {/* Each card sticks a little lower than the last, so they pile up as you scroll. */}
        <div>
          {projects.map((p, i) => (
            <article
              key={p.name}
              data-stack
              data-color={p.color}
              className="sticky mb-[28vh] flex h-[78vh] origin-top flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 will-change-transform last:mb-0 md:grid md:grid-cols-[1.5fr_1fr]"
              style={{ top: `calc(6rem + ${i * 0.9}rem)`, "--c": p.color ?? "#bef264" } as CSSProperties}
            >
              <a href={p.url} target="_blank" rel="noreferrer" data-cursor="View ↗" className="group relative block min-h-0 flex-1 overflow-hidden bg-zinc-900">
                {p.video ? (
                  // Plays only while the card is on screen (Motion); the screenshot shows until then.
                  <video data-clip src={p.video} poster={p.image} muted loop playsInline preload="none" aria-label={`${p.name} preview`} className="absolute inset-0 size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image ?? screenshot(p.url)} alt={`${p.name} preview`} decoding="async" className="absolute inset-0 size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105" />
                )}
                {!!p.tags?.length && (
                  <ul className="absolute bottom-4 left-4 flex flex-wrap gap-2 md:bottom-6 md:left-6">
                    {p.tags.map((t) => (
                      <li key={t} className="glass rounded-full px-3 py-1.5 font-mono text-xs text-white">{t}</li>
                    ))}
                  </ul>
                )}
              </a>
              <div className="relative flex flex-col justify-between gap-6 overflow-hidden border-t border-white/10 p-6 md:border-l md:border-t-0 md:p-10">
                {/* the project's own colour, glowing up from the corner of its panel */}
                <div aria-hidden className="pointer-events-none absolute -bottom-1/3 -right-1/3 size-[90%] rounded-full opacity-25 blur-3xl" style={{ background: "var(--c)" }} />
                <div className="relative">
                  <p className="font-mono text-xs text-zinc-400">
                    <span style={{ color: "var(--c)" }}>{String(i + 1).padStart(2, "0")}</span> / {String(projects.length).padStart(2, "0")}
                  </p>
                  <h3 className="mt-3 text-4xl font-bold tracking-tighter md:mt-6 md:text-6xl">{p.name}</h3>
                  <p className="mt-3 text-zinc-400 md:mt-4 md:text-lg">{p.description ?? new URL(p.url).host}</p>
                </div>
                {p.stat && (
                  <div className="relative">
                    <p className="flex items-baseline gap-3">
                      <span className="text-5xl font-bold tracking-tighter md:text-6xl" style={{ color: "var(--c)" }}>{p.stat[0]}</span>
                      <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">{p.stat[1]}</span>
                    </p>
                    <dl className="mt-6 hidden grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-white/10 pt-6 font-mono text-xs uppercase tracking-widest md:grid">
                      <dt className="text-zinc-500">Year</dt><dd className="text-zinc-200">{p.year}</dd>
                      <dt className="text-zinc-500">Role</dt><dd className="text-zinc-200">{p.role}</dd>
                    </dl>
                  </div>
                )}
                <div className="relative flex gap-3">
                  <a href={p.url} target="_blank" rel="noreferrer" data-magnetic className="rounded-full bg-lime-300 px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-[scale] hover:scale-105">
                    Live site ↗
                  </a>
                  {p.repo && (
                    <a href={p.repo} target="_blank" rel="noreferrer" className="glass rounded-full px-6 py-3 font-mono text-xs uppercase tracking-widest text-zinc-200 hover:text-white">
                      Code
                    </a>
                  )}
                </div>
              </div>
              <div data-dim aria-hidden className="pointer-events-none absolute inset-0 bg-black opacity-0" />
            </article>
          ))}
        </div>
      </section>

      <section id="wins" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-32 md:px-10 md:pb-48">
        <Label n="03">Achievements</Label>
        <h2 data-heading className="mb-16 text-5xl font-bold tracking-tighter md:text-8xl">Proof of <Em>work.</Em></h2>
        <div className="grid gap-6 md:grid-cols-6">
          {achievements.map((a, i) => (
            <article
              key={a.title}
              data-reveal
              className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 transition-[border-color,transform] duration-500 hover:-translate-y-1 hover:border-lime-300/50 ${
                ["md:col-span-4", "md:col-span-2", "md:col-span-3", "md:col-span-3"][i]
              }`}
            >
              <div className={`relative overflow-hidden ${i < 2 ? "aspect-[4/5] md:aspect-auto md:h-[26rem]" : "aspect-[16/10]"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.image} alt={a.title} decoding="async" className="absolute inset-0 size-full object-cover transition-[transform,opacity] duration-700 ease-out group-hover:scale-105" />
                {a.hoverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.hoverImage} alt="" decoding="async" className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                )}
                <p className="glass absolute left-5 top-5 rounded-full px-4 py-1.5 font-mono text-sm font-bold text-lime-300">
                  {a.rank} <span className="font-normal text-white/80">{a.of}</span>
                </p>
              </div>
              <div className="flex-1 border-t border-white/10 p-6">
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">{a.org}</p>
                <h3 className={`mt-2 font-semibold tracking-tight transition-colors group-hover:text-lime-300 ${i === 0 ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"}`}>{a.title}</h3>
                <p className="mt-2 max-w-md text-zinc-400">{a.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-32 md:px-10 md:pb-48">
        <Label n="04">Journey</Label>
        <div className="relative pl-8 md:pl-12">
          <div data-line className="absolute left-0 top-0 h-full w-px bg-gradient-to-b from-lime-300 via-lime-300/40 to-transparent" />
          {experience.map((e) => (
            <div key={e.when + e.role} data-reveal className="mb-16 last:mb-0">
              <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">{e.when}</p>
              <h3 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
                {e.role} <span className="text-zinc-500">@ {e.org}</span>
              </h3>
              <p className="mt-3 max-w-xl text-zinc-400">{e.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-white/10">
        <div className="mx-auto grid max-w-6xl gap-px md:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-14 text-center md:px-10">
              <p className="text-7xl font-bold tracking-tighter md:text-8xl">
                <span data-count={s.value}>{s.value}</span>
                <span className="text-lime-300">{s.suffix}</span>
              </p>
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-zinc-400">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="relative overflow-hidden px-4 py-40 text-center md:px-10 md:py-56">
        <div className="glow absolute inset-0 -z-10" />
        <DotText />
        <Label n="05">Contact</Label>
        <h2 data-heading className="text-6xl font-bold leading-[0.9] tracking-tighter md:text-[9vw]">
          Let&apos;s build<br /><Em>something.</Em>
        </h2>
        {/* DotText spells this out of dots; the real letters only show without WebGL or with reduced motion. */}
        <p className="mt-12">
          <a data-dots href={`mailto:${profile.email}`} className="inline-block whitespace-nowrap font-mono text-[5.2vw] font-bold leading-normal text-lime-300">
            {profile.email}
          </a>
        </p>
        <a href={`mailto:${profile.email}`} data-magnetic className="mt-8 inline-block rounded-full bg-white px-8 py-4 font-medium text-black transition-[scale] hover:scale-105">
          Say hello ↗
        </a>
        <p className="mt-4">
          <a href={`mailto:${profile.altEmail}`} className="font-mono text-xs text-zinc-400 hover:text-white">{profile.altEmail}</a>
        </p>
        <div className="mt-10 flex justify-center gap-8 font-mono text-xs uppercase tracking-widest text-zinc-400">
          {profile.socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="-my-3 py-3 hover:text-white">{s.label}</a>
          ))}
          <a href={profile.resume} className="-my-3 py-3 hover:text-white">Resume</a>
        </div>
      </section>

      <footer className="overflow-hidden px-4 pt-8 md:px-10">
        <div className="flex justify-between font-mono text-xs uppercase tracking-widest text-zinc-400">
          <span>© {profile.name}</span>
          <a href="#top" className="-my-3 py-3 hover:text-white">Back to top ↑</a>
        </div>
        <p aria-hidden className="pointer-events-none mt-6 whitespace-nowrap text-[16.4vw] font-bold leading-[0.75] tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_#3f3f46]">
          {profile.name.toUpperCase()}
        </p>
      </footer>
    </main>
  );
}

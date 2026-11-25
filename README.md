<h1 align="center">amritanshu.ts --build</h1>
<p align="center">My portfolio: the projects I've shipped, hackathon results and Model UN, with a 3D dot-text hero.</p>
<p align="center"><a href="https://amritanshu-portfolio-beryl.vercel.app"><img src="https://img.shields.io/badge/▶_VISIT-ff8c00?style=for-the-badge" alt="Visit"/></a></p>

<a href="https://amritanshu-portfolio-beryl.vercel.app"><img src=".github/preview.jpg" width="100%" alt="Portfolio intro: BUILD SUCCESSFUL"/></a>

## How it works
- **All content lives in [`lib/data.ts`](lib/data.ts):** profile, stack, projects, achievements, experience and stats.
- **Projects can come from Vercel.** Set `VERCEL_TOKEN` (and `VERCEL_TEAM_ID` for a team) and every Vercel project is listed automatically. Entries in `data.ts` with the same name override a project's description or tags, or hide it.
- **3D hero:** text drawn as particles with React Three Fiber.
- **Intro:** a compile-style loader with optional sound.

## Built with
Next.js · React · TypeScript · React Three Fiber · drei · Three.js · GSAP · Lenis

## Run it locally
```bash
npm install
npm run dev    # http://localhost:3000
```

<p align="center"><sub>Built by <a href="https://github.com/Amritanshu-nirjhar">Amritanshu Nirjhar</a> · more at the <a href="https://amritanshu-portfolio-beryl.vercel.app">portfolio ↗</a></sub></p>

// All site content lives here. Replace the TODO placeholders with your real info.

export const profile = {
  name: "Amritanshu",
  role: "CSE Student & Developer",
  tagline: "I build fast, good-looking things for the web.",
  bio: "I'm a CSE student at Newton School of Technology, Rishihood University. I build 3D web experiences people remember, chair Model UN committees, and placed 4th out of 860 teams at a national hackathon in my first year.",
  email: "amritanshu.nirjhar@gmail.com",
  altEmail: "amritanshu.n26025@nst.rishihood.edu.in",
  resume: "/resume.pdf", // TODO: drop your resume in /public
  socials: [
    { label: "GitHub", href: "https://github.com/Amritanshu-nirjhar" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/amritanshu-nirjhar-737bb0325/" },
  ],
};

export const stack = [
  "TypeScript", "React", "Next.js", "Node.js", "Tailwind", "Three.js",
  "PostgreSQL", "MongoDB", "Python", "Docker", "Git", "Vercel",
];

export type Project = {
  name: string;
  description?: string;
  url: string;
  repo?: string;
  tags?: string[];
  image?: string; // optional screenshot; defaults to a live screenshot of `url`
  video?: string; // optional short silent loop; the screenshot is its poster
  hide?: boolean; // hide a project pulled from Vercel
  year?: string;
  role?: string;
  stat?: [value: string, label: string]; // the one number that sums the project up
  color?: string; // the project's own colour: tints its card as it comes up
};

// Without VERCEL_TOKEN this list is shown as-is.
// With VERCEL_TOKEN every Vercel project is shown, and an entry here with the
// same `name` as a Vercel project overrides its fields (description, tags, hide...).
export const projects: Project[] = [
  { name: "East Vest", description: "Outerwear label joining the bandhgala collar and the mountain zip in one wool vest, with a 3D vest you can drag to turn and recolour.", url: "https://east-vest-outerwear.vercel.app", image: "/projects/east-vest.jpg", video: "/projects/east-vest.mp4", tags: ["Three.js", "GSAP", "WebGL"], year: "Dec 2026", role: "Design & 3D development", stat: ["8", "vests in Collection 01"], color: "#a8c6a4" },
  { name: "The Course of Empire", description: "Thomas Cole's paintings as one scroll: three canvases, one city, its whole life from rise to ruin.", url: "https://course-of-empire-silk.vercel.app", image: "/projects/course-of-empire.jpg", video: "/projects/course-of-empire.mp4", tags: ["React", "Canvas", "Vite"], year: "Dec 2026", role: "Design & development", stat: ["3", "paintings, one scroll"], color: "#e0b860" },
  { name: "Mirror City", description: "A 3D digital twin of Sumida, Tokyo, built from open public data: every building, its flood and quake hazard, and simulations for floods, evacuation, transit and rooftop solar.", url: "https://mirror-city-delta.vercel.app", image: "/projects/mirror-city.jpg", video: "/projects/mirror-city.mp4", tags: ["React", "CesiumJS", "Python"], year: "Nov 2026", role: "Data, 3D & full stack", stat: ["4", "city simulations on open data"], color: "#7fa8ff" },
  { name: "Pergamon", description: "The infinite shelf: a scroll-driven 3D library of 29 books that changed how we think, with the classics free to read in your browser.", url: "https://pergamon-beta.vercel.app", image: "/projects/pergamon.jpg", video: "/projects/pergamon.mp4", tags: ["Three.js", "GLSL", "GSAP"], year: "Nov 2026", role: "Design & 3D development", stat: ["29", "books on the shelf"], color: "#e48a4e" },
  { name: "Odyssey", description: "A scroll-driven 3D journey from Earth to the event horizon of Sagittarius A*.", url: "https://odyssey-sable-nine.vercel.app", image: "/projects/odyssey.jpg", video: "/projects/odyssey.mp4", tags: ["Three.js", "GSAP", "WebGL"], year: "Sep 2026", role: "Design & 3D development", stat: ["26,000", "light-years, one scroll"], color: "#6fa8ff" },
  { name: "Lila Worlds", description: "Studio site for a Bengaluru team building playable worlds for Fortnite, Roblox and Meta Quest.", url: "https://lila-worlds.vercel.app", image: "/projects/lila-worlds.jpg", video: "/projects/lila-worlds.mp4", tags: ["Three.js", "GSAP"], year: "Oct 2026", role: "Studio site, design & build", stat: ["3", "platforms: Fortnite, Roblox, Quest"], color: "#c9c9d4" },
  { name: "The Product Guys", description: "Five minutes of product management a day: short lessons, product teardowns and a library worth keeping.", url: "https://productguys.arthakram.in", image: "/projects/product-guys.jpg", video: "/projects/product-guys.mp4", tags: ["Next.js", "Three.js", "GSAP"], year: "Nov 2026", role: "Product, design & build", stat: ["5", "minutes of product a day"], color: "#ff7a3d" },
  { name: "Zero", description: "Learn. Build. Get hired. A career platform concept: pick a role, ship real-world projects, get matched with jobs.", url: "https://zero-pink-sigma.vercel.app", image: "/projects/zero.jpg", video: "/projects/zero.mp4", tags: ["Next.js"], year: "Oct 2026", role: "Product concept & build", stat: ["6", "career tracks"], color: "#4fbf86" },
];

export const achievements = [
  {
    rank: "Chair",
    of: "person",
    title: "Model United Nations",
    org: "Chairperson & Executive Board · Delhi NCR",
    text: "Chaired committees from UNCSW to WHO across the Delhi NCR MUN circuit, and still chairing regularly.",
    image: "/achievements/mun-awards.jpg",
  },
  {
    rank: "1st",
    of: "place",
    title: "E-Summit ’26",
    org: "eCell, Netaji Subhas University of Technology",
    text: "Won first position at NSUT's flagship entrepreneurship summit.",
    image: "/achievements/nsut-trophy.jpg",
    hoverImage: "/achievements/nsut-certificates.jpg",
  },
  {
    rank: "#4",
    of: "/ 860 teams",
    title: "Hack Synapse 2026",
    org: "IEEE · 36-hour national hackathon · MITS-DU Gwalior",
    text: "Podium finish out of 860 teams, and the only first-year team in the top 16.",
    image: "/achievements/hack-synapse.jpg",
  },
  {
    rank: "Top 5",
    of: "finish",
    title: "Product Paradox · INTERFACE ’26",
    org: "Department of Management, BITS Pilani",
    text: "Product strategy competition run by The Tech Geeks Club at BITS Pilani.",
    image: "/achievements/bits-certificate.jpg",
  },
];

export const experience = [
  { when: "2026 — Now", role: "CSE Student", org: "Newton School of Technology, Rishihood University", text: "Studying CSE while shipping real products on the side." },
  { when: "2026", role: "Hackathon & product circuit", org: "IEEE · NSUT · BITS Pilani", text: "A podium at an 860-team national hackathon, a first place at NSUT and a top 5 at BITS Pilani, in my first year." },
  { when: "2024 — Now", role: "Chairperson & Executive Board", org: "Model United Nations circuit", text: "Chairing committees like UNCSW and WHO: running debate, keeping order and judging delegates." },
];

export const stats = [
  { value: projects.length, suffix: "", label: "Projects live" },
  { value: 3, suffix: "", label: "Podium & top-5 finishes" },
  { value: 860, suffix: "", label: "Teams in my biggest hackathon" },
];

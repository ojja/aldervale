"use client";

// Aldervale: a fictional premium residential developer. This page is an Ojja
// Lab concept study: the fixed CityScene canvas sits under the hero and the
// three "chapter" panels (#estate-sky drives the camera scrub), then the solid
// sections (#estate-ground) slide over it and the renderer pauses.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CityScene from "./CityScene";

gsap.registerPlugin(ScrollTrigger);

const STATS = [
  // Mock figures: Aldervale is fictional (stated in the footer).
  { value: 12, format: (v: number) => `${Math.round(v)}`, label: "districts master planned" },
  { value: 4800, format: (v: number) => Math.round(v).toLocaleString("en-US"), label: "homes delivered" },
  { value: 26000, format: (v: number) => Math.round(v).toLocaleString("en-US"), label: "street trees planted" },
  { value: 96.4, format: (v: number) => v.toFixed(1) + "%", label: "occupancy after year one" },
];

// The imagery is rendered by CityScene from the same procedural city (three
// camera vantage points captured at startup), so every visual shares one world.
const DEVELOPMENTS = [
  {
    name: "Northgate Quarter",
    meta: "Cairo East, 1,240 homes",
    status: "Selling now",
    alt: "Night render of the Northgate Quarter district from above",
    w: 1200,
    h: 800,
    wide: true,
  },
  {
    name: "Cypress Row",
    meta: "New Alamein, 380 townhouses",
    status: "Under construction",
    alt: "Night render of a tree-lined street in Cypress Row",
    w: 900,
    h: 560,
    wide: false,
  },
  {
    name: "The Meridian Tower",
    meta: "Downtown, 92 residences",
    status: "Completing 2027",
    alt: "Night render looking up at the Meridian Tower",
    w: 900,
    h: 560,
    wide: false,
  },
];

const CHAPTERS = [
  {
    title: "Planned from the sidewalk up.",
    body: "Every district begins as a walking grid: short blocks, wide pavements, corners that give a bakery a reason to open.",
    side: "end",
  },
  {
    title: "Daylight is a floor plan decision.",
    body: "Towers are spaced and stepped so morning light reaches the street, and most homes see sky in two directions.",
    side: "start",
  },
  {
    title: "One tree for every front door.",
    body: "Streets are planted before homes are sold. The canopy grows with the district and shades the walk to school.",
    side: "end",
  },
];

export default function AldervalePage() {
  const root = useRef<HTMLDivElement>(null);
  const [renders, setRenders] = useState<string[]>([]);

  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      // Headless previews throttle rAF; exposing gsap lets tooling pump ticks.
      (window as unknown as { __gsap?: typeof gsap }).__gsap = gsap;
    }
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Hero entrance: masked line rise, then the quieter elements fade in.
        gsap.from(".hero-line", { yPercent: 112, duration: 1.1, stagger: 0.12, ease: "power4.out", delay: 0.25 });
        gsap.from(".hero-fade", { opacity: 0, y: 16, duration: 0.9, stagger: 0.1, delay: 0.9, ease: "power2.out" });

        // Chapter panels surface as their stretch of the camera path arrives.
        gsap.utils.toArray<HTMLElement>(".chapter-panel").forEach((el) => {
          gsap.fromTo(
            el,
            { opacity: 0, y: 48 },
            {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 78%", toggleActions: "play none none reverse" },
            },
          );
        });

        // Ground-section reveals.
        gsap.utils.toArray<HTMLElement>(".rise").forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 36,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });
        gsap.utils.toArray<HTMLElement>(".unclip").forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(100% 0 0 0)" },
            {
              clipPath: "inset(0% 0 0 0)",
              duration: 1.1,
              ease: "power4.inOut",
              scrollTrigger: { trigger: el, start: "top 82%" },
            },
          );
        });

        // Stat counters run once when the band scrolls in.
        gsap.utils.toArray<HTMLElement>(".stat-num").forEach((el, i) => {
          const stat = STATS[i];
          const state = { v: 0 };
          gsap.to(state, {
            v: stat.value,
            duration: 1.6,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 88%" },
            onUpdate: () => (el.textContent = stat.format(state.v)),
          });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="relative bg-[#070a12] text-[#e8ecf4] selection:bg-[#e8a34c] selection:text-[#150d02]"
      style={{ fontFamily: "var(--font-estate), sans-serif" }}
    >
      <CityScene onSnapshots={setRenders} />

      {/* ---- Nav ---- */}
      <header className="hero-fade fixed inset-x-0 top-0 z-40">
        <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6 md:px-10">
          <a href="#top" className="text-sm font-semibold tracking-[0.28em]">
            ALDERVALE
          </a>
          <div className="hidden items-center gap-8 text-sm text-[#aab3c5] md:flex">
            <a href="#developments" className="transition-colors hover:text-[#e8ecf4]">
              Developments
            </a>
            <a href="#approach" className="transition-colors hover:text-[#e8ecf4]">
              Approach
            </a>
            <a href="#contact" className="transition-colors hover:text-[#e8ecf4]">
              Contact
            </a>
          </div>
          <a
            href="#contact"
            className="bg-[#e8a34c] px-4 py-2 text-sm font-medium text-[#150d02] transition-transform hover:-translate-y-px active:scale-[0.98]"
          >
            Book a viewing
          </a>
        </nav>
      </header>

      {/* ---- Sky: hero + chapters, the camera's scroll span ---- */}
      <div id="estate-sky" className="relative z-10">
        <section id="top" className="relative flex min-h-[100dvh] items-end">
          <div className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-[#070a12] via-[#070a12]/55 to-transparent" />
          <div className="relative mx-auto w-full max-w-[1400px] px-6 pb-20 md:px-10 md:pb-24">
            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl">
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block">Streets worth</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block">staying on.</span>
              </span>
            </h1>
            <p className="hero-fade mt-6 max-w-xl text-base leading-relaxed text-[#aab3c5] md:text-lg">
              Aldervale plans and builds residential districts around daylight, tree cover and a five-minute walk to
              everything daily.
            </p>
            <div className="hero-fade mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#contact"
                className="bg-[#e8a34c] px-6 py-3 text-sm font-medium text-[#150d02] transition-transform hover:-translate-y-px active:scale-[0.98]"
              >
                Book a viewing
              </a>
              <a
                href="#developments"
                className="border border-white/20 px-6 py-3 text-sm font-medium text-[#e8ecf4] transition-colors hover:border-white/45"
              >
                Explore developments
              </a>
            </div>
          </div>
        </section>

        <div id="approach">
          {CHAPTERS.map((c) => (
            <section key={c.title} className="flex min-h-[120vh] items-center">
              <div
                className={`mx-auto flex w-full max-w-[1400px] px-6 md:px-10 ${
                  c.side === "end" ? "justify-end" : "justify-start"
                }`}
              >
                <div className="chapter-panel max-w-md border border-white/10 bg-[#070a12]/70 p-8 backdrop-blur-md md:p-10">
                  <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{c.title}</h2>
                  <p className="mt-4 leading-relaxed text-[#aab3c5]">{c.body}</p>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* ---- Ground: solid content that covers the canvas ---- */}
      <div id="estate-ground" className="relative z-20 border-t border-white/10 bg-[#070a12]">
        <section id="developments" className="mx-auto max-w-[1400px] px-6 py-28 md:px-10 md:py-36">
          <h2 className="rise max-w-2xl text-4xl font-semibold tracking-tight md:text-6xl">Current developments.</h2>
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
            {DEVELOPMENTS.map((d, i) => (
              <article key={d.name} className={d.wide ? "md:col-span-7 md:row-span-2" : "md:col-span-5"}>
                <div className="unclip overflow-hidden" style={{ aspectRatio: `${d.w} / ${d.h}` }}>
                  {renders[i] ? (
                    // Rendered at runtime by CityScene from the 3D city; a data
                    // URL, so the repo's <img> convention applies.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={renders[i]}
                      alt={d.alt}
                      width={d.w}
                      height={d.h}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                  ) : (
                    // Placeholder while the scene boots (or when WebGL is unavailable).
                    <div className="h-full w-full bg-[#0d1119]" />
                  )}
                </div>
                <div className="rise mt-4 flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight">{d.name}</h3>
                    <p className="mt-1 text-sm text-[#aab3c5]">{d.meta}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[#e8a34c]" style={{ fontFamily: "var(--font-geist-mono)" }}>
                    {d.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-white/10">
          <dl className="mx-auto grid max-w-[1400px] grid-cols-2 md:grid-cols-4 md:divide-x md:divide-white/10">
            {STATS.map((s) => (
              <div key={s.label} className="px-6 py-12 md:px-10 md:py-16">
                <dd
                  className="stat-num text-4xl font-semibold tracking-tight md:text-5xl"
                  style={{ fontFamily: "var(--font-geist-mono)" }}
                >
                  {s.format(s.value)}
                </dd>
                <dt className="mt-2 text-sm text-[#aab3c5]">{s.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section id="contact" className="mx-auto max-w-[1400px] px-6 py-28 md:px-10 md:py-36">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
            <h2 className="rise text-4xl font-semibold tracking-tight md:text-6xl">
              See it from
              <br />
              the street.
            </h2>
            <div className="rise flex flex-col justify-end gap-2 text-[#aab3c5] md:items-end md:text-right">
              <p className="text-[#e8ecf4]">Sales gallery, Northgate Quarter</p>
              <p>Open daily, 10:00 to 19:00</p>
              <p>+20 100 233 4718</p>
              <a href="#contact" className="mt-4 inline-block w-fit bg-[#e8a34c] px-6 py-3 text-sm font-medium text-[#150d02] transition-transform hover:-translate-y-px active:scale-[0.98] md:self-end">
                Book a viewing
              </a>
            </div>
          </div>
        </section>

        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between md:px-10">
            <p className="max-w-xl text-sm leading-relaxed text-[#7d8698]">
              Aldervale is a fictional developer. This page is a concept study by Ojja: a procedural Three.js city with
              GSAP scroll choreography.
            </p>
            <div className="flex items-center gap-6 text-sm">
              <a href="https://ojja.dev" className="text-[#e8ecf4] underline-offset-4 transition-colors hover:text-[#e8a34c] hover:underline">
                Ojja studio
              </a>
              <a href="https://github.com/ojja" className="text-[#e8ecf4] underline-offset-4 transition-colors hover:text-[#e8a34c] hover:underline">
                GitHub
              </a>
              <a
                href="https://github.com/ojja/aldervale"
                className="text-[#e8ecf4] underline-offset-4 transition-colors hover:text-[#e8a34c] hover:underline"
              >
                Source
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

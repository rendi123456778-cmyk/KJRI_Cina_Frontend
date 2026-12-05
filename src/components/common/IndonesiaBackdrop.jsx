import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Foto asli disimpan di public/bg/<id>.jpg
const slides = [
  { id: "peta", color: "#0c4a6e" },
  { id: "bali", color: "#4c1d95" },
  { id: "raja-ampat", color: "#0284c7" },
  { id: "bromo", color: "#1e3a8a" },
  { id: "borobudur", color: "#0f766e" },
];

// Background foto bergantian, tanpa tulisan nama tempat
export default function IndonesiaBackdrop({ children, className = "", interval = 6000 }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), interval);
    return () => window.clearTimeout(timer);
  }, [index, paused, interval]);

  const go = (next) => setIndex((next + slides.length) % slides.length);

  function move(event) {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", (event.clientX - box.left) / box.width - 0.5);
    event.currentTarget.style.setProperty("--my", (event.clientY - box.top) / box.height - 0.5);
  }

  return (
    <section className={`backdrop relative isolate overflow-hidden text-white ${className}`} onMouseMove={move}>
      {slides.map(({ id, color }, i) => (
        <div
          key={id}
          aria-hidden="true"
          className={`backdrop-slide ${i === index ? "is-active" : ""}`}
          style={{ backgroundColor: color }}
        >
          <div className="backdrop-art">
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(/bg/${id}.jpg)` }} />
          </div>
        </div>
      ))}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/70 via-slate-950/35 to-slate-950/10" />
      {children}
      <div
        className="absolute inset-x-0 bottom-4 flex flex-wrap items-center justify-center gap-2 px-4"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <button type="button" aria-label="Sebelumnya" onClick={() => go(index - 1)} className="rounded-full bg-black/40 p-2 hover:bg-black/60">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Background ${i + 1}`}
            aria-pressed={i === index}
            onClick={() => go(i)}
            className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-white" : "w-2.5 bg-white/50 hover:bg-white"}`}
          />
        ))}
        <button type="button" aria-label="Berikutnya" onClick={() => go(index + 1)} className="rounded-full bg-black/40 p-2 hover:bg-black/60">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
import type { ReactNode } from "react";
import type { Guide } from "../src/content/guides";

/** Guides, all shown in full, each in its own compact card. Guides that matter in today's weather come first and are marked. */
export function Guides({ id, title, guides, today, note, intro }: { id: string; title: string; guides: Guide[]; today: string; note: string; intro?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <h2 id={id} className="m-0 font-display text-[1.45rem] leading-tight tracking-[-0.03em]">
        {title}
      </h2>
      {intro}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
        {guides.map((g) => (
          <article key={g.id} className={`rounded-3xl bg-panel p-4 sm:p-5 ${g.today ? "border-2 border-accent" : "border border-line"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m-0 min-w-0 flex-1 text-[1rem] font-bold leading-snug">{g.title}</h3>
              {g.today && <span className="shrink-0 rounded-full bg-sun px-2.5 py-0.5 text-[.75rem] font-bold text-ink">{today}</span>}
            </div>
            {g.today && <p className="m-0 mt-1 text-[.85rem] text-ink2">{g.today}</p>}
            <ul className="m-0 mt-3 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
              {g.points.map((p) => (
                <li key={p} className="flex gap-2 text-[.88rem] leading-snug">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-px size-4 shrink-0 text-[#15803d]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                  <span className="min-w-0">{p}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="m-0 text-[.85rem] text-ink2">{note}</p>
    </section>
  );
}

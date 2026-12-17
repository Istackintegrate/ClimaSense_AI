import type { ReactNode } from "react";
import type { Guide } from "../src/content/guides";

/** A card of guides, all shown in full. Guides that matter in today's weather come first and are marked. */
export function Guides({ id, title, guides, today, note, intro }: { id: string; title: string; guides: Guide[]; today: string; note: string; intro?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-3xl bg-panel p-5 sm:p-6">
      <h2 id={id} className="m-0 mb-4 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      {intro}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        {guides.map((g) => (
          <article key={g.id} className={`rounded-2xl border p-4 sm:p-5 ${g.today ? "border-accent bg-white" : "border-line bg-paper"}`}>
            <h3 className="m-0 text-[1.05rem] font-bold">{g.title}</h3>
            {g.today && (
              <p className="m-0 mt-1.5 flex flex-wrap items-center gap-2 text-[.9rem] text-ink2">
                <span className="rounded-full bg-sun px-2.5 py-0.5 text-[.75rem] font-bold text-ink">{today}</span>
                {g.today}
              </p>
            )}
            <ul className="m-0 mt-3 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0">
              {g.points.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#15803d]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                  <span className="min-w-0">{p}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="m-0 mt-4 text-[.85rem] text-ink2">{note}</p>
    </section>
  );
}

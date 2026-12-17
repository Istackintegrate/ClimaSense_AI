import type { ReactNode } from "react";
import type { Guide } from "../src/content/guides";

/** A card of fold-out guides. Guides that matter in today's weather come first and are marked; the most important one starts open. */
export function Guides({ id, title, guides, today, note, intro }: { id: string; title: string; guides: Guide[]; today: string; note: string; intro?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-3xl bg-panel p-5 sm:p-6">
      <h2 id={id} className="m-0 mb-4 font-display text-[1.2rem] leading-tight tracking-[-0.02em]">
        {title}
      </h2>
      {intro}
      <div className="grid gap-3">
        {guides.map((g, n) => (
          <details key={g.id} open={n === 0 && !!g.today} className="group rounded-2xl border border-line bg-paper open:bg-white">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{g.title}</span>
                {g.today && (
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[.85rem] text-ink2">
                    <span className="rounded-full bg-sun px-2 py-0.5 text-[.75rem] font-bold text-ink">{today}</span>
                    {g.today}
                  </span>
                )}
              </span>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 text-accent transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <ul className="m-0 grid list-none gap-2.5 px-4 pb-4 pt-0">
              {g.points.map((p) => (
                <li key={p} className="flex gap-2.5">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#15803d]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <p className="m-0 mt-4 text-[.85rem] text-ink2">{note}</p>
    </section>
  );
}

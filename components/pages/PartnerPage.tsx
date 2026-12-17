import Link from "next/link";
import { ImpactNumbers } from "./ImpactNumbers";

const CONTACT = "isahstack@gmail.com";
const mail = (subject: string) => `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}`;

const OFFER = [
  { title: "Early warnings people act on", text: "Heat, Harmattan dust, cold nights, storms and dry spells, each turned into a clear instruction and the hours it applies, not a number to interpret." },
  { title: "Field decisions for smallholders", text: "When to plant, spray, water and dry the harvest, crop water need from FAO-56 evapotranspiration, and livestock heat stress." },
  { title: "Climate and health", text: "Stay-indoors warnings and advice for people who are ill, older people, babies, pregnant women and people with asthma, sickle cell or heart conditions." },
  { title: "Hausa first", text: "Every screen, alert and email in Hausa and English, with read-aloud for people who don't read easily." },
  { title: "Built for weak connections", text: "Installs like an app, opens offline with the last reading, shares to WhatsApp, and sends a free morning email." },
  { title: "Inside AI assistants", text: "A live connector lets Claude answer weather, farm and health questions from the same verified data." },
];

const WAYS = [
  { title: "Fund a pilot", text: "Roll ClimaSense out across chosen local government areas with SMS or WhatsApp alerts, community training and an independent impact study.", cta: "Discuss a pilot" },
  { title: "Sponsor alerts for your communities", text: "Your programme's farmers, households or clinics receive daily warnings in Hausa, branded with your support, with reach reported monthly.", cta: "Sponsor alerts" },
  { title: "Data and research partnership", text: "Daily and historical climate exposure by local government area (heat days, dust, rainfall onset, dry spells) to line up with your programme or health data.", cta: "Request data access" },
  { title: "Government and agencies", text: "A state climate dashboard and monthly bulletin for agriculture, health and emergency management.", cta: "Talk to us" },
];

const ROADMAP = [
  { when: "Live now", items: ["Weather, warnings and daily decisions", "Farmers and Health pages", "Free morning email in Hausa and English", "Connector for AI assistants"] },
  { when: "Next", items: ["Open climate data for all 34 Katsina local government areas", "Interactive risk map", "Downloads in Excel and other formats"] },
  { when: "With funding", items: ["SMS and WhatsApp alerts for people without email", "Data API and printable bulletins", "Expansion across the North-West"] },
];

export function PartnerPage() {
  return (
    <main>
      <section className="mx-auto max-w-[1180px] px-4 pb-10 pt-12 sm:px-6">
        <p className="m-0 font-semibold text-accent">For funders, NGOs and research partners</p>
        <h1 className="m-0 mt-3 max-w-[18ch] font-display text-[clamp(2.8rem,9vw,5.2rem)] font-normal leading-[1] tracking-[-0.01em] text-frost">
          Climate intelligence that reaches the people who need it most.
        </h1>
        <p className="m-0 mt-5 max-w-[62ch] text-[1.15rem] text-ink2">
          ClimaSense turns live weather and climate data into plain decisions for farmers, families and health workers in Northern Nigeria, in Hausa and English, and makes the
          underlying data open to the organisations working with them.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={mail("Partnering with ClimaSense")} className="inline-flex min-h-12 items-center rounded-full bg-frost px-6 font-semibold text-[#0a1330] no-underline">
            Partner with us
          </a>
          <Link href="/" className="inline-flex min-h-12 items-center rounded-full border border-line bg-panel px-6 font-semibold text-ink no-underline">
            See the live service
          </Link>
        </div>
      </section>

      <section aria-labelledby="h-impact" className="mx-auto max-w-[1180px] px-4 pb-12 sm:px-6">
        <h2 id="h-impact" className="m-0 mb-4 text-[1.1rem] font-semibold">Live, from the service</h2>
        <ImpactNumbers />
      </section>

      <section aria-labelledby="h-why" className="mx-auto grid max-w-[1180px] gap-8 px-4 pb-14 sm:px-6 md:grid-cols-[1fr_1.2fr]">
        <h2 id="h-why" className="m-0 font-display text-[clamp(2rem,6vw,3rem)] font-normal leading-[1.05] text-frost">
          The weather decides the season. Most people get the warning too late, or in the wrong language.
        </h2>
        <div className="grid gap-4 text-[1.05rem] text-ink2">
          <p className="m-0">
            Harvests across the Sudan savanna depend on when the rains start and whether a dry spell follows. The Harmattan brings months of dust and cold nights; the hot season
            brings dangerous heat. Each carries real costs for crops, livestock and health.
          </p>
          <p className="m-0">
            Good forecasts exist, but they arrive as numbers, in English, on channels many households don't use. ClimaSense closes that gap: it reads the forecast for each place
            and says what to do, when, and who should take care.
          </p>
        </div>
      </section>

      <section aria-labelledby="h-offer" className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6">
        <h2 id="h-offer" className="m-0 mb-5 text-[1.1rem] font-semibold">What ClimaSense already does</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OFFER.map((o) => (
            <article key={o.title} className="rounded-2xl border border-line bg-panel px-5 py-5">
              <h3 className="m-0 text-[1.1rem] font-semibold text-frost">{o.title}</h3>
              <p className="m-0 mt-2 text-ink2">{o.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-ways" className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6">
        <h2 id="h-ways" className="m-0 font-display text-[clamp(2rem,6vw,3rem)] font-normal leading-[1.05] text-frost">
          Ways to work together
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {WAYS.map((w) => (
            <article key={w.title} className="flex flex-col rounded-2xl border border-line bg-panel px-5 py-5">
              <h3 className="m-0 text-[1.15rem] font-semibold">{w.title}</h3>
              <p className="m-0 mt-2 flex-1 text-ink2">{w.text}</p>
              <a href={mail(`ClimaSense: ${w.title}`)} className="mt-4 inline-flex min-h-11 w-fit items-center rounded-full border border-line px-4 font-semibold text-accent no-underline">
                {w.cta}
              </a>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-roadmap" className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6">
        <h2 id="h-roadmap" className="m-0 mb-5 text-[1.1rem] font-semibold">Roadmap</h2>
        <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
          {ROADMAP.map((r, i) => (
            <li key={r.when} className="rounded-2xl border border-line bg-panel px-5 py-5">
              <p className="m-0 flex items-center gap-2 font-semibold text-frost">
                <span className="grid size-7 place-items-center rounded-full bg-frost text-[.85rem] text-[#0a1330]">{i + 1}</span>
                {r.when}
              </p>
              <ul className="m-0 mt-3 grid gap-1.5 pl-5 text-ink2">
                {r.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="h-methods" className="mx-auto grid max-w-[1180px] gap-6 px-4 pb-14 sm:px-6 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel px-5 py-5">
          <h2 id="h-methods" className="m-0 text-[1.1rem] font-semibold">Methods and sources</h2>
          <ul className="m-0 mt-3 grid gap-2 pl-5 text-ink2">
            <li>Forecasts and history from Open-Meteo (CC BY 4.0), combining ECMWF and national weather models; air quality and dust from CAMS.</li>
            <li>Every warning and decision is a published, tested rule on those readings, so results can be checked and reproduced.</li>
            <li>AI-written summaries are only shown if every number in them matches the data.</li>
            <li>Advice is general guidance, never a diagnosis or a substitute for extension officers or health workers.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-panel px-5 py-5">
          <h2 className="m-0 text-[1.1rem] font-semibold">Privacy and data protection</h2>
          <ul className="m-0 mt-3 grid gap-2 pl-5 text-ink2">
            <li>Only an email address and chosen place are stored for alerts, with double opt-in.</li>
            <li>Unsubscribing deletes the address at once.</li>
            <li>Published figures are counts only; no personal data is shared with partners.</li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-line bg-[linear-gradient(120deg,rgba(142,197,255,.18),rgba(255,211,107,.12))] px-6 py-8 sm:px-10">
          <h2 className="m-0 max-w-[22ch] font-display text-[clamp(2rem,6vw,3rem)] font-normal leading-[1.05] text-frost">Built in Katsina, ready to scale across the Sahel.</h2>
          <p className="m-0 mt-3 max-w-[60ch] text-ink2">
            ClimaSense is developed by Istack Integrated Solutions Ltd., Katsina, Nigeria. We welcome conversations with funders, NGOs, researchers and government.
          </p>
          <a href={mail("Partnering with ClimaSense")} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-frost px-6 font-semibold text-[#0a1330] no-underline">
            {CONTACT}
          </a>
        </div>
      </section>
    </main>
  );
}

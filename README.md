# ClimaSense AI

Live weather for any city, with a plain-language report, plus an MCP connector so Claude can answer "what's the weather in Katsina?" from real readings.

Next.js (App Router) + Tailwind CSS. Weather data: Open-Meteo (no key). Report writer: Claude via the Anthropic API (optional).

## Structure

Built on the backend guideline: thin handlers, logic in services, data access in repositories, shared plumbing in `core`.

```
app/                    pages and thin route files (api/weather, api/mcp, api/health)
components/             React + Tailwind UI
src/
  handlers/             request in -> checks -> service -> response out
  services/             weather, report (+ grounding check), MCP protocol
  repositories/         Open-Meteo, Anthropic, report cache (all outside access)
  schemas/              input validation (unknown fields rejected)
  models/               shared types
  core/                 config, errors, logger, rate limit, http helpers
  ui/                   pure helpers used by the page
tests/unit  tests/integration  tests/eval
docs/openapi.json       API reference
```

## Run

```
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev
npm test                     # unit + integration + eval
npm run typecheck
```

## Environment

See `.env.example`. Nothing is required. Without `ANTHROPIC_API_KEY` the page shows an "Auto report" written from the same data. Set the key in the Vercel dashboard only, never in git.

## The AI report

Claude cannot be trained from this repo. The report is controlled instead:
the prompt only allows numbers from the data, every AI answer must pass a grounding check (any number or clock time not in the data rejects it), and any failure falls back to the rule-based report. `npm run eval` runs the scenarios and prints a scorecard.

## Security

Input validated with strict schemas; per-caller rate limits (429); body and batch caps on MCP; fixed upstream hosts (no SSRF); consistent errors with no internals; request ids in logs; secrets never logged; no CORS on the MCP endpoint; security headers and CSP in `next.config.mjs`; optional `MCP_TOKEN`. There are no user accounts or database, so ownership checks and migrations do not apply.

## Accessibility

Built to work for everyone: colour contrast at least 4.5:1 (search box is solid white), every control at least 44px tall, text in rem so it grows with the phone's text size (checked at 200%), no sideways scrolling from 320px phones to wide screens, screen-reader descriptions for the hourly and 3-day charts, a status line announced when the weather changes, a skip link, visible keyboard focus, reduced-motion and high-contrast mode support. The search box also takes coordinates ("12.99, 7.60"), and shared links with tracking extras (utm_, fbclid, gclid, ref) still work.

## Weather animations

The header shows an animated scene for the current weather: sunny, night, cloudy, rain, storm, snow and fog, plus a frost layer when it feels 10°C or colder and a heat shimmer at 35°C or hotter. Animations are decorative (hidden from screen readers), stop when the phone asks for reduced motion, and can be paused with the button in the header (remembered on the device).

## Claude connector

Add `https://<your-domain>/api/mcp` as a custom connector (no sign-in). Tools: `get_current_weather`, `get_forecast`. `/mcp` also works.

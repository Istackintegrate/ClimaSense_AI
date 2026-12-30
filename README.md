# ClimaSense AI

Weather that tells people in Northern Nigeria what to do, not only what the numbers are: live readings, heat and Harmattan dust alerts, yes/no decisions for the day, English and Hausa with read-aloud, offline use, WhatsApp sharing, a free morning email, and an MCP connector.

Pages:

- `/` Weather: the live reading, warnings, health and today's decisions.
- `/farmers` Farmers: planting, watering (crop water loss from FAO-56 ET0), spraying, drying, livestock heat, a crop calendar, and guides for watering, planting seeds, solar panels and pumps, and working safely in the field.
- `/health` Health: who should take care today, a seasonal risk calendar, and guides for asthma, sickle cell, heart problems and blood pressure, older people and babies, and weather changes.

Location sharing: "Share location" on the weather page gives a 6-character code (always with a digit, e.g. KT4 F7Q) and a link (`/#s=CODE`). Anyone can type the code into the search box or the "Open a shared location" box to see the weather there. The exact location (5 decimals, about 1 m, so the Google Maps link is accurate) is stored in the `shares` table (migration `002_shares`), and removed when it expires (1 hour, 1 day or 3 days) or when the sharer taps Stop sharing. API: `POST /api/shares`, `GET /api/shares/{code}`, `DELETE /api/shares/{code}` with the owner token.

The weather picture changes with the weather: a blazing sun and rising heat waves with an orange sky on hot days, blowing dust and a sandy sky in heavy Harmattan, frost on cold days, gusts when windy, rain with splashes, lightning in storms, and the moon at night. Labels such as "Hot" or "Harmattan dust" sit under the conditions.

Admin dashboard: `/admin`, signed in with `ADMIN_PASSWORD` (12-hour session signed with `APP_SECRET`). It shows page views, unique visitors, countries (from Vercel's `x-vercel-ip-country`) and pages for 7, 30 or 90 days. Pages send one small count per view to `POST /api/visit`; only day, country, page and a salted daily hash of a random browser id are stored (tables `visits`, `visitor_days`), never IPs. Bots are skipped.

Guides are in `src/content/guides.ts`; the live weather marks which matter today. Both pages refresh themselves every ten minutes and when the phone returns to the tab.

Next.js (App Router) + Tailwind CSS. Weather data: Open-Meteo (no key). Report writer: Claude via the Anthropic API (optional).

## Structure

Built on the backend guideline: thin handlers, logic in services, data access in repositories, shared plumbing in `core`.

```
app/                    pages (/, /farmers, /health) and thin route files (api/weather, api/mcp, api/health, api/stats, api/subscriptions, api/cron)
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

## What makes it different

- **Harmattan dust and air quality**: dust (µg/m³) and US AQI from Open-Meteo's air-quality service, with plain advice (cover nose and mouth, keep people with asthma indoors, drive with headlights). Haze bands: under 50 clear, 50–150 light, 150–400 heavy, 400+ very heavy.
- **Heat safety**: warns when it feels 32°C or more (41°C danger, 54°C extreme) and lists the cooler daylight hours today and tomorrow.
- **Today's decisions**: yes / take care / no, with a reason, for drying clothes, working or exercising outside, road travel and solar panels.
- **For farmers**: rain in the last and next 7 days, topsoil moisture, and advice on planting (about 20 mm of rain with more coming), spraying (calm, dry, not too hot) and drying harvest. General guidance, not a replacement for an extension officer.
- **English and Hausa** for the whole page and the report, with a Listen button (uses the phone's voice; Hausa voices are rare, so the default voice may read). Hausa wording needs a review by a native speaker.
- **12-hour clock** everywhere people read times (6:12 PM, 6:12 na yamma). API fields keep HH:MM.
- **Works on weak connections**: installs like an app, opens offline after the first visit, and shows the last reading labelled as offline.
- **Send on WhatsApp** (and the phone's share sheet) with a short summary and a link.
- **In Claude**: the connector adds `get_local_advice` for all of the above.

All advice is plain rules on the live data in `src/services/localAdvice.ts`, covered by tests, so it never invents values.

## Health and weather

`src/services/healthAdvice.ts` turns the readings into health guidance (general advice, never a diagnosis):

- **Stay-indoors banner** when someone vulnerable should not go out: cold (feels below 12°C in the next 24 hours, with the coldest time), dangerous heat, or unhealthy air (AQI over 150). The cold message names people who are ill, elderly, caring for a baby, or who can't bear the cold.
- **Who should take care today**: people who are ill, older people, babies and young children, asthma or chest problems, sickle cell, heart problems and pregnancy, each with the reason (cold, chilly, heat, dust).
- **Health tips** that rotate on the page every 8 seconds (pause, previous, next; still under reduced motion), matched to now (cold, heat, dust, dry air, rain) and, in the Sahel, the season (Harmattan, hot season, rains).
- Cold levels (feels-like): under 18°C chilly, 12°C cold, 5°C very cold, -10°C dangerous.

The same advice is in the morning email, the read-aloud, WhatsApp sharing and the `get_local_advice` connector tool.

## Morning weather by email

Anyone can subscribe on the page: email, time (5, 6 or 7 AM), and the place, units and language they are viewing.

- **Double opt-in**: a confirmation link (valid 48 hours, only its SHA-256 hash is stored) must be tapped before anything is sent. The form always answers "check your email", so it cannot reveal who is subscribed, and an address gets at most one confirmation email every 2 minutes.
- **Every email** has a signed one-tap unsubscribe link and `List-Unsubscribe` headers. Unsubscribing deletes the row.
- **Sending**: Vercel Cron calls `/api/cron/morning` at 04:00, 05:00 and 06:00 UTC (5, 6, 7 AM in Nigeria) with `CRON_SECRET`. Each run sends to subscribers whose local time has reached their hour and who have not had today's email, looks the weather up once per place, and stops at 450 emails (Gmail's limit is about 500 a day). On the Hobby plan each run can start any time within its hour. Unconfirmed sign-ups are deleted after 7 days.
- **Storage**: Neon Postgres (`subscribers` table, created by the migration in `src/repositories/subscriberRepo.ts` on first use, with constraints on every column). All queries are parameterised.

### Switching it on

1. Vercel → climasense-ai → Storage → Create Database → Neon → connect it to the project (adds `DATABASE_URL`).
2. Gmail: turn on 2-Step Verification, create an App Password, and add `GMAIL_USER` and `GMAIL_APP_PASSWORD` in Vercel → Settings → Environment Variables. (Or `RESEND_API_KEY` and `MAIL_FROM` with a verified domain.)
3. `APP_SECRET` and `CRON_SECRET`: long random values (already set for this project).
4. Redeploy. The sign-up form appears by itself once everything is set.

## Weather animations

The header shows an animated scene for the current weather: sunny, night, cloudy, rain, storm, snow and fog, plus a frost layer when it feels 10°C or colder and a heat shimmer at 35°C or hotter. Animations are decorative (hidden from screen readers), stop when the phone asks for reduced motion, and can be paused with the button in the header (remembered on the device).

## Claude connector

Add `https://<your-domain>/api/mcp` as a custom connector (no sign-in). Tools: `get_current_weather`, `get_forecast`. `/mcp` also works.

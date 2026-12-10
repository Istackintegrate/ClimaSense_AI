# ClimaSense AI

Checks live weather and tells you exactly what it is right now.

- **Data:** [Open-Meteo](https://open-meteo.com) (free, no key). Real measurements, not model guesses.
- **AI:** Claude writes the report using *only* the numbers returned by the API. Without an API key it falls back to a rule-based report from the same data.
- **Default location:** Katsina, Nigeria. Search any city or use "My location".
- Auto-refreshes every 10 minutes.

## Deploy (Vercel)

1. Import this repo in Vercel (no build step).
2. Optional, for the AI report: add env var `ANTHROPIC_API_KEY` (and `ANTHROPIC_MODEL` to override the default `claude-haiku-5-5`).

## API

`GET /api/weather?q=Kano` or `?lat=12.99&lon=7.6`, plus `&units=imperial` for °F/mph.

## Use as a Claude connector (MCP)

Remote MCP server at `/api/mcp` (Streamable HTTP). In Claude: Settings > Connectors > Add custom connector, URL `https://<your-domain>/api/mcp`.

Tools: `get_current_weather`, `get_forecast` (inputs: `location` or `latitude`+`longitude`, optional `units`).
Optional: set `MCP_TOKEN` in Vercel to require `Authorization: Bearer <token>`.

## Test

`npm test` (uses mocked data, no network).

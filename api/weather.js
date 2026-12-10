const { getWeather } = require("../lib/weather");
const { rateLimit } = require("../lib/guard");

module.exports = async (req, res) => {
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!rateLimit(req, res, { limit: 60 })) return;
  try {
    const p = new URL(req.url, "http://localhost").searchParams;
    const data = await getWeather({
      q: p.get("q"),
      lat: p.has("lat") ? p.get("lat") : undefined,
      lon: p.has("lon") ? p.get("lon") : undefined,
      units: p.get("units"),
    });
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=60");
    res.status(200).json(data);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error(e);
    res.status(502).json({ error: "Weather service unavailable. Try again shortly." });
  }
};

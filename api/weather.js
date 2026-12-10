const { getWeather } = require("../lib/weather");

module.exports = async (req, res) => {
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

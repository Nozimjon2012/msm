export default function handler(req, res) {
  const h = req.headers;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  const ip = (h["x-forwarded-for"] || "").split(",")[0].trim();
  let city = "";
  try { city = decodeURIComponent(h["x-vercel-ip-city"] || ""); } catch { city = h["x-vercel-ip-city"] || ""; }
  res.status(200).json({
    ip,
    city,
    country: h["x-vercel-ip-country"] || "",
    region: h["x-vercel-ip-country-region"] || "",
    lat: h["x-vercel-ip-latitude"] || "",
    lng: h["x-vercel-ip-longitude"] || ""
  });
}

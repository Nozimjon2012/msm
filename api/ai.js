// Niyat aniqlash: AI faqat savol turini tanlaydi. Narx, qarz va boshqa raqamlarni bot bazadan oladi.
const INTENTS = ["order", "debt", "catalog", "my_orders", "admin", "other"];

export async function detectIntent(text) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-4-5",
        max_tokens: 10,
        system:
          "Sen suv yetkazib berish botining niyat aniqlovchisisan. Foydalanuvchi xabarini o'qib, " +
          "faqat bitta so'z qaytar: order (buyurtma berish), debt (qarz), catalog (mahsulot va narx), " +
          "my_orders (buyurtmam holati), admin (administrator bilan gaplashish), other (boshqa). " +
          "Boshqa hech narsa yozma.",
        messages: [{ role: "user", content: String(text).slice(0, 500) }],
      }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const t = ((j.content && j.content[0] && j.content[0].text) || "").trim().toLowerCase();
    return INTENTS.includes(t) ? t : null;
  } catch {
    return null;
  }
}

export const INTENT_BUTTON = {
  order: "🛒 Buyurtma berish",
  debt: "💰 Qarzim",
  catalog: "🛒 Buyurtma berish",
  my_orders: "📋 Buyurtmalarim",
};

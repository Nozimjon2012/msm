// Buyurtma holati o'zgarganda hamkorga Telegram xabari: qabul qilindi / yetkazildi / bekor qilindi.
// Ilova (App.jsx) buyurtma tasdiqlanganda yoki yetkazilganda shu manzilga faqat buyurtma kalitini yuboradi.
// Xabar matni bazadagi buyurtma holatidan olinadi va har holat uchun bir martagina yuboriladi.
import { dbGet, dbPatch, say, fmt } from "./bot.js";

const KIND = { processing: "approved", approved: "approved", delivered: "delivered", cancelled: "cancelled", canceled: "cancelled" };

function textFor(kind, o) {
  const head = `№ ${o.id || ""}\n💰 Jami: ${fmt(o.total)} so'm`;
  if (kind === "approved") return `✅ Buyurtmangiz qabul qilindi\n${head}\nTez orada yetkazib beramiz 🚚\nBuyurtmani olgach, pastdagi tugmani bosing.`;
  if (kind === "delivered") {
    const debt = Number(o.nasiya || 0);
    return `🚚 Buyurtmangiz yetkazildi!\n${head}` +
      (debt > 0 ? `\n⏳ To'lanmagan: ${fmt(debt)} so'm` + (o.dueDate ? `\n📅 To'lov muddati: ${o.dueDate}` : "") : "") +
      `\nRahmat! 🙏`;
  }
  return `❌ Buyurtmangiz bekor qilindi\n${head}\nSavollar bo'lsa «📞 Aloqa» tugmasini bosing.`;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(200).send("notify ok"); return; }
  try {
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
    const key = String((b && b.orderKey) || "");
    if (!/^[-\w]{10,40}$/.test(key)) { res.status(400).json({ ok: false, error: "orderKey" }); return; }
    const o = await dbGet(`orders/${key}`);
    if (!o) { res.status(404).json({ ok: false }); return; }
    const kind = KIND[o.status];
    if (!kind) { res.status(200).json({ ok: true, skipped: "status" }); return; }
    if (o.notified && o.notified[kind]) { res.status(200).json({ ok: true, skipped: "already" }); return; }

    const ids = new Set();
    if (o.tgChatId) ids.add(String(o.tgChatId));
    if (o.clientKey) {
      const tc = await dbGet(`clients/${o.clientKey}/telegramChats`);
      Object.keys(tc || {}).forEach(k => ids.add(String(k)));
    }
    if (!ids.size) { res.status(200).json({ ok: true, skipped: "no-chat" }); return; }

    await dbPatch(`orders/${key}/notified`, { [kind]: Date.now() });
    const text = textFor(kind, o);
    const extra = kind === "approved" ? { reply_markup: { inline_keyboard: [[{ text: "✅ Buyurtmani oldim", callback_data: "got:" + key }]] } } : {};
    let sent = 0;
    for (const id of ids) { try { const r = await say(id, text, extra); if (r && r.ok) sent++; } catch {} }
    res.status(200).json({ ok: true, sent });
  } catch (e) {
    res.status(500).json({ ok: false });
  }
}

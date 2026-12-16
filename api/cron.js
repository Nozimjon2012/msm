// Kunlik qarz eslatmasi: to'lov muddati o'tgan nasiya buyurtmalar bo'yicha hamkorga Telegram xabari.
// Vercel Cron har kuni chaqiradi (vercel.json). Bir buyurtma bo'yicha eslatma EVERY_DAYS kunda bir martadan ko'p yuborilmaydi.
import { dbGet, dbPatch, say, fmt, env } from "./bot.js";

const EVERY_DAYS = 3;
const DAY = 24 * 3600 * 1000;
const tashkentToday = () => new Date(Date.now() + 5 * 3600 * 1000).toISOString().split("T")[0];

export default async function handler(req, res) {
  const secret = env("CRON_SECRET");
  if (secret && req.headers.authorization !== `Bearer ${secret}`) { res.status(401).send("unauthorized"); return; }
  try {
    const today = tashkentToday();
    const orders = (await dbGet("orders")) || {};
    const clients = (await dbGet("clients")) || {};
    const now = Date.now();

    // chat -> { name, items: [{ key, o }], due: bool }
    const byChat = {};
    for (const [key, o] of Object.entries(orders)) {
      if (!o || o.status === "cancelled" || o.status === "canceled") continue;
      if (!(Number(o.nasiya) > 0) || !o.dueDate || String(o.dueDate) >= today) continue;
      const ids = new Set();
      if (o.tgChatId) ids.add(String(o.tgChatId));
      const c = o.clientKey ? clients[o.clientKey] : null;
      if (c && c.telegramChats) Object.keys(c.telegramChats).forEach(k => ids.add(String(k)));
      const fresh = !o.lastRemindAt || now - o.lastRemindAt >= EVERY_DAYS * DAY;
      for (const id of ids) {
        const g = byChat[id] || (byChat[id] = { name: (c && c.name) || o.customer || "", items: [], due: false });
        g.items.push({ key, o });
        if (fresh) g.due = true;
      }
    }

    let sentChats = 0, orderCount = 0, totalDebt = 0;
    const seen = new Set();
    const summaryMap = {};
    for (const [chatId, g] of Object.entries(byChat)) {
      if (!g.due) continue;
      const lines = g.items
        .sort((a, b) => String(a.o.dueDate).localeCompare(String(b.o.dueDate)))
        .map(({ o }) => {
          const days = Math.max(1, Math.round((Date.parse(today) - Date.parse(o.dueDate)) / DAY));
          return `• ${o.id || ""} — ${fmt(o.nasiya)} so'm (muddat: ${o.dueDate}, ${days} kun kechikdi)`;
        });
      const sum = g.items.reduce((s, x) => s + Number(x.o.nasiya || 0), 0);
      const text = `⏰ To'lov eslatmasi\n${g.name ? "Hurmatli «" + g.name + "», " : ""}quyidagi buyurtmalar bo'yicha to'lov muddati o'tgan:\n\n${lines.join("\n")}\n\n💰 Jami: ${fmt(sum)} so'm\nIltimos, to'lovni amalga oshiring. Rahmat! 🙏`;
      let ok = false;
      try { const r = await say(chatId, text); ok = !!(r && r.ok); } catch {}
      if (ok) {
        sentChats++;
        summaryMap[g.name || chatId] = sum;
        for (const { key, o } of g.items) {
          if (!seen.has(key)) { seen.add(key); orderCount++; totalDebt += Number(o.nasiya || 0); }
          try { await dbPatch(`orders/${key}`, { lastRemindAt: now }); } catch {}
        }
      }
    }

    const admins = env("ADMIN_CHAT_IDS").split(",").map(s => s.trim()).filter(Boolean);
    if (sentChats && admins.length) {
      const names = Object.entries(summaryMap);
      const msg = `⏰ Qarz eslatmasi yuborildi: ${names.length} ta hamkor, ${orderCount} ta buyurtma, jami ${fmt(totalDebt)} so'm\n` + names.slice(0, 15).map(([n, v]) => `• ${n}: ${fmt(v)} so'm`).join("\n");
      for (const a of admins) { try { await say(a, msg); } catch {} }
    }
    res.status(200).json({ ok: true, chats: sentChats, orders: orderCount });
  } catch (e) {
    res.status(500).json({ ok: false });
  }
}

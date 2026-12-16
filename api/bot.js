// MSMUZ Telegram bot — hamkor do'konlar suvni o'zi buyurtma qiladi.
// Vercel serverless funksiyasi: https://<sayt>/api/bot  (Telegram webhook)
//
// Kerakli sozlamalar (Vercel → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN       — @BotFather bergan token
//   TELEGRAM_WEBHOOK_SECRET  — o'zingiz o'ylab topgan uzun tasodifiy matn (faqat harf/raqam/_/-)
//   ADMIN_CHAT_IDS           — yangi buyurtma xabari boradigan chat ID lar, vergul bilan (botga /id deb yozsangiz chiqadi)
// Ixtiyoriy:
//   FIREBASE_DB_URL          — standart: ilovadagi baza manzili
//   FIREBASE_DB_SECRET       — baza qoidalari yopilganda kerak bo'ladi
//   CONTACT_TEXT             — "Aloqa" tugmasi matni

import { detectIntent, INTENT_BUTTON } from "./ai.js";

const TG = "https://api.telegram.org";
const env = (k, d = "") => process.env[k] || d;

// ───────────────────────── Firebase (REST) ─────────────────────────
function dbUrl(path) {
  const base = env("FIREBASE_DB_URL", "https://suverp-de141-default-rtdb.firebaseio.com").replace(/\/$/, "");
  const auth = env("FIREBASE_DB_SECRET");
  return `${base}/${path}.json${auth ? `?auth=${encodeURIComponent(auth)}` : ""}`;
}
async function dbReq(path, method, body) {
  const r = await fetch(dbUrl(path), { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(`db ${method} ${path} ${r.status}`);
  return r.json();
}
const dbGet = (p) => dbReq(p, "GET");
const dbSet = (p, v) => dbReq(p, "PUT", v);
const dbPatch = (p, v) => dbReq(p, "PATCH", v);
const dbPush = async (p, v) => (await dbReq(p, "POST", v)).name;

// ───────────────────────── Telegram ─────────────────────────
async function tg(method, payload) {
  const r = await fetch(`${TG}/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  try { return await r.json(); } catch { return { ok: false }; }
}
async function tgForm(method, form) {
  const r = await fetch(`${TG}/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`, { method: "POST", body: form });
  try { return await r.json(); } catch { return { ok: false }; }
}
const say = (chatId, text, extra = {}) => tg("sendMessage", { chat_id: chatId, text, ...extra });

// ───────────────────────── Yordamchilar ─────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const last9 = (s) => { const d = String(s == null ? "" : s).replace(/\D/g, ""); return d.length >= 9 ? d.slice(-9) : d; };
const norm = (s) => String(s || "").trim().toLowerCase();
const today = () => new Date().toISOString().split("T")[0];
const PAGE = 5;
const BTN_ORDER = "🛒 Buyurtma berish";
const BTN_MY = "📋 Buyurtmalarim";
const BTN_DEBT = "💰 Qarzim";
const BTN_CONTACT = "📞 Aloqa";
const BTN_CART = "🧺 Savat";
const STATUS = { pending: "⏳ Kutilmoqda", approved: "✅ Qabul qilindi", delivered: "✅ Yetkazildi", cancelled: "❌ Bekor qilindi", canceled: "❌ Bekor qilindi" };

function mainMenu(linked) {
  const rows = [];
  if (!linked) rows.push([{ text: "✅ Do'konimni tanitish (1 bosish)", request_contact: true }]);
  rows.push([{ text: BTN_ORDER }], [{ text: BTN_MY }, { text: BTN_DEBT }], [{ text: BTN_CART }, { text: BTN_CONTACT }]);
  return { keyboard: rows, resize_keyboard: true };
}

async function getChat(id, from) {
  const c = (await dbGet(`botChats/${id}`)) || {};
  const name = [from && from.first_name, from && from.last_name].filter(Boolean).join(" ");
  return { ...c, chatId: String(id), name: name || c.name || "", username: (from && from.username) || c.username || "", cart: c.cart || {} };
}
async function touchChat(chat) {
  const { cart, ...rest } = chat;
  await dbPatch(`botChats/${chat.chatId}`, { ...rest, lastSeen: Date.now(), createdAt: chat.createdAt || Date.now() });
}

// Mahsulotlar: tanilgan do'konda — do'konning o'z mahsulotlari va narxlari, aks holda sklad (umumiy narx)
async function loadCatalog(chat) {
  const sklad = (await dbGet("sklad")) || {};
  const skladList = Object.entries(sklad).map(([k, v]) => ({ ...v, _key: k }));
  let client = null, items = [], source = "sklad";
  if (chat.clientKey) {
    client = await dbGet(`clients/${chat.clientKey}`);
    if (client && client.products) {
      items = Object.entries(client.products).map(([k, v]) => ({ ...v, _key: k })); source = "client";
      // Skladda bor, lekin do'kon ro'yxatida yo'q mahsulotlar ham chiqsin (umumiy narx bilan)
      const have = new Set(items.map(p => norm(p.name)));
      for (const sk of skladList) if (sk.name && Number(sk.price) > 0 && !have.has(norm(sk.name))) items.push({ ...sk, _key: "s_" + sk._key, _fromSklad: true });
    }
  }
  if (!items.length) { items = skladList.filter(p => Number(p.price) > 0); source = "sklad"; }
  const skladByName = {};
  for (const sk of skladList) if (sk.name) skladByName[norm(sk.name)] = sk;
  const imgOf = (p) => p.img || (skladList.find(x => x.img && norm(x.name) === norm(p.name)) || {}).img || null;
  return items.filter(p => p.name).map(p => {
    const custom = client && client.customPrices && client.customPrices[p._key];
    // Mavjudlik: ombor (sklad) qoldig'i. Do'kon mahsulotining o'z "stock"i ko'pincha 0 bo'ladi (ilova uni 0 bilan yaratadi), shuning uchun cheklov sifatida ishlatilmaydi.
    const own = p.stock != null ? Number(p.stock) : (p.qty != null ? Number(p.qty) : null);
    const sk = skladByName[norm(p.name)];
    const src = p._fromSklad ? "sklad" : source;
    let stock;
    if (sk) stock = sk.stock != null ? Number(sk.stock) : (sk.qty != null ? Number(sk.qty) : null);
    else stock = (src === "client" && !(own > 0)) ? null : own;
    return {
      ownStock: own,
      key: p._key, name: p.name, unit: p.unit === "quti" ? "blok" : (p.unit || "dona"),
      price: Number(custom || p.price || 0), stock, img: imgOf(p), costPrice: Number(p.costPrice) || 0, weight: Number(p.weight) || 0, source: src,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function qtyKeyboard(p, qty) {
  return { inline_keyboard: [[
    { text: "➖", callback_data: "s:" + p.key },
    { text: `${qty} ${p.unit}`, callback_data: "noop" },
    { text: "➕", callback_data: "a:" + p.key },
  ]] };
}
function captionOf(p) {
  const left = p.stock == null ? "" : (p.stock > 0 ? `\n📦 Qoldiq: ${p.stock} ${p.unit}` : "\n❌ Hozircha tugagan");
  return `💧 ${p.name}\n💰 ${fmt(p.price)} so'm / ${p.unit}${left}`;
}

async function sendProduct(chatId, p, qty, fileIds) {
  const markup = qtyKeyboard(p, qty);
  const caption = captionOf(p);
  const hash = p.img ? `${p.img.length}:${p.img.slice(-20)}` : "";
  const cached = fileIds && fileIds[p.key];
  if (p.img && cached && cached.hash === hash && cached.fileId) {
    const r = await tg("sendPhoto", { chat_id: chatId, photo: cached.fileId, caption, reply_markup: markup });
    if (r && r.ok) return;
  }
  if (p.img && /^data:image\//.test(p.img)) {
    const buf = Buffer.from(p.img.split(",")[1] || "", "base64");
    const fd = new FormData();
    fd.append("chat_id", String(chatId));
    fd.append("caption", caption);
    fd.append("reply_markup", JSON.stringify(markup));
    fd.append("photo", new Blob([buf], { type: "image/jpeg" }), "product.jpg");
    const r = await tgForm("sendPhoto", fd);
    if (r && r.ok) {
      const photos = r.result && r.result.photo;
      const fid = photos && photos.length ? photos[photos.length - 1].file_id : "";
      if (fid) { try { await dbSet(`botFileIds/${p.key}`, { hash, fileId: fid }); } catch {} }
      return;
    }
  }
  await say(chatId, caption, { reply_markup: markup });
}

async function sendCatalogPage(chatId, chat, page) {
  const cat = await loadCatalog(chat);
  if (!cat.length) { await say(chatId, "Hozircha mahsulot yo'q. Keyinroq urinib ko'ring."); return; }
  const pages = Math.ceil(cat.length / PAGE);
  const pg = Math.min(Math.max(0, page), pages - 1);
  const fileIds = (await dbGet("botFileIds")) || {};
  for (const p of cat.slice(pg * PAGE, pg * PAGE + PAGE)) await sendProduct(chatId, p, chat.cart[p.key] || 0, fileIds);
  const count = Object.values(chat.cart).reduce((s, q) => s + q, 0);
  const nav = [];
  if (pg > 0) nav.push({ text: "◀ Oldingi", callback_data: "n:" + (pg - 1) });
  if (pg < pages - 1) nav.push({ text: "Keyingi ▶", callback_data: "n:" + (pg + 1) });
  const rows = [];
  if (nav.length) rows.push(nav);
  rows.push([{ text: `🧺 Savat${count ? ` (${count})` : ""}`, callback_data: "cart" }]);
  await say(chatId, `Sahifa ${pg + 1}/${pages}. ➕ tugmasi bilan savatga qo'shing.`, { reply_markup: { inline_keyboard: rows } });
}

async function cartLines(chat) {
  const cat = await loadCatalog(chat);
  const lines = [];
  let total = 0;
  for (const [key, qty] of Object.entries(chat.cart)) {
    const p = cat.find(x => x.key === key);
    if (!p || qty <= 0) continue;
    lines.push({ p, qty, sum: p.price * qty });
    total += p.price * qty;
  }
  return { lines, total };
}
async function showCart(chatId, chat) {
  const { lines, total } = await cartLines(chat);
  if (!lines.length) { await say(chatId, "🧺 Savat bo'sh. «" + BTN_ORDER + "» ni bosing."); return; }
  const text = "🧺 Savatingiz:\n\n" + lines.map(l => `• ${l.p.name} × ${l.qty} ${l.p.unit} = ${fmt(l.sum)} so'm`).join("\n") + `\n\n💰 Jami: ${fmt(total)} so'm`;
  await say(chatId, text, { reply_markup: { inline_keyboard: [[{ text: "✅ Buyurtmani yuborish", callback_data: "ok" }], [{ text: "🗑 Tozalash", callback_data: "clr" }]] } });
}

// ───────────────────────── Buyurtma ─────────────────────────
async function placeOrder(chatId, chat) {
  const { lines, total } = await cartLines(chat);
  if (!lines.length) { await say(chatId, "Savat bo'sh."); return; }
  for (const l of lines) {
    if (l.p.stock != null && l.qty > l.p.stock) { await say(chatId, `❌ «${l.p.name}» omborda faqat ${l.p.stock} ${l.p.unit} qolgan. Savatni yangilang.`); return; }
  }
  const linked = !!chat.clientKey;
  const recent = Array.isArray(chat.recent) ? chat.recent : [];
  if (!linked) {
    const dayAgo = Date.now() - 24 * 3600 * 1000;
    if (recent.filter(r => r.unlinked && r.at > dayAgo).length >= 2) {
      await say(chatId, "⏳ Avvalgi buyurtmalaringiz hali tasdiqlanmadi. Administrator do'koningizni tasdiqlagach yana buyurtma bera olasiz.");
      return;
    }
  }
  const client = linked ? await dbGet(`clients/${chat.clientKey}`) : null;
  const settings = (await dbGet("settings")) || {};
  const nasiya = total;
  const label = linked && client ? client.name : `Telegram: ${chat.name || "noma'lum"}${chat.username ? " @" + chat.username : ""}`;
  const order = {
    id: "BUY-" + String(Date.now()).slice(-6),
    customer: label, customerPhone: (client && client.phone) || chat.phone || "", address: (client && client.address) || "",
    agent: "Telegram bot", agentId: "telegram_bot",
    total, paid: 0, nasiya, oldDebt: (client && client.debt) || 0,
    status: "pending", date: today(), createdAt: Date.now(),
    items: lines.reduce((s, l) => s + l.qty, 0),
    clientKey: linked ? chat.clientKey : null,
    cartItems: lines.map(l => ({ name: l.p.name, qty: l.qty, price: l.p.price, unit: l.p.unit, weight: l.p.weight, totalWeight: l.qty * l.p.weight, costPrice: l.p.costPrice })),
    approved: false, invoicePrinted: false,
    source: "telegram", tgChatId: chat.chatId, unlinked: !linked,
  };
  const orderKey = await dbPush("orders", order);

  if (linked && client) {
    // Tanilgan do'kon: agent buyurtmasi bilan bir xil hisob-kitob (nasiya, ball, qoldiq)
    const upd = { debt: (client.debt || 0) + nasiya };
    const earned = Math.round(total * (settings.ballPercent || 2) / 100);
    if (earned > 0) upd.balls = (client.balls || 0) + earned;
    await dbPatch(`clients/${chat.clientKey}`, upd);
    for (const l of lines) {
      if (l.p.source === "client" && l.p.ownStock != null) {
        await dbPatch(`clients/${chat.clientKey}/products/${l.p.key}`, { stock: Math.max(0, (l.p.ownStock || 0) - l.qty) });
      }
    }
  }
  // Ombor (sklad) qoldig'i: do'koni tanilmagan buyurtmada ham kamayadi
  {
    const sklad = (await dbGet("sklad")) || {};
    for (const l of lines) {
      for (const [sk, sv] of Object.entries(sklad)) {
        if (norm(sv.name) === norm(l.p.name)) {
          const cur = Number(sv.stock != null ? sv.stock : (sv.qty || 0));
          const next = Math.max(0, cur - l.qty);
          await dbPatch(`sklad/${sk}`, { stock: next, qty: next });
          sv.stock = next; sv.qty = next;
          await dbPush("sklad_log", { type: "chiqim", name: l.p.name, qty: l.qty, unit: l.p.unit, time: Date.now(), date: today(), by: "Telegram bot", oldStock: cur, newStock: next });
          break;
        }
      }
    }
  }

  recent.unshift({ key: orderKey, id: order.id, total, at: Date.now(), unlinked: !linked });
  await dbPatch(`botChats/${chat.chatId}`, { recent: recent.slice(0, 10) });
  await dbSet(`botChats/${chat.chatId}/cart`, null);

  await say(chatId, `✅ Buyurtma qabul qilindi!\n№ ${order.id}\n💰 Jami: ${fmt(total)} so'm\n` + (linked ? "Tez orada yetkazib beramiz 🚚" : "Administrator do'koningizni tasdiqlagach, yetkazib beramiz."), { reply_markup: mainMenu(linked) });

  const admins = env("ADMIN_CHAT_IDS").split(",").map(s => s.trim()).filter(Boolean);
  const text = `🆕 Telegram buyurtma ${order.id}\n🏪 ${label}${linked ? "" : "  (⚠️ do'kon tanilmagan)"}\n` +
    lines.map(l => `• ${l.p.name} × ${l.qty} ${l.p.unit}`).join("\n") + `\n💰 Jami: ${fmt(total)} so'm` + (order.customerPhone ? `\n📞 ${order.customerPhone}` : "");
  for (const a of admins) { try { await say(a, text); } catch {} }
}

// ───────────────────────── Xabarlar ─────────────────────────
async function onContact(chatId, chat, msg) {
  const ct = msg.contact;
  if (String(ct.user_id) !== String(msg.from.id)) { await say(chatId, "Iltimos, o'zingizning raqamingizni pastdagi tugma orqali yuboring."); return; }
  const phone = last9(ct.phone_number);
  const clients = (await dbGet("clients")) || {};
  const found = Object.entries(clients).filter(([, c]) => last9(c.phone) === phone && phone.length === 9);
  chat.phone = "+" + String(ct.phone_number).replace(/\D/g, "");
  if (found.length === 1) {
    const [key, c] = found[0];
    chat.clientKey = key;
    await touchChat(chat);
    await dbSet(`clients/${key}/telegramChats/${chat.chatId}`, { name: chat.name, username: chat.username, at: Date.now() });
    await say(chatId, `✅ «${c.name}» do'koni ulandi. Endi narxlaringiz, qarzingiz va buyurtmalaringiz ko'rinadi.`, { reply_markup: mainMenu(true) });
  } else if (found.length > 1) {
    await touchChat(chat);
    await say(chatId, "Bu raqam bir nechta do'konga tegishli. Qaysi biri?", { reply_markup: { inline_keyboard: found.slice(0, 10).map(([k, c]) => [{ text: "🏪 " + c.name, callback_data: "pick:" + k }]) } });
  } else {
    await touchChat(chat);
    await say(chatId, `Raqamingiz (${chat.phone}) hamkorlar ro'yxatida topilmadi. Baribir buyurtma bera olasiz, administrator do'koningizni tasdiqlaydi.`, { reply_markup: mainMenu(false) });
  }
}

async function onMessage(msg) {
  const chatId = msg.chat.id;
  const chat = await getChat(chatId, msg.from);
  const text = (msg.text || "").trim();
  if (msg.contact) { await onContact(chatId, chat, msg); return; }
  if (text === "/id") { await say(chatId, `Sizning chat ID: ${chatId}`); return; }
  if (text.startsWith("/start") || text === "/menu") {
    await touchChat(chat);
    let hello = `Assalomu alaykum, ${chat.name || "mehmon"}! 💧 MSMUZ suv yetkazib berish botiga xush kelibsiz.`;
    if (chat.clientKey) { const c = await dbGet(`clients/${chat.clientKey}`); if (c) hello += `\n🏪 ${c.name}`; }
    else hello += "\n\nDo'koningizni tanitish uchun pastdagi «Do'konimni tanitish» tugmasini bosing (1 marta). Xohlamasangiz, to'g'ridan-to'g'ri buyurtma bering.";
    await say(chatId, hello, { reply_markup: mainMenu(!!chat.clientKey) });
    return;
  }
  if (text === BTN_ORDER) { await touchChat(chat); await sendCatalogPage(chatId, chat, 0); return; }
  if (text === BTN_CART) { await showCart(chatId, chat); return; }
  if (text === BTN_DEBT) {
    if (!chat.clientKey) { await say(chatId, "Qarzingizni ko'rish uchun avval do'koningizni tanitishingiz kerak.", { reply_markup: mainMenu(false) }); return; }
    const c = await dbGet(`clients/${chat.clientKey}`);
    await say(chatId, `💰 ${c ? c.name : "Do'kon"} qarzi: ${fmt((c && c.debt) || 0)} so'm`);
    return;
  }
  if (text === BTN_MY) {
    const recent = Array.isArray(chat.recent) ? chat.recent.slice(0, 5) : [];
    if (!recent.length) { await say(chatId, "Hali buyurtma bermagansiz."); return; }
    const lines = [];
    for (const r of recent) {
      let st = "⏳ Kutilmoqda";
      try { const o = await dbGet(`orders/${r.key}`); if (o) st = STATUS[o.status] || o.status; else st = "❌ O'chirilgan"; } catch {}
      lines.push(`${r.id} · ${fmt(r.total)} so'm · ${st}`);
    }
    await say(chatId, "📋 So'nggi buyurtmalaringiz:\n\n" + lines.join("\n"));
    return;
  }
  if (text === BTN_CONTACT) { await say(chatId, env("CONTACT_TEXT", "Savol yoki taklif bo'lsa, administratorga yozing.")); return; }
  const intent = await detectIntent(text);
  if (intent && INTENT_BUTTON[intent]) {
    return onMessage({ ...msg, text: INTENT_BUTTON[intent] });
  }
  if (intent === "admin") {
    const admins = env("ADMIN_CHAT_IDS").split(",").map(s => s.trim()).filter(Boolean);
    const who = chat.name || "do'kon";
    for (const a of admins) { try { await say(a, `💬 ${who} administrator bilan gaplashmoqchi:\n«${text}»`); } catch {} }
    await say(chatId, "Administrator tez orada javob beradi. ⏳", { reply_markup: mainMenu(!!chat.clientKey) });
    return;
  }
  await say(chatId, "Pastdagi tugmalardan foydalaning 👇", { reply_markup: mainMenu(!!chat.clientKey) });
}

async function onCallback(cq) {
  const chatId = cq.message.chat.id;
  const msgId = cq.message.message_id;
  const data = cq.data || "";
  const chat = await getChat(chatId, cq.from);
  const answer = (text) => tg("answerCallbackQuery", { callback_query_id: cq.id, ...(text ? { text } : {}) });
  if (data === "noop") { await answer(); return; }
  if (data.startsWith("a:") || data.startsWith("s:")) {
    const key = data.slice(2);
    const p = (await loadCatalog(chat)).find(x => x.key === key);
    if (!p) { await answer("Mahsulot topilmadi"); return; }
    const cur = chat.cart[key] || 0;
    let next = cur;
    if (data[0] === "a") {
      if (p.stock != null && cur + 1 > p.stock) { await answer(p.stock > 0 ? `Omborda faqat ${p.stock} ${p.unit} bor` : "Hozircha tugagan"); return; }
      next = cur + 1;
    } else next = Math.max(0, cur - 1);
    await dbSet(`botChats/${chat.chatId}/cart/${key}`, next > 0 ? next : null);
    await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: msgId, reply_markup: qtyKeyboard(p, next) });
    await answer();
    return;
  }
  if (data.startsWith("n:")) { await answer(); await sendCatalogPage(chatId, chat, parseInt(data.slice(2), 10) || 0); return; }
  if (data === "cart") { await answer(); await showCart(chatId, chat); return; }
  if (data === "clr") { await dbSet(`botChats/${chat.chatId}/cart`, null); await answer("Savat tozalandi"); await say(chatId, "🗑 Savat tozalandi."); return; }
  if (data === "ok") { await answer(); await placeOrder(chatId, chat); return; }
  if (data.startsWith("got:")) {
    // Do'kon "Buyurtmani oldim" tugmasini bosdi: buyurtma yetkazilgan deb belgilanadi (agent ilovada ham belgilashi mumkin)
    const key = data.slice(4);
    const o = await dbGet(`orders/${key}`);
    if (!o) { await answer("Buyurtma topilmadi"); return; }
    let mine = String(o.tgChatId || "") === String(chatId);
    if (!mine && o.clientKey) mine = !!(await dbGet(`clients/${o.clientKey}/telegramChats/${chatId}`));
    if (!mine) { await answer("Bu buyurtma sizniki emas"); return; }
    const hideBtn = () => tg("editMessageReplyMarkup", { chat_id: chatId, message_id: msgId, reply_markup: { inline_keyboard: [] } });
    if (o.status === "delivered") { await hideBtn(); await answer("Bu buyurtma allaqachon yetkazilgan deb belgilangan ✅"); return; }
    if (o.status === "cancelled" || o.status === "canceled") { await hideBtn(); await answer("Bu buyurtma bekor qilingan"); return; }
    if (o.status !== "processing" && o.status !== "approved") { await answer("Buyurtma hali tasdiqlanmagan"); return; }
    await dbPatch(`orders/${key}`, { status: "delivered", deliveredBy: "shop", deliveredAt: new Date().toISOString(), deliveredByChat: String(chatId) });
    await dbPatch(`orders/${key}/notified`, { delivered: Date.now() });
    await hideBtn();
    await answer("Rahmat!");
    await say(chatId, `✅ Rahmat! Buyurtma qabul qilingani qayd etildi.\n№ ${o.id || ""}`);
    const admins = env("ADMIN_CHAT_IDS").split(",").map(s => s.trim()).filter(Boolean);
    for (const a of admins) { try { await say(a, `✅ ${o.customer || "Do'kon"} buyurtmani oldi (№ ${o.id || ""}) — Telegram orqali tasdiqladi`); } catch {} }
    return;
  }
  if (data.startsWith("pick:")) {
    const key = data.slice(5);
    const c = await dbGet(`clients/${key}`);
    if (!c || last9(c.phone) !== last9(chat.phone)) { await answer("Bu do'kon sizning raqamingizga tegishli emas"); return; }
    chat.clientKey = key;
    await touchChat(chat);
    await dbSet(`clients/${key}/telegramChats/${chat.chatId}`, { name: chat.name, username: chat.username, at: Date.now() });
    await answer();
    await say(chatId, `✅ «${c.name}» do'koni ulandi.`, { reply_markup: mainMenu(true) });
    return;
  }
  await answer();
}

export async function handleUpdate(update) {
  try {
    if (update.callback_query) await onCallback(update.callback_query);
    else if (update.message) await onMessage(update.message);
  } catch (e) {
    console.error("bot xatosi:", e && e.message);
    const id = (update.message && update.message.chat.id) || (update.callback_query && update.callback_query.message.chat.id);
    if (id) { try { await say(id, "Xatolik yuz berdi. Iltimos, birozdan so'ng qayta urinib ko'ring."); } catch {} }
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(200).send("MSMUZ bot ishlayapti"); return; }
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (secret && req.headers["x-telegram-bot-api-secret-token"] !== secret) { res.status(401).send("unauthorized"); return; }
  await handleUpdate(req.body || {});
  res.status(200).json({ ok: true });
}

// notify.js va cron.js uchun umumiy yordamchilar
export { dbGet, dbPatch, say, fmt, env, loadCatalog };

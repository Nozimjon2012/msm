import { useState, useEffect, useRef } from "react";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, push, onValue, update, get } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAzswPnnQOFw7JNgEyKYNmDLrtTRQRQMk",
  authDomain: "suverp-de141.firebaseapp.com",
  databaseURL: "https://suverp-de141-default-rtdb.firebaseio.com",
  projectId: "suverp-de141",
  storageBucket: "suverp-de141.firebasestorage.app",
  messagingSenderId: "920299495014",
  appId: "1:920299495014:web:0e30b0e8aad856e1bc57a7"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

const C = {
  bg: "#F0F7FF", card: "#FFFFFF", primary: "#1E6FFF", primaryLight: "#4D8FFF",
  green: "#22C55E", greenBg: "#DCFCE7", orange: "#F97316", orangeBg: "#FFF7ED",
  yellow: "#EAB308", yellowBg: "#FEF9C3", red: "#EF4444", redBg: "#FEE2E2",
  blue: "#3B82F6", blueBg: "#DBEAFE", text: "#1C1917", textSub: "#78716C",
  textMuted: "#A8A29E", border: "#E7E5E4", sidebar: "#0F172A",
};

const ROLE_LABELS = { owner: "Rahbariyat 👑", super_admin: "Super Admin", admin: "Admin", sales_agent: "Savdo Agenti" };
const ROLE_COLORS = { owner: "#7C3AED", super_admin: C.red, admin: C.primary, sales_agent: C.green };

function fmt(n) { return new Intl.NumberFormat("uz-UZ").format(n || 0); }

function Av({ name, size = 36, color = C.primary }) {
  const i = (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return <div style={{ width: size, height: size, borderRadius: "50%", background: color + "22", color, border: `2px solid ${color}44`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: size * 0.34, flexShrink: 0 }}>{i}</div>;
}

function Card({ children, style = {}, onClick }) {
  return <div onClick={onClick} style={{ background: C.card, borderRadius: 16, border: `1px solid ${C.border}`, padding: "16px 18px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", cursor: onClick ? "pointer" : "default", ...style }}>{children}</div>;
}

function Btn({ children, onClick, color = C.primary, ghost = false, small = false, disabled = false, full = false }) {
  return <button onClick={onClick} disabled={disabled} style={{ background: ghost ? "transparent" : disabled ? "#D6D3D1" : color, color: ghost ? color : "#fff", border: ghost ? `1.5px solid ${color}` : "none", padding: small ? "7px 14px" : "11px 22px", borderRadius: 10, cursor: disabled ? "default" : "pointer", fontWeight: 700, fontSize: small ? 13 : 14, width: full ? "100%" : "auto", fontFamily: "inherit" }}>{children}</button>;
}

function Stat({ label, value, icon, color }) {
  return <div style={{ background: C.card, borderRadius: 16, padding: "16px 18px", border: `1px solid ${C.border}`, borderTop: `3px solid ${color}` }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <p style={{ color: C.textSub, fontSize: 11, margin: "0 0 6px", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</p>
        <p style={{ fontSize: 20, fontWeight: 900, margin: 0, color: C.text }}>{value}</p>
      </div>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{icon}</div>
    </div>
  </div>;
}

function ImageModal({ src, name, onClose }) {
  if (!src) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ position: "relative", maxWidth: "92vw", maxHeight: "92vh" }}>
        <img src={src} alt={name} style={{ maxWidth: "92vw", maxHeight: "86vh", borderRadius: 12, objectFit: "contain", display: "block" }} />
        <button onClick={onClose} style={{ position: "absolute", top: -14, right: -14, width: 34, height: 34, borderRadius: "50%", background: "#fff", border: "none", cursor: "pointer", fontWeight: 900, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}>✕</button>
        {name && <p style={{ color: "#fff", textAlign: "center", marginTop: 10, fontSize: 14, fontWeight: 600 }}>{name}</p>}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const m = { delivered: { label: "Yetkazildi", bg: C.greenBg, color: C.green }, processing: { label: "Yolda", bg: C.orangeBg, color: C.orange }, pending: { label: "Kutilmoqda", bg: C.yellowBg, color: C.yellow }, cancelled: { label: "Bekor", bg: C.redBg, color: C.red } };
  const s = m[status] || { label: status, bg: "#F5F5F4", color: C.textSub };
  return <span style={{ background: s.bg, color: s.color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{s.label}</span>;
}

// ─── TELEFON YORDAMCHILARI (Bosqich A — yangi blok) ────────────────────
const OPERATOR_CODES = ["33", "50", "55", "61", "62", "65", "66", "67", "69", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "88", "90", "91", "93", "94", "95", "97", "98", "99"];
function phoneDigits(s) { return String(s == null ? "" : s).replace(/\D/g, ""); }
// Bazadagi telefonlar har xil formatda bo'lishi mumkin — solishtirish oxirgi 9 raqam bo'yicha
function phoneLast9(s) { const d = phoneDigits(s); return d.length >= 9 ? d.slice(-9) : d; }
// "+998901234567", "998901234567", "901234567" → "901234567"
function phoneNormalize(s) { let d = phoneDigits(s); if (d.length >= 12 && d.startsWith("998")) d = d.slice(3); return d.slice(0, 9); }
function phoneFormat(d) {
  const a = d.slice(0, 2), b = d.slice(2, 5), c = d.slice(5, 7), e = d.slice(7, 9);
  let s = a ? "(" + a : "";
  if (b) s += ") " + b;
  if (c) s += "-" + c;
  if (e) s += "-" + e;
  return s;
}
function phoneOperatorOk(d) { return d.length >= 2 && OPERATOR_CODES.includes(d.slice(0, 2)); }
function phoneCaretPos(formatted, k) {
  if (k <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) { seen++; if (seen === k) return i + 1; }
  }
  return formatted.length;
}

// ─── QURILMA ID VA URINISHLAR HIMOYASI (Bosqich A — yangi blok) ─────────
function getDeviceId() {
  try {
    let id = localStorage.getItem("msmuz_device");
    if (!id) {
      const rnd = (window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, "") : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
      id = "d_" + rnd;
      localStorage.setItem("msmuz_device", id);
    }
    return id;
  } catch { return ""; }
}
const LOGIN_GUARD_KEY = "msmuz_login_guard";
const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 5 * 60 * 1000;
function loginGuardRead() {
  try { const g = JSON.parse(localStorage.getItem(LOGIN_GUARD_KEY) || "{}"); return { fails: Number(g.fails) || 0, until: Number(g.until) || 0 }; }
  catch { return { fails: 0, until: 0 }; }
}
function loginGuardWrite(g) { try { localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(g)); } catch {} }

// ─── LOGIN ANIMATSIYALARI (Bosqich A — faqat CSS keyframes) ─────────────
const LOGIN_BUBBLES = [
  { l: 5, s: 18, d: 11, t: -2, x: 14 }, { l: 12, s: 34, d: 16, t: -9, x: -18 }, { l: 20, s: 12, d: 9, t: -5, x: 10 },
  { l: 28, s: 26, d: 14, t: -12, x: -12 }, { l: 36, s: 44, d: 19, t: -4, x: 20 }, { l: 44, s: 16, d: 10, t: -7, x: -10 },
  { l: 52, s: 30, d: 15, t: -13, x: 16 }, { l: 60, s: 14, d: 8.5, t: -3, x: -8 }, { l: 68, s: 38, d: 18, t: -10, x: -22 },
  { l: 75, s: 22, d: 12, t: -6, x: 12 }, { l: 82, s: 48, d: 21, t: -15, x: 18 }, { l: 88, s: 15, d: 9.5, t: -1, x: -12 },
  { l: 93, s: 28, d: 13, t: -8, x: 10 }, { l: 97, s: 20, d: 11.5, t: -11, x: -14 },
];
const LOGIN_CSS = `
.ml-root{position:relative;min-height:100vh;min-height:100dvh;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font-family:'Segoe UI',system-ui,sans-serif;color:#F1F5F9;
  background:linear-gradient(125deg,#0F172A 0%,#0F172A 28%,#10295f 48%,#0c3b8c 56%,#0F172A 76%,#0F172A 100%);background-size:300% 300%;animation:ml-aurora 20s ease-in-out infinite}
.ml-root *{box-sizing:border-box}
.ml-blob{position:absolute;border-radius:50%;filter:blur(70px);pointer-events:none;opacity:.55}
.ml-blob1{width:340px;height:340px;background:#1E6FFF;top:-90px;left:-80px;animation:ml-blob1 16s ease-in-out infinite}
.ml-blob2{width:300px;height:300px;background:#0ea5e9;bottom:-80px;right:-70px;opacity:.35;animation:ml-blob2 19s ease-in-out infinite}
.ml-bubbles{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ml-bubble{position:absolute;bottom:-70px;border-radius:50%;background:radial-gradient(circle at 30% 28%,rgba(255,255,255,.55),rgba(255,255,255,.12) 45%,rgba(30,111,255,.10) 100%);border:1px solid rgba(255,255,255,.32);animation:ml-rise linear infinite;will-change:transform,opacity}
.ml-wave{position:absolute;left:0;bottom:0;width:100%;height:110px;overflow:hidden;pointer-events:none}
.ml-wave svg{position:absolute;left:0;bottom:0;width:200%;height:100%;animation:ml-wave 14s linear infinite}
.ml-wave svg.w2{animation-duration:22s;animation-direction:reverse;opacity:.7;bottom:-6px}
.ml-wrap{position:relative;z-index:2;width:100%;max-width:400px}
.ml-logo{position:relative;text-align:center;margin-bottom:22px}
.ml-dropbox{position:relative;width:96px;height:96px;margin:0 auto 6px}
.ml-ring{position:absolute;left:50%;top:60%;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;border:2px solid rgba(96,165,250,.7);opacity:0;animation:ml-ring 3.8s ease-out infinite}
.ml-drop{position:absolute;inset:0;animation:ml-dropfall 1.5s cubic-bezier(.55,0,.6,1) both;filter:drop-shadow(0 6px 18px rgba(30,111,255,.55))}
.ml-title{margin:0;font-size:30px;font-weight:900;letter-spacing:-1px;color:#fff;animation:ml-fade .8s .9s both}
.ml-sub{margin:4px 0 0;font-size:13px;color:#94A3B8;animation:ml-fade .8s 1.05s both}
.ml-greet{margin:10px 0 0;font-size:15px;font-weight:700;color:#93C5FD;animation:ml-fade .8s 1.2s both}
.ml-card{background:rgba(255,255,255,.07);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.12);animation:ml-cardup .9s .55s cubic-bezier(.2,.8,.2,1) both}
.ml-shk{animation:ml-shake .5s cubic-bezier(.36,.07,.19,.97) both}
.ml-h2{margin:0 0 16px;font-size:18px;font-weight:900;color:#fff}
.ml-field{animation:ml-fieldin .6s both}
.ml-f1{animation-delay:1.1s}.ml-f2{animation-delay:1.25s}.ml-f3{animation-delay:1.4s}.ml-f4{animation-delay:1.55s}
.ml-label{display:block;margin-bottom:6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#94A3B8}
.ml-inwrap{display:flex;align-items:stretch;margin-bottom:12px;border-radius:12px;background:rgba(15,23,42,.55);border:1.5px solid rgba(148,163,184,.28);transition:border-color .2s,box-shadow .2s}
.ml-inwrap:focus-within{border-color:#1E6FFF;box-shadow:0 0 0 3px rgba(30,111,255,.28),0 0 22px rgba(30,111,255,.55)}
.ml-prefix{display:flex;align-items:center;padding:0 12px;font-weight:800;font-size:15px;color:#93C5FD;border-right:1px solid rgba(148,163,184,.25);user-select:none;white-space:nowrap}
.ml-input{flex:1;min-width:0;width:100%;padding:13px 14px;background:transparent;border:none;outline:none;color:#F1F5F9;font-size:15px;font-family:inherit}
.ml-input::placeholder{color:#64748B}
.ml-eye{background:transparent;border:none;cursor:pointer;padding:0 12px;color:#94A3B8;display:flex;align-items:center}
.ml-eye:hover{color:#fff}
.ml-warn{margin:-4px 0 10px;font-size:12px;font-weight:600;color:#FBBF24}
.ml-err{margin:0 0 12px;font-size:13px;font-weight:700;color:#FCA5A5;animation:ml-fade .3s both}
.ml-block{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.4);font-size:13px;font-weight:700;color:#FCA5A5}
.ml-btn{position:relative;width:100%;height:48px;border:none;border-radius:12px;color:#fff;font-size:15px;font-weight:800;font-family:inherit;cursor:pointer;background:#1E6FFF;box-shadow:0 8px 24px rgba(30,111,255,.45);display:flex;align-items:center;justify-content:center;transition:background .35s,box-shadow .35s,transform .1s}
.ml-btn:active:not(:disabled){transform:scale(.98)}
.ml-btn:disabled{cursor:default;background:#334155;box-shadow:none;color:#94A3B8}
.ml-btn.ok{background:#22C55E;box-shadow:0 8px 24px rgba(34,197,94,.5);color:#fff}
.ml-spin{width:22px;height:22px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;animation:ml-spin .75s linear infinite}
.ml-check{stroke-dasharray:1;stroke-dashoffset:0;animation:ml-draw .55s .05s ease-out both}
.ml-expand{position:fixed;z-index:60;width:40px;height:40px;border-radius:50%;pointer-events:none;animation:ml-expand .65s cubic-bezier(.7,0,.2,1) forwards}
.ml-notice{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(251,191,36,.14);border:1px solid rgba(251,191,36,.45);font-size:13px;font-weight:700;color:#FDE68A;line-height:1.5}
.ml-wait{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(30,111,255,.16);border:1px solid rgba(96,165,250,.5);font-size:13px;font-weight:700;color:#BFDBFE;line-height:1.5}
.ml-forgot{display:block;width:100%;margin-top:16px;background:none;border:none;color:#93C5FD;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;text-decoration:underline;text-underline-offset:3px;animation:ml-fade .7s 1.8s both}
.ml-fover{position:fixed;inset:0;z-index:40;background:rgba(2,6,23,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;animation:ml-fade .25s both}
.ml-fcard{width:100%;max-width:400px;max-height:92vh;overflow-y:auto;background:rgba(15,23,42,.97);border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:20px;box-shadow:0 24px 70px rgba(0,0,0,.6);animation:ml-cardup .4s both}
.ml-opt{display:block;width:100%;text-align:left;margin-bottom:10px;padding:13px 14px;border-radius:12px;border:1.5px solid rgba(148,163,184,.3);background:rgba(255,255,255,.05);color:#F1F5F9;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer}
.ml-opt:hover{border-color:#1E6FFF;background:rgba(30,111,255,.15)}
@keyframes ml-aurora{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes ml-blob1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(120px,90px) scale(1.2)}}
@keyframes ml-blob2{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-110px,-80px) scale(1.15)}}
@keyframes ml-rise{0%{transform:translate3d(0,0,0) scale(.7);opacity:0}8%{opacity:.9}50%{transform:translate3d(calc(var(--x) * .6),-55vh,0) scale(1)}100%{transform:translate3d(var(--x),-115vh,0) scale(1.08);opacity:.15}}
@keyframes ml-wave{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes ml-dropfall{0%{transform:translateY(-320px) scaleY(1.15) scaleX(.9);opacity:0}12%{opacity:1}55%{transform:translateY(0) scaleY(1.1) scaleX(.92)}68%{transform:translateY(6px) scale(1.18,.82)}82%{transform:translateY(0) scale(.94,1.06)}100%{transform:translateY(0) scale(1)}}
@keyframes ml-ring{0%{transform:scale(.4);opacity:0}6%{opacity:.75}100%{transform:scale(2.6);opacity:0}}
@keyframes ml-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ml-cardup{from{opacity:0;transform:translateY(80px) scale(.96)}to{opacity:1;transform:none}}
@keyframes ml-fieldin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes ml-shake{0%,100%{transform:translateX(0)}15%{transform:translateX(-12px)}30%{transform:translateX(10px)}45%{transform:translateX(-8px)}60%{transform:translateX(6px)}75%{transform:translateX(-3px)}}
@keyframes ml-spin{to{transform:rotate(360deg)}}
@keyframes ml-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes ml-expand{from{transform:scale(1)}to{transform:scale(var(--k))}}
`;

function LoginPage({ onLogin }) {
  const [digits, setDigits] = useState("");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | loading | success | expand
  const [shaking, setShaking] = useState(false);
  const [lockLeft, setLockLeft] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [dbUsers, setDbUsers] = useState([]);
  const [expand, setExpand] = useState(null);
  const dbUsersRef = useRef([]);
  const usersLoadedRef = useRef(false);
  const [showForgot, setShowForgot] = useState(false);
  const [notice, setNotice] = useState(() => popLogoutNotice());
  const [waiting, setWaiting] = useState(null);   // { reqKey, status } — qurilma ruxsati kutilmoqda
  const pendingLoginRef = useRef(null);
  const phoneRef = useRef(null);
  const btnRef = useRef(null);
  const caretRef = useRef(null);
  const timers = useRef([]);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  const reduced = false; // animatsiyalar telefon sozlamasidan qat'i nazar doim yoniq
  const isNarrow = typeof window !== "undefined" && window.innerWidth < 768;
  const bubbles = isNarrow ? LOGIN_BUBBLES.filter((_, i) => i % 7 !== 3) : LOGIN_BUBBLES;

  useEffect(() => {
    const offUsers = onValue(ref(db, "users"), (snap) => {
      const data = snap.val();
      const list = data ? Object.entries(data).map(([k, v]) => ({ ...v, _key: k })) : [];
      dbUsersRef.current = list;
      usersLoadedRef.current = true;
      setDbUsers(list);
    });
    let offBlocked = () => {};
    const did = getDeviceId();
    if (did) offBlocked = onValue(ref(db, `blockedDevices/${did}`), (snap) => setBlocked(!!snap.val()), () => {});
    return () => { offUsers(); offBlocked(); timers.current.forEach(clearTimeout); };
  }, []);

  // Urinishlar himoyasi: teskari sanoq
  useEffect(() => {
    const tick = () => {
      const g = loginGuardRead();
      const left = g.until > Date.now() ? Math.ceil((g.until - Date.now()) / 1000) : 0;
      setLockLeft(left);
      if (!left && g.until) { loginGuardWrite({ fails: 0, until: 0 }); setErr(""); }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Mavjud STATIK adminlar ro'yxati (o'zgarishsiz saqlangan)
  const staticAdmins = [
    { id: 1, name: "Jaloliddin", phone: "+998901234567", password: "admin123", role: "super_admin" },
    { id: 2, name: "Jaloliddin", phone: "+998901234568", password: "admin123", role: "admin" },
  ];
  // Avval bazadagi `users`, topilmasa statik adminlar. Statik admin birinchi marta kirganda bazaga ko'chiriladi.
  const findUser = async (d9, pw) => {
    let list = dbUsersRef.current;
    let loaded = usersLoadedRef.current;
    let markers = {};
    try {
      const snap = await Promise.race([get(ref(db, "users")), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000))]);
      const d = snap.val();
      list = d ? Object.entries(d).map(([k, v]) => ({ ...v, _key: k })) : [];
      loaded = true;
      try { markers = (await get(ref(db, "staticMigrated"))).val() || {}; } catch {}
    } catch {}
    const dbHit = list.find(x => phoneLast9(x.phone) === d9 && x.password === pw);
    if (dbHit) return dbHit;
    const st = staticAdmins.find(a => phoneLast9(a.phone) === d9 && a.password === pw);
    if (!st) return null;
    // Statik admin avval bazaga ko'chirilgan bo'lsa (parol yoki telefon o'zgargan), eski parol endi ishlamaydi
    if (list.some(x => x.migratedFrom === "static-" + st.id) || markers["static-" + st.id]) return null;
    if (loaded && !list.some(x => phoneLast9(x.phone) === d9)) {
      try {
        const r = await push(ref(db, "users"), { name: st.name, phone: st.phone, password: st.password, role: st.role, createdAt: todayYMD(), migratedFrom: "static-" + st.id });
        return { ...st, _key: r.key };
      } catch {}
    }
    return st;
  };

  // Telefon maydoni (faqat 9 raqam, (90) 123-45-67)
  const formatted = phoneFormat(digits);
  useEffect(() => {
    const k = caretRef.current;
    if (k == null) return;
    caretRef.current = null;
    const el = phoneRef.current;
    if (el && document.activeElement === el) { const p = phoneCaretPos(phoneFormat(digits), k); try { el.setSelectionRange(p, p); } catch {} }
  }, [digits]);
  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const caret = e.target.selectionStart == null ? raw.length : e.target.selectionStart;
    let nd = phoneDigits(raw);
    let k;
    if (nd.length - digits.length > 1) { nd = phoneNormalize(nd); k = nd.length; }            // paste / avtoto'ldirish
    else if (nd === digits && raw.length === formatted.length - 1) {                                // faqat formatlash belgisi o'chirildi
      k = phoneDigits(raw.slice(0, caret)).length;
      if (k > 0) { nd = digits.slice(0, k - 1) + digits.slice(k); k = k - 1; }
    } else k = phoneDigits(raw.slice(0, caret)).length;
    nd = nd.slice(0, 9);
    caretRef.current = Math.min(k, nd.length);
    setDigits(nd);
    setErr(lockLeft > 0 ? err : "");
  };
  const handlePhonePaste = (e) => {
    e.preventDefault();
    const txt = (e.clipboardData || window.clipboardData).getData("text") || "";
    const nd = phoneNormalize(txt);
    const next = nd.length >= 9 ? nd : (digits + nd).slice(0, 9);
    caretRef.current = next.length;
    setDigits(next);
  };

  const canSubmit = digits.length === 9 && pass.length > 0 && phase === "idle" && !blocked && lockLeft === 0 && !waiting;
  // Muvaffaqiyatli kirish: sessiya yoziladi, tugma yashil bo'ladi, ekran kengayib panelga o'tadi
  const finishLogin = (u) => {
    loginGuardWrite({ fails: 0, until: 0 });
    setNotice(""); setErr("");
    if (u._key) {
      try { update(ref(db, `users/${u._key}`), { lastLogin: new Date().toISOString() }).catch(() => {}); } catch {}
      registerSession(u);
      if (u.migratedFrom) { try { set(ref(db, `staticMigrated/${u.migratedFrom}`), true).catch(() => {}); } catch {} }
    }
    setPhase("success");
    later(() => {
      if (reduced) { onLogin(u); return; }
      const b = btnRef.current ? btnRef.current.getBoundingClientRect() : null;
      const x = b ? b.left + b.width / 2 : window.innerWidth / 2;
      const y = b ? b.top + b.height / 2 : window.innerHeight / 2;
      const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      setExpand({ x, y, k: Math.ceil(far / 20) + 2 });
      setPhase("expand");
      later(() => onLogin(u), 650);
    }, reduced ? 200 : 950);
  };
  // Avval chiqarilgan qurilma qayta kirmoqchi: egaga ruxsat so'rovi yuboriladi
  const startAccessRequest = async (u, pw) => {
    const did = getDeviceId();
    try {
      const snap = await get(ref(db, "accessRequests"));
      const all = snap.val() || {};
      let rk = Object.keys(all).find(k => all[k].userKey === u._key && all[k].deviceId === did && all[k].status === "pending");
      if (!rk) {
        const r = await push(ref(db, "accessRequests"), { userKey: u._key, userName: u.name || "", role: u.role || "", deviceId: did, device: getDeviceInfo(), status: "pending", createdAt: new Date().toISOString() });
        rk = r.key;
        fetchIpGeo().then(g => { if (g) update(ref(db, `accessRequests/${rk}`), { ip: g.ip || "", city: g.city || "", country: g.country || "" }).catch(() => {}); }).catch(() => {});
      }
      pendingLoginRef.current = { u, pw };
      setPass(""); setPhase("idle");
      setWaiting({ reqKey: rk, status: "pending" });
    } catch { setErr("So'rovni yuborib bo'lmadi. Internetni tekshirib qayta urinib ko'ring"); setPhase("idle"); }
  };
  // Ega javobini kutish: ruxsat bo'lsa avtomatik kiradi
  useEffect(() => {
    if (!waiting || !waiting.reqKey) return;
    const off = onValue(ref(db, `accessRequests/${waiting.reqKey}`), async (snap) => {
      const v = snap.val();
      if (!v) { setWaiting(null); setErr("So'rov bekor qilindi"); return; }
      if (v.status === "denied") { setWaiting(w => (w ? { ...w, status: "denied" } : w)); return; }
      if (v.status === "approved") {
        const pl = pendingLoginRef.current;
        if (!pl) return;
        pendingLoginRef.current = null;
        try {
          const cur = (await get(ref(db, `users/${pl.u._key}`))).val();
          setWaiting(null);
          if (!cur || cur.password !== pl.pw) { setErr("Hisob ma'lumotlari o'zgargan. Qayta kiring"); return; }
          finishLogin({ ...cur, _key: pl.u._key });
        } catch { setWaiting(null); setErr("Kirib bo'lmadi. Qayta urinib ko'ring"); }
      }
    }, () => {});
    return () => off();
  }, [waiting && waiting.reqKey]);
  const submit = () => {
    if (!canSubmit) return;
    setErr(""); setPhase("loading");
    later(async () => {
      const u = await findUser(digits, pass);
      if (!u) {
        const g = loginGuardRead();
        const fails = g.fails + 1;
        if (fails >= LOGIN_MAX_FAILS) {
          loginGuardWrite({ fails: 0, until: Date.now() + LOGIN_LOCK_MS });
          setLockLeft(Math.ceil(LOGIN_LOCK_MS / 1000));
          setErr("");
        } else {
          loginGuardWrite({ fails, until: 0 });
          setErr(`Telefon yoki parol noto'g'ri. Qolgan urinishlar: ${LOGIN_MAX_FAILS - fails}`);
        }
        setPass(""); setPhase("idle"); setShaking(true); later(() => setShaking(false), 520);
        return;
      }
      if (u._key) {
        const did = getDeviceId();
        if (did) {
          try {
            const sv = (await get(ref(db, `sessions/${u._key}/${did}`))).val();
            if (sv && sv.revoked && !sv.selfRevoked) { await startAccessRequest(u, pass); return; }
          } catch {}
        }
      }
      finishLogin(u);
    }, reduced ? 150 : 650);
  };

  const hour = new Date().getHours();
  const greet = hour >= 5 && hour < 11 ? "Xayrli tong" : hour >= 11 && hour < 17 ? "Xayrli kun" : hour >= 17 && hour < 22 ? "Xayrli kech" : "Xayrli tun";
  const mm = String(Math.floor(lockLeft / 60)).padStart(2, "0");
  const ss = String(lockLeft % 60).padStart(2, "0");
  const opWarn = digits.length >= 2 && !phoneOperatorOk(digits);
  let panelBg = C.bg;
  try { if (localStorage.getItem("dark") === "1") panelBg = "#0F172A"; } catch {}

  return (
    <div className="ml-root">
      <style>{LOGIN_CSS}</style>
      <div className="ml-blob ml-blob1" />
      <div className="ml-blob ml-blob2" />
      <div className="ml-bubbles" aria-hidden="true">
        {bubbles.map((b, i) => (
          <span key={i} className="ml-bubble" style={{ left: b.l + "%", width: b.s, height: b.s, animationDuration: b.d + "s", animationDelay: b.t + "s", "--x": b.x + "px" }} />
        ))}
      </div>
      <div className="ml-wave" aria-hidden="true">
        <svg className="w2" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0 50 Q150 10 300 50 T600 50 T900 50 T1200 50 V120 H0Z" fill="#1E6FFF" fillOpacity=".25" /></svg>
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0 70 Q150 30 300 70 T600 70 T900 70 T1200 70 V120 H0Z" fill="#1E6FFF" fillOpacity=".4" /></svg>
      </div>

      <div className="ml-wrap">
        <div className="ml-logo">
          <div className="ml-dropbox">
            <span className="ml-ring" style={{ animationDelay: "1.4s" }} />
            <span className="ml-ring" style={{ animationDelay: "2.6s" }} />
            <span className="ml-ring" style={{ animationDelay: "3.8s" }} />
            <svg className="ml-drop" viewBox="0 0 100 100">
              <defs>
                <linearGradient id="mlDropG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7DB3FF" /><stop offset="1" stopColor="#1E6FFF" /></linearGradient>
              </defs>
              <path d="M50 6 C50 6 20 44 20 64 a30 30 0 0 0 60 0 C80 44 50 6 50 6Z" fill="url(#mlDropG)" />
              <path d="M38 62 a13 13 0 0 0 10 14" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" fill="none" />
            </svg>
          </div>
          <h1 className="ml-title">MSMUZ</h1>
          <p className="ml-sub">Ichimlik boshqaruv tizimi</p>
          <p className="ml-greet">{greet} 👋</p>
        </div>

        <div className={shaking ? "ml-shk" : ""}>
        <div className="ml-card">
          <h2 className="ml-h2 ml-field ml-f1">Tizimga kirish</h2>

          {notice && <div className="ml-notice">{notice}</div>}
          {waiting && (
            <div className={waiting.status === "denied" ? "ml-block" : "ml-wait"}>
              {waiting.status === "denied" ? "⛔ Ruxsat berilmadi. Egaga murojaat qiling." : "⏳ Bu qurilma avval tizimdan chiqarilgan. Egaga ruxsat so'rovi yuborildi. Ruxsat berilishini kuting..."}
              <button type="button" className="ml-forgot" style={{ animation: "none", marginTop: 8 }} onClick={() => { setWaiting(null); pendingLoginRef.current = null; }}>{waiting.status === "denied" ? "Yopish" : "Bekor qilish"}</button>
            </div>
          )}
          {blocked && <div className="ml-block">Bu qurilma bloklangan. Egaga murojaat qiling</div>}
          {lockLeft > 0 && !blocked && <div className="ml-block">Juda ko'p noto'g'ri urinish. {mm}:{ss} dan keyin qayta urinib ko'ring</div>}

          <div className="ml-field ml-f2">
            <label className="ml-label">Telefon raqam</label>
            <div className="ml-inwrap">
              <span className="ml-prefix">+998</span>
              <input ref={phoneRef} className="ml-input" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="(90) 123-45-67"
                value={formatted} onChange={handlePhoneChange} onPaste={handlePhonePaste} disabled={phase !== "idle" || blocked || !!waiting} />
            </div>
            {opWarn && <p className="ml-warn">⚠️ Operator kodi ({digits.slice(0, 2)}) odatiy ro'yxatda yo'q. Raqamni tekshirib ko'ring</p>}
          </div>

          <div className="ml-field ml-f3">
            <label className="ml-label">Parol</label>
            <div className="ml-inwrap">
              <input className="ml-input" type={showPass ? "text" : "password"} placeholder="Parolni kiriting" autoComplete="current-password"
                value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} disabled={phase !== "idle" || blocked || !!waiting} />
              <button type="button" className="ml-eye" onClick={() => setShowPass(v => !v)} aria-label={showPass ? "Parolni yashirish" : "Parolni ko'rsatish"}>
                {showPass ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </div>
          </div>

          {err && <p className="ml-err">{err}</p>}

          <div className="ml-field ml-f4">
            <button ref={btnRef} type="button" className={"ml-btn" + ((phase === "success" || phase === "expand") ? " ok" : "")} onClick={submit} disabled={!canSubmit && phase === "idle"}>
              {phase === "loading" && <span className="ml-spin" />}
              {(phase === "success" || phase === "expand") && (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path className="ml-check" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
              {phase === "idle" && "Kirish →"}
            </button>
          </div>
        </div>
        </div>
        <button type="button" className="ml-forgot" onClick={() => setShowForgot(true)}>Raqam yoki parolni esingizdan chiqdimi?</button>
      </div>

      {showForgot && <ForgotFlow users={dbUsers} onClose={() => setShowForgot(false)} />}
      {expand && <div className="ml-expand" style={{ left: expand.x - 20, top: expand.y - 20, background: panelBg, "--k": expand.k }} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ─── YANGI BLOKLAR (Bosqich B, C, D) ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════

// ─── UMUMIY YORDAMCHILAR ───────────────────────────────────────────────
const GEO_URL = "https://msmuz-web.vercel.app/api/geo";
// Statik adminlarning telefonlari (boshqa foydalanuvchi egallab olmasligi uchun)
const RESERVED_STATIC_PHONE9 = ["901234567", "901234568"];
const TEMP_PASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; // I, O, l, o, 0, 1 yo'q

function getStoredUser() { try { const u = localStorage.getItem("msmuz_user"); return u ? JSON.parse(u) : null; } catch { return null; } }
function isEga(role) { return role === "super_admin" || role === "owner"; }
function todayYMD() { return new Date().toISOString().split("T")[0]; }
function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function genTempPassword(len = 8) {
  const n = TEMP_PASS_ALPHABET.length;
  const limit = Math.floor(256 / n) * n;
  let out = "";
  while (out.length < len) {
    const buf = new Uint8Array(len * 2);
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && out.length < len; i++) if (buf[i] < limit) out += TEMP_PASS_ALPHABET[buf[i] % n];
  }
  return out;
}
function passStrength(p) {
  const s = p || "";
  if (s.length < 6) return { label: "Zaif", color: C.red, pct: 25 };
  let sc = 0;
  if (s.length >= 8) sc++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) sc++;
  if (/\d/.test(s)) sc++;
  if (/[^A-Za-z0-9]/.test(s)) sc++;
  if (sc <= 1) return { label: "Zaif", color: C.red, pct: 30 };
  if (sc === 2) return { label: "O'rtacha", color: C.orange, pct: 62 };
  return { label: "Kuchli", color: C.green, pct: 100 };
}
// Telefon "standart"mi: 9 raqam yoki +998 + 9 raqam
function phoneIsStandard(p) {
  const d = phoneDigits(p);
  return d.length === 9 || (d.length === 12 && d.startsWith("998"));
}
function phoneTaken(d9, all, exceptKey) {
  const list = Object.entries(all || {});
  if (list.some(([k, v]) => k !== exceptKey && v && phoneLast9(v.phone) === d9)) return true;
  if (RESERVED_STATIC_PHONE9.includes(d9)) {
    const mine = exceptKey && all && all[exceptKey];
    if (!(mine && phoneLast9(mine.phone) === d9)) return true;
  }
  return false;
}
function logActivity(type, by, target) {
  try { push(ref(db, "activityLog"), { type: type || "", by: by || "", target: target || "", at: new Date().toISOString() }); } catch {}
}
function copyText(t) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t); } catch {}
  try { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); document.body.removeChild(a); } catch {}
  return Promise.resolve();
}

function EyeSvg({ off }) {
  return off ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
  );
}

const NB_INP = { width: "100%", padding: "11px 14px", borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10 };
const NB_LABEL = { color: C.textSub, fontSize: 11, fontWeight: 700, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.3 };

// Parol maydoni (ko'z tugmasi bilan) — oddiy fon uchun
function PassInput({ value, onChange, placeholder, autoComplete, onEnter, shown, setShown }) {
  const [localShown, setLocalShown] = useState(false);
  const isShown = shown !== undefined ? shown : localShown;
  const toggle = () => (setShown ? setShown(!isShown) : setLocalShown(v => !v));
  return (
    <div style={{ position: "relative", marginBottom: 10 }}>
      <input type={isShown ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete || "off"}
        onKeyDown={e => { if (e.key === "Enter" && onEnter) onEnter(); }}
        style={{ ...NB_INP, marginBottom: 0, paddingRight: 44 }} />
      <button type="button" onClick={toggle} aria-label={isShown ? "Yashirish" : "Ko'rsatish"}
        style={{ position: "absolute", right: 4, top: 0, bottom: 0, width: 40, background: "transparent", border: "none", cursor: "pointer", color: C.textSub, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <EyeSvg off={isShown} />
      </button>
    </div>
  );
}
function StrengthBar({ pass }) {
  if (!pass) return null;
  const st = passStrength(pass);
  return (
    <div style={{ margin: "-2px 0 10px" }}>
      <div style={{ height: 6, borderRadius: 4, background: C.border, overflow: "hidden" }}>
        <div style={{ width: st.pct + "%", height: "100%", background: st.color, transition: "width .25s, background .25s" }} />
      </div>
      <p style={{ margin: "4px 0 0", fontSize: 11, fontWeight: 700, color: st.color }}>Parol kuchi: {st.label}</p>
    </div>
  );
}
// 9 raqamli telefon maydoni (+998 qo'zg'almas) — oddiy fon uchun
function PhoneInput9({ digits, onChange, disabled }) {
  const inputRef = useRef(null);
  const caretRef = useRef(null);
  const formatted = phoneFormat(digits);
  useEffect(() => {
    const k = caretRef.current;
    if (k == null) return;
    caretRef.current = null;
    const el = inputRef.current;
    if (el && document.activeElement === el) { const p = phoneCaretPos(phoneFormat(digits), k); try { el.setSelectionRange(p, p); } catch {} }
  }, [digits]);
  const handleChange = (e) => {
    const raw = e.target.value;
    const caret = e.target.selectionStart == null ? raw.length : e.target.selectionStart;
    let nd = phoneDigits(raw);
    let k;
    if (nd.length - digits.length > 1) { nd = phoneNormalize(nd); k = nd.length; }
    else if (nd === digits && raw.length === formatted.length - 1) {
      k = phoneDigits(raw.slice(0, caret)).length;
      if (k > 0) { nd = digits.slice(0, k - 1) + digits.slice(k); k = k - 1; }
    } else k = phoneDigits(raw.slice(0, caret)).length;
    nd = nd.slice(0, 9);
    caretRef.current = Math.min(k, nd.length);
    onChange(nd);
  };
  const handlePaste = (e) => {
    e.preventDefault();
    const txt = (e.clipboardData || window.clipboardData).getData("text") || "";
    const nd = phoneNormalize(txt);
    const next = nd.length >= 9 ? nd : (digits + nd).slice(0, 9);
    caretRef.current = next.length;
    onChange(next);
  };
  return (
    <div>
      <div style={{ display: "flex", alignItems: "stretch", border: `1.5px solid ${C.border}`, borderRadius: 9, background: "#F8FAFF", marginBottom: 6, opacity: disabled ? 0.6 : 1 }}>
        <span style={{ display: "flex", alignItems: "center", padding: "0 12px", fontWeight: 800, fontSize: 14, color: C.primary, borderRight: `1px solid ${C.border}`, userSelect: "none" }}>+998</span>
        <input ref={inputRef} type="tel" inputMode="numeric" autoComplete="off" placeholder="(90) 123-45-67" value={formatted} disabled={disabled}
          onChange={handleChange} onPaste={handlePaste}
          style={{ flex: 1, minWidth: 0, padding: "11px 12px", border: "none", outline: "none", background: "transparent", fontSize: 14, color: C.text, fontFamily: "inherit" }} />
      </div>
      {digits.length >= 2 && !phoneOperatorOk(digits) && <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 600, color: C.red }}>Operator kodi ({digits.slice(0, 2)}) noto'g'ri</p>}
    </div>
  );
}
function Notice({ msg }) {
  if (!msg) return null;
  return <p style={{ margin: "0 0 10px", padding: "8px 12px", borderRadius: 8, fontSize: 13, fontWeight: 700, background: msg.ok ? C.greenBg : C.redBg, color: msg.ok ? "#15803D" : "#B91C1C" }}>{msg.text}</p>;
}
const NB_OVERLAY = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 };

// ─── PROFIL OYNASI (Bosqich B — barcha rollar) ─────────────────────────
function ProfileModal({ user, onClose, onUserUpdate }) {
  const [key, setKey] = useState(user._key || "");
  const [rec, setRec] = useState(null);
  const [loadErr, setLoadErr] = useState(false);
  const [curPass, setCurPass] = useState("");
  const [newDigits, setNewDigits] = useState("");
  const [np1, setNp1] = useState("");
  const [np2, setNp2] = useState("");
  const [msgPhone, setMsgPhone] = useState(null);
  const [msgPass, setMsgPass] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off = () => {};
    let dead = false;
    (async () => {
      try {
        let k = user._key;
        const snap = await get(ref(db, "users"));
        const all = snap.val() || {};
        let created = false;
        if (!k || !all[k]) {
          const hits = Object.entries(all).filter(([, v]) => v && phoneLast9(v.phone) === phoneLast9(user.phone));
          const hit = hits.find(([, v]) => v.password === user.password) || hits[0];
          if (hit) k = hit[0];
          else {
            // Statik admin hali bazaga ko'chirilmagan bo'lsa — hozir ko'chiriladi
            const body = { name: user.name || "", phone: user.phone || "", password: user.password || "", role: user.role || "", createdAt: todayYMD() };
            if (user.id) body.migratedFrom = "static-" + user.id;
            const r = await push(ref(db, "users"), body);
            k = r.key;
          }
          created = true;
        }
        if (dead) return;
        setKey(k);
        if (created || user._key !== k) onUserUpdate({ ...user, _key: k });
        off = onValue(ref(db, `users/${k}`), s => { if (!dead) setRec(s.val()); });
      } catch { if (!dead) setLoadErr(true); }
    })();
    return () => { dead = true; off(); };
  }, []);

  const verifyCurrent = async () => {
    if (!curPass) { return "Avval joriy parolni kiriting"; }
    const s = await get(ref(db, `users/${key}`));
    const v = s.val();
    if (!v || v.password !== curPass) return "Joriy parol noto'g'ri";
    return "";
  };

  const savePhone = async () => {
    if (busy) return;
    setMsgPhone(null);
    if (!key) { setMsgPhone({ ok: false, text: "Profil hali yuklanmadi" }); return; }
    if (newDigits.length !== 9) { setMsgPhone({ ok: false, text: "Telefon 9 ta raqamdan iborat bo'lishi kerak" }); return; }
    if (!phoneOperatorOk(newDigits)) { setMsgPhone({ ok: false, text: "Operator kodi noto'g'ri" }); return; }
    setBusy(true);
    try {
      const bad = await verifyCurrent();
      if (bad) { setMsgPhone({ ok: false, text: bad }); setBusy(false); return; }
      const snap = await get(ref(db, "users"));
      const all = snap.val() || {};
      if (all[key] && phoneLast9(all[key].phone) === newDigits) { setMsgPhone({ ok: false, text: "Bu raqam allaqachon sizniki" }); setBusy(false); return; }
      if (phoneTaken(newDigits, all, key)) { setMsgPhone({ ok: false, text: "Bu raqam boshqa foydalanuvchida bor" }); setBusy(false); return; }
      const phone = "+998" + newDigits;
      markSelfChange(key, { phone });
      await update(ref(db, `users/${key}`), { phone });
      onUserUpdate({ ...user, _key: key, phone });
      setNewDigits(""); setCurPass("");
      setMsgPhone({ ok: true, text: "Telefon raqam yangilandi" });
    } catch { setMsgPhone({ ok: false, text: "Xatolik: internetni tekshirib qayta urinib ko'ring" }); }
    setBusy(false);
  };

  const savePass = async () => {
    if (busy) return;
    setMsgPass(null);
    if (!key) { setMsgPass({ ok: false, text: "Profil hali yuklanmadi" }); return; }
    if (np1.length < 6) { setMsgPass({ ok: false, text: "Yangi parol kamida 6 belgi bo'lsin" }); return; }
    if (np1 !== np2) { setMsgPass({ ok: false, text: "Yangi parollar bir xil emas" }); return; }
    setBusy(true);
    try {
      const bad = await verifyCurrent();
      if (bad) { setMsgPass({ ok: false, text: bad }); setBusy(false); return; }
      if (np1 === curPass) { setMsgPass({ ok: false, text: "Yangi parol eskisidan farq qilsin" }); setBusy(false); return; }
      markSelfChange(key, { password: np1 });
      await update(ref(db, `users/${key}`), { password: np1, passwordChangedAt: new Date().toISOString() });
      onUserUpdate({ ...user, _key: key, password: np1 });
      setNp1(""); setNp2(""); setCurPass("");
      setMsgPass({ ok: true, text: "Parol yangilandi" });
    } catch { setMsgPass({ ok: false, text: "Xatolik: internetni tekshirib qayta urinib ko'ring" }); }
    setBusy(false);
  };

  const curPhone = (rec && rec.phone) || user.phone || "";
  const curD = phoneNormalize(curPhone);
  return (
    <div onClick={onClose} style={NB_OVERLAY}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 18, padding: 20, width: "100%", maxWidth: 420, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.35)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ margin: 0, color: C.text, fontWeight: 900, fontSize: 17 }}>👤 Profil</h3>
          <button onClick={onClose} style={{ background: "transparent", border: "none", fontSize: 20, cursor: "pointer", color: C.textSub }}>✕</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: "#F0F7FF", borderRadius: 12, marginBottom: 16 }}>
          <Av name={user.name} size={46} color={ROLE_COLORS[user.role] || C.primary} />
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontWeight: 900, fontSize: 16, color: C.text }}>{user.name}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{ROLE_LABELS[user.role] || getJobInfo(user.role).label}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>📞 {curD.length === 9 ? "+998 " + phoneFormat(curD) : (curPhone || "—")}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>🕒 Oxirgi kirish: {fmtDateTime(rec && rec.lastLogin)}</p>
          </div>
        </div>
        {loadErr && <Notice msg={{ ok: false, text: "Profilni yuklab bo'lmadi. Internetni tekshiring" }} />}

        <label style={NB_LABEL}>Joriy parol (o'zgartirish uchun shart)</label>
        <PassInput value={curPass} onChange={setCurPass} placeholder="Joriy parolni kiriting" autoComplete="current-password" />

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginTop: 6 }}>
          <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>📞 Telefon raqamni o'zgartirish</h4>
          <PhoneInput9 digits={newDigits} onChange={setNewDigits} />
          <Notice msg={msgPhone} />
          <Btn full onClick={savePhone} disabled={busy || newDigits.length !== 9 || !curPass}>Telefonni saqlash</Btn>
        </div>

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginTop: 16 }}>
          <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>🔒 Parolni o'zgartirish</h4>
          <PassInput value={np1} onChange={setNp1} placeholder="Yangi parol (kamida 6 belgi)" autoComplete="new-password" />
          <StrengthBar pass={np1} />
          <PassInput value={np2} onChange={setNp2} placeholder="Yangi parolni takrorlang" autoComplete="new-password" />
          {np2 && np1 !== np2 && <p style={{ margin: "-4px 0 10px", fontSize: 12, fontWeight: 600, color: C.red }}>Parollar bir xil emas</p>}
          <Notice msg={msgPass} />
          <Btn full onClick={savePass} disabled={busy || np1.length < 6 || np1 !== np2 || !curPass}>Parolni saqlash</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── QURILMA VA JOYLASHUV (Bosqich C) ──────────────────────────────────
function getDeviceInfo() {
  const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  let browser = "Noma'lum";
  const v = (re) => { const m = ua.match(re); return m ? m[1].split(".")[0] : ""; };
  if (/; wv\)/.test(ua) || /Version\/[\d.]+ Chrome\//.test(ua) && /Android/.test(ua)) browser = "Android WebView (ilova)";
  else if (/Edg\//.test(ua)) browser = "Edge " + v(/Edg\/([\d.]+)/);
  else if (/OPR\//.test(ua)) browser = "Opera " + v(/OPR\/([\d.]+)/);
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Browser " + v(/SamsungBrowser\/([\d.]+)/);
  else if (/Firefox\//.test(ua)) browser = "Firefox " + v(/Firefox\/([\d.]+)/);
  else if (/CriOS\//.test(ua)) browser = "Chrome (iOS) " + v(/CriOS\/([\d.]+)/);
  else if (/Chrome\//.test(ua)) browser = "Chrome " + v(/Chrome\/([\d.]+)/);
  else if (/Safari\//.test(ua)) browser = "Safari " + v(/Version\/([\d.]+)/);
  let os = "Noma'lum";
  if (/Android/.test(ua)) os = "Android " + ((ua.match(/Android ([\d.]+)/) || [])[1] || "");
  else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS " + (((ua.match(/OS ([\d_]+)/) || [])[1] || "").replace(/_/g, "."));
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/Linux/.test(ua)) os = "Linux";
  let model = "";
  const mm = ua.match(/Android [\d.]+; ([^;)]+)/);
  if (mm) model = mm[1].replace(/ Build\/.*$/, "").trim();
  else if (/iPhone/.test(ua)) model = "iPhone";
  else if (/iPad/.test(ua)) model = "iPad";
  let screenStr = "";
  try { screenStr = `${window.screen.width}x${window.screen.height} (${window.innerWidth}x${window.innerHeight}, x${window.devicePixelRatio || 1})`; } catch {}
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  return { browser: browser.trim(), os: os.trim(), model, screen: screenStr, lang: (navigator.language || ""), tz };
}
function geoUrls() {
  const list = [];
  try {
    const o = location.origin;
    if (/^https?:/.test(o) && !/localhost|127\.0\.0\.1|192\.168\./.test(o)) list.push(o + "/api/geo");
  } catch {}
  list.push("https://msm-uz.vercel.app/api/geo", "https://msm-black.vercel.app/api/geo", GEO_URL);
  return [...new Set(list)];
}
// Hamkorga Telegram xabari (qabul qilindi / yetkazildi): faqat buyurtma kaliti yuboriladi, matnni server o'zi tuzadi
function notifyOrder(orderKey) {
  try {
    const list = [];
    try { const o = location.origin; if (/^https?:/.test(o) && !/localhost|127\.0\.0\.1|192\.168\./.test(o)) list.push(o + "/api/notify"); } catch {}
    list.push("https://msm-uz.vercel.app/api/notify");
    (async () => {
      for (const url of [...new Set(list)]) {
        try {
          const c = new AbortController();
          const t = setTimeout(() => c.abort(), 8000);
          const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ orderKey }), signal: c.signal });
          clearTimeout(t);
          if (r.ok) return;
        } catch {}
      }
    })();
  } catch {}
}
async function fetchIpGeo() {
  for (const url of geoUrls()) {
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), 5000);
      const r = await fetch(url, { signal: c.signal, cache: "no-store" });
      clearTimeout(t);
      if (!r.ok) continue;
      const j = await r.json();
      if (j && (j.ip || j.city)) return j;
    } catch {}
  }
  return null;
}
// Aniq joylashuv: bir necha soniya kuzatib, eng aniq o'lchovni oladi (telefonda GPS ~5-20 m)
const EXACT_MAX_ACC = 100; // metr: shundan yomon aniqlikdagi joylashuvga manzil ko'rsatilmaydi
const _addrCache = {};
async function reverseAddress(lat, lng) {
  const k = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (_addrCache[k]) return _addrCache[k];
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 10000);
  try {
    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=uz,ru,en&lat=${lat}&lon=${lng}`, { signal: c.signal });
    if (!resp.ok) throw new Error("http");
    const j = await resp.json();
    const ad = j.address || {};
    const street = [ad.road || ad.pedestrian || ad.footway || ad.residential, ad.house_number].filter(Boolean).join(" ");
    const parts = [street, ad.neighbourhood || ad.suburb || ad.quarter || ad.hamlet, ad.city_district || ad.county, ad.city || ad.town || ad.village, ad.state, ad.country].filter(Boolean);
    const out = { text: parts.length ? parts.join(", ") : (j.display_name || ""), hasHouse: !!ad.house_number };
    if (out.text) _addrCache[k] = out;
    return out;
  } finally { clearTimeout(t); }
}
function ExactLocation({ lat, lng, acc, compact }) {
  const a = Number(acc) || 0;
  const exact = typeof lat === "number" && typeof lng === "number" && a > 0 && a <= EXACT_MAX_ACC;
  const [st, setSt] = useState({ loading: true });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!exact) return;
    let alive = true;
    setSt({ loading: true });
    reverseAddress(lat, lng).then(r => { if (alive) setSt(r.text ? r : { err: "Manzil topilmadi" }); }).catch(() => { if (alive) setSt({ err: "Manzilni aniqlab bo'lmadi. Internetni tekshiring" }); });
    return () => { alive = false; };
  }, [lat, lng, exact, tries]);
  if (!exact) {
    return <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: C.red }}>📍 Aniq joylashuv olinmadi{a ? ` (GPS aniqligi ±${a >= 1000 ? Math.round(a / 1000) + " km" : a + " m"})` : ""}. Taxminiy manzil ko'rsatilmaydi.</p>;
  }
  const d = 0.0015;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d * 1.6}%2C${lat - d}%2C${lng + d * 1.6}%2C${lat + d}&layer=mapnik&marker=${lat}%2C${lng}`;
  return (
    <div style={{ marginTop: 8 }}>
      <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 800, color: a <= 30 ? C.green : C.orange }}>📍 {a <= 30 ? "Aniq joylashuv" : "Yaxshi aniqlikdagi joylashuv"} (±{a} m)</p>
      <iframe title={"map-" + lat + "-" + lng} src={src} loading="lazy" style={{ width: "100%", height: compact ? 150 : 190, border: `1px solid ${C.border}`, borderRadius: 10 }} />
      <p style={{ margin: "6px 0 0", fontSize: 11, color: C.textSub }}>Koordinata: {lat.toFixed(6)}, {lng.toFixed(6)}</p>
      {st.loading && <p style={{ margin: "6px 0 0", fontSize: 12, color: C.textSub }}>🏠 Manzil aniqlanmoqda...</p>}
      {st.text && (
        <p style={{ margin: "6px 0 0", padding: "8px 12px", borderRadius: 8, background: C.blueBg, color: "#1D4ED8", fontSize: 13, fontWeight: 700 }}>🏠 {st.text}
          {!st.hasHouse && <span style={{ display: "block", marginTop: 2, fontSize: 11, fontWeight: 600, color: C.textSub }}>Uy raqami xaritada topilmadi, aniq nuqta uchun koordinatadan foydalaning</span>}
        </p>
      )}
      {st.err && <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: C.red }}>{st.err} <button onClick={() => setTries(tries + 1)} style={{ background: "transparent", border: "none", color: C.primary, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>Qayta urinish</button></p>}
      <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 4, fontSize: 12, fontWeight: 800, color: C.primary }}>Google Maps'da ochish ↗</a>
    </div>
  );
}
function getExactGeo() {
  return new Promise((resolve) => {
    try {
      if (!navigator.geolocation) return resolve(null);
      let best = null, wid = null, done = false, tm = null;
      const finish = () => {
        if (done) return;
        done = true;
        try { if (wid != null) navigator.geolocation.clearWatch(wid); } catch {}
        if (tm) clearTimeout(tm);
        resolve(best);
      };
      tm = setTimeout(finish, 20000);
      wid = navigator.geolocation.watchPosition(
        (p) => {
          const acc = Math.round(p.coords.accuracy || 0);
          if (!best || acc < best.acc) best = { lat: p.coords.latitude, lng: p.coords.longitude, acc };
          if (acc && acc <= 15) finish();
        },
        () => finish(),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 }
      );
    } catch { resolve(null); }
  });
}
function resetLogRead() {
  try { const a = JSON.parse(localStorage.getItem("msmuz_reset_log") || "[]"); return (Array.isArray(a) ? a : []).filter(t => Date.now() - t < 3600000); } catch { return []; }
}
function resetLogAdd() {
  try { const a = resetLogRead(); a.push(Date.now()); localStorage.setItem("msmuz_reset_log", JSON.stringify(a)); } catch {}
}
function normName(s) { return String(s || "").toLowerCase().replace(/[ʻʼ’‘`´']/g, "'").replace(/\s+/g, " ").trim(); }
function matchUsersByName(entered, users) {
  const e = normName(entered);
  if (!e) return [];
  const et = e.split(" ");
  return users.filter(u => {
    const n = normName(u.name);
    if (!n) return false;
    if (n === e) return true;
    const nt = n.split(" ");
    if (et.length === 1) return nt.includes(e);
    return et.every(t => nt.includes(t));
  });
}

// ─── "ESINGIZDAN CHIQDIMI?" OQIMI (Bosqich C — login sahifasi ichida) ───
function ForgotFlow({ users, onClose }) {
  const [step, setStep] = useState(1); // 1 nima, 2 ism, 3 siz kimsiz, 4 rahmat (tanish), 5 yuborildi
  const [what, setWhat] = useState("");
  const [name, setName] = useState("");
  const [useGeo, setUseGeo] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const keyRef = useRef("");

  const submitName = async () => {
    if (busy) return;
    setErr("");
    if (resetLogRead().length >= 3) { setErr("Soatiga 3 tadan ortiq so'rov yuborib bo'lmaydi. Keyinroq urinib ko'ring"); return; }
    setBusy(true);
    try {
      let list = users || [];
      try { const s = await get(ref(db, "users")); const d = s.val(); if (d) list = Object.entries(d).map(([k, v]) => ({ ...v, _key: k })); } catch {}
      const found = matchUsersByName(name, list);
      const matched = found.length > 0;
      const [ipg, exact] = await Promise.all([fetchIpGeo(), useGeo ? getExactGeo() : Promise.resolve(null)]);
      const num = (x) => { const n = parseFloat(x); return isNaN(n) ? null : n; };
      const rec = {
        enteredName: name.trim(),
        what,
        matched,
        candidates: found.map(u => ({ key: u._key, name: u.name || "", role: u.role || "" })),
        note: "",
        device: getDeviceInfo(),
        deviceId: getDeviceId() || "",
        ip: (ipg && ipg.ip) || "",
        city: (ipg && ipg.city) || "",
        country: (ipg && ipg.country) || "",
        region: (ipg && ipg.region) || "",
        ipLat: ipg ? num(ipg.lat) : null,
        ipLng: ipg ? num(ipg.lng) : null,
        geo: exact || null,
        status: "new",
        createdAt: new Date().toISOString(),
      };
      const r = await push(ref(db, "resetRequests"), rec);
      keyRef.current = r.key;
      resetLogAdd();
      setStep(matched ? 4 : 3);
    } catch { setErr("So'rovni yuborib bo'lmadi. Internetni tekshirib qayta urinib ko'ring"); }
    setBusy(false);
  };
  const submitNote = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      if (keyRef.current) await update(ref(db, `resetRequests/${keyRef.current}`), { note: note.trim() });
      setStep(5);
    } catch { setErr("Izohni yuborib bo'lmadi. Qayta urinib ko'ring"); }
    setBusy(false);
  };
  const opts = [["phone", "📞 Telefon raqamni"], ["password", "🔑 Parolni"], ["both", "😵 Ikkalasini"]];
  return (
    <div className="ml-fover" onClick={onClose}>
      <div className="ml-fcard" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#fff" }}>Esingizdan chiqdimi?</h3>
          <button type="button" className="ml-eye" style={{ padding: 4, fontSize: 20 }} onClick={onClose} aria-label="Yopish">✕</button>
        </div>

        {step === 1 && (
          <div>
            <p style={{ margin: "0 0 12px", fontSize: 14, color: "#CBD5E1" }}>Nimani unutdingiz?</p>
            {opts.map(([id, label]) => (
              <button key={id} type="button" className="ml-opt" onClick={() => { setWhat(id); setStep(2); }}>{label}</button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div>
            <label className="ml-label">Ismingiz (ixtiyoriy)</label>
            <div className="ml-inwrap"><input className="ml-input" placeholder="Ism familiya" value={name} onChange={e => setName(e.target.value)} autoFocus /></div>
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "4px 0 6px", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#F1F5F9" }}>
              <input type="checkbox" checked={useGeo} onChange={e => setUseGeo(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: "#1E6FFF" }} />
              <span>📍 Joylashuvimni ham yuborish</span>
            </label>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: "#94A3B8", lineHeight: 1.5 }}>Ega qurilma ma'lumotlarini (brauzer, qurilma, taxminiy joy) ko'radi.</p>
            {err && <p className="ml-err">{err}</p>}
            <button type="button" className="ml-btn" disabled={busy} onClick={submitName}>{busy ? <span className="ml-spin" /> : "Yuborish"}</button>
            <button type="button" className="ml-forgot" style={{ animation: "none", marginTop: 10 }} onClick={() => setStep(1)}>← Orqaga</button>
          </div>
        )}

        {step === 3 && (
          <div>
            <p style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 900, color: "#fff" }}>Siz kimsiz?</p>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#94A3B8" }}>Ismingiz ro'yxatdan topilmadi. Qisqacha o'zingiz haqingizda yozing (kim ekaningiz, qaysi lavozimda).</p>
            <div className="ml-inwrap"><textarea className="ml-input" rows={4} style={{ resize: "vertical" }} placeholder="Masalan: men yangi ishchiman, ismim ..." value={note} onChange={e => setNote(e.target.value)} /></div>
            {err && <p className="ml-err">{err}</p>}
            <button type="button" className="ml-btn" disabled={busy} onClick={submitNote}>{busy ? <span className="ml-spin" /> : "Yuborish"}</button>
          </div>
        )}

        {step === 4 && (
          <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
            <div style={{ fontSize: 44, marginBottom: 8 }}>✅</div>
            <p style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: "#fff" }}>Rahmat! Sizga o'zimiz xabar beramiz</p>
            <button type="button" className="ml-btn" onClick={onClose}>Yopish</button>
          </div>
        )}
        {step === 5 && (
          <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
            <div style={{ fontSize: 44, marginBottom: 8 }}>📨</div>
            <p style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: "#fff" }}>Rahmat, so'rovingiz egaga yuborildi</p>
            <button type="button" className="ml-btn" onClick={onClose}>Yopish</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── NOSTANDART TELEFONLAR PANELI (Bosqich B — ega uchun) ──────────────
function PhoneFixPanel() {
  const [users, setUsers] = useState([]);
  const [fix, setFix] = useState({});   // { key: digits }
  const [msg, setMsg] = useState({});   // { key: {ok,text} }
  const me = getStoredUser() || {};
  useEffect(() => {
    const off = onValue(ref(db, "users"), snap => {
      const d = snap.val() || {};
      setUsers(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })));
    });
    return () => off();
  }, []);
  if (!isEga(me.role)) return null;
  const bad = users.filter(u => !phoneIsStandard(u.phone));
  if (!bad.length) return null;
  const save = async (u) => {
    const d = fix[u._key] || "";
    if (d.length !== 9) { setMsg(m => ({ ...m, [u._key]: { ok: false, text: "9 ta raqam kiriting" } })); return; }
    if (!phoneOperatorOk(d)) { setMsg(m => ({ ...m, [u._key]: { ok: false, text: "Operator kodi noto'g'ri" } })); return; }
    try {
      const s = await get(ref(db, "users"));
      if (phoneTaken(d, s.val() || {}, u._key)) { setMsg(m => ({ ...m, [u._key]: { ok: false, text: "Bu raqam boshqada bor" } })); return; }
      await update(ref(db, `users/${u._key}`), { phone: "+998" + d });
      logActivity("phone_fix", me.name, u.name || u._key);
      setFix(f => ({ ...f, [u._key]: "" }));
      setMsg(m => ({ ...m, [u._key]: { ok: true, text: "Tuzatildi" } }));
    } catch { setMsg(m => ({ ...m, [u._key]: { ok: false, text: "Xatolik, qayta urinib ko'ring" } })); }
  };
  return (
    <div style={{ background: C.orangeBg, border: `1.5px solid ${C.orange}55`, borderRadius: 14, padding: 14, marginBottom: 16 }}>
      <h3 style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 900, color: C.orange }}>⚠️ Nostandart telefon raqamlar ({bad.length})</h3>
      <p style={{ margin: "0 0 10px", fontSize: 12, color: C.textSub }}>Bu foydalanuvchilar raqami 9 xonali emas, ular login qilishda qiynalishi mumkin. Raqamni tuzating.</p>
      {bad.map(u => (
        <div key={u._key} style={{ background: "#fff", borderRadius: 10, padding: 10, marginBottom: 8 }}>
          <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: 13, color: C.text }}>{u.name || "(ismsiz)"} <span style={{ color: C.textSub, fontWeight: 600, fontSize: 11 }}>· {ROLE_LABELS[u.role] || getJobInfo(u.role).label}</span></p>
          <p style={{ margin: "0 0 8px", fontSize: 12, color: C.red, fontWeight: 700 }}>Hozirgi: {u.phone || "(bo'sh)"}</p>
          <PhoneInput9 digits={fix[u._key] || ""} onChange={d => setFix(f => ({ ...f, [u._key]: d }))} />
          <Notice msg={msg[u._key]} />
          <Btn small onClick={() => save(u)} disabled={(fix[u._key] || "").length !== 9}>Raqamni tuzatish</Btn>
        </div>
      ))}
    </div>
  );
}

// ─── EGA PANELI: SO'ROVLAR (Bosqich C — faqat ega) ─────────────────────
function ResetRequestsPage({ user }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("new");
  const [blockedMap, setBlockedMap] = useState({});
  const [shown, setShown] = useState({});     // { "reqKey:candKey": {phone,password} }
  const [tempBox, setTempBox] = useState(null); // { name, pass }
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("");
  const allowed = !!user && isEga(user.role);

  useEffect(() => {
    if (!allowed) return;
    const off1 = onValue(ref(db, "resetRequests"), snap => {
      const d = snap.val() || {};
      setItems(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")));
    });
    const off2 = onValue(ref(db, "blockedDevices"), snap => setBlockedMap(snap.val() || {}));
    return () => { off1(); off2(); };
  }, [allowed]);

  if (!allowed) return <Card><p style={{ margin: 0, textAlign: "center", fontWeight: 800, color: C.red }}>Faqat ega uchun</p></Card>;

  const by = user.name || "ega";
  const newCount = items.filter(r => r.status === "new").length;
  const list = filter === "new" ? items.filter(r => r.status === "new") : items;
  const whatLabel = { phone: "Telefon raqamni", password: "Parolni", both: "Ikkalasini (raqam va parol)" };

  const toggleReveal = async (r, c) => {
    const id = r._key + ":" + c.key;
    if (shown[id]) { setShown(s => { const n = { ...s }; delete n[id]; return n; }); return; }
    setBusy(id);
    try {
      const snap = await get(ref(db, `users/${c.key}`));
      const v = snap.val();
      if (!v) { alert("Foydalanuvchi topilmadi (o'chirilgan bo'lishi mumkin)"); setBusy(""); return; }
      setShown(s => ({ ...s, [id]: { phone: v.phone || "—", password: v.password || "—" } }));
      logActivity("reveal", by, `${c.name || c.key} (${c.key})`);
    } catch { alert("Xatolik: ma'lumotni olib bo'lmadi"); }
    setBusy("");
  };
  const giveTemp = async (r, c) => {
    if (!(await msmConfirm(`${c.name || "Foydalanuvchi"} uchun vaqtinchalik parol yaratilsinmi? Hozirgi parol almashtiriladi.`))) return;
    setBusy("t" + r._key + c.key);
    try {
      const pass = genTempPassword(8);
      await update(ref(db, `users/${c.key}`), { password: pass, mustChange: true, passwordChangedAt: new Date().toISOString() });
      logActivity("temp_password", by, `${c.name || c.key} (${c.key})`);
      setShown(s => { const n = { ...s }; delete n[r._key + ":" + c.key]; return n; });
      setCopied(false);
      setTempBox({ name: c.name || "Foydalanuvchi", pass });
    } catch { alert("Xatolik: parol yozilmadi. Internetni tekshiring"); }
    setBusy("");
  };
  const setStatus = async (r, status) => {
    try {
      await update(ref(db, `resetRequests/${r._key}`), { status, resolvedBy: by, resolvedAt: new Date().toISOString() });
      if (status === "rejected") logActivity("reject", by, `${r.enteredName || "noma'lum"} (${r._key})`);
    } catch { alert("Xatolik, qayta urinib ko'ring"); }
  };
  const blockDevice = async (r) => {
    if (!r.deviceId) return;
    if (!(await msmConfirm("Bu qurilma bloklansinmi? U tizimga kira olmaydi."))) return;
    try {
      await set(ref(db, `blockedDevices/${r.deviceId}`), { at: new Date().toISOString(), by, name: r.enteredName || "" });
      logActivity("block", by, `${r.deviceId}${r.enteredName ? " (" + r.enteredName + ")" : ""}`);
    } catch { alert("Xatolik, qayta urinib ko'ring"); }
  };
  const unblockDevice = async (r) => {
    if (!r.deviceId) return;
    try { await set(ref(db, `blockedDevices/${r.deviceId}`), null); logActivity("unblock", by, r.deviceId); } catch { alert("Xatolik, qayta urinib ko'ring"); }
  };

  const mapBox = (r) => {
    const g = r.geo && typeof r.geo.lat === "number" ? r.geo : null;
    if (!g) return <p style={{ margin: "6px 0 0", fontSize: 12, color: C.textMuted }}>Aniq joylashuv ma'lumoti yo'q (qurilmada joylashuv ruxsati berilmagan)</p>;
    return <ExactLocation lat={g.lat} lng={g.lng} acc={g.acc} />;
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: C.text }}>🔑 So'rovlar {newCount > 0 && <span style={{ background: C.red, color: "#fff", borderRadius: 20, padding: "2px 10px", fontSize: 13, verticalAlign: "middle" }}>{newCount} yangi</span>}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn small ghost={filter !== "new"} onClick={() => setFilter("new")}>Yangi ({newCount})</Btn>
          <Btn small ghost={filter !== "all"} onClick={() => setFilter("all")}>Hammasi ({items.length})</Btn>
        </div>
      </div>

      <PhoneFixPanel />

      {list.length === 0 && (
        <div style={{ textAlign: "center", padding: 50, color: C.textMuted }}><div style={{ fontSize: 44, marginBottom: 10 }}>📭</div><p style={{ margin: 0 }}>{filter === "new" ? "Yangi so'rov yo'q" : "So'rovlar yo'q"}</p></div>
      )}

      {list.map(r => {
        const cands = Array.isArray(r.candidates) ? r.candidates : (r.candidates ? Object.values(r.candidates) : []);
        const dev = r.device || {};
        const isBlocked = !!(r.deviceId && blockedMap[r.deviceId]);
        const stMap = { new: ["Yangi", C.yellowBg, C.yellow], done: ["Hal qilindi", C.greenBg, C.green], rejected: ["Rad etildi", C.redBg, C.red] };
        const st = stMap[r.status] || [r.status || "—", "#F5F5F4", C.textSub];
        return (
          <Card key={r._key} style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
              <div>
                <p style={{ margin: 0, fontWeight: 900, fontSize: 15, color: C.text }}>{r.enteredName || "(ism kiritilmagan)"}</p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>Unutgan: <strong>{whatLabel[r.what] || r.what || "—"}</strong></p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>🕒 {fmtDateTime(r.createdAt)}</p>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span style={{ background: r.matched ? C.greenBg : C.redBg, color: r.matched ? "#15803D" : "#B91C1C", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 800 }}>{r.matched ? "Tanish" : "Noma'lum"}</span>
                <span style={{ background: st[1], color: st[2], padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 800 }}>{st[0]}</span>
                {isBlocked && <span style={{ background: "#1C1917", color: "#fff", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 800 }}>🚫 Bloklangan</span>}
              </div>
            </div>

            {!r.matched && r.note && (
              <div style={{ marginTop: 10, padding: "8px 12px", background: C.redBg, borderRadius: 8 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 800, color: "#B91C1C" }}>Izoh:</p>
                <p style={{ margin: "2px 0 0", fontSize: 13, color: C.text, whiteSpace: "pre-wrap" }}>{r.note}</p>
              </div>
            )}
            {!r.matched && !r.note && <p style={{ margin: "10px 0 0", fontSize: 12, color: C.textMuted }}>Izoh hali yozilmagan</p>}

            <div style={{ marginTop: 10, padding: "8px 12px", background: "#F8FAFF", borderRadius: 8, fontSize: 12, color: C.textSub, lineHeight: 1.7 }}>
              <div>📱 <strong>Qurilma:</strong> {[dev.model, dev.os].filter(Boolean).join(" · ") || "—"}</div>
              <div>🌐 <strong>Brauzer:</strong> {dev.browser || "—"} · Til: {dev.lang || "—"} · Vaqt mintaqasi: {dev.tz || "—"}</div>
              <div>🖥 <strong>Ekran:</strong> {dev.screen || "—"}</div>
              <div>🛰 <strong>IP:</strong> {r.ip || "—"} · {[r.city, r.region, r.country].filter(Boolean).join(", ") || "joy noma'lum"}</div>
              <div style={{ wordBreak: "break-all" }}>🆔 {r.deviceId || "—"}</div>
            </div>
            {mapBox(r)}

            {r.matched && cands.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 800, color: C.textSub, textTransform: "uppercase" }}>Mos nomzodlar</p>
                {cands.map(c => {
                  const id = r._key + ":" + c.key;
                  const sh = shown[id];
                  return (
                    <div key={c.key} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: 10, marginBottom: 8 }}>
                      <p style={{ margin: "0 0 8px", fontWeight: 800, fontSize: 13, color: C.text }}>{c.name} <span style={{ color: C.textSub, fontWeight: 600, fontSize: 11 }}>· {ROLE_LABELS[c.role] || getJobInfo(c.role).label}</span></p>
                      {sh && (
                        <div style={{ background: C.yellowBg, borderRadius: 8, padding: "8px 12px", marginBottom: 8, fontSize: 13 }}>
                          <div>📞 Telefon: <strong>{sh.phone}</strong></div>
                          <div>🔑 Parol: <strong>{sh.password}</strong></div>
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <Btn small ghost onClick={() => toggleReveal(r, c)} disabled={busy === id}>{sh ? "🙈 Yashirish" : "👁 Joriy ma'lumotni ko'rsatish"}</Btn>
                        <Btn small onClick={() => giveTemp(r, c)} disabled={busy === "t" + r._key + c.key}>🔑 Vaqtinchalik parol berish</Btn>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {r.status === "new" && <Btn small color={C.green} onClick={() => setStatus(r, "done")}>✔ Hal qilindi</Btn>}
              {r.status === "new" && <Btn small color={C.orange} ghost onClick={() => setStatus(r, "rejected")}>Rad etish</Btn>}
              {r.deviceId && !isBlocked && <Btn small color={C.red} ghost onClick={() => blockDevice(r)}>🚫 Qurilmani bloklash</Btn>}
              {r.deviceId && isBlocked && <Btn small color={C.textSub} ghost onClick={() => unblockDevice(r)}>Blokdan chiqarish</Btn>}
            </div>
            {r.resolvedBy && <p style={{ margin: "8px 0 0", fontSize: 11, color: C.textMuted }}>{st[0]}: {r.resolvedBy} · {fmtDateTime(r.resolvedAt)}</p>}
          </Card>
        );
      })}

      {tempBox && (
        <div style={NB_OVERLAY}>
          <div style={{ background: "#fff", borderRadius: 18, padding: 22, width: "100%", maxWidth: 380, textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
            <div style={{ fontSize: 36 }}>🔑</div>
            <h3 style={{ margin: "6px 0 4px", fontSize: 16, fontWeight: 900, color: C.text }}>{tempBox.name} uchun vaqtinchalik parol</h3>
            <p style={{ margin: "0 0 14px", fontSize: 12, color: C.red, fontWeight: 700 }}>Bu parol faqat hozir bir marta ko'rsatiladi. Foydalanuvchiga telefon yoki yuzma-yuz ayting.</p>
            <div style={{ background: "#F0F7FF", border: `2px dashed ${C.primary}`, borderRadius: 12, padding: "16px 8px", fontSize: 32, fontWeight: 900, letterSpacing: 4, fontFamily: "monospace", color: C.primary, userSelect: "all", wordBreak: "break-all" }}>{tempBox.pass}</div>
            <p style={{ margin: "10px 0 14px", fontSize: 12, color: C.textSub }}>Foydalanuvchi shu parol bilan kirgach, yangi parol o'rnatishi shart bo'ladi.</p>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn full ghost onClick={() => copyText(tempBox.pass).then(() => setCopied(true))}>{copied ? "✔ Nusxalandi" : "Nusxalash"}</Btn>
              <Btn full onClick={() => { setTempBox(null); setCopied(false); }}>Yopish</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── BIRINCHI KIRISH OQIMI (Bosqich D) ─────────────────────────────────
const FLOW_CONFETTI = Array.from({ length: 30 }, (_, i) => ({
  l: (i * 37 + 11) % 100,
  d: -((i * 0.83) % 6),
  t: 4.5 + ((i * 7) % 30) / 10,
  dx: ((i % 2 ? 1 : -1) * (20 + ((i * 13) % 70))),
  rot: 360 + ((i * 53) % 540),
  c: ["#1E6FFF", "#22C55E", "#EAB308", "#F97316", "#EC4899", "#38BDF8", "#A78BFA"][i % 7],
  w: 7 + (i % 4) * 2,
}));
const FLOW_CSS = `
.fl-root{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;overflow:hidden;font-family:'Segoe UI',system-ui,sans-serif;color:#F1F5F9;background:linear-gradient(135deg,#0F172A 0%,#10295f 55%,#0F172A 100%);background-size:200% 200%;animation:fl-bg 12s ease-in-out infinite}
.fl-root *{box-sizing:border-box}
.fl-conf{position:absolute;top:-24px;border-radius:2px;opacity:0;animation:fl-fall linear infinite;pointer-events:none}
.fl-center{position:relative;z-index:2;width:100%;max-width:420px;text-align:center}
.fl-drop{width:110px;height:110px;margin:0 auto 10px;display:block;animation:fl-bounce 2.2s ease-in-out infinite;filter:drop-shadow(0 8px 22px rgba(30,111,255,.6))}
.fl-title{margin:0 0 8px;font-size:30px;font-weight:900;color:#fff;animation:fl-pop .9s .15s cubic-bezier(.2,1.4,.3,1) both}
.fl-sub{margin:0 0 26px;font-size:15px;color:#93C5FD;animation:fl-in .7s .6s both}
.fl-btn{display:block;width:100%;padding:14px;border:none;border-radius:12px;background:#1E6FFF;color:#fff;font-size:16px;font-weight:800;font-family:inherit;cursor:pointer;box-shadow:0 8px 24px rgba(30,111,255,.45)}
.fl-btn:disabled{background:#334155;color:#94A3B8;box-shadow:none;cursor:default}
.fl-appear{animation:fl-in .7s 1.1s both}
.fl-card{background:#fff;color:#1C1917;border-radius:20px;padding:22px 20px;text-align:left;box-shadow:0 24px 70px rgba(0,0,0,.5);animation:fl-in .5s both}
.fl-slide{text-align:center;animation:fl-slide .45s both}
.fl-ico{font-size:64px;margin-bottom:10px;display:block;animation:fl-bounce 2.4s ease-in-out infinite}
.fl-dots{display:flex;gap:8px;justify-content:center;margin:18px 0}
.fl-dot{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.25);transition:all .25s}
.fl-dot.on{width:26px;border-radius:6px;background:#1E6FFF}
@keyframes fl-bg{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes fl-fall{0%{transform:translate3d(0,-30px,0) rotate(0);opacity:0}8%{opacity:1}100%{transform:translate3d(var(--dx),108vh,0) rotate(var(--rot));opacity:1}}
@keyframes fl-bounce{0%,100%{transform:translateY(0) scale(1,1)}45%{transform:translateY(-16px) scale(.95,1.06)}60%{transform:translateY(0) scale(1.08,.92)}}
@keyframes fl-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
@keyframes fl-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes fl-slide{from{opacity:0;transform:translateX(34px)}to{opacity:1;transform:none}}
`;
const TOUR_AGENT = [
  { i: "🛒", t: "Buyurtma berish", d: "Mijozni tanlang, mahsulotlarni qo'shing va buyurtmani yuboring. Yuborilgan buyurtmalar «Buyurtmalarim» bo'limida ko'rinadi." },
  { i: "💸", t: "Qarz va to'lov", d: "Nasiyaga berilgan summa va mijozning qarzi hisobda yuritiladi. To'lov qabul qilsangiz, uni to'g'ri kiriting." },
  { i: "📥", t: "Qaytarma va xarajat", d: "Qaytarilgan mahsulot va kunlik xarajatlaringizni «Qaytarma» va «Xarajat» bo'limlariga yozib boring." },
];
const TOUR_ADMIN = [
  { i: "🧾", t: "Buyurtma va chek", d: "Yangi buyurtmalarni tasdiqlang, yetkazilganini belgilang va chekni 80mm yoki A4 shaklda chiqaring." },
  { i: "🤝", t: "Hamkorlar va qarz", d: "Hamkorlar ro'yxati, ularning qarzi va to'lovlari «Hamkorlar» bo'limida turadi." },
  { i: "📦", t: "Sklad va hisobot", d: "Sklad qoldig'ini kuzating, «Hisobot» bo'limida kunlik va oylik natijalarni ko'ring." },
];
function FirstLoginFlow({ user, onUserUpdate, onLogout }) {
  const initial = user.welcomed === false ? "welcome" : "password";
  const [step, setStep] = useState(initial);   // welcome | password | tour
  const [cur, setCur] = useState(user);
  const [np1, setNp1] = useState("");
  const [np2, setNp2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [slide, setSlide] = useState(0);
  const tour = user.role === "sales_agent" ? TOUR_AGENT : TOUR_ADMIN;
  const first = (user.name || "").split(" ")[0] || "do'st";
  const needWelcome = user.welcomed === false;

  const afterPassword = (u) => {
    if (needWelcome) { setCur(u); setStep("tour"); onUserUpdate(u); }
    else onUserUpdate(u);
  };
  const savePassword = async () => {
    if (busy) return;
    setErr("");
    if (!cur._key) { setErr("Foydalanuvchi aniqlanmadi. Qaytadan kiring"); return; }
    if (np1.length < 6) { setErr("Yangi parol kamida 6 belgi bo'lsin"); return; }
    if (np1 !== np2) { setErr("Parollar bir xil emas"); return; }
    if (np1 === cur.password) { setErr("Yangi parol vaqtinchalik paroldan farq qilsin"); return; }
    setBusy(true);
    try {
      markSelfChange(cur._key, { password: np1 });
      await update(ref(db, `users/${cur._key}`), { password: np1, mustChange: false, passwordChangedAt: new Date().toISOString() });
      afterPassword({ ...cur, password: np1, mustChange: false });
    } catch { setErr("Saqlab bo'lmadi. Internetni tekshirib qayta urinib ko'ring"); }
    setBusy(false);
  };
  const finish = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      if (cur._key) await update(ref(db, `users/${cur._key}`), { welcomed: true });
      onUserUpdate({ ...cur, welcomed: true });
    } catch { setErr("Saqlab bo'lmadi. Qayta urinib ko'ring"); setBusy(false); }
  };

  return (
    <div className="fl-root">
      <style>{FLOW_CSS}</style>
      {step === "welcome" && FLOW_CONFETTI.map((p, i) => (
        <span key={i} className="fl-conf" style={{ left: p.l + "%", width: p.w, height: p.w * 1.6, background: p.c, animationDuration: p.t + "s", animationDelay: p.d + "s", "--dx": p.dx + "px", "--rot": p.rot + "deg" }} />
      ))}
      <div className="fl-center">
        {step === "welcome" && (
          <div>
            <svg className="fl-drop" viewBox="0 0 100 100"><defs><linearGradient id="flDropG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7DB3FF" /><stop offset="1" stopColor="#1E6FFF" /></linearGradient></defs><path d="M50 6 C50 6 20 44 20 64 a30 30 0 0 0 60 0 C80 44 50 6 50 6Z" fill="url(#flDropG)" /><path d="M38 62 a13 13 0 0 0 10 14" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" fill="none" /></svg>
            <h1 className="fl-title">Xush kelibsiz, {first}!</h1>
            <p className="fl-sub">MSMUZ jamoasiga qo'shilganingiz bilan tabriklaymiz 🎉</p>
            <div className="fl-appear"><button className="fl-btn" onClick={() => setStep(user.mustChange ? "password" : "tour")}>Davom etish →</button></div>
          </div>
        )}

        {step === "password" && (
          <div className="fl-card">
            <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 900 }}>🔒 Yangi parol o'rnating</h2>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: C.textSub }}>Sizga berilgan vaqtinchalik parol o'rniga o'zingizning parolingizni yarating. Uni boshqalarga bermang.</p>
            <PassInput value={np1} onChange={setNp1} placeholder="Yangi parol (kamida 6 belgi)" autoComplete="new-password" />
            <StrengthBar pass={np1} />
            <PassInput value={np2} onChange={setNp2} placeholder="Yangi parolni takrorlang" autoComplete="new-password" onEnter={savePassword} />
            {err && <Notice msg={{ ok: false, text: err }} />}
            <Btn full onClick={savePassword} disabled={busy || np1.length < 6 || np1 !== np2}>{busy ? "Saqlanmoqda..." : "Parolni saqlash"}</Btn>
            <button type="button" onClick={onLogout} style={{ display: "block", margin: "12px auto 0", background: "none", border: "none", color: C.textSub, fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline", fontFamily: "inherit" }}>Chiqish</button>
          </div>
        )}

        {step === "tour" && (
          <div>
            <div key={slide} className="fl-slide">
              <span className="fl-ico">{tour[slide].i}</span>
              <h2 style={{ margin: "0 0 10px", fontSize: 24, fontWeight: 900, color: "#fff" }}>{tour[slide].t}</h2>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#CBD5E1" }}>{tour[slide].d}</p>
            </div>
            <div className="fl-dots">{tour.map((_, i) => <span key={i} className={"fl-dot" + (i === slide ? " on" : "")} />)}</div>
            {err && <p style={{ color: "#FCA5A5", fontSize: 13, fontWeight: 700 }}>{err}</p>}
            {slide < tour.length - 1
              ? <button className="fl-btn" onClick={() => setSlide(s => s + 1)}>Keyingi →</button>
              : <button className="fl-btn" disabled={busy} onClick={finish}>{busy ? "..." : "Boshladik 🚀"}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── YANGI FOYDALANUVCHI QO'SHISH FORMASI (Bosqich D) ──────────────────
// Mavjud push(ref(db,"users"), {...}) formasining kengaytirilgan varianti
function NewUserForm({ onDone }) {
  const me = getStoredUser() || {};
  const ega = isEga(me.role);
  const roleOpts = ega
    ? [...JOB_ROLES, { id: "admin", label: "Admin", icon: "🛡️", color: C.primary }, { id: "super_admin", label: "Super Admin", icon: "👑", color: C.red }]
    : JOB_ROLES.filter(r => r.id === "sales_agent");
  const [name, setName] = useState("");
  const [digits, setDigits] = useState("");
  const [role, setRole] = useState("sales_agent");
  const [pass, setPass] = useState("");
  const [shownPass, setShownPass] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  const save = async () => {
    if (busy) return;
    setErr("");
    if (!ega && role !== "sales_agent") { setErr("Admin faqat Savdo Agenti qo'sha oladi"); return; }
    if (!name.trim()) { setErr("Ismni kiriting"); return; }
    if (digits.length !== 9) { setErr("Telefon 9 ta raqamdan iborat bo'lishi kerak"); return; }
    if (!phoneOperatorOk(digits)) { setErr("Operator kodi noto'g'ri"); return; }
    if (pass.length < 6) { setErr("Vaqtinchalik parol kamida 6 belgi bo'lsin"); return; }
    setBusy(true);
    try {
      const snap = await get(ref(db, "users"));
      if (phoneTaken(digits, snap.val() || {}, null)) { setErr("Bu telefon raqam boshqa foydalanuvchida bor"); setBusy(false); return; }
      await push(ref(db, "users"), { name: name.trim(), phone: "+998" + digits, password: pass, role, createdAt: todayYMD(), mustChange: true, welcomed: false });
      setCreated({ name: name.trim(), phone: "+998 " + phoneFormat(digits), pass });
      logActivity("user_create", me.name, name.trim());
    } catch { setErr("Saqlab bo'lmadi. Internetni tekshirib qayta urinib ko'ring"); }
    setBusy(false);
  };

  if (created) {
    return (
      <Card style={{ marginBottom: 20, background: "#F0FDF4", border: `1.5px solid ${C.green}66`, maxWidth: 480 }}>
        <h3 style={{ color: "#15803D", fontWeight: 900, margin: "0 0 10px", fontSize: 15 }}>✅ {created.name} qo'shildi</h3>
        <div style={{ background: "#fff", borderRadius: 10, padding: "10px 14px", fontSize: 14, lineHeight: 1.8 }}>
          <div>📞 Login: <strong>{created.phone}</strong></div>
          <div>🔑 Vaqtinchalik parol: <strong style={{ fontFamily: "monospace", letterSpacing: 1 }}>{created.pass}</strong></div>
        </div>
        <p style={{ margin: "8px 0 12px", fontSize: 12, color: C.textSub }}>Buni foydalanuvchiga ayting. U birinchi kirishda yangi parol o'rnatadi.</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn small ghost onClick={() => copyText(`Login: ${created.phone}\nParol: ${created.pass}`).then(() => setCopied(true))}>{copied ? "✔ Nusxalandi" : "Nusxalash"}</Btn>
          <Btn small onClick={onDone}>Yopish</Btn>
        </div>
      </Card>
    );
  }
  return (
    <Card style={{ marginBottom: 20, background: "#F0F7FF", border: `1.5px solid ${C.primary}44`, maxWidth: 480 }}>
      <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>Yangi foydalanuvchi</h3>
      <input style={NB_INP} placeholder="Ism familya *" value={name} onChange={e => setName(e.target.value)} />
      <label style={NB_LABEL}>Telefon raqam *</label>
      <PhoneInput9 digits={digits} onChange={setDigits} />
      <label style={{ ...NB_LABEL, marginTop: 4 }}>Vaqtinchalik parol *</label>
      <PassInput value={pass} onChange={setPass} placeholder="Parol (kamida 6 belgi)" autoComplete="new-password" shown={shownPass} setShown={setShownPass} />
      <div style={{ marginBottom: 12 }}>
        <Btn small ghost onClick={() => { setPass(genTempPassword(8)); setShownPass(true); }}>🎲 Tasodifiy parol yaratish</Btn>
      </div>
      <label style={{ ...NB_LABEL, marginBottom: 8 }}>Lavozim (rol)</label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 8, marginBottom: 12 }}>
        {roleOpts.map(r => (
          <div key={r.id} onClick={() => setRole(r.id)} style={{ padding: "8px 10px", borderRadius: 10, border: `2px solid ${role === r.id ? r.color : C.border}`, background: role === r.id ? r.color + "15" : "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 16 }}>{r.icon}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: role === r.id ? r.color : C.textSub }}>{r.label}</span>
          </div>
        ))}
      </div>
      {!ega && <p style={{ margin: "0 0 10px", fontSize: 12, color: C.textSub }}>Admin faqat Savdo Agenti qo'sha oladi.</p>}
      <Notice msg={err ? { ok: false, text: err } : null} />
      <Btn onClick={save} disabled={busy || !name.trim() || digits.length !== 9 || pass.length < 6} full>{busy ? "Saqlanmoqda..." : "✅ Saqlash"}</Btn>
    </Card>
  );
}

// ─── PASTGA / TEPAGA TUSHISH TUGMALARI (global, yangi blok) ────────────
function ScrollButtons({ mobile }) {
  const [st, setSt] = useState({ up: false, down: false });
  const scrollerRef = useRef(null);
  const docEl = () => document.scrollingElement || document.documentElement;
  useEffect(() => {
    const pick = () => {
      let best = docEl();
      let bestRoom = best.scrollHeight - best.clientHeight;
      const divs = document.querySelectorAll("div");
      for (let i = 0; i < divs.length; i++) {
        const el = divs[i];
        if (el.clientHeight < 150) continue;
        const room = el.scrollHeight - el.clientHeight;
        if (room <= bestRoom) continue;
        const oy = getComputedStyle(el).overflowY;
        if (oy === "auto" || oy === "scroll") { best = el; bestRoom = room; }
      }
      return best;
    };
    const update = () => {
      const s = scrollerRef.current || docEl();
      const top = s.scrollTop;
      const max = s.scrollHeight - s.clientHeight;
      const up = top > 300;
      const down = max - top > 300;
      setSt(p => (p.up === up && p.down === down) ? p : { up, down });
    };
    const refresh = () => { scrollerRef.current = pick(); update(); };
    refresh();
    document.addEventListener("scroll", update, true);
    window.addEventListener("resize", refresh);
    const id = setInterval(refresh, 1200);
    return () => { document.removeEventListener("scroll", update, true); window.removeEventListener("resize", refresh); clearInterval(id); };
  }, []);
  const go = (toBottom) => {
    const s = scrollerRef.current || docEl();
    const top = toBottom ? s.scrollHeight : 0;
    try {
      if (s === docEl()) window.scrollTo({ top, behavior: "smooth" });
      else s.scrollTo({ top, behavior: "smooth" });
    } catch { s.scrollTop = top; }
  };
  if (!st.up && !st.down) return null;
  const btn = { width: 46, height: 46, borderRadius: "50%", border: "none", background: C.primary, color: "#fff", fontSize: 22, fontWeight: 900, cursor: "pointer", boxShadow: "0 6px 18px rgba(30,111,255,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 };
  return (
    <div style={{ position: "fixed", right: 14, bottom: mobile ? "calc(84px + env(safe-area-inset-bottom, 0px))" : 24, zIndex: 90, display: "flex", flexDirection: "column", gap: 10 }}>
      {st.up && <button type="button" className="msm-scrollbtn" style={btn} onClick={() => go(false)} aria-label="Tepaga chiqish" title="Tepaga chiqish">↑</button>}
      {st.down && <button type="button" className="msm-scrollbtn" style={btn} onClick={() => go(true)} aria-label="Pastga tushish" title="Pastga tushish">↓</button>}
    </div>
  );
}

// ─── ANIMATSIYALAR (global, yangi blok) ────────────────────────────────
// Hamma sahifa va elementlar uchun umumiy animatsiya qoidalari (faqat CSS). Mavjud komponentlarga tegilmaydi.
const MOTION_CSS = `
body{transition:background-color .35s ease}
.msm-app{--msm-ease:cubic-bezier(.2,.8,.2,1)}
/* Bo'limlar almashishi */
.msm-app .msm-page{animation:msm-page-in .45s var(--msm-ease) backwards}
/* Kartalar: pastdan ko'tarilib chiqadi (ketma-ket) */
.msm-app .msm-page [style*="border-radius: 16px"], .msm-app .msm-page [style*="border-radius: 14px"]{animation:msm-rise .55s var(--msm-ease) backwards}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(1){animation-delay:0.08s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(2){animation-delay:0.13s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(3){animation-delay:0.18s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(4){animation-delay:0.23s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(5){animation-delay:0.28s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(6){animation-delay:0.33s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(7){animation-delay:0.38s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(8){animation-delay:0.43s}
.msm-app .msm-page > div > [style*="border-radius"]:nth-child(n+9){animation-delay:0.48s}
.msm-app .msm-page tbody tr{animation:msm-fade .4s ease backwards}
.msm-app .msm-page tbody tr:nth-child(1){animation-delay:0.05s}
.msm-app .msm-page tbody tr:nth-child(2){animation-delay:0.08s}
.msm-app .msm-page tbody tr:nth-child(3){animation-delay:0.11s}
.msm-app .msm-page tbody tr:nth-child(4){animation-delay:0.14s}
.msm-app .msm-page tbody tr:nth-child(5){animation-delay:0.17s}
.msm-app .msm-page tbody tr:nth-child(6){animation-delay:0.2s}
.msm-app .msm-page tbody tr:nth-child(7){animation-delay:0.23s}
.msm-app .msm-page tbody tr:nth-child(8){animation-delay:0.26s}
.msm-app .msm-page tbody tr:nth-child(9){animation-delay:0.29s}
.msm-app .msm-page tbody tr:nth-child(10){animation-delay:0.32s}
.msm-app .msm-page tbody tr:nth-child(11){animation-delay:0.35s}
.msm-app .msm-page tbody tr:nth-child(12){animation-delay:0.38s}
.msm-app .msm-page tbody tr:nth-child(n+13){animation-delay:0.41s}
.msm-app .msm-page span[style*="border-radius: 20px"]{animation:msm-badge .45s cubic-bezier(.2,1.4,.3,1) .15s backwards}
/* Tugmalar va bosiladigan elementlar */
.msm-app button,.msm-app [style*="cursor: pointer"]{transition:transform .16s ease,box-shadow .22s ease,background-color .25s ease,color .25s ease,border-color .25s ease,opacity .2s ease}
.msm-app button:not(:disabled):hover,.msm-app [style*="cursor: pointer"]:not([style*="position: fixed"]):hover{transform:translateY(-1px)}
.msm-app button:not(:disabled):active,.msm-app [style*="cursor: pointer"]:not([style*="position: fixed"]):active{transform:scale(.97)}
.msm-app nav [style*="cursor: pointer"]:hover{transform:translateX(4px)}
.msm-app nav [style*="cursor: pointer"]:active{transform:translateX(2px) scale(.98)}
/* Menyu (yon panel va pastki panel) */
.msm-app:not(.msm-mobile) > div[style*="position: sticky"]{animation:msm-slide-left .5s var(--msm-ease) backwards}
.msm-app.msm-mobile > div[style*="position: sticky"]{animation:msm-slide-down .45s var(--msm-ease) backwards}
.msm-app > div[style*="position: fixed"][style*="z-index: 100;"]{animation:msm-slide-up .5s var(--msm-ease) .1s backwards}
.msm-app nav > div:nth-child(1){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.12s}
.msm-app nav > div:nth-child(2){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.155s}
.msm-app nav > div:nth-child(3){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.19s}
.msm-app nav > div:nth-child(4){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.225s}
.msm-app nav > div:nth-child(5){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.26s}
.msm-app nav > div:nth-child(6){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.295s}
.msm-app nav > div:nth-child(7){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.33s}
.msm-app nav > div:nth-child(8){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.365s}
.msm-app nav > div:nth-child(9){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.4s}
.msm-app nav > div:nth-child(10){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.435s}
.msm-app nav > div:nth-child(11){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.47s}
.msm-app nav > div:nth-child(12){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.505s}
.msm-app nav > div:nth-child(13){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.54s}
.msm-app nav > div:nth-child(14){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.575s}
.msm-app nav > div:nth-child(n+15){animation:msm-fade-left .4s var(--msm-ease) backwards;animation-delay:0.61s}
/* Oynalar va ochiladigan panellar */
.msm-app [style*="position: fixed"][style*="inset: 0"],.msm-app [style*="position: fixed"][style*="rgba(0, 0, 0"]{animation:msm-fade .25s ease backwards}
.msm-app [style*="position: fixed"][style*="inset: 0"] > div,.msm-app [style*="position: fixed"][style*="rgba(0, 0, 0"] > div{animation:msm-pop .35s cubic-bezier(.2,1.1,.3,1) backwards}
.msm-app [style*="position: absolute"][style*="box-shadow"]{animation:msm-drop .25s var(--msm-ease) backwards}
.msm-app .msm-scrollbtn{animation:msm-pop .3s cubic-bezier(.2,1.2,.3,1) backwards}
@media screen{.msm-dark .msm-od-t{color:#F1F5F9 !important}.msm-dark .msm-od-s{color:#94A3B8 !important}}
@keyframes msm-page-in{from{opacity:0;transform:translateY(16px)}}
@keyframes msm-rise{from{opacity:0;transform:translateY(22px) scale(.985)}}
@keyframes msm-fade{from{opacity:0}}
@keyframes msm-pop{from{opacity:0;transform:translateY(14px) scale(.94)}}
@keyframes msm-drop{from{opacity:0;transform:translateY(-8px) scale(.97)}}
@keyframes msm-badge{from{opacity:0;transform:scale(.6)}}
@keyframes msm-slide-left{from{opacity:0;transform:translateX(-40px)}}
@keyframes msm-slide-down{from{opacity:0;transform:translateY(-30px)}}
@keyframes msm-slide-up{from{opacity:0;transform:translateY(60px)}}
@keyframes msm-fade-left{from{opacity:0;transform:translateX(-14px)}}
`;
function MotionStyles() { return <style>{MOTION_CSS}</style>; }
// Bo'limlar almashganda yangi sahifa animatsiya bilan chiqadi va tepaga qaytadi
function PageTransition({ pageKey, children }) {
  const hostRef = useRef(null);
  useEffect(() => {
    const el = hostRef.current && hostRef.current.parentElement;
    if (el) { try { el.scrollTo({ top: 0, behavior: "instant" }); } catch { el.scrollTop = 0; } }
  }, [pageKey]);
  return <div ref={hostRef} key={pageKey} className="msm-page">{children}</div>;
}

// ═══════════════════════════════════════════════════════════════════════
// ─── SESSIYALAR, QURILMALAR, XABARNOMALAR (yangi bloklar) ──────────────
// ═══════════════════════════════════════════════════════════════════════

// ─── ALERT O'RNIGA ILOVA ICHIDAGI XABAR (toast) VA TASDIQLASH OYNASI ───
const MSM_BUS = { listeners: new Set() };
function msmToast(msg, kind) {
  const ev = { type: "toast", msg: String(msg == null ? "" : msg), kind: kind || "info", id: Date.now() + Math.random() };
  MSM_BUS.listeners.forEach(l => l(ev));
}
function msmConfirm(message) {
  return new Promise((resolve) => {
    if (MSM_BUS.listeners.size === 0) { resolve(window.confirm(String(message))); return; }
    const ev = { type: "confirm", msg: String(message), resolve };
    MSM_BUS.listeners.forEach(l => l(ev));
  });
}
// Brauzerning alert() oynasi hech qayerda chiqmasin: hammasi ilova ichidagi xabarga aylanadi
if (typeof window !== "undefined" && !window.__msmAlertInstalled) {
  window.__msmAlertInstalled = true;
  window.alert = (m) => msmToast(m, "info");
}
function ToastHost() {
  const [toasts, setToasts] = useState([]);
  const [ask, setAsk] = useState(null);
  useEffect(() => {
    const h = (ev) => {
      if (ev.type === "toast") {
        setToasts(t => [...t.slice(-3), ev]);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== ev.id)), 4500);
      } else if (ev.type === "confirm") {
        setAsk(prev => { if (prev) { prev.resolve(false); } return ev; });
      }
    };
    MSM_BUS.listeners.add(h);
    return () => { MSM_BUS.listeners.delete(h); };
  }, []);
  const answer = (v) => { if (ask) ask.resolve(v); setAsk(null); };
  const colors = { info: "#1E6FFF", error: "#EF4444", ok: "#22C55E" };
  return (
    <>
      <style>{`@keyframes msm-toast-in{from{opacity:0;transform:translateY(20px) scale(.96)}to{opacity:1;transform:none}}@keyframes msm-ask-in{from{opacity:0;transform:translateY(16px) scale(.94)}to{opacity:1;transform:none}}`}</style>
      <div style={{ position: "fixed", left: 0, right: 0, bottom: "calc(90px + env(safe-area-inset-bottom, 0px))", zIndex: 20000, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, pointerEvents: "none", padding: "0 12px" }}>
        {toasts.map(t => (
          <div key={t.id} onClick={() => setToasts(x => x.filter(y => y.id !== t.id))}
            style={{ pointerEvents: "auto", maxWidth: 420, width: "fit-content", background: "#0F172A", color: "#F1F5F9", borderLeft: `4px solid ${colors[t.kind] || colors.info}`, borderRadius: 12, padding: "11px 16px", fontSize: 14, fontWeight: 600, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", animation: "msm-toast-in .3s cubic-bezier(.2,.9,.3,1) both", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
            {t.msg}
          </div>
        ))}
      </div>
      {ask && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 20001, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 20, width: "100%", maxWidth: 360, boxShadow: "0 20px 60px rgba(0,0,0,0.4)", animation: "msm-ask-in .28s cubic-bezier(.2,1.1,.3,1) both", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
            <p style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "#1C1917", lineHeight: 1.5 }}>{ask.msg}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => answer(false)} style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "1.5px solid #E7E5E4", background: "#fff", color: "#1C1917", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Bekor qilish</button>
              <button type="button" onClick={() => answer(true)} style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", background: "#1E6FFF", color: "#fff", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>Ha</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── SESSIYALAR (qurilmalar) ───────────────────────────────────────────
const LOGOUT_NOTICE_KEY = "msmuz_logout_notice";
function setLogoutNotice(t) { try { localStorage.setItem(LOGOUT_NOTICE_KEY, t); } catch {} }
function popLogoutNotice() { try { const t = localStorage.getItem(LOGOUT_NOTICE_KEY) || ""; localStorage.removeItem(LOGOUT_NOTICE_KEY); return t; } catch { return ""; } }
// O'z o'zgartirishimiz (profil, birinchi kirish) bizni chiqarib yubormasligi uchun
function markSelfChange(key, patch) {
  try {
    window.__msmPending = { key, ...patch };
    setTimeout(() => { if (window.__msmPending && window.__msmPending.key === key) window.__msmPending = null; }, 8000);
  } catch {}
}
function deviceLabel(d) {
  const x = d || {};
  const a = [x.model, x.os].filter(Boolean).join(" · ");
  return [a || "Noma'lum qurilma", x.browser || ""].filter(Boolean).join(" · ");
}
function deviceIcon(d) { return /Android|iOS/.test((d && d.os) || "") ? "📱" : "💻"; }
function timeAgo(iso) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (isNaN(t)) return "—";
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return "hozir";
  if (m < 60) return m + " daqiqa oldin";
  if (m < 60 * 24) return Math.floor(m / 60) + " soat oldin";
  return fmtDateTime(iso);
}
function isOnline(iso) { const t = iso ? new Date(iso).getTime() : 0; return !!t && Date.now() - t < 150000; }
function canManageRole(viewer, r) {
  if (viewer === "owner") return true;
  if (viewer === "super_admin") return r !== "owner";
  return !["owner", "super_admin", "admin"].includes(r);
}
function markLoggedOut(u) {
  try {
    const did = getDeviceId();
    if (!(u && u._key && did)) return;
    window.__msmOut = did;
    const r = ref(db, `sessions/${u._key}/${did}`);
    get(r).then(sn => {
      const v = sn.val();
      if (v && v.revoked) return; // ega chiqargan qurilma yozuvi qayta kirishni bloklash uchun qoladi
      return set(r, null);
    }).catch(() => {});
  } catch {}
}
async function registerSession(u) {
  const did = getDeviceId();
  if (!u || !u._key || !did) return;
  window.__msmOut = null;
  const now = new Date().toISOString();
  const info = getDeviceInfo();
  try {
    await update(ref(db, `sessions/${u._key}/${did}`), { deviceId: did, userName: u.name || "", role: u.role || "", device: info, loginAt: now, lastSeen: now, revoked: false, selfRevoked: false, loggedOut: false });
    const lr = await push(ref(db, `loginLog/${u._key}`), { at: now, deviceId: did, device: info, userName: u.name || "" });
    fetchIpGeo().then(g => {
      if (!g) return;
      const patch = { ip: g.ip || "", city: g.city || "", country: g.country || "" };
      update(ref(db, `sessions/${u._key}/${did}`), patch).catch(() => {});
      if (lr && lr.key) update(ref(db, `loginLog/${u._key}/${lr.key}`), patch).catch(() => {});
    }).catch(() => {});
  } catch {}
}
// Kirgan foydalanuvchi uchun: o'chirilsa, paroli/telefoni o'zgarsa yoki qurilmasi chiqarilsa — darhol login sahifasiga
function useSessionGuard(user, setUser) {
  const key = user && user._key;
  const pw = user && user.password;
  const ph = user && user.phone;
  useEffect(() => {
    if (!key) return;
    const did = getDeviceId();
    const logout = (msg) => { setLogoutNotice(msg); try { localStorage.removeItem("msmuz_user"); } catch {} setUser(null); };
    const offUser = onValue(ref(db, `users/${key}`), (snap) => {
      const v = snap.val();
      if (v === null || v === undefined) { logout("Hisobingiz o'chirilgan. Egaga murojaat qiling."); return; }
      const pend = window.__msmPending;
      const own = (f, val) => !!(pend && pend.key === key && pend[f] === val);
      if (typeof v.password === "string" && typeof pw === "string" && v.password !== pw && !own("password", v.password)) {
        logout("Hisob paroli yangilandi. Iltimos, kirish uchun telefon raqam va yangi parolni kiriting.");
      } else if (v.phone && ph && phoneLast9(v.phone) !== phoneLast9(ph) && !own("phone", v.phone)) {
        logout("Hisob telefon raqami yangilandi. Iltimos, yangi telefon raqam va parol bilan kiring.");
      }
    }, () => {});
    let offSess = () => {};
    let registered = false;
    if (did) {
      offSess = onValue(ref(db, `sessions/${key}/${did}`), (snap) => {
        const v = snap.val();
        if (v && v.revoked) {
          // O'zi chiqargan qurilma yozuvi qurilma chiqib bo'lgach o'chadi; ega chiqargani ruxsat so'rovi uchun yashirin qoladi
          if (v.selfRevoked) { window.__msmOut = did; try { set(ref(db, `sessions/${key}/${did}`), null).catch(() => {}); } catch {} }
          logout(v.selfRevoked
            ? "Siz chiqarib yuborildingiz. Hisobingizga boshqa qurilmadan chiqarish buyrug'i berildi. Qayta kirish uchun telefon raqam va parolni kiriting."
            : "Siz chiqarib yuborildingiz. Qayta kirish uchun ega ruxsati kerak.");
          return;
        }
        if (!v && !registered && window.__msmOut !== did) { registered = true; registerSession(user); }
      }, () => {});
    }
    if (user && user.migratedFrom) { try { set(ref(db, `staticMigrated/${user.migratedFrom}`), true).catch(() => {}); } catch {} }
    const beat = () => { if (did) { try { update(ref(db, `sessions/${key}/${did}`), { lastSeen: new Date().toISOString(), loggedOut: false }).catch(() => {}); } catch {} } };
    beat();
    const hb = setInterval(beat, 60000);
    const vis = () => { if (!document.hidden) beat(); };
    document.addEventListener("visibilitychange", vis);
    return () => { offUser(); offSess(); clearInterval(hb); document.removeEventListener("visibilitychange", vis); };
  }, [key, pw, ph]);
}

// ─── QURILMALAR BO'LIMI (ega va admin) ─────────────────────────────────
function ManageDevices({ user }) {
  const role = user && user.role;
  const allowed = isEga(role) || role === "admin";
  const [users, setUsers] = useState([]);
  const [sessions, setSessions] = useState({});
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [sel, setSel] = useState("");
  const [, setTick] = useState(0);
  const myDid = getDeviceId();

  useEffect(() => {
    if (!allowed) return;
    const o1 = onValue(ref(db, "users"), s => { const d = s.val() || {}; setUsers(Object.entries(d).map(([k, v]) => ({ ...v, _key: k }))); });
    const o2 = onValue(ref(db, "sessions"), s => setSessions(s.val() || {}));
    const o3 = onValue(ref(db, "accessRequests"), s => {
      const d = s.val() || {};
      setRequests(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")));
    });
    const t = setInterval(() => setTick(n => n + 1), 30000);
    return () => { o1(); o2(); o3(); clearInterval(t); };
  }, [allowed]);
  useEffect(() => {
    if (!allowed || !sel) { setLogs([]); return; }
    const off = onValue(ref(db, `loginLog/${sel}`), s => {
      const d = s.val() || {};
      setLogs(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })).sort((a, b) => (b.at || "").localeCompare(a.at || "")).slice(0, 15));
    });
    return () => off();
  }, [allowed, sel]);

  if (!allowed) return <Card><p style={{ margin: 0, textAlign: "center", fontWeight: 800, color: C.red }}>Faqat ega va admin uchun</p></Card>;

  const by = user.name || "ega";
  const manageable = (r) => canManageRole(role, r);
  const visibleUsers = users.filter(u => manageable(u.role));
  const sessOf = (uk) => Object.entries(sessions[uk] || {}).map(([d, v]) => ({ ...v, deviceId: d })).filter(s => !s.revoked).sort((a, b) => (b.lastSeen || b.loginAt || "").localeCompare(a.lastSeen || a.loginAt || ""));
  const selUser = users.find(u => u._key === sel);
  const selSessions = sel ? sessOf(sel) : [];
  const pending = requests.filter(r => r.status === "pending" && manageable(r.role));
  const recent = requests.filter(r => r.status !== "pending" && manageable(r.role)).slice(0, 5);

  const revoke = async (uk, d, name) => {
    if (!(await msmConfirm(`${name || "Foydalanuvchi"} shu qurilmadan chiqarilsinmi? U darhol login sahifasiga qaytadi.`))) return;
    try {
      await update(ref(db, `sessions/${uk}/${d.deviceId}`), { revoked: true, selfRevoked: false, revokedAt: new Date().toISOString(), revokedBy: by });
      logActivity("revoke_device", by, `${name || uk} · ${deviceLabel(d.device)}`);
      msmToast("Qurilma chiqarildi", "ok");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };
  const revokeAll = async (uk, name) => {
    const list = sessOf(uk).filter(s => !s.revoked);
    if (!list.length) { msmToast("Faol qurilma yo'q", "info"); return; }
    if (!(await msmConfirm(`${name || "Foydalanuvchi"} hamma qurilmalardan chiqarilsinmi?`))) return;
    try {
      const at = new Date().toISOString();
      await Promise.all(list.map(s => update(ref(db, `sessions/${uk}/${s.deviceId}`), { revoked: true, selfRevoked: false, revokedAt: at, revokedBy: by })));
      logActivity("revoke_all_devices", by, name || uk);
      msmToast("Hamma qurilmalardan chiqarildi", "ok");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };
  const allow = async (uk, d) => {
    try { await update(ref(db, `sessions/${uk}/${d.deviceId}`), { revoked: false, revokedAt: null, revokedBy: null }); logActivity("allow_device", by, `${uk} · ${deviceLabel(d.device)}`); msmToast("Qurilmaga ruxsat berildi", "ok"); }
    catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };
  const decide = async (r, ok) => {
    try {
      await update(ref(db, `accessRequests/${r._key}`), { status: ok ? "approved" : "denied", resolvedBy: by, resolvedAt: new Date().toISOString() });
      if (ok && r.userKey && r.deviceId) await update(ref(db, `sessions/${r.userKey}/${r.deviceId}`), { revoked: false, revokedAt: null, revokedBy: null });
      logActivity(ok ? "access_allow" : "access_deny", by, `${r.userName || r.userKey} · ${deviceLabel(r.device)}`);
      msmToast(ok ? "Ruxsat berildi" : "Ruxsat berilmadi", ok ? "ok" : "info");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };

  return (
    <div>
      <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 900, color: C.text }}>👥 Foydalanuvchilar qurilmalari</h2>

      {pending.length > 0 && (
        <div style={{ background: C.orangeBg, border: `1.5px solid ${C.orange}66`, borderRadius: 14, padding: 14, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 900, color: C.orange }}>🔔 Ruxsat so'rovlari ({pending.length})</h3>
          {pending.map(r => (
            <div key={r._key} style={{ background: "#fff", borderRadius: 10, padding: 12, marginBottom: 8 }}>
              <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: "#1C1917" }}>{r.userName || "Foydalanuvchi"} <span style={{ color: "#78716C", fontWeight: 600, fontSize: 11 }}>· {ROLE_LABELS[r.role] || getJobInfo(r.role).label}</span></p>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#78716C" }}>{deviceIcon(r.device)} {deviceLabel(r.device)}</p>
              <p style={{ margin: "2px 0 8px", fontSize: 12, color: "#78716C" }}>🕒 {fmtDateTime(r.createdAt)}{r.city ? ` · ${r.city}` : ""}{r.ip ? ` · ${r.ip}` : ""}</p>
              <p style={{ margin: "0 0 8px", fontSize: 12, color: "#B45309", fontWeight: 700 }}>Bu qurilma avval chiqarilgan edi va endi qayta kirmoqchi.</p>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn small color={C.green} onClick={() => decide(r, true)}>✅ Ruxsat</Btn>
                <Btn small color={C.red} ghost onClick={() => decide(r, false)}>⛔ Ruxsat emas</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>Foydalanuvchini tanlang</h3>
        {visibleUsers.length === 0 && <p style={{ margin: 0, color: C.textMuted, fontSize: 13 }}>Foydalanuvchilar yo'q</p>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 8 }}>
          {visibleUsers.map(u => {
            const ss = sessOf(u._key);
            const online = ss.some(s => !s.revoked && isOnline(s.lastSeen));
            const active = ss.filter(s => !s.revoked).length;
            return (
              <div key={u._key} onClick={() => setSel(u._key)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, border: `2px solid ${sel === u._key ? C.primary : C.border}`, background: sel === u._key ? "#EFF6FF" : "#fff", cursor: "pointer" }}>
                <div style={{ position: "relative" }}>
                  <Av name={u.name} size={36} color={ROLE_COLORS[u.role] || C.primary} />
                  {online && <span title="Onlayn" style={{ position: "absolute", right: -1, bottom: -1, width: 11, height: 11, borderRadius: "50%", background: C.green, border: "2px solid #fff" }} />}
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: 13, color: "#1C1917", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.name}</p>
                  <p style={{ margin: "1px 0 0", fontSize: 11, color: "#78716C" }}>{ROLE_LABELS[u.role] || getJobInfo(u.role).label} · {active} qurilma</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {selUser && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: C.text }}>{selUser.name}</h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{ROLE_LABELS[selUser.role] || getJobInfo(selUser.role).label} · Oxirgi kirish: {fmtDateTime(selUser.lastLogin)}</p>
            </div>
            <Btn small color={C.red} ghost onClick={() => revokeAll(selUser._key, selUser.name)}>Hammasidan chiqarish</Btn>
          </div>
          {selSessions.length === 0 && <p style={{ margin: 0, fontSize: 13, color: C.textMuted }}>Hali qurilma qayd etilmagan. Foydalanuvchi yangi versiyada kirgach, shu yerda ko'rinadi.</p>}
          {selSessions.map(s => {
            const online = !s.revoked && isOnline(s.lastSeen);
            const mine = s.deviceId === myDid && selUser._key === user._key;
            return (
              <div key={s.deviceId} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: 12, marginBottom: 8, background: s.revoked ? "#FEF2F2" : "#fff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: "#1C1917" }}>{deviceIcon(s.device)} {deviceLabel(s.device)}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 12, color: "#78716C" }}>🔑 Kirgan: {fmtDateTime(s.loginAt)}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#78716C" }}>⏱ Oxirgi faollik: {timeAgo(s.lastSeen)}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#78716C" }}>🛰 {[s.city, s.country].filter(Boolean).join(", ") || "joy noma'lum"}{s.ip ? ` · ${s.ip}` : ""}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 11, color: "#A8A29E", wordBreak: "break-all" }}>🆔 {s.deviceId}</p>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      {online && <span style={{ background: C.greenBg, color: "#15803D", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>● Onlayn</span>}
                      {s.revoked && <span style={{ background: C.redBg, color: "#B91C1C", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>Chiqarilgan</span>}
                      {mine && <span style={{ background: C.blueBg, color: "#1D4ED8", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>Shu qurilma</span>}
                    </div>
                    {!s.revoked
                      ? <Btn small color={C.red} ghost onClick={() => revoke(selUser._key, s, selUser.name)}>🚪 Chiqarish</Btn>
                      : <Btn small color={C.green} ghost onClick={() => allow(selUser._key, s)}>Ruxsat berish</Btn>}
                  </div>
                </div>
                {s.revoked && s.revokedBy && <p style={{ margin: "8px 0 0", fontSize: 11, color: "#B91C1C" }}>Chiqargan: {s.revokedBy} · {fmtDateTime(s.revokedAt)}</p>}
              </div>
            );
          })}
        </Card>
      )}

      {selUser && logs.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>🕘 Kirish tarixi (oxirgi {logs.length} ta)</h3>
          {logs.map(l => (
            <div key={l._key} style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", padding: "7px 0", borderBottom: `1px solid ${C.border}`, fontSize: 12 }}>
              <span style={{ color: "#1C1917", fontWeight: 700 }}>{deviceIcon(l.device)} {deviceLabel(l.device)}</span>
              <span style={{ color: "#78716C" }}>{fmtDateTime(l.at)}{l.city ? ` · ${l.city}` : ""}</span>
            </div>
          ))}
        </Card>
      )}

      {recent.length > 0 && (
        <Card>
          <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>So'nggi ruxsat qarorlari</h3>
          {recent.map(r => (
            <div key={r._key} style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", padding: "6px 0", borderBottom: `1px solid ${C.border}`, fontSize: 12 }}>
              <span style={{ color: "#1C1917", fontWeight: 700 }}>{r.userName} · {deviceLabel(r.device)}</span>
              <span style={{ color: r.status === "approved" ? "#15803D" : "#B91C1C", fontWeight: 800 }}>{r.status === "approved" ? "Ruxsat berilgan" : "Ruxsat berilmagan"} · {r.resolvedBy || ""}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ─── MENING QURILMALARIM (hamma foydalanuvchi uchun) ───────────────────
const DEVICE_TRUST_MS = 30 * 60 * 1000;   // yangi kirgan qurilma boshqalarni 30 daqiqadan keyin chiqara oladi
function MyDevices({ user }) {
  const key = user && user._key;
  const myDid = getDeviceId();
  const [sess, setSess] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!key) return;
    const off = onValue(ref(db, `sessions/${key}`), s => setSess(s.val() || {}), () => setSess({}));
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { off(); clearInterval(t); };
  }, [key]);
  if (!key) return <Card><p style={{ margin: 0, fontSize: 13, color: C.textSub }}>Qurilmalarni ko'rish uchun tizimdan chiqib, qayta kiring.</p></Card>;
  const list = Object.entries(sess || {}).map(([d, v]) => ({ ...v, deviceId: d }));
  const mine = list.find(s => s.deviceId === myDid);
  const others = list.filter(s => s.deviceId !== myDid && !s.revoked).sort((a, b) => (b.lastSeen || b.loginAt || "").localeCompare(a.lastSeen || a.loginAt || ""));
  const loginMs = mine && mine.loginAt ? new Date(mine.loginAt).getTime() : 0;
  const unlockAt = loginMs ? loginMs + DEVICE_TRUST_MS : 0;
  const canManage = !!unlockAt && now >= unlockAt;
  const left = unlockAt ? Math.max(0, Math.ceil((unlockAt - now) / 1000)) : 0;
  const mmss = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  const activeOthers = others.filter(s => !s.revoked && !s.loggedOut);

  const revokeOne = async (s) => {
    if (!canManage) return;
    if (!(await msmConfirm(`${deviceLabel(s.device)} qurilmasi chiqarilsinmi? U darhol tizimdan chiqadi.`))) return;
    try {
      await update(ref(db, `sessions/${key}/${s.deviceId}`), { revoked: true, selfRevoked: true, revokedAt: new Date().toISOString(), revokedBy: user.name || "" });
      logActivity("self_revoke_device", user.name || "", deviceLabel(s.device));
      msmToast("Qurilma chiqarildi", "ok");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };
  const revokeAllOthers = async () => {
    if (!canManage || activeOthers.length === 0) return;
    if (!(await msmConfirm(`Boshqa ${activeOthers.length} ta qurilma chiqarilsinmi? Faqat shu qurilma qoladi.`))) return;
    try {
      const at = new Date().toISOString();
      await Promise.all(activeOthers.map(s => update(ref(db, `sessions/${key}/${s.deviceId}`), { revoked: true, selfRevoked: true, revokedAt: at, revokedBy: user.name || "" })));
      logActivity("self_revoke_all_devices", user.name || "", `${activeOthers.length} ta qurilma`);
      msmToast("Boshqa hamma qurilmalar chiqarildi", "ok");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
  };
  const badge = (s) => {
    if (s.revoked) return { t: "Chiqarilgan", bg: C.redBg, c: "#B91C1C" };
    if (s.loggedOut) return { t: "Chiqqan", bg: "#F5F5F4", c: "#78716C" };
    if (isOnline(s.lastSeen)) return { t: "● Onlayn", bg: C.greenBg, c: "#15803D" };
    return { t: "Offlayn", bg: "#F5F5F4", c: "#78716C" };
  };
  const row = (s, isMine) => {
    const b = badge(s);
    return (
      <div key={s.deviceId} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: 12, marginBottom: 8, background: s.revoked ? "#FEF2F2" : "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: "#1C1917" }}>{deviceIcon(s.device)} {deviceLabel(s.device)}</p>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#78716C" }}>🔑 Kirgan: {fmtDateTime(s.loginAt)}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#78716C" }}>⏱ {isMine ? "Hozir shu qurilmadasiz" : `Oxirgi faollik: ${timeAgo(s.lastSeen)}`}</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#78716C" }}>🛰 {[s.city, s.country].filter(Boolean).join(", ") || "joy noma'lum"}{s.ip ? ` · ${s.ip}` : ""}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              {isMine && <span style={{ background: C.blueBg, color: "#1D4ED8", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>Shu qurilma</span>}
              <span style={{ background: b.bg, color: b.c, padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>{isMine && !s.revoked ? "● Onlayn" : b.t}</span>
            </div>
            {!isMine && !s.revoked && !s.loggedOut && (
              <span style={{ opacity: canManage ? 1 : 0.4, display: "inline-block" }}><Btn small color={C.red} ghost disabled={!canManage} onClick={() => revokeOne(s)}>🚪 Chiqarish</Btn></span>
            )}
          </div>
        </div>
      </div>
    );
  };
  return (
    <div>
      <h2 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 900, color: C.text }}>🔐 Mening qurilmalarim</h2>
      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 800, color: C.text }}>Shu qurilma</h3>
        {mine ? row(mine, true) : <p style={{ margin: 0, fontSize: 13, color: C.textSub }}>Bu qurilma qayd etilmoqda...</p>}
      </Card>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: C.text }}>Boshqa qurilmalar ({others.length})</h3>
          {others.length > 0 && <span style={{ opacity: canManage && activeOthers.length > 0 ? 1 : 0.4, display: "inline-block" }}><Btn small color={C.red} ghost disabled={!canManage || activeOthers.length === 0} onClick={revokeAllOthers}>🚪 Boshqa hammasidan chiqarish</Btn></span>}
        </div>
        {!canManage && (
          <p style={{ margin: "0 0 10px", padding: "8px 12px", borderRadius: 8, background: C.orangeBg, color: "#B45309", fontSize: 12, fontWeight: 700 }}>
            🔒 Xavfsizlik uchun yangi kirgan qurilma boshqa qurilmalarni 30 daqiqadan keyin chiqara oladi. {mine ? `Qoldi: ${mmss}` : ""}
          </p>
        )}
        {others.length === 0 && <p style={{ margin: 0, fontSize: 13, color: C.textMuted }}>Boshqa qurilma yo'q. Hisobingizga boshqa telefon yoki kompyuterdan kirilsa, shu yerda ko'rinadi.</p>}
        {others.map(s => row(s, false))}
      </Card>
    </div>
  );
}
function DevicesPage({ user }) {
  const manage = !!user && (isEga(user.role) || user.role === "admin");
  return (
    <div>
      <h1 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 900, color: C.text }}>📱 Qurilmalar</h1>
      <MyDevices user={user} />
      {manage && <div style={{ marginTop: 28 }}><ManageDevices user={user} /></div>}
    </div>
  );
}

// Ruxsat so'rovi kelganda ega/adminga ko'rinadigan eslatma
function AccessRequestBanner({ user, onOpen, hide }) {
  const role = user && user.role;
  const ok = isEga(role) || role === "admin";
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ok) return;
    const off = onValue(ref(db, "accessRequests"), s => {
      const d = s.val() || {};
      setN(Object.values(d).filter(r => r && r.status === "pending" && canManageRole(role, r.role)).length);
    }, () => {});
    return () => off();
  }, [ok, role]);
  if (!ok || n === 0 || hide) return null;
  return (
    <div onClick={onOpen} style={{ display: "block", margin: "0 auto 14px", width: "fit-content", maxWidth: "100%", background: "#F97316", color: "#fff", padding: "8px 16px", borderRadius: 24, fontSize: 13, fontWeight: 800, cursor: "pointer", boxShadow: "0 6px 18px rgba(249,115,22,0.35)" }}>
      📱 {n} ta qurilma ruxsat so'ramoqda. Ko'rish
    </div>
  );
}

// ─── TUNGI REJIM: qorong'i fonda ko'rinmay qolgan matnlarni yoritish ───
function DarkTextFix({ active }) {
  useEffect(() => {
    const root = document.querySelector(".msm-app");
    if (!root) return;
    const SEL_T = '[style*="color: rgb(28, 25, 23)"]';
    const SEL_S = '[style*="color: rgb(120, 113, 108)"],[style*="color: rgb(168, 162, 158)"]';
    const clear = () => root.querySelectorAll(".msm-od-t,.msm-od-s").forEach(e => e.classList.remove("msm-od-t", "msm-od-s"));
    if (!active) { clear(); return; }
    const lum = (c) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(",").map(x => parseFloat(x));
      if (p.length > 3 && p[3] === 0) return null;
      return (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
    };
    const onDark = (el) => {
      let n = el.parentElement;
      while (n && n !== document.body) {
        const cs = getComputedStyle(n);
        const l = lum(cs.backgroundColor);
        if (l !== null) return l < 0.5;
        if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
        n = n.parentElement;
      }
      return false;
    };
    const run = () => {
      root.querySelectorAll(SEL_T).forEach(e => { const d = onDark(e); e.classList.toggle("msm-od-t", d); });
      root.querySelectorAll(SEL_S).forEach(e => { const d = onDark(e); e.classList.toggle("msm-od-s", d); });
    };
    let timer = 0;
    const schedule = () => { if (timer) return; timer = setTimeout(() => { timer = 0; run(); }, 60); };
    run();
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
    return () => { mo.disconnect(); if (timer) clearTimeout(timer); };
  }, [active]);
  return null;
}

// ─── MAHSULOT RASMI: kameradan olish yoki galereyadan yuklash (yangi blok) ─
// Rasm bazaga yozilishidan oldin siqiladi (telefon rasmi 3-10 MB bo'ladi, bazaga esa ~50 KB yoziladi)
async function compressImage(file, maxSide = 720, quality = 0.72) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch {
    bmp = await new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
      im.src = url;
    });
  }
  const w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight;
  if (!w || !h) throw new Error("size");
  const sc = Math.min(1, maxSide / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
  const cv = document.createElement("canvas");
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(bmp, 0, 0, cw, ch);
  let out = cv.toDataURL("image/jpeg", quality);
  if (out.length > 200000) out = cv.toDataURL("image/jpeg", 0.5);
  return out;
}
function ProductImagePicker({ value, onChange, required = true }) {
  const camRef = useRef(null);
  const galRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    if (!/^image\//.test(f.type || "image/")) { setErr("Faqat rasm fayli tanlang"); return; }
    if (f.size > 30 * 1024 * 1024) { setErr("Rasm juda katta (30 MB dan kichik bo'lsin)"); return; }
    setBusy(true);
    try { onChange(await compressImage(f)); }
    catch { setErr("Rasmni o'qib bo'lmadi. Boshqa rasm tanlang"); }
    setBusy(false);
  };
  const kb = value ? Math.round(value.length * 0.75 / 1024) : 0;
  return (
    <div style={{ marginTop: 12, marginBottom: 12 }}>
      <label style={{ display: "block", marginBottom: 6, fontSize: 12, fontWeight: 800, color: C.textSub, textTransform: "uppercase", letterSpacing: 0.3 }}>Mahsulot rasmi {required && <span style={{ color: C.red }}>*</span>}</label>
      <div style={{ border: `2px dashed ${value ? C.green : (required ? C.red + "88" : C.border)}`, borderRadius: 12, padding: 12, textAlign: "center", background: "#fff", minHeight: 120, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {value
          ? <img src={value} alt="Mahsulot rasmi" style={{ maxHeight: 150, maxWidth: "100%", borderRadius: 8 }} />
          : <div><div style={{ fontSize: 34, marginBottom: 4 }}>{busy ? "⏳" : "📷"}</div><p style={{ margin: 0, color: C.textSub, fontSize: 13 }}>{busy ? "Rasm tayyorlanmoqda..." : "Rasm hali tanlanmagan"}</p></div>}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <Btn small ghost onClick={() => camRef.current && camRef.current.click()} disabled={busy}>📷 Rasmga olish</Btn>
        <Btn small ghost onClick={() => galRef.current && galRef.current.click()} disabled={busy}>🖼 Rasm yuklash</Btn>
        {value && <Btn small ghost color={C.red} onClick={() => onChange(null)} disabled={busy}>✕ O'chirish</Btn>}
      </div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: "none" }} data-testid="img-camera" />
      <input ref={galRef} type="file" accept="image/*" onChange={pick} style={{ display: "none" }} data-testid="img-gallery" />
      {value && !busy && <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: "#15803D" }}>✔ Rasm tayyor ({kb} KB)</p>}
      {!value && required && !busy && <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: C.red }}>⚠️ Mahsulot rasmi majburiy</p>}
      {err && <p style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 700, color: C.red }}>{err}</p>}
    </div>
  );
}
// Mavjud mahsulotning rasmini qo'shish yoki almashtirish (ro'yxatdagi kichik tugma)
function ProductImageEditButton({ path, img, name }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!val || busy) return;
    setBusy(true);
    try { await update(ref(db, path), { img: val }); msmToast("Rasm saqlandi", "ok"); setOpen(false); }
    catch { msmToast("Saqlab bo'lmadi. Internetni tekshiring", "error"); }
    setBusy(false);
  };
  return (
    <>
      <button type="button" title={img ? "Rasmni almashtirish" : "Rasm qo'shish"} onClick={() => { setVal(img || null); setOpen(true); }}
        style={{ marginTop: 4, background: img ? "#F1F5F9" : C.orangeBg, color: img ? C.textSub : C.orange, border: "none", borderRadius: 6, padding: "2px 6px", fontSize: 10, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
        {img ? "📷 Rasm" : "📷 Rasm yo'q"}
      </button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: 20, width: "100%", maxWidth: 400, maxHeight: "90vh", overflowY: "auto", textAlign: "left" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#1C1917" }}>Rasm: {name}</h3>
              <button type="button" onClick={() => setOpen(false)} style={{ background: "transparent", border: "none", fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>
            <ProductImagePicker value={val} onChange={setVal} />
            <Btn full onClick={save} disabled={!val || busy}>{busy ? "Saqlanmoqda..." : "✅ Saqlash"}</Btn>
          </div>
        </div>
      )}
    </>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────
const MORE_IDS = ["search", "calendar", "settings", "devices", "deliveries"];
function splitMenu(items) {
  const more = items.filter(i => MORE_IDS.includes(i.id));
  if (more.length < 2) return { main: items, more: [] };
  return { main: items.filter(i => !MORE_IDS.includes(i.id)), more };
}
function Sidebar({ user, active, setActive, onLogout, menuItems, collapsed, setCollapsed }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const sm = splitMenu(menuItems);
  const moreActive = sm.more.some(i => i.id === active);
  const showMore = moreOpen || moreActive;
  return (
    <div style={{ width: collapsed ? 60 : 220, flexShrink: 0, background: C.sidebar, height: "100vh", display: "flex", flexDirection: "column", transition: "width 0.2s", overflow: "hidden", position: "sticky", top: 0 }}>
      <div style={{ padding: "16px 12px", borderBottom: "1px solid #1E293B", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>💧</div>
        {!collapsed && <span style={{ color: "#fff", fontWeight: 900, fontSize: 15 }}>MSMUZ</span>}
        <div style={{ marginLeft: "auto", cursor: "pointer", color: "#64748B", fontSize: 13, flexShrink: 0 }} onClick={() => setCollapsed(!collapsed)}>{collapsed ? "▶" : "◀"}</div>
      </div>
      {!collapsed && <div style={{ padding: "12px", borderBottom: "1px solid #1E293B" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Av name={user.name} size={34} color={ROLE_COLORS[user.role] || C.primary} />
          <div>
            <p style={{ color: "#fff", fontSize: 13, fontWeight: 700, margin: 0 }}>{(user.name||"?").split(" ")[0]}</p>
            <p style={{ fontSize: 11, color: ROLE_COLORS[user.role] || C.primary, margin: 0, fontWeight: 600 }}>{ROLE_LABELS[user.role] || "Ishchi"}</p>
          </div>
        </div>
      </div>}
      <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
        {sm.main.map(item => (
          <div key={item.id} onClick={() => setActive(item.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px", borderRadius: 10, cursor: "pointer", marginBottom: 2, background: active === item.id ? C.primary + "33" : "transparent", color: active === item.id ? C.primaryLight : "#94A3B8", fontWeight: active === item.id ? 700 : 400, borderLeft: active === item.id ? `3px solid ${C.primary}` : "3px solid transparent", transition: "all 0.15s" }}>
            <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
            {!collapsed && <span style={{ fontSize: 13 }}>{item.label}</span>}
          </div>
        ))}
        {sm.more.length > 0 && (
          <>
            <div onClick={() => setMoreOpen(!showMore)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px", borderRadius: 10, cursor: "pointer", marginBottom: 2, color: moreActive ? C.primaryLight : "#94A3B8", borderLeft: "3px solid transparent" }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>⋯</span>
              {!collapsed && <span style={{ fontSize: 13, flex: 1 }}>Yana</span>}
              {!collapsed && <span style={{ fontSize: 10 }}>{showMore ? "▲" : "▼"}</span>}
            </div>
            {showMore && sm.more.map(item => (
              <div key={item.id} onClick={() => setActive(item.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: collapsed ? "10px" : "9px 10px 9px 22px", borderRadius: 10, cursor: "pointer", marginBottom: 2, background: active === item.id ? C.primary + "33" : "transparent", color: active === item.id ? C.primaryLight : "#94A3B8", fontWeight: active === item.id ? 700 : 400, borderLeft: active === item.id ? `3px solid ${C.primary}` : "3px solid transparent", transition: "all 0.15s" }}>
                <span style={{ fontSize: 16, flexShrink: 0 }}>{item.icon}</span>
                {!collapsed && <span style={{ fontSize: 13 }}>{item.label}</span>}
              </div>
            ))}
          </>
        )}
      </nav>
      <div style={{ padding: "10px 8px", borderTop: "1px solid #1E293B" }}>
        <div onClick={onLogout} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 10, cursor: "pointer", color: C.red }}>
          <span style={{ fontSize: 16 }}>🚪</span>
          {!collapsed && <span style={{ fontSize: 13, fontWeight: 600 }}>Chiqish</span>}
        </div>
      </div>
    </div>
  );
}

function MobileNav({ menuItems, active, setActive, onLogout }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const sm = splitMenu(menuItems);
  const moreActive = sm.more.some(i => i.id === active);
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: C.sidebar, borderTop: "1px solid #1E293B", zIndex: 100, paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      {moreOpen && sm.more.length > 0 && (
        <>
          <div onClick={() => setMoreOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 1 }} />
          <div style={{ position: "absolute", right: 8, bottom: "calc(100% + 8px)", zIndex: 2, background: C.sidebar, border: "1px solid #1E293B", borderRadius: 14, padding: 6, minWidth: 190, boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
            {sm.more.map(item => (
              <div key={item.id} onClick={() => { setActive(item.id); setMoreOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, cursor: "pointer", color: active === item.id ? C.primaryLight : "#CBD5E1", background: active === item.id ? C.primary + "33" : "transparent", fontWeight: active === item.id ? 800 : 600 }}>
                <span style={{ fontSize: 20 }}>{item.icon}</span>
                <span style={{ fontSize: 14 }}>{item.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ display: "flex", alignItems: "center", overflowX: "auto", scrollbarWidth: "none" }}>
        {sm.main.map(item => (
          <div key={item.id} onClick={() => setActive(item.id)} style={{ flex: "0 0 auto", minWidth: 60, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 8px 8px", cursor: "pointer", color: active === item.id ? C.primaryLight : "#64748B", borderTop: active === item.id ? `2px solid ${C.primary}` : "2px solid transparent" }}>
            <span style={{ fontSize: 20 }}>{item.icon}</span>
            <span style={{ fontSize: 9, fontWeight: 700, marginTop: 3, whiteSpace: "nowrap" }}>{(item.label||"").split(" ")[0]}</span>
          </div>
        ))}
        {sm.more.length > 0 && (
          <div onClick={() => setMoreOpen(!moreOpen)} style={{ flex: "0 0 auto", minWidth: 60, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 8px 8px", cursor: "pointer", color: moreActive || moreOpen ? C.primaryLight : "#64748B", borderTop: moreActive ? `2px solid ${C.primary}` : "2px solid transparent" }}>
            <span style={{ fontSize: 20 }}>⋯</span>
            <span style={{ fontSize: 9, fontWeight: 700, marginTop: 3 }}>Yana</span>
          </div>
        )}
        <div onClick={onLogout} style={{ flex: "0 0 auto", minWidth: 60, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 8px 8px", cursor: "pointer", color: C.red, borderTop: "2px solid transparent" }}>
          <span style={{ fontSize: 20 }}>🚪</span>
          <span style={{ fontSize: 9, fontWeight: 700, marginTop: 3 }}>Chiqish</span>
        </div>
      </div>
    </div>
  );
}

function MobileTopbar({ user, notifications, setNotifications, ownerMsgs, onProfile }) {
  const [showMsgs, setShowMsgs] = useState(false);
  return (
    <div style={{ position: "sticky", top: 0, zIndex: 50, background: "#fff", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>💧</div>
        <span style={{ color: C.text, fontWeight: 800, fontSize: 13 }}>{(user.name||"?").split(" ")[0]} 👋</span>
        {onProfile && <div onClick={onProfile} style={{ cursor: "pointer" }} title="Profil"><Av name={user.name} size={28} color={ROLE_COLORS[user.role] || C.primary} /></div>}
      </div>
      <div style={{ position: "relative", cursor: "pointer" }} onClick={() => { setShowMsgs(true); setNotifications(0); localStorage.setItem("lastSeenMsg", Date.now().toString()); }}>
        <span style={{ fontSize: 20 }}>🔔</span>
        {notifications > 0 && <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", width: 16, height: 16, borderRadius: "50%", fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{notifications}</span>}
      </div>
      {showMsgs && (
        <div onClick={()=>setShowMsgs(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:9999, display:"flex", alignItems:"flex-end" }}>
          <div style={{ background:"#fff", borderRadius:"16px 16px 0 0", padding:20, width:"100%", maxHeight:"70vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <h3 style={{ color:"#7C3AED", fontWeight:900, fontSize:16, margin:0 }}>📨 Egasidan xabarlar</h3>
              <button onClick={()=>setShowMsgs(false)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
            </div>
            {(ownerMsgs||[]).length===0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Xabar yo'q</p> : (ownerMsgs||[]).map((m,i)=>(
              <div key={i} style={{ padding:"10px 12px", marginBottom:8, background:"#F5F3FF", borderRadius:10, borderLeft:"3px solid #7C3AED" }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ color:"#7C3AED", fontWeight:700, fontSize:11 }}>👑 {m.from||"Egasi"}</span>
                  <span style={{ color:C.textSub, fontSize:11 }}>{m.date}</span>
                </div>
                <p style={{ color:C.text, fontSize:13, fontWeight:600, margin:0 }}>{m.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN: ISHCHILAR BOSHQARUVI ──────────────────────────────────────
const JOB_ROLES = [
  { id: "sales_agent", label: "Savdo Agenti", icon: "🚗", color: "#22C55E" },
  { id: "warehouse", label: "Ombor", icon: "📦", color: "#F97316" },
  { id: "cashier", label: "Kassir", icon: "💰", color: "#3B82F6" },
  { id: "driver", label: "Haydovchi", icon: "🚚", color: "#8B5CF6" },
  { id: "manager", label: "Menejer", icon: "📊", color: "#EAB308" },
];

function getJobInfo(role) {
  return JOB_ROLES.find(r => r.id === role) || { label: role || "Ishchi", icon: "👤", color: "#78716C" };
}

function WorkersAdminPage({ orders, debts }) {
  const [workers, setWorkers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998");
  const [password, setPassword] = useState("");
  const [jobRole, setJobRole] = useState("sales_agent");
  const [commissionPercent, setCommissionPercent] = useState(2);

  useEffect(() => {
    onValue(ref(db, "users"), (snap) => {
      const data = snap.val();
      if (data) setWorkers(Object.entries(data).map(([k, v]) => ({ ...v, _key: k })).filter(u => !["owner","admin","super_admin"].includes(u.role)));
      else setWorkers([]);
    });
    onValue(ref(db, "settings"), snap => {
      const d = snap.val();
      if (d?.commissionPercent) setCommissionPercent(d.commissionPercent);
    });
  }, []);

  const handlePhone = (e) => { let v = e.target.value; if (!v.startsWith("+998")) v = "+998"; setPhone(v); };

  const save = () => {
    if (!name || !phone || !password) return;
    push(ref(db, "users"), { name, phone, password, role: jobRole, createdAt: new Date().toISOString().split("T")[0] });
    setName(""); setPhone("+998"); setPassword(""); setJobRole("sales_agent"); setShowForm(false);
  };

  const del = async (key) => { if (!(await msmConfirm("O'chirilsinmi?"))) return; set(ref(db, `users/${key}`), null); };
  const [worktimeModal, setWorktimeModal] = useState(null);
  const [worktimeData, setWorktimeData] = useState({});
  const [visitsModal, setVisitsModal] = useState(null);
  useEffect(() => {
    onValue(ref(db, "worktime"), snap => {
      const d = snap.val() || {};
      setWorktimeData(d);
    });
  }, []);

  const inp = { width: "100%", padding: "10px 14px", borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10 };

  return (
    <div>
      {worktimeModal && (() => {
        const wtRaw = worktimeData[worktimeModal._key] || {};
        const logs = Object.values(wtRaw).map(l => typeof l === "object" ? l : null).filter(Boolean).sort((a,b) => (b.time||"").localeCompare(a.time||""));
        const todayStr = new Date().toISOString().split("T")[0];
        const fmtTime = (t) => {
          if (!t) return "—";
          try { return new Date(t).toLocaleTimeString("uz-UZ", {hour:"2-digit", minute:"2-digit"}); } catch { return t?.slice(11,16)||"—"; }
        };
        const calcTime = (dayLogs) => {
          let total = 0;
          const sorted = [...dayLogs].sort((a,b)=>(a.time||"").localeCompare(b.time||""));
          let lastIn = null;
          for (const l of sorted) {
            if (l.action === "kirdi") lastIn = l.time;
            else if (l.action === "chiqdi" && lastIn) {
              total += new Date(l.time) - new Date(lastIn);
              lastIn = null;
            }
          }
          if (lastIn) total += Date.now() - new Date(lastIn);
          const h = Math.floor(total/3600000);
          const m = Math.floor((total%3600000)/60000);
          return `${h} soat ${m} daqiqa`;
        };
        const todayLogs = logs.filter(l => (l.date||l.time?.slice(0,10)||"") === todayStr);
        const todayTime = calcTime(todayLogs);
        const lastIn = todayLogs.find(l=>l.action==="kirdi");
        const groupedByDate = logs.reduce((acc, l) => {
          const d = l.date || l.time?.slice(0,10) || "?";
          if (!acc[d]) acc[d] = [];
          acc[d].push(l);
          return acc;
        }, {});
        return (
          <div onClick={()=>setWorktimeModal(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
            <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:20, width:"100%", maxWidth:420, maxHeight:"85vh", overflowY:"auto" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>⏰ {worktimeModal.name}</h3>
                <button onClick={()=>setWorktimeModal(null)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
                <div style={{ background:C.greenBg, borderRadius:10, padding:"10px 12px", textAlign:"center" }}>
                  <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px", textTransform:"uppercase" }}>Bugungi ish vaqti</p>
                  <p style={{ color:C.green, fontSize:15, fontWeight:900, margin:0 }}>{todayTime}</p>
                </div>
                <div style={{ background:C.primary+"15", borderRadius:10, padding:"10px 12px", textAlign:"center" }}>
                  <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px", textTransform:"uppercase" }}>Kirish vaqti</p>
                  <p style={{ color:C.primary, fontSize:15, fontWeight:900, margin:0 }}>{fmtTime(lastIn?.time)}</p>
                </div>
              </div>
              {logs.length===0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Ma'lumot yo'q — ishchi hali login qilmagan</p> : Object.entries(groupedByDate).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7).map(([date, dlogs])=>(
                <div key={date} style={{ marginBottom:12 }}>
                  <div style={{ background:C.primary+"15", borderRadius:8, padding:"4px 10px", marginBottom:6 }}>
                    <span style={{ color:C.primary, fontSize:12, fontWeight:700 }}>📅 {date} — {calcTime(dlogs)}</span>
                  </div>
                  {dlogs.sort((a,b)=>(a.time||"").localeCompare(b.time||"")).map((l,i)=>(
                    <div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"5px 8px", borderBottom:`1px solid ${C.border}` }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                        <span>{l.action==="kirdi"?"🟢":"🔴"}</span>
                        <span style={{ color:C.text, fontWeight:700, fontSize:12 }}>{l.action==="kirdi"?"Kirdi":"Chiqdi"}</span>
                      </div>
                      <span style={{ color:C.textSub, fontSize:12 }}>{fmtTime(l.time)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      })()}
      {visitsModal && (() => {
        const now = new Date();
        const todayStr = now.toISOString().split("T")[0];
        const weekAgo = new Date(now - 7*86400000).toISOString().split("T")[0];
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

        const wOrders = orders.filter(o => o.agent === visitsModal.name || o.agentId === visitsModal._key);

        const filterByPeriod = (period) => {
          if (period === "today") return wOrders.filter(o => o.date === todayStr);
          if (period === "week") return wOrders.filter(o => o.date >= weekAgo);
          if (period === "month") return wOrders.filter(o => o.date >= monthStart);
          return wOrders;
        };

        const [vPeriod, setVPeriod] = visitsModal._period
          ? [visitsModal._period, (p) => setVisitsModal({...visitsModal, _period: p})]
          : ["today", (p) => setVisitsModal({...visitsModal, _period: p})];

        const periodOrders = filterByPeriod(vPeriod || "today");
        const uniqueShops = [...new Set(periodOrders.map(o => o.customer))];
        const totalSale = periodOrders.reduce((s,o) => s+(o.total||0), 0);
        const totalNaqd = periodOrders.reduce((s,o) => s+(o.paid||0), 0);
        const totalNasiya = periodOrders.reduce((s,o) => s+(o.nasiya||0), 0);

        return (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
            onClick={() => setVisitsModal(null)}>
            <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:20, width:"100%", maxWidth:520, maxHeight:"90vh", overflowY:"auto" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>📊 {visitsModal.name}</h3>
                <button onClick={() => setVisitsModal(null)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
              </div>

              {/* Period filter */}
              <div style={{ display:"flex", gap:6, marginBottom:14 }}>
                {[["today","📅 Bugun"],["week","📆 Hafta"],["month","🗓️ Oy"],["all","📋 Hammasi"]].map(([v,l])=>(
                  <button key={v} onClick={()=>setVisitsModal({...visitsModal, _period:v})}
                    style={{ padding:"6px 12px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:11, background:(vPeriod||"today")===v?C.primary:"#F1F5F9", color:(vPeriod||"today")===v?"#fff":C.textSub, fontFamily:"inherit" }}>{l}</button>
                ))}
              </div>

              {/* Stats */}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, marginBottom:14 }}>
                {[
                  {l:"Do'konlar", v:uniqueShops.length+" ta", c:C.primary, bg:C.primary+"15"},
                  {l:"Jami sotuv", v:fmt(totalSale)+" so'm", c:C.green, bg:C.greenBg},
                  {l:"Naqd", v:fmt(totalNaqd)+" so'm", c:C.blue, bg:C.blueBg},
                  {l:"Nasiya", v:fmt(totalNasiya)+" so'm", c:C.red, bg:C.redBg},
                ].map(s=>(
                  <div key={s.l} style={{ background:s.bg, borderRadius:10, padding:"8px 10px", textAlign:"center" }}>
                    <p style={{ color:C.textSub, fontSize:9, fontWeight:700, margin:"0 0 3px", textTransform:"uppercase" }}>{s.l}</p>
                    <p style={{ color:s.c, fontSize:12, fontWeight:900, margin:0 }}>{s.v}</p>
                  </div>
                ))}
              </div>

              {/* Qarz yozuvlari */}
              {(() => {
                const wDebts = (debts||[]).filter(d => d.agent === visitsModal.name || d.agentId === visitsModal._key);
                const periodDebts = wDebts.filter(d => {
                  if (!vPeriod || vPeriod==="all") return true;
                  if (vPeriod==="today") return (d.date||"") === new Date().toISOString().split("T")[0];
                  if (vPeriod==="week") return (d.date||"") >= new Date(Date.now()-7*86400000).toISOString().split("T")[0];
                  if (vPeriod==="month") return (d.date||"") >= new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];
                  return true;
                });
                if (periodDebts.length === 0) return null;
                return (
                  <div style={{ marginBottom:14 }}>
                    <h4 style={{ color:C.red, fontWeight:700, fontSize:13, marginBottom:8 }}>📌 Qarz yozuvlari ({periodDebts.length} ta)</h4>
                    {periodDebts.map((d,i)=>(
                      <div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                        <div>
                          <p style={{ color:C.text, fontWeight:700, fontSize:13, margin:"0 0 2px" }}>{d.customer}</p>
                          <p style={{ color:C.textSub, fontSize:11, margin:0 }}>{d.date}{d.note?` · ${d.note}`:""}</p>
                        </div>
                        <span style={{ color:C.red, fontWeight:800, fontSize:13 }}>{fmt(d.amount)} so'm</span>
                      </div>
                    ))}
                    <div style={{ display:"flex", justifyContent:"space-between", marginTop:8, paddingTop:8, borderTop:`2px solid ${C.red}` }}>
                      <span style={{ color:C.red, fontWeight:800, fontSize:13 }}>Jami qarz:</span>
                      <span style={{ color:C.red, fontWeight:900, fontSize:14 }}>{fmt(periodDebts.reduce((s,d)=>s+(d.amount||0),0))} so'm</span>
                    </div>
                  </div>
                );
              })()}

              {/* Do'konlar ro'yxati */}
              <h4 style={{ color:C.text, fontWeight:700, fontSize:13, marginBottom:8 }}>
                🏪 Do'konlar ({uniqueShops.length} ta)
              </h4>
              {uniqueShops.length === 0 ? (
                <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Bu davrda buyurtma yo'q</p>
              ) : uniqueShops.map((shop,i) => {
                const shopOrders = periodOrders.filter(o => o.customer === shop);
                const shopTotal = shopOrders.reduce((s,o) => s+(o.total||0), 0);
                const shopNaqd = shopOrders.reduce((s,o) => s+(o.paid||0), 0);
                const shopNasiya = shopOrders.reduce((s,o) => s+(o.nasiya||0), 0);
                const lastDate = shopOrders.sort((a,b)=>b.date>a.date?1:-1)[0]?.date;
                return (
                  <div key={i} style={{ padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div>
                        <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{shop}</p>
                        <p style={{ color:C.textSub, fontSize:11, margin:0 }}>
                          {shopOrders.length} buyurtma · {lastDate}
                        </p>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <p style={{ color:C.green, fontWeight:800, fontSize:13, margin:"0 0 2px" }}>{fmt(shopTotal)} so'm</p>
                        {shopNaqd>0 && <p style={{ color:C.blue, fontSize:11, margin:"0 0 1px" }}>Naqd: {fmt(shopNaqd)}</p>}
                        {shopNasiya>0 && <p style={{ color:C.red, fontSize:11, margin:0 }}>Nasiya: {fmt(shopNasiya)}</p>}
                      </div>
                    </div>
                    {/* Mahsulotlar */}
                    <div style={{ marginTop:6, background:"#F8FAFF", borderRadius:8, padding:"6px 10px" }}>
                      {shopOrders.flatMap(o=>o.cartItems||[]).reduce((acc,item)=>{
                        const ex = acc.find(x=>x.name===item.name);
                        if(ex){ex.qty+=item.qty;ex.total+=item.qty*item.price;}
                        else acc.push({name:item.name, qty:item.qty, unit:item.unit, total:item.qty*item.price});
                        return acc;
                      },[]).map((item,j)=>(
                        <div key={j} style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:C.textSub, marginBottom:2 }}>
                          <span>{item.name} × {item.qty} {item.unit==="quti"?"blok":item.unit}</span>
                          <span style={{ fontWeight:700, color:C.primary }}>{fmt(item.total)} so'm</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Ishchilar 👷</h1>
        <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "Bekor" : "+ Ishchi qo'shish"}</Btn>
      </div>

      {showForm && <NewUserForm onDone={() => setShowForm(false)} />}

      {!workers.length && !showForm && (
        <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>👷</div>
          <p>Hali ishchi qo'shilmagan</p>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {workers.map(w => {
          const job = getJobInfo(w.role);
          const wOrders = orders.filter(o => o.agent === w.name || o.agentId === w._key);
          const now = new Date();
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
          const monthSales = wOrders.filter(o => (o.date||"") >= monthStart).reduce((s,o) => s + o.total, 0);
          const salary = Math.round(monthSales * commissionPercent / 100);
          return (
            <Card key={w._key}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <Av name={w.name} size={44} color={job.color} />
                <div>
                  <p style={{ color: C.text, fontWeight: 800, fontSize: 15, margin: "0 0 4px" }}>{w.name}</p>
                  <span style={{ fontSize: 12, color: job.color, background: job.color + "18", padding: "2px 10px", borderRadius: 8, fontWeight: 700 }}>{job.icon} {job.label}</span>
                </div>
              </div>
              <div style={{ background: C.greenBg, borderRadius: 10, padding: "8px 12px", marginBottom: 10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ color:C.textSub, fontSize:11, fontWeight:700 }}>💵 Bu oylik maosh ({commissionPercent}%):</span>
                  <span style={{ color:C.green, fontSize:14, fontWeight:900 }}>{fmt(salary)} so'm</span>
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                  <span style={{ color:C.textSub, fontSize:11 }}>Bu oy sotuv:</span>
                  <span style={{ color:C.primary, fontSize:11, fontWeight:700 }}>{fmt(monthSales)} so'm</span>
                </div>
              </div>
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ color: C.textSub, fontSize: 13 }}>📞 Login:</span>
                  <span style={{ color: C.text, fontSize: 13, fontWeight: 700 }}>{w.phone}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ color: C.textSub, fontSize: 13 }}>🔑 Parol:</span>
                  <span style={{ color: C.primary, fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>{w.password}</span>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  <Btn small ghost color={C.green} onClick={() => setVisitsModal(w)} full>🏪 Do'konlar</Btn>
                  <Btn small ghost color={C.blue} onClick={() => setWorktimeModal(w)} full>⏰ Vaqt</Btn>
                  <Btn small ghost color={C.red} onClick={() => del(w._key)} full>🗑</Btn>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── ADMIN: MAHSULOT ─────────────────────────────────────────────────
function ProductsAdminPage({ products, orders }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [shopPrice, setShopPrice] = useState("");
      const [unit, setUnit] = useState("dona");
  const [minStock, setMinStock] = useState("");
  const [imgPreview, setImgPreview] = useState(null);
  const [imgData, setImgData] = useState(null);
  const fileRef = useRef();

  const handleImg = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { setImgPreview(ev.target.result); setImgData(ev.target.result); };
    reader.readAsDataURL(file);
  };

  const profit = shopPrice && costPrice ? parseFloat(shopPrice) - parseFloat(costPrice) : 0;
  const profitPct = costPrice && profit ? ((profit / parseFloat(costPrice)) * 100).toFixed(0) : 0;

  const save = () => {
    if (!name || !shopPrice || !imgData) return;
    push(ref(db, "products"), {
      id: Date.now(), name,
      costPrice: parseFloat(costPrice) || 0,
      price: parseFloat(shopPrice),
      unit, minStock: parseFloat(minStock) || 0, stock: 0, img: imgData || null
    });
    setName(""); setCostPrice(""); setShopPrice(""); setUnit("dona"); setMinStock(""); setImgPreview(null); setImgData(null); setShowForm(false);
  };

  const updateStock = (key, delta) => {
    const p = products.find(p => p._key === key);
    if (!p) return;
    update(ref(db, `products/${key}`), { stock: Math.max(0, (p.stock || 0) + delta) });
  };

  const del = (key) => set(ref(db, `products/${key}`), null);

  const [historyModal, setHistoryModal] = useState(null);

  const ProductHistory = ({ product, orders }) => {
    const history = orders.filter(o => (o.cartItems||[]).some(i => i.name === product.name));
    const totalSold = history.reduce((s,o) => s + ((o.cartItems||[]).find(i=>i.name===product.name)?.qty||0), 0);
    return (
      <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
        onClick={() => setHistoryModal(null)}>
        <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:24, width:"100%", maxWidth:480, maxHeight:"80vh", overflowY:"auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>📊 {product.name} tarixi</h3>
            <button onClick={() => setHistoryModal(null)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer", color:C.textSub }}>✕</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
            <div style={{ background:C.greenBg, borderRadius:10, padding:"10px 14px", textAlign:"center" }}>
              <p style={{ color:C.textSub, fontSize:11, margin:"0 0 4px", fontWeight:700 }}>JAMI SOTILGAN</p>
              <p style={{ color:C.green, fontSize:20, fontWeight:900, margin:0 }}>{totalSold} {product.unit}</p>
            </div>
            <div style={{ background:C.blueBg, borderRadius:10, padding:"10px 14px", textAlign:"center" }}>
              <p style={{ color:C.textSub, fontSize:11, margin:"0 0 4px", fontWeight:700 }}>BUYURTMALAR</p>
              <p style={{ color:C.blue, fontSize:20, fontWeight:900, margin:0 }}>{history.length} ta</p>
            </div>
          </div>
          {history.length === 0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Hali sotilmagan</p> :
            history.map(o => {
              const item = (o.cartItems||[]).find(i=>i.name===product.name);
              return (
                <div key={o._key} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                  <div>
                    <p style={{ color:C.text, fontWeight:700, fontSize:13, margin:"0 0 2px" }}>{o.customer}</p>
                    <p style={{ color:C.textSub, fontSize:11, margin:0 }}>{o.date} · {o.agent}</p>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ color:C.primary, fontWeight:700, fontSize:13, margin:0 }}>{item?.qty} {product.unit}</p>
                    <p style={{ color:C.green, fontSize:11, margin:0 }}>{fmt((item?.qty||0)*(item?.price||0))} so'm</p>
                  </div>
                </div>
              );
            })
          }
        </div>
      </div>
    );
  };
  const inp = { width: "100%", padding: "10px 14px", borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Mahsulotlar 🛒</h1>
        <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "Bekor qilish" : "+ Mahsulot qo'shish"}</Btn>
      </div>
      {showForm && (
        <Card style={{ marginBottom: 20, background: "#F0F7FF", border: `1.5px solid ${C.primary}44`, maxWidth: 500 }}>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 16, fontSize: 15 }}>Yangi mahsulot</h3>
          <input style={inp} placeholder="Mahsulot nomi *" value={name} onChange={e => setName(e.target.value)} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input style={{ ...inp, marginBottom: 0 }} placeholder="📦 Ombor narxi (xarid)" type="number" value={costPrice} onChange={e => setCostPrice(e.target.value)} />
            <input style={{ ...inp, marginBottom: 0 }} placeholder="🏪 Do'kon narxi *" type="number" value={shopPrice} onChange={e => setShopPrice(e.target.value)} />
            <select style={{ ...inp, marginBottom: 0 }} value={unit} onChange={e => setUnit(e.target.value)}>
              {["dona","blok","kg"].map(u => <option key={u}>{u}</option>)}
            </select>
            <input style={{ ...inp, marginBottom: 0 }} placeholder="Min qoldiq" type="number" value={minStock} onChange={e => setMinStock(e.target.value)} />
          </div>
          {costPrice && shopPrice && (
            <div style={{ background: profit >= 0 ? C.greenBg : C.redBg, borderRadius: 10, padding: "10px 14px", marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: profit >= 0 ? C.green : C.red, fontWeight: 700, fontSize: 13 }}>💰 Foyda:</span>
              <span style={{ color: profit >= 0 ? C.green : C.red, fontWeight: 900, fontSize: 15 }}>+{fmt(profit)} so'm ({profitPct}%)</span>
            </div>
          )}
          <ProductImagePicker value={imgData} onChange={(d) => { setImgData(d); setImgPreview(d); }} />
          <Btn onClick={save} disabled={!name || !shopPrice || !imgData} full>✅ Saqlash</Btn>
        </Card>
      )}
      {!products.length && !showForm && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 12 }}>📦</div><p>Hali mahsulot qo'shilmagan</p></div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14 }}>
        {products.map(p => (
          <Card key={p._key}>
            <div style={{ width: "100%", height: 140, borderRadius: 10, overflow: "hidden", background: "#F1F5F9", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {p.img ? <img src={p.img} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 48 }}>💧</span>}
            </div>
            <div style={{ margin: "-6px 0 8px" }}><ProductImageEditButton path={`products/${p._key}`} img={p.img} name={p.name} /></div>
            <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: "0 0 6px" }}>{p.name}</p>
            <div style={{ marginBottom: 6 }}>
              {p.costPrice > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub, fontSize: 12 }}>📦 Ombor narxi:</span>
                <span style={{ color: C.textSub, fontWeight: 700, fontSize: 12 }}>{fmt(p.costPrice)} so'm</span>
              </div>}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub, fontSize: 12 }}>🏪 Do'kon narxi:</span>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{fmt(p.price)} so'm/{p.unit==="quti"?"blok":p.unit}</span>
              </div>
              {p.costPrice > 0 && p.price > 0 && <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, paddingTop: 4, borderTop: `1px dashed ${C.border}` }}>
                <span style={{ color: C.textSub, fontSize: 12 }}>💰 Foyda:</span>
                <span style={{ color: C.green, fontWeight: 800, fontSize: 12 }}>+{fmt(p.price - p.costPrice)} so'm ({p.costPrice ? ((p.price-p.costPrice)/p.costPrice*100).toFixed(0) : 0}%)</span>
              </div>}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: C.textSub, fontSize: 12 }}>Qoldiq:</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button onClick={() => updateStock(p._key, -1)} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${C.border}`, background: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 800 }}>−</button>
                <span style={{ fontWeight: 800, fontSize: 14, color: p.minStock && (p.stock || 0) <= p.minStock ? C.red : C.green }}>{p.stock || 0}</span>
                <button onClick={() => updateStock(p._key, 1)} style={{ width: 22, height: 22, borderRadius: 6, border: "none", background: C.primary, color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 800 }}>+</button>
              </div>
            </div>
            {p.minStock > 0 && (p.stock || 0) <= p.minStock && (
              <div style={{ background: C.redBg, borderRadius: 6, padding: "4px 8px", marginBottom: 6 }}>
                <p style={{ color: C.red, fontSize: 11, fontWeight: 700, margin: 0 }}>⚠️ Kam qoldi! Min: {p.minStock} {p.unit}</p>
              </div>
            )}
            <div style={{ display:"flex", gap:6 }}>
              <Btn small ghost color={C.blue} onClick={() => setHistoryModal(p)} full>📊 Tarix</Btn>
              <Btn small ghost color={C.red} onClick={() => del(p._key)} full>🗑</Btn>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── BUYURTMA BERISH ──────────────────────────────────────────────────
function CreateOrderPage({ user, products, setActive, clients, skladProds = [] }) {
  const [searchQ, setSearchQ] = useState("");
  const [zoomImg, setZoomImg] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [selClient, setSelClient] = useState(null);
  const [customer, setCustomer] = useState("");
  const [address, setAddress] = useState("");
  const [cart, setCart] = useState({});
  const [done, setDone] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [paid, setPaid] = useState("");

  const searchResults = searchQ.length > 0
    ? clients.filter(c => c.name?.toLowerCase().includes(searchQ.toLowerCase()) || c.phone?.includes(searchQ)).slice(0, 8)
    : [];

  const selectClient = (c) => {
    setSelClient(c); setCustomer(c.name); setCustomerPhone(c.phone || "");
    setAddress(c.address || ""); setSearchQ(c.name); setShowResults(false); setCart({});
  };

  const clearClient = () => {
    setSelClient(null); setCustomer(""); setCustomerPhone(""); setAddress(""); setSearchQ(""); setCart({});
  };

  const getPrice = (p) => {
    if (selClient?.customPrices?.[p._key]) return selClient.customPrices[p._key];
    return p.price || 0;
  };

  // Do'kon mahsulotlari — clients state dan real-time
  const liveClient = selClient ? clients.find(c => c._key === selClient._key) || selClient : null;
  const shopProducts = liveClient?.products
    ? Object.entries(liveClient.products).map(([k,v])=>({...v,_key:k}))
    : [];
  // Barcha do'kon mahsulotlari
  const allClientsProds = clients.flatMap(c => c.products ? Object.entries(c.products).map(([k,v])=>({...v,_key:k,clientKey:c._key})) : []);
  const displayProductsBase = liveClient 
    ? (shopProducts.length > 0 ? shopProducts : products)
    : (products.length > 0 ? products : allClientsProds);
  // Skladda bor (narxi bilan), lekin ro'yxatda yo'q mahsulotlar ham chiqsin
  const baseNames = new Set(displayProductsBase.map(p => (p.name || "").trim().toLowerCase()));
  const skladExtra = (skladProds || []).filter(s => s.name && Number(s.price) > 0 && !baseNames.has((s.name || "").trim().toLowerCase())).map(s => ({ ...s, _key: "s_" + s._key, _fromSklad: true }));
  const displayProductsRaw = displayProductsBase.concat(skladExtra);
  // Tuzatish: bir xil mahsulot bir necha marta chiqmasin (do'konlar bo'yicha yig'ilganda yoki aynan takrorlangan yozuvlar)
  const displayProducts = (() => {
    const seen = new Set();
    const mergedAcrossShops = !liveClient && products.length === 0;
    return displayProductsRaw.filter(p => {
      const nm = (p.name || "").trim().toLowerCase();
      if (!nm) return true;
      const key = nm + "|" + (p.unit || "") + (mergedAcrossShops ? "" : "|" + (p.price || 0));
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(p => {
      if (p.img) return p;
      const nm = (p.name || "").trim().toLowerCase();
      const hit = (skladProds || []).find(x => x.img && (x.name || "").trim().toLowerCase() === nm) || (products || []).find(x => x.img && (x.name || "").trim().toLowerCase() === nm);
      return hit ? { ...p, img: hit.img } : p;
    });
  })();

  const addQty = (id, delta) => setCart(prev => {
    const q = Math.max(0, (prev[id] || 0) + delta);
    if (q === 0) { const n = { ...prev }; delete n[id]; return n; }
    return { ...prev, [id]: q };
  });

  const cartItems = Object.keys(cart)
    .filter(k => cart[k] > 0)
    .map(k => {
      const p = displayProducts.find(x => x._key === k);
      if (!p) return null;
      return { ...p, qty: cart[k], unitPrice: getPrice(p) };
    })
    .filter(Boolean);
  const total = cartItems.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const paidAmt = parseFloat(paid) || 0;
  const nasiya = Math.max(0, total - paidAmt);
  const existingClient = selClient || clients.find(c => c.name?.toLowerCase() === customer.toLowerCase());
  const oldDebt = existingClient ? (existingClient.debt || 0) : 0;

  const [orderSettings, setOrderSettings] = useState({ ballPercent: 2 });
  useEffect(() => {
    onValue(ref(db, "settings"), snap => { if(snap.val()) setOrderSettings(s=>({...s,...snap.val()})); });
  }, []);

  const submit = async () => {
    if (!customer || cartItems.length === 0) return;
    const newOrder = {
      id: "BUY-" + String(Date.now()).slice(-6),
      customer, customerPhone, address, agent: user.name, agentId: user.id || user._key,
      total, paid: paidAmt, nasiya, oldDebt: oldDebt || 0,
      status: "pending", date: new Date().toISOString().split("T")[0],
      createdAt: Date.now(),
      items: cartItems.reduce((s, i) => s + i.qty, 0),
      clientKey: selClient?._key || existingClient?._key || null,
      cartItems: cartItems.map(i => {
        let cp = parseFloat(i.costPrice) || 0;
        if (cp <= 0) {
          for (const c of clients) {
            if (!c.products) continue;
            const found = Object.values(c.products).find(p => (p.name||"").toLowerCase() === (i.name||"").toLowerCase());
            if (found && parseFloat(found.costPrice) > 0) { cp = parseFloat(found.costPrice); break; }
          }
        }
        return { name: i.name, qty: i.qty, price: i.unitPrice, unit: i.unit, weight: i.weight||0, totalWeight: (i.qty*(i.weight||0)), costPrice: cp };
      }),
      approved: false, invoicePrinted: false,
    };
    await push(ref(db, "orders"), newOrder);

    // Ball hisoblash — sozlamalardan foiz
    const ballPercent = orderSettings.ballPercent || 2;
    const earnedBalls = Math.round(total * ballPercent / 100);

    // CRM yangilash — nasiya va ball
    if (existingClient) {
      const updateData = {};
      if (nasiya > 0) updateData.debt = (oldDebt || 0) + nasiya;
      if (earnedBalls > 0) updateData.balls = (existingClient.balls || 0) + earnedBalls;
      if (Object.keys(updateData).length > 0) update(ref(db, `clients/${existingClient._key}`), updateData);
    } else {
      // Yangi mijoz — to'liq to'lasa ham CRM ga qo'shish
      push(ref(db, "clients"), {
        name: customer, phone: customerPhone, address, note: "",
        debt: nasiya || 0, balls: earnedBalls || 0,
        createdAt: new Date().toISOString().split("T")[0]
      });
    }

    // Qoldiq yangilash
    for (const item of cartItems) {
      if (selClient && shopProducts.length > 0) {
        const p = shopProducts.find(x => x._key === item._key);
        if (p) update(ref(db, `clients/${selClient._key}/products/${item._key}`), { stock: Math.max(0, (p.stock||0) - item.qty) });
      } else {
        const p = products.find(x => x._key === item._key);
        if (p) update(ref(db, `products/${item._key}`), { stock: Math.max(0, (p.stock||0) - item.qty) });
      }
      // Sklad qoldig'ini ham kamaytirish
      const skladSnap = await get(ref(db, "sklad"));
      const skladData = skladSnap.val() || {};
      for (const [sk, sv] of Object.entries(skladData)) {
        if ((sv.name||"").trim().toLowerCase() === (item.name||"").trim().toLowerCase()) {
          const curStock = sv.stock || sv.qty || 0;
          await update(ref(db, `sklad/${sk}`), { stock: Math.max(0, curStock - item.qty), qty: Math.max(0, curStock - item.qty) });
          // Chiqim logi
          await push(ref(db, "sklad_log"), { type:"chiqim", name:item.name, qty:item.qty, unit:item.unit||"blok", time:Date.now(), date:new Date().toISOString().split("T")[0], by:"Buyurtma", oldStock:curStock, newStock:Math.max(0,curStock-item.qty) });
          break;
        }
      }
    }
    setDone(true);
  };

  // products bo'sh bo'lsa ham do'kon qidiruv ko'rinsin

  if (done) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, textAlign: "center" }}>
      <div style={{ fontSize: 72, marginBottom: 16 }}>🎉</div>
      <h2 style={{ color: C.text, fontWeight: 900, fontSize: 22, margin: "0 0 8px" }}>Buyurtma yuborildi!</h2>
      <p style={{ color: C.textSub, fontSize: 14, margin: "0 0 4px" }}>Mijoz: <strong>{customer}</strong></p>
      <p style={{ color: C.textSub, fontSize: 14, margin: "0 0 4px" }}>Jami: <strong>{fmt(total)} so'm</strong></p>
      <p style={{ color: C.green, fontSize: 14, margin: "0 0 4px" }}>To'landi: <strong>{fmt(paidAmt)} so'm</strong></p>
      {nasiya > 0 && <p style={{ color: C.red, fontSize: 14, margin: "0 0 4px" }}>Nasiya: <strong>{fmt(nasiya)} so'm</strong></p>}
      {Math.round(total * (orderSettings.ballPercent||2) / 100) > 0 && <p style={{ color: C.yellow, fontSize: 14, margin: "0 0 4px" }}>🏆 Ball: <strong>+{Math.round(total * (orderSettings.ballPercent||2) / 100)} ball</strong> qo'shildi</p>}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <Btn onClick={() => { setDone(false); setCart({}); setCustomer(""); setAddress(""); setPaid(""); setCustomerPhone(""); setSelClient(null); setSearchQ(""); }}>Yangi buyurtma</Btn>
        <Btn ghost onClick={() => setActive("orders")}>Buyurtmalarim</Btn>
      </div>
    </div>
  );

  const inp = { width: "100%", padding: "12px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 };

  return (
    <div style={{ paddingBottom: 80 }}>
      {zoomImg && <ImageModal src={zoomImg.src} name={zoomImg.name} onClose={() => setZoomImg(null)} />}
      <h1 style={{ fontSize: 20, fontWeight: 900, color: C.text, margin: "0 0 16px" }}>Yangi Buyurtma 💧</h1>

      <Card style={{ marginBottom: 14 }}>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 12, fontSize: 14 }}>🔍 Do'kon qidirish</h3>
        {selClient ? (
          <div style={{ background: "#EFF6FF", border: `2px solid ${C.primary}`, borderRadius: 10, padding: "12px 14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ color: C.text, fontWeight: 800, fontSize: 15, margin: "0 0 3px" }}>{selClient.name}</p>
                <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>📞 {selClient.phone} · 📍 {selClient.address}</p>
                {selClient.debt > 0 && <p style={{ color: C.red, fontSize: 12, fontWeight: 700, margin: "4px 0 0" }}>⚠️ Qarzi: {fmt(selClient.debt)} so'm</p>}
                {selClient.customPrices && <p style={{ color: C.green, fontSize: 11, fontWeight: 700, margin: "3px 0 0" }}>✅ Maxsus narxlar faol</p>}
              </div>
              <button onClick={clearClient} style={{ background: C.redBg, color: C.red, border: "none", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontWeight: 700 }}>✕</button>
            </div>
          </div>
        ) : (
          <div style={{ position: "relative" }}>
            <input value={searchQ} onChange={e => { setSearchQ(e.target.value); setShowResults(true); }} onFocus={() => setShowResults(true)}
              placeholder="🏪 Do'kon nomini yozing..." style={{ ...inp, marginBottom: 0, border: `2px solid ${C.primary}` }} />
            {showResults && searchResults.length > 0 && (
              <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 10, zIndex: 200, maxHeight: 220, overflowY: "auto", boxShadow: "0 8px 24px rgba(0,0,0,0.12)", marginTop: 4 }}>
                {searchResults.map(c => (
                  <div key={c._key} onClick={() => selectClient(c)}
                    style={{ padding: "10px 14px", cursor: "pointer", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#F0F7FF"}
                    onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                    <div>
                      <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: "0 0 2px" }}>{c.name}</p>
                      <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{c.phone} · {c.address}</p>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 8 }}>
                      {c.debt > 0 && <p style={{ color: C.red, fontSize: 11, fontWeight: 700, margin: 0 }}>⚠️ {fmt(c.debt)}</p>}
                      {c.customPrices && <p style={{ color: C.green, fontSize: 10, fontWeight: 700, margin: 0 }}>✅ Maxsus</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {showResults && searchQ && searchResults.length === 0 && (
              <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 10, zIndex: 200, padding: "12px 14px", marginTop: 4, color: C.textMuted, fontSize: 13 }}>Topilmadi — qo'lda kiriting</div>
            )}
          </div>
        )}
        {!selClient && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px dashed ${C.border}` }}>
            <p style={{ color: C.textMuted, fontSize: 11, marginBottom: 8 }}>Yoki qo'lda kiriting:</p>
            <input style={inp} placeholder="Mijoz nomi *" value={customer} onChange={e => setCustomer(e.target.value)} />
            {oldDebt > 0 && customer && <div style={{ background: C.redBg, borderRadius: 8, padding: "8px 12px", marginBottom: 12 }}><p style={{ color: C.red, fontSize: 13, fontWeight: 700, margin: 0 }}>⚠️ Eski qarz: {fmt(oldDebt)} so'm</p></div>}
            <input style={inp} placeholder="📞 Telefon" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} />
            <input style={{ ...inp, marginBottom: 0 }} placeholder="📍 Manzil" value={address} onChange={e => setAddress(e.target.value)} />
          </div>
        )}
      </Card>

      <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 10, fontSize: 14 }}>
        Mahsulotlar {selClient?.customPrices && <span style={{ color: C.green, fontSize: 12, fontWeight: 600 }}>✅ Maxsus narxlar</span>}
      </h3>
      {selClient && shopProducts.length === 0 && <div style={{ background:"#FEF9C3", borderRadius:8, padding:"8px 12px", marginBottom:10, fontSize:12, color:"#92400e" }}>⚠️ Bu do'konda mahsulot yo'q. Hamkorlar → do'kon → Mahsulotlar tabidan qo'shing.</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))", gap: 10, marginBottom: 14 }}>
        {displayProducts.map(p => {
          // Skladdan qoldiqni tekshirish
          const skladProd = (typeof skladProds !== "undefined" ? skladProds : []).find(s => (s.name||"").trim().toLowerCase() === (p.name||"").trim().toLowerCase());
          const stockLeft = skladProd ? (skladProd.stock||skladProd.qty||0) : (p.stock||0);
          const isOutOfStock = stockLeft <= 0;
          return (
          <Card key={p._key} style={{ padding: "10px", opacity: isOutOfStock ? 0.6 : 1, position:"relative" }}>
            {isOutOfStock && <div style={{ position:"absolute", top:8, right:8, background:C.red, color:"#fff", borderRadius:6, padding:"2px 8px", fontSize:10, fontWeight:700, zIndex:1 }}>Tugagan</div>}
            <div onClick={() => p.img && setZoomImg({src: p.img, name: p.name})} style={{ width: "100%", height: 90, borderRadius: 8, overflow: "hidden", background: "#F1F5F9", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: p.img ? "zoom-in" : "default", position: "relative" }}>
              {p.img ? <img src={p.img} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 32 }}>💧</span>}
              {p.img && <div style={{ position: "absolute", bottom: 4, right: 4, background: "rgba(0,0,0,0.5)", borderRadius: 4, padding: "1px 5px", fontSize: 10, color: "#fff" }}>🔍</div>}
            </div>
            <p style={{ color: C.text, fontWeight: 700, fontSize: 13, margin: "0 0 2px" }}>{p.name}</p>
            <p style={{ color: selClient?.customPrices?.[p._key] ? C.green : C.primary, fontWeight: 800, fontSize: 12, margin: "0 0 2px" }}>
              {fmt(getPrice(p))} so'm/{p.unit==="quti"?"blok":p.unit}{selClient?.customPrices?.[p._key] ? " ✅" : ""}
            </p>
            <p style={{ color: isOutOfStock ? C.red : C.textMuted, fontSize: 10, margin: "0 0 6px", fontWeight: isOutOfStock ? 700 : 400 }}>Qoldiq: {stockLeft} {p.unit==="quti"?"blok":p.unit||"blok"}</p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <button onClick={() => !isOutOfStock && addQty(p._key, -1)} style={{ width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${C.border}`, background: "#fff", cursor: isOutOfStock ? "not-allowed" : "pointer", fontWeight: 800, fontSize: 16 }}>−</button>
              <span style={{ fontWeight: 900, fontSize: 17, color: cart[p._key] ? C.primary : C.textMuted }}>{cart[p._key] || 0}</span>
              <button onClick={() => !isOutOfStock && addQty(p._key, 1)} style={{ width: 30, height: 30, borderRadius: 8, border: "none", background: isOutOfStock ? "#ccc" : C.primary, color: "#fff", cursor: isOutOfStock ? "not-allowed" : "pointer", fontWeight: 800, fontSize: 16 }}>+</button>
            </div>
            {cart[p._key] > 0 && (
              <div style={{ marginTop: 6, background: "#EFF6FF", borderRadius: 7, padding: "6px 8px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:2 }}>
                  <span style={{ color:C.textSub, fontSize:10, fontWeight:700, textTransform:"uppercase" }}>Miqdor</span>
                  <span style={{ color:C.primary, fontSize:13, fontWeight:900 }}>{cart[p._key]} {p.unit==="quti"?"blok":p.unit}</span>
                </div>
                {p.weight > 0 && <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:2 }}>
                  <span style={{ color:C.textSub, fontSize:10, fontWeight:700, textTransform:"uppercase" }}>Jami vazn</span>
                  <span style={{ color:C.orange, fontSize:13, fontWeight:900 }}>{(cart[p._key] * p.weight).toFixed(1)} kg</span>
                </div>}
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ color:C.textSub, fontSize:10, fontWeight:700, textTransform:"uppercase" }}>Jami</span>
                  <span style={{ color:C.green, fontSize:13, fontWeight:900 }}>{fmt(cart[p._key] * getPrice(p))} so'm</span>
                </div>
              </div>
            )}
          </Card>
          );
        })}
      </div>

      {(cartItems.length > 0 || Object.keys(cart).length > 0) && (
        <Card style={{ marginBottom: 14 }}>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 12, fontSize: 14 }}>Savat 🛒</h3>
          {cartItems.map(item => (
            <div key={item._key} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
              <div>
                <p style={{ color: C.text, fontSize: 14, fontWeight: 600, margin: "0 0 2px" }}>{item.name}</p>
                <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{item.qty} × {fmt(item.unitPrice)}</p>
              </div>
              <span style={{ color: C.primary, fontWeight: 700, fontSize: 14 }}>{fmt(item.qty * item.unitPrice)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", background: "#EFF6FF", borderRadius: 10, margin: "12px 0" }}>
            <span style={{ color: C.text, fontWeight: 800, fontSize: 15 }}>JAMI:</span>
            <span style={{ color: C.primary, fontWeight: 900, fontSize: 20 }}>{fmt(total)} so'm</span>
          </div>
          <label style={{ color: C.textSub, fontSize: 12, fontWeight: 700, display: "block", marginBottom: 6 }}>TO'LANDI (so'm)</label>
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <button onClick={()=>setPaid(String(total))} style={{ flex:1, padding:"10px", borderRadius:10, border:`1.5px solid ${C.green}`, background:C.greenBg, color:C.green, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"inherit" }}>💵 Naqd to'laydi</button>
            <button onClick={()=>setPaid("0")} style={{ flex:1, padding:"10px", borderRadius:10, border:`1.5px solid ${C.red}`, background:C.redBg, color:C.red, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"inherit" }}>📝 Qarz qoladi</button>
          </div>
          <input type="number" placeholder="0" value={paid} onChange={e => setPaid(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `1.5px solid ${C.green}`, fontSize: 15, outline: "none", color: C.text, background: "#F0FFF4", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10 }} />
          {paidAmt > 0 && nasiya > 0 && (
            <div style={{ background: C.redBg, borderRadius: 8, padding: "10px 12px", marginBottom: 10 }}>
              <p style={{ color: C.red, fontSize: 14, fontWeight: 700, margin: 0 }}>📌 Nasiya: {fmt(nasiya)} so'm (CRM ga qo'shiladi)</p>
              {oldDebt > 0 && <p style={{ color: C.red, fontSize: 12, margin: "3px 0 0" }}>Jami qarz: {fmt(oldDebt + nasiya)} so'm</p>}
            </div>
          )}
          {paidAmt >= total && total > 0 && <div style={{ background: C.greenBg, borderRadius: 8, padding: "10px 12px", marginBottom: 10 }}><p style={{ color: C.green, fontSize: 14, fontWeight: 700, margin: 0 }}>✅ To'liq to'landi</p></div>}
          <Btn full onClick={submit} disabled={!customer || cartItems.length === 0}>✅ Buyurtma berish</Btn>
        </Card>
      )}
      {!customer && (
        <div style={{ background:"#FEF9C3", borderRadius:10, padding:"12px 14px", textAlign:"center", color:"#92400e", fontSize:13, fontWeight:600 }}>⚠️ Avval do'kon tanlang</div>
      )}
    </div>
  );
}

// ─── BUYURTMALAR ──────────────────────────────────────────────────────
function OrdersPage({ user, orders, onApprove, onDelete, onDeliver, clients, debts }) {
  const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  // debts prop sifatida keladi
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [addDebtModal, setAddDebtModal] = useState(null);
  const [addDebtAmount, setAddDebtAmount] = useState("");

  const saveAddDebt = async () => {
    if (!addDebtModal || !addDebtAmount) return;
    const amt = parseFloat(addDebtAmount);
    if (isNaN(amt) || amt <= 0) return;
    // Buyurtmadagi nasiyani oshirish
    const newNasiya = (addDebtModal.nasiya||0) + amt;
    await update(ref(db, `orders/${addDebtModal._key}`), { nasiya: newNasiya });
    // CRM da ham oshirish
    if (clients) {
      const client = clients.find(c => c.name === addDebtModal.customer);
      if (client) await update(ref(db, `clients/${client._key}`), { debt: (client.debt||0) + amt });
    }
    setAddDebtModal(null); setAddDebtAmount("");
  };
  const [debtModal, setDebtModal] = useState(false);
  const [debtClient, setDebtClient] = useState(null);
  const [debtSearch, setDebtSearch] = useState("");
  const [debtAmount, setDebtAmount] = useState("");
  const [debtNote, setDebtNote] = useState("");
  const [debtDone, setDebtDone] = useState(false);

  const debtResults = debtSearch.length > 1
    ? (clients||[]).filter(c => c.name?.toLowerCase().includes(debtSearch.toLowerCase())).slice(0,6)
    : [];

  const [debtSettings, setDebtSettings] = useState({ companyName:"MSMUZ", phone:"", address:"", footer:"Xarid uchun rahmat!" });
  useEffect(() => {
    onValue(ref(db, "settings"), snap => { if(snap.val()) setDebtSettings(s=>({...s,...snap.val()})); });
  }, []);

  const printDebtCheck = (amt) => { /* Qarz cheki olib tashlandi */ };

  const saveDebt = async () => {
    if (!debtClient || !debtAmount) return;
    const amt = parseFloat(debtAmount);
    if (isNaN(amt) || amt <= 0) return;
    await update(ref(db, `clients/${debtClient._key}`), { debt: (debtClient.debt||0) + amt });
    // Debts kolleksiyasiga yozish — buyurtmalar sahifasida ko'rinsin
    await push(ref(db, "debts"), {
      id: "QARZ-" + String(Date.now()).slice(-6),
      customer: debtClient.name,
      customerPhone: debtClient.phone||"",
      amount: amt,
      note: debtNote||"",
      agent: user.name,
      agentId: user.id || user._key,
      date: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
      type: "debt"
    });
    setDebtDone(true);
    setTimeout(() => {
      setDebtDone(false); setDebtModal(false);
      setDebtClient(null); setDebtSearch(""); setDebtAmount(""); setDebtNote("");
    }, 1500);
  };

  const payNasiya = async () => {
    if (!payModal || !payAmount) return;
    const o = payModal;
    const amt = parseFloat(payAmount);
    if (isNaN(amt) || amt <= 0) return;
    const newNasiya = Math.max(0, (o.nasiya||0) - amt);
    const newPaid = (o.paid||0) + amt;
    await update(ref(db, `orders/${o._key}`), { nasiya: newNasiya, paid: newPaid });
    // CRM da ham kamaytirish
    if (clients) {
      const client = clients.find(c => c.name === o.customer);
      if (client) await update(ref(db, `clients/${client._key}`), { debt: Math.max(0, (client.debt||0) - amt) });
    }
    setPayModal(null); setPayAmount("");
  };
  const isAgent = user.role === "sales_agent";
  const isAdmin = user.role === "admin" || user.role === "super_admin";
  const base = isAgent ? orders.filter(o => o.agentId === user.id || o.agentId === user._key || o.agent === user.name) : orders;
  const filtered = base.filter(o => (filter === "all" || o.status === filter) && ((o.customer||"").toLowerCase().includes(search.toLowerCase()) || (o.id||"").toLowerCase().includes(search.toLowerCase())));
  // Agentlar ro'yxati
  const agentList = [...new Set(orders.map(o => o.agent).filter(Boolean))];

  // Agent filter
  const agentFiltered = agentFilter === "all" ? filtered : filtered.filter(o => o.agent === agentFilter);

  const sorted = [...agentFiltered].sort((a, b) => {
    if (a.status === "pending" && b.status !== "pending") return -1;
    if (b.status === "pending" && a.status !== "pending") return 1;
    return (b.date||"").localeCompare(a.date||"");
  });

  return (
    <div>
      {payModal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
          onClick={()=>setPayModal(null)}>
          <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:24, width:"100%", maxWidth:380 }}>
            <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:"0 0 4px" }}>💰 Nasiya to'lash</h3>
            <p style={{ color:C.textSub, fontSize:13, margin:"0 0 16px" }}>{payModal.customer}</p>
            <div style={{ background:C.redBg, borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
              <p style={{ color:C.red, fontWeight:900, fontSize:15, margin:0 }}>Qarz: {fmt(payModal.nasiya)} so'm</p>
            </div>
            <input type="number" placeholder="To'lov summasi" value={payAmount} onChange={e=>setPayAmount(e.target.value)}
              style={{ width:"100%", padding:"12px 14px", borderRadius:10, border:`2px solid ${C.green}`, fontSize:15, outline:"none", color:C.text, background:"#F0FFF4", fontFamily:"inherit", boxSizing:"border-box", marginBottom:12 }} />
            {payAmount && parseFloat(payAmount) > 0 && (
              <div style={{ background:C.greenBg, borderRadius:8, padding:"8px 12px", marginBottom:12 }}>
                <p style={{ color:C.green, fontSize:13, fontWeight:700, margin:0 }}>
                  Qoldiq qarz: {fmt(Math.max(0, (payModal.nasiya||0) - parseFloat(payAmount)))} so'm
                </p>
              </div>
            )}
            <div style={{ display:"flex", gap:8 }}>
              <Btn full ghost onClick={()=>setPayModal(null)}>Bekor</Btn>
              <Btn full color={C.green} onClick={payNasiya} disabled={!payAmount}>✅ To'lash</Btn>
            </div>
          </div>
        </div>
      )}
      {/* Qarz qo'shish modal */}
      {debtModal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
          onClick={()=>setDebtModal(false)}>
          <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:24, width:"100%", maxWidth:400 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>📌 Qarz yozish</h3>
              <button onClick={()=>setDebtModal(false)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
            </div>
            {debtDone ? (
              <div style={{ textAlign:"center", padding:20 }}>
                <div style={{ fontSize:48 }}>✅</div>
                <p style={{ color:C.green, fontWeight:700, fontSize:15, margin:"8px 0 0" }}>Qarz yozildi!</p>
              </div>
            ) : (
              <>
                <label style={{ color:C.textSub, fontSize:11, fontWeight:700, display:"block", marginBottom:6, textTransform:"uppercase" }}>Do'kon qidirish</label>
                {debtClient ? (
                  <div style={{ background:"#EFF6FF", border:`2px solid ${C.primary}`, borderRadius:10, padding:"10px 14px", marginBottom:12, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div>
                      <p style={{ color:C.text, fontWeight:800, fontSize:14, margin:"0 0 2px" }}>{debtClient.name}</p>
                      <p style={{ color:C.textSub, fontSize:12, margin:0 }}>Mavjud qarz: {fmt(debtClient.debt||0)} so'm</p>
                    </div>
                    <button onClick={()=>{setDebtClient(null);setDebtSearch("");}} style={{ background:C.redBg, color:C.red, border:"none", borderRadius:6, padding:"4px 8px", cursor:"pointer", fontWeight:700 }}>✕</button>
                  </div>
                ) : (
                  <div style={{ position:"relative", marginBottom:12 }}>
                    <input value={debtSearch} onChange={e=>setDebtSearch(e.target.value)} placeholder="Do'kon nomini yozing..."
                      style={{ width:"100%", padding:"10px 12px", borderRadius:8, border:`2px solid ${C.primary}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box" }} />
                    {debtResults.length > 0 && (
                      <div style={{ position:"absolute", top:"100%", left:0, right:0, background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:8, zIndex:200, maxHeight:180, overflowY:"auto", boxShadow:"0 4px 12px rgba(0,0,0,0.1)", marginTop:4 }}>
                        {debtResults.map(c=>(
                          <div key={c._key} onClick={()=>{setDebtClient(c);setDebtSearch(c.name);}}
                            style={{ padding:"10px 14px", cursor:"pointer", borderBottom:`1px solid ${C.border}` }}
                            onMouseEnter={e=>e.currentTarget.style.background="#F0F7FF"}
                            onMouseLeave={e=>e.currentTarget.style.background="#fff"}>
                            <p style={{ color:C.text, fontWeight:700, fontSize:13, margin:0 }}>{c.name}</p>
                            {(c.debt||0)>0 && <p style={{ color:C.red, fontSize:11, margin:0 }}>Qarz: {fmt(c.debt)} so'm</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <label style={{ color:C.textSub, fontSize:11, fontWeight:700, display:"block", marginBottom:6, textTransform:"uppercase" }}>Qarz summasi</label>
                <input type="number" placeholder="Summa (so'm)" value={debtAmount} onChange={e=>setDebtAmount(e.target.value)}
                  style={{ width:"100%", padding:"12px 14px", borderRadius:10, border:`1.5px solid ${C.border}`, fontSize:15, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:10 }} />
                <input placeholder="Izoh (ixtiyoriy)" value={debtNote} onChange={e=>setDebtNote(e.target.value)}
                  style={{ width:"100%", padding:"10px 14px", borderRadius:10, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:12 }} />
                <div style={{ display:"flex", gap:8 }}>
                  <Btn full ghost onClick={()=>setDebtModal(false)}>Bekor</Btn>
                  <Btn full color={C.red} onClick={saveDebt} disabled={!debtClient||!debtAmount}>📌 Qarz yozish</Btn>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {addDebtModal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
          onClick={()=>setAddDebtModal(null)}>
          <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:24, width:"100%", maxWidth:380 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
              <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>📌 Qarz qo'shish</h3>
              <button onClick={()=>setAddDebtModal(null)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
            </div>
            <div style={{ background:"#FEF9C3", borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
              <p style={{ color:"#92400e", fontWeight:700, fontSize:14, margin:0 }}>{addDebtModal?.customer}</p>
              <p style={{ color:"#92400e", fontSize:12, margin:"3px 0 0" }}>Buyurtma: {fmt(addDebtModal?.total)} so'm</p>
            </div>
            <input type="number" placeholder="Qarz summasi (so'm)" value={addDebtAmount} onChange={e=>setAddDebtAmount(e.target.value)}
              style={{ width:"100%", padding:"12px 14px", borderRadius:10, border:`2px solid ${C.red}`, fontSize:15, outline:"none", color:C.text, background:"#FFF5F5", fontFamily:"inherit", boxSizing:"border-box", marginBottom:12 }} />
            {addDebtAmount && parseFloat(addDebtAmount)>0 && (
              <div style={{ background:C.redBg, borderRadius:8, padding:"8px 12px", marginBottom:12 }}>
                <p style={{ color:C.red, fontSize:13, fontWeight:700, margin:0 }}>
                  Yangi nasiya: {fmt((addDebtModal?.nasiya||0)+parseFloat(addDebtAmount))} so'm
                </p>
              </div>
            )}
            <div style={{ display:"flex", gap:8 }}>
              <Btn full ghost onClick={()=>setAddDebtModal(null)}>Bekor</Btn>
              <Btn full color={C.red} onClick={saveAddDebt} disabled={!addDebtAmount}>📌 Qarz yozish</Btn>
            </div>
          </div>
        </div>
      )}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h1 style={{ fontSize:22, fontWeight:900, color:C.text, margin:0 }}>{isAgent ? "Buyurtmalarim 📋" : "Barcha Buyurtmalar 📋"}</h1>
      </div>
      {isAdmin && agentList.length > 0 && (
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
          <button onClick={()=>setAgentFilter("all")} style={{ padding:"6px 14px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:12, background:agentFilter==="all"?C.primary:"#F1F5F9", color:agentFilter==="all"?"#fff":C.textSub, fontFamily:"inherit" }}>👥 Hammasi</button>
          {agentList.map(a=>(
            <button key={a} onClick={()=>setAgentFilter(a)} style={{ padding:"6px 14px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:12, background:agentFilter===a?C.primary:"#F1F5F9", color:agentFilter===a?"#fff":C.textSub, fontFamily:"inherit" }}>👤 {a.split(" ")[0]}</button>
          ))}
        </div>
      )}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
        <span style={{ color:C.textSub, fontSize:12 }}></span>

      </div>
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input placeholder="🔍 Qidirish..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 160, padding: "9px 12px", borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit" }} />
          {["all", "pending", "processing", "delivered", "cancelled"].map(s => (
            <button key={s} onClick={() => setFilter(s)} style={{ padding: "8px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", border: "none", background: filter === s ? C.primary : "#F1F5F9", color: filter === s ? "#fff" : C.textSub, fontFamily: "inherit" }}>{{ all: "Hammasi", pending: "Kutilmoqda", processing: "Yolda", delivered: "Yetkazildi", cancelled: "Bekor" }[s]}</button>
          ))}
        </div>
      </Card>
      {sorted.map(o => (
        <Card key={o._key} style={{ marginBottom: 10, borderLeft: o.status === "pending" ? `3px solid ${C.yellow}` : `1px solid ${C.border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{o.id}</span>
                <StatusBadge status={o.status} />
                {o.status === "pending" && isAdmin && <span style={{ background: C.yellowBg, color: C.yellow, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6 }}>🆕 Yangi</span>}
              </div>
              {o.customer && <p style={{ color: C.text, fontWeight: 700, fontSize: 15, margin: "0 0 4px" }}>{o.customer}</p>}
              {o.customerPhone && (
                <a href={`tel:${o.customerPhone}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: C.green, fontSize: 13, fontWeight: 700, textDecoration: "none", marginBottom: 4, background: C.greenBg, padding: "4px 10px", borderRadius: 8 }}>
                  📞 {o.customerPhone}
                </a>
              )}
              <p style={{ color: C.textSub, fontSize: 12, margin: "0 0 2px" }}>📍 {o.address}</p>
              {o.location && <a href={o.location} target="_blank" rel="noreferrer" style={{ color: C.primary, fontSize: 12, display: "block", marginBottom: 4 }}>🗺️ Xaritada ko'rish</a>}
              {(o.agent||o.date) && <p style={{ color: C.textSub, fontSize: 12, margin: "0 0 6px" }}>👤 {o.agent||""} · {o.date||""} </p>}
              {o.cartItems && o.cartItems.length > 0 && (
                <div style={{ background: "#F8FAFF", borderRadius: 8, padding: "6px 10px", marginBottom: 4 }}>
                  {(o.cartItems||[]).map((item, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "2px 0" }}>
                      <span style={{ color: C.text, fontWeight: 600 }}>💧 {item.name} × {item.qty} {item.unit}</span>
                      <span style={{ color: C.primary, fontWeight: 700 }}>{fmt(item.qty * item.price)} so'm</span>
                    </div>
                  ))}
                </div>
              )}
              {o.status === "delivered" && <DeliveryProofView order={o} />}
              {(o.nasiya > 0) && (
                <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                  <span style={{ background:C.redBg, color:C.red, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:6 }}>⚠️ Nasiya: {fmt(o.nasiya)} so'm</span>
                  <button onClick={()=>{ setPayModal(o); setPayAmount(""); }} style={{ background:C.green, color:"#fff", border:"none", borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:700, cursor:"pointer" }}>💰 To'lov qilish</button>
                </div>
              )}
            </div>
            <div style={{ textAlign: "right", marginLeft: 12, display: "flex", flexDirection: "column", gap: 6 }}>
              <p style={{ color: C.text, fontWeight: 800, fontSize: 14, margin: 0 }}>{fmt(o.total)} so'm</p>
              {o.paid > 0 && <p style={{ color: C.green, fontSize: 12, fontWeight: 600, margin: 0 }}>To'landi: {fmt(o.paid)}</p>}
              {isAdmin && o.status === "pending" && <Btn small onClick={() => onApprove(o._key)} color={C.green}>✓ Tasdiqlash</Btn>}
              {isAdmin && o.status === "pending" && <Btn small ghost color={C.red} onClick={() => onDelete(o._key)}>🗑 O'chirish</Btn>}
              {isAdmin && o.status === "processing" && (o.agent === user.name || o.agentId === user._key || o.agentId === user.id) && <Btn small onClick={() => onDeliver(o._key)} color={C.green}>✅ Yetkazildi</Btn>}
              {isAdmin && o.status === "delivered" && <Btn small ghost color={C.red} onClick={() => onDelete(o._key)}>🗑 O'chirish</Btn>}
              {(isAgent || isAdmin) && <Btn small ghost color={C.red} onClick={()=>{ setAddDebtModal(o); setAddDebtAmount(""); }}>+ Qarz</Btn>}
            </div>
          </div>
        </Card>
      ))}
      {!sorted.length && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 12 }}>📭</div><p>Buyurtma topilmadi</p></div>}

      {/* Admin uchun qarz yozuvlari */}
      {isAdmin && (() => {
        if (!debts || debts.length === 0) return null;
        const filteredDebts = debts.filter(d =>
          (d.customer||"").toLowerCase().includes(search.toLowerCase()) ||
          (d.agent||"").toLowerCase().includes(search.toLowerCase())
        );
        if (filteredDebts.length === 0) return null;
        return (
          <div style={{ marginTop:20 }}>
            <h3 style={{ color:C.text, fontWeight:800, fontSize:15, margin:"0 0 10px" }}>📌 Qarz yozuvlari</h3>
            {filteredDebts.sort((a,b)=>b.date>a.date?1:-1).slice(0,20).map(d=>(
              <div key={d._key} style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, borderLeft:`3px solid ${C.red}`, padding:"12px 14px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                      <span style={{ color:C.red, fontWeight:800, fontSize:13 }}>{d.id}</span>
                      <span style={{ background:C.redBg, color:C.red, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:6 }}>📌 Qarz</span>
                    </div>
                    <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{d.customer}</p>
                    {d.customerPhone && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📞 {d.customerPhone}</p>}
                    {d.note && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📝 {d.note}</p>}
                    <p style={{ color:C.textSub, fontSize:12, margin:0 }}>👤 {d.agent} · {d.date}</p>
                  </div>
                  <p style={{ color:C.red, fontWeight:900, fontSize:15, margin:0 }}>{fmt(d.amount)} so'm</p>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Ishchi uchun qarz yozuvlari */}
      {isAgent && (() => {
        const myDebts = debts.filter(d => d.agentId === user.id || d.agentId === user._key || d.agent === user.name);
        if (myDebts.length === 0) return null;
        return (
          <div style={{ marginTop:20 }}>
            <h3 style={{ color:C.text, fontWeight:800, fontSize:15, margin:"0 0 10px" }}>📌 Qarz yozuvlari</h3>
            {myDebts.sort((a,b)=>b.date>a.date?1:-1).map(d=>(
              <div key={d._key} style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, borderLeft:`3px solid ${C.red}`, padding:"12px 14px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                      <span style={{ color:C.red, fontWeight:800, fontSize:13 }}>{d.id}</span>
                      <span style={{ background:C.redBg, color:C.red, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:6 }}>📌 Qarz</span>
                    </div>
                    <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{d.customer}</p>
                    {d.customerPhone && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📞 {d.customerPhone}</p>}
                    {d.note && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📝 {d.note}</p>}
                    <p style={{ color:C.textSub, fontSize:12, margin:0 }}>👤 {d.agent} · {d.date}</p>
                  </div>
                  <p style={{ color:C.red, fontWeight:900, fontSize:15, margin:0 }}>{fmt(d.amount)} so'm</p>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Qarz yozuvlari */}
      {(() => {
        const myDebts = isAdmin
          ? debts
          : debts.filter(d => d.agentId === user.id || d.agentId === user._key || d.agent === user.name);
        if (myDebts.length === 0) return null;
        return (
          <div style={{ marginTop:20 }}>
            <h3 style={{ color:C.text, fontWeight:800, fontSize:15, margin:"0 0 10px" }}>📌 Qarz yozuvlari</h3>
            {myDebts.sort((a,b)=>b.date>a.date?1:-1).map(d=>(
              <div key={d._key} style={{ background:C.card, borderRadius:12, border:`1px solid ${C.redBg}`, borderLeft:`3px solid ${C.red}`, padding:"12px 14px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                      <span style={{ color:C.red, fontWeight:800, fontSize:13 }}>{d.id}</span>
                      <span style={{ background:C.redBg, color:C.red, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:6 }}>📌 Qarz</span>
                    </div>
                    <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{d.customer}</p>
                    {d.customerPhone && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📞 {d.customerPhone}</p>}
                    {d.note && <p style={{ color:C.textSub, fontSize:12, margin:"0 0 2px" }}>📝 {d.note}</p>}
                    <p style={{ color:C.textSub, fontSize:12, margin:0 }}>👤 {d.agent} · {d.date}</p>
                  </div>
                  <p style={{ color:C.red, fontWeight:900, fontSize:15, margin:0 }}>{fmt(d.amount)} so'm</p>
                </div>
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}

// ─── CHEK ─────────────────────────────────────────────────────────────
function InvoicePage({ orders, onMarkInvoicePrinted, clients }) {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    onValue(ref(db, "users"), snap => {
      const d = snap.val()||{};
      setUsers(Object.values(d).filter(u=>u.role!=="owner"));
    });
  }, []);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [search, setSearch] = useState("");
  const [showPrint, setShowPrint] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [settings, setSettings] = useState({ companyName: "MSMUZ", phone: "", address: "", footer: "Xarid uchun rahmat!", ballPercent: 2 });

  useEffect(() => {
    onValue(ref(db, "settings"), (snap) => {
      const data = snap.val();
      if (data) setSettings(prev => ({ ...prev, ...data }));
    });
  }, []);
  const [printedKeys, setPrintedKeys] = useState([]);
  const filtered = (orders||[]).filter(o => o.status !== "cancelled" && !o.invoicePrinted && !printedKeys.includes(o._key) && ((o.customer||"").toLowerCase().includes(search.toLowerCase()) || (o.id||"").toLowerCase().includes(search.toLowerCase())));

  const handlePrint = async () => {
    onMarkInvoicePrinted(selectedOrder._key);
    const o = selectedOrder;
    // Do'konning hozirgi qarzini olish
    const clientDebt = (clients||[]).find(c => c.name === o.customer)?.debt || 0;
    const totalNasiya = (o.nasiya||0) + clientDebt;
    console.log('CHEK:', o.id);

    // ESC/POS chek matni — QZ Tray uchun
    const lines = [
      "\x1B\x40",           // Printer reset
      "\x1B\x61\x01",       // Markazlashtirish
      "\x1B\x21\x10",       // Katta shrift
      `${settings.companyName}\n`,
      "\x1B\x21\x00",       // Oddiy shrift
      settings.phone ? `${settings.phone}\n` : "",
      settings.address ? `${settings.address}\n` : "",
      "\x1B\x61\x00",       // Chap
      "--------------------------------\n",
      `Chek: ${o.id}\n`,
      `Sana: ${o.date}\n`,
      `Vaqt: ${new Date().toLocaleTimeString("uz-UZ",{hour:"2-digit",minute:"2-digit"})}\n`,
      "--------------------------------\n",
      `Mijoz: ${o.customer}\n`,
      o.customerPhone ? `Tel: ${o.customerPhone}\n` : "",
      `Manzil: ${o.address||"—"}\n`,
      `Agent: ${o.agent}\n`,
      o.oldDebt > 0 ? `Oldingi qarz: ${new Intl.NumberFormat("uz-UZ").format(o.oldDebt)} so'm\n` : "",
      "--------------------------------\n",
      "MAHSULOT       MIQDOR      NARX\n",
      "--------------------------------\n",
      ...(o.cartItems ? o.cartItems.map(i => `${i.name.slice(0,14).padEnd(14)} ${String(i.qty+" "+(i.unit==="quti"?"blok":i.unit)+(i.weight>0?" ("+((i.qty*(i.weight||0)).toFixed(1))+"kg)":"")).padEnd(14)} ${new Intl.NumberFormat("uz-UZ").format(i.qty*i.price)}\n`) : []),
      "--------------------------------\n",
      "\x1B\x21\x10",       // Katta shrift
      `JAMI: ${new Intl.NumberFormat("uz-UZ").format(o.total)} so'm\n`,
      "\x1B\x21\x00",       // Oddiy shrift
      "",
      "",
      "--------------------------------\n",
      "\x1B\x61\x01",       // Markazlashtirish
      `${settings.footer}\n`,
      `*** ${settings.companyName} ***\n`,
      "\n\n\n",
      "\x1D\x56\x41\x03",   // Qog'oz kesish
    ].join("");

    // QZ Tray mavjudligini tekshirish
    if (typeof window.qz !== "undefined") {
      try {
        await window.qz.websocket.connect();
        const printers = await window.qz.printers.find("XP-80");
        const printer = printers[0] || "XP-80C";
        const config = window.qz.configs.create(printer);
        const data = [{ type: "raw", format: "plain", data: lines }];
        await window.qz.print(config, data);
        return;
      } catch (e) {
        console.log("QZ Tray error, using browser print:", e);
      }
    }

    // Fallback: brauzer orqali
    const itemsHTML = o.cartItems ? o.cartItems.map(i => `<tr><td style="padding:5px 2px;font-size:14px;font-weight:900;color:#000;">${i.name}</td><td style="padding:5px 2px;text-align:center;font-size:14px;font-weight:900;color:#000;">${i.qty} ${i.unit=="quti"?"blok":i.unit}${(i.weight||0)>0?" ("+((i.qty*(i.weight||0)).toFixed(1))+"kg)":""}</td><td style="padding:5px 2px;text-align:right;font-size:14px;font-weight:900;color:#000;">${new Intl.NumberFormat("uz-UZ").format(i.qty * i.price)}</td></tr>`).join("") : "";
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Chek</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;color:#000 !important;background:transparent !important;}
  html,body{
    font-family:'Courier New',Courier,monospace;
    font-size:15px;
    width:80mm;
    color:#000 !important;
    background:#fff !important;
    -webkit-print-color-adjust:exact !important;
    print-color-adjust:exact !important;
    font-weight:900 !important;
  }
  @page{size:80mm auto;margin:2mm 0;}
  @media print{
    .np{display:none!important;}
    *{
      color:#000 !important;
      background:transparent !important;
      font-weight:900 !important;
      -webkit-print-color-adjust:exact !important;
      print-color-adjust:exact !important;
    }
  }
  table{width:100%;border-collapse:collapse;}
  .line{border-top:3px solid #000;margin:6px 0;}
  .row{display:flex;justify-content:space-between;margin:5px 0;font-size:14px;color:#000 !important;font-weight:900 !important;}
  .center{text-align:center;}
  .bold{font-weight:900 !important;}
  span,div,p,td,th{color:#000 !important;font-weight:900 !important;}
</style>
</head><body>
<div class="center" style="margin-bottom:10px;">
  <div style="font-size:20px;font-weight:900;color:#000;letter-spacing:1px;text-transform:uppercase;">${settings.companyName}</div>
  ${settings.phone ? `<div style="font-size:14px;font-weight:900;color:#000;">${settings.phone}</div>` : ""}
  ${settings.address ? `<div style="font-size:13px;font-weight:900;color:#000;">${settings.address}</div>` : ""}
</div>
<div class="line"></div>
<div class="row"><span>Chek:</span><span>#${(o.id||"").slice(-8).toUpperCase()}</span></div>
<div class="row"><span>Sana:</span><span>${o.date}</span></div>
<div class="row"><span>Vaqt:</span><span>${new Date().toLocaleTimeString("uz-UZ",{hour:"2-digit",minute:"2-digit"})}</span></div>
<div class="line"></div>
<div class="row"><span>Mijoz:</span><span>${o.customer}</span></div>
${o.customerPhone ? `<div class="row"><span>Tel:</span><span>${o.customerPhone}</span></div>` : ""}
<div class="row"><span>Manzil:</span><span style="max-width:60%;text-align:right;">${o.address||"—"}</span></div>
<div class="row"><span>Agent:</span><span>${o.agent}</span></div>
${(()=>{ const ag = (clients||[]).find(c=>c.name===o.agent); return ag?.phone?`<div class="row"><span>Agent tel:</span><span>${ag.phone}</span></div>`:""; })()}
<div class="line"></div>
<table>
  <thead>
    <tr>
      <th style="text-align:left;font-size:13px;border-bottom:3px solid #000;padding:5px 2px;font-weight:900;color:#000;">MAHSULOT</th>
      <th style="text-align:center;font-size:13px;border-bottom:3px solid #000;padding:5px 2px;font-weight:900;color:#000;">MIQDOR</th>
      <th style="text-align:right;font-size:13px;border-bottom:3px solid #000;padding:5px 2px;font-weight:900;color:#000;">BLOK NARXI</th>
    </tr>
  </thead>
  <tbody>${itemsHTML}</tbody>
</table>
<div class="line"></div>
<div class="row" style="font-size:16px;font-weight:900;color:#000;"><span>JAMI:</span><span>${new Intl.NumberFormat("uz-UZ").format(o.total)} so'm</span></div>
${totalNasiya>0?'<div class="line"></div><div class="row bold" style="font-size:15px;color:#000;font-weight:900;"><span>*** NASIYA:</span><span>'+new Intl.NumberFormat("uz-UZ").format(totalNasiya)+' so\'m ***</span></div>':""}
<div class="line"></div>
<div class="center" style="margin-top:10px;font-size:13px;font-weight:900;color:#000;">
  <div>${settings.footer||"Xarid uchun rahmat!"}</div>
  <div style="margin-top:4px;">*** ${settings.companyName} ***</div>
</div>
<div class="np" style="margin-top:14px;text-align:center;">
  <button onclick="window.print()" style="background:#22C55E;color:#fff;border:none;padding:10px 24px;border-radius:6px;font-size:14px;font-weight:bold;cursor:pointer;">🖨️ Chop etish</button>
</div>
<script>window.onload=function(){window.print();window.onafterprint=function(){window.close();}};<\/script>
</body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
    else {
      let iframe = document.getElementById("pif");
      if (!iframe) { iframe = document.createElement("iframe"); iframe.id = "pif"; iframe.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:900px;height:700px;border:none;"; document.body.appendChild(iframe); }
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open(); doc.write(html); doc.close();
      setTimeout(() => { iframe.contentWindow.focus(); iframe.contentWindow.print(); }, 600);
    }
  };

  const handlePrintA4 = () => {
    onMarkInvoicePrinted(selectedOrder._key);
    const o = selectedOrder;
    const clientDebt4 = (clients||[]).find(c => c.name === o.customer)?.debt || 0;
    const totalNasiya4 = (o.nasiya||0) + clientDebt4;
    const n = (v) => new Intl.NumberFormat("uz-UZ").format(v || 0);
    const agentUser = users.find(u => (u.name||"").toLowerCase() === (o.agent||"").toLowerCase()) || (clients||[]).find(c => c.name === o.agent);
    const agentPhone = agentUser?.phone || "";
    const rows = (o.cartItems||[]).map(i => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-weight:600;font-size:13px;">${i.name}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:13px;">${i.qty} ${i.unit=="quti"?"blok":i.unit}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-size:13px;">${n(i.price)} so'm</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;font-size:13px;">${n(i.qty*i.price)} so'm</td>
      </tr>`).join("");
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Hisob-faktura</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;color:#000 !important;}
body{font-family:'Segoe UI',Arial,sans-serif;font-size:13px;color:#000;padding:20px 24px;background:#fff;}
@page{size:A4 portrait;margin:8mm;}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
@media print{.np{display:none!important;}*{color:#000 !important;}}
table{width:100%;border-collapse:collapse;}
</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:2px solid #000;margin-bottom:16px;">
  <div style="display:flex;align-items:center;gap:8px;">
    <span style="font-size:20px;">💧</span>
    <span style="font-size:20px;font-weight:900;">${settings.companyName||"MSMUZ"}</span>
  </div>
  <div style="text-align:right;">
    <div style="font-size:16px;font-weight:900;letter-spacing:1px;">HISOB-FAKTURA</div>
    <div style="font-size:12px;margin-top:4px;">№ ${o.id}</div>
    <div style="font-size:12px;">📅 ${o.date} &nbsp; 🕐 ${new Date().toLocaleTimeString("uz-UZ",{hour:"2-digit",minute:"2-digit"})}</div>
  </div>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
  <div style="padding:10px 12px;border:1px solid #ccc;border-radius:6px;">
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;">🏪 MIJOZ</div>
    <div style="font-size:14px;font-weight:700;">${o.customer}</div>
    ${o.customerPhone?`<div style="font-size:12px;margin-top:3px;">📞 ${o.customerPhone}</div>`:""}
    ${o.address?`<div style="font-size:12px;margin-top:2px;">📍 ${o.address}</div>`:""}
  </div>
  <div style="padding:10px 12px;border:1px solid #ccc;border-radius:6px;">
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;">👤 AGENT</div>
    <div style="font-size:14px;font-weight:700;">${o.agent}</div>
    ${agentPhone?`<div style="font-size:12px;margin-top:3px;">📞 ${agentPhone}</div>`:""}
    <div style="font-size:12px;margin-top:2px;">Holat: ${o.status==="delivered"?"✅ Yetkazildi":o.status==="processing"?"🔄 Yo'lda":"⏳ Kutilmoqda"}</div>
  </div>
</div>
<table>
  <thead>
    <tr style="background:#000;">
      <th style="padding:8px 10px;font-size:12px;font-weight:700;text-align:left;color:#fff !important;">MAHSULOT</th>
      <th style="padding:8px 10px;font-size:12px;font-weight:700;text-align:center;color:#fff !important;">MIQDOR</th>
      <th style="padding:8px 10px;font-size:12px;font-weight:700;text-align:right;color:#fff !important;">BLOK NARXI</th>
      <th style="padding:8px 10px;font-size:12px;font-weight:700;text-align:right;color:#fff !important;">JAMI</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
  <tfoot>
    <tr style="border-top:2px solid #000;">
      <td colspan="3" style="padding:10px;text-align:right;font-weight:900;font-size:14px;">JAMI TO'LOV:</td>
      <td style="padding:10px;text-align:right;font-weight:900;font-size:14px;">${n(o.total)} so'm</td>
    </tr>
    ${totalNasiya4>0?`<tr><td colspan="3" style="padding:6px 10px;text-align:right;font-weight:900;">⚠️ NASIYA:</td><td style="padding:6px 10px;text-align:right;font-weight:900;">${n(totalNasiya4)} so'm</td></tr>`:""}
  </tfoot>
</table>
<div style="margin-top:20px;padding-top:10px;border-top:1px solid #000;text-align:center;font-size:12px;">
  <div>${settings.footer||"Xarid uchun rahmat!"}</div>
  <div style="font-weight:900;font-size:14px;margin-top:4px;">💧 ${settings.companyName||"MSMUZ"}</div>
</div>
<div class="np" style="margin-top:12px;text-align:center;">
  <button onclick="window.print()" style="background:#000;color:#fff;border:none;padding:8px 24px;border-radius:6px;font-size:13px;font-weight:bold;cursor:pointer;">🖨️ Chop etish</button>
</div>
<script>window.onload=function(){window.print();window.onafterprint=function(){window.close();}};<\/script>
</body></html>`;
    const w = window.open("","_blank","width=800,height=600");
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
    else {
      let iframe = document.getElementById("pifA4");
      if (!iframe) { iframe = document.createElement("iframe"); iframe.id="pifA4"; iframe.style.cssText="position:fixed;top:-9999px;left:-9999px;width:800px;height:600px;border:none;"; document.body.appendChild(iframe); }
      const doc = iframe.contentDocument||iframe.contentWindow.document;
      doc.open(); doc.write(html); doc.close();
      setTimeout(()=>{ iframe.contentWindow.focus(); iframe.contentWindow.print(); },600);
    }
  };

  const handlePrintMultiple = () => {
    if (selectedOrders.length === 0) return;
    const n = (v) => new Intl.NumberFormat("uz-UZ").format(v || 0);

    const makeReceipt = (o) => {
      const rows = (o.cartItems||[]).map(i =>
        `<tr>
          <td style="padding:2px 3px;font-size:9px;font-weight:600;border-bottom:1px solid #eee;">${i.name}</td>
          <td style="padding:2px 3px;font-size:9px;text-align:center;border-bottom:1px solid #eee;">${i.qty} ${i.unit}</td>
          <td style="padding:2px 3px;font-size:9px;text-align:right;border-bottom:1px solid #eee;">${n(i.price)}</td>
          <td style="padding:2px 3px;font-size:9px;font-weight:700;text-align:right;border-bottom:1px solid #eee;color:#1E6FFF;">${n(i.qty*i.price)}</td>
        </tr>`
      ).join("");
      return `<div class="chek">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1E6FFF;padding-bottom:2mm;margin-bottom:2mm;">
          <div>
            <div style="font-size:11px;font-weight:900;color:#1E6FFF;">💧 ${settings.companyName||"MSMUZ"}</div>
            ${settings.phone?`<div style="font-size:8px;color:#555;">${settings.phone}</div>`:""}
          </div>
          <div style="text-align:right;">
            <div style="font-size:9px;font-weight:900;">HISOB-FAKTURA</div>
            <div style="font-size:8px;color:#555;">№ ${o.id}</div>
            <div style="font-size:8px;color:#555;">${o.date}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5mm;margin-bottom:2mm;">
          <div style="background:#f0f7ff;padding:1.5mm;border-radius:3px;">
            <div style="font-size:7px;font-weight:700;color:#1E6FFF;margin-bottom:1mm;">MIJOZ</div>
            <div style="font-size:9px;font-weight:700;">${o.customer}</div>
            ${o.customerPhone?`<div style="font-size:8px;">${o.customerPhone}</div>`:""}
            ${o.address?`<div style="font-size:8px;">${o.address}</div>`:""}
          </div>
          <div style="background:#f0f7ff;padding:1.5mm;border-radius:3px;">
            <div style="font-size:7px;font-weight:700;color:#1E6FFF;margin-bottom:1mm;">AGENT</div>
            <div style="font-size:9px;font-weight:700;">${o.agent}</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:2mm;">
          <thead><tr style="background:#1E6FFF;color:#fff;">
            <th style="padding:2px 3px;text-align:left;font-size:8px;">MAHSULOT</th>
            <th style="padding:2px 3px;text-align:center;font-size:8px;">MIQDOR</th>
            <th style="padding:2px 3px;text-align:right;font-size:8px;">NARX</th>
            <th style="padding:2px 3px;text-align:right;font-size:8px;">JAMI</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="border-top:1.5px solid #1E6FFF;padding-top:1.5mm;">
          <div style="display:flex;justify-content:space-between;"><span style="font-size:10px;font-weight:900;">JAMI:</span><span style="font-size:11px;font-weight:900;color:#1E6FFF;">${n(o.total)} so'm</span></div>

          ${((o.nasiya||0)+(o.oldDebt||0))>0?`<div style="display:flex;justify-content:space-between;"><span style="font-size:9px;color:#dc2626;font-weight:900;">*** NASIYA:</span><span style="font-size:9px;color:#dc2626;font-weight:900;">${n((o.nasiya||0)+(o.oldDebt||0))} so'm ***</span></div>`:""}
        </div>
        <div style="text-align:center;margin-top:1.5mm;font-size:7px;color:#6b7280;">${settings.footer||"Xarid uchun rahmat!"}</div>
      </div>`;
    };

    const receipts = selectedOrders
      .map(key => (orders||[]).find(x => x && x._key === key))
      .filter(Boolean)
      .map(makeReceipt);

    // 4 tadan guruhlash — har sahifada 4 ta
    const pages = [];
    for (let i = 0; i < receipts.length; i += 4) {
      const chunk = receipts.slice(i, i+4);
      pages.push(`<div class="page">${chunk.join("")}</div>`);
    }

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Cheklar</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box;}
      body{font-family:'Segoe UI',Arial,sans-serif;font-size:9px;}
      @page{size:A4 portrait;margin:4mm;}
      @media print{.np{display:none!important;}.page{page-break-after:always;}}
      .page{width:202mm;display:flex;flex-wrap:wrap;gap:2mm;padding:2mm;}
      .chek{width:96mm;height:195mm;border:1px dashed #aaa;padding:3mm;box-sizing:border-box;overflow:hidden;}
      table{width:100%;border-collapse:collapse;}
    </style></head><body>
    \${pages.join("")}
    <div class="np" style="position:fixed;bottom:16px;right:16px;">
      <button onclick="window.print()" style="background:#1E6FFF;color:#fff;border:none;padding:10px 24px;border-radius:8px;font-size:14px;font-weight:bold;cursor:pointer;">🖨️ Chop etish</button>
    </div>
    <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
    </body></html>`;

    const w = window.open("","_blank");
    if (w) { w.document.write(html); w.document.close(); }
    selectedOrders.forEach(key => onMarkInvoicePrinted(key));
    setSelectedOrders([]);
  };

  if (showPrint && selectedOrder) {
    const o = selectedOrder;
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <Btn ghost onClick={() => { setShowPrint(false); setSelectedOrder(null); }}>← Orqaga</Btn>
          <Btn onClick={() => { handlePrintA4(); setPrintedKeys(k => [...k, selectedOrder._key]); setTimeout(() => { setShowPrint(false); setSelectedOrder(null); }, 400); }} color={C.primary}>🖨️ Chek chiqarish (A4)</Btn>
        </div>
        <div style={{ maxWidth: 340, margin: "0 auto", background: "#fff", borderRadius: 12, border: `1px solid ${C.border}`, padding: "18px 14px", fontFamily: "'Courier New', monospace" }}>
          <div style={{ textAlign: "center", marginBottom: 10, paddingBottom: 10, borderBottom: "2px dashed #000" }}>
            <div style={{ fontSize: 24 }}>💧</div>
            <p style={{ color: "#1E6FFF", fontSize: 14, fontWeight: 900, margin: "3px 0 1px" }}>{settings.companyName || "MSMUZ"}</p>
            {settings.phone && <p style={{ color: "#000", fontSize: 11, margin: "0 0 1px", fontWeight: 700 }}>{settings.phone}</p>}
            {settings.address && <p style={{ color: "#000", fontSize: 11, margin: 0, fontWeight: 600 }}>{settings.address}</p>}
          </div>
          <div style={{ marginBottom: 6 }}>
            {[["Chek ID:", "#"+(o.id||"").slice(-8).toUpperCase()], ["Sana:", o.date], ["Vaqt:", new Date().toLocaleTimeString("uz-UZ",{hour:"2-digit",minute:"2-digit"})]].map(([k,v],i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                <span style={{ color: "#555", fontSize: 11, fontWeight: 600 }}>{k}</span>
                <span style={{ color: "#000", fontSize: 11, fontWeight: 700 }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
          <div style={{ marginBottom: 6 }}>
            {[["Mijoz:", o.customer], ["Tel:", o.customerPhone||"—"], ["Manzil:", o.address||"—"], ["Agent:", o.agent]].map(([k,v],i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 2, gap: 6 }}>
                <span style={{ color: "#555", fontSize: 11, fontWeight: 600, flexShrink: 0 }}>{k}</span>
                <span style={{ color: "#000", fontSize: 11, fontWeight: 700, textAlign: "right", wordBreak: "break-all" }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 800, color: "#000", paddingBottom: 3, borderBottom: "1px solid #000", marginBottom: 4 }}>
            <span style={{ flex: 2 }}>MAHSULOT</span><span style={{ textAlign: "center", flex: 1 }}>MIQDOR</span><span style={{ textAlign: "right", flex: 1 }}>NARX</span>
          </div>
          {o.cartItems && o.cartItems.map((item, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
              <span style={{ color: "#000", fontSize: 11, flex: 2, fontWeight: 600 }}>{item.name}</span>
              <span style={{ color: "#555", fontSize: 10, flex: 1, textAlign: "center" }}>{item.qty} {item.unit}</span>
              <span style={{ color: "#000", fontSize: 11, fontWeight: 700, flex: 1, textAlign: "right" }}>{fmt(item.qty * item.price)}</span>
            </div>
          ))}
          <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
            <span style={{ color: "#000", fontSize: 13, fontWeight: 900 }}>JAMI:</span>
            <span style={{ color: "#000", fontSize: 14, fontWeight: 900 }}>{fmt(o.total)} so'm</span>
          </div>

          {o.nasiya > 0 && <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
            <span style={{ color: "#dc2626", fontSize: 11, fontWeight: 900 }}>Nasiya:</span>
            <span style={{ color: "#dc2626", fontSize: 12, fontWeight: 900 }}>{fmt(o.nasiya)} so'm</span>
          </div>}
          <div style={{ textAlign: "center", marginTop: 10, paddingTop: 8, borderTop: "2px dashed #000" }}>
            <p style={{ color: "#000", fontSize: 10, margin: "0 0 1px", fontWeight: 700 }}>{settings.footer || "Xarid uchun rahmat!"}</p>
            <p style={{ color: "#000", fontSize: 10, margin: 0, fontWeight: 700 }}>*** {settings.companyName || "MSMUZ"} ***</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <h1 style={{ fontSize:22, fontWeight:900, color:C.text, margin:0 }}>Chek Chiqarish 🧾</h1>
        {selectedOrders.length > 0 && (
          <Btn onClick={handlePrintMultiple} color={C.primary}>🖨️ {selectedOrders.length} ta chek chiqarish</Btn>
        )}
      </div>
      <Card style={{ marginBottom: 14 }}>
        <input placeholder="🔍 Qidirish..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box" }} />
      </Card>
      {filtered.map(o => (
        <Card key={o._key} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{o.id}</span>
                <StatusBadge status={o.status} />
                {o.invoicePrinted && <span style={{ background: C.greenBg, color: C.green, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6 }}>✓ Chiqarildi</span>}
              </div>
              <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: "0 0 3px" }}>{o.customer}</p>
              <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>📅 {o.date} · 👤 {o.agent}</p>
              {o.nasiya > 0 && <span style={{ color: C.red, fontSize: 12, fontWeight: 700 }}>Nasiya: {fmt(o.nasiya)} so'm</span>}
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ color: C.primary, fontWeight: 900, fontSize: 15, margin: "0 0 8px" }}>{fmt(o.total)} so'm</p>
              <div style={{ display:"flex", gap:6, flexDirection:"column", alignItems:"flex-end" }}>
                <Btn small onClick={() => { setSelectedOrder(o); setShowPrint(true); }} color={o.invoicePrinted ? C.textSub : C.primary}>🧾 {o.invoicePrinted ? "Ko'rish" : "Chek"}</Btn>
                <label style={{ display:"flex", alignItems:"center", gap:4, cursor:"pointer", fontSize:11, color:C.textSub, fontWeight:600 }}>
                  <input type="checkbox" checked={selectedOrders.includes(o._key)} onChange={e=>setSelectedOrders(prev=>e.target.checked?[...prev,o._key]:prev.filter(k=>k!==o._key))} style={{ width:14, height:14 }} />
                  Tanlash
                </label>
              </div>
            </div>
          </div>
        </Card>
      ))}
      {!filtered.length && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 12 }}>📭</div><p>Buyurtma topilmadi</p></div>}
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────
function AdminDashboard({ orders, clients, ownerMsgs=[] }) {
  const [showLowStock, setShowLowStock] = useState(false);
  const [skladProds, setSkladProds] = useState([]);

  useEffect(() => {
    onValue(ref(db, "sklad"), snap => {
      const d = snap.val()||{};
      setSkladProds(Object.entries(d).map(([k,v])=>({...v,_key:k})));
    });
  }, []);

  const lowStockProds = skladProds.filter(p => (p.stock||p.qty||0) <= (p.minStock||10));
  const pending = orders.filter(o => o.status === "pending").length;
  const total = orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const totalNasiya = (clients||[]).reduce((s, c) => s + (c.debt || 0), 0);
  const sorted = [...orders].sort((a, b) => { if (a.status === "pending" && b.status !== "pending") return -1; if (b.status === "pending" && a.status !== "pending") return 1; return (b.date||"").localeCompare(a.date||""); });
  const todayStr = new Date().toISOString().split("T")[0];
  const todayOrders = orders.filter(o => o.date === todayStr && o.status !== "cancelled");
  const todayTotal = todayOrders.reduce((s, o) => s + o.total, 0);
  const todayNaqd = todayOrders.reduce((s, o) => s + (o.paid || 0), 0);
  const todayNasiya2 = todayOrders.reduce((s, o) => s + (o.nasiya || 0), 0);
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 16px" }}>Bosh sahifa 🏪</h1>
      {ownerMsgs.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {ownerMsgs.map((m, i) => (
            <div key={i} style={{ background: "linear-gradient(135deg, #7C3AED, #A855F7)", borderRadius: 12, padding: "12px 14px", marginBottom: 8, boxShadow: "0 4px 12px rgba(124,58,237,0.25)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: 700 }}>👑 {m.from||"Egasi"}</span>
                <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 10 }}>{m.date}</span>
              </div>
              <p style={{ color: "#fff", fontSize: 13, fontWeight: 700, margin: 0 }}>{m.text}</p>
            </div>
          ))}
        </div>
      )}
      {/* Kam qolgan mahsulotlar */}
      {lowStockProds.length > 0 && (
        <div style={{ background:"#fff", borderRadius:14, padding:16, boxShadow:"0 2px 8px rgba(0,0,0,0.07)", marginBottom:16, border:`2px solid ${C.red}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:showLowStock?12:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:18 }}>⚠️</span>
              <h3 style={{ color:C.red, fontWeight:800, fontSize:14, margin:0 }}>Kam qolgan mahsulotlar</h3>
              <span style={{ background:C.red, color:"#fff", borderRadius:20, padding:"2px 8px", fontSize:12, fontWeight:700 }}>{lowStockProds.length}</span>
            </div>
            <button onClick={()=>setShowLowStock(v=>!v)} style={{ background:C.redBg, color:C.red, border:`1px solid ${C.red}`, borderRadius:8, padding:"4px 12px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
              {showLowStock?"Yopish":"Ko'rish"}
            </button>
          </div>
          {showLowStock && lowStockProds.map(p => (
            <div key={p._key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 10px", background:C.redBg, borderRadius:8, marginBottom:6 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span>🔴</span>
                <span style={{ color:C.text, fontWeight:700, fontSize:13 }}>{p.name}</span>
              </div>
              <div style={{ textAlign:"right" }}>
                <span style={{ color:C.red, fontWeight:900, fontSize:14 }}>{p.stock||p.qty||0} {p.unit==="quti"?"blok":p.unit||"blok"}</span>
                <span style={{ color:C.textSub, fontSize:10, display:"block" }}>min: {p.minStock||10}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div style={{ background: "linear-gradient(135deg, #1E6FFF 0%, #3B82F6 50%, #60A5FA 100%)", borderRadius: 18, padding: "18px 20px", marginBottom: 18, boxShadow: "0 6px 24px rgba(30,111,255,0.28)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,0.09)" }} />
        <div style={{ position: "absolute", bottom: -28, right: 28, width: 70, height: 70, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <p style={{ color: "rgba(255,255,255,0.80)", fontSize: 11, fontWeight: 700, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: 1 }}>📅 Bugungi savdo</p>
        <p style={{ color: "#fff", fontSize: 28, fontWeight: 900, margin: "0 0 14px", letterSpacing: -0.5 }}>{fmt(todayTotal)} <span style={{ fontSize: 14, fontWeight: 600 }}>so\'m</span></p>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Buyurtmalar</p><p style={{ color: "#fff", fontSize: 18, fontWeight: 900, margin: 0 }}>{todayOrders.length} ta</p></div>
          <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Naqd</p><p style={{ color: "#fff", fontSize: 18, fontWeight: 900, margin: 0 }}>{fmt(todayNaqd)} so\'m</p></div>
          {todayNasiya2 > 0 && <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Nasiya</p><p style={{ color: "#FFD700", fontSize: 18, fontWeight: 900, margin: 0 }}>{fmt(todayNasiya2)} so\'m</p></div>}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
        <Stat label="Jami buyurtma" value={orders.length} icon="📋" color={C.primary} />
        <Stat label="Daromad" value={`${fmt(total)} so'm`} icon="💰" color={C.green} />
        <Stat label="Kutilmoqda" value={pending} icon="⏳" color={C.yellow} />
        <Stat label="Jami nasiya" value={`${fmt(totalNasiya)} so'm`} icon="⚠️" color={C.red} />
      </div>
      <Card>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>So'nggi buyurtmalar</h3>
        {sorted.slice(0, 10).map(o => (
          <div key={o._key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{o.id}</span>
                <StatusBadge status={o.status} />
              </div>
              <p style={{ color: C.text, fontSize: 13, fontWeight: 600, margin: "0 0 2px" }}>{o.customer}</p>
              <p style={{ color: C.textSub, fontSize: 11, margin: 0 }}>👤 {(o.agent||"").split(" ")[0]} · {o.date||""}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ color: C.text, fontWeight: 700, fontSize: 13 }}>{fmt(o.total)} so'm</span>
              {o.nasiya > 0 && <p style={{ color: C.red, fontSize: 11, margin: "2px 0 0", fontWeight: 600 }}>Nasiya: {fmt(o.nasiya)}</p>}
            </div>
          </div>
        ))}
        {!sorted.length && <p style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>Hali buyurtma yo'q</p>}
      </Card>
    </div>
  );
}

function WorkerStats({ user, orders, onDeliver, ownerMsgs=[] }) {
  const mine = orders.filter(o => o.agentId === user.id || o.agentId === user._key || o.agent === user.name);
  const total = mine.reduce((s, o) => s + o.total, 0);
  const delivered = mine.filter(o => o.status === "delivered").length;
  const todayStr = new Date().toISOString().split("T")[0];
  const todayOrders = mine.filter(o => o.date === todayStr);
  const todayTotal = todayOrders.reduce((s, o) => s + o.total, 0);
  const todayNaqd = todayOrders.reduce((s, o) => s + (o.paid || 0), 0);
  const todayNasiya = todayOrders.reduce((s, o) => s + (o.nasiya || 0), 0);
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 16px" }}>Statistikam 📊</h1>
      {ownerMsgs.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {ownerMsgs.map((m, i) => (
            <div key={i} style={{ background: "linear-gradient(135deg, #7C3AED, #A855F7)", borderRadius: 12, padding: "12px 14px", marginBottom: 8, boxShadow: "0 4px 12px rgba(124,58,237,0.25)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: 700 }}>👑 {m.from||"Egasi"}</span>
                <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 10 }}>{m.date}</span>
              </div>
              <p style={{ color: "#fff", fontSize: 13, fontWeight: 700, margin: 0 }}>{m.text}</p>
            </div>
          ))}
        </div>
      )}
      <div style={{ background: "linear-gradient(135deg, #1E6FFF 0%, #3B82F6 50%, #60A5FA 100%)", borderRadius: 18, padding: "18px 20px", marginBottom: 18, boxShadow: "0 6px 24px rgba(30,111,255,0.30)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -18, right: -18, width: 90, height: 90, borderRadius: "50%", background: "rgba(255,255,255,0.10)" }} />
        <div style={{ position: "absolute", bottom: -24, right: 24, width: 60, height: 60, borderRadius: "50%", background: "rgba(255,255,255,0.07)" }} />
        <p style={{ color: "rgba(255,255,255,0.80)", fontSize: 11, fontWeight: 700, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: 1 }}>📅 Bugungi savdo</p>
        <p style={{ color: "#fff", fontSize: 26, fontWeight: 900, margin: "0 0 12px", letterSpacing: -0.5 }}>{fmt(todayTotal)} <span style={{ fontSize: 14, fontWeight: 600 }}>so\'m</span></p>
        <div style={{ display: "flex", gap: 16 }}>
          <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Buyurtma</p><p style={{ color: "#fff", fontSize: 16, fontWeight: 900, margin: 0 }}>{todayOrders.length} ta</p></div>
          <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Naqd</p><p style={{ color: "#fff", fontSize: 16, fontWeight: 900, margin: 0 }}>{fmt(todayNaqd)} so\'m</p></div>
          {todayNasiya > 0 && <div><p style={{ color: "rgba(255,255,255,0.70)", fontSize: 10, fontWeight: 700, margin: "0 0 2px", textTransform: "uppercase" }}>Nasiya</p><p style={{ color: "#FFD700", fontSize: 16, fontWeight: 900, margin: 0 }}>{fmt(todayNasiya)} so\'m</p></div>}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
        <Stat label="Jami sotuv" value={`${fmt(total)} so'm`} icon="💰" color={C.green} />
        <Stat label="Buyurtmalar" value={mine.length} icon="📋" color={C.primary} />
        <Stat label="Yetkazildi" value={delivered} icon="✅" color={C.blue} />
      </div>
      <Card>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 16, fontSize: 15 }}>Buyurtmalarim</h3>
        {mine.map(o => (
          <div key={o._key} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${C.border}`, alignItems: "center" }}>
            <div>
              <p style={{ color: C.primary, fontWeight: 800, fontSize: 13, margin: "0 0 2px" }}>{o.id}</p>
              <p style={{ color: C.text, fontSize: 13, fontWeight: 600, margin: "0 0 2px" }}>{o.customer}</p>
              <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{o.date}</p>
            </div>
            <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 6 }}>
              <p style={{ color: C.text, fontWeight: 700, fontSize: 13, margin: 0 }}>{fmt(o.total)} so'm</p>
              <StatusBadge status={o.status} />
              {o.status === "processing" && <Btn small onClick={() => onDeliver(o._key)} color={C.green}>✅ Yetkazildi</Btn>}
            </div>
          </div>
        ))}
        {!mine.length && <p style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>Hali buyurtma yo'q</p>}
      </Card>
    </div>
  );
}

// ─── CRM / HAMKORLAR ──────────────────────────────────────────────────
function CRMPage({ orders, allProducts }) {
  const [skladProds, setSkladProds] = useState([]);
  useEffect(() => {
    onValue(ref(db, "sklad"), snap => {
      const d = snap.val()||{};
      setSkladProds(Object.entries(d).map(([k,v])=>({...v,_key:k})));
    });
  }, []);
  const [clients, setClients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [address, setAddress] = useState(""); const [note, setNote] = useState("");
  const [debtInput, setDebtInput] = useState("");
  const [activeTab, setActiveTab] = useState("info");
  const [shopProdModal, setShopProdModal] = useState(false);
  const [spName, setSpName] = useState("");
  const [spCost, setSpCost] = useState("");
  const [spPrice, setSpPrice] = useState("");
  const [spUnit, setSpUnit] = useState("dona");
  const [spMinStock, setSpMinStock] = useState("");
  const [spWeight, setSpWeight] = useState("");
  const [spQty, setSpQty] = useState("");
  const [spImg, setSpImg] = useState(null);
  const [settings, setSettings] = useState({ ballPercent: 2 });
  useEffect(() => {
    onValue(ref(db, "settings"), snap => { if(snap.val()) setSettings(s=>({...s,...snap.val()})); });
  }, []);

  const [appDebts, setAppDebts] = useState([]);

  useEffect(() => {
    onValue(ref(db, "clients"), (snap) => {
      const data = snap.val();
      if (data) setClients(Object.entries(data).map(([k, v]) => ({ ...v, _key: k })));
      else setClients([]);
    });
    onValue(ref(db, "debts"), (snap) => {
      const data = snap.val();
      if (data) setAppDebts(Object.entries(data).map(([k, v]) => ({ ...v, _key: k })));
      else setAppDebts([]);
    });
  }, []);

  const [newClientProds, setNewClientProds] = useState([{ name:"", price:"", qty:"", weight:"", unit:"blok" }]);

  const addProdRow = () => setNewClientProds(p => [...p, { name:"", price:"", qty:"", weight:"", unit:"blok" }]);
  const removeProdRow = (i) => setNewClientProds(p => p.filter((_,idx)=>idx!==i));
  const updateProdRow = (i, k, v) => setNewClientProds(p => p.map((r,idx)=>idx===i?{...r,[k]:v}:r));

  const saveClient = async () => {
    if (!name) return;
    const newRef = await push(ref(db, "clients"), { name, phone, address, note, debt: 0, createdAt: new Date().toISOString().split("T")[0] });
    const validProds = newClientProds.filter(p => p.name && p.price);
    for (const p of validProds) {
      await push(ref(db, `clients/${newRef.key}/products`), {
        name: p.name, price: +p.price, costPrice: 0, unit: p.unit,
        stock: +p.qty || 0, weight: +p.weight || 0, minStock: 0,
        createdAt: new Date().toISOString().split("T")[0]
      });
    }
    // Skaladdan eski mahsulotlarni ham qo'shish
    const skladSnap = await get(ref(db, "sklad"));
    const skladData = skladSnap.val() || {};
    for (const [, sp] of Object.entries(skladData)) {
      if (!sp.name) continue;
      const alreadyAdded = validProds.find(p => (p.name||"").toLowerCase() === (sp.name||"").toLowerCase());
      if (!alreadyAdded) {
        await push(ref(db, `clients/${newRef.key}/products`), {
          name: sp.name, price: sp.price || 0, costPrice: sp.costPrice || 0, unit: sp.unit || "blok",
          stock: 0, weight: sp.weight || 0, minStock: 0,
          createdAt: new Date().toISOString().split("T")[0]
        });
      }
    }
    setName(""); setPhone(""); setAddress(""); setNote("");
    setNewClientProds([{ name:"", price:"", qty:"", weight:"", unit:"blok" }]);
    setShowForm(false);
  };

  const deleteClient = (key) => { set(ref(db, `clients/${key}`), null); setSelected(null); };

  const addDebt = (key, amount) => {
    const client = clients.find(c => c._key === key);
    if (!client || !amount) return;
    update(ref(db, `clients/${key}`), { debt: (client.debt || 0) + parseFloat(amount) });
    setDebtInput("");
  };

  const payDebt = (key, amount) => {
    const client = clients.find(c => c._key === key);
    if (!client || !amount) return;
    update(ref(db, `clients/${key}`), { debt: Math.max(0, (client.debt || 0) - parseFloat(amount)) });
    setDebtInput("");
  };

  const inp = { width: "100%", padding: "10px 14px", borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10 };

  if (selected) {
    const c = clients.find(cl => cl._key === selected._key) || selected;
    const cOrders = orders.filter(o => o.customer === c.name);
    const totalBought = cOrders.reduce((s, o) => s + o.total, 0);
    const shopProds = c.products ? Object.entries(c.products).map(([k,v])=>({...v,_key:k})) : [];

    const addShopProd = () => {
      if (!spName || !spPrice || !spImg) return;
      push(ref(db, `clients/${c._key}/products`), {
        name: spName, img: spImg, costPrice: +spCost||0, price: +spPrice, unit: spUnit,
        minStock: +spMinStock||0, stock: +spQty||0, createdAt: new Date().toISOString().split("T")[0]
      });
      setSpName(""); setSpCost(""); setSpPrice(""); setSpUnit("dona"); setSpMinStock(""); setSpQty(""); setSpImg(null);
      setShopProdModal(false);
    };

    const delShopProd = async (pk) => { if(!(await msmConfirm("O'chirilsinmi?"))) return; set(ref(db, `clients/${c._key}/products/${pk}`), null); };
    const updShopStock = (pk, delta) => {
      const p = shopProds.find(x=>x._key===pk); if(!p) return;
      update(ref(db, `clients/${c._key}/products/${pk}`), { stock: Math.max(0,(p.stock||0)+delta) });
    };

    return (
      <div>
        {shopProdModal && (
          <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
            onClick={() => setShopProdModal(false)}>
            <div onClick={e=>e.stopPropagation()} style={{ background:"#fff", borderRadius:16, padding:24, width:"100%", maxWidth:460, maxHeight:"85vh", overflowY:"auto" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                <h3 style={{ color:C.text, fontWeight:800, fontSize:16, margin:0 }}>+ Mahsulot qo'shish</h3>
                <button onClick={() => setShopProdModal(false)} style={{ background:"transparent", border:"none", fontSize:20, cursor:"pointer" }}>✕</button>
              </div>
              <input style={inp} placeholder="Mahsulot nomi *" value={spName} onChange={e=>setSpName(e.target.value)} />
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                <input style={inp} type="number" placeholder="📦 Ombor narxi" value={spCost} onChange={e=>setSpCost(e.target.value)} />
                <input style={inp} type="number" placeholder="🏪 Sotish narxi *" value={spPrice} onChange={e=>setSpPrice(e.target.value)} />
                <select style={inp} value={spUnit} onChange={e=>setSpUnit(e.target.value)}>
                  {["dona","blok","kg"].map(u=><option key={u}>{u}</option>)}
                </select>
                <input style={inp} type="number" placeholder="Min qoldiq" value={spMinStock} onChange={e=>setSpMinStock(e.target.value)} />
              <div style={{ position:"relative" }}>
                <input style={{...inp, paddingRight:34}} type="number" placeholder="Vazni (kg)" value={spWeight} onChange={e=>setSpWeight(e.target.value)} />
                <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", color:C.primary, fontWeight:800, fontSize:12 }}>kg</span>
              </div>
              </div>
              {spPrice && spQty && +spQty>0 && (
                <div style={{ background:"#EFF6FF", borderRadius:8, padding:"10px 14px", marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                    <span style={{ color:C.textSub, fontSize:12 }}>Dona narxi:</span>
                    <span style={{ color:C.primary, fontWeight:700, fontSize:12 }}>{fmt(+spPrice)} so'm</span>
                  </div>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                    <span style={{ color:C.textSub, fontSize:12 }}>Miqdori:</span>
                    <span style={{ color:C.primary, fontWeight:700, fontSize:12 }}>{spQty} {spUnit}</span>
                  </div>
                  <div style={{ display:"flex", justifyContent:"space-between", paddingTop:6, borderTop:`1px solid ${C.border}` }}>
                    <span style={{ color:C.text, fontWeight:800, fontSize:13 }}>Jami summa:</span>
                    <span style={{ color:C.primary, fontWeight:900, fontSize:15 }}>{fmt(+spPrice * +spQty)} so'm</span>
                  </div>
                </div>
              )}
              {spCost && spPrice && +spPrice>+spCost && (
                <div style={{ background:C.greenBg, borderRadius:8, padding:"8px 12px", marginBottom:10 }}>
                  <p style={{ color:C.green, fontSize:12, fontWeight:700, margin:0 }}>💰 Foyda: +{fmt(+spPrice-+spCost)} so'm ({Math.round((+spPrice-+spCost)/(+spCost)*100)}%){spQty && +spQty>0 ? ` · Jami foyda: +${fmt((+spPrice-+spCost)*+spQty)} so'm` : ""}</p>
                </div>
              )}
              <ProductImagePicker value={spImg} onChange={setSpImg} />
              <div style={{ display:"flex", gap:8 }}>
                <Btn full ghost onClick={() => setShopProdModal(false)}>Bekor</Btn>
                <Btn full onClick={addShopProd} disabled={!spName||!spPrice||!spImg}>✅ Saqlash</Btn>
              </div>
            </div>
          </div>
        )}

        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
          <Btn ghost onClick={() => setSelected(null)}>← Orqaga</Btn>
          <input
            defaultValue={c.name}
            key={c._key}
            onBlur={e => { const v = e.target.value.trim(); if(v && v !== c.name) update(ref(db, `clients/${c._key}`), {name: v}); }}
            style={{ fontSize:20, fontWeight:900, color:C.text, border:"none", borderBottom:`2px solid ${C.primary}`, background:"transparent", outline:"none", fontFamily:"inherit", flex:1, padding:"2px 4px" }}
          />
          <span style={{ fontSize:11, color:C.textSub }}>✏️</span>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:10, marginBottom:16 }}>
          <Stat label="Jami xarid" value={`${fmt(totalBought)} so'm`} icon="💰" color={C.green} />
          <Stat label="Buyurtmalar" value={cOrders.length} icon="📋" color={C.primary} />
          <Stat label="Qarzdorlik" value={`${fmt(c.debt||0)} so'm`} icon="⚠️" color={(c.debt||0)>0?C.red:C.green} />
          <Stat label="Balllar" value={`${c.balls||0} ball`} icon="🏆" color={C.yellow} />
        </div>

        {/* Tablar */}
        <div style={{ display:"flex", gap:8, marginBottom:16, borderBottom:`2px solid ${C.border}`, paddingBottom:8 }}>
          {[["info","ℹ️ Ma'lumot"],["products","🛒 Mahsulotlar"],["orders","📋 Buyurtmalar"],["debt","💰 Nasiya"]].map(([t,l])=>(
            <button key={t} onClick={()=>setActiveTab(t)} style={{ padding:"7px 14px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:12, background:activeTab===t?C.primary:"#F1F5F9", color:activeTab===t?"#fff":C.textSub, fontFamily:"inherit" }}>{l}</button>
          ))}
        </div>

        {activeTab==="info" && (
          <Card>
            <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15 }}>Ma'lumotlar</h3>
            {[["📞 Telefon",c.phone||"—"],["📍 Manzil",c.address||"—"],["📝 Izoh",c.note||"—"],["📅 Qo'shilgan",c.createdAt||"—"]].map(([k,v])=>(
              <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                <span style={{ color:C.textSub, fontSize:13 }}>{k}</span>
                <span style={{ color:C.text, fontSize:13, fontWeight:600 }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop:14 }}>
              <Btn ghost color={C.red} onClick={() => deleteClient(c._key)} full>🗑 Hamkorni o'chirish</Btn>
            </div>
          </Card>
        )}

        {activeTab==="products" && (
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <h3 style={{ color:C.text, fontWeight:800, fontSize:15, margin:0 }}>🛒 {c.name} mahsulotlari</h3>
              <Btn small onClick={() => setShopProdModal(true)}>+ Qo'shish</Btn>
            </div>
            {shopProds.length===0 ? (
              <div style={{ textAlign:"center", padding:40, color:C.textMuted }}>
                <div style={{ fontSize:40, marginBottom:10 }}>📦</div>
                <p>Hali mahsulot qo'shilmagan</p>
                <Btn onClick={() => setShopProdModal(true)} style={{ marginTop:12 }}>+ Mahsulot qo'shish</Btn>
              </div>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:12 }}>
                {shopProds.map(p=>(
                  <Card key={p._key}>
                    <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 4px" }}>{p.name}</p>
                    <div style={{ marginBottom:8 }}>
                      {p.costPrice>0 && <div style={{ display:"flex", justifyContent:"space-between" }}>
                        <span style={{ color:C.textSub, fontSize:12 }}>📦 Ombor:</span>
                        <span style={{ color:C.textSub, fontWeight:700, fontSize:12 }}>{fmt(p.costPrice)} so'm</span>
                      </div>}
                      <div style={{ display:"flex", justifyContent:"space-between" }}>
                        <span style={{ color:C.textSub, fontSize:12 }}>🏪 Sotish:</span>
                        <span style={{ color:C.primary, fontWeight:800, fontSize:13 }}>{fmt(p.price)} so'm/{p.unit==="quti"?"blok":p.unit}</span>
                      </div>
                      {p.costPrice>0 && p.price>0 && <div style={{ display:"flex", justifyContent:"space-between", marginTop:2 }}>
                        <span style={{ color:C.textSub, fontSize:11 }}>💰 Foyda:</span>
                        <span style={{ color:C.green, fontWeight:700, fontSize:11 }}>+{fmt(p.price-p.costPrice)} ({p.costPrice?((p.price-p.costPrice)/p.costPrice*100).toFixed(0):0}%)</span>
                      </div>}
                      {(() => { const sp = skladProds.find(x=>(x.name||"").trim().toLowerCase()===(p.name||"").trim().toLowerCase()); const stk = sp?.stock||sp?.qty||0; return <div style={{ display:"flex", justifyContent:"space-between", marginTop:2 }}><span style={{ color:C.textSub, fontSize:12 }}>📊 Qoldiq:</span><span style={{ color:stk>0?C.green:C.red, fontWeight:700, fontSize:12 }}>{stk} {p.unit==="quti"?"blok":p.unit||"blok"}</span></div>; })()}
                    </div>
                    <div style={{ display:"flex", gap:6, marginBottom:6 }}>
                      <input type="number" defaultValue={p.price} key={"price-"+p._key}
                        onBlur={e => { const v = parseFloat(e.target.value); if(!isNaN(v) && v > 0 && v !== p.price) update(ref(db, `clients/${c._key}/products/${p._key}`), {price: v}); }}
                        style={{ width:"100%", padding:"4px 8px", borderRadius:6, border:`1.5px solid ${C.primary}`, fontSize:12, fontWeight:700, color:C.primary, textAlign:"center", outline:"none", background:"#EFF6FF", fontFamily:"inherit" }}
                        placeholder="Sotish narxi" />
                      <span style={{ color:C.textSub, fontSize:10, alignSelf:"center", whiteSpace:"nowrap" }}>so'm</span>
                    </div>
                    <div style={{ display:"flex", gap:6, marginBottom:6 }}>
                      <input type="number" defaultValue={p.costPrice} key={"cost-"+p._key}
                        onBlur={e => { const v = parseFloat(e.target.value); if(!isNaN(v) && v > 0 && v !== p.costPrice) update(ref(db, `clients/${c._key}/products/${p._key}`), {costPrice: v}); }}
                        style={{ width:"100%", padding:"4px 8px", borderRadius:6, border:`1.5px solid ${C.border}`, fontSize:12, fontWeight:700, color:C.textSub, textAlign:"center", outline:"none", background:"#F8FAFF", fontFamily:"inherit" }}
                        placeholder="Ombor narxi" />
                      <span style={{ color:C.textSub, fontSize:10, alignSelf:"center", whiteSpace:"nowrap" }}>so'm</span>
                    </div>
                    <Btn small ghost color={C.red} onClick={()=>delShopProd(p._key)} full>🗑 O'chirish</Btn>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab==="orders" && (
          <Card>
            <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15 }}>📋 Buyurtmalar tarixi</h3>
            {cOrders.length===0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Buyurtma yo'q</p> : cOrders.map(o=>(
              <div key={o._key} style={{ padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ color:C.primary, fontWeight:800, fontSize:13 }}>{o.id}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:2 }}>
                  <span style={{ color:C.textSub, fontSize:12 }}>{o.date}</span>
                  <span style={{ color:C.text, fontWeight:700, fontSize:13 }}>{fmt(o.total)} so'm</span>
                </div>
                {o.nasiya>0 && <span style={{ color:C.red, fontSize:11, fontWeight:700 }}>Nasiya: {fmt(o.nasiya)} so'm</span>}
              </div>
            ))}
          </Card>
        )}

        {activeTab==="debt" && (
          <Card>
            <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15 }}>💰 Nasiya boshqaruvi</h3>
            <input style={inp} placeholder="Summa (so'm)" type="number" value={debtInput} onChange={e=>setDebtInput(e.target.value)} />
            <div style={{ display:"flex", gap:8, marginBottom:12 }}>
              <Btn small color={C.red} onClick={()=>addDebt(c._key,debtInput)} full>+ Qarz qo'shish</Btn>
              <Btn small color={C.green} onClick={()=>payDebt(c._key,debtInput)} full>− To'landi</Btn>
            </div>
            <div style={{ background:(c.debt||0)>0?C.redBg:C.greenBg, borderRadius:10, padding:"12px 14px", textAlign:"center" }}>
              <p style={{ color:(c.debt||0)>0?C.red:C.green, fontWeight:900, fontSize:16, margin:0 }}>
                {(c.debt||0)>0 ? `Qarz: ${fmt(c.debt)} so'm` : "✅ Qarzsiz"}
              </p>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Hamkorlar 🤝</h1>
        <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "Bekor" : "+ Hamkor qo'shish"}</Btn>
      </div>
      {showForm && (
        <Card style={{ marginBottom: 20, background: "#F0F7FF", border: `1.5px solid ${C.primary}44`, maxWidth: 500 }}>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>Yangi hamkor</h3>
          <input style={inp} placeholder="Nomi *" value={name} onChange={e => setName(e.target.value)} />
          <input style={inp} placeholder="📞 Telefon" value={phone} onChange={e => setPhone(e.target.value)} />
          <input style={inp} placeholder="📍 Manzil" value={address} onChange={e => setAddress(e.target.value)} />
          <input style={{ ...inp, marginBottom: 14 }} placeholder="📝 Izoh" value={note} onChange={e => setNote(e.target.value)} />
          <div style={{ marginBottom:14 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
              <label style={{ color:C.textSub, fontSize:11, fontWeight:700, textTransform:"uppercase" }}>🛒 Mahsulotlar (ixtiyoriy)</label>
              <button onClick={addProdRow} style={{ background:C.primary, color:"#fff", border:"none", borderRadius:6, padding:"4px 10px", cursor:"pointer", fontSize:12, fontWeight:700 }}>+ Qo'shish</button>
            </div>
            {newClientProds.map((p,i)=>(
              <div key={i} style={{ marginBottom:10, background:"#F8FAFF", borderRadius:10, padding:"10px 12px", border:`1px solid ${C.border}` }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
                  <input style={{...inp, marginBottom:0}} placeholder="Mahsulot nomi *" value={p.name} onChange={e=>updateProdRow(i,"name",e.target.value)} />
                  <input style={{...inp, marginBottom:0}} type="number" placeholder="Dona narxi *" value={p.price} onChange={e=>updateProdRow(i,"price",e.target.value)} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr auto auto", gap:8, alignItems:"center" }}>
                  <input style={{...inp, marginBottom:0}} type="number" placeholder="Miqdori (dona/blok)" value={p.qty} onChange={e=>updateProdRow(i,"qty",e.target.value)} />
                  <div style={{ position:"relative" }}>
                    <input style={{...inp, marginBottom:0, paddingRight:34}} type="number" placeholder="Vazni" value={p.weight||""} onChange={e=>updateProdRow(i,"weight",e.target.value)} />
                    <span style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", color:C.primary, fontWeight:800, fontSize:12, pointerEvents:"none" }}>kg</span>
                  </div>
                  <select value={p.unit} onChange={e=>updateProdRow(i,"unit",e.target.value)}
                    style={{ padding:"8px 8px", borderRadius:8, border:`1.5px solid ${C.border}`, background:"#F8FAFF", color:C.text, fontWeight:700, fontSize:12, outline:"none", cursor:"pointer", fontFamily:"inherit" }}>
                    <option>dona</option><option>blok</option>
                  </select>
                  {i>0 && <button onClick={()=>removeProdRow(i)} style={{ background:C.redBg, color:C.red, border:"none", borderRadius:6, padding:"6px 8px", cursor:"pointer", fontWeight:700 }}>✕</button>}
                </div>
                {p.price && p.qty && +p.price>0 && +p.qty>0 && (
                  <div style={{ marginTop:8, background:C.greenBg, borderRadius:8, padding:"6px 10px", display:"flex", justifyContent:"space-between" }}>
                    <span style={{ color:C.green, fontSize:12, fontWeight:600 }}>{p.qty} {p.unit} × {fmt(+p.price)}</span>
                    <span style={{ color:C.green, fontSize:13, fontWeight:800 }}>= {fmt(+p.price * +p.qty)} so'm</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <Btn onClick={saveClient} disabled={!name} full>✅ Saqlash</Btn>
        </Card>
      )}
      {!clients.length && !showForm && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 12 }}>🤝</div><p>Hali hamkor qo'shilmagan</p></div>}

      {/* Jami nasiya */}
      {clients.some(c => (c.debt || 0) > 0) && (
        <Card style={{ marginBottom: 16, background: C.redBg, border: `1.5px solid ${C.red}44` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: C.red, fontWeight: 800, fontSize: 14 }}>⚠️ Jami nasiya:</span>
            <span style={{ color: C.red, fontWeight: 900, fontSize: 18 }}>{fmt(clients.reduce((s, c) => s + (c.debt || 0), 0))} so'm</span>
          </div>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {clients.map(c => {
          const cOrders = orders.filter(o => o.customer === c.name);
          return (
            <Card key={c._key} onClick={() => setSelected(c)} style={{ cursor: "pointer" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <Av name={c.name} size={44} color={C.primary} />
                <div>
                  <p style={{ color: C.text, fontWeight: 800, fontSize: 15, margin: "0 0 3px" }}>{c.name}</p>
                  <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{c.phone || "Telefon yo'q"}</p>
                </div>
              </div>
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ color:C.textSub, fontSize:12 }}>📋 {cOrders.length} buyurtma</span>
                  {(c.debt||0)>0 ? <span style={{ color:C.red, fontWeight:700, fontSize:12 }}>⚠️ {fmt(c.debt)} so'm</span>
                    : <span style={{ color:C.green, fontWeight:700, fontSize:12 }}>✅ Qarzsiz</span>}
                </div>
                {(c.balls||0)>0 && <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ color:C.textSub, fontSize:12 }}>🏆 Ball:</span>
                  <span style={{ color:C.yellow, fontWeight:700, fontSize:12 }}>{c.balls||0} ball</span>
                </div>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── HISOBOT ──────────────────────────────────────────────────────────
function ReportsPage({ orders, clients: clientsProp, products, user, clientsLoaded }) {
  const [showProfit, setShowProfit] = useState(true);
  const [returns, setReturns] = useState([]);
  const [savedProfits, setSavedProfits] = useState([]);
  const [clients, setClients] = useState(clientsProp || []);
  const [period, setPeriod] = useState("month");
  const [selAgent, setSelAgent] = useState(null);

  useEffect(() => {
    onValue(ref(db, "returns"), snap => {
      const d = snap.val()||{};
      setReturns(Object.entries(d).map(([k,v])=>({...v,_key:k})));
    });
    onValue(ref(db, "savedProfit"), snap => {
      const d = snap.val()||{};
      setSavedProfits(Object.values(d));
    });
    onValue(ref(db, "clients"), snap => {
      const d = snap.val()||{};
      setClients(Object.entries(d).map(([k,v])=>({...v,_key:k})));
    });
  }, []);

  const now = new Date();
  const filtered = orders.filter(o => {
    if (o.status === "cancelled") return false;
    const d = new Date(o.date||Date.now());
    if (period === "today") return (o.date||"") === now.toISOString().split("T")[0];
    if (period === "week") return (now - d) / 86400000 <= 7;
    if (period === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return true;
  });

  const totalRevenue = filtered.reduce((s, o) => s + o.total, 0);
  const totalNasiya = filtered.reduce((s, o) => s + (o.nasiya || 0), 0);
  const totalClientDebt = clients.reduce((s, c) => s + (c.debt || 0), 0);
  const delivered = filtered.filter(o => o.status === "delivered").length;

  const finalProfit = filtered.reduce((sum, o) => {
    let items = [];
    if (o.cartItems) { items = Array.isArray(o.cartItems) ? o.cartItems : Object.values(o.cartItems); }
    const oc = clients.find(c => c._key === o.clientKey || (c.name||"").toLowerCase() === (o.customer||"").toLowerCase());
    const ocProds = oc?.products ? Object.values(oc.products) : [];
    return sum + items.filter(Boolean).reduce((s, item) => {
      const sell = parseFloat(item.price) || parseFloat(item.unitPrice) || 0;
      const qty = parseFloat(item.qty) || 0;
      if (sell <= 0 || qty <= 0) return s;
      const nm = (item.name||"").trim().replace(/\s+/g," ").toLowerCase();
      let cost = 0;
      // 1. O'sha do'kondan — aniq nom
      const f1 = ocProds.find(p => (p.name||"").trim().replace(/\s+/g," ").toLowerCase() === nm && parseFloat(p.costPrice) > 0);
      if (f1) cost = parseFloat(f1.costPrice);
      // 2. O'sha do'kondan — qisman nom
      if (cost <= 0) {
        const f2 = ocProds.find(p => { const pn = (p.name||"").trim().replace(/\s+/g," ").toLowerCase(); return (pn.includes(nm) || nm.includes(pn)) && parseFloat(p.costPrice) > 0; });
        if (f2) cost = parseFloat(f2.costPrice);
      }
      // 3. Boshqa do'konlardan
      if (cost <= 0) {
        for (const c of clients) {
          if (!c.products) continue;
          const f = Object.values(c.products).find(p => { const pn = (p.name||"").trim().replace(/\s+/g," ").toLowerCase(); return (pn === nm || pn.includes(nm) || nm.includes(pn)) && parseFloat(p.costPrice) > 0; });
          if (f) { cost = parseFloat(f.costPrice); break; }
        }
      }
      if (cost <= 0) return s;
      return s + (sell - cost) * qty;
    }, 0);
  }, 0);

  // Ishchilar reytingi
  const agentStats = {};
  filtered.forEach(o => {
    if (!agentStats[o.agent]) agentStats[o.agent] = { name: o.agent, count: 0, total: 0 };
    agentStats[o.agent].count++;
    agentStats[o.agent].total += o.total;
  });
  const agentList = Object.values(agentStats).sort((a, b) => b.total - a.total);

  // Top hamkorlar
  const clientStats = {};
  filtered.forEach(o => {
    if (!clientStats[o.customer]) clientStats[o.customer] = { name: o.customer, count: 0, total: 0 };
    clientStats[o.customer].count++;
    clientStats[o.customer].total += o.total;
  });
  const clientList = Object.values(clientStats).sort((a, b) => b.total - a.total).slice(0, 5);

  // Jami qarzdorlar
  const debtors = clients.filter(c => (c.debt || 0) > 0).sort((a, b) => b.debt - a.debt);

  const printDailyReport = () => {
    const today = now.toISOString().split("T")[0];
    const todayOrders = orders.filter(o => o.date === today);
    const todayTotal = todayOrders.reduce((s, o) => s + o.total, 0);
    const todayNasiya = todayOrders.reduce((s, o) => s + (o.nasiya || 0), 0);
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Kunlik hisobot</title><style>body{font-family:'Courier New',monospace;font-size:12px;width:80mm;padding:10px;}@page{size:80mm auto;margin:3mm;}@media print{.np{display:none!important;}}.line{border-top:1px dashed #000;margin:6px 0;}.row{display:flex;justify-content:space-between;margin:3px 0;}.bold{font-weight:bold;}.center{text-align:center;}</style></head><body>
<div class="center"><div style="font-size:16px;font-weight:bold;">MSMUZ</div><div style="font-size:11px;">KUNLIK HISOBOT</div><div style="font-size:11px;">${today}</div></div>
<div class="line"></div>
<div class="row"><span>Jami buyurtma:</span><span class="bold">${todayOrders.length} ta</span></div>
<div class="row"><span>Jami sotuv:</span><span class="bold">${new Intl.NumberFormat("uz-UZ").format(todayTotal)} so'm</span></div>
<div class="row"><span>Nasiya:</span><span class="bold">${new Intl.NumberFormat("uz-UZ").format(todayNasiya)} so'm</span></div>
<div class="row"><span>To'langan:</span><span class="bold">${new Intl.NumberFormat("uz-UZ").format(todayTotal - todayNasiya)} so'm</span></div>
<div class="line"></div>
${todayOrders.map(o => `<div class="row"><span>${o.customer}</span><span>${new Intl.NumberFormat("uz-UZ").format(o.total)}</span></div>`).join("")}
<div class="line"></div>
<div class="center" style="font-size:10px;">*** MSMUZ ***</div>
<div class="np" style="margin-top:12px;text-align:center;"><button onclick="window.print()" style="background:#1E6FFF;color:#fff;border:none;padding:8px 20px;border-radius:6px;cursor:pointer;font-weight:bold;">🖨️ Chop etish</button></div>
<script>window.onload=function(){window.print();}<\/script></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Hisobot 📊</h1>
        <Btn onClick={printDailyReport} color={C.green}>🖨️ Bugungi hisobot</Btn>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[["today", "Bugun"], ["week", "Hafta"], ["month", "Oy"], ["all", "Hammasi"]].map(([val, label]) => (
          <button key={val} onClick={() => setPeriod(val)} style={{ padding: "8px 16px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, background: period === val ? C.primary : "#F1F5F9", color: period === val ? "#fff" : C.textSub, fontFamily: "inherit" }}>{label}</button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
        <Stat label="Buyurtmalar" value={filtered.length} icon="📋" color={C.primary} />
        <Stat label="Jami sotuv" value={`${fmt(totalRevenue)} so'm`} icon="💰" color={C.green} />
        {user?.role === "super_admin" && (
          <div style={{ background:C.card, borderRadius:16, padding:"16px 18px", border:`1px solid ${C.border}`, borderTop:`3px solid ${C.blue}` }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <p style={{ color:C.textSub, fontSize:11, margin:"0 0 6px", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>Reja 🎯</p>
                <p style={{ fontSize:20, fontWeight:900, margin:0, color: finalProfit >= 0 ? C.green : C.red }}>{showProfit ? `${fmt(finalProfit)} so'm` : "••••••"}</p>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{ width:42, height:42, borderRadius:12, background:C.blue+"18", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>📈</div>
                <button onClick={()=>setShowProfit(s=>!s)} style={{ background:"transparent", border:"none", cursor:"pointer", fontSize:18, color:C.textSub }}>{showProfit?"🙈":"👁️"}</button>
              </div>
            </div>
          </div>
        )}
        <Stat label="Nasiya" value={`${fmt(totalNasiya)} so'm`} icon="⚠️" color={C.red} />
        <Stat label="Yetkazildi" value={delivered} icon="🚚" color={C.orange} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Card>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>🏆 Ishchilar reytingi</h3>
          {agentList.length === 0 ? <p style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>Ma'lumot yo'q</p> : agentList.map((a, i) => (
            <div key={a.name} onClick={() => setSelAgent(selAgent===a.name ? null : a.name)}
              style={{ padding: "10px 0", borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 18 }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "👤"}</span>
                  <div>
                    <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: 0 }}>{a.name}</p>
                    <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{a.count} ta do'kon · {fmt(a.total)} so'm</p>
                  </div>
                </div>
                <span style={{ color: C.primary, fontSize: 14 }}>{selAgent===a.name ? "▲" : "▼"}</span>
              </div>
              {selAgent === a.name && (() => {
                const agentOrders = filtered.filter(o => o.agent === a.name);
                const shopStats = {};
                agentOrders.forEach(o => {
                  if (!shopStats[o.customer]) shopStats[o.customer] = { name: o.customer, count: 0, total: 0, nasiya: 0 };
                  shopStats[o.customer].count++;
                  shopStats[o.customer].total += o.total || 0;
                  shopStats[o.customer].nasiya += o.nasiya || 0;
                });
                const shops = Object.values(shopStats).sort((a,b) => b.total - a.total);
                return (
                  <div style={{ marginTop: 10, background: "#F8FAFF", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ color: C.primary, fontSize: 12, fontWeight: 700 }}>{shops.length} ta do'kon</span>
                      <span style={{ color: C.green, fontSize: 13, fontWeight: 900 }}>Jami: {fmt(agentOrders.reduce((s,o)=>s+o.total,0))} so'm</span>
                    </div>
                    {shops.map((s, idx) => (
                      <div key={s.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: `1px dashed ${C.border}` }}>
                        <div>
                          <p style={{ color: C.text, fontWeight: 600, fontSize: 13, margin: "0 0 1px" }}>{idx+1}. {s.name}</p>
                          <p style={{ color: C.textSub, fontSize: 11, margin: 0 }}>{s.count} ta buyurtma{s.nasiya>0?` · Nasiya: ${fmt(s.nasiya)} so'm`:""}</p>
                        </div>
                        <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{fmt(s.total)} so'm</span>
                      </div>
                    ))}
                    <div style={{ marginTop: 8, background: C.greenBg, borderRadius: 8, padding: "8px 12px", display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>💰 Jami tushum:</span>
                      <span style={{ color: C.green, fontWeight: 900, fontSize: 15 }}>{fmt(agentOrders.reduce((s,o)=>s+(o.paid||0),0))} so'm</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          ))}
        </Card>

        <Card>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>🏪 Top hamkorlar</h3>
          {clientList.length === 0 ? <p style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>Ma'lumot yo'q</p> : clientList.map((c, i) => (
            <div key={c.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 16 }}>#{i + 1}</span>
                <div>
                  <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: 0 }}>{c.name}</p>
                  <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{c.count} marta</p>
                </div>
              </div>
              <span style={{ color: C.primary, fontWeight: 800, fontSize: 14 }}>{fmt(c.total)} so'm</span>
            </div>
          ))}
        </Card>
      </div>

      <Card>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>⚠️ Qarzdorlar</h3>
        {debtors.length === 0 ? <p style={{ color: C.green, textAlign: "center", padding: 20, fontWeight: 700 }}>✅ Barcha hamkorlar to'lagan!</p> : debtors.map(c => (
          <div key={c._key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
            <div>
              <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: "0 0 2px" }}>{c.name}</p>
              <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{c.phone || "Telefon yo'q"}</p>
            </div>
            <span style={{ color: C.red, fontWeight: 900, fontSize: 15 }}>{fmt(c.debt)} so'm</span>
          </div>
        ))}
      </Card>

      {/* Foyda tahlili */}
      <Card style={{ marginTop: 14 }}>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>💹 Foyda tahlili</h3>
        {(() => {
          // Mahsulot bo'yicha foyda
          const prodProfit = {};
          filtered.forEach(o => {
            const items = o.cartItems ? (Array.isArray(o.cartItems) ? o.cartItems : Object.values(o.cartItems)) : [];
            items.filter(Boolean).forEach(item => {
              const sell = parseFloat(item.price) || 0;
              const qty = parseFloat(item.qty) || 0;
              const nm = (item.name||"").trim();
              let cost = parseFloat(item.costPrice) || 0;
              if (cost <= 0) {
                for (const c of clients) {
                  if (!c.products) continue;
                  const f = Object.values(c.products).find(p => (p.name||"").trim().toLowerCase() === nm.toLowerCase());
                  if (f && parseFloat(f.costPrice) > 0) { cost = parseFloat(f.costPrice); break; }
                }
              }
              if (!prodProfit[nm]) prodProfit[nm] = { name: nm, revenue: 0, cost: 0, profit: 0, qty: 0 };
              prodProfit[nm].revenue += sell * qty;
              prodProfit[nm].cost += cost * qty;
              prodProfit[nm].profit += (sell - cost) * qty;
              prodProfit[nm].qty += qty;
            });
          });
          const sorted = Object.values(prodProfit).filter(p => p.profit !== 0).sort((a,b) => b.profit - a.profit);
          const totalRev = sorted.reduce((s,p) => s + p.revenue, 0);
          const totalCost = sorted.reduce((s,p) => s + p.cost, 0);
          const totalProf = sorted.reduce((s,p) => s + p.profit, 0);
          return (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
                {[
                  {l:"Jami sotuv", v:fmt(totalRev)+" so'm", c:C.primary},
                  {l:"Jami xarid", v:fmt(totalCost)+" so'm", c:C.orange},
                  {l:"Sof foyda", v:fmt(totalProf)+" so'm", c:totalProf>=0?C.green:C.red},
                ].map(s=>(
                  <div key={s.l} style={{ background:s.c+"15", borderRadius:10, padding:"10px 12px", textAlign:"center" }}>
                    <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px", textTransform:"uppercase" }}>{s.l}</p>
                    <p style={{ color:s.c, fontSize:13, fontWeight:900, margin:0 }}>{s.v}</p>
                  </div>
                ))}
              </div>
              {sorted.length === 0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Ma'lumot yo'q</p> : sorted.map((p,i) => (
                <div key={i} style={{ padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                    <span style={{ color:C.text, fontWeight:700, fontSize:13 }}>{p.name}</span>
                    <span style={{ color:p.profit>=0?C.green:C.red, fontWeight:800, fontSize:13 }}>{p.profit>=0?"+":""}{fmt(p.profit)} so'm</span>
                  </div>
                  <div style={{ display:"flex", justifyContent:"space-between" }}>
                    <span style={{ color:C.textSub, fontSize:11 }}>{p.qty} dona · Sotuv: {fmt(p.revenue)}</span>
                    <span style={{ color:C.textSub, fontSize:11 }}>Xarid: {fmt(p.cost)}</span>
                  </div>
                  {/* Foyda progress bar */}
                  <div style={{ marginTop:4, height:4, background:C.border, borderRadius:4 }}>
                    <div style={{ height:4, borderRadius:4, background:p.profit>=0?C.green:C.red, width:`${Math.min(100, Math.abs(p.profit)/Math.max(1,totalProf)*100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </Card>
    </div>
  );
}

// ─── SOZLAMALAR ───────────────────────────────────────────────────────
function SettingsPage() {
  const [settings, setSettings] = useState({ companyName: "MSMUZ", phone: "", address: "", footer: "Xarid uchun rahmat!" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    onValue(ref(db, "settings"), (snap) => {
      const data = snap.val();
      if (data) setSettings(prev => ({ ...prev, ...data }));
    });
  }, []);

  const save = () => {
    set(ref(db, "settings"), settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const inp = { width: "100%", padding: "10px 14px", borderRadius: 9, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 12 };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 20px" }}>Sozlamalar ⚙️</h1>
      <Card style={{ maxWidth: 500 }}>
        <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 16, fontSize: 15 }}>🧾 Chek dizayni</h3>
        <label style={{ color: C.textSub, fontSize: 11, fontWeight: 700, display: "block", marginBottom: 6, textTransform: "uppercase" }}>Kompaniya nomi</label>
        <input style={inp} value={settings.companyName} onChange={e => setSettings(s => ({ ...s, companyName: e.target.value }))} />
        <label style={{ color: C.textSub, fontSize: 11, fontWeight: 700, display: "block", marginBottom: 6, textTransform: "uppercase" }}>Telefon</label>
        <input style={inp} placeholder="+998..." value={settings.phone} onChange={e => setSettings(s => ({ ...s, phone: e.target.value }))} />
        <label style={{ color: C.textSub, fontSize: 11, fontWeight: 700, display: "block", marginBottom: 6, textTransform: "uppercase" }}>Manzil</label>
        <input style={inp} placeholder="Kompaniya manzili" value={settings.address} onChange={e => setSettings(s => ({ ...s, address: e.target.value }))} />
        <label style={{ color: C.textSub, fontSize: 11, fontWeight: 700, display: "block", marginBottom: 6, textTransform: "uppercase" }}>Chek pastki matni</label>
        <input style={{ ...inp, marginBottom: 16 }} placeholder="Xarid uchun rahmat!" value={settings.footer} onChange={e => setSettings(s => ({ ...s, footer: e.target.value }))} />

        <div style={{ background: "#F8FAFF", borderRadius: 10, padding: 14, marginBottom: 16, fontFamily: "'Courier New', monospace", fontSize: 12 }}>
          <p style={{ fontWeight: 800, textAlign: "center", margin: "0 0 4px" }}>💧 {settings.companyName}</p>
          {settings.phone && <p style={{ textAlign: "center", margin: "0 0 2px" }}>{settings.phone}</p>}
          {settings.address && <p style={{ textAlign: "center", margin: "0 0 4px", color: C.textSub }}>{settings.address}</p>}
          <p style={{ textAlign: "center", margin: "4px 0 0", color: C.textSub }}>--- {settings.footer} ---</p>
        </div>

        <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15, marginTop:16 }}>💵 Maosh tizimi</h3>
        <label style={{ color:C.textSub, fontSize:11, fontWeight:700, display:"block", marginBottom:6, textTransform:"uppercase" }}>Savdo agenti maosh foizi (%)</label>
        <input style={inp} type="number" min="0" max="100" placeholder="2" value={settings.commissionPercent||2} onChange={e => setSettings(s => ({ ...s, commissionPercent: parseFloat(e.target.value)||0 }))} />
        <div style={{ background:C.primary+"15", borderRadius:8, padding:"8px 12px", marginBottom:16 }}>
          <p style={{ color:C.primary, fontSize:12, fontWeight:600, margin:0 }}>💡 Masalan: 1,000,000 so'm sotuv → {fmt(Math.round(1000000*(settings.commissionPercent||2)/100))} so'm maosh</p>
        </div>

        <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15 }}>🏆 Ball tizimi</h3>
        <label style={{ color:C.textSub, fontSize:11, fontWeight:700, display:"block", marginBottom:6, textTransform:"uppercase" }}>Har buyurtmadan ball foizi (%)</label>
        <input style={inp} type="number" min="0" max="100" placeholder="2" value={settings.ballPercent||2} onChange={e => setSettings(s => ({ ...s, ballPercent: parseFloat(e.target.value)||0 }))} />
        <div style={{ background:C.greenBg, borderRadius:8, padding:"8px 12px", marginBottom:16 }}>
          <p style={{ color:C.green, fontSize:12, fontWeight:600, margin:0 }}>💡 Masalan: 100,000 so'm buyurtma → {Math.round(100000*(settings.ballPercent||2)/100)} ball to'planadi</p>
        </div>
        <Btn onClick={save} full color={saved ? C.green : C.primary}>{saved ? "✅ Saqlandi!" : "💾 Saqlash"}</Btn>
      </Card>
    </div>
  );
}

// ─── QIDIRUV ──────────────────────────────────────────────────────────
function SearchPage({ clients, orders, products }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const results = query.length > 1
    ? clients.filter(c => (c.name||"").toLowerCase().includes(query.toLowerCase()))
    : [];

  if (selected) {
    const cOrders = orders.filter(o => o.customer === selected.name);
    const totalBought = cOrders.reduce((s, o) => s + o.total, 0);
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <Btn ghost onClick={() => setSelected(null)}>← Orqaga</Btn>
          <h1 style={{ fontSize: 20, fontWeight: 900, color: C.text, margin: 0 }}>{selected.name}</h1>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 20 }}>
          <Stat label="Jami xarid" value={`${fmt(totalBought)} so'm`} icon="💰" color={C.green} />
          <Stat label="Buyurtmalar" value={cOrders.length} icon="📋" color={C.primary} />
          <Stat label="Qarzdorlik" value={`${fmt(selected.debt || 0)} so'm`} icon="⚠️" color={(selected.debt || 0) > 0 ? C.red : C.green} />
        </div>

        <Card style={{ marginBottom: 16 }}>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 14, fontSize: 15 }}>🏪 Do'kon narxlari</h3>
          {products.map(p => (
            <div key={p._key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {p.img ? <img src={p.img} alt={p.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} /> : <div style={{ width: 40, height: 40, borderRadius: 8, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>💧</div>}
                <div>
                  <p style={{ color: C.text, fontWeight: 700, fontSize: 14, margin: 0 }}>{p.name}</p>
                  <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{p.unit}</p>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ color: C.primary, fontWeight: 900, fontSize: 15, margin: "0 0 2px" }}>{fmt(p.price)} so'm</p>
                {p.costPrice > 0 && <p style={{ color: C.textSub, fontSize: 11, margin: 0 }}>Ombor: {fmt(p.costPrice)} so'm</p>}
              </div>
            </div>
          ))}
        </Card>

        <Card>
          <h3 style={{ color: C.text, fontWeight: 800, marginBottom: 12, fontSize: 15 }}>📋 Buyurtmalar tarixi</h3>
          {cOrders.length === 0 ? <p style={{ color: C.textMuted, textAlign: "center", padding: 20 }}>Buyurtma yo'q</p> : cOrders.slice(0, 10).map(o => (
            <div key={o._key} style={{ padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ color: C.primary, fontWeight: 800, fontSize: 13 }}>{o.id}</span>
                <StatusBadge status={o.status} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub, fontSize: 12 }}>{o.date}</span>
                <span style={{ color: C.text, fontWeight: 700, fontSize: 13 }}>{fmt(o.total)} so'm</span>
              </div>
              {o.nasiya > 0 && <span style={{ color: C.red, fontSize: 11, fontWeight: 700 }}>Nasiya: {fmt(o.nasiya)} so'm</span>}
            </div>
          ))}
        </Card>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 20px" }}>Qidiruv 🔍</h1>
      <Card style={{ marginBottom: 16 }}>
        <input
          autoFocus
          placeholder="Do'kon nomini yozing..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `2px solid ${C.primary}`, fontSize: 16, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box" }}
        />
      </Card>

      {query.length > 1 && results.length === 0 && (
        <div style={{ textAlign: "center", padding: 40, color: C.textMuted }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🔍</div>
          <p>"{query}" topilmadi</p>
        </div>
      )}

      {results.map(c => (
        <Card key={c._key} onClick={() => setSelected(c)} style={{ marginBottom: 10, cursor: "pointer" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Av name={c.name} size={44} color={C.primary} />
              <div>
                <p style={{ color: C.text, fontWeight: 800, fontSize: 15, margin: "0 0 3px" }}>{c.name}</p>
                <p style={{ color: C.textSub, fontSize: 12, margin: 0 }}>{c.phone || "Telefon yo'q"} · {c.address || "Manzil yo'q"}</p>
              </div>
            </div>
            {(c.debt || 0) > 0
              ? <span style={{ color: C.red, fontWeight: 700, fontSize: 13 }}>⚠️ {fmt(c.debt)} so'm</span>
              : <span style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>✅ Qarzsiz</span>}
          </div>
        </Card>
      ))}

      {!query && (
        <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>🔍</div>
          <p style={{ fontSize: 15 }}>Do'kon nomini kiriting</p>
        </div>
      )}
    </div>
  );
}


// ─── QAYTARMA ──────────────────────────────────────────────────────────
function QaytarmaPage({ user, orders, clients, products }) {
  const [searchQ, setSearchQ] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [selClient, setSelClient] = useState(null);
  const [selOrder, setSelOrder] = useState(null);
  const [returnItems, setReturnItems] = useState({});
  const [done, setDone] = useState(false);

  const isAdmin = user.role === "admin" || user.role === "super_admin";
  const myOrders = isAdmin ? orders : orders.filter(o => o.agent === user.name || o.agentId === user._key);
  const clientOrders = selClient ? myOrders.filter(o => o.customer === selClient.name) : [];
  const searchResults = searchQ.length > 0 ? clients.filter(c => c.name?.toLowerCase().includes(searchQ.toLowerCase())).slice(0, 8) : [];

  const setQty = (id, delta) => setReturnItems(p => {
    const q = Math.max(0, (p[id] || 0) + delta);
    if (q === 0) { const n = {...p}; delete n[id]; return n; }
    return {...p, [id]: q};
  });

  const totalReturn = selOrder ? (selOrder.cartItems||[]).reduce((s,i) => s + (returnItems[i.name]||0) * i.price, 0) : 0;

  const submit = () => {
    if (!selOrder || totalReturn === 0) return;
    const returnedItems = (selOrder.cartItems||[]).filter(i => returnItems[i.name] > 0).map(i => ({
      name: i.name, qty: returnItems[i.name], price: i.price, unit: i.unit
    }));

    // Qaytarma yozish
    push(ref(db, "returns"), {
      orderId: selOrder._key, customer: selOrder.customer,
      agent: user.name, date: new Date().toISOString().split("T")[0],
      items: returnedItems, total: totalReturn, createdAt: new Date().toISOString()
    });

    // Qoldiqni qaytarish
    const liveClient = clients.find(c => c.name === selOrder.customer);
    returnedItems.forEach(item => {
      if (liveClient?.products) {
        const p = Object.entries(liveClient.products).find(([k,v]) => v.name === item.name);
        if (p) update(ref(db, `clients/${liveClient._key}/products/${p[0]}`), { stock: (p[1].stock||0) + item.qty });
      } else {
        const p = products.find(x => x.name === item.name);
        if (p) update(ref(db, `products/${p._key}`), { stock: (p.stock||0) + item.qty });
      }
    });

    // Nasiyani kamaytirish
    if (liveClient && (liveClient.debt||0) > 0) {
      update(ref(db, `clients/${liveClient._key}`), { debt: Math.max(0, (liveClient.debt||0) - totalReturn) });
    }
    setDone(true);
  };

  if (done) return (
    <div style={{ textAlign:"center", padding:60 }}>
      <div style={{ fontSize:60, marginBottom:16 }}>✅</div>
      <h2 style={{ color:C.text, fontWeight:900, marginBottom:8 }}>Qaytarma qabul qilindi!</h2>
      <p style={{ color:C.green, fontWeight:700, fontSize:16 }}>{fmt(totalReturn)} so'm qaytarildi</p>
      <Btn onClick={() => { setDone(false); setSelClient(null); setSelOrder(null); setReturnItems({}); setSearchQ(""); }} style={{ marginTop:16 }}>Yangi qaytarma</Btn>
    </div>
  );

  const inp = { width:"100%", padding:"10px 14px", borderRadius:10, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:10 };

  return (
    <div style={{ paddingBottom:80 }}>
      <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:"0 0 16px" }}>📥 Qaytarma</h1>

      <Card style={{ marginBottom:14 }}>
        <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:14 }}>🔍 Do'kon tanlash</h3>
        {selClient ? (
          <div style={{ background:"#EFF6FF", border:`2px solid ${C.primary}`, borderRadius:10, padding:"12px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <p style={{ color:C.text, fontWeight:800, fontSize:15, margin:"0 0 3px" }}>{selClient.name}</p>
              <p style={{ color:C.textSub, fontSize:12, margin:0 }}>{selClient.phone}</p>
            </div>
            <button onClick={() => { setSelClient(null); setSelOrder(null); setReturnItems({}); setSearchQ(""); }} style={{ background:C.redBg, color:C.red, border:"none", borderRadius:8, padding:"4px 10px", cursor:"pointer", fontWeight:700 }}>✕</button>
          </div>
        ) : (
          <div style={{ position:"relative" }}>
            <input value={searchQ} onChange={e => { setSearchQ(e.target.value); setShowResults(true); }} onFocus={() => setShowResults(true)} placeholder="Do'kon nomini yozing..." style={{ ...inp, marginBottom:0, border:`2px solid ${C.primary}` }} />
            {showResults && searchResults.length > 0 && (
              <div style={{ position:"absolute", top:"100%", left:0, right:0, background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:10, zIndex:200, maxHeight:220, overflowY:"auto", boxShadow:"0 8px 24px rgba(0,0,0,0.12)", marginTop:4 }}>
                {searchResults.map(c => (
                  <div key={c._key} onClick={() => { setSelClient(c); setShowResults(false); setSearchQ(c.name); }} style={{ padding:"10px 14px", cursor:"pointer", borderBottom:`1px solid ${C.border}` }} onMouseEnter={e=>e.currentTarget.style.background="#F0F7FF"} onMouseLeave={e=>e.currentTarget.style.background="#fff"}>
                    <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 2px" }}>{c.name}</p>
                    <p style={{ color:C.textSub, fontSize:12, margin:0 }}>{c.phone}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {selClient && (
        <Card style={{ marginBottom:14 }}>
          <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:14 }}>📋 Buyurtma tanlang</h3>
          {clientOrders.length === 0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:20 }}>Buyurtma yo'q</p> :
            clientOrders.slice(0,10).map(o => (
              <div key={o._key} onClick={() => { setSelOrder(o); setReturnItems({}); }} style={{ padding:"10px 12px", borderRadius:10, cursor:"pointer", marginBottom:6, border:`2px solid ${selOrder?._key===o._key?C.primary:C.border}`, background:selOrder?._key===o._key?"#EFF6FF":"#fff" }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ color:C.primary, fontWeight:700, fontSize:13 }}>{o.id}</span>
                  <span style={{ color:C.text, fontWeight:700, fontSize:13 }}>{fmt(o.total)} so'm</span>
                </div>
                <p style={{ color:C.textSub, fontSize:11, margin:"3px 0 0" }}>{o.date} · {(o.cartItems||[]).length} mahsulot</p>
              </div>
            ))
          }
        </Card>
      )}

      {selOrder && (
        <Card style={{ marginBottom:14 }}>
          <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:14 }}>📦 Qaytariladigan mahsulotlar</h3>
          {(selOrder.cartItems||[]).map((item,i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
              <div>
                <p style={{ color:C.text, fontWeight:700, fontSize:13, margin:"0 0 2px" }}>{item.name}</p>
                <p style={{ color:C.textSub, fontSize:11, margin:0 }}>Buyurtma: {item.qty} {item.unit} · {fmt(item.price)} so'm</p>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <button onClick={() => setQty(item.name, -1)} style={{ width:28, height:28, borderRadius:8, border:`1.5px solid ${C.border}`, background:"#fff", cursor:"pointer", fontWeight:800, fontSize:16 }}>−</button>
                <span style={{ fontWeight:900, fontSize:16, color:returnItems[item.name]?C.red:C.textMuted, minWidth:20, textAlign:"center" }}>{returnItems[item.name]||0}</span>
                <button onClick={() => setQty(item.name, returnItems[item.name]<item.qty?1:0)} style={{ width:28, height:28, borderRadius:8, border:"none", background:C.red, color:"#fff", cursor:"pointer", fontWeight:800, fontSize:16 }}>+</button>
              </div>
            </div>
          ))}
          {totalReturn > 0 && (
            <div style={{ background:C.redBg, borderRadius:10, padding:"12px 14px", marginTop:12, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ color:C.red, fontWeight:800, fontSize:14 }}>Qaytarma summasi:</span>
              <span style={{ color:C.red, fontWeight:900, fontSize:16 }}>{fmt(totalReturn)} so'm</span>
            </div>
          )}
          <Btn full onClick={submit} disabled={totalReturn===0} style={{ marginTop:12 }} color={C.red}>✅ Qaytarmani tasdiqlash</Btn>
        </Card>
      )}
    </div>
  );
}

// ─── XARAJAT ──────────────────────────────────────────────────────────
function XarajatPage({ user, isAdmin }) {
  const [xarajatlar, setXarajatlar] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [nom, setNom] = useState("");
  const [summa, setSumma] = useState("");
  const [izoh, setIzoh] = useState("");

  useEffect(() => {
    onValue(ref(db, "xarajatlar"), snap => {
      const d = snap.val() || {};
      setXarajatlar(Object.entries(d).map(([k,v]) => ({...v, _key:k})).sort((a,b) => b.date > a.date ? 1:-1));
    });
  }, []);

  const save = () => {
    if (!nom || !summa) return;
    push(ref(db, "xarajatlar"), {
      nom, summa: +summa, izoh, agent: user.name, agentId: user._key || user.id,
      date: new Date().toISOString().split("T")[0], createdAt: new Date().toISOString()
    });
    setNom(""); setSumma(""); setIzoh(""); setShowForm(false);
  };

  const del = async (key) => { if(!(await msmConfirm("O'chirilsinmi?"))) return; set(ref(db, `xarajatlar/${key}`), null); };

  const myXarajatlar = isAdmin ? xarajatlar : xarajatlar.filter(x => x.agentId === (user._key || user.id) || x.agent === user.name);
  const totalToday = myXarajatlar.filter(x => x.date === new Date().toISOString().split("T")[0]).reduce((s,x) => s+(x.summa||0), 0);
  const totalMonth = myXarajatlar.filter(x => x.date?.startsWith(new Date().toISOString().slice(0,7))).reduce((s,x) => s+(x.summa||0), 0);

  const inp = { width:"100%", padding:"10px 14px", borderRadius:10, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:10 };

  return (
    <div style={{ paddingBottom:80 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:0 }}>🧾 Xarajatlar</h1>
        <Btn small onClick={() => setShowForm(!showForm)}>{showForm?"Bekor":"+ Xarajat"}</Btn>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
        <Stat label="Bugungi xarajat" value={fmt(totalToday)+" so'm"} icon="📅" color={C.orange} />
        <Stat label="Oylik xarajat" value={fmt(totalMonth)+" so'm"} icon="🗓️" color={C.red} />
      </div>

      {showForm && (
        <Card style={{ marginBottom:14, background:"#FFF7ED", border:`1.5px solid ${C.orange}44` }}>
          <h3 style={{ color:C.text, fontWeight:800, marginBottom:12, fontSize:15 }}>Yangi xarajat</h3>
          <input style={inp} placeholder="Xarajat nomi * (masalan: Benzin)" value={nom} onChange={e=>setNom(e.target.value)} />
          <input style={inp} type="number" placeholder="Summa (so'm) *" value={summa} onChange={e=>setSumma(e.target.value)} />
          <input style={inp} placeholder="Izoh (ixtiyoriy)" value={izoh} onChange={e=>setIzoh(e.target.value)} />
          <div style={{ display:"flex", gap:8 }}>
            <Btn full ghost onClick={() => setShowForm(false)}>Bekor</Btn>
            <Btn full onClick={save} disabled={!nom||!summa} color={C.orange}>✅ Saqlash</Btn>
          </div>
        </Card>
      )}

      {myXarajatlar.length === 0 ? (
        <div style={{ textAlign:"center", padding:60, color:C.textMuted }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🧾</div>
          <p>Xarajatlar yo'q</p>
        </div>
      ) : myXarajatlar.map(x => (
        <Card key={x._key} style={{ marginBottom:8 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{x.nom}</p>
              <p style={{ color:C.textSub, fontSize:11, margin:0 }}>{x.date} · {x.agent}</p>
              {x.izoh && <p style={{ color:C.textSub, fontSize:11, margin:"2px 0 0" }}>{x.izoh}</p>}
            </div>
            <div style={{ textAlign:"right", display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ color:C.red, fontWeight:800, fontSize:14 }}>{fmt(x.summa)} so'm</span>
              {isAdmin && <button onClick={() => del(x._key)} style={{ background:C.redBg, color:C.red, border:"none", borderRadius:6, padding:"3px 8px", cursor:"pointer", fontSize:12, fontWeight:700 }}>🗑</button>}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ─── SKLAD ──────────────────────────────────────────────────────────
const nameKey = (n) => String(n || "").toLowerCase().replace(/[\s.,'’ʻ`\-]/g, "");
function SkladRestoreCard({ skladProds, skladLog, clients, orders }) {
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState("");
  const have = new Set((skladProds || []).map(p => nameKey(p.name)));
  const byName = {};
  for (const l of (skladLog || [])) {
    const nm = (l.name || "").trim();
    if (!nm) continue;
    const k = nameKey(nm);
    (byName[k] = byName[k] || { name: nm, entries: [] }).entries.push(l);
  }
  // Narx taklifi: avval hamkorlar mahsulotlaridan, keyin eng yangi buyurtmalardan
  const hint = {};
  (clients || []).forEach(c => Object.values(c.products || {}).forEach(p => { const k = nameKey(p && p.name); if (k && Number(p.price) > 0 && !hint[k]) hint[k] = Number(p.price); }));
  [...(orders || [])].sort((x, y) => String(y.date || "").localeCompare(String(x.date || ""))).forEach(o => {
    const items = o.cartItems ? (Array.isArray(o.cartItems) ? o.cartItems : Object.values(o.cartItems)) : [];
    items.filter(Boolean).forEach(it => { const k = nameKey(it.name); const pr = parseFloat(it.price) || parseFloat(it.unitPrice) || 0; if (k && pr > 0 && !hint[k]) hint[k] = pr; });
  });
  const missing = Object.entries(byName).filter(([k]) => !have.has(k)).map(([k, g]) => {
    const e = g.entries; // eng yangisi birinchi
    const withNew = e.find(x => x.newStock != null);
    const base = withNew ? Number(withNew.newStock) || 0 : 0;
    const after = e.filter(x => x.type === "kirim" && x.newStock == null && (!withNew || (x.time || 0) > (withNew.time || 0))).reduce((s, x) => s + (Number(x.qty) || 0), 0);
    return { key: k, name: g.name, stock: base + after, unit: (e.find(x => x.unit) || {}).unit || "blok", cost: Number((e.find(x => Number(x.costPrice) > 0) || {}).costPrice) || 0, hint: hint[k] || 0 };
  }).sort((x, y) => x.name.localeCompare(y.name));
  if (!missing.length) return null;
  const setV = (k, f, v) => setVals({ ...vals, [k]: { ...(vals[k] || {}), [f]: v } });
  const priceOf = (m) => { const v = vals[m.key] || {}; return v.price !== undefined && v.price !== "" ? Number(v.price) || 0 : m.hint; };
  const stockOf = (m) => { const v = vals[m.key] || {}; return v.stock !== undefined && v.stock !== "" ? Number(v.stock) || 0 : m.stock; };
  const addOne = (m) => push(ref(db, "sklad"), { name: m.name, costPrice: m.cost, price: priceOf(m), weight: 0, unit: m.unit, qty: stockOf(m), stock: stockOf(m), minStock: 10, createdAt: ymdLocal(), restored: true });
  const restore = async (m) => {
    setBusy(m.key);
    try {
      await addOne(m);
      msmToast(priceOf(m) > 0 ? m.name + " tiklandi" : m.name + " tiklandi. Narx qo'yilmaguncha mijozlarga chiqmaydi", priceOf(m) > 0 ? "ok" : "info");
    } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); }
    setBusy("");
  };
  const withPrice = missing.filter(m => priceOf(m) > 0);
  const restoreAll = async () => {
    if (!withPrice.length) { msmToast("Narxi aniq mahsulot yo'q", "error"); return; }
    if (!(await msmConfirm(`Narxi topilgan ${withPrice.length} ta mahsulot tiklansinmi? Qolganlarini keyin o'zingiz qo'shasiz.`))) return;
    setBusy("all");
    try { for (const m of withPrice) await addOne(m); msmToast(withPrice.length + " ta mahsulot tiklandi", "ok"); }
    catch { msmToast("Xatolik. Ba'zilari tiklanmagan bo'lishi mumkin, sahifani yangilab qayta ko'ring", "error"); }
    setBusy("");
  };
  const mi = { padding: "7px 10px", borderRadius: 8, border: `1.5px solid ${C.border}`, fontSize: 13, outline: "none", color: C.text, background: "#fff", fontFamily: "inherit", width: 110, boxSizing: "border-box" };
  return (
    <Card style={{ marginBottom: 14, background: C.yellowBg, border: `1.5px solid ${C.yellow}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div>
          <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: C.text }}>⚠️ Logda bor, skladda yo'q mahsulotlar: {missing.length} ta</p>
          <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>Ular ilova va botda chiqmaydi. Narxi topilgani: {withPrice.length} ta.</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {open && withPrice.length > 0 && <Btn small color={C.green} onClick={restoreAll} disabled={busy === "all"}>{busy === "all" ? "..." : `♻️ Narxi borlarni tiklash (${withPrice.length})`}</Btn>}
          <Btn small onClick={() => setOpen(!open)}>{open ? "Yopish" : "Ko'rish va tiklash"}</Btn>
        </div>
      </div>
      {open && missing.map(m => (
        <div key={m.key} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "10px 0", borderTop: `1px solid ${C.border}`, marginTop: 10 }}>
          <div style={{ flex: 1, minWidth: 140 }}>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: C.text }}>{m.name}</p>
            <p style={{ margin: 0, fontSize: 11, color: C.textSub }}>{m.unit}{m.cost ? " · xarid " + fmt(m.cost) : ""}{m.hint ? " · narx taklifi: " + fmt(m.hint) : " · narx topilmadi"}</p>
          </div>
          <input type="number" placeholder="Sotuv narxi" value={(vals[m.key] || {}).price !== undefined ? vals[m.key].price : (m.hint || "")} onChange={e => setV(m.key, "price", e.target.value)} style={mi} />
          <input type="number" placeholder={"Qoldiq: " + m.stock} value={(vals[m.key] || {}).stock || ""} onChange={e => setV(m.key, "stock", e.target.value)} style={{ ...mi, width: 100 }} />
          <Btn small color={C.green} onClick={() => restore(m)} disabled={busy === m.key || busy === "all"}>{busy === m.key ? "..." : "♻️ Tiklash"}</Btn>
        </div>
      ))}
    </Card>
  );
}
function SkladPage({ clients, products, orders }) {
  const [selType, setSelType] = useState("incoming");
  const [showForm, setShowForm] = useState(false);
  const [skladProds, setSkladProds] = useState([]);
  const [spName, setSpName] = useState("");
  const [spCost, setSpCost] = useState("");
  const [spPrice, setSpPrice] = useState("");
  const [spWeight, setSpWeight] = useState("");
  const [spUnit, setSpUnit] = useState("blok");
  const [spQty, setSpQty] = useState("");
  const [spImg, setSpImg] = useState(null);
  const [spMinStock, setSpMinStock] = useState("10");
  const [skladLog, setSkladLog] = useState([]);
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    onValue(ref(db, "sklad"), snap => {
      const d = snap.val()||{};
      const prods = Object.entries(d).map(([k,v])=>({...v,_key:k}));
      setSkladProds(prods);
    });
    onValue(ref(db, "sklad_log"), snap => {
      const d = snap.val()||{};
      setSkladLog(Object.entries(d).map(([k,v])=>({...v,_key:k})).sort((a,b)=>b.time-a.time));
    });
  }, []);

  const saveSkladProd = async () => {
    if (!spName || !spCost || !spImg) return;
    try {
      await push(ref(db, "sklad"), {
        name: spName, img: spImg, costPrice: +spCost, price: +spPrice||0, weight: +spWeight||0,
        unit: spUnit, qty: +spQty||0, stock: +spQty||0, minStock: +spMinStock||10,
        createdAt: new Date().toISOString().split("T")[0]
      });
      // Kirim logi
      await push(ref(db, "sklad_log"), {
        type: "kirim", name: spName, qty: +spQty||0, unit: spUnit,
        costPrice: +spCost, time: Date.now(), date: new Date().toISOString().split("T")[0], by: "Admin"
      });
      // Barcha hamkorlarga avtomatik qo'shish — Firebase dan to'g'ridan olamiz
      if (+spPrice > 0) {
        const clientsSnap = await get(ref(db, "clients"));
        const clientsData = clientsSnap.val() || {};
        for (const [ck, cv] of Object.entries(clientsData)) {
          const existing = cv.products ? Object.values(cv.products).find(p => (p.name||"").toLowerCase() === spName.toLowerCase()) : null;
          if (!existing) {
            await push(ref(db, `clients/${ck}/products`), {
              name: spName, costPrice: +spCost, price: +spPrice, unit: spUnit,
              stock: 0, weight: +spWeight||0, minStock: 0,
              createdAt: new Date().toISOString().split("T")[0]
            });
          }
        }
      }
      setSpName(""); setSpCost(""); setSpPrice(""); setSpWeight(""); setSpUnit("blok"); setSpQty(""); setSpImg(null);
      setShowForm(false);
    } catch(e) {
      alert("Xato: " + e.message);
    }
  };

  const delSkladProd = async (key) => {
    if(!(await msmConfirm("O'chirilsinmi? Bu hamkorlardan ham o'chadi!"))) return;
    const prod = skladProds.find(p => p._key === key);
    set(ref(db, `sklad/${key}`), null);
    // Hamkorlardan ham o'chirish
    if (prod) {
      const clientsSnap = await get(ref(db, "clients"));
      const clientsData = clientsSnap.val() || {};
      for (const [ck, cv] of Object.entries(clientsData)) {
        if (!cv.products) continue;
        for (const [pk, pv] of Object.entries(cv.products)) {
          if ((pv.name||"").trim().toLowerCase() === (prod.name||"").trim().toLowerCase()) {
            await set(ref(db, `clients/${ck}/products/${pk}`), null);
          }
        }
      }
    }
  };

  // Barcha do'konlarning mahsulotlari
  const allShopProds = [];
  clients.forEach(c => {
    if (c.products) {
      Object.entries(c.products).forEach(([k,p]) => {
        allShopProds.push({...p, _key:k, shopName:c.name, shopKey:c._key});
      });
    }
  });

  // Kelgan yuk — sklad mahsulotlaridan
  const totalInQty = skladProds.reduce((s,p) => s+(p.qty||0), 0);
  const totalInKg = skladProds.reduce((s,p) => s+(p.qty||0)*(p.weight||0), 0);
  const totalInCost = skladProds.reduce((s,p) => s+(p.qty||0)*(p.costPrice||0), 0);

  // Qolgan yuk — do'konlardagi qoldiq
  const totalStockValue = allShopProds.reduce((s,p) => s+(p.stock||0)*p.price, 0);
  const totalCostValue = allShopProds.reduce((s,p) => s+(p.stock||0)*(p.costPrice||0), 0);
  const totalStockKg = allShopProds.reduce((s,p) => s+(p.stock||0)*(p.weight||0), 0);
  const totalStockQty = allShopProds.reduce((s,p) => s+(p.stock||0), 0);
  // Haqiqiy foyda: sotilgan buyurtmalar asosida (sotish narxi - xarid narxi) * miqdor
  const totalProfit = orders.filter(o => o.status !== "cancelled").reduce((sum, o) => {
    let items = [];
    if (o.cartItems) { items = Array.isArray(o.cartItems) ? o.cartItems : Object.values(o.cartItems); }
    return sum + items.filter(Boolean).reduce((s, item) => {
      const sellPrice = parseFloat(item.price) || parseFloat(item.unitPrice) || 0;
      const qty = parseFloat(item.qty) || 0;
      let cost = parseFloat(item.costPrice) > 0 ? parseFloat(item.costPrice) : 0;
      if (cost <= 0) { const f = allShopProds.find(p => (p.name||"").toLowerCase() === (item.name||"").toLowerCase()); if (f) cost = f.costPrice || 0; }
      if (cost <= 0 || sellPrice <= 0 || qty <= 0) return s;
      return s + (sellPrice - cost) * qty;
    }, 0);
  }, 0);

  const inp = { width:"100%", padding:"10px 12px", borderRadius:8, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:10 };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:0 }}>🏭 Sklad</h1>
        <Btn small onClick={()=>setShowForm(!showForm)}>{showForm?"Bekor":"+ Mahsulot qo'shish"}</Btn>
      </div>
      <SkladRestoreCard skladProds={skladProds} skladLog={skladLog} clients={clients} orders={orders} />

      {showForm && (
        <Card style={{ marginBottom:14, background:"#F0F7FF", border:`1.5px solid ${C.primary}44` }}>
          <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:"0 0 12px" }}>Omborga kelgan mahsulot</h3>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            <input style={inp} placeholder="Mahsulot nomi *" value={spName} onChange={e=>setSpName(e.target.value)} />
            <input style={inp} type="number" placeholder="Xarid narxi (so'm) *" value={spCost} onChange={e=>setSpCost(e.target.value)} />
            <input style={inp} type="number" placeholder="🏪 Sotish narxi (so'm)" value={spPrice} onChange={e=>setSpPrice(e.target.value)} />
            <input style={inp} type="number" placeholder="Nechta keldi (dona/blok) *" value={spQty} onChange={e=>setSpQty(e.target.value)} />
            <div style={{ position:"relative" }}>
              <input style={{...inp, paddingRight:34}} type="number" placeholder="Vazni" value={spWeight} onChange={e=>setSpWeight(e.target.value)} />
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", color:C.primary, fontWeight:800, fontSize:12 }}>kg</span>
            </div>
            <select style={inp} value={spUnit} onChange={e=>setSpUnit(e.target.value)}>
              <option>blok</option><option>dona</option><option>kg</option>
            </select>
          </div>
          {spCost && spQty && +spCost>0 && +spQty>0 && (
            <div style={{ background:C.greenBg, borderRadius:8, padding:"8px 12px", marginBottom:10 }}>
              <p style={{ color:C.green, fontSize:12, fontWeight:700, margin:0 }}>
                Jami xarid qiymati: {fmt(+spCost * +spQty)} so'm
                {spWeight && +spWeight>0 ? ` · Jami vazn: ${(+spQty * +spWeight).toFixed(1)} kg` : ""}
              </p>
            </div>
          )}
          <ProductImagePicker value={spImg} onChange={setSpImg} />
          <Btn full onClick={saveSkladProd} disabled={!spName||!spCost||!spImg}>✅ Saqlash</Btn>
        </Card>
      )}

      {/* Kelgan yuk statistika */}
      <Card style={{ marginBottom:14, borderTop:`3px solid ${C.primary}` }}>
        <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:"0 0 12px" }}>📥 Kelgan yuk</h3>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:10 }}>
          {[
            {l:"Mahsulot turlari", v:skladProds.length+" xil", c:C.primary},
            {l:"Jami miqdor", v:totalInQty+" dona/blok", c:C.blue},
            {l:"Jami vazn", v:totalInKg.toFixed(1)+" kg", c:C.orange},
            {l:"Jami qiymat", v:fmt(totalInCost)+" so'm", c:C.green},
          ].map(s=>(
            <div key={s.l} style={{ background:"#F8FAFF", borderRadius:10, padding:"10px 12px" }}>
              <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px", textTransform:"uppercase" }}>{s.l}</p>
              <p style={{ color:s.c, fontSize:13, fontWeight:900, margin:0 }}>{s.v}</p>
            </div>
          ))}
        </div>
        <div style={{ marginTop:12 }}>
          {skladProds.map(p=>{
            const curStock = p.stock||p.qty||0;
            const isLow = curStock <= (p.minStock||10);
            return (
            <div key={p._key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${C.border}`, background: isLow ? "#FFF5F5" : "transparent" }}>
              <div style={{ marginRight:10, textAlign:"center", flexShrink:0 }}>
                <div style={{ width:52, height:52, borderRadius:10, overflow:"hidden", background:"#F1F5F9", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {p.img ? <img src={p.img} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} /> : <span style={{ fontSize:24 }}>💧</span>}
                </div>
                <ProductImageEditButton path={`sklad/${p._key}`} img={p.img} name={p.name} />
              </div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
                  <input
                    type="text"
                    defaultValue={p.name}
                    key={"name-"+p._key}
                    onBlur={async e => { const v = e.target.value.trim(); if(v && v !== p.name) {
                      const oldName = p.name;
                      update(ref(db, `sklad/${p._key}`), {name: v});
                      // Hamkorlarda ham nomini o'zgartirish
                      const clientsSnap = await get(ref(db, "clients"));
                      const clientsData = clientsSnap.val() || {};
                      for (const [ck, cv] of Object.entries(clientsData)) {
                        if (!cv.products) continue;
                        for (const [pk, pv] of Object.entries(cv.products)) {
                          if ((pv.name||"").trim().toLowerCase() === (oldName||"").trim().toLowerCase()) {
                            await update(ref(db, `clients/${ck}/products/${pk}`), {name: v});
                          }
                        }
                      }
                    }}}
                    style={{ color:C.text, fontWeight:700, fontSize:13, border:"none", borderBottom:`1.5px solid ${C.border}`, background:"transparent", outline:"none", fontFamily:"inherit", flex:1, padding:"2px 4px" }}
                  />
                  {isLow && <span style={{ background:C.redBg, color:C.red, fontSize:10, fontWeight:700, padding:"2px 6px", borderRadius:10, whiteSpace:"nowrap" }}>⚠️ Kam!</span>}
                </div>
                <p style={{ color:C.textSub, fontSize:11, margin:"0 0 4px" }}>{p.createdAt} · {p.unit==="quti"?"blok":p.unit}</p>
                <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                  <span style={{ color:C.textSub, fontSize:11, fontWeight:600 }}>Qoldiq:</span>
                  <input type="number" defaultValue={curStock} key={"stk-"+p._key}
                    onBlur={e => {
                      const v = parseInt(e.target.value)||0;
                      const old = curStock;
                      update(ref(db, `sklad/${p._key}`), {stock: v, qty: v});
                      push(ref(db, "sklad_log"), { type: v>old?"kirim":"chiqim", name:p.name, qty:Math.abs(v-old), unit:p.unit, time:Date.now(), date:new Date().toISOString().split("T")[0], by:"Admin (qo'lda)", oldStock:old, newStock:v });
                    }}
                    style={{ width:70, padding:"3px 6px", borderRadius:6, border:`1.5px solid ${isLow?C.red:C.primary}`, fontSize:12, fontWeight:700, color:isLow?C.red:C.primary, textAlign:"center", outline:"none", fontFamily:"inherit" }}
                  />
                  <span style={{ color:C.textSub, fontSize:11 }}>{p.unit==="quti"?"blok":p.unit}</span>
                  <span style={{ color:C.textSub, fontSize:10 }}>min:</span>
                  <input type="number" defaultValue={p.minStock||10} key={"min-"+p._key}
                    onBlur={e => { const v = parseInt(e.target.value)||10; update(ref(db, `sklad/${p._key}`), {minStock: v}); }}
                    style={{ width:50, padding:"3px 6px", borderRadius:6, border:`1.5px solid ${C.border}`, fontSize:11, textAlign:"center", outline:"none", fontFamily:"inherit" }}
                  />
                </div>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{ textAlign:"right" }}>
                  <p style={{ color:C.primary, fontWeight:700, fontSize:13, margin:0 }}>{fmt(p.costPrice)} so'm/{p.unit==="quti"?"blok":p.unit||"birlik"}</p>
                  <p style={{ color:C.green, fontWeight:700, fontSize:11, margin:0 }}>{fmt(curStock*p.costPrice)} so'm jami</p>
                </div>
                <button onClick={()=>delSkladProd(p._key)} style={{ background:C.redBg, color:C.red, border:"none", borderRadius:6, padding:"4px 8px", cursor:"pointer", fontSize:12 }}>🗑</button>
              </div>
            </div>
          );})}
          {skladProds.length===0 && <p style={{ color:C.textMuted, textAlign:"center", padding:16 }}>Hali mahsulot kiritilmagan</p>}
        </div>
      </Card>

      {/* Kirim/Chiqim tarixi */}
      <Card style={{ marginBottom:14, borderTop:`3px solid ${C.orange}` }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:0 }}>📥 Kirim/Chiqim tarixi</h3>
          <button onClick={()=>setShowLog(!showLog)} style={{ background:C.primary, color:"#fff", border:"none", borderRadius:8, padding:"5px 12px", fontSize:12, fontWeight:700, cursor:"pointer" }}>{showLog?"Yopish":"Ko'rish"}</button>
        </div>
        {showLog && (
          <div>
            {skladLog.length===0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:16 }}>Tarix yo'q</p> : skladLog.slice(0,50).map(l=>(
              <div key={l._key} style={{ display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:`1px solid ${C.border}` }}>
                <div>
                  <span style={{ background:l.type==="kirim"?C.greenBg:C.redBg, color:l.type==="kirim"?C.green:C.red, padding:"2px 8px", borderRadius:10, fontSize:10, fontWeight:700, marginRight:6 }}>{l.type==="kirim"?"📥 Kirim":"📤 Chiqim"}</span>
                  <span style={{ color:C.text, fontSize:12, fontWeight:600 }}>{l.name}</span>
                  <span style={{ color:C.textSub, fontSize:11, marginLeft:6 }}>· {l.by}</span>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{ color:l.type==="kirim"?C.green:C.red, fontWeight:700, fontSize:12, margin:0 }}>{l.type==="kirim"?"+":"-"}{l.qty} {l.unit||"blok"}</p>
                  <p style={{ color:C.textSub, fontSize:10, margin:0 }}>{l.date}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Qolgan yuk */}
      <Card style={{ marginBottom:14, borderTop:`3px solid ${C.green}` }}>
        <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:"0 0 12px" }}>📦 Qolgan yuk (do'konlardagi qoldiq)</h3>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:10, marginBottom:12 }}>
          {[
            {l:"Mahsulot turlari", v:allShopProds.length+" xil", c:C.primary},
            {l:"Jami qoldiq", v:totalStockQty+" dona/blok", c:C.blue},
            {l:"Jami vazn", v:totalStockKg.toFixed(1)+" kg", c:C.orange},
            {l:"Sotish qiymati", v:fmt(totalStockValue)+" so'm", c:C.green},
            {l:"Xarid qiymati", v:fmt(totalCostValue)+" so'm", c:C.blue},
            {l:"Potensial foyda", v:fmt(totalProfit)+" so'm", c:C.green},
          ].map(s=>(
            <div key={s.l} style={{ background:"#F8FAFF", borderRadius:10, padding:"10px 12px" }}>
              <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px", textTransform:"uppercase" }}>{s.l}</p>
              <p style={{ color:s.c, fontSize:13, fontWeight:900, margin:0 }}>{s.v}</p>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        <button onClick={() => setSelType("clients")} style={{ padding:"7px 16px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:12, background:selType==="clients"?C.primary:"#F1F5F9", color:selType==="clients"?"#fff":C.textSub, fontFamily:"inherit" }}>🏪 Do'konlar bo'yicha</button>
        <button onClick={() => setSelType("all")} style={{ padding:"7px 16px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:12, background:selType==="all"?C.primary:"#F1F5F9", color:selType==="all"?"#fff":C.textSub, fontFamily:"inherit" }}>📋 Barcha mahsulotlar</button>
      </div>

      {selType === "clients" && clients.filter(c=>c.products).map(c => {
        const prods = Object.entries(c.products||{}).map(([k,v])=>({...v,_key:k}));
        if (prods.length === 0) return null;
        const cTotal = prods.reduce((s,p)=>s+(p.stock||0)*p.price,0);
        return (
          <Card key={c._key} style={{ marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:0 }}>🏪 {c.name}</h3>
              <span style={{ color:C.green, fontWeight:700, fontSize:13 }}>{fmt(cTotal)} so'm</span>
            </div>
            {prods.map(p => (
              <div key={p._key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 0", borderBottom:`1px solid ${C.border}` }}>
                <div>
                  <p style={{ color:C.text, fontWeight:600, fontSize:13, margin:"0 0 2px" }}>{p.name}</p>
                  <div style={{ display:"flex", gap:10 }}>
                    {p.costPrice>0 && <span style={{ color:C.textSub, fontSize:11 }}>📦 Xarid: {fmt(p.costPrice)}</span>}
                    <span style={{ color:C.primary, fontSize:11, fontWeight:700 }}>🏪 Sotish: {fmt(p.price)}</span>
                    {p.costPrice>0 && <span style={{ color:C.green, fontSize:11, fontWeight:700 }}>+{fmt(p.price-p.costPrice)} ({Math.round((p.price-p.costPrice)/(p.costPrice||1)*100)}%)</span>}
                  </div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{ color:(p.stock||0)<=0?C.red:C.green, fontWeight:800, fontSize:14, margin:"0 0 1px" }}>{p.stock||0} {p.unit}</p>
                  {p.weight>0 && <p style={{ color:C.orange, fontSize:11, fontWeight:700, margin:"0 0 1px" }}>{((p.stock||0)*(p.weight||0)).toFixed(1)} kg</p>}
                  <p style={{ color:C.textSub, fontSize:11, margin:0 }}>{fmt((p.stock||0)*p.price)} so'm</p>
                </div>
              </div>
            ))}
          </Card>
        );
      })}

      {selType === "all" && (
        <Card>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:C.primary }}>
                  {["Mahsulot","Do'kon","Qoldiq","Xarid narxi","Sotish narxi","Foyda","Sklad qiymati"].map(h => (
                    <th key={h} style={{ padding:"8px 10px", color:"#fff", fontSize:11, fontWeight:700, textAlign:"left", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allShopProds.map((p,i) => (
                  <tr key={i} style={{ background:i%2===0?"#F8FAFF":"#fff" }}>
                    <td style={{ padding:"7px 10px", fontSize:12, fontWeight:600 }}>{p.name}</td>
                    <td style={{ padding:"7px 10px", fontSize:12, color:C.textSub }}>{p.shopName}</td>
                    <td style={{ padding:"7px 10px", fontSize:12, fontWeight:700, color:(p.stock||0)<=0?C.red:C.green }}>{p.stock||0} {p.unit}</td>
                    <td style={{ padding:"7px 10px", fontSize:12 }}>{fmt(p.costPrice)} so'm</td>
                    <td style={{ padding:"7px 10px", fontSize:12, fontWeight:700, color:C.primary }}>{fmt(p.price)} so'm</td>
                    <td style={{ padding:"7px 10px", fontSize:12, fontWeight:700, color:C.green }}>+{fmt(p.price-(p.costPrice||0))} ({p.costPrice?Math.round((p.price-p.costPrice)/p.costPrice*100):0}%)</td>
                    <td style={{ padding:"7px 10px", fontSize:12, fontWeight:700 }}>{fmt((p.stock||0)*p.price)} so'm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}


// ─── QAYTGAN YUK ──────────────────────────────────────────────────────
function ReturnsPage({ user, orders, clients, products }) {
  const [selOrder, setSelOrder] = useState(null);
  const [returnItems, setReturnItems] = useState({});
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);

  const isAgent = user.role === "sales_agent";
  const myOrders = isAgent
    ? orders.filter(o => (o.agentId===user.id||o.agentId===user._key||o.agent===user.name) && o.status==="delivered")
    : orders.filter(o => o.status==="delivered");

  const setQty = (name, delta, max) => {
    setReturnItems(prev => {
      const cur = prev[name] || 0;
      const next = Math.max(0, Math.min(max, cur + delta));
      if (next === 0) { const n={...prev}; delete n[name]; return n; }
      return { ...prev, [name]: next };
    });
  };

  const submitReturn = async () => {
    if (!selOrder || Object.keys(returnItems).length === 0) return;
    const returnData = {
      orderId: selOrder._key,
      orderRef: selOrder.id,
      customer: selOrder.customer,
      agent: user.name,
      agentId: user.id || user._key,
      date: new Date().toISOString().split("T")[0],
      reason,
      items: Object.entries(returnItems).map(([name, qty]) => {
        const item = (selOrder.cartItems||[]).find(i=>i.name===name);
        return { name, qty, price: item?.price||0, unit: item?.unit||"dona" };
      }),
      total: Object.entries(returnItems).reduce((s,[name,qty]) => {
        const item = (selOrder.cartItems||[]).find(i=>i.name===name);
        return s + qty*(item?.price||0);
      }, 0),
      createdAt: new Date().toISOString()
    };
    await push(ref(db, "returns"), returnData);

    // Qoldiqni qaytarish
    const clientData = clients.find(c => c.name===selOrder.customer);
    if (clientData?.products) {
      for (const [name, qty] of Object.entries(returnItems)) {
        const prod = Object.entries(clientData.products).find(([,p])=>p.name===name);
        if (prod) {
          const [pk, p] = prod;
          await update(ref(db, `clients/${clientData._key}/products/${pk}`), { stock: (p.stock||0)+qty });
        }
      }
    }

    // Nasiyani kamaytirish
    if (clientData && returnData.total > 0) {
      const newDebt = Math.max(0, (clientData.debt||0) - returnData.total);
      await update(ref(db, `clients/${clientData._key}`), { debt: newDebt });
    }

    setDone(true);
  };

  if (done) return (
    <div style={{ textAlign:"center", padding:60 }}>
      <div style={{ fontSize:60, marginBottom:16 }}>✅</div>
      <h2 style={{ color:C.text, fontWeight:900, fontSize:20, margin:"0 0 8px" }}>Qaytarish qayd qilindi!</h2>
      <Btn onClick={()=>{ setDone(false); setSelOrder(null); setReturnItems({}); setReason(""); }}>Yangi qaytarish</Btn>
    </div>
  );

  if (selOrder) return (
    <div style={{ paddingBottom:80 }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
        <Btn ghost onClick={()=>{ setSelOrder(null); setReturnItems({}); }}>← Orqaga</Btn>
        <h2 style={{ color:C.text, fontWeight:800, fontSize:17, margin:0 }}>📦 Qaytarish — {selOrder.customer}</h2>
      </div>
      <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:"14px", marginBottom:14 }}>
        {(selOrder.cartItems||[]).map((item,i)=>(
          <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${C.border}` }}>
            <div>
              <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 2px" }}>{item.name}</p>
              <p style={{ color:C.textSub, fontSize:12, margin:0 }}>Buyurtma: {item.qty} {item.unit} · {fmt(item.price)} so'm</p>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <button onClick={()=>setQty(item.name,-1,item.qty)} style={{ width:28, height:28, borderRadius:8, border:`1px solid ${C.border}`, background:"#fff", cursor:"pointer", fontWeight:800, fontSize:16 }}>−</button>
              <span style={{ fontWeight:900, fontSize:16, color:returnItems[item.name]?C.red:C.textMuted, minWidth:20, textAlign:"center" }}>{returnItems[item.name]||0}</span>
              <button onClick={()=>setQty(item.name,1,item.qty)} style={{ width:28, height:28, borderRadius:8, border:"none", background:C.red, color:"#fff", cursor:"pointer", fontWeight:800, fontSize:16 }}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:"14px", marginBottom:14 }}>
        <label style={{ color:C.textSub, fontSize:11, fontWeight:700, display:"block", marginBottom:6, textTransform:"uppercase" }}>Sabab</label>
        <input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Qaytarish sababi..." style={{ width:"100%", padding:"10px 12px", borderRadius:8, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box" }} />
      </div>
      {Object.keys(returnItems).length > 0 && (
        <div style={{ background:C.redBg, borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
          <p style={{ color:C.red, fontWeight:700, fontSize:13, margin:0 }}>
            Qaytariladi: {Object.entries(returnItems).map(([n,q])=>`${n}: ${q}`).join(", ")}
          </p>
        </div>
      )}
      <Btn full onClick={submitReturn} disabled={Object.keys(returnItems).length===0} color={C.red}>📦 Qaytarishni tasdiqlash</Btn>
    </div>
  );

  return (
    <div style={{ paddingBottom:80 }}>
      <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:"0 0 16px" }}>📦 Qaytgan yuk</h1>
      <p style={{ color:C.textSub, fontSize:13, marginBottom:14 }}>Yetkazilgan buyurtmalardan qaytarish:</p>
      {myOrders.length===0 ? <div style={{ textAlign:"center", padding:40, color:C.textMuted }}><div style={{ fontSize:40 }}>📭</div><p>Yetkazilgan buyurtma yo'q</p></div> :
        myOrders.slice(0,20).map(o=>(
          <div key={o._key} style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:"12px 14px", marginBottom:8, cursor:"pointer" }} onClick={()=>setSelOrder(o)}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 3px" }}>{o.customer}</p>
                <p style={{ color:C.textSub, fontSize:12, margin:0 }}>{o.date} · {o.agent}</p>
              </div>
              <div style={{ textAlign:"right" }}>
                <p style={{ color:C.green, fontWeight:800, fontSize:13, margin:"0 0 2px" }}>{fmt(o.total)} so'm</p>
                <span style={{ background:C.primary+"15", color:C.primary, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:6 }}>Qaytarish →</span>
              </div>
            </div>
          </div>
        ))
      }
    </div>
  );
}

// ─── XARAJATLAR ──────────────────────────────────────────────────────
function ExpensesPage({ user }) {
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("benzin");

  const isAgent = user.role === "sales_agent";

  useEffect(() => {
    const path = isAgent ? `expenses/${user._key||user.id}` : "expenses";
    onValue(ref(db, path), snap => {
      const data = snap.val()||{};
      if (isAgent) {
        setExpenses(Object.values(data).flat ? Object.entries(data).map(([k,v])=>({...v,_key:k})) : []);
      } else {
        const all = [];
        Object.entries(data).forEach(([uid, items]) => {
          if (typeof items === "object" && !items.amount) {
            Object.entries(items).forEach(([k,v]) => all.push({...v,_key:k,userId:uid}));
          }
        });
        setExpenses(all.sort((a,b)=>b.date>a.date?1:-1));
      }
    });
  }, [user]);

  const save = async () => {
    if (!amount || !desc) return;
    await push(ref(db, `expenses/${user._key||user.id}`), {
      amount: +amount, desc, category,
      agent: user.name, date: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString()
    });
    setAmount(""); setDesc(""); setCategory("benzin"); setShowForm(false);
  };

  const cats = { benzin:"⛽ Benzin", yol:"🛣️ Yo'l puli", ovqat:"🍽️ Ovqat", boshqa:"📌 Boshqa" };
  const myExpenses = isAgent ? expenses : expenses;
  const totalToday = myExpenses.filter(e=>e.date===new Date().toISOString().split("T")[0]).reduce((s,e)=>s+(e.amount||0),0);
  const totalMonth = myExpenses.filter(e=>e.date?.slice(0,7)===new Date().toISOString().slice(0,7)).reduce((s,e)=>s+(e.amount||0),0);

  return (
    <div style={{ paddingBottom:80 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:0 }}>🧾 Xarajatlar</h1>
        <Btn small onClick={()=>setShowForm(!showForm)}>{showForm?"Bekor":"+ Qo'shish"}</Btn>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
        <div style={{ background:C.redBg, borderRadius:12, padding:"12px 14px", textAlign:"center" }}>
          <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px" }}>BUGUN</p>
          <p style={{ color:C.red, fontSize:16, fontWeight:900, margin:0 }}>{fmt(totalToday)} so'm</p>
        </div>
        <div style={{ background:C.orangeBg, borderRadius:12, padding:"12px 14px", textAlign:"center" }}>
          <p style={{ color:C.textSub, fontSize:10, fontWeight:700, margin:"0 0 4px" }}>BU OY</p>
          <p style={{ color:C.orange, fontSize:16, fontWeight:900, margin:0 }}>{fmt(totalMonth)} so'm</p>
        </div>
      </div>

      {showForm && (
        <div style={{ background:C.card, borderRadius:12, border:`1.5px solid ${C.primary}44`, padding:"14px", marginBottom:14 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
            <input type="number" placeholder="Summa *" value={amount} onChange={e=>setAmount(e.target.value)}
              style={{ padding:"10px 12px", borderRadius:8, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit" }} />
            <select value={category} onChange={e=>setCategory(e.target.value)}
              style={{ padding:"10px 12px", borderRadius:8, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit" }}>
              {Object.entries(cats).map(([k,v])=><option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <input placeholder="Izoh *" value={desc} onChange={e=>setDesc(e.target.value)}
            style={{ width:"100%", padding:"10px 12px", borderRadius:8, border:`1.5px solid ${C.border}`, fontSize:14, outline:"none", color:C.text, background:"#F8FAFF", fontFamily:"inherit", boxSizing:"border-box", marginBottom:10 }} />
          <Btn full onClick={save} disabled={!amount||!desc}>✅ Saqlash</Btn>
        </div>
      )}

      {myExpenses.length===0 ? <div style={{ textAlign:"center", padding:40, color:C.textMuted }}><div style={{ fontSize:40 }}>🧾</div><p>Xarajat yo'q</p></div> :
        myExpenses.slice(0,30).map((e,i)=>(
          <div key={i} style={{ background:C.card, borderRadius:10, border:`1px solid ${C.border}`, padding:"10px 14px", marginBottom:6 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <p style={{ color:C.text, fontWeight:700, fontSize:13, margin:"0 0 2px" }}>{cats[e.category]||e.category} — {e.desc}</p>
                <p style={{ color:C.textSub, fontSize:11, margin:0 }}>{e.date}{!isAgent&&e.agent ? ` · ${e.agent}` : ""}</p>
              </div>
              <span style={{ color:C.red, fontWeight:800, fontSize:14 }}>{fmt(e.amount)} so'm</span>
            </div>
          </div>
        ))
      }
    </div>
  );
}

// ─── KALENDAR ────────────────────────────────────────────────────────
function CalendarPage({ orders }) {
  const today = new Date();
  const [selYear, setSelYear] = useState(today.getFullYear());
  const [selMonth, setSelMonth] = useState(today.getMonth());
  const [selDate, setSelDate] = useState(today.toISOString().split("T")[0]);

  const daysInMonth = new Date(selYear, selMonth+1, 0).getDate();
  const firstDay = new Date(selYear, selMonth, 1).getDay();

  const ordersByDate = {};
  orders.forEach(o => {
    if (!o.date) return;
    if (!ordersByDate[o.date]) ordersByDate[o.date] = [];
    ordersByDate[o.date].push(o);
  });

  const selOrders = ordersByDate[selDate] || [];
  const selTotal = selOrders.reduce((s,o) => s+(o.total||0), 0);
  const months = ["Yanvar","Fevral","Mart","Aprel","May","Iyun","Iyul","Avgust","Sentabr","Oktabr","Noyabr","Dekabr"];
  const days = ["Du","Se","Ch","Pa","Ju","Sh","Ya"];

  const prevMonth = () => { if(selMonth===0){setSelMonth(11);setSelYear(y=>y-1);}else setSelMonth(m=>m-1); };
  const nextMonth = () => { if(selMonth===11){setSelMonth(0);setSelYear(y=>y+1);}else setSelMonth(m=>m+1); };

  return (
    <div style={{ paddingBottom:80 }}>
      <h1 style={{ fontSize:20, fontWeight:900, color:C.text, margin:"0 0 16px" }}>📅 Kalendar</h1>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12, background:C.card, borderRadius:12, padding:"12px 16px", border:`1px solid ${C.border}` }}>
        <button onClick={prevMonth} style={{ background:C.primary+"20", border:"none", borderRadius:8, width:36, height:36, cursor:"pointer", fontSize:20, color:C.primary, fontWeight:900 }}>‹</button>
        <span style={{ color:C.text, fontWeight:800, fontSize:16 }}>{months[selMonth]} {selYear}</span>
        <button onClick={nextMonth} style={{ background:C.primary+"20", border:"none", borderRadius:8, width:36, height:36, cursor:"pointer", fontSize:20, color:C.primary, fontWeight:900 }}>›</button>
      </div>
      <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:12, marginBottom:16 }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, marginBottom:6 }}>
          {days.map(d => <div key={d} style={{ textAlign:"center", fontSize:11, fontWeight:700, color:C.textSub, padding:"4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
          {Array.from({length: firstDay===0?6:firstDay-1}).map((_,i) => <div key={"e"+i} />)}
          {Array.from({length: daysInMonth}).map((_,i) => {
            const day = i+1;
            const dateStr = `${selYear}-${String(selMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const dayOrders = ordersByDate[dateStr] || [];
            const isToday = dateStr === today.toISOString().split("T")[0];
            const isSel = dateStr === selDate;
            const hasOrders = dayOrders.length > 0;
            return (
              <div key={day} onClick={() => setSelDate(dateStr)}
                style={{ textAlign:"center", padding:"6px 2px", borderRadius:8, cursor:"pointer",
                  background: isSel ? C.primary : isToday ? C.primary+"25" : hasOrders ? C.green+"20" : "transparent",
                  border: `2px solid ${isSel ? C.primary : isToday ? C.primary : "transparent"}` }}>
                <div style={{ fontSize:13, fontWeight:700, color: isSel ? "#fff" : isToday ? C.primary : C.text }}>{day}</div>
                {hasOrders && <div style={{ fontSize:9, fontWeight:800, color: isSel?"#fff":C.green }}>{dayOrders.length}</div>}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <h3 style={{ color:C.text, fontWeight:800, fontSize:14, margin:0 }}>📋 {selDate}</h3>
        {selOrders.length > 0 && <span style={{ color:C.green, fontWeight:800, fontSize:13 }}>{fmt(selTotal)} so'm</span>}
      </div>
      {selOrders.length === 0 ? (
        <div style={{ textAlign:"center", padding:30, color:C.textMuted }}>
          <div style={{ fontSize:36 }}>📭</div>
          <p>Bu kunda buyurtma yo'q</p>
        </div>
      ) : selOrders.map(o => (
        <div key={o._key} style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:"12px 14px", marginBottom:8 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
            <span style={{ color:C.primary, fontWeight:800, fontSize:13 }}>{o.id}</span>
            <StatusBadge status={o.status} />
          </div>
          <p style={{ color:C.text, fontWeight:700, fontSize:14, margin:"0 0 2px" }}>{o.customer}</p>
          <div style={{ display:"flex", justifyContent:"space-between" }}>
            <span style={{ color:C.textSub, fontSize:12 }}>👤 {o.agent}</span>
            <span style={{ color:C.text, fontWeight:800, fontSize:13 }}>{fmt(o.total)} so'm</span>
          </div>
        </div>
      ))}
    </div>
  );
}
// ─── AI ASSISTANT ──────────────────────────────────────────────────────
function AIAssistant({ orders, clients, products }) {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Salom! Men MSMUZ AI yordamchisiman 🤖\n\nSizga yordam bera olaman:\n• 📊 Sotuv tahlili\n• 💰 Foyda hisoblash\n• 📦 Sklad holati\n• 🤝 Hamkorlar ma'lumoti\n• 💡 Biznes maslahati\n\nSavol bering!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const buildContext = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    const todayOrders = orders.filter(o => o.date === todayStr);
    const todayTotal = todayOrders.reduce((s,o) => s+o.total, 0);
    const totalNasiya = clients.reduce((s,c) => s+(c.debt||0), 0);
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];
    const monthOrders = orders.filter(o => (o.date||"") >= monthStart);
    const monthTotal = monthOrders.reduce((s,o) => s+o.total, 0);
    const topClients = [...clients].sort((a,b) => (b.debt||0)-(a.debt||0)).slice(0,5);
    const prodStats = {};
    orders.forEach(o => {
      (o.cartItems||[]).forEach(i => {
        if (!prodStats[i.name]) prodStats[i.name] = {qty:0, total:0};
        prodStats[i.name].qty += i.qty||0;
        prodStats[i.name].total += (i.qty||0)*(i.price||0);
      });
    });
    const topProds = Object.entries(prodStats).sort((a,b)=>b[1].total-a[1].total).slice(0,5);
    return `Sen MSMUZ suv kompaniyasining AI yordamchisisisan. O'zbek tilida javob ber.

HOZIRGI MA'LUMOTLAR:
- Bugungi sotuv: ${fmt(todayTotal)} so'm (${todayOrders.length} buyurtma)
- Bu oylik sotuv: ${fmt(monthTotal)} so'm (${monthOrders.length} buyurtma)
- Jami hamkorlar: ${clients.length} ta
- Jami nasiya: ${fmt(totalNasiya)} so'm
- Jami buyurtmalar: ${orders.length} ta

TOP 5 HAMKORLAR (nasiya bo'yicha):
${topClients.map((c,i) => `${i+1}. ${c.name}: ${fmt(c.debt||0)} so'm qarz`).join("\n")}

TOP 5 MAHSULOTLAR (sotuv bo'yicha):
${topProds.map(([n,v],i) => `${i+1}. ${n}: ${v.qty} blok, ${fmt(v.total)} so'm`).join("\n")}

Qisqa, aniq va foydali javob ber. Emoji ishlat.`;
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildContext(),
          messages: [
            ...messages.filter(m => m.role !== "assistant" || messages.indexOf(m) > 0).map(m => ({ role: m.role, content: m.content })),
            { role: "user", content: userMsg }
          ]
        })
      });
      const data = await response.json();
      const reply = data.content?.[0]?.text || "Xatolik yuz berdi";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch(e) {
      setMessages(prev => [...prev, { role: "assistant", content: "❌ Xatolik: " + e.message }]);
    }
    setLoading(false);
  };

  const quickBtns = [
    "📊 Bugungi sotuv qancha?",
    "💰 Bu oyda foyda qancha?",
    "⚠️ Eng ko'p nasiyasi borlar?",
    "📦 Sklad holati?",
    "🏆 Eng ko'p sotilgan mahsulot?",
    "💡 Biznesni yaxshilash uchun tavsiya ber"
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"calc(100vh - 120px)" }}>
      <h1 style={{ fontSize:22, fontWeight:900, color:"#7C3AED", margin:"0 0 16px" }}>🤖 AI Yordamchi</h1>

      {/* Tez savollar */}
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:12 }}>
        {quickBtns.map((btn,i) => (
          <button key={i} onClick={() => { setInput(btn); }}
            style={{ background:"#F5F3FF", color:"#7C3AED", border:"1.5px solid #7C3AED33", borderRadius:20, padding:"5px 12px", fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
            {btn}
          </button>
        ))}
      </div>

      {/* Xabarlar */}
      <div style={{ flex:1, overflowY:"auto", background:"#F8FAFF", borderRadius:14, padding:14, marginBottom:12, border:`1px solid ${C.border}` }}>
        {messages.map((m,i) => (
          <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start", marginBottom:10 }}>
            <div style={{
              maxWidth:"80%", padding:"10px 14px", borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",
              background:m.role==="user"?"#7C3AED":"#fff",
              color:m.role==="user"?"#fff":C.text,
              boxShadow:"0 2px 8px rgba(0,0,0,0.08)",
              fontSize:13, fontWeight:500, whiteSpace:"pre-wrap", lineHeight:1.5
            }}>
              {m.role==="assistant" && <span style={{ fontSize:16, marginRight:6 }}>🤖</span>}
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", justifyContent:"flex-start", marginBottom:10 }}>
            <div style={{ background:"#fff", padding:"10px 16px", borderRadius:"16px 16px 16px 4px", boxShadow:"0 2px 8px rgba(0,0,0,0.08)" }}>
              <span style={{ fontSize:16 }}>🤖</span> <span style={{ color:C.textSub, fontSize:13 }}>Yozayapti...</span>
              <span style={{ display:"inline-block", animation:"pulse 1s infinite" }}>●●●</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display:"flex", gap:8 }}>
        <input
          value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()}
          placeholder="Savol yozing... (Enter bosing)"
          style={{ flex:1, padding:"12px 16px", borderRadius:12, border:`1.5px solid #7C3AED44`, fontSize:13, outline:"none", fontFamily:"inherit", background:"#fff" }}
        />
        <button onClick={send} disabled={loading||!input.trim()}
          style={{ background:loading?"#ccc":"#7C3AED", color:"#fff", border:"none", borderRadius:12, padding:"12px 20px", fontSize:16, cursor:loading?"not-allowed":"pointer", fontWeight:700 }}>
          {loading?"⏳":"📤"}
        </button>
      </div>
    </div>
  );
}

// ─── OWNER PANEL ──────────────────────────────────────────────────────
function OwnerDashboard({ orders, clients }) {
  const [users, setUsers] = useState([]);
  useEffect(() => { onValue(ref(db,"users"), snap => { const d=snap.val()||{}; setUsers(Object.entries(d).map(([k,v])=>({...v,_key:k})).filter(u=>u.role!=="owner")); }); }, []);
  const todayStr = new Date().toISOString().split("T")[0];
  const todayOrders = orders.filter(o=>o.date===todayStr);
  const todayTotal = todayOrders.reduce((s,o)=>s+o.total,0);
  const totalDebt = clients.reduce((s,c)=>s+(c.debt||0),0);
  return (
    <div>
      <h1 style={{fontSize:22,fontWeight:900,color:"#7C3AED",margin:"0 0 16px"}}>👑 Nozimjonning paneli</h1>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:12,marginBottom:20}}>
        {[
          {l:"Bugungi sotuv",v:fmt(todayTotal)+" so'm",c:"#7C3AED",i:"💰"},
          {l:"Buyurtmalar",v:orders.length,c:C.primary,i:"📋"},
          {l:"Hamkorlar",v:clients.length,c:C.green,i:"🤝"},
          {l:"Ishchilar",v:users.length,c:C.orange,i:"👷"},
          {l:"Jami nasiya",v:fmt(totalDebt)+" so'm",c:C.red,i:"⚠️"},
        ].map(s=>(
          <div key={s.l} style={{background:"#fff",borderRadius:14,padding:"14px 16px",boxShadow:"0 2px 8px rgba(0,0,0,0.07)",borderTop:`3px solid ${s.c}`}}>
            <p style={{color:C.textSub,fontSize:11,fontWeight:700,textTransform:"uppercase",margin:"0 0 6px"}}>{s.i} {s.l}</p>
            <p style={{color:s.c,fontSize:18,fontWeight:900,margin:0}}>{s.v}</p>
          </div>
        ))}
      </div>
      <div style={{background:"#fff",borderRadius:14,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,0.07)"}}>
        <h3 style={{color:C.text,fontWeight:800,fontSize:14,margin:"0 0 12px"}}>👷 Ishchilar</h3>
        {users.map(u=>(
          <div key={u._key} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
            <div>
              <p style={{color:C.text,fontWeight:700,fontSize:13,margin:0}}>{u.name}</p>
              <p style={{color:C.textSub,fontSize:11,margin:0}}>{u.phone}</p>
            </div>
            <span style={{background:ROLE_COLORS[u.role]+"20",color:ROLE_COLORS[u.role],padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,alignSelf:"center"}}>{ROLE_LABELS[u.role]||u.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function OwnerMessages() {
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState("");
  const [to, setTo] = useState("all");
  const [sent, setSent] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [imgBase64, setImgBase64] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  useEffect(() => {
    onValue(ref(db,"users"), snap => { const d=snap.val()||{}; setUsers(Object.entries(d).map(([k,v])=>({...v,_key:k})).filter(u=>u.role!=="owner")); });
    onValue(ref(db,"owner_messages"), snap => { const d=snap.val()||{}; setMsgs(Object.entries(d).map(([k,v])=>({...v,_key:k})).sort((a,b)=>b.time-a.time)); });
  }, []);
  const pickImg = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => { setImgBase64(ev.target.result); setImgPreview(ev.target.result); };
    r.readAsDataURL(f);
  };
  const sendMsg = async () => {
    if (!msg.trim() && !imgBase64) return;
    await push(ref(db,"owner_messages"), { text:msg, img:imgBase64||null, to, time:Date.now(), date:new Date().toISOString().split("T")[0], from:"Rahbariyat" });
    setMsg(""); setImgBase64(null); setImgPreview(null); setSent(true); setTimeout(()=>setSent(false),2000);
  };
  const delMsg = async (key) => { if(!(await msmConfirm("O'chirilsinmi?"))) return; await set(ref(db,`owner_messages/${key}`),null); };
  return (
    <div>
      <h1 style={{fontSize:22,fontWeight:900,color:"#7C3AED",margin:"0 0 16px"}}>📨 Xabar yuborish</h1>
      <div style={{background:"#fff",borderRadius:14,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,0.07)",marginBottom:16}}>
        <select value={to} onChange={e=>setTo(e.target.value)} style={{width:"100%",padding:"10px 12px",borderRadius:8,border:`1.5px solid ${C.border}`,fontSize:13,fontWeight:600,marginBottom:10,fontFamily:"inherit",outline:"none"}}>
          <option value="all">👥 Hammaga</option>
          <option value="super_admin">🔴 Super Adminlarga</option>
          <option value="sales_agent">🟢 Savdo Agentlarga</option>
          {users.map(u=><option key={u._key} value={u._key}>👤 {u.name} ({u.phone})</option>)}
        </select>
        <textarea value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Xabar yozing..." rows={3}
          style={{width:"100%",padding:"10px 12px",borderRadius:8,border:`1.5px solid ${C.border}`,fontSize:13,resize:"none",fontFamily:"inherit",outline:"none",boxSizing:"border-box",marginBottom:8}} />
        <label style={{display:"block",marginBottom:8}}>
          <input type="file" accept="image/*" onChange={pickImg} style={{display:"none"}} />
          <span style={{display:"inline-block",padding:"8px 14px",background:"#F5F3FF",borderRadius:8,border:`1.5px dashed #7C3AED`,color:"#7C3AED",fontWeight:700,fontSize:12,cursor:"pointer"}}>🖼️ Rasm qo'shish</span>
        </label>
        {imgPreview && <div style={{marginBottom:8,position:"relative",display:"inline-block"}}>
          <img src={imgPreview} alt="" style={{width:120,height:80,objectFit:"cover",borderRadius:8,border:`2px solid #7C3AED`}} />
          <button onClick={()=>{setImgBase64(null);setImgPreview(null);}} style={{position:"absolute",top:-6,right:-6,background:C.red,color:"#fff",border:"none",borderRadius:"50%",width:20,height:20,fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
        </div>}
        <button onClick={sendMsg} style={{width:"100%",background:"#7C3AED",color:"#fff",border:"none",borderRadius:10,padding:"12px",fontWeight:900,fontSize:14,cursor:"pointer"}}>
          {sent?"✅ Yuborildi!":"📨 Xabar yuborish"}
        </button>
      </div>
      <div style={{background:"#fff",borderRadius:14,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,0.07)"}}>
        <h3 style={{color:C.text,fontWeight:800,fontSize:14,margin:"0 0 12px"}}>📋 Yuborilgan xabarlar</h3>
        {msgs.length===0 ? <p style={{color:C.textMuted,textAlign:"center",padding:20}}>Hali xabar yuborilmagan</p> : msgs.map(m=>(
          <div key={m._key} style={{padding:"10px 12px",marginBottom:8,background:"#F5F3FF",borderRadius:10,borderLeft:"3px solid #7C3AED",position:"relative"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{color:"#7C3AED",fontWeight:700,fontSize:12}}>{m.to==="all"?"👥 Hammaga":m.to==="super_admin"?"🔴 Super Adminlarga":m.to==="sales_agent"?"🟢 Agentlarga":"👤 Shaxsiy"}</span>
              <div style={{display:"flex",gap:6,alignItems:"center"}}>
                <span style={{color:C.textSub,fontSize:11}}>{m.date}</span>
                <button onClick={()=>delMsg(m._key)} style={{background:C.redBg,color:C.red,border:"none",borderRadius:4,padding:"2px 6px",fontSize:11,cursor:"pointer"}}>🗑</button>
              </div>
            </div>
            {m.text && <p style={{color:C.text,fontSize:13,fontWeight:600,margin:"0 0 6px"}}>{m.text}</p>}
            {m.img && <img src={m.img} alt="" style={{width:"100%",maxHeight:200,objectFit:"cover",borderRadius:8}} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function OwnerUsers() {
  const [users, setUsers] = useState([]);
  const [name, setName] = useState(""); const [phone, setPhone] = useState("+998"); const [pass, setPass] = useState(""); const [role, setRole] = useState("sales_agent");
  const [showForm, setShowForm] = useState(false);
  useEffect(() => { onValue(ref(db,"users"), snap => { const d=snap.val()||{}; setUsers(Object.entries(d).map(([k,v])=>({...v,_key:k})).filter(u=>u.role!=="owner")); }); }, []);
  const addUser = async () => {
    if (!name||!phone||!pass) return;
    await push(ref(db,"users"), {name,phone,password:pass,role,createdAt:new Date().toISOString().split("T")[0]});
    setName(""); setPhone("+998"); setPass(""); setShowForm(false);
  };
  const delUser = async (key) => { if(!(await msmConfirm("O'chirilsinmi?"))) return; await set(ref(db,`users/${key}`),null); };
  const changeRole = async (key,newRole) => { await update(ref(db,`users/${key}`),{role:newRole}); };
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <h1 style={{fontSize:22,fontWeight:900,color:"#7C3AED",margin:0}}>👥 Foydalanuvchilar</h1>
        <button onClick={()=>setShowForm(!showForm)} style={{background:"#7C3AED",color:"#fff",border:"none",borderRadius:10,padding:"8px 16px",fontWeight:700,cursor:"pointer"}}>+ Qo'shish</button>
      </div>
      {showForm && <NewUserForm onDone={() => setShowForm(false)} />}
      <PhoneFixPanel />
      <div style={{background:"#fff",borderRadius:14,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,0.07)"}}>
        {users.map(u=>(
          <div key={u._key} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
            <div>
              <p style={{color:C.text,fontWeight:700,fontSize:13,margin:"0 0 2px"}}>{u.name}</p>
              <p style={{color:C.textSub,fontSize:11,margin:0}}>{u.phone} · {u.password}</p>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <select value={u.role} onChange={e=>changeRole(u._key,e.target.value)} style={{padding:"4px 8px",borderRadius:6,border:`1px solid ${C.border}`,fontSize:11,fontFamily:"inherit",outline:"none"}}>
                <option value="owner">Nozimjon</option>
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="sales_agent">Agent</option>
              </select>
              <button onClick={()=>delUser(u._key)} style={{background:C.redBg,color:C.red,border:"none",borderRadius:6,padding:"4px 8px",cursor:"pointer",fontSize:12}}>🗑</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function getMenu(role) {
  const m = getMenuBase(role);
  return m.some(x => x.id === "devices") ? m : [...m, { id: "devices", label: "Qurilmalar", icon: "📱" }];
}
function getMenuBase(role) {
  if (role === "super_admin") return [...getMenu("admin"), { id: "requests", label: "So'rovlar", icon: "🔑" }];
  if (role === "owner") return [
    { id: "owner_dashboard", label: "Boshqaruv", icon: "👑" },
    { id: "owner_messages", label: "Xabarlar", icon: "📨" },
    { id: "owner_users", label: "Foydalanuvchilar", icon: "👥" },
    { id: "requests", label: "So'rovlar", icon: "🔑" },
    { id: "devices", label: "Qurilmalar", icon: "📱" },
    { id: "reports", label: "Hisobot", icon: "📊" },
    { id: "dashboard", label: "Bosh sahifa", icon: "🏠" },
  ];
  if (role === "super_admin" || role === "admin") return [
    { id: "dashboard", label: "Bosh sahifa", icon: "🏠" },
    { id: "create_order", label: "Buyurtma", icon: "➕" },
    { id: "orders", label: "Buyurtmalar", icon: "📋" },
    { id: "invoice", label: "Chek", icon: "🧾" },
    { id: "crm", label: "Hamkorlar", icon: "🤝" },
    { id: "sklad", label: "Sklad", icon: "📦" },
    { id: "returns", label: "Qaytarma", icon: "📥" },
    { id: "xarajat", label: "Xarajatlar", icon: "🧾" },
    { id: "reports", label: "Hisobot", icon: "📊" },
    { id: "workers_admin", label: "Ishchilar", icon: "👷" },
    { id: "tasks", label: "Vazifalar", icon: "✅" },
    { id: "deliveries", label: "Yetkazishlar", icon: "🚚" },
    { id: "debt_due", label: "Qarz va akt", icon: "⏰" },
    { id: "devices", label: "Qurilmalar", icon: "📱" },
    { id: "calendar", label: "Kalendar", icon: "📅" },
    { id: "settings", label: "Sozlamalar", icon: "⚙️" },
  ];
  // Savdo agenti — buyurtma berish + ko'rish
  if (role === "sales_agent") return [
    { id: "dashboard", label: "Statistika", icon: "📊" },
    { id: "create_order", label: "Buyurtma", icon: "➕" },
    { id: "orders", label: "Buyurtmalarim", icon: "📋" },
    { id: "tasks", label: "Vazifalar", icon: "✅" },
    { id: "returns", label: "Qaytarma", icon: "📥" },
    { id: "xarajat", label: "Xarajat", icon: "🧾" },
    { id: "search", label: "Qidiruv", icon: "🔍" },
    { id: "calendar", label: "Kalendar", icon: "📅" },
  ];
  // Ombor xodimi
  if (role === "warehouse") return [
    { id: "products_admin", label: "Mahsulotlar", icon: "📦" },
    { id: "orders", label: "Buyurtmalar", icon: "📋" },
  ];
  // Kassir
  if (role === "cashier") return [
    { id: "invoice", label: "Chek", icon: "🧾" },
    { id: "orders", label: "Buyurtmalar", icon: "📋" },
    { id: "crm", label: "Hamkorlar", icon: "🤝" },
  ];
  // Haydovchi
  if (role === "driver") return [
    { id: "orders", label: "Buyurtmalar", icon: "📋" },
    { id: "dashboard", label: "Statistika", icon: "📊" },
  ];
  // Menejer
  if (role === "manager") return [
    { id: "dashboard", label: "Bosh sahifa", icon: "🏠" },
    { id: "orders", label: "Buyurtmalar", icon: "📋" },
    { id: "reports", label: "Hisobot", icon: "📊" },
    { id: "crm", label: "Hamkorlar", icon: "🤝" },
    { id: "search", label: "Qidiruv", icon: "🔍" },
    { id: "calendar", label: "Kalendar", icon: "📅" },
  ];
  return [{ id: "dashboard", label: "Bosh sahifa", icon: "🏠" }];
}

// ─── YANGI BLOK: YETKAZISH TASDIG'I, VAZIFALAR, QARZ MUDDATI, AKT SVERKI ───
function ymdLocal(d = new Date()) { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
function escHtml(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
const NEWB_INP = { width: "100%", padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, fontSize: 14, outline: "none", color: C.text, background: "#F8FAFF", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10 };

// 2. Yetkazish tasdig'i: rasm (siqilgan) + imzo + vaqt + GPS
function SignaturePad({ onChange }) {
  const cvRef = useRef(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  const paint = () => { const cv = cvRef.current; if (!cv) return; const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0F172A"; };
  useEffect(() => { paint(); }, []);
  const pos = (e) => { const cv = cvRef.current; const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  const down = (e) => { e.preventDefault(); const cv = cvRef.current; try { cv.setPointerCapture(e.pointerId); } catch {} const ctx = cv.getContext("2d"); const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.1, p.y + 0.1); ctx.stroke(); drawing.current = true; dirty.current = true; };
  const move = (e) => { if (!drawing.current) return; e.preventDefault(); const ctx = cvRef.current.getContext("2d"); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(cvRef.current.toDataURL("image/png")); };
  const clear = () => { paint(); dirty.current = false; onChange(null); };
  return (
    <div>
      <canvas ref={cvRef} width={480} height={180} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
        style={{ width: "100%", height: 150, background: "#fff", border: `2px dashed ${C.primary}`, borderRadius: 12, touchAction: "none", display: "block" }} />
      <div style={{ textAlign: "right", marginTop: 6 }}>
        <button onClick={clear} style={{ background: "transparent", border: "none", color: C.red, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>🧹 Tozalash</button>
      </div>
    </div>
  );
}

function DeliverModal({ order, onCancel, onConfirm }) {
  const camRef = useRef(null);
  const galRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [sign, setSign] = useState(null);
  const [gps, setGps] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem("msmuz_deliver_draft") || "null"); if (d && d.key === order._key && d.photo) setPhoto(d.photo); } catch {} }, []);
  useEffect(() => { try { if (photo) localStorage.setItem("msmuz_deliver_draft", JSON.stringify({ key: order._key, photo })); } catch {} }, [photo]);
  useEffect(() => { let alive = true; getExactGeo().then(g => { if (alive) setGps(g || null); }); return () => { alive = false; }; }, []);
  const pick = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\//.test(f.type || "image/")) { msmToast("Faqat rasm fayli tanlang", "error"); return; }
    setBusy(true);
    try { setPhoto(await compressImage(f, 720, 0.6)); } catch { msmToast("Rasmni o'qib bo'lmadi. Qaytadan oling yoki galereyadan tanlang", "error"); }
    setBusy(false);
  };
  const regps = () => { setGps(undefined); getExactGeo().then(g => setGps(g || null)); };
  const ready = !!photo && !!sign && !saving;
  const go = async () => {
    if (!ready) return;
    setSaving(true);
    try { await onConfirm({ photo, signature: sign, time: new Date().toISOString(), ts: Date.now(), gps: (gps && gps.acc > 0 && gps.acc <= EXACT_MAX_ACC) ? gps : null }); }
    catch { msmToast("Saqlashda xatolik. Qaytadan urinib ko'ring", "error"); setSaving(false); }
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 10001, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 20, width: "100%", maxWidth: 440, maxHeight: "94vh", overflowY: "auto" }}>
        <h3 style={{ color: C.text, fontWeight: 900, fontSize: 17, margin: "0 0 2px" }}>✅ Yetkazishni tasdiqlash</h3>
        <p style={{ color: C.textSub, fontSize: 13, margin: "0 0 14px" }}>{order.id} · {order.customer}</p>

        <label style={{ ...NB_LABEL }}>1. Yetkazilgan tovar rasmi *</label>
        <input ref={camRef} type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: "none" }} />
        <input ref={galRef} type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
        {photo ? (
          <div style={{ marginBottom: 14 }}>
            <img src={photo} alt="Yetkazish" style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 12, display: "block" }} />
            <button onClick={() => camRef.current && camRef.current.click()} style={{ background: "transparent", border: "none", color: C.primary, fontWeight: 700, fontSize: 12, cursor: "pointer", marginTop: 6, fontFamily: "inherit" }}>🔄 Qayta olish</button>
          </div>
        ) : (
          <div style={{ border: `2px dashed ${C.primary}`, borderRadius: 12, padding: 22, textAlign: "center", background: "#F8FAFF", marginBottom: 8 }}>
            <div style={{ fontSize: 34 }}>{busy ? "⏳" : "📷"}</div>
            <p style={{ margin: 0, color: C.textSub, fontSize: 13 }}>{busy ? "Rasm tayyorlanmoqda..." : "Rasm hali tanlanmagan"}</p>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <Btn small ghost onClick={() => camRef.current && camRef.current.click()} disabled={busy}>📷 Rasmga olish</Btn>
          <Btn small ghost onClick={() => galRef.current && galRef.current.click()} disabled={busy}>🖼 Galereyadan</Btn>
        </div>

        <label style={{ ...NB_LABEL }}>2. Qabul qiluvchi imzosi *</label>
        <SignaturePad onChange={setSign} />

        <div style={{ background: "#F0F7FF", borderRadius: 10, padding: "10px 12px", margin: "8px 0 14px", fontSize: 12, color: C.textSub }}>
          <div>🕒 Vaqt: <b style={{ color: C.text }}>{fmtDateTime(new Date().toISOString())}</b> (tasdiqlanganda yoziladi)</div>
          <div style={{ marginTop: 4 }}><button onClick={regps} style={{ float: "right", background: "transparent", border: "none", color: C.primary, fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>🔄 Qayta aniqlash</button>📍 GPS: {gps === undefined ? <b style={{ color: C.orange }}>aniqlanmoqda...</b> : gps ? (gps.acc > EXACT_MAX_ACC ? <b style={{ color: C.red }}>aniq emas (±{gps.acc} m). Ochiq joyda qayta aniqlang</b> : <b style={{ color: C.green }}>aniqlandi (±{gps.acc} m)</b>) : <b style={{ color: C.red }}>aniqlanmadi (joylashuvga ruxsat bering)</b>}</div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Btn full ghost onClick={onCancel} disabled={saving}>Bekor</Btn>
          <Btn full color={C.green} onClick={go} disabled={!ready}>{saving ? "Saqlanmoqda..." : "✅ Tasdiqlash"}</Btn>
        </div>
        {(!photo || !sign) && <p style={{ color: C.textMuted, fontSize: 11, margin: "8px 0 0", textAlign: "center" }}>Rasm va imzo bo'lmaguncha tasdiqlab bo'lmaydi</p>}
      </div>
    </div>
  );
}

function DeliveryProofView({ order, defaultOpen }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [zoom, setZoom] = useState(null);
  const fetchProof = async () => {
    setLoading(true);
    try { const s = await get(ref(db, `deliveries/${order._key}`)); setData(s.val() || {}); } catch { setData({}); }
    setLoading(false);
  };
  useEffect(() => { if (defaultOpen && order.hasProof) { setOpen(true); fetchProof(); } }, []);
  if (order.proofHidden) return null;
  if (order.deliveredBy === "shop") return <p style={{ margin: "6px 0 0", fontSize: 12, color: C.green, fontWeight: 700 }}>🏪 Do'kon Telegram orqali qabul qilganini tasdiqladi{order.deliveredAt ? " · " + fmtDateTime(order.deliveredAt) : ""}</p>;
  if (!order.hasProof) return null;
  const load = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (data) return;
    await fetchProof();
  };
  return (
    <div style={{ marginTop: 6 }}>
      {zoom && <ImageModal src={zoom.src} name={zoom.name} onClose={() => setZoom(null)} />}
      <button onClick={load} style={{ background: C.greenBg, color: C.green, border: "none", borderRadius: 6, padding: "3px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>📸 Yetkazish rasmi va imzo {open ? "▲" : "▼"}</button>
      {open && (
        <div style={{ background: "#F8FAFF", borderRadius: 10, padding: 10, marginTop: 6 }}>
          {loading && <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>Yuklanmoqda...</p>}
          {data && (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {data.photo && <img src={data.photo} alt="Tovar" onClick={() => setZoom({ src: data.photo, name: "Yetkazilgan tovar" })} style={{ width: 110, height: 80, objectFit: "cover", borderRadius: 8, cursor: "pointer" }} />}
                {data.signature && <img src={data.signature} alt="Imzo" onClick={() => setZoom({ src: data.signature, name: "Imzo" })} style={{ width: 110, height: 80, objectFit: "contain", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, cursor: "pointer" }} />}
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: C.textSub }}>🕒 {data.time ? fmtDateTime(data.time) : "—"}</p>
              {data.gps ? <ExactLocation lat={data.gps.lat} lng={data.gps.lng} acc={data.gps.acc} compact /> : <p style={{ margin: 0, fontSize: 12, color: C.textMuted }}>📍 Aniq GPS yozilmagan</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

async function removeProof(o) {
  await set(ref(db, `deliveries/${o._key}`), null);
  await update(ref(db, `orders/${o._key}`), { hasProof: null, proofHidden: true });
}
function DeliveriesPage({ orders }) {
  const [shown, setShown] = useState(10);
  const list = (orders || []).filter(o => o.status === "delivered" && !o.proofHidden && (o.hasProof || o.deliveredBy === "shop"))
    .sort((a, b) => String(b.deliveredAt || "").localeCompare(String(a.deliveredAt || "")) || (b.createdAt || 0) - (a.createdAt || 0));
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 14px" }}>Yetkazish tasdiqlari 🚚 <span style={{ fontSize: 13, color: C.textSub, fontWeight: 700 }}>({list.length} ta)</span></h1>
      {list.length > 0 && <div style={{ marginBottom: 12 }}><Btn small ghost color={C.red} onClick={async () => { if (!(await msmConfirm(`Hamma ${list.length} ta yetkazish tasdig'i (rasm va imzo) o'chirilsinmi? Buyurtmalarning o'zi qoladi.`))) return; try { for (const o of list) await removeProof(o); msmToast("Tozalandi", "ok"); } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); } }}>🗑 Hammasini tozalash</Btn></div>}
      {!list.length && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 10 }}>📭</div><p style={{ margin: 0 }}>Hali tasdiqlangan yetkazish yo'q</p></div>}
      {list.slice(0, shown).map(o => (
        <Card key={o._key} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: 15, color: C.text }}>{o.customer}</p>
              <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>{o.id}{o.agent ? " · 👤 " + o.agent : ""}{o.deliveredAt ? " · 🕒 " + fmtDateTime(o.deliveredAt) : ""}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ margin: "0 0 6px", fontWeight: 900, fontSize: 15, color: C.primary }}>{fmt(o.total)} so'm</p>
              <Btn small ghost color={C.red} onClick={async () => { if (!(await msmConfirm("Bu yetkazish tasdig'i (rasm va imzo) o'chirilsinmi? Buyurtmaning o'zi qoladi."))) return; try { await removeProof(o); msmToast("O'chirildi", "ok"); } catch { msmToast("Xatolik, qayta urinib ko'ring", "error"); } }}>🗑 O'chirish</Btn>
            </div>
          </div>
          <DeliveryProofView order={o} defaultOpen />
        </Card>
      ))}
      {list.length > shown && <Btn full ghost onClick={() => setShown(shown + 10)}>Yana 10 ta ko'rsatish</Btn>}
    </div>
  );
}

// 3. Ishchi vazifalari
function TasksPage({ user }) {
  const isAdmin = user.role === "admin" || user.role === "super_admin";
  const myKey = user._key || user.id;
  const [tasks, setTasks] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [who, setWho] = useState("");
  const [due, setDue] = useState("");
  useEffect(() => {
    const o1 = onValue(ref(db, "tasks"), s => { const d = s.val() || {}; setTasks(Object.entries(d).map(([k, v]) => ({ ...v, _key: k }))); });
    const o2 = onValue(ref(db, "users"), s => { const d = s.val() || {}; setWorkers(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })).filter(u => !["owner", "admin", "super_admin"].includes(u.role))); });
    return () => { try { o1(); o2(); } catch {} };
  }, []);
  const add = async () => {
    const w = workers.find(x => x._key === who);
    if (!title.trim() || !w) { msmToast("Vazifa nomi va ishchini tanlang", "error"); return; }
    await push(ref(db, "tasks"), { title: title.trim(), text: text.trim(), assigneeKey: w._key, assigneeName: w.name || "", due: due || "", status: "open", createdBy: user.name, createdAt: Date.now() });
    setTitle(""); setText(""); setWho(""); setDue(""); setShowForm(false);
    msmToast("Vazifa berildi", "ok");
  };
  const done = (t) => update(ref(db, `tasks/${t._key}`), { status: "done", doneAt: Date.now(), doneBy: user.name });
  const reopen = (t) => update(ref(db, `tasks/${t._key}`), { status: "open", doneAt: null, doneBy: null });
  const del = async (t) => { if (!(await msmConfirm("Vazifa o'chirilsinmi?"))) return; set(ref(db, `tasks/${t._key}`), null); };
  const mine = isAdmin ? tasks : tasks.filter(t => t.assigneeKey === myKey || t.assigneeKey === user._key || t.assigneeKey === user.id);
  const list = [...mine].sort((a, b) => (a.status === "done") - (b.status === "done") || (b.createdAt || 0) - (a.createdAt || 0));
  const openCount = mine.filter(t => t.status !== "done").length;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 8, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: 0 }}>Vazifalar ✅ <span style={{ fontSize: 13, color: C.textSub, fontWeight: 700 }}>({openCount} ta ochiq)</span></h1>
        {isAdmin && <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "Bekor" : "+ Vazifa berish"}</Btn>}
      </div>
      {isAdmin && showForm && (
        <Card style={{ marginBottom: 14 }}>
          <label style={NB_LABEL}>Ishchi</label>
          <select value={who} onChange={e => setWho(e.target.value)} style={NEWB_INP}>
            <option value="">— tanlang —</option>
            {workers.map(w => <option key={w._key} value={w._key}>{w.name} ({getJobInfo(w.role).label})</option>)}
          </select>
          <label style={NB_LABEL}>Vazifa nomi</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Masalan: Do'kon qarzini undirish" style={NEWB_INP} />
          <label style={NB_LABEL}>Izoh (ixtiyoriy)</label>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={3} style={{ ...NEWB_INP, resize: "vertical" }} />
          <label style={NB_LABEL}>Muddat (ixtiyoriy)</label>
          <input type="date" value={due} onChange={e => setDue(e.target.value)} style={NEWB_INP} />
          <Btn full onClick={add} disabled={!title.trim() || !who}>Vazifani yuborish</Btn>
        </Card>
      )}
      {!list.length && <div style={{ textAlign: "center", padding: 60, color: C.textMuted }}><div style={{ fontSize: 48, marginBottom: 10 }}>📭</div><p style={{ margin: 0 }}>Vazifa yo'q</p></div>}
      {list.map(t => {
        const isDone = t.status === "done";
        const late = !isDone && t.due && t.due < ymdLocal();
        return (
          <Card key={t._key} style={{ marginBottom: 10, borderLeft: `4px solid ${isDone ? C.green : late ? C.red : C.yellow}`, opacity: isDone ? 0.8 : 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <p style={{ margin: "0 0 3px", fontWeight: 800, fontSize: 15, color: C.text, textDecoration: isDone ? "line-through" : "none" }}>{t.title}</p>
                {t.text && <p style={{ margin: "0 0 4px", fontSize: 13, color: C.textSub, whiteSpace: "pre-wrap" }}>{t.text}</p>}
                <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>
                  {isAdmin && <>👤 {t.assigneeName} · </>}🗓 {t.createdAt ? fmtDateTime(new Date(t.createdAt).toISOString()) : ""}
                  {t.due && <span style={{ color: late ? C.red : C.textSub, fontWeight: late ? 800 : 500 }}> · ⏰ muddat: {t.due}{late ? " (o'tib ketdi)" : ""}</span>}
                </p>
                {isDone && <p style={{ margin: "3px 0 0", fontSize: 12, color: C.green, fontWeight: 700 }}>✅ Bajarildi{t.doneAt ? " · " + fmtDateTime(new Date(t.doneAt).toISOString()) : ""}</p>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {!isDone && !isAdmin && <Btn small color={C.green} onClick={() => done(t)}>✅ Bajarildi</Btn>}
                {!isDone && isAdmin && <Btn small ghost color={C.green} onClick={() => done(t)}>✓ Bajarildi deb belgilash</Btn>}
                {isDone && isAdmin && <Btn small ghost color={C.orange} onClick={() => reopen(t)}>↩ Qayta ochish</Btn>}
                {isAdmin && <Btn small ghost color={C.red} onClick={() => del(t)}>🗑</Btn>}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// 4 + 5 + 6. Qarz muddati, Akt sverki PDF, Onlayn to'lov (tez orada)
function buildActHtml({ company, client, from, to, rows, opening, closing, sumTotal, sumPaid }) {
  const body = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${escHtml(r.date)}</td><td>${escHtml(r.id)}</td><td class="n">${fmt(r.total)}</td><td class="n">${fmt(r.paid)}</td><td class="n">${fmt(r.nasiya)}</td></tr>`).join("");
  return `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>Akt sverki — ${escHtml(client.name)}</title>
<style>
@page{size:A4;margin:16mm}
*{box-sizing:border-box}
body{font-family:'Segoe UI',Arial,sans-serif;color:#111;font-size:13px;margin:0;padding:18px}
h1{font-size:20px;text-align:center;margin:0 0 4px}
.sub{text-align:center;color:#555;margin:0 0 16px}
table{width:100%;border-collapse:collapse;margin-top:10px}
th,td{border:1px solid #333;padding:6px 8px;text-align:left}
th{background:#eee}
.n{text-align:right;white-space:nowrap}
.tot td{font-weight:800;background:#f6f6f6}
.sign{display:flex;justify-content:space-between;gap:30px;margin-top:46px}
.sign div{flex:1;border-top:1px solid #333;padding-top:6px;text-align:center}
.np{text-align:center;margin-bottom:12px}
@media print{.np{display:none}}
</style></head><body>
<div class="np"><button onclick="window.print()" style="background:#1E6FFF;color:#fff;border:none;padding:9px 22px;border-radius:8px;font-size:14px;font-weight:bold;cursor:pointer">🖨️ Chop etish / PDF qilib saqlash</button></div>
<h1>AKT SVERKI</h1>
<p class="sub">O'zaro hisob-kitoblarni solishtirish dalolatnomasi</p>
<p><b>Davr:</b> ${escHtml(from)} — ${escHtml(to)}</p>
<p><b>Tomonlar:</b> ${escHtml(company)} (sotuvchi) va ${escHtml(client.name)} (xaridor)${client.phone ? ", tel: " + escHtml(client.phone) : ""}</p>
<table>
<tr><th>№</th><th>Sana</th><th>Buyurtma</th><th>Jami summa (so'm)</th><th>To'langan (so'm)</th><th>Qarz (so'm)</th></tr>
<tr><td colspan="5"><b>Davr boshiga qarz</b></td><td class="n"><b>${fmt(opening)}</b></td></tr>
${body || `<tr><td colspan="6" style="text-align:center;color:#777">Bu davrda buyurtma yo'q</td></tr>`}
<tr class="tot"><td colspan="3">Davr bo'yicha jami</td><td class="n">${fmt(sumTotal)}</td><td class="n">${fmt(sumPaid)}</td><td class="n">${fmt(sumTotal - sumPaid)}</td></tr>
<tr class="tot"><td colspan="5">Davr oxiriga qarz</td><td class="n">${fmt(closing)}</td></tr>
</table>
<p style="margin-top:14px">Yuqoridagi ma'lumotlar bo'yicha ${escHtml(to)} holatiga ${closing > 0 ? escHtml(client.name) + "ning " + escHtml(company) + " oldidagi qarzi <b>" + fmt(closing) + " so'm</b>" : "tomonlarning o'zaro qarzi <b>yo'q</b>"}.</p>
<div class="sign"><div>${escHtml(company)}<br>(sotuvchi) imzo / muhr</div><div>${escHtml(client.name)}<br>(xaridor) imzo / muhr</div></div>
<p style="margin-top:22px;color:#777;font-size:11px">Hujjat ${escHtml(fmtDateTime(new Date().toISOString()))} da tayyorlandi.</p>
</body></html>`;
}

function DebtDuePage({ orders, clients }) {
  const [tab, setTab] = useState("due");
  const today = ymdLocal();
  const debtOrders = (orders || []).filter(o => (o.nasiya || 0) > 0 && o.status !== "cancelled");
  const rank = (o) => (o.dueDate && o.dueDate < today ? 0 : o.dueDate ? 1 : 2);
  const list = [...debtOrders].sort((a, b) => rank(a) - rank(b) || (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || (a.date || "").localeCompare(b.date || ""));
  const overdue = debtOrders.filter(o => o.dueDate && o.dueDate < today);
  const sumAll = debtOrders.reduce((s, o) => s + (o.nasiya || 0), 0);
  const sumOver = overdue.reduce((s, o) => s + (o.nasiya || 0), 0);
  const setDue = (o, v) => update(ref(db, `orders/${o._key}`), { dueDate: v || null });

  // Akt sverki
  const [cKey, setCKey] = useState("");
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(1); return ymdLocal(d); });
  const [to, setTo] = useState(ymdLocal());
  const [company, setCompany] = useState("MSMUZ");
  useEffect(() => { get(ref(db, "settings")).then(s => { const v = s.val(); if (v && v.companyName) setCompany(v.companyName); }).catch(() => {}); }, []);
  const sortedClients = [...(clients || [])].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const client = sortedClients.find(c => c._key === cKey);
  const calc = () => {
    if (!client) return null;
    const mine = (orders || []).filter(o => o.status !== "cancelled" && (o.clientKey === client._key || (o.customer || "") === client.name));
    const before = mine.filter(o => (o.date || "") < from);
    const rows = mine.filter(o => (o.date || "") >= from && (o.date || "") <= to).sort((a, b) => (a.date || "").localeCompare(b.date || "")).map(o => ({ date: o.date || "", id: o.id || "", total: o.total || 0, paid: o.paid || 0, nasiya: o.nasiya || 0 }));
    const opening = before.reduce((s, o) => s + (o.nasiya || 0), 0);
    const sumTotal = rows.reduce((s, o) => s + o.total, 0);
    const sumPaid = rows.reduce((s, o) => s + o.paid, 0);
    return { rows, opening, sumTotal, sumPaid, closing: opening + sumTotal - sumPaid };
  };
  const r = calc();
  const openAkt = () => {
    if (!client || !r) { msmToast("Avval hamkorni tanlang", "error"); return; }
    if (from > to) { msmToast("Boshlanish sanasi tugash sanasidan keyin bo'lmasin", "error"); return; }
    const w = window.open("", "_blank");
    if (!w) { msmToast("Brauzer oynani blokladi. Popup-ga ruxsat bering", "error"); return; }
    w.document.write(buildActHtml({ company, client, from, to, ...r }));
    w.document.close();
    try { w.focus(); setTimeout(() => { try { w.print(); } catch {} }, 500); } catch {}
  };
  const tabBtn = (id, label) => <button onClick={() => setTab(id)} style={{ padding: "9px 16px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 13, fontFamily: "inherit", background: tab === id ? C.primary : "#F1F5F9", color: tab === id ? "#fff" : C.textSub }}>{label}</button>;

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 900, color: C.text, margin: "0 0 14px" }}>Qarz va akt ⏰</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>{tabBtn("due", "⏰ Qarz muddati")}{tabBtn("akt", "📄 Akt sverki")}</div>

      {tab === "due" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 14 }}>
            <Stat label="Jami nasiya" value={fmt(sumAll) + " so'm"} icon="💰" color={C.orange} />
            <Stat label="Muddati o'tgan" value={fmt(sumOver) + " so'm"} icon="🚨" color={C.red} />
            <Stat label="O'tgan buyurtmalar" value={overdue.length + " ta"} icon="⏰" color={C.red} />
          </div>
          {!list.length && <div style={{ textAlign: "center", padding: 50, color: C.green, fontWeight: 700 }}>✅ Nasiya buyurtma yo'q</div>}
          {list.map(o => {
            const isOver = o.dueDate && o.dueDate < today;
            const days = isOver ? Math.max(1, Math.round((Date.parse(today) - Date.parse(o.dueDate)) / 86400000)) : 0;
            return (
              <Card key={o._key} style={{ marginBottom: 10, background: isOver ? C.redBg : C.card, borderLeft: `4px solid ${isOver ? C.red : o.dueDate ? C.yellow : C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 170 }}>
                    <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: 15, color: isOver ? C.red : C.text }}>{o.customer}</p>
                    <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>{o.id} · {o.date}{o.agent ? " · 👤 " + o.agent : ""}</p>
                    {isOver && <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 800, color: C.red }}>🚨 {days} kun kechikdi (muddat: {o.dueDate})</p>}
                    {!isOver && !o.dueDate && <p style={{ margin: "4px 0 0", fontSize: 12, color: C.textMuted }}>Muddat belgilanmagan</p>}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ margin: "0 0 6px", fontWeight: 900, fontSize: 15, color: C.red }}>{fmt(o.nasiya)} so'm</p>
                    <label style={{ fontSize: 10, fontWeight: 700, color: C.textSub, display: "block", textTransform: "uppercase" }}>To'lov sanasi</label>
                    <input type="date" value={o.dueDate || ""} onChange={e => setDue(o, e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, border: `1.5px solid ${isOver ? C.red : C.border}`, fontSize: 13, fontFamily: "inherit", background: "#fff", color: C.text }} />
                  </div>
                </div>
              </Card>
            );
          })}
        </>
      )}

      {tab === "akt" && (
        <Card style={{ maxWidth: 520 }}>
          <label style={NB_LABEL}>Hamkor</label>
          <select value={cKey} onChange={e => setCKey(e.target.value)} style={NEWB_INP}>
            <option value="">— tanlang —</option>
            {sortedClients.map(c => <option key={c._key} value={c._key}>{c.name}</option>)}
          </select>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div><label style={NB_LABEL}>Boshlanish</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} style={NEWB_INP} /></div>
            <div><label style={NB_LABEL}>Tugash</label><input type="date" value={to} onChange={e => setTo(e.target.value)} style={NEWB_INP} /></div>
          </div>
          {r && (
            <div style={{ background: "#F0F7FF", borderRadius: 10, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: C.text }}>
              <div>Buyurtmalar: <b>{r.rows.length} ta</b></div>
              <div>Davr boshiga qarz: <b>{fmt(r.opening)} so'm</b></div>
              <div>Jami: <b>{fmt(r.sumTotal)}</b> · To'langan: <b style={{ color: C.green }}>{fmt(r.sumPaid)}</b></div>
              <div>Davr oxiriga qarz: <b style={{ color: r.closing > 0 ? C.red : C.green }}>{fmt(r.closing)} so'm</b></div>
            </div>
          )}
          <Btn full onClick={openAkt} disabled={!client}>📄 Akt sverkini ochish (chop etish / PDF)</Btn>
          <p style={{ color: C.textMuted, fontSize: 11, margin: "8px 0 0" }}>Ochilgan oynada «Chop etish» bosib, printerdan «PDF sifatida saqlash»ni tanlasangiz PDF bo'ladi.</p>
        </Card>
      )}

      <Card style={{ marginTop: 18, maxWidth: 520, background: "#F8FAFC" }}>
        <p style={{ margin: "0 0 8px", fontWeight: 800, fontSize: 14, color: C.text }}>Onlayn to'lov</p>
        {[["💳", "Onlayn to'lov (Click / Payme)"], ["🔁", "Avtomatik yechib olish"]].map(([ic, t]) => (
          <div key={t} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderTop: `1px solid ${C.border}`, opacity: 0.75 }}>
            <span style={{ fontSize: 13, color: C.textSub, fontWeight: 700 }}>{ic} {t}</span>
            <span style={{ background: C.yellowBg, color: "#92400e", fontSize: 11, fontWeight: 800, padding: "3px 10px", borderRadius: 20 }}>🔜 tez orada</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => { try { const u = localStorage.getItem("msmuz_user"); return u ? JSON.parse(u) : null; } catch { return null; } });
  const [active, setActive] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [clientsLoaded, setClientsLoaded] = useState(false);
  const [appDebts, setAppDebts] = useState([]);
  const [notifications, setNotifications] = useState(0);
  const [ownerMsgs, setOwnerMsgs] = useState([]);
  const [showDesktopMsgs, setShowDesktopMsgs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [deliverKey, setDeliverKey] = useState(() => { try { return localStorage.getItem("msmuz_deliver_key") || null; } catch { return null; } });
  useEffect(() => {
    if (!user || !["owner", "super_admin", "admin"].includes(user.role)) return;
    get(ref(db, "sessions")).then(sn => {
      const d = sn.val() || {};
      const upd = {};
      for (const [uk, devs] of Object.entries(d)) for (const [dk, v] of Object.entries(devs || {})) if (v && v.loggedOut === true && !v.revoked) upd[`${uk}/${dk}`] = null;
      if (Object.keys(upd).length) update(ref(db, "sessions"), upd).catch(() => {});
    }).catch(() => {});
  }, [user && user._key]);
  // Bildirishnoma paneli: foydalanuvchi istalgan joyni bossa yopiladi
  useEffect(() => {
    if (!showDesktopMsgs) return;
    const h = (e) => { if (e.target && e.target.closest && e.target.closest("[data-msm-bell]")) return; setShowDesktopMsgs(false); };
    document.addEventListener("click", h, true);
    return () => document.removeEventListener("click", h, true);
  }, [showDesktopMsgs]);
  // Tuzatish: "Buyurtma" sahifasi skladProds ni kutadi, lekin App'da e'lon qilinmagan edi (oq ekran). Sklad ma'lumoti shu yerda o'qiladi.
  const [skladProds, setSkladProds] = useState([]);
  useEffect(() => {
    if (!user) return;
    const off = onValue(ref(db, "sklad"), snap => {
      const d = snap.val() || {};
      setSkladProds(Object.entries(d).map(([k, v]) => ({ ...v, _key: k })));
    });
    return () => off();
  }, [!!user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(db, "owner_messages"), snap => {
      const d = snap.val()||{};
      const all = Object.values(d);
      const mine = all.filter(m =>
        m.to === "all" ||
        m.to === user.role ||
        m.to === user._key
      );
      setOwnerMsgs(mine.sort((a,b)=>b.time-a.time));
      const lastSeen = parseInt(localStorage.getItem("lastSeenMsg")||"0");
      const newCount = mine.filter(m=>m.time>lastSeen).length;
      setNotifications(prev => prev + newCount);
    });
  }, [user]);
  const [isMobile, setIsMobile] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("dark") === "1");

  // Dark mode colors
  // Dark mode
  useEffect(() => {
    if (dark) {
      document.documentElement.style.setProperty('--bg', '#0F172A');
      document.documentElement.style.setProperty('--card', '#1E293B');
    } else {
      document.documentElement.style.setProperty('--bg', C.bg);
      document.documentElement.style.setProperty('--card', C.card);
    }
  }, [dark]);

  useEffect(() => {
    document.body.style.background = dark ? "#0F172A" : "#F0F7FF";
    localStorage.setItem("dark", dark ? "1" : "0");
  }, [dark]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check(); window.addEventListener("resize", check); return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    onValue(ref(db, "products"), (snap) => {
      const data = snap.val();
      if (data) setProducts(Object.entries(data).map(([k, v]) => ({ ...v, _key: k })));
      else setProducts([]);
    });
  }, []);

  const prevOrderCount = useRef(0);

  // Browser notification ruxsati so'rash
  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "super_admin")) {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, [user]);

  useEffect(() => {
    onValue(ref(db, "orders"), (snap) => {
      const data = snap.val();
      if (data) {
        const list = Object.entries(data).map(([k, v]) => ({ ...v, _key: k }));
        const pendingList = list.filter(o => o.status === "pending");
        
        // Yangi buyurtma kelganda notification yuborish
        if (user && (user.role === "admin" || user.role === "super_admin")) {
          if (pendingList.length > prevOrderCount.current && prevOrderCount.current >= 0) {
            const newOrder = pendingList[pendingList.length - 1];
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("🆕 Yangi buyurtma!", {
                body: `${newOrder?.customer || "Mijoz"} — ${new Intl.NumberFormat("uz-UZ").format(newOrder?.total || 0)} so'm`,
                icon: "/icon-192.png"
              });
            }
          }
        }
        prevOrderCount.current = pendingList.length;
        setOrders(list);
        setNotifications(pendingList.length);
      } else {
        prevOrderCount.current = 0;
        setOrders([]);
      }
    });
  }, [user]);

  useEffect(() => {
    onValue(ref(db, "clients"), (snap) => {
      const data = snap.val();
      if (data) setClients(Object.entries(data).map(([k, v]) => ({ ...v, _key: k })));
      else setClients([]);
      setClientsLoaded(true);
    });
  }, []);

  const handleLogin = (u) => {
    localStorage.setItem("msmuz_user", JSON.stringify(u));
    setUser(u);
    setActive(u.role === "owner" ? "owner_dashboard" : "dashboard");
    // Ish vaqtini saqlash
    if (u.role !== "super_admin" && u.role !== "admin") {
      const loginTime = new Date().toISOString();
      push(ref(db, `worktime/${u._key || u.id}`), {
        name: u.name, action: "kirdi", time: loginTime,
        date: loginTime.split("T")[0]
      });
    }
  };

  // 2 oydan eski buyurtmalarni o'chirish
  useEffect(() => {
    if (!user || (user.role !== "super_admin" && user.role !== "admin")) return;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 2);
    const cutoffStr = cutoff.toISOString().split("T")[0];
    onValue(ref(db, "orders"), (snap) => {
      const data = snap.val();
      if (!data) return;
      Object.entries(data).forEach(([k, v]) => {
        if (v && v.date && v.date < cutoffStr) {
          set(ref(db, `orders/${k}`), null);
        }
      });
    }, { onlyOnce: true });
  }, [user]);
  const handleApproveOrder = async (key) => { await update(ref(db, `orders/${key}`), { status: "processing", approved: true }); notifyOrder(key); };
  const handleDeleteOrder = async (key) => {
    const order = orders.find(o => o._key === key);
    if (order) {
      // Nasiya bo'lsa CRM dan ayirish
      if ((order.nasiya||0) > 0) {
        const client = clients.find(c => c.name === order.customer);
        if (client) {
          const newDebt = Math.max(0, (client.debt||0) - (order.nasiya||0));
          await update(ref(db, `clients/${client._key}`), { debt: newDebt });
        }
      }
    }
    set(ref(db, `orders/${key}`), null);
    set(ref(db, `deliveries/${key}`), null);
  };
  const doDeliverOrder = async (key, proof) => {
    if (proof) {
      await set(ref(db, `deliveries/${key}`), proof);
      await update(ref(db, `orders/${key}`), { status: "delivered", hasProof: true, deliveredAt: proof.time, deliveryGps: proof.gps || null });
    } else {
      await update(ref(db, `orders/${key}`), { status: "delivered" });
    }
    notifyOrder(key);
    const order = orders.find(o => o._key === key);
    if (!order) return;
    let items = [];
    if (order.cartItems) {
      items = Array.isArray(order.cartItems) ? order.cartItems : Object.values(order.cartItems);
    }
    for (const item of items) {
      if (!item || !item.qty) continue;
      const qty = parseFloat(item.qty) || 0;
      // Do'kon mahsulotidan kamaytirish
      const clientKey = order.clientKey || order.clientId;
      const itemKey = item._key || item.productKey || item.id;
      if (clientKey && itemKey) {
        const cl = clients.find(c => c._key === clientKey);
        const cp = cl?.products?.[itemKey];
        if (cp !== undefined) {
          update(ref(db, `clients/${clientKey}/products/${itemKey}`), { stock: Math.max(0, (cp.stock||0) - qty) });
        }
      }
      // Umumiy products sklad dan kamaytirish
      const gp = products.find(p => p._key === itemKey || p.name === item.name);
      if (gp?._key) {
        update(ref(db, `products/${gp._key}`), { stock: Math.max(0, (gp.stock||0) - qty) });
      }
    }
  };
  const handleDeliverOrder = (key) => { try { localStorage.setItem("msmuz_deliver_key", key); } catch {} setDeliverKey(key); };
  const closeDeliver = () => { try { localStorage.removeItem("msmuz_deliver_key"); localStorage.removeItem("msmuz_deliver_draft"); } catch {} setDeliverKey(null); };
  const handleMarkInvoicePrinted = (key) => update(ref(db, `orders/${key}`), { invoicePrinted: true });

  const handleProfileUpdate = (u) => { try { localStorage.setItem("msmuz_user", JSON.stringify(u)); } catch {} setUser(u); };
  // Hisob o'chirilsa, paroli/telefoni o'zgarsa yoki qurilma chiqarilsa — darhol login sahifasiga
  useSessionGuard(user, setUser);

  if (!user) return <><ToastHost /><LoginPage onLogin={handleLogin} /></>;

  // Yangi foydalanuvchi yoki vaqtinchalik parol bilan kirgan foydalanuvchi uchun birinchi kirish oqimi
  if (user.welcomed === false || user.mustChange === true) return <><ToastHost /><FirstLoginFlow user={user} onUserUpdate={handleProfileUpdate} onLogout={() => { markLoggedOut(user); try { localStorage.removeItem("msmuz_user"); } catch {} setUser(null); }} /></>;

  const menuItems = getMenu(user.role);

  const renderPage = () => {
    switch (active) {
      case "owner_dashboard": return <OwnerDashboard orders={orders} clients={clients} />;
      case "owner_messages": return <OwnerMessages />;
      case "owner_users": return <OwnerUsers />;
      case "dashboard": return user.role === "sales_agent" ? <WorkerStats user={user} orders={orders} onDeliver={handleDeliverOrder} ownerMsgs={ownerMsgs} /> : <AdminDashboard orders={orders} clients={clients} ownerMsgs={ownerMsgs} />;
      case "search": return <SearchPage clients={clients} orders={orders} products={products} />;
      case "orders": return <OrdersPage user={user} orders={orders} onApprove={handleApproveOrder} onDelete={handleDeleteOrder} onDeliver={handleDeliverOrder} clients={clients} debts={appDebts} />;
      case "invoice": return <InvoicePage orders={orders||[]} onMarkInvoicePrinted={handleMarkInvoicePrinted} clients={clients} />;
      case "products_admin": return <ProductsAdminPage products={products} orders={orders} />;
      case "crm": return <CRMPage orders={orders} allProducts={products} />;
      case "sklad": return <SkladPage clients={clients} products={products} orders={orders} />;
      case "calendar": return <CalendarPage orders={orders} />;
      case "returns": return <ReturnsPage user={user} orders={orders} clients={clients} products={products} />;
      case "expenses": return <ExpensesPage user={user} orders={orders} />;
      case "tasks": return <TasksPage user={user} />;
      case "deliveries": return <DeliveriesPage orders={orders} />;
      case "debt_due": return <DebtDuePage orders={orders} clients={clients} />;
      case "workers_admin": return <WorkersAdminPage orders={orders} debts={appDebts} />;
      case "xarajat": return <XarajatPage user={user} isAdmin={user.role==="admin"||user.role==="super_admin"} />;
      case "settings": return <SettingsPage />;
      case "reports": return <ReportsPage orders={orders} clients={clients} products={products} user={user} clientsLoaded={clientsLoaded} />;
      case "requests": return <ResetRequestsPage user={user} />;
      case "devices": return <DevicesPage user={user} />;
      case "create_order": return <CreateOrderPage user={user} products={products} setActive={setActive} clients={clients} skladProds={skladProds} />;
      default: return user.role === "sales_agent" ? <WorkerStats user={user} orders={orders} onDeliver={handleDeliverOrder} /> : <AdminDashboard orders={orders} clients={clients} />;
    }
  };

  const deliverOrder = deliverKey ? orders.find(o => o._key === deliverKey && o.status !== "delivered") : null;
  const deliverEl = deliverOrder ? <DeliverModal order={deliverOrder} onCancel={closeDeliver} onConfirm={async (proof) => { await doDeliverOrder(deliverKey, proof); closeDeliver(); msmToast("Yetkazish tasdiqlandi", "ok"); }} /> : null;
  const profileModal = showProfile ? <ProfileModal user={user} onClose={() => setShowProfile(false)} onUserUpdate={handleProfileUpdate} /> : null;

  if (isMobile) return (
    <div className={"msm-app msm-mobile" + (dark ? " msm-dark" : "")} style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif", background: dark ? "#0F172A" : C.bg, overflow: "hidden" }}>
      <MotionStyles />
      <ToastHost />
      <MobileTopbar user={user} notifications={notifications} setNotifications={setNotifications} ownerMsgs={ownerMsgs} onProfile={() => setShowProfile(true)} />
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 14px", paddingBottom: 80 }}><AccessRequestBanner user={user} hide={active === "devices"} onOpen={() => setActive("devices")} /><PageTransition pageKey={active}>{renderPage()}</PageTransition></div>
      <MobileNav menuItems={menuItems} active={active} setActive={setActive} onLogout={() => {
              if (user && user.role !== 'super_admin' && user.role !== 'admin') {
                push(ref(db, `worktime/${user._key || user.id}`), {
                  name: user.name, action: "chiqdi", time: new Date().toISOString(),
                  date: new Date().toISOString().split("T")[0]
                });
              }
              markLoggedOut(user);
              localStorage.removeItem("msmuz_user");
              setUser(null);
            }} />
      {profileModal}
      {deliverEl}
      <DarkTextFix active={dark} />
      <ScrollButtons mobile />
    </div>
  );

  return (
    <div className={"msm-app" + (dark ? " msm-dark" : "")} style={{ display: "flex", height: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif", background: dark ? "#0F172A" : C.bg, overflow: "hidden" }}>
      <MotionStyles />
      <ToastHost />
      <Sidebar user={user} active={active} setActive={setActive} menuItems={menuItems} collapsed={collapsed} setCollapsed={setCollapsed} onLogout={() => {
              if (user && user.role !== 'super_admin' && user.role !== 'admin') {
                push(ref(db, `worktime/${user._key || user.id}`), {
                  name: user.name, action: "chiqdi", time: new Date().toISOString(),
                  date: new Date().toISOString().split("T")[0]
                });
              }
              markLoggedOut(user);
              localStorage.removeItem("msmuz_user");
              setUser(null);
            }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ height: 56, background: dark ? "#1E293B" : "#fff", borderBottom: `1px solid ${dark ? "#334155" : C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", flexShrink: 0 }}>
          <span style={{ color: dark ? "#F1F5F9" : C.text, fontWeight: 800, fontSize: 13 }}>Salom, {(user.name||"?").split(" ")[0]} 👋</span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {(user.role === "admin" || user.role === "super_admin") && orders.filter(o => o.status === "pending").length > 0 && (
              <div style={{ background: C.yellowBg, color: C.yellow, padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: "pointer" }} onClick={() => setActive("orders")}>
                🆕 {orders.filter(o => o.status === "pending").length} yangi buyurtma
              </div>
            )}
            <div style={{ cursor: "pointer", fontSize: 20 }} onClick={() => setDark(d => !d)} title="Dark mode">
              {dark ? "☀️" : "🌙"}
            </div>
            <div data-msm-bell="1" style={{ position: "relative", cursor: "pointer" }} onClick={() => { setShowDesktopMsgs(v=>!v); setNotifications(0); localStorage.setItem("lastSeenMsg", Date.now().toString()); }}>
              <span style={{ fontSize: 20 }}>🔔</span>
              {notifications > 0 && <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", width: 16, height: 16, borderRadius: "50%", fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{notifications}</span>}
              {showDesktopMsgs && (
                <div onClick={e=>e.stopPropagation()} style={{ position:"absolute", top:36, right:0, background:"#fff", borderRadius:14, padding:16, width:320, maxHeight:400, overflowY:"auto", boxShadow:"0 8px 32px rgba(0,0,0,0.18)", zIndex:9999, border:`1px solid ${C.border}` }}>
                  <h4 style={{ color:"#7C3AED", fontWeight:900, fontSize:14, margin:"0 0 12px" }}>📨 Egasidan xabarlar</h4>
                  {(ownerMsgs||[]).length===0 ? <p style={{ color:C.textMuted, textAlign:"center", padding:16 }}>Xabar yo'q</p> : (ownerMsgs||[]).map((m,i)=>(
                    <div key={i} style={{ padding:"10px 12px", marginBottom:8, background:"#F5F3FF", borderRadius:10, borderLeft:"3px solid #7C3AED" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                        <span style={{ color:"#7C3AED", fontWeight:700, fontSize:11 }}>👑 {m.from||"Egasi"}</span>
                        <span style={{ color:C.textSub, fontSize:11 }}>{m.date}</span>
                      </div>
                      <p style={{ color:C.text, fontSize:13, fontWeight:600, margin:0 }}>{m.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div onClick={() => setShowProfile(true)} style={{ cursor: "pointer" }} title="Profil"><Av name={user.name} size={30} color={ROLE_COLORS[user.role] || C.primary} /></div>
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 20 }}><AccessRequestBanner user={user} hide={active === "devices"} onOpen={() => setActive("devices")} /><PageTransition pageKey={active}>{renderPage()}</PageTransition></div>
      </div>
      {profileModal}
      {deliverEl}
      <DarkTextFix active={dark} />
      <ScrollButtons />
    </div>
  );
}

"use strict";
const express = require("express"), session = require("express-session");
const crypto = require("crypto"), path = require("path");
const DB_FILE = process.env.DB_PATH || path.join(__dirname, "board.db");
let db;
try { const Database = require("better-sqlite3"); db = new Database(DB_FILE); db.pragma("journal_mode = WAL"); db.pragma("foreign_keys = ON"); }
catch (e) { // запасной вариант: встроенный SQLite Node.js 22+ (если better-sqlite3 не установился)
  const { DatabaseSync } = require("node:sqlite"); db = new DatabaseSync(DB_FILE); db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
}
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@board.local").toLowerCase();
const hashPw = p => { const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + crypto.scryptSync(p, salt, 64).toString("hex"); };
const checkPw = (p, h) => { const [salt, k] = h.split(":"); if (!k) return false; const a = Buffer.from(k, "hex"), b = crypto.scryptSync(p, salt, 64); return a.length === b.length && crypto.timingSafeEqual(a, b); };
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
  password_hash TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, icon TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ads(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id), title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 80),
  description TEXT NOT NULL, price_rub INTEGER NOT NULL CHECK(price_rub>=0), city TEXT NOT NULL, photo TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','closed')), views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_ads_cat ON ads(category_id,status,created_at);
CREATE INDEX IF NOT EXISTS idx_ads_user ON ads(user_id,created_at);
`);
if (!db.prepare("SELECT 1 FROM categories").get()) {
  [["Детский мир","🍼"],["Недвижимость","🏠"],["Транспорт","🚗"],["Работа","💼"],["Животные","🐾"],["Дом и сад","🛋️"],
   ["Электроника","📱"],["Бизнес и услуги","🛠️"],["Мода и стиль","👠"],["Хобби, отдых и спорт","🎸"],["Помощь","🛟"],["Обмен","🔄"]]
   .forEach((c, i) => db.prepare("INSERT INTO categories(id,name,icon) VALUES(?,?,?)").run(i + 1, c[0], c[1]));
  const uid = db.prepare("INSERT INTO users(email,name,phone,password_hash,is_admin) VALUES('demo@board.local','Демо-продавец','+79000000001','x:x',0)").run().lastInsertRowid;
  [[7,"Ноутбук MacBook Air 13","Состояние хорошее, комплект, чек.",54000,"Иркутск"],[7,"Смартфон iPhone 12","Без царапин, аккумулятор 87%.",31000,"Ангарск"],
   [3,"Велосипед горный","Рама алюминий, 21 скорость.",12500,"Иркутск"],[5,"Котята мейн-кун","Привиты, к лотку приучены.",0,"Ангарск"],
   [2,"Сдам 1-комнатную квартиру","Центр, мебель, интернет.",18000,"Иркутск"],[4,"Требуется курьер","График 2/2, оплата еженедельно.",45000,"Иркутск"],
   [1,"Детская коляска","Трансформер 2 в 1, отличное состояние.",6500,"Шелехов"],[10,"Гитара акустическая","В комплекте чехол и струны.",7000,"Иркутск"]]
   .forEach(a => db.prepare("INSERT INTO ads(user_id,category_id,title,description,price_rub,city) VALUES(?,?,?,?,?,?)").run(uid, ...a));
}
if (!db.prepare("SELECT 1 FROM users WHERE email=?").get(ADMIN_EMAIL))
  db.prepare("INSERT INTO users(email,name,phone,password_hash,is_admin) VALUES(?,?,?,?,1)").run(ADMIN_EMAIL, "Администратор", "+70000000000", hashPw(process.env.ADMIN_PASSWORD || "admin123"));
const app = express();
app.set("trust proxy", 1); app.use(express.json({ limit: "1mb" }));
app.use(session({ name: "ads.sid", secret: process.env.SESSION_SECRET || "dev-secret-change-me", resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 7 * 864e5 } }));
const fail = (res, m, c = 400) => res.status(c).json({ error: m });
const login = (req, res, next) => req.session.userId ? next() : fail(res, "Сначала войдите в аккаунт", 401);
const me = req => db.prepare("SELECT id,email,phone,name,is_admin FROM users WHERE id=?").get(req.session.userId);

const normPhone = v => { const d = String(v || "").replace(/\D/g, ""); return /^[78]?\d{10}$/.test(d) ? "+7" + d.slice(-10) : null; };
const tries = new Map();
const tooMany = k => { const t = (tries.get(k) || []).filter(x => Date.now() - x < 9e5); tries.set(k, t); return t.length >= 8; };
const startSession = (req, uid, cb) => req.session.regenerate(err => { if (err) return cb(err); req.session.userId = uid; cb(); });
app.post("/api/auth/register", (req, res) => {
  const b = req.body, name = String(b.name || "").trim(), email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
  const ph = normPhone(b.phone);
  if (name.length < 2 || name.length > 40) return fail(res, "Имя: от 2 до 40 символов");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 80) return fail(res, "Введите корректный email");
  if (!ph) return fail(res, "Введите корректный номер телефона");
  if (pw.length < 6 || pw.length > 72) return fail(res, "Пароль: от 6 символов");
  if (pw !== String(b.password2 || "")) return fail(res, "Пароли не совпадают");
  if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) return fail(res, "Этот email уже зарегистрирован");
  const id = db.prepare("INSERT INTO users(email,name,phone,password_hash,is_admin) VALUES(?,?,?,?,?)").run(email, name, ph, hashPw(pw), email === ADMIN_EMAIL ? 1 : 0).lastInsertRowid;
  startSession(req, id, err => err ? fail(res, "Ошибка сессии", 500) : res.json({ ok: true }));
});
app.post("/api/auth/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase(), k = req.ip + email;
  if (tooMany(k)) return fail(res, "Слишком много попыток, подождите 15 минут", 429);
  const u = db.prepare("SELECT id,password_hash FROM users WHERE email=?").get(email);
  if (!u || !checkPw(String(req.body.password || ""), u.password_hash)) { tries.set(k, [...(tries.get(k) || []), Date.now()]); return fail(res, "Неверный email или пароль", 401); }
  tries.delete(k);
  startSession(req, u.id, err => err ? fail(res, "Ошибка сессии", 500) : res.json({ ok: true }));
});
app.post("/api/auth/logout", (req, res) => req.session.destroy(() => { res.clearCookie("ads.sid"); res.json({ ok: true }); }));
app.get("/api/me", login, (req, res) => { const u = me(req); res.json({ email: u.email, phone: u.phone, name: u.name, isAdmin: !!u.is_admin }); });

app.get("/api/categories", (req, res) => res.json(db.prepare(
  "SELECT c.id,c.name,c.icon,(SELECT COUNT(*) FROM ads a WHERE a.category_id=c.id AND a.status='active') n FROM categories c ORDER BY c.id").all()));
const AD = `SELECT a.id,a.title,a.price_rub,a.city,a.photo,a.status,a.views,a.created_at,c.name category,c.icon,c.id category_id FROM ads a JOIN categories c ON c.id=a.category_id`;
app.get("/api/ads", (req, res) => {
  const w = ["a.status='active'"], p = [];
  if (+req.query.category) { w.push("a.category_id=?"); p.push(+req.query.category); }
  const q = String(req.query.q || "").trim().toLowerCase();
  if (q) { w.push("(lower(a.title) LIKE ? OR lower(a.description) LIKE ? OR lower(a.city) LIKE ?)"); p.push(...Array(3).fill("%" + q.replace(/[%_]/g, "") + "%")); }
  const ord = { cheap: "a.price_rub ASC", expensive: "a.price_rub DESC", popular: "a.views DESC" }[req.query.sort] || "a.id DESC";
  res.json(db.prepare(`${AD} WHERE ${w.join(" AND ")} ORDER BY ${ord} LIMIT 200`).all(...p));
});
app.get("/api/ads/:id", (req, res) => {
  const a = db.prepare(`SELECT a.*,c.name category,u.name seller,u.phone,u.id uid FROM ads a JOIN categories c ON c.id=a.category_id JOIN users u ON u.id=a.user_id WHERE a.id=?`).get(req.params.id);
  if (!a) return fail(res, "Объявление не найдено", 404);
  if (a.status !== "active" && a.uid !== req.session.userId) return fail(res, "Объявление снято с публикации", 404);
  db.prepare("UPDATE ads SET views=views+1 WHERE id=?").run(a.id);
  const own = a.uid === req.session.userId, u = req.session.userId ? me(req) : null;
  res.json({ ...a, views: a.views + 1, phone: req.session.userId ? a.phone : null, own, canDelete: own || !!(u && u.is_admin), uid: undefined });
});
app.get("/api/my/ads", login, (req, res) => res.json(db.prepare(`SELECT a.*,c.name category,c.icon FROM ads a JOIN categories c ON c.id=a.category_id WHERE a.user_id=? ORDER BY a.id DESC`).all(req.session.userId)));
function adData(b) {
  const title = String(b.title || "").trim(), desc = String(b.description || "").trim(), city = String(b.city || "").trim();
  const price = parseInt(b.price, 10), cat = db.prepare("SELECT id FROM categories WHERE id=?").get(+b.category);
  if (title.length < 3 || title.length > 80) return { error: "Заголовок: от 3 до 80 символов" };
  if (!desc || desc.length > 2000) return { error: "Добавьте описание (до 2000 символов)" };
  if (!city || city.length > 40) return { error: "Укажите город" };
  if (!(price >= 0) || price > 1e9) return { error: "Некорректная цена" };
  if (!cat) return { error: "Выберите категорию" };
  let photo;
  if (b.photo === null) photo = null;
  else if (b.photo) { photo = String(b.photo); if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 700000) return { error: "Фото: только JPEG до ~500 КБ" }; }
  return { title, desc, city, price, cat: cat.id, photo };
}
app.post("/api/ads", login, (req, res) => {
  const d = adData(req.body); if (d.error) return fail(res, d.error);
  const id = db.prepare("INSERT INTO ads(user_id,category_id,title,description,price_rub,city,photo) VALUES(?,?,?,?,?,?,?)").run(req.session.userId, d.cat, d.title, d.desc, d.price, d.city, d.photo || null).lastInsertRowid;
  res.json({ id });
});
app.put("/api/ads/:id", login, (req, res) => {
  const d = adData(req.body); if (d.error) return fail(res, d.error);
  const r = db.prepare("UPDATE ads SET category_id=?,title=?,description=?,price_rub=?,city=? WHERE id=? AND user_id=?").run(d.cat, d.title, d.desc, d.price, d.city, req.params.id, req.session.userId);
  if (!r.changes) return fail(res, "Нет доступа", 403);
  if (d.photo !== undefined) db.prepare("UPDATE ads SET photo=? WHERE id=?").run(d.photo, req.params.id);
  res.json({ ok: true });
});
app.post("/api/me/profile", login, (req, res) => {
  const name = String(req.body.name || "").trim(), phone = normPhone(req.body.phone);
  if (name.length < 2 || name.length > 40) return fail(res, "Имя: от 2 до 40 символов");
  if (!phone) return fail(res, "Введите корректный номер телефона");
  db.prepare("UPDATE users SET name=?,phone=? WHERE id=?").run(name, phone, req.session.userId); res.json({ ok: true });
});
app.post("/api/me/password", login, (req, res) => {
  const u = db.prepare("SELECT password_hash FROM users WHERE id=?").get(req.session.userId), pw = String(req.body.password || "");
  if (!checkPw(String(req.body.old || ""), u.password_hash)) return fail(res, "Текущий пароль неверный");
  if (pw.length < 6 || pw.length > 72) return fail(res, "Новый пароль: от 6 символов");
  if (pw !== String(req.body.password2 || "")) return fail(res, "Пароли не совпадают");
  db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hashPw(pw), req.session.userId); res.json({ ok: true });
});
app.post("/api/ads/:id/status", login, (req, res) => {
  const st = req.body.status === "closed" ? "closed" : "active";
  const r = db.prepare("UPDATE ads SET status=? WHERE id=? AND user_id=?").run(st, req.params.id, req.session.userId);
  r.changes ? res.json({ ok: true }) : fail(res, "Нет доступа", 403);
});
app.delete("/api/ads/:id", login, (req, res) => {
  const u = me(req), r = u.is_admin ? db.prepare("DELETE FROM ads WHERE id=?").run(req.params.id) : db.prepare("DELETE FROM ads WHERE id=? AND user_id=?").run(req.params.id, u.id);
  r.changes ? res.json({ ok: true }) : fail(res, "Нет доступа", 403);
});
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));
app.listen(process.env.PORT || 3000, () => console.log("Server started"));

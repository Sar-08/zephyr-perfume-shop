require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const path = require("path");
const db = require("./db");

const isProd = process.env.NODE_ENV === "production";
let SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  if (isProd) { console.error("JWT_SECRET must be set in production."); process.exit(1); }
  SECRET = "dev-only-secret-change-me";
  console.warn("No JWT_SECRET set: using a development secret. Copy .env.example to .env.");
}

const app = express();
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

/* ---------- Helpers ---------- */
const COOKIE = "zephyr_token";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bad = (res, message, status = 400) => res.status(status).json({ error: message });
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function startSession(res, user) {
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: "7d" });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: isProd, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function currentUser(req) {
  const token = req.cookies[COOKIE];
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, SECRET);
    return db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(id) || null;
  } catch { return null; }
}

function requireLogin(req, res, next) {
  const user = currentUser(req);
  if (!user) return bad(res, "Please log in first.", 401);
  req.user = user;
  next();
}

const toProduct = r => ({ id: r.id, name: r.name, gender: r.gender, price: r.price, size: r.size, image: r.image, color: r.color, notes: r.notes, trending: !!r.trending });

/* ---------- Products ---------- */
app.get("/api/products", (req, res) => {
  res.json(db.prepare("SELECT * FROM products ORDER BY id").all().map(toProduct));
});

/* ---------- Accounts ---------- */
app.post("/api/auth/register", (req, res) => {
  const name = text(req.body?.name, 60);
  const email = text(req.body?.email, 100);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!name) return bad(res, "Please enter your name.");
  if (!EMAIL.test(email)) return bad(res, "Please enter a valid email address.");
  if (password.length < 8 || password.length > 72) return bad(res, "Password must be 8 to 72 characters.");
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return bad(res, "An account with that email already exists.", 409);

  const hash = bcrypt.hashSync(password, 10);
  const id = db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run(name, email, hash).lastInsertRowid;
  const user = { id: Number(id), name, email };
  startSession(res, user);
  res.status(201).json({ user });
});

app.post("/api/auth/login", (req, res) => {
  const email = text(req.body?.email, 100);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  const ok = bcrypt.compareSync(password, row ? row.password_hash : DUMMY_HASH);   // same work either way
  if (!row || !ok) return bad(res, "Incorrect email or password.", 401);
  startSession(res, row);
  res.json({ user: { id: row.id, name: row.name, email: row.email } });
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  res.json({ user: currentUser(req) });
});

/* ---------- Orders ---------- */
const orderShape = (o, items) => ({
  id: o.id, date: o.created_at, status: o.status, total: o.total,
  customer: { name: o.name, email: o.email, phone: o.phone, address: o.address, city: o.city, pincode: o.pincode },
  items: items.map(i => ({ id: i.product_id, name: i.name, price: i.price, qty: i.qty }))
});

app.post("/api/orders", requireLogin, (req, res) => {
  const { items, customer } = req.body || {};
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) return bad(res, "Your cart is empty.");

  /* Prices come from the database, never from the browser. */
  const wanted = new Map();
  for (const it of items) {
    const id = Number(it?.id), qty = Number(it?.qty);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 10) return bad(res, "Invalid item in cart.");
    wanted.set(id, Math.min(10, (wanted.get(id) || 0) + qty));
  }
  const lines = [];
  for (const [id, qty] of wanted) {
    const p = db.prepare("SELECT id, name, price FROM products WHERE id = ?").get(id);
    if (!p) return bad(res, "One of the items is no longer available.");
    lines.push({ product_id: p.id, name: p.name, price: p.price, qty });
  }

  const c = {
    name: text(customer?.name, 80), email: text(customer?.email, 100), phone: text(customer?.phone, 10),
    address: text(customer?.address, 300), city: text(customer?.city, 80), pincode: text(customer?.pincode, 6)
  };
  if (!c.name || !c.address || !c.city) return bad(res, "Please fill in your name, address and city.");
  if (!EMAIL.test(c.email)) return bad(res, "Please enter a valid email address.");
  if (!/^[0-9]{10}$/.test(c.phone)) return bad(res, "Phone number must be 10 digits.");
  if (!/^[0-9]{6}$/.test(c.pincode)) return bad(res, "Pincode must be 6 digits.");

  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const createdAt = new Date().toISOString();
  const place = db.transaction(() => {
    let id;
    do { id = "ZP" + crypto.randomInt(10000000, 100000000); } while (db.prepare("SELECT 1 FROM orders WHERE id = ?").get(id));
    db.prepare(`INSERT INTO orders (id, user_id, created_at, total, name, email, phone, address, city, pincode)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, req.user.id, createdAt, total, c.name, c.email, c.phone, c.address, c.city, c.pincode);
    const add = db.prepare("INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?, ?, ?, ?, ?)");
    for (const l of lines) add.run(id, l.product_id, l.name, l.price, l.qty);
    return id;
  });
  const orderId = place();
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
  res.status(201).json({ order: orderShape(order, lines) });
});

app.get("/api/orders", requireLogin, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, rowid DESC").all(req.user.id);
  const itemsOf = db.prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id");
  res.json({ orders: orders.map(o => orderShape(o, itemsOf.all(o.id))) });
});

/* ---------- Wishlist ---------- */
app.get("/api/wishlist", requireLogin, (req, res) => {
  const rows = db.prepare(`SELECT p.* FROM wishlist w JOIN products p ON p.id = w.product_id
                           WHERE w.user_id = ? ORDER BY w.created_at DESC, p.id`).all(req.user.id);
  res.json({ products: rows.map(toProduct) });
});

app.post("/api/wishlist/:id", requireLogin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || !db.prepare("SELECT 1 FROM products WHERE id = ?").get(id)) return bad(res, "Product not found.", 404);
  db.prepare("INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)").run(req.user.id, id);
  res.status(201).json({ ok: true });
});

app.delete("/api/wishlist/:id", requireLogin, (req, res) => {
  db.prepare("DELETE FROM wishlist WHERE user_id = ? AND product_id = ?").run(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});

/* ---------- Frontend, 404s, errors ---------- */
app.use("/api", (req, res) => bad(res, "Not found.", 404));
app.use(express.static(path.join(__dirname, "public")));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return bad(res, "Invalid JSON.");
  console.error(err);
  bad(res, "Something went wrong on our side.", 500);
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Zephyr is running at http://localhost:${port}`));
}

module.exports = app;
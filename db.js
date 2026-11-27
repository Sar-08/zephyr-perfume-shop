/* Database setup: creates the tables and keeps the products table in step with products.json. */
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(process.env.DB_FILE || path.join(dataDir, "zephyr.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id       INTEGER PRIMARY KEY,
    name     TEXT NOT NULL,
    gender   TEXT NOT NULL CHECK (gender IN ('men', 'women')),
    price    INTEGER NOT NULL CHECK (price > 0),
    size     TEXT NOT NULL,
    image    TEXT NOT NULL DEFAULT '',
    color    TEXT NOT NULL DEFAULT '#cccccc',
    notes    TEXT NOT NULL DEFAULT '',
    trending INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id         TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'Placed',
    total      INTEGER NOT NULL,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    phone      TEXT NOT NULL,
    address    TEXT NOT NULL,
    city       TEXT NOT NULL,
    pincode    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL,
    name       TEXT NOT NULL,
    price      INTEGER NOT NULL,
    qty        INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wishlist (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, product_id)
  );
`);

/* Edit products.json and restart the server: new products are added, changed ones updated,
   removed ones deleted. Past orders keep their own copy of name and price. */
function syncProducts() {
  const products = JSON.parse(fs.readFileSync(path.join(__dirname, "products.json"), "utf8"));
  const upsert = db.prepare(`
    INSERT INTO products (id, name, gender, price, size, image, color, notes, trending)
    VALUES (@id, @name, @gender, @price, @size, @image, @color, @notes, @trending)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, gender = excluded.gender, price = excluded.price,
      size = excluded.size, image = excluded.image, color = excluded.color, notes = excluded.notes,
      trending = excluded.trending`);
  db.transaction(() => {
    for (const p of products) {
      upsert.run({ image: "", color: "#cccccc", notes: "", ...p, trending: p.trending ? 1 : 0 });
    }
    const ids = products.map(p => p.id);
    db.prepare(`DELETE FROM products WHERE id NOT IN (${ids.map(() => "?").join(",") || "NULL"})`).run(...ids);
  })();
}
syncProducts();

module.exports = db;
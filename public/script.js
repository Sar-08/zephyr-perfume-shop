/* ===== Helpers ===== */
const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const findProduct = id => PRODUCTS.find(p => p.id === Number(id));

/* Shows the product photo if one is set, otherwise the bottle drawing.
   Use this on every page that shows a product. */
function productImage(p) {
  return p.image
    ? `<img class="product-img" src="${p.image}" alt="${p.name}" loading="lazy">`
    : `<svg class="bottle" style="color:${p.color}" viewBox="0 0 100 140" role="img" aria-label="${p.name} bottle"><use href="#i-bottle"/></svg>`;
}
const readStore = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
const writeStore = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ } };

/* ===== Cart =====
   Only ids and quantities are saved. Prices are looked up from PRODUCTS each time,
   so the total always uses the current price from products.js. */
const CART_KEY = "zephyr_cart";
const ORDERS_KEY = "zephyr_orders";

const Cart = {
  items: () => readStore(CART_KEY).filter(i => findProduct(i.id)),
  add(id, qty = 1) {
    const items = readStore(CART_KEY);
    const row = items.find(i => i.id === Number(id));
    row ? (row.qty += qty) : items.push({ id: Number(id), qty });
    writeStore(CART_KEY, items);
    updateBadge();
  },
  setQty(id, qty) {
    const items = readStore(CART_KEY)
      .map(i => (i.id === Number(id) ? { ...i, qty } : i))
      .filter(i => i.qty > 0);
    writeStore(CART_KEY, items);
    updateBadge();
  },
  clear() { writeStore(CART_KEY, []); updateBadge(); },
  count: () => Cart.items().reduce((sum, i) => sum + i.qty, 0),
  total: () => Cart.items().reduce((sum, i) => sum + findProduct(i.id).price * i.qty, 0)
};

/* Placing an order fetches each price from PRODUCTS at that moment and saves a snapshot,
   so past orders keep the price the customer paid even if prices change later. */
function placeOrder(customer) {
  const items = Cart.items().map(i => {
    const p = findProduct(i.id);
    return { id: p.id, name: p.name, price: p.price, qty: i.qty };
  });
  if (!items.length) return null;
  const order = {
    id: "ZP" + Date.now().toString().slice(-8),
    date: new Date().toISOString(),
    customer,
    items,
    total: Cart.total(),
    status: "Placed"
  };
  writeStore(ORDERS_KEY, [order, ...readStore(ORDERS_KEY)]);
  Cart.clear();
  return order;
}

function updateBadge() {
  const badge = document.getElementById("cart-count");
  if (!badge) return;
  const n = Cart.count();
  badge.textContent = n;
  badge.hidden = n === 0;
}

/* ===== Product cards (used by the homepage and the shop page) ===== */
function productCard(p, showNotes = false) {
  return `
    <article class="product-card">
      <a class="product-card__link" href="product.html?id=${p.id}">
        ${productImage(p)}
        <span class="product-card__name">${p.name}</span>
        <span class="product-card__price">${money(p.price)}</span>
        ${showNotes ? `<span class="product-card__notes">${p.size} · ${p.notes}</span>` : ""}
      </a>
      <button type="button" class="btn btn--outline btn--sm" data-add="${p.id}">Add to cart</button>
    </article>`;
}

function bindAddToCart(container) {
  container.addEventListener("click", e => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    Cart.add(btn.dataset.add);
    btn.textContent = "Added";
    setTimeout(() => (btn.textContent = "Add to cart"), 1200);
  });
}

/* ===== Homepage: trending products ===== */
function renderTrending() {
  const list = document.getElementById("trending-list");
  if (!list) return;
  list.innerHTML = PRODUCTS.filter(p => p.trending).map(p => productCard(p)).join("");
  bindAddToCart(list);
}

/* ===== Shop page: filter by ?gender=men|women, sort by price ===== */
function renderShop() {
  const grid = document.getElementById("shop-grid");
  if (!grid) return;

  const asked = new URLSearchParams(location.search).get("gender");
  const gender = ["men", "women"].includes(asked) ? asked : "all";
  const titles = { all: "All Fragrances", men: "Men's Fragrances", women: "Women's Fragrances" };
  const sortSelect = document.getElementById("sort");

  document.getElementById("shop-title").textContent = titles[gender];
  document.title = titles[gender] + " | Zephyr";
  document.querySelectorAll("[data-filter]").forEach(a => a.classList.toggle("is-active", a.dataset.filter === gender));
  document.querySelectorAll(".main-nav a").forEach(a => {
    a.classList.toggle("is-active", new URL(a.href).searchParams.get("gender") === gender && gender !== "all");
  });

  function draw() {
    const list = PRODUCTS.filter(p => gender === "all" || p.gender === gender);
    if (sortSelect.value === "low") list.sort((a, b) => a.price - b.price);
    if (sortSelect.value === "high") list.sort((a, b) => b.price - a.price);
    document.getElementById("shop-count").textContent = `${list.length} ${list.length === 1 ? "fragrance" : "fragrances"}`;
    grid.innerHTML = list.length
      ? list.map(p => productCard(p, true)).join("")
      : '<p class="empty-state">No fragrances here yet.</p>';
  }

  sortSelect.addEventListener("change", draw);
  bindAddToCart(grid);
  draw();
}

/* ===== Product page: product.html?id=1 ===== */
function renderProduct() {
  const box = document.getElementById("product-detail");
  if (!box) return;

  const p = findProduct(new URLSearchParams(location.search).get("id"));
  if (!p) {
    document.title = "Not found | Zephyr";
    box.innerHTML = `
      <div class="empty-state">
        <p>We couldn't find that fragrance.</p>
        <a class="btn btn--outline" href="shop.html">Back to shop</a>
      </div>`;
    return;
  }

  const who = p.gender === "men" ? "Men" : "Women";
  document.title = `${p.name} | Zephyr`;
  box.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="shop.html">Shop</a> / <a href="shop.html?gender=${p.gender}">${who}</a> / <span>${p.name}</span>
    </nav>
    <div class="detail">
      <div class="detail__media">${productImage(p)}</div>
      <div class="detail__info">
        <h1>${p.name}</h1>
        <p class="detail__meta">For ${who.toLowerCase()} · ${p.size}</p>
        <p class="detail__price">${money(p.price)}</p>
        <dl class="detail__notes">
          <dt>Scent notes</dt>
          <dd>${p.notes}</dd>
        </dl>
        <div class="detail__buy">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" data-qty="-1" aria-label="Decrease quantity">−</button>
            <output id="qty-value">1</output>
            <button type="button" data-qty="1" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn--primary" id="add-btn">Add to cart</button>
        </div>
        <p class="detail__msg" id="added-msg" aria-live="polite"></p>
      </div>
    </div>`;

  let qty = 1;
  const qtyOut = document.getElementById("qty-value");
  box.querySelectorAll("[data-qty]").forEach(btn => {
    btn.addEventListener("click", () => {
      qty = Math.min(10, Math.max(1, qty + Number(btn.dataset.qty)));
      qtyOut.textContent = qty;
    });
  });
  document.getElementById("add-btn").addEventListener("click", () => {
    Cart.add(p.id, qty);
    document.getElementById("added-msg").innerHTML =
      `Added ${qty} to your cart. <a href="cart.html">View cart</a>`;
  });
}

/* ===== Cart page: cart.html ===== */
function renderCart() {
  const list = document.getElementById("cart-list");
  if (!list) return;
  const content = document.getElementById("cart-content");
  const empty = document.getElementById("cart-empty");
  const totals = document.getElementById("cart-totals");
  const form = document.getElementById("checkout-form");
  const done = document.getElementById("order-done");

  /* Redraws only the list and totals, so what the customer has typed in the form is kept. */
  function draw() {
    const items = Cart.items();
    content.hidden = items.length === 0;
    empty.hidden = items.length !== 0;
    list.innerHTML = items.map(i => {
      const p = findProduct(i.id);
      return `
        <li class="cart-item" data-id="${p.id}">
          <a class="cart-item__img" href="product.html?id=${p.id}">${productImage(p)}</a>
          <div class="cart-item__info">
            <a class="cart-item__name" href="product.html?id=${p.id}">${p.name}</a>
            <span class="cart-item__meta">${p.size} · ${money(p.price)} each</span>
            <button type="button" class="link-btn" data-remove="${p.id}">Remove</button>
          </div>
          <div class="qty" role="group" aria-label="Quantity of ${p.name}">
            <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
            <output>${i.qty}</output>
            <button type="button" data-step="1" aria-label="Increase quantity">+</button>
          </div>
          <span class="cart-item__total">${money(p.price * i.qty)}</span>
        </li>`;
    }).join("");
    totals.innerHTML = `
      <div><dt>Subtotal</dt><dd>${money(Cart.total())}</dd></div>
      <div><dt>Delivery</dt><dd>Free</dd></div>
      <div class="summary__total"><dt>Total</dt><dd>${money(Cart.total())}</dd></div>`;
  }

  list.addEventListener("click", e => {
    const row = e.target.closest(".cart-item");
    if (!row) return;
    const id = Number(row.dataset.id);
    const current = Cart.items().find(i => i.id === id);
    if (e.target.closest("[data-remove]")) Cart.setQty(id, 0);
    const step = e.target.closest("[data-step]");
    if (step) Cart.setQty(id, Math.min(10, current.qty + Number(step.dataset.step)));
    draw();
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const order = placeOrder(data);
    if (!order) return draw();
    content.hidden = true;
    done.hidden = false;
    done.innerHTML = `
      <h2>Thank you, ${esc(data.name)}!</h2>
      <p>Your order <strong>${esc(order.id)}</strong> has been placed.</p>
      <p>${order.items.reduce((n, i) => n + i.qty, 0)} item(s) · ${money(order.total)} to pay on delivery</p>
      <p class="order-done__actions">
        <a class="btn btn--primary" href="orders.html">View my orders</a>
        <a class="btn btn--outline" href="shop.html">Continue shopping</a>
      </p>`;
    window.scrollTo({ top: 0 });
  });

  draw();
}

/* ===== Orders page: orders.html ===== */
function renderOrders() {
  const box = document.getElementById("orders-list");
  if (!box) return;

  const nav = document.querySelector('.main-nav a[href="orders.html"]');
  if (nav) nav.classList.add("is-active");

  const orders = readStore(ORDERS_KEY);   // newest first
  if (!Array.isArray(orders) || !orders.length) {
    box.innerHTML = `
      <div class="empty-state">
        <p>You haven't placed any orders yet.</p>
        <a class="btn btn--outline" href="shop.html">Start shopping</a>
      </div>`;
    return;
  }

  const day = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  box.innerHTML = orders.map(o => {
    const c = o.customer || {};
    const items = Array.isArray(o.items) ? o.items : [];
    return `
      <article class="order-card">
        <header class="order-card__head">
          <div><span class="order-card__label">Order</span><strong>${esc(o.id)}</strong></div>
          <div><span class="order-card__label">Placed on</span>${esc(day(o.date))}</div>
          <div><span class="order-card__label">Total</span>${money(Number(o.total))}</div>
          <span class="status">${esc(o.status)}</span>
        </header>
        <ul class="order-card__items">
          ${items.map(i => `
            <li>
              <span>${esc(i.name)} <span class="order-card__qty">× ${Number(i.qty)}</span></span>
              <span>${money(Number(i.price) * Number(i.qty))}</span>
            </li>`).join("")}
        </ul>
        <p class="order-card__ship">
          <strong>Delivering to</strong> ${esc(c.name)}, ${esc(c.address)}, ${esc(c.city)} ${esc(c.pincode)} · ${esc(c.phone)}
        </p>
      </article>`;
  }).join("");
}

/* ===== Homepage: store finder ===== */
function showStoreMessage(text) {
  const out = document.getElementById("store-results");
  if (out) out.textContent = text;
}

function distanceKm(a, b) {
  const rad = d => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
            Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function initStoreFinder() {
  const form = document.getElementById("store-form");
  const locate = document.getElementById("use-location");
  if (!form || !locate) return;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const code = document.getElementById("pincode").value.trim();
    const exact = STORES.find(s => s.pincode === code);
    const nearby = STORES.find(s => s.pincode.slice(0, 3) === code.slice(0, 3));
    const store = exact || nearby;
    showStoreMessage(store ? `Nearest store: ${store.name}, pincode ${store.pincode}` : "No store found for that pincode yet.");
  });

  locate.addEventListener("click", () => {
    if (!navigator.geolocation) return showStoreMessage("Location isn't available in this browser. Enter your pincode instead.");
    showStoreMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      pos => {
        const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const nearest = STORES.map(s => ({ ...s, km: distanceKm(me, s) })).sort((a, b) => a.km - b.km)[0];
        showStoreMessage(`Nearest store: ${nearest.name}, about ${Math.round(nearest.km)} km away`);
      },
      () => showStoreMessage("We couldn't get your location. Enter your pincode instead.")
    );
  });
}

/* ===== Start ===== */
document.addEventListener("DOMContentLoaded", () => {
  updateBadge();
  renderTrending();
  renderShop();
  renderProduct();
  renderCart();
  renderOrders();
  initStoreFinder();
});
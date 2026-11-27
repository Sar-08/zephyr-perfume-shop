/* Shared page pieces: the icon set, header and footer.
   Edit them here once and every page updates.
   Each page just needs <div id="site-header"></div> and <div id="site-footer"></div>,
   and this file loaded before products.js and script.js. */

const SPRITE = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></symbol>
  <symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.5 5c2 0 3.5 1.1 5.5 3 2-1.9 3.5-3 5.5-3 3.5 0 5.3 3.6 4 6.8C19.5 16.4 12 21 12 21z"/></symbol>
  <symbol id="i-cart" viewBox="0 0 24 24"><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 7H6"/><circle cx="9.5" cy="20" r="1.2"/><circle cx="17.5" cy="20" r="1.2"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></symbol>
  <symbol id="i-bottle" viewBox="0 0 100 140">
    <rect x="38" y="6" width="24" height="16" rx="3" fill="#b9b9c2"/>
    <rect x="44" y="22" width="12" height="12" fill="#d8d8de"/>
    <rect x="12" y="34" width="76" height="98" rx="16" fill="currentColor"/>
    <rect x="20" y="42" width="10" height="78" rx="5" fill="#fff" opacity=".35"/>
  </symbol>
</svg>
`;

const HEADER = `
<header class="site-header">
  <a class="logo" href="index.html" aria-label="Zephyr home">
    <svg class="logo__mark" viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
      <path d="M3 10h24c5 0 6-6 1.5-6.5S23 8 27 9"/>
      <path d="M3 17h34c5 0 6.5 6 2 6.5S33 19 37 18"/>
      <path d="M9 24h14c3 0 4 4 1 4.5"/>
    </svg>
    <span class="logo__name">Zephyr</span>
  </a>

  <nav class="main-nav" aria-label="Main">
    <a href="shop.html?gender=men">Men</a>
    <a href="shop.html?gender=women">Women</a>
    <a href="orders.html">Orders</a>
  </nav>

  <div class="header-actions">
    <a href="account.html" aria-label="Account"><svg class="icon"><use href="#i-user"/></svg></a>
    <a href="wishlist.html" aria-label="Wishlist"><svg class="icon"><use href="#i-heart"/></svg></a>
    <a href="cart.html" class="cart-link" aria-label="Cart">
      <svg class="icon"><use href="#i-cart"/></svg>
      <span class="badge" id="cart-count" hidden>0</span>
    </a>
  </div>
</header>
`;

const FOOTER = `
<footer class="site-footer">
  <nav class="footer-links" aria-label="Footer">
    <a href="about.html">About Us</a>
    <a href="contact.html">Contact Us</a>
    <a href="faqs.html">FAQs</a>
  </nav>
  <svg class="logo__mark logo__mark--footer" viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
    <path d="M3 10h24c5 0 6-6 1.5-6.5S23 8 27 9"/>
    <path d="M3 17h34c5 0 6.5 6 2 6.5S33 19 37 18"/>
    <path d="M9 24h14c3 0 4 4 1 4.5"/>
  </svg>
</footer>
`;

document.body.insertAdjacentHTML("afterbegin", SPRITE);

const headerSlot = document.getElementById("site-header");
if (headerSlot) headerSlot.outerHTML = HEADER;

const footerSlot = document.getElementById("site-footer");
if (footerSlot) footerSlot.outerHTML = FOOTER;
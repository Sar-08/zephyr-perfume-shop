/* Single source of truth for products. Edit prices here and every page updates.
   Prices are in rupees. For a real photo, save it in the images folder and put its path in
   image (for example image: "images/rose-veil.jpg"). Leave it empty to show the bottle drawing. Later pages (shop, product, cart, orders) all read from this list. */
const PRODUCTS = [
  { id: 1, name: "Rose Veil",   gender: "women", price: 2499, size: "50 ml", image: "", color: "#f3a99b", notes: "Rose, peach, white musk", trending: true },
  { id: 2, name: "Azure Noir",  gender: "men",   price: 2999, size: "100 ml", image: "", color: "#6fb2d6", notes: "Bergamot, sea salt, cedar", trending: true },
  { id: 3, name: "Golden Hour", gender: "women", price: 3299, size: "50 ml", image: "", color: "#f0b98a", notes: "Amber, vanilla, orange blossom", trending: true },
  { id: 4, name: "Midnight Oud", gender: "men",  price: 3799, size: "100 ml", image: "", color: "#7a5f8f", notes: "Oud, leather, black pepper", trending: false },
  { id: 5, name: "Linen Dew",   gender: "women", price: 1999, size: "50 ml", image: "", color: "#b9dcc6", notes: "Green tea, pear, lily", trending: false },
  { id: 6, name: "Cedar Smoke", gender: "men",   price: 2699, size: "100 ml", image: "", color: "#c9a27e", notes: "Cedar, smoked vetiver, tonka", trending: false }
];

/* Sample stores for the store finder. Replace with your real ones. */
const STORES = [
  { name: "Zephyr Mumbai (sample)",    pincode: "400001", lat: 18.9398, lng: 72.8355 },
  { name: "Zephyr Delhi (sample)",     pincode: "110001", lat: 28.6328, lng: 77.2197 },
  { name: "Zephyr Bengaluru (sample)", pincode: "560001", lat: 12.9763, lng: 77.5929 }
];
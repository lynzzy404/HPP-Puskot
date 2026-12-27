const PRODUCT_PHOTO_PATHS = {
  "kopsu-aren": "assets/img/menu/kopsu-aren.jpg",
  "americano-ice": "assets/img/menu/americano-ice.jpg",
  "red-velvet-milkshake": "assets/img/menu/red-velvet-milkshake.jpg",
  "rice-bowl-chicken-cheese": "assets/img/menu/rice-bowl-chicken-cheese.jpg",
};
const PRODUCT_PHOTO_URLS = {
  "kopsu-aren": new URL("../assets/img/menu/kopsu-aren.jpg", import.meta.url).href,
  "americano-ice": new URL("../assets/img/menu/americano-ice.jpg", import.meta.url).href,
  "red-velvet-milkshake": new URL("../assets/img/menu/red-velvet-milkshake.jpg", import.meta.url).href,
  "rice-bowl-chicken-cheese": new URL("../assets/img/menu/rice-bowl-chicken-cheese.jpg", import.meta.url).href,
};
const PRODUCT_CATEGORIES = {
  "kopsu-aren": "Kopi susu",
  "americano-ice": "Kopi hitam",
  "red-velvet-milkshake": "Non-kopi",
  "rice-bowl-chicken-cheese": "Makanan",
};

export function getProductPhotoPath(productId) {
  return PRODUCT_PHOTO_PATHS[productId] ?? null;
}

export function getProductPhotoUrl(productId) {
  return PRODUCT_PHOTO_URLS[productId] ?? null;
}

export function getProductCategory(productId) {
  return PRODUCT_CATEGORIES[productId] ?? null;
}

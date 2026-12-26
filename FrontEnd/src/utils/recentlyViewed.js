const STORAGE_KEY = "tientech_recently_viewed_v1";
const MAX_ITEMS = 8;

const toCompactProduct = (product) => {
  if (!product || (!product.id && !product.slug)) return null;
  const firstImg = product.images?.[0];
  const resolvedImage =
    product.image ||
    (typeof firstImg === "string" ? firstImg : firstImg?.imageUrl) ||
    "";
  return {
    id: product.id,
    slug: product.slug || String(product.id),
    name: product.name || "",
    image: resolvedImage,
    basePrice: Number(product.basePrice ?? product.price ?? 0),
    price: Number(product.price ?? product.basePrice ?? 0),
    discount: Number(product.discount || 0),
    hasVariants: Boolean(
      product.hasVariants || (Array.isArray(product.variants) && product.variants.length > 0),
    ),
    flashSaleActive: Boolean(product.flashSaleActive),
    flashSaleDiscount: Number(product.flashSaleDiscount || 0),
    totalStock: Number(product.totalStock ?? product.stock ?? 1),
    isActive: product.isActive !== false,
    sold: Number(product.sold || 0),
    rating: product.rating,
    brand: product.brand ? { id: product.brand.id, name: product.brand.name } : undefined,
    category: product.category ? { id: product.category.id, name: product.category.name } : undefined,
  };
};

export const getRecentlyViewed = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
};

export const recordRecentlyViewed = (product) => {
  if (typeof window === "undefined") return [];
  const compact = toCompactProduct(product);
  if (!compact) return getRecentlyViewed();
  try {
    const existing = getRecentlyViewed().filter(
      (item) => String(item.id) !== String(compact.id),
    );
    const next = [compact, ...existing].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
};

export const clearRecentlyViewed = () => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
};

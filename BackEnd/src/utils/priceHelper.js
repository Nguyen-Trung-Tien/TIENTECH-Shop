/**
 * Safe VND & DECIMAL(15, 2) Money Arithmetic Helpers
 *
 * Sequelize + mysql2 returns DECIMAL columns as strings (e.g. "15990000.00").
 * Always use these helpers instead of `+` or raw floating-point math.
 */

const toVndInt = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  const num = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(num)) return 0;
  return Math.round(num);
};

const addMoney = (...values) => {
  let sum = 0;
  for (const val of values) {
    sum += toVndInt(val);
  }
  return sum;
};

const subMoney = (a, b) => toVndInt(a) - toVndInt(b);

const mulMoney = (unitPrice, quantity) => {
  const qty = Math.max(0, Math.floor(Number(quantity) || 0));
  return toVndInt(unitPrice) * qty;
};

const calcDiscountPercent = (price, discountPercent) => {
  const base = toVndInt(price);
  const pct = Number(discountPercent || 0);
  if (!Number.isFinite(pct) || pct <= 0) return base;
  const clampedPct = Math.min(100, Math.max(0, pct));
  return Math.round((base * (100 - clampedPct)) / 100);
};

const toDecimalString = (value) => toVndInt(value).toFixed(2);

const isFlashSaleActive = (product) => {
  if (!product || !product.isFlashSale) return false;
  if (!product.flashSaleStart && !product.flashSaleEnd) return true;

  const now = new Date();
  const start = product.flashSaleStart ? new Date(product.flashSaleStart) : null;
  const end = product.flashSaleEnd ? new Date(product.flashSaleEnd) : null;

  if (start && now < start) return false;
  if (end && now > end) return false;

  return true;
};

const calculateFlashSaleRatio = (product) => {
  if (!product) return 1;
  const basePrice = toVndInt(product.basePrice);
  const flashSalePrice = toVndInt(product.flashSalePrice);
  if (basePrice > 0 && flashSalePrice > 0) {
    return flashSalePrice / basePrice;
  }
  return 1;
};

const calculateFinalPrice = (product, variant = null) => {
  if (!product) return 0;

  const basePrice = toVndInt(product.basePrice ?? product.price);
  const flashActive = isFlashSaleActive(product) && toVndInt(product.flashSalePrice) > 0;

  if (flashActive) {
    const flashSalePrice = toVndInt(product.flashSalePrice);
    if (variant) {
      const variantPrice = toVndInt(variant.price);
      if (basePrice > 0 && variantPrice > 0) {
        const ratio = flashSalePrice / basePrice;
        return Math.round(variantPrice * ratio);
      }
      return flashSalePrice;
    }
    return flashSalePrice;
  }

  if (variant) {
    const originalPrice = toVndInt(variant.price);
    const discount = Number(variant.discount || 0) || Number(product.discount || 0);
    return calcDiscountPercent(originalPrice, discount);
  }

  const discount = Number(product.discount || 0);
  return calcDiscountPercent(basePrice, discount);
};

module.exports = {
  toVndInt,
  addMoney,
  subMoney,
  mulMoney,
  calcDiscountPercent,
  toDecimalString,
  isFlashSaleActive,
  calculateFlashSaleRatio,
  calculateFinalPrice,
};

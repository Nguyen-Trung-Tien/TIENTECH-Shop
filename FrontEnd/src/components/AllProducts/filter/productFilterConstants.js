export const ALL_FILTER_KEYS = [
  "brandId",
  "categoryId",
  "ram",
  "rom",
  "os",
  "refresh_rate",
  "screen",
  "battery",
  "cpu",
];

export const SPEC_FILTER_KEYS = [
  "ram",
  "rom",
  "os",
  "refresh_rate",
  "screen",
  "battery",
  "cpu",
];

export const PRICE_SLIDER_MIN = 0;
export const PRICE_SLIDER_MAX = 80000000;
export const PRICE_SLIDER_STEP = 500000;

export const UNIFIED_PRICE_PRESETS = [
  { key: "under5", label: "Dưới 5tr", minPrice: "", maxPrice: "5000000" },
  { key: "5to10", label: "5–10tr", minPrice: "5000000", maxPrice: "10000000" },
  { key: "10to20", label: "10–20tr", minPrice: "10000000", maxPrice: "20000000" },
  { key: "20to30", label: "20–30tr", minPrice: "20000000", maxPrice: "30000000" },
  { key: "over30", label: "Trên 30tr", minPrice: "30000000", maxPrice: "" },
];

export const INITIAL_EXPANDED_SECTIONS = {
  categories: true,
  brands: true,
  price: true,
  availability: true,
  ram: true,
  rom: true,
  os: false,
  refresh_rate: false,
  screen: false,
  battery: false,
};

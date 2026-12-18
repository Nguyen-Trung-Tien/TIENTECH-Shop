export const getBirthYearOptions = (count = 80) => {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: count }, (_, i) => currentYear - 10 - i);
};

export const FORTUNE_SORT_OPTIONS = [
  { value: "popular", labelKey: "fortune.sort.popular", label: "Bán chạy / Nổi bật" },
  { value: "price_asc", labelKey: "fortune.sort.price_asc", label: "Giá: Thấp đến cao" },
  { value: "price_desc", labelKey: "fortune.sort.price_desc", label: "Giá: Cao đến thấp" },
];

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export const escapeCsvCell = (raw) => {
  let str = raw === null || raw === undefined ? "" : String(raw);
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsv = (headers, rows) => {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
};

export const buildStockCsv = (products = []) => {
  const headers = [
    "Product ID",
    "Product Name",
    "SKU",
    "Variant Attributes",
    "Unit Price (VND)",
    "Stock",
    "Estimated Value (VND)",
    "Status",
  ];

  const rows = [];
  for (const prod of products) {
    const variants = Array.isArray(prod.variants) ? prod.variants : [];
    if (variants.length > 0) {
      for (const v of variants) {
        const qty = Number(v.stock ?? 0);
        const unitPrice = Number(v.salePrice ?? v.price ?? prod.basePrice ?? 0);
        const attrs =
          v.attributeValues && typeof v.attributeValues === "object"
            ? Object.entries(v.attributeValues)
                .map(([k, val]) => `${k}: ${val}`)
                .join(" | ")
            : "";
        const status = qty <= 0 ? "OUT_OF_STOCK" : qty <= 5 ? "LOW_STOCK" : "IN_STOCK";
        rows.push([
          prod.id,
          prod.name,
          v.sku || "",
          attrs,
          unitPrice,
          qty,
          Math.max(0, qty) * unitPrice,
          status,
        ]);
      }
    } else {
      const qty = Number(prod.totalStock ?? 0);
      const unitPrice = Number(prod.basePrice ?? 0);
      const status = qty <= 0 ? "OUT_OF_STOCK" : qty <= 5 ? "LOW_STOCK" : "IN_STOCK";
      rows.push([
        prod.id,
        prod.name,
        "",
        "",
        unitPrice,
        qty,
        Math.max(0, qty) * unitPrice,
        status,
      ]);
    }
  }

  return toCsv(headers, rows);
};

export const buildInventoryLogsCsv = (logs = []) => {
  const headers = [
    "Log ID",
    "Timestamp",
    "Product",
    "SKU",
    "Change",
    "Stock Before",
    "Stock After",
    "Reason",
    "Note",
  ];

  const rows = logs.map((log) => [
    log.id,
    log.createdAt ? new Date(log.createdAt).toISOString() : "",
    log.product?.name || `#${log.productId}`,
    log.variant?.sku || "",
    log.changeAmount,
    log.stockBefore,
    log.stockAfter,
    log.reason,
    log.note || (log.order?.orderCode ? `Order #${log.order.orderCode}` : ""),
  ]);

  return toCsv(headers, rows);
};

export const downloadCsvFile = (filename, csvContent) => {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

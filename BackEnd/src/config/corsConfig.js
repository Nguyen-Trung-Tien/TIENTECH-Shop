const DEV_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "https://tientech-shop-9247.vercel.app",
];

const normalizeOrigin = (origin) => String(origin || "").trim().replace(/\/+$/, "");

const getFrontendUrl = () => {
  const raw = process.env.FRONTEND_URL;
  if (raw && typeof raw === "string" && raw.trim()) {
    return normalizeOrigin(raw);
  }
  return "http://localhost:5173";
};

const getAllowedOrigins = () => {
  const isProd = process.env.NODE_ENV === "production";
  const origins = isProd ? [] : [...DEV_ALLOWED_ORIGINS];

  const frontendUrl = getFrontendUrl();
  if (frontendUrl && !origins.includes(frontendUrl)) {
    origins.push(frontendUrl);
  }

  const extraOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
  for (const origin of extraOrigins) {
    if (!origins.includes(origin)) {
      origins.push(origin);
    }
  }

  return origins;
};

module.exports = {
  getAllowedOrigins,
  getFrontendUrl,
};

const express = require("express");
const router = express.Router();
const db = require("../models");
const { getCache, setCache } = require("../config/redis");

const BASE_URL = process.env.FRONTEND_URL || "https://tientech-shop.vercel.app";
const CACHE_KEY = "seo:sitemap.xml";

const escapeXml = (str) =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

router.get("/robots.txt", (_req, res) => {
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.type("text/plain");
  res.send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /api/",
      `Sitemap: ${BASE_URL.replace(/\/+$/, "")}/sitemap.xml`,
    ].join("\n"),
  );
});

router.get("/sitemap.xml", async (_req, res) => {
  try {
    const cached = await getCache(CACHE_KEY);
    if (cached && typeof cached === "string") {
      res.setHeader("Cache-Control", "public, max-age=1800, stale-while-revalidate=3600");
      res.type("application/xml");
      return res.send(cached);
    }

    const origin = BASE_URL.replace(/\/+$/, "");
    const staticPaths = [
      "/",
      "/products",
      "/flash-sale",
      "/pc-builder",
      "/compare",
      "/tech-hub",
      "/warranty-lookup",
      "/trade-in",
      "/loyalty",
      "/brand",
      "/support",
      "/about",
      "/contact",
    ];

    const [products, categories, brands, articles] = await Promise.all([
      db.Product.findAll({
        where: { isActive: true },
        attributes: ["slug", "updatedAt"],
        limit: 2000,
      }).catch(() => []),
      db.Category.findAll({ attributes: ["slug", "updatedAt"], limit: 500 }).catch(() => []),
      db.Brand.findAll({ attributes: ["slug", "updatedAt"], limit: 500 }).catch(() => []),
      db.Article
        ? db.Article.findAll({
            where: { status: "published" },
            attributes: ["slug", "updatedAt"],
            limit: 1000,
          }).catch(() => [])
        : Promise.resolve([]),
    ]);

    const urls = [];
    for (const p of staticPaths) {
      urls.push(`<url><loc>${escapeXml(origin + p)}</loc><changefreq>daily</changefreq></url>`);
    }
    for (const p of products) {
      if (p.slug) {
        urls.push(
          `<url><loc>${escapeXml(`${origin}/product-detail/${p.slug}`)}</loc><lastmod>${new Date(p.updatedAt).toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq></url>`,
        );
      }
    }
    for (const c of categories) {
      if (c.slug) {
        urls.push(
          `<url><loc>${escapeXml(`${origin}/category/${c.slug}`)}</loc><changefreq>weekly</changefreq></url>`,
        );
      }
    }
    for (const b of brands) {
      if (b.slug) {
        urls.push(
          `<url><loc>${escapeXml(`${origin}/brand/${b.slug}`)}</loc><changefreq>weekly</changefreq></url>`,
        );
      }
    }
    for (const a of articles) {
      if (a.slug) {
        urls.push(
          `<url><loc>${escapeXml(`${origin}/tech-hub/${a.slug}`)}</loc><lastmod>${new Date(a.updatedAt).toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq></url>`,
        );
      }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

    await setCache(CACHE_KEY, xml, 3600);

    res.setHeader("Cache-Control", "public, max-age=1800, stale-while-revalidate=3600");
    res.type("application/xml");
    return res.send(xml);
  } catch {
    res.status(500).type("text/plain").send("Failed to generate sitemap");
  }
});

module.exports = router;

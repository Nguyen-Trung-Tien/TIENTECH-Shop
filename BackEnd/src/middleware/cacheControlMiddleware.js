/**
 * Middleware setting public Cache-Control headers for static/semi-static GET endpoints
 * (e.g., categories, brands) to improve CDN & browser caching.
 */
const setPublicCache = (maxAgeSeconds = 300, swrSeconds = 60) => {
  return (req, res, next) => {
    if (req.method === "GET") {
      res.setHeader(
        "Cache-Control",
        `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${swrSeconds}`,
      );
    }
    next();
  };
};

module.exports = { setPublicCache };

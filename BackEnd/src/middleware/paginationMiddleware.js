const MAX_PAGE_LIMIT = 100;

/**
 * Global pagination sanitizer middleware:
 * Enforces page >= 1 and hard ceiling limit <= 100 to prevent DoS via unbounded queries.
 * Note: Express 5 defines req.query as a getter; mutate properties on the returned object.
 */
const sanitizePagination = (req, _res, next) => {
  if (req.query && typeof req.query === "object") {
    if (req.query.limit !== undefined) {
      const parsedLimit = Number.parseInt(String(req.query.limit), 10);
      if (!Number.isNaN(parsedLimit)) {
        req.query.limit = String(Math.min(MAX_PAGE_LIMIT, Math.max(1, parsedLimit)));
      }
    }
    if (req.query.page !== undefined) {
      const parsedPage = Number.parseInt(String(req.query.page), 10);
      if (!Number.isNaN(parsedPage)) {
        req.query.page = String(Math.max(1, parsedPage));
      }
    }
  }
  next();
};

module.exports = { sanitizePagination, MAX_PAGE_LIMIT };

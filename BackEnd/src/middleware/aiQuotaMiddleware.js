const redis = require("../config/redis");
const logger = require("../utils/logger");
const { sendError } = require("../utils/controllerHelper");

const DAILY_WINDOW_SECONDS = 24 * 60 * 60;
const USER_DAILY_LIMIT = Number(process.env.AI_USER_DAILY_QUOTA) || 50;
const GUEST_DAILY_LIMIT = Number(process.env.AI_GUEST_DAILY_QUOTA) || 20;
const MAX_MEMORY_KEYS = 5000;

const memoryQuotaStore = new Map();

const getUtcDateBucket = () => new Date().toISOString().slice(0, 10);

const evictExpired = (now = Date.now()) => {
  if (memoryQuotaStore.size < MAX_MEMORY_KEYS) return;
  for (const [k, entry] of memoryQuotaStore.entries()) {
    if (!entry || now >= entry.expiresAt) {
      memoryQuotaStore.delete(k);
    }
  }
  while (memoryQuotaStore.size >= MAX_MEMORY_KEYS) {
    const oldest = memoryQuotaStore.keys().next().value;
    if (oldest === undefined) break;
    memoryQuotaStore.delete(oldest);
  }
};

const incrementQuotaCounter = async (key) => {
  if (process.env.NODE_ENV !== "test" && redis.isRedisConnected() && redis.redisClient) {
    try {
      const count = await redis.redisClient.incr(key);
      if (count === 1) {
        await redis.redisClient.expire(key, DAILY_WINDOW_SECONDS);
      }
      return count;
    } catch (err) {
      logger.warn(`[AIQuota] Redis fallback for ${key}:`, err?.message);
    }
  }

  const now = Date.now();
  evictExpired(now);
  const existing = memoryQuotaStore.get(key);
  if (!existing || now >= existing.expiresAt) {
    memoryQuotaStore.set(key, {
      count: 1,
      expiresAt: now + DAILY_WINDOW_SECONDS * 1000,
    });
    return 1;
  }
  existing.count += 1;
  return existing.count;
};

/**
 * Daily AI cost/token-budget guard per authenticated user or guest IP.
 * Returns 429 AI_QUOTA_EXCEEDED when daily budget is exceeded.
 */
const aiQuotaGuard = ({
  userLimit = USER_DAILY_LIMIT,
  guestLimit = GUEST_DAILY_LIMIT,
} = {}) => {
  return async (req, res, next) => {
    const isAuthenticated = Boolean(req.user?.id);
    const scope = isAuthenticated ? "user" : "ip";
    const actor = isAuthenticated ? req.user.id : req.ip || "anon";
    const limit = isAuthenticated ? userLimit : guestLimit;
    const key = `ai:quota:${scope}:${actor}:${getUtcDateBucket()}`;

    try {
      const used = await incrementQuotaCounter(key);
      res.setHeader("X-AI-Quota-Limit", String(limit));
      res.setHeader("X-AI-Quota-Remaining", String(Math.max(0, limit - used)));

      if (used > limit) {
        return sendError(res, "AI_QUOTA_EXCEEDED", 429, [
          { scope, limit, remaining: 0 },
        ]);
      }
      return next();
    } catch (err) {
      logger.warn("[AIQuota] Unexpected error, allowing request:", err?.message);
      return next();
    }
  };
};

module.exports = {
  aiQuotaGuard,
  memoryQuotaStore,
  USER_DAILY_LIMIT,
  GUEST_DAILY_LIMIT,
};

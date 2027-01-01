const logger = require("../utils/logger");
const redis = require("redis");

const redisClient = redis.createClient({
  url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
});

let isRedisConnected = false;

redisClient.on("error", (err) => {
  if (isRedisConnected) {
    logger.warn("[Redis] Connection lost:", err.message);
  }
  isRedisConnected = false;
});

redisClient.on("connect", () => {
  logger.info("[Redis] Connecting...");
});

redisClient.on("ready", () => {
  logger.info("[Redis] Connected and Ready");
  isRedisConnected = true;
});

(async () => {
    if (process.env.NODE_ENV !== "test") {
    try {
      await redisClient.connect();
    } catch (_err) {
      logger.warn("[Redis] Not available. System will run without cache.");
      isRedisConnected = false;
    }
  }
})();

const getCache = async (key) => {
  if (!isRedisConnected) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    logger.error(`[Redis] getCache error for key ${key}:`, err);
    return null;
  }
};

const setCache = async (key, value, ttl = 3600) => {
  if (!isRedisConnected) return;
  try {
    await redisClient.set(key, JSON.stringify(value), {
      EX: ttl,
    });
  } catch (err) {
    logger.error(`[Redis] setCache error for key ${key}:`, err);
  }
};

const deleteCache = async (key) => {
  if (!isRedisConnected) return;
  try {
    await redisClient.del(key);
  } catch (err) {
    logger.error(`[Redis] deleteCache error for key ${key}:`, err);
  }
};

const deleteCacheByPattern = async (pattern) => {
  if (!isRedisConnected) return;
  try {
    for await (const entry of redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      const batch = Array.isArray(entry) ? entry : [entry];
      const validKeys = batch.filter((k) => typeof k === "string" && k.length > 0);
      if (validKeys.length > 0) {
        await redisClient.del(validKeys);
      }
    }
  } catch (err) {
    logger.error(`[Redis] deleteCacheByPattern error for pattern ${pattern}:`, err);
  }
};

const setCacheNx = async (key, value, ttlSeconds = 30) => {
  if (!isRedisConnected || !redisClient) return null;
  try {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const result = await redisClient.set(key, serialized, {
      NX: true,
      EX: ttlSeconds,
    });
    return result === "OK";
  } catch (err) {
    logger.error(`[Redis] setCacheNx error for key ${key}:`, err);
    return null;
  }
};

const APP_CACHE_PATTERNS = [
  "dashboard_*",
  "admin_*",
  "system:setting:*",
  "system:settings:*",
  "product:*",
  "products_*",
  "home_page_*",
  "flash_sale_*",
  "articles:*",
  "smart_recs_*",
  "categories_*",
  "brands_*",
  "vouchers_*",
  "sitemap:*",
];

const flushAllCache = async () => {
  if (!isRedisConnected || !redisClient) {
    return {
      success: true,
      redisConnected: false,
      message: "Redis hiện không kết nối hoặc đang ở chế độ Direct DB. Không có cache tồn đọng.",
    };
  }
  try {
    // SECURITY: Never call FLUSHDB/FLUSHALL on shared Redis — preserve JWT blacklist (blacklist:*),
    // rate-limiter counters (rl:*), login lockouts (login:fail:*), idempotency keys, and cron locks (lock:*).
    await Promise.all(APP_CACHE_PATTERNS.map((pattern) => deleteCacheByPattern(pattern)));
    return {
      success: true,
      redisConnected: true,
      clearedPatterns: APP_CACHE_PATTERNS,
      message: "Cache ứng dụng trên Redis đã được dọn sạch an toàn (giữ nguyên phiên bảo mật & rate-limit).",
    };
  } catch (err) {
    logger.error("[Redis] flushAllCache error:", err);
    return {
      success: false,
      redisConnected: isRedisConnected,
      message: err.message || "Lỗi xóa cache Redis.",
    };
  }
};

const getRedisStats = async () => {
  if (!isRedisConnected) {
    return { connected: false, uptime: 0, usedMemory: "0 MB", totalKeys: 0 };
  }
  try {
    const info = await redisClient.info();
    const dbSize = await redisClient.dbSize();
    // Parse memory from info string
    const match = info.match(/used_memory_human:([^\r\n]+)/);
    const usedMemory = match ? match[1] : "N/A";
    return {
      connected: true,
      totalKeys: dbSize || 0,
      usedMemory,
    };
  } catch (err) {
    return { connected: false, error: err.message };
  }
};

const crypto = require("crypto");

const acquireLock = async (key, ttl = 10, { failClosed = false } = {}) => {
  const lockToken = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
  if (!isRedisConnected) {
    return failClosed ? null : lockToken;
  }
  try {
    const result = await redisClient.set(`lock:${key}`, lockToken, {
      NX: true,
      EX: ttl,
    });
    return result === "OK" ? lockToken : null;
  } catch (err) {
    logger.error(`[Redis] acquireLock error for key ${key}:`, err);
    return failClosed ? null : lockToken;
  }
};

const acquireCronLock = async (jobName, ttlSeconds = 55) => {
  const requireRedisLocks = process.env.REQUIRE_REDIS_LOCKS === "true";
  return acquireLock(`cron:${jobName}`, ttlSeconds, { failClosed: requireRedisLocks });
};

const releaseLock = async (key, lockToken = null) => {
  if (!isRedisConnected) return;
  try {
    if (lockToken && typeof redisClient.eval === "function") {
      const luaScript = `
        if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
        else
          return 0
        end
      `;
      await redisClient.eval(luaScript, {
        keys: [`lock:${key}`],
        arguments: [String(lockToken)],
      });
    } else {
      await redisClient.del(`lock:${key}`);
    }
  } catch (err) {
    logger.error(`[Redis] releaseLock error for key ${key}:`, err);
  }
};

const inflightFetches = new Map();

const getOrSetCache = async (key, ttl = 300, fetcher) => {
  if (typeof fetcher !== "function") {
    throw new TypeError("getOrSetCache requires a fetcher function");
  }
  const cached = await getCache(key);
  if (cached !== null && cached !== undefined) {
    return cached;
  }
  if (inflightFetches.has(key)) {
    return inflightFetches.get(key);
  }
  const promise = (async () => {
    try {
      const fresh = await fetcher();
      if (fresh !== null && fresh !== undefined) {
        await setCache(key, fresh, ttl);
      }
      return fresh;
    } finally {
      inflightFetches.delete(key);
    }
  })();
  inflightFetches.set(key, promise);
  return promise;
};

const incrHashCounter = async (hashKey, field, delta = 1) => {
  if (!isRedisConnected || !redisClient || typeof redisClient.hIncrBy !== "function") {
    return false;
  }
  try {
    await redisClient.hIncrBy(hashKey, String(field), Number(delta) || 1);
    return true;
  } catch (err) {
    logger.warn(`[Redis] incrHashCounter error for ${hashKey}.${field}:`, err?.message);
    return false;
  }
};

const flushHashCounters = async (hashKey) => {
  if (!isRedisConnected || !redisClient || typeof redisClient.hGetAll !== "function") {
    return {};
  }
  try {
    const entries = await redisClient.hGetAll(hashKey);
    if (!entries || Object.keys(entries).length === 0) return {};
    await redisClient.del(hashKey);
    const parsed = {};
    for (const [k, v] of Object.entries(entries)) {
      const num = parseInt(v, 10);
      if (Number.isFinite(num) && num > 0) {
        parsed[k] = num;
      }
    }
    return parsed;
  } catch (err) {
    logger.warn(`[Redis] flushHashCounters error for ${hashKey}:`, err?.message);
    return {};
  }
};

module.exports = {
  redisClient,
  getCache,
  setCache,
  setCacheNx,
  getOrSetCache,
  incrHashCounter,
  flushHashCounters,
  deleteCache,
  deleteCacheByPattern,
  flushAllCache,
  getRedisStats,
  acquireLock,
  acquireCronLock,
  releaseLock,
  isRedisConnected: () => isRedisConnected,
};

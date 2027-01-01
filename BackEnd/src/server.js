require("./config/env");
const logger = require("./utils/logger");
const http = require("http");
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");
const app = require("./app");
const connectDB = require("./config/connectDB");
const db = require("./models");
const ProductService = require("./services/product/ProductService");
const SystemSettingService = require("./services/system/SystemSettingService");
const { initOrderCron } = require("./cron/orderCron");
const { initInventoryCron } = require("./cron/inventoryCron");
const { initAlertCron } = require("./cron/alertCron");
const { initLifecycleCron } = require("./cron/lifecycleCron");
const { verifyAccessToken } = require("./utils/jwtHelper");
const {
  redisClient,
  getCache,
  isRedisConnected,
  acquireCronLock,
  releaseLock,
} = require("./config/redis");
const { getTokenBlacklistKey } = require("./services/user/AuthHelper");
const { getAllowedOrigins } = require("./config/corsConfig");
const { resolveUserStatus, isTokenVersionStale } = require("./utils/authTokenValidator");
const VectorIndexService = require("./services/ai/VectorIndexService");
const { hasPermission, PERMISSIONS } = require("./config/rbac");

const server = http.createServer(app);

/*
CORS CONFIG FOR SOCKET
*/
const allowedOrigins = getAllowedOrigins();

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

app.set("io", io);

let orderCronTask = null;
let inventoryCronTask = null;
let alertCronTask = null;
let lifecycleCronTask = null;
let flashSaleInterval = null;
let redisPubClient = null;
let redisSubClient = null;
let isShuttingDown = false;

const attachSocketRedisAdapter = async () => {
  if (process.env.NODE_ENV === "test") return;

  const wireAdapter = async () => {
    if (redisPubClient || !isRedisConnected()) return;
    try {
      redisPubClient = redisClient.duplicate();
      redisSubClient = redisClient.duplicate();
      redisPubClient.on("error", (err) => logger.warn("[Socket.IO Redis Pub]", err?.message));
      redisSubClient.on("error", (err) => logger.warn("[Socket.IO Redis Sub]", err?.message));
      await Promise.all([redisPubClient.connect(), redisSubClient.connect()]);
      io.adapter(createAdapter(redisPubClient, redisSubClient));
      logger.info("[Socket.IO] Redis adapter enabled");
    } catch (err) {
      logger.warn("[Socket.IO] Failed to enable Redis adapter, using memory adapter:", err?.message);
      redisPubClient = null;
      redisSubClient = null;
    }
  };

  if (isRedisConnected()) {
    await wireAdapter();
  } else if (redisClient && typeof redisClient.once === "function") {
    redisClient.once("ready", () => {
      wireAdapter().catch(() => {});
    });
  }
};

/*
DATABASE & CRON JOBS
*/
if (process.env.NODE_ENV !== "test") {
  (async () => {
    await connectDB();
    await SystemSettingService.initializeDefaultSettings();
    await attachSocketRedisAdapter();
    await VectorIndexService.loadFromDatabase();
    await VectorIndexService.initPubSub();
  })().catch((err) => {
    logger.error("[Server Startup] Init error:", err?.message);
  });

  orderCronTask = initOrderCron();
  inventoryCronTask = initInventoryCron();
  alertCronTask = initAlertCron(() => io);
  lifecycleCronTask = initLifecycleCron(() => io);

  const flashSaleJob = async () => {
    const lockToken = await acquireCronLock("flash_sale_expiry", 55);
    if (!lockToken) return;
    try {
      await ProductService.disableExpiredFlashSales();
    } catch (error) {
      logger.error("Flash sale cron error:", error);
    } finally {
      await releaseLock("cron:flash_sale_expiry", lockToken);
    }
  };

  flashSaleJob();
  flashSaleInterval = setInterval(flashSaleJob, 60 * 1000);
}

/*
SOCKET CONNECTION & AUTHENTICATION
*/
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization &&
        socket.handshake.headers.authorization.split(" ")[1]) ||
      socket.handshake.headers?.cookie
        ?.split("; ")
        .find((row) => row.startsWith("accessToken="))
        ?.split("=")[1];

    if (token) {
      const decoded = verifyAccessToken(token);
      if (!decoded) {
        return next(new Error("UNAUTHORIZED: Invalid or expired token"));
      }
      const isBlacklisted = await getCache(getTokenBlacklistKey(token));
      if (isBlacklisted) {
        return next(new Error("UNAUTHORIZED: Token revoked"));
      }
      if (decoded.id) {
        const { dbError, notFound, userStatus } = await resolveUserStatus(decoded.id);
        if (dbError) {
          return next(new Error("SERVICE_UNAVAILABLE: Unable to verify session"));
        }
        if (notFound || !userStatus?.isActive || isTokenVersionStale(decoded, userStatus)) {
          return next(new Error("UNAUTHORIZED: Account inactive or session expired"));
        }
        socket.user = { ...decoded, role: userStatus.role || decoded.role };
      } else {
        socket.user = decoded;
      }
    }
  } catch (err) {
    logger.error("Socket authentication error:", err);
    return next(new Error("UNAUTHORIZED: Authentication failed"));
  }
  next();
});

io.on("connection", (socket) => {
  if (socket.user && socket.user.id) {
    socket.join(`user_${socket.user.id}`);
  }

  socket.on("join", (room) => {
    if (typeof room === "string") {
      if (room.startsWith("user_")) {
        const targetUserId = room.replace("user_", "");
        if (
          socket.user &&
          (String(socket.user.id) === targetUserId ||
            hasPermission(socket.user.role, PERMISSIONS.USERS_READ))
        ) {
          socket.join(room);
        }
      } else if (
        room === "admin_room" &&
        socket.user &&
        (hasPermission(socket.user.role, PERMISSIONS.ORDERS_READ) ||
          hasPermission(socket.user.role, PERMISSIONS.LIVE_CHAT_MANAGE))
      ) {
        socket.join("admin_room");
      }
    }
  });

  socket.on("join_admin", () => {
    if (
      socket.user &&
      (hasPermission(socket.user.role, PERMISSIONS.ORDERS_READ) ||
        hasPermission(socket.user.role, PERMISSIONS.LIVE_CHAT_MANAGE))
    ) {
      socket.join("admin_room");
      logger.info(
        `Socket ${socket.id} (Role: ${socket.user.role}, ID: ${socket.user.id}) joined admin_room`
      );
    } else {
      logger.warn(`Unauthorized join_admin attempt by socket ${socket.id}`);
      socket.emit("error", {
        errCode: 403,
        errMessage: "Unauthorized: Admin access required",
      });
    }
  });

  socket.on("chat:join", async ({ sessionId, guestToken } = {}) => {
    if (!sessionId || typeof sessionId !== "string") return;
    const isAgent = Boolean(
      socket.user && hasPermission(socket.user.role, PERMISSIONS.LIVE_CHAT_MANAGE)
    );
    if (isAgent) {
      socket.join(`chat_session_${sessionId}`);
      return;
    }
    try {
      const session = await db.ChatSession.findByPk(sessionId, {
        attributes: ["id", "userId", "guestToken"],
      });
      if (!session) return;
      const safeTokenEqual = (a, b) => {
        if (typeof a !== "string" || typeof b !== "string") return false;
        const bufA = Buffer.from(a, "utf8");
        const bufB = Buffer.from(b, "utf8");
        if (bufA.length !== bufB.length) return false;
        return require("crypto").timingSafeEqual(bufA, bufB);
      };
      const isOwner =
        (socket.user?.id && session.userId && String(session.userId) === String(socket.user.id)) ||
        (guestToken && session.guestToken && safeTokenEqual(session.guestToken, String(guestToken)));
      if (isOwner) {
        socket.join(`chat_session_${sessionId}`);
      }
    } catch {
      // Ignore socket join lookup error
    }
  });

  socket.on("chat:typing", ({ sessionId, isTyping } = {}) => {
    if (!sessionId || typeof sessionId !== "string") return;
    const roomName = `chat_session_${sessionId}`;
    const isAgent = Boolean(
      socket.user && hasPermission(socket.user.role, PERMISSIONS.LIVE_CHAT_MANAGE)
    );
    if (!isAgent && !socket.rooms.has(roomName)) {
      return;
    }
    socket.to(roomName).emit("chat:typing", {
      sessionId,
      isTyping: Boolean(isTyping),
      senderRole: isAgent ? "agent" : "user",
    });
  });

  socket.on("disconnect", () => {
    // Socket disconnected
  });
});

/*
GRACEFUL SHUTDOWN
*/
const shutdown = async (signal = "SIGTERM") => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info(`[Server] Received ${signal}. Starting graceful shutdown...`);

  const forceTimer = setTimeout(() => {
    logger.error("[Server] Forced shutdown after 10s timeout");
    process.exit(1);
  }, 10000);
  if (typeof forceTimer.unref === "function") forceTimer.unref();

  try {
    if (orderCronTask && typeof orderCronTask.stop === "function") orderCronTask.stop();
    if (inventoryCronTask && typeof inventoryCronTask.stop === "function") inventoryCronTask.stop();
    if (alertCronTask && typeof alertCronTask.stop === "function") alertCronTask.stop();
    if (lifecycleCronTask && typeof lifecycleCronTask.stop === "function") lifecycleCronTask.stop();
    if (flashSaleInterval) clearInterval(flashSaleInterval);

    await new Promise((resolve) => io.close(() => resolve()));
    if (server.listening) {
      await new Promise((resolve) => server.close(() => resolve()));
    }

    await Promise.allSettled([
      VectorIndexService.shutdown(),
      redisPubClient?.quit?.(),
      redisSubClient?.quit?.(),
      redisClient?.isOpen ? redisClient.quit() : Promise.resolve(),
      db?.sequelize?.close?.(),
    ]);

    clearTimeout(forceTimer);
    logger.info("[Server] Graceful shutdown completed.");
  } catch (err) {
    logger.error("[Server] Error during graceful shutdown:", err);
  }
};

/*
START SERVER
*/
const port = process.env.PORT || 8080;

if (require.main === module) {
  server.listen(port, () => {
    logger.info(`Server running on port ${port}`);
  });
  process.on("SIGTERM", () => {
    shutdown("SIGTERM").finally(() => process.exit(0));
  });
  process.on("SIGINT", () => {
    shutdown("SIGINT").finally(() => process.exit(0));
  });
}

module.exports = { app, server, io, shutdown };

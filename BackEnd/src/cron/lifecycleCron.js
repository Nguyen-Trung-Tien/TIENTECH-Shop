const cron = require("node-cron");
const LoyaltyService = require("../services/marketing/LoyaltyService");
const WarrantyService = require("../services/order/WarrantyService");
const { acquireCronLock, releaseLock } = require("../config/redis");
const logger = require("../utils/logger");

const initLifecycleCron = (getIo = () => null) => {
  return cron.schedule("0 2 * * *", async () => {
    const lockToken = await acquireCronLock("daily_lifecycle_jobs", 3500);
    if (!lockToken) return;
    const io = typeof getIo === "function" ? getIo() : null;
    try {
      try {
        const res = await LoyaltyService.expireOldPoints(io, 12);
        logger.info({ res: res?.data }, "[LifecycleCron] Loyalty expiration finished");
      } catch (err) {
        logger.error({ err: err?.message }, "[LifecycleCron] Loyalty expiration error");
      }

      try {
        const res = await WarrantyService.expireOutdatedRecords(io);
        logger.info({ res: res?.data }, "[LifecycleCron] Warranty expiration finished");
      } catch (err) {
        logger.error({ err: err?.message }, "[LifecycleCron] Warranty expiration error");
      }
    } finally {
      await releaseLock("cron:daily_lifecycle_jobs", lockToken);
    }
  });
};

module.exports = { initLifecycleCron };

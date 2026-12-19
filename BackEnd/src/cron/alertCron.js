const cron = require("node-cron");
const ProductAlertService = require("../services/marketing/ProductAlertService");
const AbandonedCartRecoveryService = require("../services/order/AbandonedCartRecoveryService");
const UserReminderService = require("../services/notification/UserReminderService");
const { acquireCronLock, releaseLock } = require("../config/redis");
const logger = require("../utils/logger");

const initAlertCron = (getIo = () => null) => {
  return cron.schedule("*/15 * * * *", async () => {
    const lockToken = await acquireCronLock("product_alerts_and_cart_recovery", 840);
    if (!lockToken) return;
    try {
      const io = typeof getIo === "function" ? getIo() : null;
      await ProductAlertService.processPendingAlerts(io);
      await AbandonedCartRecoveryService.scanAndNotify(io);
      await UserReminderService.processAllReminders(io);
    } catch (error) {
      logger.error({ err: error?.message }, "initAlertCron error");
    } finally {
      await releaseLock("cron:product_alerts_and_cart_recovery", lockToken);
    }
  });
};

module.exports = { initAlertCron };

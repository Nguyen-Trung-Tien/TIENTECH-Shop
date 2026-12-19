jest.mock("../../src/models", () => ({
  WarrantyRecord: { findAll: jest.fn() },
  Order: { findAll: jest.fn() },
  Product: {},
  Notification: { findOne: jest.fn().mockResolvedValue(null) },
}));

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn().mockResolvedValue({ errCode: 0 }),
}));

jest.mock("../../src/config/redis", () => ({
  getRedisClient: jest.fn().mockReturnValue(null),
}));

const db = require("../../src/models");
const NotificationService = require("../../src/services/notification/NotificationService");
const UserReminderService = require("../../src/services/notification/UserReminderService");

describe("UserReminderService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.Notification.findOne.mockResolvedValue(null);
  });

  test("sends expiring warranty reminder linking to /my-hub?tab=warranties", async () => {
    db.WarrantyRecord.findAll.mockResolvedValue([
      {
        id: 10,
        userId: 5,
        serialOrImei: "IMEI-12345",
        expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        product: { name: "Laptop Pro" },
      },
    ]);

    const sent = await UserReminderService.sendExpiringWarrantyReminders(null);
    expect(sent).toBe(1);
    expect(NotificationService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 5,
        type: "system",
        link: "/my-hub?tab=warranties",
      }),
      null,
      null,
    );
  });

  test("sends unpaid order reminder for pending online payments", async () => {
    db.Order.findAll.mockResolvedValue([
      { id: 22, userId: 7, orderCode: "ORD-22", paymentMethod: "vnpay" },
    ]);

    const sent = await UserReminderService.sendUnpaidOrderReminders(null);
    expect(sent).toBe(1);
    expect(NotificationService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        type: "order",
        link: "/orders-detail/22",
      }),
      null,
      null,
    );
  });

  test("skips reminder if already sent recently in DB", async () => {
    db.Notification.findOne.mockResolvedValue({ id: 99 });
    db.Order.findAll.mockResolvedValue([
      { id: 33, userId: 8, orderCode: "ORD-33" },
    ]);

    const sent = await UserReminderService.sendReviewReminders(null);
    expect(sent).toBe(0);
    expect(NotificationService.createNotification).not.toHaveBeenCalled();
  });
});

jest.mock("../../src/models", () => ({
  User: {
    findOne: jest.fn(),
  },
  ContactTicket: {
    findByPk: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
  },
  sequelize: {
    transaction: jest.fn(),
  },
}));

jest.mock("../../src/config/redis", () => ({
  getCache: jest.fn().mockResolvedValue(null),
  setCache: jest.fn().mockResolvedValue(true),
  deleteCache: jest.fn().mockResolvedValue(true),
  isRedisConnected: jest.fn().mockReturnValue(false),
}));

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn().mockResolvedValue(true),
}));

jest.mock("../../src/services/common/EmailService", () => ({
  sendEmail: jest.fn().mockResolvedValue(true),
  sendEmailAsync: jest.fn(),
  sendVerificationEmail: jest.fn().mockResolvedValue(true),
  sendForgotPasswordEmail: jest.fn().mockResolvedValue(true),
}));

const db = require("../../src/models");
const AuthService = require("../../src/services/user/AuthService");
const ContactService = require("../../src/services/common/ContactService");

describe("Account Lock & Activation Appeal Flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("AuthService.login distinguishes ACCOUNT_NOT_ACTIVATED when verificationToken is present", async () => {
    db.User.findOne.mockResolvedValue({
      id: 10,
      email: "pending@example.com",
      password: "hashed_password",
      isActive: false,
      verificationToken: "tok_123",
    });

    const res = await AuthService.login("pending@example.com", "Password123!");
    expect(res.errCode).toBe(3);
    expect(res.statusCode).toBe(403);
    expect(res.errorCode).toBe("ACCOUNT_NOT_ACTIVATED");
  });

  test("AuthService.login distinguishes ACCOUNT_LOCKED when verificationToken is null", async () => {
    db.User.findOne.mockResolvedValue({
      id: 11,
      email: "locked@example.com",
      password: "hashed_password",
      isActive: false,
      verificationToken: null,
    });

    const res = await AuthService.login("locked@example.com", "Password123!");
    expect(res.errCode).toBe(3);
    expect(res.statusCode).toBe(403);
    expect(res.errorCode).toBe("ACCOUNT_LOCKED");
  });

  test("ContactService.resolveAccountTicket activates user, resolves ticket, and commits transaction", async () => {
    const commit = jest.fn().mockResolvedValue();
    const rollback = jest.fn().mockResolvedValue();
    db.sequelize.transaction.mockResolvedValue({ commit, rollback });

    const ticketUpdate = jest.fn().mockResolvedValue();
    const userUpdate = jest.fn().mockResolvedValue();

    db.ContactTicket.findByPk.mockResolvedValue({
      id: 55,
      ticketCode: "TK55",
      email: "locked@example.com",
      name: "Locked User",
      update: ticketUpdate,
    });

    db.User.findOne.mockResolvedValue({
      id: 11,
      username: "Locked User",
      email: "locked@example.com",
      isActive: false,
      verificationToken: "tok_old",
      update: userUpdate,
    });

    const res = await ContactService.resolveAccountTicket(
      55,
      { id: 1 },
      { action: "unlock", adminReply: "Đã mở khóa tài khoản." },
    );

    expect(res.errCode).toBe(0);
    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        isActive: true,
        verificationToken: null,
        verificationTokenExpiresAt: null,
      }),
      expect.any(Object),
    );
    expect(ticketUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "resolved",
        adminReply: "Đã mở khóa tài khoản.",
        repliedBy: 1,
      }),
      expect.any(Object),
    );
    expect(commit).toHaveBeenCalled();
    expect(rollback).not.toHaveBeenCalled();
  });

  test("ContactService.createTicket blocks duplicate pending account support tickets", async () => {
    db.ContactTicket.findOne.mockResolvedValue({
      id: 99,
      ticketCode: "TK99",
      status: "open",
    });

    const res = await ContactService.createTicket({
      name: "Locked User",
      email: "locked@example.com",
      subject: "mokhoataikhoan",
      message: "Vui lòng mở khóa giúp tôi",
    });

    expect(res.errCode).toBe(409);
    expect(res.statusCode).toBe(409);
    expect(res.errorCode).toBe("ACCOUNT_SUPPORT_ALREADY_PENDING");
    expect(res.details[0].ticketCode).toBe("TK99");
    expect(db.ContactTicket.create).not.toHaveBeenCalled();
  });
});

const TradeInService = require("../src/services/ai/TradeInService");
const WarrantyService = require("../src/services/order/WarrantyService");
const InvoiceService = require("../src/services/order/InvoiceService");
const AbandonedCartQueryService = require("../src/services/common/AbandonedCartQueryService");
const db = require("../src/models");

describe("Admin DELETE endpoints & guards", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("TradeInService.deleteRequest deletes record and writes audit log", async () => {
    const destroyMock = jest.fn().mockResolvedValue(true);
    jest.spyOn(db.TradeInRequest, "findByPk").mockResolvedValue({
      id: 10,
      requestCode: "TI-10",
      deviceModel: "iPhone 15",
      status: "rejected",
      userId: 5,
      destroy: destroyMock,
    });
    const auditSpy = jest.spyOn(db.AuditLog, "create").mockResolvedValue({});

    const res = await TradeInService.deleteRequest(10, 1);
    expect(res.errCode).toBe(0);
    expect(destroyMock).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({ action: "TRADE_IN_DELETE", status: "SUCCESS" }),
    );
  });

  it("WarrantyService.deleteWarranty deletes record and returns 404 when missing", async () => {
    jest.spyOn(db.WarrantyRecord, "findByPk").mockResolvedValueOnce(null);
    const missing = await WarrantyService.deleteWarranty(999, 1);
    expect(missing.statusCode).toBe(404);

    const destroyMock = jest.fn().mockResolvedValue(true);
    jest.spyOn(db.WarrantyRecord, "findByPk").mockResolvedValueOnce({
      id: 20,
      serialOrImei: "SN-20",
      orderId: 2,
      status: "void",
      userId: 3,
      destroy: destroyMock,
    });
    jest.spyOn(db.AuditLog, "create").mockResolvedValue({});

    const res = await WarrantyService.deleteWarranty(20, 1);
    expect(res.errCode).toBe(0);
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  it("InvoiceService.deleteInvoice blocks deleting issued invoices", async () => {
    jest.spyOn(db.OrderInvoice, "findByPk").mockResolvedValueOnce({
      id: 30,
      status: "issued",
      destroy: jest.fn(),
    });
    const blocked = await InvoiceService.deleteInvoice(30, 1);
    expect(blocked.statusCode).toBe(409);
    expect(blocked.errMessage).toBe("INVOICE_ALREADY_ISSUED");

    const destroyMock = jest.fn().mockResolvedValue(true);
    jest.spyOn(db.OrderInvoice, "findByPk").mockResolvedValueOnce({
      id: 31,
      orderId: 7,
      companyName: "ACME",
      taxCode: "0123456789",
      status: "rejected",
      destroy: destroyMock,
    });
    jest.spyOn(db.AuditLog, "create").mockResolvedValue({});

    const ok = await InvoiceService.deleteInvoice(31, 1);
    expect(ok.errCode).toBe(0);
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  it("AbandonedCartQueryService.deleteAbandonedCartLog deletes log", async () => {
    const destroyMock = jest.fn().mockResolvedValue(true);
    jest.spyOn(db.AbandonedCartLog, "findByPk").mockResolvedValue({
      id: 40,
      cartId: 8,
      userId: 9,
      destroy: destroyMock,
    });
    jest.spyOn(db.AuditLog, "create").mockResolvedValue({});

    const res = await AbandonedCartQueryService.deleteAbandonedCartLog(40, 1);
    expect(res.errCode).toBe(0);
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });
});

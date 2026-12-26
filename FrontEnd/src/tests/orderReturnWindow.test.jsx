import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { isWithinReturnWindow } from "../utils/constants";
import OrderActions from "../pages/OrderDetail/components/OrderActions";

describe("7-day Return Window", () => {
  it("isWithinReturnWindow returns false after 7 days and true within 7 days", () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    expect(
      isWithinReturnWindow({ status: "delivered", deliveredAt: eightDaysAgo }),
    ).toBe(false);
    expect(
      isWithinReturnWindow({ status: "completed", deliveredAt: threeDaysAgo }),
    ).toBe(true);
  });

  it("OrderActions hides return button when order is past 7 days", () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <MemoryRouter>
        <OrderActions
          order={{
            id: 1,
            status: "delivered",
            deliveredAt: eightDaysAgo,
            orderItems: [{ id: 10, returnStatus: "none" }],
          }}
          submitting={false}
          onOpenCancelModal={vi.fn()}
          onConfirmReceipt={vi.fn()}
          onOpenReviewModal={vi.fn()}
          onOpenReturnModal={vi.fn()}
          onRecallAllReturns={vi.fn()}
          onPrintInvoice={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("button", { name: /yêu cầu trả hàng|request return/i }),
    ).not.toBeInTheDocument();
  });

  it("OrderActions shows return button when order is within 7 days", () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <MemoryRouter>
        <OrderActions
          order={{
            id: 2,
            status: "delivered",
            deliveredAt: twoDaysAgo,
            orderItems: [{ id: 11, returnStatus: "none" }],
          }}
          submitting={false}
          onOpenCancelModal={vi.fn()}
          onConfirmReceipt={vi.fn()}
          onOpenReviewModal={vi.fn()}
          onOpenReturnModal={vi.fn()}
          onRecallAllReturns={vi.fn()}
          onPrintInvoice={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: /yêu cầu trả hàng|request return/i }),
    ).toBeInTheDocument();
  });
});

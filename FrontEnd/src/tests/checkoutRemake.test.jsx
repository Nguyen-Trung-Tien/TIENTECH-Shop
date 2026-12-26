import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import OrderSummary from "../pages/CheckoutPage/OrderSummary";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, opts) => {
      if (key === "shipping.etaDays") return `Est. ${opts?.days} days`;
      if (key === "freeShipping") return "FREE";
      if (key === "itemsCount") return `${opts?.count} items`;
      if (key === "expectedPoints") return `+${opts?.points} pts`;
      if (key === "loyaltyDiscount") return `Loyalty (${opts?.points})`;
      return key;
    },
    i18n: { language: "en" },
  }),
}));

vi.mock("../context/useSystemSettings", () => ({
  useSystemSettings: () => ({
    defaultShippingFee: 30000,
    freeshipMinOrder: 500000,
  }),
}));

vi.mock("@paypal/react-paypal-js", () => ({
  PayPalButtons: () => <div data-testid="paypal-buttons" />,
  usePayPalScriptReducer: () => [{ isInitial: false }, vi.fn()],
}));

describe("Checkout OrderSummary — Live Shipping Quote Sync", () => {
  it("applies live shippingQuote fee, subtracts voucher & loyalty discount, and displays carrier ETA", () => {
    render(
      <OrderSummary
        selectedItems={[{ id: 1 }, { id: 2 }]}
        subtotal={400000}
        appliedVoucher={{ code: "SAVE50", discountAmount: 50000 }}
        pointsUsed={200}
        pointsDiscount={20000}
        shippingQuote={{ provider: "ghn", fee: 35000, isFreeShip: false, estimatedDays: 2 }}
        paymentMethod="COD"
        onPlaceOrder={vi.fn()}
      />,
    );

    // 400,000 + 35,000 - 50,000 - 20,000 = 365,000
    expect(screen.getByText(/365,000₫/)).toBeInTheDocument();
    expect(screen.getByText(/ghn/i)).toBeInTheDocument();
    expect(screen.getByText(/Est\. 2 days/)).toBeInTheDocument();
  });

  it("applies 0 shipping fee when shippingQuote.isFreeShip is true", () => {
    render(
      <OrderSummary
        selectedItems={[{ id: 1 }]}
        subtotal={600000}
        shippingQuote={{ provider: "ghtk", fee: 25000, isFreeShip: true, estimatedDays: 3 }}
        paymentMethod="COD"
        onPlaceOrder={vi.fn()}
      />,
    );

    expect(screen.getByText("FREE")).toBeInTheDocument();
    expect(screen.getAllByText(/600,000₫/).length).toBeGreaterThanOrEqual(2);
  });
});

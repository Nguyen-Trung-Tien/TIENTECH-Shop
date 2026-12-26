import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OrderSummary from "../components/Cart/OrderSummary";
import CartItem from "../components/Cart/CartItem";

vi.mock("react-i18next", () => ({
  initReactI18next: { type: "3rdParty", init: vi.fn() },
  useTranslation: () => ({
    t: (key, opts) => {
      if (key === "cartSummary.saveAmount") return `Save ${opts?.amount}đ`;
      if (key === "cartSummary.subtotalItems") return `${opts?.count} items`;
      if (key === "cartSummary.free") return "FREE";
      if (key === "expectedPoints") return `+${opts?.points} pts`;
      if (key === "checkout:cart.stockRemainingBadge") return `${opts?.count} left`;
      if (key === "checkout:cart.moveToWishlist") return "Move to Wishlist";
      return key;
    },
    i18n: { language: "en" },
  }),
}));

vi.mock("../context/useSystemSettings", () => ({
  useSystemSettings: () => ({
    defaultShippingFee: 40000,
    freeshipMinOrder: 500000,
  }),
}));

describe("Cart Remake — OrderSummary & CartItem", () => {
  it("OrderSummary computes dynamic savedAmount using defaultShippingFee (not hardcoded 30,000)", () => {
    render(
      <OrderSummary
        items={[{ id: 1 }]}
        subtotal={600000}
        appliedVoucher={{ code: "TECH50", discountAmount: 50000 }}
        onCheckout={vi.fn()}
      />,
    );

    // 50,000 voucher + 40,000 free shipping = 90,000 saved
    expect(screen.getByText("Save 90,000đ")).toBeInTheDocument();
    expect(screen.getByText("550,000₫")).toBeInTheDocument();
  });

  it("CartItem shows line total, low-stock badge, and triggers onMoveToWishlist", () => {
    const onMoveToWishlist = vi.fn();
    render(
      <MemoryRouter>
        <CartItem
          item={{
            id: 10,
            productId: 101,
            quantity: 2,
            finalPrice: 150000,
            product: { id: 101, name: "Wireless Mouse Pro", slug: "mouse-pro", stock: 4 },
            variant: { id: 5, stock: 4, attributeValues: { Color: "Black" } },
          }}
          isSelected
          onUpdateQty={vi.fn()}
          onRemove={vi.fn()}
          onMoveToWishlist={onMoveToWishlist}
          onSelect={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("4 left")).toBeInTheDocument();
    expect(screen.getByText(/300\.000/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Move to Wishlist" }));
    expect(onMoveToWishlist).toHaveBeenCalledTimes(1);
  });
});

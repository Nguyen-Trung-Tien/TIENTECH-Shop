import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ProductAlertButton from "../features/alerts/components/ProductAlertButton";
import WarrantyLookupPage from "../features/warranty/WarrantyLookupPage";
import TradeInPage from "../features/trade-in/TradeInPage";

vi.mock("../features/alerts/alertApi", () => ({
  subscribeProductAlertApi: vi.fn(async () => ({ errCode: 0, errMessage: "OK" })),
}));

describe("Phase 3 New Features UI", () => {
  it("renders ProductAlertButton for in-stock and out-of-stock states", () => {
    const { rerender } = render(<ProductAlertButton productId={1} inStock currentPrice={10000000} />);
    expect(screen.getByText("Báo tôi khi giảm giá")).toBeInTheDocument();

    rerender(<ProductAlertButton productId={1} inStock={false} />);
    expect(screen.getByText("Báo tôi khi có hàng lại")).toBeInTheDocument();
  });

  it("renders WarrantyLookupPage with search input and submit button", () => {
    render(
      <MemoryRouter>
        <WarrantyLookupPage />
      </MemoryRouter>
    );
    expect(screen.getByText("Tra cứu bảo hành điện tử")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kiểm tra ngay/i })).toBeInTheDocument();
  });

  it("renders TradeInPage AI estimation form", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TradeInPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByText("Thu cũ đổi mới thông minh")).toBeInTheDocument();
    const input = screen.getByPlaceholderText(/iPhone 15 Pro Max/i);
    fireEvent.change(input, { target: { value: "iPhone 14 Pro" } });
    expect(input.value).toBe("iPhone 14 Pro");
  });
});

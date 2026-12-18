import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axiosClient from "../utils/axiosClient";
import { filterProductsApi } from "../api/productApi";
import { useProductList } from "../hooks/useProductList";

vi.mock("../api/productApi", () => ({
  filterProductsApi: vi.fn().mockResolvedValue({
    success: true,
    errCode: 0,
    data: [{ id: 1, name: "Laptop Pro", slug: "laptop-pro" }],
    meta: { pagination: { currentPage: 2, totalPages: 4, totalItems: 48 } },
  }),
}));

describe("Phase 3 Frontend Architecture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("axiosClient auto-attaches X-Idempotency-Key for /order/create-new-order and normalizes Phase 1 envelope", async () => {
    const requestHandler = axiosClient.interceptors.request.handlers[0].fulfilled;
    const responseHandler = axiosClient.interceptors.response.handlers[0].fulfilled;

    const reqConfig = requestHandler({
      method: "post",
      url: "/order/create-new-order",
      headers: {},
    });
    expect(reqConfig.headers["X-Idempotency-Key"]).toBeTruthy();

    const nonOrderConfig = requestHandler({
      method: "post",
      url: "/cart/add",
      headers: {},
    });
    expect(nonOrderConfig.headers["X-Idempotency-Key"]).toBeUndefined();

    const normalized = responseHandler({
      headers: {},
      data: {
        success: true,
        data: [{ id: 10 }],
        meta: { pagination: { currentPage: 1, totalPages: 3 }, requestId: "req-1" },
      },
    });
    expect(normalized.success).toBe(true);
    expect(normalized.errCode).toBe(0);
    expect(normalized.pagination).toEqual({ currentPage: 1, totalPages: 3 });
    expect(normalized.meta.requestId).toBe("req-1");

    const flatMetaNormalized = responseHandler({
      headers: {},
      data: {
        success: true,
        data: [{ id: 11 }],
        meta: { totalItems: 48, currentPage: 2, totalPages: 4, requestId: "req-2" },
      },
    });
    expect(flatMetaNormalized.pagination).toEqual({
      totalItems: 48,
      total: 48,
      currentPage: 2,
      totalPages: 4,
    });

    const nonPaginated = responseHandler({
      headers: {},
      data: {
        success: true,
        data: { id: 1 },
        meta: { requestId: "req-3" },
      },
    });
    expect(nonPaginated.pagination).toBeUndefined();
  });

  it("useProductList syncs search, category, brand, sort, and page from URL searchParams", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }) => (
      <QueryClientProvider client={qc}>
        <MemoryRouter
          initialEntries={[
            "/products?search=oled&category=laptop&brand=asus&sort=price_asc&page=2",
          ]}
        >
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    );

    const { result } = renderHook(() => useProductList(12), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(filterProductsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "oled",
        category: "laptop",
        brand: "asus",
        sort: "price_asc",
        page: 2,
        limit: 12,
      }),
    );
    expect(result.current.currentPage).toBe(2);
    expect(result.current.totalPages).toBe(4);
    expect(result.current.products).toHaveLength(1);
  });
});

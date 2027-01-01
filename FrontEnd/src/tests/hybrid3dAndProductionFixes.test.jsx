import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, domAnimation } from "framer-motion";
import { calculateFinalPrice, calculateDiscountPercent } from "../utils/priceHelper";
import { getAdaptive3DCapabilities } from "../hooks/useAdaptive3D";
import Tilt3DCard from "../components/ui/Tilt3DCard";
import ProductCard from "../components/ProductCard/ProductCard";
import userReducer from "../redux/userSlice";
import cartReducer from "../redux/cartSlice";
import checkoutReducer from "../redux/checkoutSlice";
import compareReducer from "../features/compare/compareSlice";

const createTestStore = () =>
  configureStore({
    reducer: {
      user: userReducer,
      cart: cartReducer,
      checkout: checkoutReducer,
      compare: compareReducer,
    },
  });

describe("Production Logic & Hybrid 3D Guardrails", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calculateFinalPrice honors variant.salePrice consistently with PDP", () => {
    const product = { basePrice: 20000000, discount: 5 };
    const variantWithSale = { price: 22000000, salePrice: 18500000, discount: 0 };
    expect(calculateFinalPrice(product, variantWithSale)).toBe(18500000);
    expect(calculateDiscountPercent(product, variantWithSale)).toBe(16);

    const variantNoSale = { price: 22000000, salePrice: 0, discount: 10 };
    expect(calculateFinalPrice(product, variantNoSale)).toBe(19800000);
  });

  it("getAdaptive3DCapabilities disables WebGL & Tilt under prefers-reduced-motion", () => {
    const prevMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const caps = getAdaptive3DCapabilities();
    expect(caps.tier).toBe("static");
    expect(caps.allowWebGL).toBe(false);
    expect(caps.allowTilt).toBe(false);
    expect(caps.reducedMotion).toBe(true);
    window.matchMedia = prevMatchMedia;
  });

  it("Tilt3DCard renders children safely", () => {
    render(
      <LazyMotion features={domAnimation} strict>
        <Tilt3DCard>
          <span>3D Flagship Content</span>
        </Tilt3DCard>
      </LazyMotion>,
    );
    expect(screen.getByText("3D Flagship Content")).toBeInTheDocument();
  });

  it("ProductCard does not display fake 5.0 rating when product has 0 reviews", () => {
    const prevIO = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    try {
      const store = createTestStore();
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      const unreviewedProduct = {
        id: 999,
        name: "RTX 5090 Founders Edition",
        slug: "rtx-5090-founders-edition",
        basePrice: 55000000,
        discount: 0,
        totalStock: 10,
        isActive: true,
        reviews: [],
        reviewCount: 0,
      };

      render(
        <Provider store={store}>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter>
              <LazyMotion features={domAnimation} strict>
                <ProductCard product={unreviewedProduct} />
              </LazyMotion>
            </MemoryRouter>
          </QueryClientProvider>
        </Provider>,
      );

      expect(screen.getByText("RTX 5090 Founders Edition")).toBeInTheDocument();
      expect(screen.queryByText("5.0")).not.toBeInTheDocument();
    } finally {
      globalThis.IntersectionObserver = prevIO;
    }
  });
});

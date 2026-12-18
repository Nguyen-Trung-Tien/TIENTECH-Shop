import "../i18n";
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { LazyMotion, domAnimation } from "framer-motion";
import Header from "../components/HeaderComponent/Header";
import FloatingCompareBar from "../features/compare/components/FloatingCompareBar";

vi.mock("../hooks/useUser", () => ({
  useCurrentUser: () => ({ data: null }),
}));

vi.mock("../context/useTheme", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));

vi.mock("../components/HeaderComponent/NotificationBell", () => ({
  default: () => null,
}));
vi.mock("../components/HeaderComponent/VisualSearchModal", () => ({
  default: () => null,
}));
vi.mock("../components/HeaderComponent/OmniSearchModal", () => ({
  default: () => null,
}));
vi.mock("../components/HeaderComponent/StorefrontCommandPalette", () => ({
  default: () => null,
}));

const createMockStore = (compareItems = []) =>
  configureStore({
    reducer: {
      user: (state = { user: null }) => state,
      cart: (state = { cartItems: [] }) => state,
      compare: (state = { items: compareItems }) => state,
    },
  });

describe("Mobile Header & Floating Widgets Layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Header with min-w-0 shell and opens mobile drawer below header with LanguageSwitcher", () => {
    const store = createMockStore();
    const { container } = render(
      <Provider store={store}>
        <LazyMotion features={domAnimation}>
          <MemoryRouter initialEntries={["/"]}>
            <Header />
          </MemoryRouter>
        </LazyMotion>
      </Provider>,
    );

    const shell = container.querySelector(".tt-shell");
    expect(shell).toHaveClass("min-w-0");

    const toggleBtn = screen.getByTitle("Menu");
    fireEvent.click(toggleBtn);

    const drawer = container.querySelector("header > div.lg\\:hidden");
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveClass("absolute", "top-full", "inset-x-0");
    expect(drawer.className).toContain("max-h-[calc(100dvh-3.5rem)]");
    expect(drawer.className).toContain("overflow-y-auto");
  });

  it("positions FloatingCompareBar above MobileBottomNav on mobile and at bottom-4 on md+", () => {
    const store = createMockStore([
      { id: 1, name: "MacBook Pro", price: 45000000, image: "/mbp.png" },
    ]);

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/products"]}>
          <FloatingCompareBar />
        </MemoryRouter>
      </Provider>,
    );

    const bar = screen.getByRole("region");
    expect(bar.className).toContain(
      "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]",
    );
    expect(bar.className).toContain("md:bottom-4");
  });
});

import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import FlashSalePage from "../features/flash-sale/FlashSalePage";
import LoyaltyPage from "../features/loyalty/LoyaltyPage";
import PCBuilderPage from "../features/pc-builder/PCBuilderPage";
import TechHubPage from "../features/tech-hub/TechHubPage";
import ArticleDetailPage from "../features/tech-hub/ArticleDetailPage";
import WarrantyLookupPage from "../features/warranty/WarrantyLookupPage";

vi.mock("../utils/axiosClient", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
  },
}));

const renderWithProviders = (ui, { route = "/", user = null } = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const store = configureStore({
    reducer: {
      user: () => ({ user }),
    },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
};

describe("Phase 2 & 3 Storefront Feature Pages", () => {
  it("renders FlashSalePage hero and filter tabs", () => {
    renderWithProviders(<FlashSalePage />, { route: "/flash-sale" });
    expect(screen.getByText(/Săn Deal Công Nghệ Giá Sốc/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Đang diễn ra/i })).toBeTruthy();
  });

  it("renders LoyaltyPage tiers and points simulator", () => {
    renderWithProviders(<LoyaltyPage />, {
      route: "/loyalty",
      user: { id: 1, points: 1500, rank: "Silver" },
    });
    expect(screen.getAllByText(/Thành viên Bạc/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Tính nhanh điểm thưởng/i)).toBeTruthy();
  });

  it("renders PCBuilderPage with 6 component slots", () => {
    renderWithProviders(<PCBuilderPage />, { route: "/pc-builder" });
    expect(screen.getByText(/CPU — Vi xử lý/i)).toBeTruthy();
    expect(screen.getByText(/PSU — Nguồn máy tính/i)).toBeTruthy();
    expect(screen.getByText(/Tóm tắt cấu hình/i)).toBeTruthy();
  });

  it("renders TechHubPage and filters by category", () => {
    renderWithProviders(<TechHubPage />, { route: "/tech-hub" });
    expect(screen.getByText(/Góc Công Nghệ, Cẩm Nang & Đánh Giá/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "So sánh" }));
    expect(screen.getByText(/Sạc GaN là gì/i)).toBeTruthy();
  });

  it("renders ArticleDetailPage for valid slug and fallback for invalid slug", async () => {
    renderWithProviders(
      <Routes>
        <Route path="/tech-hub/:slug" element={<ArticleDetailPage />} />
      </Routes>,
      { route: "/tech-hub/huong-dan-chon-laptop-lap-trinh-2026" },
    );
    expect(screen.getByText(/Tóm tắt nhanh/i)).toBeTruthy();

    renderWithProviders(
      <Routes>
        <Route path="/tech-hub/:slug" element={<ArticleDetailPage />} />
      </Routes>,
      { route: "/tech-hub/not-found-slug" },
    );
    expect(await screen.findByText(/Không tìm thấy bài viết/i)).toBeTruthy();
  });

  it("PCBuilderPage restores saved draft from localStorage and resets cleanly", () => {
    window.localStorage.setItem(
      "tientech_pc_builder_draft_v1",
      JSON.stringify({
        cpu: {
          id: 501,
          name: "AMD Ryzen 7 9800X3D",
          slug: "ryzen-7-9800x3d",
          basePrice: 12500000,
        },
      }),
    );

    renderWithProviders(<PCBuilderPage />, { route: "/pc-builder" });
    expect(screen.getByText("AMD Ryzen 7 9800X3D")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Làm mới/i }));
    expect(screen.queryByText("AMD Ryzen 7 9800X3D")).toBeNull();
    expect(window.localStorage.getItem("tientech_pc_builder_draft_v1")).toBeNull();
  });

  it("WarrantyLookupPage renders quick IMEI/Serial guide before lookup", () => {
    renderWithProviders(<WarrantyLookupPage />, { route: "/warranty-lookup" });
    expect(screen.getByText(/Cách tìm nhanh mã IMEI/i)).toBeTruthy();
  });
});

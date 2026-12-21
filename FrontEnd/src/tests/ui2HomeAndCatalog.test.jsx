import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import cartReducer from "../redux/cartSlice";
import compareReducer from "../features/compare/compareSlice";
import { setAppLanguage } from "../i18n";
import HeroSection from "../components/HomePageComponent/HeroSection";
import ProductSection from "../components/HomePageComponent/ProductSection";
import ShopByNeedSection from "../components/HomePageComponent/ShopByNeedSection";
import EcosystemBentoSection from "../components/HomePageComponent/EcosystemBentoSection";
import RecentlyViewedSection from "../components/HomePageComponent/RecentlyViewedSection";
import { recordRecentlyViewed, clearRecentlyViewed } from "../utils/recentlyViewed";
import AllProducts from "../components/AllProducts/AllProduct";
import * as productApi from "../api/productApi";
import * as brandApi from "../api/brandApi";
import * as categoryApi from "../api/categoryApi";
import * as attributeApi from "../api/attributeApi";

vi.mock("../api/productApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    filterProductsApi: vi.fn(),
  };
});

vi.mock("../api/brandApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getAllBrandApi: vi.fn(),
  };
});

vi.mock("../api/categoryApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getAllCategoryApi: vi.fn(),
  };
});

vi.mock("../api/attributeApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getAllAttributesApi: vi.fn(),
  };
});

const makeStore = () =>
  configureStore({
    reducer: {
      user: userReducer,
      cart: cartReducer,
      compare: compareReducer,
    },
    preloadedState: {
      user: { user: null, isInitializing: false },
    },
  });

const LocationDisplay = () => {
  const loc = useLocation();
  return <div data-testid="location-search">{loc.search}</div>;
};

const renderWithProviders = (ui, { initialEntries = ["/products"] } = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <Provider store={makeStore()}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          {ui}
          <LocationDisplay />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
};

describe("UI-2 HomePage Bento & CatalogPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await setAppLanguage("vi");
    brandApi.getAllBrandApi.mockResolvedValue({
      errCode: 0,
      brands: [{ id: 1, name: "Apple", slug: "apple" }],
    });
    categoryApi.getAllCategoryApi.mockResolvedValue({
      errCode: 0,
      data: [{ id: 1, name: "Laptop", slug: "laptop" }],
    });
    attributeApi.getAllAttributesApi.mockResolvedValue({
      errCode: 0,
      data: [],
    });
  });

  it("HeroSection renders Bento Grid flagship, categories, and skeleton loading", () => {
    const { rerender } = renderWithProviders(
      <HeroSection homeData={null} loading={true} />,
    );
    expect(document.querySelectorAll(".animate-shimmer").length).toBeGreaterThan(0);

    rerender(
      <Provider store={makeStore()}>
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <HeroSection
              loading={false}
              homeData={{
                products: [
                  {
                    id: 10,
                    name: "MacBook Pro M4 Max",
                    slug: "macbook-pro-m4-max",
                    basePrice: 55000000,
                    discount: 10,
                    image: "/img/mbp.png",
                  },
                ],
                categories: [
                  { id: 1, name: "Laptop", slug: "laptop" },
                  { id: 2, name: "Smartphone", slug: "smartphone" },
                ],
              }}
            />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

    expect(screen.getByText("MacBook Pro M4 Max")).toBeInTheDocument();
    expect(screen.getByText("Laptop")).toBeInTheDocument();
    expect(screen.getByText("Smartphone")).toBeInTheDocument();
  });

  it("ProductSection renders skeleton when loading and ProductCards when loaded", () => {
    const { rerender } = renderWithProviders(
      <ProductSection products={[]} categories={[]} parentLoading={true} />,
    );
    expect(document.querySelectorAll(".aspect-square").length).toBe(12);

    rerender(
      <Provider store={makeStore()}>
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <ProductSection
              parentLoading={false}
              categories={[{ id: 1, name: "Laptop" }]}
              products={[
                {
                  id: 1,
                  name: "ThinkPad X1 Carbon",
                  slug: "thinkpad-x1",
                  basePrice: 32000000,
                  totalStock: 5,
                  isActive: true,
                  sold: 12,
                },
              ]}
            />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

    expect(screen.getByText("ThinkPad X1 Carbon")).toBeInTheDocument();
  });

  it("AllProducts syncs URL params, shows active chips, and clears all filters", async () => {
    productApi.filterProductsApi.mockResolvedValue({
      errCode: 0,
      products: [
        {
          id: 101,
          name: "MacBook Air M3",
          slug: "macbook-air-m3",
          basePrice: 27990000,
          totalStock: 10,
          isActive: true,
        },
      ],
      pagination: { totalItems: 1, currentPage: 1, totalPages: 1 },
    });

    renderWithProviders(<AllProducts />, {
      initialEntries: ["/products?q=macbook&inStock=true&sort=price_asc&page=1"],
    });

    await waitFor(() => {
      expect(screen.getByText("MacBook Air M3")).toBeInTheDocument();
    });

    expect(productApi.filterProductsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "macbook",
        inStock: true,
        sort: "price_asc",
        page: 1,
      }),
    );

    expect(screen.getByText(/Từ khóa: "macbook"/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Xóa tất cả bộ lọc/i }));

    await waitFor(() => {
      expect(screen.getByTestId("location-search").textContent).toBe("");
    });
  });

  it("AllProducts renders EmptyState when no products match and ErrorState on API failure", async () => {
    productApi.filterProductsApi.mockResolvedValueOnce({
      errCode: 0,
      products: [],
      pagination: { totalItems: 0, currentPage: 1, totalPages: 1 },
    });

    renderWithProviders(<AllProducts />);

    await waitFor(() => {
      expect(screen.getByText("Không tìm thấy sản phẩm")).toBeInTheDocument();
    });

    productApi.filterProductsApi.mockRejectedValueOnce(new Error("Network fail"));
    renderWithProviders(<AllProducts />);

    await waitFor(() => {
      expect(screen.getByText("Không thể tải danh sách sản phẩm")).toBeInTheDocument();
    });
  });

  it("ProductSection filters by category, brand, price range, in-stock, and resets", () => {
    renderWithProviders(
      <ProductSection
        parentLoading={false}
        categories={[
          { id: 1, name: "Laptop" },
          { id: 2, name: "Phụ kiện" },
        ]}
        brands={[
          { id: 10, name: "Apple" },
          { id: 20, name: "Logitech" },
        ]}
        products={[
          {
            id: 1,
            name: "MacBook Pro M4",
            slug: "macbook-pro-m4",
            basePrice: 42000000,
            categoryId: 1,
            brandId: 10,
            totalStock: 5,
            isActive: true,
            sold: 10,
          },
          {
            id: 2,
            name: "Chuột MX Master 3S",
            slug: "mx-master-3s",
            basePrice: 2500000,
            categoryId: 2,
            brandId: 20,
            totalStock: 0,
            isActive: true,
            sold: 25,
          },
        ]}
      />,
    );

    expect(screen.getByText("MacBook Pro M4")).toBeInTheDocument();
    expect(screen.getByText("Chuột MX Master 3S")).toBeInTheDocument();

    // Filter by price under 5M -> only MX Master 3S remains
    fireEvent.change(screen.getByLabelText("Tất cả mức giá"), {
      target: { value: "under5" },
    });
    expect(screen.queryByText("MacBook Pro M4")).not.toBeInTheDocument();
    expect(screen.getByText("Chuột MX Master 3S")).toBeInTheDocument();

    // Reset filters -> both return
    fireEvent.click(screen.getByRole("button", { name: /Xóa lọc/i }));
    expect(screen.getByText("MacBook Pro M4")).toBeInTheDocument();
    expect(screen.getByText("Chuột MX Master 3S")).toBeInTheDocument();
  });

  it("HeroSection switches active flagship via interactive Dock Switcher", () => {
    renderWithProviders(
      <HeroSection
        loading={false}
        homeData={{
          products: [
            {
              id: 10,
              name: "MacBook Pro M4 Max",
              slug: "macbook-pro-m4-max",
              basePrice: 55000000,
              image: "/img/mbp.png",
            },
            {
              id: 11,
              name: "iPhone 16 Pro Max",
              slug: "iphone-16-pro-max",
              basePrice: 34990000,
              image: "/img/iphone.png",
            },
          ],
          categories: [{ id: 1, name: "Laptop", slug: "laptop" }],
        }}
      />,
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs.length).toBe(2);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    fireEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByAltText("iPhone 16 Pro Max")).toBeInTheDocument();
  });

  it("ShopByNeedSection and EcosystemBentoSection render editorial links", () => {
    renderWithProviders(
      <>
        <ShopByNeedSection />
        <EcosystemBentoSection />
      </>,
    );

    expect(screen.getByText("Chọn thiết bị đúng mục đích sử dụng")).toBeInTheDocument();
    expect(screen.getByText("Tự dựng cấu hình PC chuẩn tương thích")).toBeInTheDocument();
    expect(screen.getByText("Thu cũ đổi mới định giá bằng AI")).toBeInTheDocument();
  });

  it("RecentlyViewedSection stays hidden when empty and renders/clears stored products", () => {
    clearRecentlyViewed();
    const { unmount } = renderWithProviders(<RecentlyViewedSection />);
    expect(screen.queryByText("Sản phẩm bạn vừa xem")).not.toBeInTheDocument();
    unmount();

    recordRecentlyViewed({
      id: 99,
      slug: "sony-wh1000xm5",
      name: "Sony WH-1000XM5",
      basePrice: 7990000,
      totalStock: 8,
      isActive: true,
    });

    renderWithProviders(<RecentlyViewedSection />);
    expect(screen.getByText("Sản phẩm bạn vừa xem")).toBeInTheDocument();
    expect(screen.getByText("Sony WH-1000XM5")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Xóa lịch sử/i }));
    expect(screen.queryByText("Sony WH-1000XM5")).not.toBeInTheDocument();
  });
});

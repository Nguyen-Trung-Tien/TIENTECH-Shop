import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import cartReducer from "../redux/cartSlice";
import compareReducer from "../features/compare/compareSlice";
import checkoutReducer from "../redux/checkoutSlice";
import { setAppLanguage } from "../i18n";
import ProductDetailPage from "../pages/ProductDetailPage/ProductDetailPage";
import ImageGallery from "../pages/ProductDetailPage/components/ImageGallery";
import SmartRecommendations from "../pages/ProductDetailPage/components/SmartRecommendations";
import * as productApi from "../api/productApi";
import * as reviewApi from "../api/reviewApi";
import * as wishlistApi from "../api/wishlistApi";
import { DEFAULT_PRODUCT_IMAGE } from "../utils/imageHelper";

vi.mock("../api/productApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getProductBySlugApi: vi.fn(),
    getSmartRecommendationsApi: vi.fn(),
    filterProductsApi: vi.fn(),
  };
});

vi.mock("../api/reviewApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getReviewsByProductApi: vi.fn(),
    createReviewApi: vi.fn(),
    checkReviewEligibilityApi: vi.fn(),
  };
});

vi.mock("../api/wishlistApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    checkWishlistStatusApi: vi.fn(),
    addToWishlistApi: vi.fn(),
    removeFromWishlistApi: vi.fn(),
  };
});

const MOCK_PRODUCT = {
  id: 101,
  name: "Laptop TIENTECH Pro 16",
  slug: "laptop-tientech-pro-16",
  sku: "TT-PRO-BASE",
  basePrice: 30000000,
  totalStock: 8,
  sold: 42,
  categoryId: 5,
  brand: { id: 1, name: "TIENTECH" },
  description: "<p>Hiệu năng đỉnh cao cho lập trình và đồ họa.</p>",
  specs: {
    cpu: "Apple M3 Pro",
    ram: "16GB",
    rom: "512GB SSD",
  },
  images: [
    { id: 1, imageUrl: "https://cdn.example.com/main.png", isPrimary: true, variantId: 1001 },
    { id: 2, imageUrl: "https://cdn.example.com/silver.png", isPrimary: false, variantId: 1002 },
  ],
  variants: [
    {
      id: 1001,
      sku: "TT-PRO-BLK-16",
      price: 30000000,
      stock: 3,
      isActive: true,
      attributes: [
        { attribute: { name: "Màu sắc", code: "color" }, value: "Đen" },
        { attribute: { name: "Dung lượng", code: "rom" }, value: "512GB" },
      ],
    },
    {
      id: 1002,
      sku: "TT-PRO-SLV-1TB",
      price: 36000000,
      stock: 0,
      isActive: true,
      attributes: [
        { attribute: { name: "Màu sắc", code: "color" }, value: "Bạc" },
        { attribute: { name: "Dung lượng", code: "rom" }, value: "1TB" },
      ],
    },
  ],
};

const renderWithProviders = (
  ui,
  { initialEntry = "/product-detail/laptop-tientech-pro-16", user = null } = {},
) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const store = configureStore({
    reducer: {
      user: userReducer,
      cart: cartReducer,
      compare: compareReducer,
      checkout: checkoutReducer,
    },
    preloadedState: {
      user: { user, accessToken: user ? "token" : null },
    },
  });

  return {
    store,
    ...render(
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/product-detail/:slug" element={ui} />
              <Route path="*" element={ui} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    ),
  };
};

describe("UI-3: ProductDetailPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await setAppLanguage("vi");
    reviewApi.getReviewsByProductApi.mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: 1,
          rating: 5,
          comment: "Máy chạy rất mượt!",
          createdAt: "2026-01-01T00:00:00Z",
          user: { id: 2, username: "An Nguyen" },
          images: [],
        },
      ],
      summary: { totalReviews: 1, averageRating: 5.0, ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 } },
      pagination: { totalPages: 1, currentPage: 1, totalItems: 1 },
    });
    reviewApi.checkReviewEligibilityApi.mockResolvedValue({
      errCode: 0,
      data: { eligible: false, reasonCode: 2, message: "Bạn chỉ có thể đánh giá sản phẩm sau khi đã nhận hàng" },
    });
    productApi.getSmartRecommendationsApi.mockResolvedValue({
      errCode: 0,
      products: [
        {
          id: 202,
          name: "Chuột Không Dây Pro",
          slug: "chuot-khong-day-pro",
          basePrice: 1200000,
          totalStock: 10,
          image: "https://cdn.example.com/mouse.png",
        },
      ],
    });
    wishlistApi.checkWishlistStatusApi.mockResolvedValue({ errCode: 0, isInWishlist: false });
  });

  it("hiển thị SKU, trạng thái Sắp hết và khóa nút + khi chạm tồn kho biến thể", async () => {
    productApi.getProductBySlugApi.mockResolvedValue({ errCode: 0, product: MOCK_PRODUCT });

    renderWithProviders(<ProductDetailPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Laptop TIENTECH Pro 16" })).toBeInTheDocument();
    });

    expect(screen.getByTestId("product-sku")).toHaveTextContent("TT-PRO-BLK-16");
    expect(screen.getByTestId("stock-status-badge")).toHaveTextContent("Sắp hết");

    const plusBtn = screen.getByRole("button", { name: /Tăng số lượng/i });
    const qtyInput = screen.getByRole("spinbutton", { name: /Số lượng mua/i });
    expect(qtyInput).toHaveValue(1);

    fireEvent.click(plusBtn);
    await waitFor(() => expect(qtyInput).toHaveValue(2));
    fireEvent.click(plusBtn);
    await waitFor(() => expect(qtyInput).toHaveValue(3));
    expect(plusBtn).toBeDisabled();
  });

  it("cập nhật SKU và vô hiệu hóa nút Thêm vào giỏ / Mua ngay khi biến thể hết hàng", async () => {
    productApi.getProductBySlugApi.mockResolvedValue({ errCode: 0, product: MOCK_PRODUCT });

    renderWithProviders(<ProductDetailPage />);

    await waitFor(() => {
      expect(screen.getByTestId("product-sku")).toHaveTextContent("TT-PRO-BLK-16");
    });

    fireEvent.click(screen.getByRole("button", { name: "Bạc" }));

    await waitFor(() => {
      expect(screen.getByTestId("product-sku")).toHaveTextContent("TT-PRO-SLV-1TB");
    });

    expect(screen.getByTestId("stock-status-badge")).toHaveTextContent("Hết hàng");
    expect(screen.getByRole("button", { name: /Mua ngay/i })).toBeDisabled();
  });

  it("render bảng Thông số kỹ thuật 2 cột và Tab Đánh giá với kiểm tra điều kiện", async () => {
    productApi.getProductBySlugApi.mockResolvedValue({ errCode: 0, product: MOCK_PRODUCT });

    renderWithProviders(<ProductDetailPage />, {
      user: { id: 9, username: "Tester" },
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Laptop TIENTECH Pro 16" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Thông Số Kỹ Thuật/i }));
    await waitFor(() => {
      expect(screen.getByTestId("specs-table")).toBeInTheDocument();
    });
    expect(screen.getByText("Apple M3 Pro")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Đánh Giá \(Reviews\)/i }));
    await waitFor(() => {
      expect(screen.getByTestId("review-ineligible-notice")).toBeInTheDocument();
    });
    expect(screen.getByText("Máy chạy rất mượt!")).toBeInTheDocument();
  });

  it("hiển thị 404 EmptyState khi sản phẩm không tồn tại và ErrorState khi mất kết nối", async () => {
    productApi.getProductBySlugApi.mockResolvedValueOnce({ errCode: 2, errMessage: "Not found" });

    renderWithProviders(<ProductDetailPage />, { initialEntry: "/product-detail/missing-slug" });

    await waitFor(() => {
      expect(screen.getByText("Sản phẩm không tồn tại")).toBeInTheDocument();
    });

    const netErr = new Error("Network Error");
    productApi.getProductBySlugApi.mockRejectedValue(netErr);

    renderWithProviders(<ProductDetailPage />, { initialEntry: "/product-detail/network-fail" });

    await waitFor(
      () => {
        expect(screen.getByText("Không thể tải thông tin sản phẩm")).toBeInTheDocument();
      },
      { timeout: 3500 },
    );
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeInTheDocument();
  });

  it("ImageGallery fallback về ảnh mặc định khi onError và SmartRecommendations dùng ProductCard", () => {
    const setMainImage = vi.fn();
    renderWithProviders(
      <>
        <ImageGallery
          mainImage="https://broken.example.com/404.png"
          setMainImage={setMainImage}
          displayImages={[{ imageUrl: "https://broken.example.com/404.png" }]}
          discountPercent={0}
          productName="Test Img"
        />
        <SmartRecommendations
          smartRecs={[
            {
              id: 202,
              name: "Chuột Không Dây Pro",
              slug: "chuot-khong-day-pro",
              basePrice: 1200000,
              totalStock: 10,
              image: "https://cdn.example.com/mouse.png",
            },
          ]}
        />
      </>,
    );

    const mainImg = screen.getByAltText("Test Img");
    fireEvent.error(mainImg);
    expect(mainImg.getAttribute("src")).toBe(DEFAULT_PRODUCT_IMAGE);
    expect(screen.getByText("Chuột Không Dây Pro")).toBeInTheDocument();
  });
});

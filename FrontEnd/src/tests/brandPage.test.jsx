import "../i18n";
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BrandPage from "../pages/BrandPage/BrandPage";
import BrandSection from "../components/BrandSection/BrandSection";
import { useBrandsQuery } from "../features/shared/queries/catalogQueries";

vi.mock("../features/shared/queries/catalogQueries", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useBrandsQuery: vi.fn(),
  };
});

const mockBrands = [
  {
    id: 1,
    name: "Apple",
    slug: "apple",
    image: "/apple.png",
    description: "iPhone, MacBook & iPad chính hãng",
    productCount: 24,
  },
  {
    id: 2,
    name: "ASUS",
    slug: "asus",
    image: "/asus.png",
    description: "Laptop Gaming ROG & Vivobook",
    productCount: 18,
  },
  {
    id: 3,
    name: "Samsung",
    slug: "samsung",
    image: "/samsung.png",
    description: "Galaxy Smartphone & Màn hình",
    productCount: 12,
  },
  {
    id: 4,
    name: "Logitech",
    slug: "logitech",
    image: "/logitech.png",
    description: "Chuột, bàn phím & phụ kiện",
    productCount: 8,
  },
  {
    id: 5,
    name: "Dell",
    slug: "dell",
    image: "/dell.png",
    description: "Laptop XPS & Workstation",
    productCount: 5,
  },
];

const renderWithRouter = (ui, initialEntry = "/brand") =>
  render(<MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>);

describe("BrandPage (/brand)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading skeleton while fetching brands", () => {
    useBrandsQuery.mockReturnValue({
      data: [],
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    });

    const { container } = renderWithRouter(<BrandPage />);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it("renders error state and triggers refetch on retry", () => {
    const refetch = vi.fn();
    useBrandsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: true,
      refetch,
    });

    renderWithRouter(<BrandPage />);
    expect(
      screen.getByText(/Không thể tải danh sách thương hiệu/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders empty database state when no brands exist", () => {
    useBrandsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderWithRouter(<BrandPage />);
    expect(screen.getByText(/Chưa có thương hiệu nào/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Xem tất cả sản phẩm/i }),
    ).toHaveAttribute("href", "/products");
  });

  it("renders featured brands, search, A-Z filter, and empty-filter reset", () => {
    useBrandsQuery.mockReturnValue({
      data: mockBrands,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderWithRouter(<BrandPage />);

    // Stats and featured section visible
    expect(screen.getByText("Thương hiệu nổi bật")).toBeInTheDocument();
    expect(screen.getByText("Hiển thị 5 thương hiệu")).toBeInTheDocument();

    // Links to /brand/:slug
    const appleLinks = screen.getAllByRole("link", { name: /Apple/i });
    expect(appleLinks[0]).toHaveAttribute("href", "/brand/apple");

    // Search filter
    const searchInput = screen.getByPlaceholderText(/Tìm theo tên thương hiệu/i);
    fireEvent.change(searchInput, { target: { value: "Dell" } });
    expect(screen.getByText("Hiển thị 1 thương hiệu")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dell/i })).toHaveAttribute(
      "href",
      "/brand/dell",
    );

    // Filtered empty state + reset
    fireEvent.change(searchInput, { target: { value: "NonExistentBrand" } });
    expect(
      screen.getByText(/Không tìm thấy thương hiệu phù hợp/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Xóa bộ lọc/i }));
    expect(screen.getByText("Hiển thị 5 thương hiệu")).toBeInTheDocument();

    // A-Z filter
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    expect(screen.getByText("Hiển thị 2 thương hiệu")).toBeInTheDocument();
  });
});

describe("BrandSection navigation link", () => {
  it("renders a link to /brand", () => {
    useBrandsQuery.mockReturnValue({
      data: mockBrands,
      isLoading: false,
    });

    renderWithRouter(<BrandSection brands={mockBrands} />, "/");
    const viewAllLink = screen.getByRole("link", {
      name: /Xem tất cả thương hiệu/i,
    });
    expect(viewAllLink).toHaveAttribute("href", "/brand");
  });
});

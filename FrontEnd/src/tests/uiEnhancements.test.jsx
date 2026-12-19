import React from "react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LazyMotion, domAnimation } from "framer-motion";
import { BackToTopButton } from "../components/ui/BackToTopButton";
import { SuccessBurst } from "../components/ui/SuccessBurst";
import { CookieConsentBanner } from "../components/ui/CookieConsentBanner";
import { SharePopover } from "../components/shared/SharePopover";
import { QuickViewModal } from "../components/ProductCard/QuickViewModal";
import { InvoiceRequestModal } from "../components/Order/InvoiceRequestModal";
import { WarrantyClaimModal } from "../features/warranty/components/WarrantyClaimModal";
import { StickyMobileAddToCart } from "../pages/ProductDetailPage/components/StickyMobileAddToCart";

const wrap = (ui) => (
  <LazyMotion features={domAnimation}>
    <MemoryRouter>{ui}</MemoryRouter>
  </LazyMotion>
);

describe("UI Enhancements (Phase U1-U3)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage?.clear?.();
  });

  test("BackToTopButton stays hidden at top and appears after scrolling past threshold", () => {
    Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
    render(wrap(<BackToTopButton threshold={400} />));
    expect(screen.queryByRole("button", { name: "Lên đầu trang" })).toBeNull();

    Object.defineProperty(window, "scrollY", { value: 600, writable: true, configurable: true });
    fireEvent.scroll(window);
    expect(screen.getByRole("button", { name: "Lên đầu trang" })).toBeTruthy();
  });

  test("SuccessBurst renders particles when active and nothing when inactive", () => {
    const { container, rerender } = render(wrap(<SuccessBurst active />));
    expect(container.querySelectorAll("span").length).toBeGreaterThanOrEqual(8);

    rerender(wrap(<SuccessBurst active={false} />));
    expect(container.querySelectorAll("span").length).toBe(0);
  });

  test("CookieConsentBanner persists choice and dismisses", () => {
    render(wrap(<CookieConsentBanner />));
    const btn = screen.getByRole("button", { name: "Đồng ý tất cả" });
    fireEvent.click(btn);
    expect(window.localStorage.getItem("tientech_cookie_consent_v1")).toBe("accepted");
  });

  test("SharePopover opens menu and copies link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(wrap(<SharePopover url="https://tientech.vn/product/macbook" title="MacBook" />));
    fireEvent.click(screen.getByRole("button", { name: "Chia sẻ" }));
    fireEvent.click(screen.getByRole("button", { name: "Sao chép liên kết" }));

    expect(writeText).toHaveBeenCalledWith("https://tientech.vn/product/macbook");
  });

  test("QuickViewModal displays product info and calls onAddToCart", () => {
    const onAdd = vi.fn();
    const onClose = vi.fn();
    const product = {
      id: 1,
      slug: "iphone-16",
      name: "iPhone 16 Pro",
      basePrice: 28000000,
      totalStock: 5,
      brand: { name: "Apple" },
    };

    render(wrap(<QuickViewModal open product={product} onClose={onClose} onAddToCart={onAdd} />));
    expect(screen.getByText("iPhone 16 Pro")).toBeTruthy();
    expect(screen.getByText("Còn hàng")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào giỏ hàng" }));
    expect(onAdd).toHaveBeenCalledWith(product);
    expect(onClose).toHaveBeenCalled();
  });

  test("InvoiceRequestModal validates required fields and invalid tax code", () => {
    render(wrap(<InvoiceRequestModal open onClose={vi.fn()} orderId={10} />));
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    expect(screen.getByRole("alert").textContent).toContain("đầy đủ");

    fireEvent.change(screen.getByPlaceholderText("Công ty TNHH ABC"), { target: { value: "ACME" } });
    fireEvent.change(screen.getByPlaceholderText("0123456789"), { target: { value: "ABC" } });
    fireEvent.change(screen.getByPlaceholderText("Số 1 Đường ABC, Quận 1, TP.HCM"), { target: { value: "HCM" } });
    fireEvent.change(screen.getByPlaceholderText("ketoan@congty.vn"), { target: { value: "inv@acme.vn" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    expect(screen.getByRole("alert").textContent).toContain("Mã số thuế");
  });

  test("WarrantyClaimModal validates short issue description", () => {
    render(
      wrap(
        <WarrantyClaimModal
          open
          onClose={vi.fn()}
          warranty={{ id: 5, serialOrImei: "IMEI-999", product: { name: "Laptop" } }}
        />,
      ),
    );
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Hỏng" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    expect(screen.getByRole("alert").textContent).toContain("tối thiểu 10 ký tự");
  });

  test("StickyMobileAddToCart renders actions when visible", () => {
    const onAdd = vi.fn();
    const onBuy = vi.fn();
    render(wrap(<StickyMobileAddToCart visible price={15000000} inStock onAddToCart={onAdd} onBuyNow={onBuy} />));
    fireEvent.click(screen.getByRole("button", { name: "Thêm vào giỏ hàng" }));
    fireEvent.click(screen.getByRole("button", { name: "Mua ngay" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onBuy).toHaveBeenCalledTimes(1);
  });
});

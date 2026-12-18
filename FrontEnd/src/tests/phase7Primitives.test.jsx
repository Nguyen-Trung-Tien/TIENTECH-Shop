import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import {
  IconButton,
  AlertBanner,
  PasswordInput,
  OtpInput,
  NumberStepper,
  Checkbox,
  Switch,
  DualRangeSlider,
  SizePill,
  PriceDisplay,
  CopyableText,
  SpecTable,
  RatingStars,
  FilterChip,
  ConfirmDialog,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  Breadcrumb,
} from "../components/ui";
import {
  FlashSaleCountdown,
  OrderFulfillmentStepper,
  DataTableToolbar,
} from "../components/shared";
import { Plus } from "lucide-react";

describe("Phase 7 Precision Tech UI & Shared Primitives", () => {
  it("renders IconButton with fixed aria-label and PriceDisplay with tabular-nums", () => {
    render(
      <div>
        <IconButton aria-label="Thêm mới" icon={Plus} />
        <PriceDisplay price={15000000} originalPrice={20000000} />
      </div>
    );
    expect(screen.getByRole("button", { name: "Thêm mới" })).toBeInTheDocument();
    expect(screen.getByText("-25%")).toBeInTheDocument();
  });

  it("renders PasswordInput strength meter and OtpInput paste", () => {
    const onOtpChange = vi.fn();
    render(
      <div>
        <PasswordInput label="Mật khẩu" value="StrongPass1!" onChange={() => {}} />
        <OtpInput value="" onChange={onOtpChange} />
      </div>
    );
    expect(screen.getByText(/Độ mạnh: Mạnh/i)).toBeInTheDocument();
    const firstOtp = screen.getByLabelText("OTP digit 1");
    fireEvent.paste(firstOtp, {
      clipboardData: { getData: () => "123456" },
    });
    expect(onOtpChange).toHaveBeenCalledWith("123456");
  });

  it("locks NumberStepper to min/max bounds", () => {
    const onChange = vi.fn();
    render(<NumberStepper value={3} min={1} max={3} onChange={onChange} />);
    const incBtn = screen.getByRole("button", { name: "Tăng số lượng" });
    expect(incBtn).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Giảm số lượng" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("renders Radix Checkbox, Switch, DualRangeSlider, SizePill, Accordion, Breadcrumb", () => {
    render(
      <MemoryRouter>
        <Checkbox id="agree" label="Đồng ý điều khoản" />
        <Switch id="notify" label="Nhận thông báo" />
        <DualRangeSlider min={0} max={100} value={[10, 80]} onValueChange={() => {}} />
        <SizePill label="256GB" disabled />
        <Breadcrumb
          items={[
            { label: "Trang chủ", to: "/" },
            { label: "Điện thoại", to: "/products" },
            { label: "Apple", to: "/products?brand=apple" },
            { label: "iPhone 16 Pro" },
          ]}
        />
        <Accordion type="single" collapsible>
          <AccordionItem value="spec">
            <AccordionTrigger>Thông số chi tiết</AccordionTrigger>
            <AccordionContent>Chip A18 Pro</AccordionContent>
          </AccordionItem>
        </Accordion>
      </MemoryRouter>
    );
    expect(screen.getByText("Đồng ý điều khoản")).toBeInTheDocument();
    expect(screen.getByText("Nhận thông báo")).toBeInTheDocument();
    expect(screen.getByText("256GB")).toBeDisabled();
    expect(screen.getByText("...")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Thông số chi tiết"));
    expect(screen.getByText("Chip A18 Pro")).toBeInTheDocument();
  });

  it("renders SpecTable, RatingStars, FilterChip, CopyableText, ConfirmDialog", () => {
    const onRemove = vi.fn();
    render(
      <div>
        <SpecTable rows={[{ label: "CPU", value: "M4 Max" }]} />
        <RatingStars rating={4.5} count={12} />
        <FilterChip label="Dưới 15tr" onRemove={onRemove} />
        <CopyableText text="ORD-2026-001" />
        <ConfirmDialog open={false} onOpenChange={() => {}} title="Xóa mục" />
      </div>
    );
    expect(screen.getByText("M4 Max")).toBeInTheDocument();
    expect(screen.getByText("(12)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Xóa bộ lọc Dưới 15tr/i }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(screen.getByText("ORD-2026-001")).toBeInTheDocument();
  });

  it("renders FlashSaleCountdown, OrderFulfillmentStepper, and DataTableToolbar", () => {
    const future = new Date(Date.now() + 3600000).toISOString();
    render(
      <div>
        <FlashSaleCountdown endTime={future} soldCount={15} totalStock={50} />
        <OrderFulfillmentStepper
          steps={[
            { key: "pending", label: "Đặt hàng" },
            { key: "shipping", label: "Đang giao" },
          ]}
          currentStep={0}
        />
        <DataTableToolbar
          filters={[{ key: "status", label: "Đã thanh toán", onRemove: () => {} }]}
          selectedCount={2}
        />
      </div>
    );
    expect(screen.getByText("Đã bán 15/50")).toBeInTheDocument();
    expect(screen.getByText("Đặt hàng")).toBeInTheDocument();
    expect(screen.getByText("Đã chọn 2 mục")).toBeInTheDocument();
  });

  it("renders AlertBanner with fallback error message and onRetry button", () => {
    const onRetry = vi.fn();
    render(<AlertBanner variant="error" message={true} onRetry={onRetry} />);
    expect(screen.getByText(/Đã xảy ra sự cố khi tải dữ liệu/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

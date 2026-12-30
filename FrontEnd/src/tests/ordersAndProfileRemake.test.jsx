import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DeliveryInfo from "../pages/OrderDetail/components/DeliveryInfo";
import PaymentSummary from "../pages/OrderDetail/components/PaymentSummary";
import OrderActions from "../pages/OrderDetail/components/OrderActions";
import ProfileInfoTab from "../pages/Profile/components/ProfileInfoTab";
import ProfileHeroCard from "../pages/Profile/components/ProfileHeroCard";
import { groupNotificationsByDate } from "../utils/notificationHelpers";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, opts) => {
      if (opts && typeof opts === "object" && opts.defaultValue) return opts.defaultValue;
      return key;
    },
    i18n: { language: "vi" },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

describe("Orders, Order Detail, Profile Info & Notifications Remake", () => {
  it("renders DeliveryInfo with GHN tracking code and track-order link", () => {
    render(
      <MemoryRouter>
        <DeliveryInfo
          order={{
            orderCode: "TT-2026-999",
            receiverName: "Nguyen Van A",
            receiverPhone: "0912345678",
            shippingAddress: "123 Le Loi, Q1, TP.HCM",
            shippingProvider: "GHN",
            trackingCode: "GHN888999",
            estimatedDeliveryAt: "2026-12-30T10:00:00.000Z",
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("GHN")).toBeInTheDocument();
    expect(screen.getByText("GHN888999")).toBeInTheDocument();
    const trackLink = screen.getByRole("link", { name: /orderDetail\.trackJourneyBtn/i });
    expect(trackLink).toHaveAttribute("href", "/track-order?code=TT-2026-999");
  });

  it("renders PaymentSummary with full breakdown including shipping, voucher & loyalty points", () => {
    render(
      <PaymentSummary
        order={{
          paymentMethod: "VNPAY",
          paymentStatus: "paid",
          shippingFee: 30000,
          discountAmount: 100000,
          pointsDiscount: 50000,
          totalPrice: 1880000,
          orderItems: [{ quantity: 1, price: 2000000 }],
        }}
      />,
    );

    expect(screen.getByText("orderDetail.subtotalItems")).toBeInTheDocument();
    expect(screen.getByText("orderDetail.shippingFee")).toBeInTheDocument();
    expect(screen.getByText("orderDetail.loyaltyDiscount")).toBeInTheDocument();
  });

  it("renders OrderActions with reorder button and warranty/support shortcuts", () => {
    const onReorder = vi.fn();
    render(
      <MemoryRouter>
        <OrderActions
          order={{ status: "completed", orderCode: "TT-2026-100" }}
          onReorder={onReorder}
        />
      </MemoryRouter>,
    );

    const reorderBtn = screen.getByRole("button", { name: /orderDetail\.reorderBtn/i });
    fireEvent.click(reorderBtn);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: /orderDetail\.warrantyShortcut/i })).toHaveAttribute(
      "href",
      "/warranty-lookup",
    );
    expect(screen.getByRole("link", { name: /orderDetail\.supportShortcut/i })).toHaveAttribute(
      "href",
      "/support-tickets",
    );
  });

  it("calculates ProfileInfoTab completeness percentage and validates Vietnam phone", () => {
    const handleSubmit = vi.fn((e) => e.preventDefault());
    render(
      <MemoryRouter>
        <ProfileInfoTab
          user={{ email: "user@tientech.vn", isVerified: true }}
          formData={{
            username: "Nguyen Van A",
            email: "user@tientech.vn",
            phone: "12345",
            address: "123 Le Loi",
            dob: "2000-01-01",
            gender: "male",
          }}
          isEditing={true}
          loading={false}
          emailNotif={true}
          handleChange={vi.fn()}
          handleSubmit={handleSubmit}
          handleCancel={vi.fn()}
          onStartEdit={vi.fn()}
          onToggleEmailNotif={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/80\s*%/)).toBeInTheDocument();
    expect(screen.getByText("profilePage.validation.phoneInvalid")).toBeInTheDocument();
    const saveBtn = screen.getByRole("button", { name: /profilePage\.saveChanges/i });
    expect(saveBtn).toBeDisabled();
  });

  it("renders ProfileHeroCard without a duplicate Change Password button (handled by AccountLayout tab)", () => {
    render(
      <MemoryRouter>
        <ProfileHeroCard
          user={{ username: "Nguyen Van A", email: "user@tientech.vn", rank: "Gold", points: 1200 }}
          formData={{ username: "Nguyen Van A", email: "user@tientech.vn", avatar: null }}
          isEditing={false}
          onToggleEdit={vi.fn()}
          onOpenAvatarModal={vi.fn()}
          onSwitchTab={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /profilePage\.editProfile/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /profilePage\.changePwdBtn/i })).not.toBeInTheDocument();
  });

  it("groups notifications by date buckets (today, yesterday, thisWeek, older)", () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const groups = groupNotificationsByDate([
      { id: 1, createdAt: now.toISOString() },
      { id: 2, createdAt: yesterday.toISOString() },
      { id: 3, createdAt: threeDaysAgo.toISOString() },
      { id: 4, createdAt: twoWeeksAgo.toISOString() },
    ]);

    const byKey = Object.fromEntries(groups.map((g) => [g.key, g.items]));
    expect(byKey.today).toHaveLength(1);
    expect(byKey.yesterday).toHaveLength(1);
    expect(byKey.thisWeek).toHaveLength(1);
    expect(byKey.older).toHaveLength(1);
  });
});

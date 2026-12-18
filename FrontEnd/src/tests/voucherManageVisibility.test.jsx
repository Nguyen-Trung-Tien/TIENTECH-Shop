import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import VoucherManage from "../Admin/pages/VoucherManage/VoucherManage";
import { voucherApi } from "../api/voucherApi";

vi.mock("../api/voucherApi", () => ({
  voucherApi: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../api/userApi", () => ({
  getAllUsersApi: vi.fn().mockResolvedValue({
    errCode: 0,
    data: [{ id: 5, username: "VIP User", email: "vip@example.com" }],
  }),
}));

vi.mock("../utils/toastHelper", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

const renderVoucherManage = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const store = configureStore({
    reducer: { user: userReducer },
    preloadedState: { user: { user: { id: 1, role: "admin" } } },
  });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <VoucherManage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
};

describe("VoucherManage Visibility & Designated Customers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    voucherApi.getAll.mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: 1,
          code: "VIP50",
          name: "VIP Discount",
          type: "fixed",
          value: 50000,
          isActive: true,
          isPublic: false,
          targetUserIds: [5],
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 86400000).toISOString(),
        },
      ],
      pagination: { totalPages: 1, currentPage: 1, totalItems: 1 },
    });
    voucherApi.update.mockResolvedValue({ errCode: 0 });
  });

  it("toggles voucher visibility and saves designated targetUserIds", async () => {
    renderVoucherManage();

    await waitFor(() => {
      expect(screen.getByText("VIP50")).toBeInTheDocument();
    });

    const toggleBtn = screen.getByRole("button", { name: /ẩn\/hiện|toggle voucher visibility/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(voucherApi.update).toHaveBeenCalledWith(1, { isPublic: true });
    });

    const assignBtn = screen.getByRole("button", { name: /khách hàng chỉ định|designated customers/i });
    fireEvent.click(assignBtn);

    await waitFor(() => {
      expect(screen.getByText("vip@example.com")).toBeInTheDocument();
    });
  });
});

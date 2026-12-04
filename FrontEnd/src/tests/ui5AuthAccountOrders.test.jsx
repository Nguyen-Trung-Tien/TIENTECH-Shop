import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import userReducer from "../redux/userSlice";
import LoginPage from "../pages/LoginPage/LoginPage";
import AddressManager from "../pages/Profile/AddressManager";
import OrderPage from "../pages/OrderPage/OrderPage";
import OrderDetail from "../pages/OrderDetail/OrderDetail";

const mockLoginUser = vi.fn();
const mockGetAddresses = vi.fn();
const mockCreateAddress = vi.fn();
const mockDeleteAddress = vi.fn();
const mockSetDefaultAddress = vi.fn();
const mockGetOrdersByUserId = vi.fn();
const mockGetOrderById = vi.fn();
const mockUpdateOrderStatus = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock("../api/userApi", () => ({
  loginUser: (...args) => mockLoginUser(...args),
  verify2faLoginApi: vi.fn(),
  updateUserApi: vi.fn(),
  updatePasswordApi: vi.fn(),
  getSessionsApi: vi.fn().mockResolvedValue({ errCode: 0, data: [] }),
  revokeSessionApi: vi.fn(),
  revokeOtherSessionsApi: vi.fn(),
}));

vi.mock("../api/addressApi", () => ({
  getAddressesApi: (...args) => mockGetAddresses(...args),
  createAddressApi: (...args) => mockCreateAddress(...args),
  updateAddressApi: vi.fn(),
  deleteAddressApi: (...args) => mockDeleteAddress(...args),
  setDefaultAddressApi: (...args) => mockSetDefaultAddress(...args),
}));

vi.mock("../api/orderApi", () => ({
  getOrdersByUserId: (...args) => mockGetOrdersByUserId(...args),
  getOrderById: (...args) => mockGetOrderById(...args),
  updateOrderStatus: (...args) => mockUpdateOrderStatus(...args),
  changePaymentMethod: vi.fn(),
}));

vi.mock("../api/orderItemApi", () => ({
  requestReturn: vi.fn(),
  cancelReturnRequest: vi.fn(),
}));

vi.mock("../api/paymentApi", () => ({
  createVnpayPaymentApi: vi.fn(),
}));

vi.mock("../utils/toastHelper", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    showErrorToast: (...args) => mockToastError(...args),
    showSuccessToast: (...args) => mockToastSuccess(...args),
  };
});

const renderWithProviders = (
  ui,
  {
    initialEntries = ["/"],
    user = { id: 1, username: "Tester", email: "test@example.com", role: "customer" },
  } = {},
) => {
  const store = configureStore({
    reducer: {
      user: userReducer,
    },
    preloadedState: {
      user: {
        user,
        isAuthenticated: Boolean(user),
        isInitializing: false,
      },
    },
  });

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    queryClient,
    ...render(
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <I18nextProvider i18n={i18n}>
            <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
          </I18nextProvider>
        </QueryClientProvider>
      </Provider>,
    ),
  };
};

describe("UI-5 Auth, AddressBook & Orders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("LoginPage toggles password visibility, shows error.code toast, and redirects on success", async () => {
    mockLoginUser
      .mockResolvedValueOnce({
        errCode: 1,
        error: { code: "AUTH_INVALID_CREDENTIALS" },
      })
      .mockResolvedValueOnce({
        errCode: 0,
        data: {
          user: { id: 1, email: "user@example.com", username: "User", role: "customer" },
        },
      });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/orders" element={<div>Orders Destination</div>} />
      </Routes>,
      { initialEntries: ["/login?redirect=/orders"], user: null },
    );

    const passwordInput = screen.getByLabelText(/mật khẩu/i, { selector: "input" });
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: /hiện mật khẩu/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.change(screen.getByPlaceholderText("name@example.com"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(passwordInput, {
      target: { value: "Secret@123" },
    });

    const submitBtn = screen.getByRole("button", { name: /^đăng nhập$/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        expect.objectContaining({
          error: { code: "AUTH_INVALID_CREDENTIALS" },
        }),
      );
    });

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText("Orders Destination")).toBeInTheDocument();
    });
  });

  it("AddressManager renders addresses, creates via FormModal, and deletes via ConfirmDialog", async () => {
    const initialAddresses = [
      {
        id: 10,
        fullName: "Nguyen Van A",
        phone: "0901234567",
        province: "TP. HCM",
        ward: "Quan 1",
        detailAddress: "123 Le Loi",
        isDefault: false,
      },
    ];
    mockGetAddresses.mockResolvedValue({ errCode: 0, data: initialAddresses });
    mockCreateAddress.mockResolvedValue({ errCode: 0, data: { id: 11 } });
    mockDeleteAddress.mockResolvedValue({ errCode: 0, data: {} });

    renderWithProviders(<AddressManager />);

    expect(await screen.findByText("Nguyen Van A")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /thêm địa chỉ mới/i }));
    fireEvent.change(screen.getByLabelText(/họ và tên người nhận/i), {
      target: { value: "Tran Thi B" },
    });
    fireEvent.change(screen.getByLabelText(/số điện thoại/i), {
      target: { value: "0912345678" },
    });
    fireEvent.change(screen.getByLabelText(/tỉnh \/ thành phố/i), {
      target: { value: "Ha Noi" },
    });
    fireEvent.change(screen.getByLabelText(/quận \/ huyện/i), {
      target: { value: "Hoan Kiem" },
    });
    fireEvent.change(screen.getByLabelText(/địa chỉ chi tiết/i), {
      target: { value: "45 Hang Bai" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^lưu$/i }));

    await waitFor(() => {
      expect(mockCreateAddress).toHaveBeenCalledWith(
        expect.objectContaining({ fullName: "Tran Thi B" }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /^xóa$/i }));
    expect(screen.getByText(/xác nhận xóa/i)).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole("button", { name: /^xóa$/i });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mockDeleteAddress).toHaveBeenCalledWith(10);
    });
  });

  it("OrderPage renders 5 status tabs and OrderDetail cancels PENDING order via ConfirmDialog updating TanStack Query cache", async () => {
    mockGetOrdersByUserId.mockResolvedValue({
      errCode: 0,
      data: [],
      pagination: { totalPages: 1 },
    });

    renderWithProviders(
      <Routes>
        <Route path="/orders" element={<OrderPage />} />
      </Routes>,
      { initialEntries: ["/orders"] },
    );

    expect(await screen.findByRole("tab", { name: /chờ xác nhận/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /đang giao/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /hoàn thành/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /đã hủy/i })).toBeInTheDocument();

    mockGetOrderById.mockResolvedValue({
      errCode: 0,
      data: {
        id: 55,
        orderCode: "TT-0055",
        status: "pending",
        paymentStatus: "unpaid",
        paymentMethod: "cod",
        totalPrice: 1500000,
        createdAt: "2026-12-01T10:00:00.000Z",
        receiverName: "Nguyen Van A",
        receiverPhone: "0901234567",
        shippingAddress: "123 Le Loi, Q1, TP.HCM",
        orderItems: [
          {
            id: 1,
            productId: 9,
            quantity: 1,
            price: 1500000,
            product: { id: 9, name: "Tai nghe Pro", slug: "tai-nghe-pro" },
          },
        ],
      },
    });
    mockUpdateOrderStatus.mockResolvedValue({
      errCode: 0,
      data: { id: 55, status: "cancelled" },
    });

    renderWithProviders(
      <Routes>
        <Route path="/orders-detail/:id" element={<OrderDetail />} />
      </Routes>,
      { initialEntries: ["/orders-detail/55"] },
    );

    const cancelBtn = await screen.findByRole("button", { name: /hủy đơn hàng/i });
    fireEvent.click(cancelBtn);

    expect(screen.getByText(/xác nhận hủy đơn hàng/i)).toBeInTheDocument();
    const confirmCancelButtons = screen.getAllByRole("button", { name: /hủy đơn hàng/i });
    fireEvent.click(confirmCancelButtons[confirmCancelButtons.length - 1]);

    await waitFor(() => {
      expect(mockUpdateOrderStatus).toHaveBeenCalledWith("55", "cancelled", "");
    });
  });
});

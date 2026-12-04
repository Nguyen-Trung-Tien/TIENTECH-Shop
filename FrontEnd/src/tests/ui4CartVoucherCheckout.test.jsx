import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import cartReducer, {
  openCartDrawer,
  closeCartDrawer,
  toggleCartDrawer,
} from "../redux/cartSlice";
import checkoutReducer from "../redux/checkoutSlice";
import userReducer from "../redux/userSlice";
import VoucherSelector from "../components/Cart/VoucherSelector";
import CheckoutPage from "../pages/CheckoutPage/CheckoutPage";
import { useCart } from "../hooks/useCart";
import * as cartApi from "../api/cartApi";
import * as voucherApi from "../api/voucherApi";
import * as orderApi from "../api/orderApi";
import * as addressApi from "../api/addressApi";

vi.mock("../utils/toastHelper", () => ({
  showErrorToast: vi.fn(),
  showSuccessToast: vi.fn(),
  showWarningToast: vi.fn(),
  showInfoToast: vi.fn(),
}));

vi.mock("../context/useSystemSettings", () => ({
  useSystemSettings: () => ({
    defaultShippingFee: 30000,
    freeshipMinOrder: 500000,
    isCodEnabled: true,
    isVnpayEnabled: true,
    isPaypalEnabled: false,
  }),
}));

const createTestStore = (preloadedState = {}) =>
  configureStore({
    reducer: {
      cart: cartReducer,
      checkout: checkoutReducer,
      user: userReducer,
    },
    preloadedState,
  });

const renderWithProviders = (ui, { store, initialEntries = ["/"] } = {}) => {
  const testStore = store || createTestStore();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return {
    store: testStore,
    ...render(
      <Provider store={testStore}>
        <QueryClientProvider client={queryClient}>
          <I18nextProvider i18n={i18n}>
            <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
          </I18nextProvider>
        </QueryClientProvider>
      </Provider>,
    ),
  };
};

describe("UI-4: Cart, Voucher & Checkout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    i18n.changeLanguage("vi");
  });

  it("toggles CartDrawer UI state in cartSlice", () => {
    const store = createTestStore();
    expect(store.getState().cart.isDrawerOpen).toBe(false);

    store.dispatch(openCartDrawer());
    expect(store.getState().cart.isDrawerOpen).toBe(true);

    store.dispatch(closeCartDrawer());
    expect(store.getState().cart.isDrawerOpen).toBe(false);

    store.dispatch(toggleCartDrawer());
    expect(store.getState().cart.isDrawerOpen).toBe(true);
  });

  it("performs optimistic quantity update and rolls back on INVENTORY_OUT_OF_STOCK", async () => {
    const updateSpy = vi
      .spyOn(cartApi, "updateCartItem")
      .mockRejectedValueOnce({
        response: { data: { error: { code: "INVENTORY_OUT_OF_STOCK" } } },
      });

    const store = createTestStore({
      user: { user: { id: 1, username: "Tester" }, isInitializing: false },
      cart: {
        cartItems: [
          {
            id: 101,
            productId: 10,
            quantity: 2,
            product: { id: 10, name: "Mouse", basePrice: 100000, stock: 5 },
          },
        ],
        appliedVoucher: null,
        isDrawerOpen: false,
      },
    });

    const TestProbe = () => {
      const { cartItems, handleUpdateQty } = useCart();
      return (
        <div>
          <span data-testid="qty">{cartItems[0]?.quantity}</span>
          <button type="button" onClick={() => handleUpdateQty(101, 3)}>
            inc
          </button>
        </div>
      );
    };

    renderWithProviders(<TestProbe />, { store });

    expect(screen.getByTestId("qty").textContent).toBe("2");
    fireEvent.click(screen.getByText("inc"));

    // Optimistic update immediately reflects 3
    expect(screen.getByTestId("qty").textContent).toBe("3");

    // Wait for debounce + rejected API -> rollback to 2
    await waitFor(
      () => {
        expect(updateSpy).toHaveBeenCalledWith(101, 3);
        expect(screen.getByTestId("qty").textContent).toBe("2");
      },
      { timeout: 1500 },
    );
  });

  it("checks voucher code via API and translates BE error codes through errors.json", async () => {
    vi.spyOn(voucherApi, "checkVoucherApi")
      .mockRejectedValueOnce({
        response: { data: { error: { code: "VOUCHER_MIN_ORDER_NOT_MET" } } },
      })
      .mockResolvedValueOnce({
        errCode: 0,
        data: { id: 1, code: "SALE50", discountAmount: 50000, type: "fixed", value: 50000 },
      });

    const onApply = vi.fn();
    const onRemove = vi.fn();

    renderWithProviders(
      <VoucherSelector
        subtotal={200000}
        appliedVoucher={null}
        onApply={onApply}
        onRemove={onRemove}
      />,
    );

    const input = screen.getByPlaceholderText(/Nhập mã giảm giá/i);
    fireEvent.change(input, { target: { value: "sale50" } });
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Đơn hàng chưa đạt giá trị tối thiểu",
      );
    });

    // Retry valid
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await waitFor(() => {
      expect(onApply).toHaveBeenCalledWith(
        expect.objectContaining({ code: "SALE50", discountAmount: 50000 }),
      );
    });
  });

  it("prevents double-submit on CheckoutPage and handles INVENTORY_OUT_OF_STOCK cleanly", async () => {
    vi.spyOn(addressApi, "getAddressesApi").mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: 1,
          fullName: "Nguyen Van A",
          phone: "0909123456",
          detailAddress: "123 Le Loi",
          ward: "Ben Nghe",
          province: "HCM",
          isDefault: true,
        },
      ],
    });

    let rejectOrder;
    const createOrderSpy = vi
      .spyOn(orderApi, "createOrder")
      .mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectOrder = reject;
          }),
      );

    const store = createTestStore({
      user: {
        user: { id: 1, username: "Nguyen Van A", phone: "0909123456", points: 0 },
        isInitializing: false,
      },
      cart: { cartItems: [], appliedVoucher: null, isDrawerOpen: false },
      checkout: {
        formData: {
          username: "Nguyen Van A",
          phone: "0909123456",
          address: "",
          email: "",
          note: "",
          paymentMethod: "COD",
        },
        selectedIds: [1],
        items: [
          {
            id: 1,
            productId: 10,
            quantity: 1,
            finalPrice: 600000,
            product: { id: 10, name: "Laptop Pro", basePrice: 600000, stock: 2 },
          },
        ],
        mode: "cart",
        pointsUsed: 0,
      },
    });

    renderWithProviders(<CheckoutPage />, { store, initialEntries: ["/checkout"] });

    // Wait for default address to load and populate form
    await waitFor(() => {
      expect(screen.getByText(/123 Le Loi/i)).toBeInTheDocument();
    });

    const placeOrderBtn = screen.getByRole("button", { name: /Đặt hàng ngay/i });

    // Rapid 3x click
    await act(async () => {
      fireEvent.click(placeOrderBtn);
      fireEvent.click(placeOrderBtn);
      fireEvent.click(placeOrderBtn);
    });

    await waitFor(() => {
      expect(createOrderSpy).toHaveBeenCalledTimes(1);
    });

    const [, config] = createOrderSpy.mock.calls[0];
    expect(config.headers["X-Idempotency-Key"]).toBeTruthy();

    // Simulate INVENTORY_OUT_OF_STOCK error from backend
    await act(async () => {
      rejectOrder({
        response: { data: { error: { code: "INVENTORY_OUT_OF_STOCK" } } },
      });
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Sản phẩm đã hết hàng hoặc vượt quá số lượng tồn kho/i),
      ).toBeInTheDocument();
    });
  });
});

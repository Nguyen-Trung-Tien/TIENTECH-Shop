import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Dashboard from "../Admin/pages/Dashboard/Dashboard";
import VoucherManage from "../Admin/pages/VoucherManage/VoucherManage";
import OrderFiltersBar from "../Admin/pages/OrderManage/components/OrderFiltersBar";
import ProductFilterBar from "../Admin/pages/ProductManage/components/ProductFilterBar";
import GenericAdminTable from "../Admin/components/GenericAdminTable";

vi.mock("../api/adminApi", () => ({
  getDashboard: vi.fn().mockResolvedValue({
    errCode: 0,
    data: {
      totalRevenue: 12500000,
      totalOrders: 42,
      pendingOrdersCount: 5,
      lowStockCount: 2,
      cancelRequestedCount: 1,
      returnRequestedCount: 0,
      revenueByWeek: [{ date: "01/12", revenue: 1500000 }],
      revenueByMonth: [{ date: "01/12", revenue: 1500000 }],
      revenueByYear: [{ date: "12/2026", revenue: 12500000 }],
      recentOrders: [
        {
          id: 101,
          orderCode: "ORD-101",
          receiverName: "Nguyen Van A",
          totalPrice: 2500000,
          status: "pending",
          createdAt: "2026-12-04T08:00:00.000Z",
        },
      ],
      lowStockProducts: [
        {
          id: 55,
          name: "iPhone 16 Pro Max",
          sku: "IP16PM-256",
          totalStock: 2,
        },
      ],
      change: { orders: 10, revenue: 15 },
    },
  }),
  getAIInsights: vi.fn().mockResolvedValue({ errCode: 0, data: null }),
  exportRevenue: vi.fn(),
}));

vi.mock("../api/voucherApi", () => ({
  voucherApi: {
    getAll: vi.fn().mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: 1,
          code: "SALE2026",
          name: "Tet Promo",
          type: "percentage",
          value: 15,
          usedCount: 10,
          maxUsage: 100,
          startDate: "2026-01-01T00:00:00.000Z",
          endDate: "2027-01-01T00:00:00.000Z",
          isActive: true,
        },
      ],
      pagination: { totalPages: 1 },
    }),
    create: vi.fn().mockResolvedValue({ errCode: 0 }),
    update: vi.fn().mockResolvedValue({ errCode: 0 }),
    delete: vi.fn().mockResolvedValue({ errCode: 0 }),
  },
}));

const renderWithProviders = (ui, role = "admin") => {
  const store = configureStore({
    reducer: {
      user: (state = { user: { id: 1, username: "admin", role } }) => state,
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
};

describe("UI-6 Admin Portal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Dashboard Bento KPIs, recent orders, and low-stock SKUs", async () => {
    renderWithProviders(<Dashboard />, "admin");

    await waitFor(() => {
      expect(screen.getByText("#ORD-101")).toBeInTheDocument();
      expect(screen.getByText("iPhone 16 Pro Max")).toBeInTheDocument();
    });

    expect(screen.getByText("IP16PM-256")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("enforces RoleGate on VoucherManage sensitive actions", async () => {
    const { unmount } = renderWithProviders(<VoucherManage />, "admin");
    await waitFor(() => {
      expect(screen.getByText("SALE2026")).toBeInTheDocument();
    });
    expect(screen.getAllByRole("button").length).toBeGreaterThan(2);
    unmount();

    renderWithProviders(<VoucherManage />, "customer");
    await waitFor(() => {
      expect(screen.getByText("SALE2026")).toBeInTheDocument();
    });
    expect(screen.queryByTitle("Edit")).not.toBeInTheDocument();
    expect(screen.queryByTitle("Delete")).not.toBeInTheDocument();
  });

  it("handles OrderFiltersBar date range changes", () => {
    const onDateChange = vi.fn();
    const onClearDateRange = vi.fn();
    renderWithProviders(
      <OrderFiltersBar
        activeTab="all"
        onTabChange={vi.fn()}
        startDate="2026-12-01"
        endDate="2026-12-04"
        onDateChange={onDateChange}
        onClearDateRange={onClearDateRange}
      />,
    );

    const dateInputs = document.querySelectorAll('input[type="date"]');
    expect(dateInputs.length).toBe(2);
    fireEvent.change(dateInputs[0], { target: { value: "2026-12-02" } });
    expect(onDateChange).toHaveBeenCalledWith("startDate", "2026-12-02");
  });

  it("handles ProductFilterBar status filter changes", () => {
    const onStatusChange = vi.fn();
    renderWithProviders(
      <ProductFilterBar
        searchTerm=""
        setSearchTerm={vi.fn()}
        filterCategories={[]}
        onToggleCategory={vi.fn()}
        filterBrands={[]}
        onToggleBrand={vi.fn()}
        statusFilter="all"
        onStatusChange={onStatusChange}
        categories={[]}
        brands={[]}
        attributes={[]}
        attrFilters={{}}
        onToggleAttrFilter={vi.fn()}
        flashSaleOnly={false}
        setFlashSaleOnly={vi.fn()}
        clearFilters={vi.fn()}
        fetchProducts={vi.fn()}
        loadingTable={false}
        getAttrIcon={() => null}
      />,
    );

    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "inactive" } });
    expect(onStatusChange).toHaveBeenCalledWith("inactive");
  });

  it("GenericAdminTable renders refresh button and error retry state", () => {
    const onRefresh = vi.fn();
    const onRetry = vi.fn();
    renderWithProviders(
      <GenericAdminTable
        title="Test Entity"
        columns={[{ header: "Name", accessor: "name" }]}
        data={[]}
        loading={false}
        isError={true}
        errorMessage="Load failed"
        onRetry={onRetry}
        onRefresh={onRefresh}
      />,
    );

    const refreshBtn = screen.getByRole("button", { name: /Làm mới|Refresh/i });
    fireEvent.click(refreshBtn);
    expect(onRefresh).toHaveBeenCalledTimes(1);

    expect(screen.getByText("Load failed")).toBeInTheDocument();
  });
});

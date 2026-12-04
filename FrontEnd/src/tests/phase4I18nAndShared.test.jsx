import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import i18n, { setAppLanguage } from "../i18n";
import {
  DataTable,
  FormModal,
  ConfirmDialog,
  RoleGate,
  CurrencyDisplay,
  LanguageSwitcher,
} from "../components/shared";
import { DialogProvider } from "../context/DialogContext";
import { useConfirm } from "../hooks/useConfirm";
import { extractErrorMessage } from "../utils/toastHelper";
import { formatCurrency } from "../utils/format";

const makeTestStore = (user = null) =>
  configureStore({
    reducer: { user: userReducer },
    preloadedState: {
      user: { user, isInitializing: false },
    },
  });

describe("Phase 4 - Shared Components, Formatting & i18n", () => {
  beforeEach(async () => {
    await setAppLanguage("vi");
  });

  it("DataTable renders loading, empty, error with retry, and data rows", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <DataTable
        columns={[{ header: "Tên", accessor: "name" }]}
        data={[]}
        isLoading={true}
      />,
    );
    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);

    rerender(
      <DataTable
        columns={[{ header: "Tên", accessor: "name" }]}
        data={[]}
        isLoading={false}
        emptyTitle="Trống"
      />,
    );
    expect(screen.getByText("Trống")).toBeInTheDocument();

    rerender(
      <DataTable
        columns={[{ header: "Tên", accessor: "name" }]}
        data={[]}
        isError={true}
        errorMessage="Lỗi tải"
        onRetry={onRetry}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <DataTable
        columns={[{ header: "Tên", accessor: "name" }]}
        data={[{ id: 1, name: "MacBook Pro" }]}
      />,
    );
    expect(screen.getByText("MacBook Pro")).toBeInTheDocument();
  });

  it("FormModal locks submit button when isSubmitting is true", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(
      <FormModal
        isOpen={true}
        onClose={() => {}}
        title="Biểu mẫu"
        onSubmit={onSubmit}
        isSubmitting={true}
        submitLabel="Lưu ngay"
      >
        <input aria-label="field" />
      </FormModal>,
    );
    const buttons = screen.getAllByRole("button");
    const submitBtn = buttons.find((b) => b.getAttribute("type") === "submit");
    expect(submitBtn).toBeDisabled();
  });

  it("useConfirm resolves true on confirm and false on cancel", async () => {
    const results = [];
    const TestConfirmConsumer = () => {
      const { confirm } = useConfirm();
      return (
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({ message: "Xóa mục này?" });
            results.push(ok);
          }}
        >
          Trigger
        </button>
      );
    };

    render(
      <DialogProvider>
        <TestConfirmConsumer />
      </DialogProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(await screen.findByText("Xóa mục này?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));

    await waitFor(() => expect(results).toEqual([true]));
  });

  it("ConfirmDialog renders declaratively", () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={() => {}}
        onConfirm={() => {}}
        title="Xóa đơn"
        message="Bạn chắc chắn?"
      />,
    );
    expect(screen.getByText("Xóa đơn")).toBeInTheDocument();
    expect(screen.getByText("Bạn chắc chắn?")).toBeInTheDocument();
  });

  it("RoleGate enforces allowedRoles", () => {
    const adminStore = makeTestStore({ id: 1, role: "admin" });
    const userStore = makeTestStore({ id: 2, role: "user" });

    const { rerender } = render(
      <Provider store={adminStore}>
        <RoleGate allowedRoles={["admin", "root"]} fallback={<span>Denied</span>}>
          <span>Secret Panel</span>
        </RoleGate>
      </Provider>,
    );
    expect(screen.getByText("Secret Panel")).toBeInTheDocument();

    rerender(
      <Provider store={userStore}>
        <RoleGate allowedRoles={["admin", "root"]} fallback={<span>Denied</span>}>
          <span>Secret Panel</span>
        </RoleGate>
      </Provider>,
    );
    expect(screen.getByText("Denied")).toBeInTheDocument();
  });

  it("switches vi <-> en dynamically for CurrencyDisplay, LanguageSwitcher, and Backend error codes", async () => {
    const errObj = {
      response: {
        status: 409,
        data: { success: false, error: { code: "INVENTORY_OUT_OF_STOCK" } },
      },
    };

    expect(formatCurrency(15990000, "vi")).toBe("15.990.000 ₫");
    expect(extractErrorMessage(errObj)).toBe(i18n.t("errors:INVENTORY_OUT_OF_STOCK"));

    render(
      <MemoryRouter>
        <div>
          <LanguageSwitcher />
          <CurrencyDisplay amount={15990000} />
        </div>
      </MemoryRouter>,
    );

    expect(screen.getByText("15.990.000 ₫")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    await waitFor(() => {
      expect(screen.getByText("15,990,000 VND")).toBeInTheDocument();
    });
    expect(extractErrorMessage(errObj)).toBe(
      "Product is out of stock or exceeds available inventory.",
    );
  });
});

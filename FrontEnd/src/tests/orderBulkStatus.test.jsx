import React from "react";
import { describe, test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import OrderBulkActionsBar from "../Admin/pages/OrderManage/components/OrderBulkActionsBar";
import OrderBulkStatusModal from "../Admin/pages/OrderManage/components/OrderBulkStatusModal";

const renderWithI18n = (ui) =>
  render(<I18nextProvider i18n={i18n}>{ui}</I18nextProvider>);

describe("OrderBulkActionsBar", () => {
  test("renders nothing when selectedCount is 0", () => {
    const { container } = renderWithI18n(
      <OrderBulkActionsBar
        selectedCount={0}
        onOpenBulkModal={vi.fn()}
        onClearSelection={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  test("renders count and triggers callbacks when selectedCount > 0", () => {
    const onOpenBulkModal = vi.fn();
    const onClearSelection = vi.fn();

    renderWithI18n(
      <OrderBulkActionsBar
        selectedCount={3}
        onOpenBulkModal={onOpenBulkModal}
        onClearSelection={onClearSelection}
      />,
    );

    expect(screen.getByText("3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /cập nhật trạng thái|update status/i }));
    expect(onOpenBulkModal).toHaveBeenCalledTimes(1);
  });
});

describe("OrderBulkStatusModal", () => {
  const sampleOrders = [
    { id: 1, orderCode: "ORD001", status: "pending" },
    { id: 2, orderCode: "ORD002", status: "completed" },
  ];

  test("shows valid vs skipped preview counts and requires reason when cancelled", () => {
    const Wrapper = () => {
      const [modal, setModal] = React.useState({
        show: true,
        selectedStatus: "",
        reason: "",
        result: null,
      });
      return (
        <OrderBulkStatusModal
          bulkStatusModal={modal}
          setBulkStatusModal={setModal}
          selectedOrders={sampleOrders}
          isUpdating={false}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      );
    };

    renderWithI18n(<Wrapper />);

    // Select confirmed -> 1 valid (pending), 1 skipped (completed)
    fireEvent.click(screen.getByRole("button", { name: /đã xác nhận|confirmed/i }));
    expect(screen.getByText(/1.*hợp lệ|1.*eligible/i)).toBeTruthy();
    expect(screen.getByText(/1.*bỏ qua|1.*skipped/i)).toBeTruthy();

    const confirmBtn = screen.getByRole("button", { name: /\(1\)/ });
    expect(confirmBtn.disabled).toBe(false);

    // Switch to cancelled -> requires reason, button disabled until filled
    fireEvent.click(screen.getByRole("button", { name: /đã hủy|cancelled/i }));
    expect(screen.getByRole("button", { name: /\(1\)/ }).disabled).toBe(true);

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "Hết hàng trong kho" } });
    expect(screen.getByRole("button", { name: /\(1\)/ }).disabled).toBe(false);
  });
});

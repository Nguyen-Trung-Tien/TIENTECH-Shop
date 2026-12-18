import "../i18n";
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Plus } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Button } from "../components/ui/Button";
import DataTable from "../components/shared/DataTable";
import GenericAdminTable from "../Admin/components/GenericAdminTable";
import { DialogProvider } from "../context/DialogContext";
import LiveChatConsole from "../Admin/pages/LiveChat/LiveChatConsole";
import * as liveChatApi from "../features/live-chat/liveChatApi";

vi.mock("../features/live-chat/liveChatApi", () => ({
  listLiveChatSessionsApi: vi.fn(),
  assignLiveChatSessionApi: vi.fn(),
  getLiveChatMessagesApi: vi.fn(),
  sendLiveChatMessageApi: vi.fn(),
  closeLiveChatSessionApi: vi.fn(),
  deleteLiveChatSessionApi: vi.fn(),
  bulkDeleteLiveChatSessionsApi: vi.fn(),
}));

vi.mock("../utils/socket", () => ({
  getSocket: () => null,
}));

vi.mock("../utils/toastHelper", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

describe("Mobile Responsive & Icon Standardization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    liveChatApi.listLiveChatSessionsApi.mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          customerName: "Nguyễn Văn A",
          status: "active_agent",
          lastMessageAt: new Date().toISOString(),
        },
      ],
      pagination: { totalItems: 1, totalPages: 1, currentPage: 1 },
    });
    liveChatApi.getLiveChatMessagesApi.mockResolvedValue({
      errCode: 0,
      data: { messages: [] },
    });
  });

  it("normalizes icon size on Button when JSX icon has no explicit size", () => {
    const { container } = render(
      <Button size="sm" icon={<Plus data-testid="btn-icon" />}>
        Thêm
      </Button>
    );
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg.getAttribute("class")).toContain("size-3.5");
  });

  it("renders DataTable mobile card list on < 640px and desktop table on >= 640px", () => {
    const columns = [
      { key: "name", header: "Tên", accessor: "name" },
      { key: "status", header: "Trạng thái", accessor: "status" },
    ];
    const data = [{ id: 1, name: "Laptop Pro", status: "Hoạt động" }];

    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes("639px"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const { unmount } = render(<DataTable columns={columns} data={data} />);
    expect(screen.getByTestId("datatable-mobile-cards")).toBeInTheDocument();
    expect(screen.getByText("Laptop Pro")).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    unmount();
    window.matchMedia = origMatchMedia;

    render(<DataTable columns={columns} data={data} />);
    expect(screen.queryByTestId("datatable-mobile-cards")).not.toBeInTheDocument();
    expect(screen.getByRole("region")).toBeInTheDocument();
  });

  it("keeps DataTable in table mode when mobileView='table'", () => {
    const columns = [{ key: "name", header: "Tên", accessor: "name" }];
    const data = [{ id: 1, name: "Item 1" }];

    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes("639px"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    render(<DataTable columns={columns} data={data} mobileView="table" />);

    expect(screen.queryByTestId("datatable-mobile-cards")).not.toBeInTheDocument();
    expect(screen.getByRole("region")).toBeInTheDocument();
    window.matchMedia = origMatchMedia;
  });

  it("renders mobile-friendly 40px touch targets on GenericAdminTable actions", () => {
    const columns = [{ key: "name", header: "Danh mục", accessor: "name" }];
    const data = [{ id: 1, name: "Phụ kiện" }];

    render(
      <GenericAdminTable
        title="Danh mục"
        columns={columns}
        data={data}
        onEditClick={vi.fn()}
        onDeleteClick={vi.fn()}
      />
    );

    const editBtns = screen.getAllByRole("button", { name: /actions\.edit|sửa|edit/i });
    expect(editBtns[0].className).toContain("size-10");
  });

  it("toggles mobile master-detail back button in LiveChatConsole", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <MotionConfig reducedMotion="user">
          <DialogProvider>
            <LiveChatConsole />
          </DialogProvider>
        </MotionConfig>
      </QueryClientProvider>
    );

    const sessionCard = await screen.findByText("Nguyễn Văn A");
    fireEvent.click(sessionCard);

    const backBtn = await screen.findByRole("button", {
      name: /Quay lại danh sách phiên chat/i,
    });
    expect(backBtn).toBeInTheDocument();
    expect(backBtn.className).toContain("lg:hidden");

    fireEvent.click(backBtn);
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Quay lại danh sách phiên chat/i })
      ).not.toBeInTheDocument();
    });
  });
});

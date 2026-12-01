import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MotionConfig } from "framer-motion";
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

describe("LiveChatConsole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    liveChatApi.listLiveChatSessionsApi.mockResolvedValue({
      errCode: 0,
      data: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          customerName: "Nguyễn Văn A",
          status: "closed",
          lastMessageAt: new Date().toISOString(),
        },
        {
          id: "22222222-2222-4222-8222-222222222222",
          customerName: "Trần Thị B",
          status: "waiting_agent",
          lastMessageAt: new Date().toISOString(),
        },
      ],
      pagination: { totalItems: 2, totalPages: 1, currentPage: 1 },
    });
    liveChatApi.getLiveChatMessagesApi.mockResolvedValue({
      errCode: 0,
      data: { messages: [] },
    });
    liveChatApi.deleteLiveChatSessionApi.mockResolvedValue({
      errCode: 0,
      errMessage: "Đã xóa phiên chat thành công.",
    });
    liveChatApi.bulkDeleteLiveChatSessionsApi.mockResolvedValue({
      errCode: 0,
      errMessage: "Đã xóa 2 phiên chat.",
    });
    liveChatApi.closeLiveChatSessionApi.mockResolvedValue({
      errCode: 0,
      errMessage: "Đã đóng phiên chat.",
    });
  });

  it("hides close button when selected session is already closed", async () => {
    render(
      <MotionConfig reducedMotion="user">
        <DialogProvider>
          <LiveChatConsole />
        </DialogProvider>
      </MotionConfig>
    );

    const closedCard = await screen.findByText("Nguyễn Văn A");
    fireEvent.click(closedCard);

    await waitFor(() => {
      expect(screen.getByText(/Phiên: 11111111/)).toBeInTheDocument();
    });

    expect(screen.queryByRole("button", { name: /Đóng phiên/i })).not.toBeInTheDocument();

    const openCard = screen.getByText("Trần Thị B");
    fireEvent.click(openCard);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Đóng phiên/i })).toBeInTheDocument();
    });
  });

  it("calls deleteLiveChatSessionApi after confirming delete modal", async () => {
    render(
      <MotionConfig reducedMotion="user">
        <DialogProvider>
          <LiveChatConsole />
        </DialogProvider>
      </MotionConfig>
    );

    const deleteButtons = await screen.findAllByTitle("Xóa phiên chat");
    fireEvent.click(deleteButtons[0]);

    const confirmBtn = await screen.findByRole("button", { name: /^Xóa phiên$/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(liveChatApi.deleteLiveChatSessionApi).toHaveBeenCalledWith(
        "11111111-1111-4111-8111-111111111111"
      );
    });
  });

  it("hides close button immediately after admin closes an open session", async () => {
    render(
      <MotionConfig reducedMotion="user">
        <DialogProvider>
          <LiveChatConsole />
        </DialogProvider>
      </MotionConfig>
    );

    const openCard = await screen.findByText("Trần Thị B");
    fireEvent.click(openCard);

    const closeBtn = await screen.findByRole("button", { name: /Đóng phiên/i });
    liveChatApi.listLiveChatSessionsApi.mockResolvedValueOnce({
      errCode: 0,
      data: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          customerName: "Nguyễn Văn A",
          status: "closed",
          lastMessageAt: new Date().toISOString(),
        },
        {
          id: "22222222-2222-4222-8222-222222222222",
          customerName: "Trần Thị B",
          status: "closed",
          lastMessageAt: new Date().toISOString(),
        },
      ],
      pagination: { totalItems: 2, totalPages: 1, currentPage: 1 },
    });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(liveChatApi.closeLiveChatSessionApi).toHaveBeenCalledWith(
        "22222222-2222-4222-8222-222222222222"
      );
      expect(screen.queryByRole("button", { name: /Đóng phiên/i })).not.toBeInTheDocument();
    });
  });

  it("calls deleteLiveChatSessionApi from header delete button and bulkDeleteLiveChatSessionsApi from bulk delete", async () => {
    render(
      <DialogProvider>
        <LiveChatConsole />
      </DialogProvider>
    );

    const openCard = await screen.findByText("Trần Thị B");
    fireEvent.click(openCard);

    const headerDeleteBtn = await screen.findByRole("button", { name: /^Xóa$/i });
    fireEvent.click(headerDeleteBtn);

    const confirmBtn = await screen.findByRole("button", { name: /^Xóa phiên$/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(liveChatApi.deleteLiveChatSessionApi).toHaveBeenCalledWith(
        "22222222-2222-4222-8222-222222222222"
      );
    });

    const selectAllBtn = screen.getByRole("button", { name: /Chọn tất cả/i });
    fireEvent.click(selectAllBtn);

    const bulkDeleteBtn = await screen.findByRole("button", { name: /Xóa đã chọn \(2\)/i });
    fireEvent.click(bulkDeleteBtn);

    const confirmBulkBtn = await screen.findByRole("button", { name: /^Xóa 2 phiên$/i });
    fireEvent.click(confirmBulkBtn);

    await waitFor(() => {
      expect(liveChatApi.bulkDeleteLiveChatSessionsApi).toHaveBeenCalledWith([
        "11111111-1111-4111-8111-111111111111",
        "22222222-2222-4222-8222-222222222222",
      ]);
    });
  });
});

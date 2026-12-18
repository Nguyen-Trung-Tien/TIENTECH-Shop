import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { queryKeys } from "../features/shared/queries/queryKeys";
import AIInsightsWidget from "../Admin/components/AIInsightsWidget/AIInsightsWidget";
import UserAuditLogsModal from "../Admin/pages/UserManage/components/UserAuditLogsModal";
import * as adminApi from "../api/adminApi";
import { userApi } from "../api/userApi";

vi.mock("../api/adminApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getAIInsights: vi.fn(),
    getRevenueForecastApi: vi.fn(),
  };
});

vi.mock("../api/userApi", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    userApi: {
      ...actual.userApi,
      getAuditLogs: vi.fn(),
    },
  };
});

const renderWithProviders = (ui) => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MotionConfig reducedMotion="user">
        <MemoryRouter>{ui}</MemoryRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
};

describe("Phase 3 Unification: QueryKey Factory & Migrated Widgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("produces deterministic keys from centralized queryKeys factory", () => {
    expect(queryKeys.admin.dashboard("30d")).toEqual(["admin", "dashboard", "30d"]);
    expect(queryKeys.admin.aiInsights()).toEqual(["admin", "ai-insights"]);
    expect(queryKeys.admin.revenueForecast()).toEqual(["admin", "revenue-forecast"]);
    expect(queryKeys.admin.userAuditLogs(42, 2, 6)).toEqual([
      "admin",
      "users",
      "audit-logs",
      42,
      2,
      6,
    ]);
    expect(queryKeys.catalog.compare([9, 3, 1])).toEqual([
      "compare",
      "products",
      "1,3,9",
    ]);
    expect(queryKeys.liveChat.sessions("waiting_agent", 1)).toEqual([
      "live-chat",
      "sessions",
      "waiting_agent",
      1,
    ]);
  });

  it("AIInsightsWidget fetches via TanStack Query, shows ErrorState with Retry, and recovers", async () => {
    adminApi.getAIInsights
      .mockRejectedValueOnce(new Error("AI timeout"))
      .mockResolvedValueOnce({
        errCode: 0,
        data: {
          promotionSuggestions: ["Giảm 10% Laptop Gaming"],
          restockSuggestions: ["Nhập thêm MacBook Pro M4"],
          strategicAdvice: "Tập trung chiến dịch cuối tuần",
        },
      });

    renderWithProviders(<AIInsightsWidget />);

    const toggleBtn = screen.getByRole("button", { name: /AI Business Consultant/i });
    fireEvent.click(toggleBtn);

    const retryBtn = await screen.findByRole("button", { name: /Thử lại|Retry/i });
    expect(retryBtn).toBeInTheDocument();

    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText("Giảm 10% Laptop Gaming")).toBeInTheDocument();
      expect(screen.getByText("Tập trung chiến dịch cuối tuần")).toBeInTheDocument();
    });
  });

  it("UserAuditLogsModal renders audit logs via TanStack Query and shows EmptyState when empty", async () => {
    userApi.getAuditLogs.mockResolvedValueOnce({
      errCode: 0,
      data: [],
      pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
    });

    renderWithProviders(
      <UserAuditLogsModal
        isOpen={true}
        onClose={vi.fn()}
        selectedUserForAudit={{ id: 7, username: "nguyenvana" }}
      />
    );

    await waitFor(() => {
      expect(userApi.getAuditLogs).toHaveBeenCalledWith({
        page: 1,
        limit: 6,
        targetUserId: 7,
      });
    });

    expect(
      await screen.findByText(/Chưa có bản ghi nhật ký nào|No audit records found/i)
    ).toBeInTheDocument();
  });
});

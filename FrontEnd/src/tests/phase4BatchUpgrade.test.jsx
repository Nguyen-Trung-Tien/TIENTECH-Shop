import React from "react";
import "../i18n";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ServerErrorPage from "../pages/ServerError/ServerErrorPage";
import ErrorBoundary from "../components/shared/ErrorBoundary";
import { extractAiErrorCode } from "../features/ai/queries";

describe("Phase 4 Batch 1-4: Error Pages & AI Error Normalization", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders ServerErrorPage with 500 badge and triggers onRetry", () => {
    const onRetry = vi.fn();
    render(
      <MemoryRouter>
        <ServerErrorPage onRetry={onRetry} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/500/i)).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /thử lại|try again/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("ErrorBoundary catches render error and displays ServerErrorPage", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const BrokenComponent = () => {
      throw new Error("Simulated crash");
    };
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <ErrorBoundary>
            <BrokenComponent />
          </ErrorBoundary>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/500/i)).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it("extractAiErrorCode normalizes 429 quota, timeout, and 503 service unavailable", () => {
    expect(extractAiErrorCode({ response: { status: 429 } })).toBe("AI_QUOTA_EXCEEDED");
    expect(
      extractAiErrorCode({ response: { data: { error: { code: "AI_QUOTA_EXCEEDED" } } } }),
    ).toBe("AI_QUOTA_EXCEEDED");
    expect(extractAiErrorCode({ code: "ECONNABORTED" })).toBe("AI_TIMEOUT");
    expect(extractAiErrorCode({ response: { status: 503 } })).toBe("AI_SERVICE_UNAVAILABLE");
    expect(extractAiErrorCode(new Error("Other"))).toBe("DEFAULT");
  });
});

import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import LoginPage from "../pages/LoginPage/LoginPage";
import * as userApi from "../api/userApi";
import * as contactApi from "../api/contactApi";

vi.mock("../api/userApi", () => ({
  loginUser: vi.fn(),
  verify2faLoginApi: vi.fn(),
  resendVerificationApi: vi.fn(),
  forgotPasswordApi: vi.fn(),
  verifyResetTokenApi: vi.fn(),
  resetPasswordApi: vi.fn(),
}));

vi.mock("../api/contactApi", () => ({
  submitContactApi: vi.fn(),
  getAccountSupportStatusApi: vi.fn().mockResolvedValue({
    errCode: 0,
    data: { pending: false },
  }),
}));

vi.mock("../utils/toastHelper", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showWarningToast: vi.fn(),
}));

const renderLogin = (initialEntry = "/login") => {
  const store = configureStore({
    reducer: { user: userReducer },
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <LoginPage />
      </MemoryRouter>
    </Provider>,
  );
};

describe("Account Lock & Activation Support on LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows locked banner when redirected with ?reason=locked and submits appeal via AccountSupportModal", async () => {
    contactApi.submitContactApi.mockResolvedValue({
      errCode: 0,
      data: { ticketCode: "TK999" },
    });

    renderLogin("/login?reason=locked");

    expect(screen.getByRole("alert")).toBeInTheDocument();

    const reportBtn = screen.getAllByRole("button", {
      name: /báo cáo|yêu cầu admin|report/i,
    })[0];
    fireEvent.click(reportBtn);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    fireEvent.change(within(dialog).getByPlaceholderText(/nhập họ tên|full name/i), {
      target: { value: "Nguyen Van A" },
    });
    fireEvent.change(within(dialog).getByPlaceholderText("name@example.com"), {
      target: { value: "locked@example.com" },
    });
    fireEvent.change(within(dialog).getByPlaceholderText(/mô tả lý do|describe why/i), {
      target: { value: "Tài khoản của tôi bị khóa nhầm, nhờ admin kiểm tra." },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /gửi yêu cầu|send request/i }));

    await waitFor(() => {
      expect(contactApi.submitContactApi).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: "mokhoataikhoan",
          name: "Nguyen Van A",
          email: "locked@example.com",
        }),
      );
    });
  });

  it("shows resend activation action when login fails with ACCOUNT_NOT_ACTIVATED", async () => {
    userApi.loginUser.mockResolvedValue({
      errCode: 3,
      errorCode: "ACCOUNT_NOT_ACTIVATED",
    });
    userApi.resendVerificationApi.mockResolvedValue({ errCode: 0 });

    renderLogin("/login");

    fireEvent.change(screen.getByPlaceholderText("name@example.com"), {
      target: { value: "pending@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText(/nhập mật khẩu|enter your password/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^(đăng nhập|sign in)$/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    const resendBtn = screen.getByRole("button", { name: /gửi lại email kích hoạt|resend activation/i });
    fireEvent.click(resendBtn);

    await waitFor(() => {
      expect(userApi.resendVerificationApi).toHaveBeenCalledWith("pending@example.com");
    });
  });

  it("shows already-pending state when backend returns ACCOUNT_SUPPORT_ALREADY_PENDING", async () => {
    contactApi.submitContactApi.mockResolvedValue({
      errCode: 409,
      errorCode: "ACCOUNT_SUPPORT_ALREADY_PENDING",
      details: [{ ticketCode: "TK777" }],
    });

    renderLogin("/login?reason=locked");

    const reportBtn = screen.getAllByRole("button", {
      name: /báo cáo|yêu cầu admin|report/i,
    })[0];
    fireEvent.click(reportBtn);

    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByPlaceholderText(/nhập họ tên|full name/i), {
      target: { value: "Nguyen Van A" },
    });
    fireEvent.change(within(dialog).getByPlaceholderText("name@example.com"), {
      target: { value: "locked@example.com" },
    });
    fireEvent.change(within(dialog).getByPlaceholderText(/mô tả lý do|describe why/i), {
      target: { value: "Tài khoản của tôi bị khóa, nhờ admin kiểm tra." },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /gửi yêu cầu|send request/i }));

    await waitFor(() => {
      expect(within(dialog).getByText(/TK777/)).toBeInTheDocument();
    });
  });

  it("immediately switches modal to pending popup when defaultEmail already has an open ticket", async () => {
    contactApi.getAccountSupportStatusApi.mockResolvedValue({
      errCode: 0,
      data: { pending: true, ticketCode: "TK888", status: "open" },
    });

    renderLogin("/login?reason=locked");

    fireEvent.change(screen.getByPlaceholderText("name@example.com"), {
      target: { value: "locked@example.com" },
    });

    const reportBtn = screen.getAllByRole("button", {
      name: /báo cáo|yêu cầu admin|report/i,
    })[0];
    fireEvent.click(reportBtn);

    const dialog = screen.getByRole("dialog");
    await waitFor(() => {
      expect(contactApi.getAccountSupportStatusApi).toHaveBeenCalledWith("locked@example.com");
      expect(within(dialog).getByText(/TK888/)).toBeInTheDocument();
    });
  });
});

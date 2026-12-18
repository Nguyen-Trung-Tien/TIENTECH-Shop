import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "../redux/userSlice";
import LoginPage from "../pages/LoginPage/LoginPage";
import PublicRoute from "../routes/PublicRoute";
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
        <Routes>
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
          <Route path="/admin/dashboard" element={<div>Admin Dashboard Page</div>} />
          <Route path="/" element={<div>Storefront Home</div>} />
        </Routes>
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
      expect(within(dialog).getByText(/đã tiếp nhận yêu cầu trước đó|request already received/i)).toBeInTheDocument();
      expect(contactApi.getAccountSupportStatusApi).not.toHaveBeenCalled();
    });
  });

  it("redirects admin accounts to /admin/dashboard when logging in on LoginPage", async () => {
    userApi.loginUser.mockResolvedValue({
      errCode: 0,
      data: {
        user: {
          id: 1,
          email: "admin@tientech.vn",
          username: "Admin",
          role: "admin",
        },
      },
    });

    renderLogin("/login?redirect=/products");

    fireEvent.change(screen.getByPlaceholderText("name@example.com"), {
      target: { value: "admin@tientech.vn" },
    });
    fireEvent.change(screen.getByPlaceholderText(/nhập mật khẩu|enter your password/i), {
      target: { value: "AdminPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^(đăng nhập|sign in)$/i }));

    await waitFor(() => {
      expect(screen.getByText("Admin Dashboard Page")).toBeInTheDocument();
    });
  });
});

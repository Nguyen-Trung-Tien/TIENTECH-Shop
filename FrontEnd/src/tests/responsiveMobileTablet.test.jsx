import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import AdminPageShell from "../Admin/components/AdminPageShell";
import AccountLayout from "../components/LayoutComponent/AccountLayout";
import Modal from "../components/ui/Modal";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, opts) => (opts?.defaultValue ? opts.defaultValue : key),
    i18n: { language: "vi" },
  }),
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

const createMockStore = () =>
  configureStore({
    reducer: {
      user: () => ({
        user: { username: "Tester", email: "tester@tientech.vn", rank: "Gold" },
      }),
    },
  });

describe("Responsive Mobile & Tablet Layout Guarantees", () => {
  it("enforces min-w-0 and overflow-x-clip on AdminPageShell", () => {
    const { container } = render(
      <AdminPageShell title="Inventory" subtitle="Manage stock">
        <div>Table content</div>
      </AdminPageShell>,
    );

    const rootEl = container.firstChild;
    expect(rootEl.className).toContain("min-w-0");
    expect(rootEl.className).toContain("overflow-x-clip");
    expect(screen.getByText("Inventory")).toBeInTheDocument();
  });

  it("renders AccountLayout with touch-pan-x horizontal mobile/tablet nav pills", () => {
    const store = createMockStore();
    const { container } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/profile?tab=info"]}>
          <AccountLayout title="Profile" subtitle="Account settings">
            <div>Profile body</div>
          </AccountLayout>
        </MemoryRouter>
      </Provider>,
    );

    const mobileNav = container.querySelector("nav.touch-pan-x");
    expect(mobileNav).toBeTruthy();
    expect(mobileNav.className).toContain("overflow-x-auto");
  });

  it("enforces max-h-[90dvh] and overscroll-contain on Modal", () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Responsive Dialog">
        <p>Scrollable dialog body</p>
      </Modal>,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[90dvh]");
    expect(dialog.className).toContain("overscroll-contain");
  });
});

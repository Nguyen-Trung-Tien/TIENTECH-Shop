import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./context/ThemeContext";
import { DialogProvider } from "./context/DialogContext";
import { SystemSettingsProvider } from "./context/SystemSettingsContext";
import App from "./App";
import "./i18n";
import "./tailwind.css";
import { store, persistor } from "./redux/store";
import { appConfig } from "./config/runtimeConfig";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const initialOptions = {
  "client-id": appConfig.paypalClientId,
  currency: appConfig.paypalCurrency,
  intent: "capture",
  deferLoading: true,
};

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <PersistGate loading={null} persistor={persistor}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ThemeProvider>
            <DialogProvider>
              <SystemSettingsProvider>
                <PayPalScriptProvider options={initialOptions}>
                  <App />
                </PayPalScriptProvider>
              </SystemSettingsProvider>
            </DialogProvider>
          </ThemeProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </PersistGate>
  </Provider>,
);


// Service Worker Registration for PWA
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => console.log("PWA Service Worker registered:", reg.scope))
      .catch((err) => console.error("Service Worker registration failed:", err));
  });
}

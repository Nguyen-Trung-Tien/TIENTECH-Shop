import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, domAnimation, MotionConfig } from "framer-motion";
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
  "client-id": appConfig.paypalClientId || "test",
  currency: appConfig.paypalCurrency,
  intent: "capture",
};

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <PersistGate loading={null} persistor={persistor}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ThemeProvider>
            <MotionConfig reducedMotion="user">
              <LazyMotion features={domAnimation} strict>
                <DialogProvider>
                  <SystemSettingsProvider>
                    <PayPalScriptProvider options={initialOptions} deferLoading={true}>
                      <App />
                    </PayPalScriptProvider>
                  </SystemSettingsProvider>
                </DialogProvider>
              </LazyMotion>
            </MotionConfig>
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
      .catch((err) => console.error("Service Worker registration failed:", err));
  });
}

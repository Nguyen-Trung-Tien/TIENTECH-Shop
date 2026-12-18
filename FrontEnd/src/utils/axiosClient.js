import axios from "axios";
import { appConfig } from "../config/runtimeConfig";
import { removeUser } from "../redux/userSlice";
import { clearCart } from "../redux/cartSlice";
import { store } from "../redux/store";

const axiosClient = axios.create({
  baseURL: appConfig.apiUrl,
  withCredentials: true,
});

const authChannel =
  typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("tientech_auth_channel")
    : null;

let isRefreshing = false;
let isCrossTabRefreshing = false;
let crossTabRefreshTimeout = null;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

if (authChannel) {
  authChannel.onmessage = (event) => {
    const { type, reason } = event.data || {};
    if (type === "LOGOUT" || type === "ACCOUNT_LOCKED") {
      isCrossTabRefreshing = false;
      if (crossTabRefreshTimeout) clearTimeout(crossTabRefreshTimeout);
      processQueue(new Error("Session terminated"));
      store.dispatch(removeUser());
      store.dispatch(clearCart());
      clearXsrfToken();
      if (type === "ACCOUNT_LOCKED" && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("tiêntech:account_locked", {
            detail: { reason },
          })
        );
      }
    } else if (type === "REFRESH_START") {
      isCrossTabRefreshing = true;
      if (crossTabRefreshTimeout) clearTimeout(crossTabRefreshTimeout);
      crossTabRefreshTimeout = setTimeout(() => {
        isCrossTabRefreshing = false;
        processQueue(new Error("Cross-tab refresh timeout"));
      }, 8000);
    } else if (type === "REFRESH_DONE") {
      isCrossTabRefreshing = false;
      if (crossTabRefreshTimeout) clearTimeout(crossTabRefreshTimeout);
      processQueue(null);
    } else if (type === "REFRESH_FAILED") {
      isCrossTabRefreshing = false;
      if (crossTabRefreshTimeout) clearTimeout(crossTabRefreshTimeout);
      processQueue(new Error("Cross-tab refresh failed"));
    }
  };
}

const broadcastAuthEvent = (type, payload = {}) => {
  try {
    authChannel?.postMessage({ type, ...payload });
  } catch {
    // Ignore BroadcastChannel errors
  }
};

const XSRF_STORAGE_KEY = "tientech_xsrf_token";
let inMemoryXsrfToken =
  typeof sessionStorage !== "undefined"
    ? sessionStorage.getItem(XSRF_STORAGE_KEY)
    : null;

const syncXsrfTokenFromResponse = (resOrErr) => {
  const headerToken =
    resOrErr?.headers?.["x-xsrf-token"] ||
    resOrErr?.response?.headers?.["x-xsrf-token"];
  if (headerToken) {
    inMemoryXsrfToken = headerToken;
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(XSRF_STORAGE_KEY, headerToken);
      }
    } catch {
      // Ignore storage errors
    }
  }
};

const clearXsrfToken = () => {
  inMemoryXsrfToken = null;
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(XSRF_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

const getXsrfToken = () => {
  if (typeof document !== "undefined") {
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith("XSRF-TOKEN="));
    if (match) {
      return decodeURIComponent(match.split("=")[1]);
    }
  }
  return inMemoryXsrfToken;
};

const createIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const normalizeSuccessEnvelope = (payload) => {
  if (payload && typeof payload === "object" && payload.success === true) {
    const meta =
      payload.meta && typeof payload.meta === "object" ? payload.meta : null;
    const hasMetaPaginationFields =
      meta &&
      (meta.totalPages !== undefined ||
        meta.currentPage !== undefined ||
        meta.totalItems !== undefined ||
        meta.total !== undefined ||
        meta.page !== undefined ||
        meta.limit !== undefined);

    let pagination = meta?.pagination ?? payload.pagination;
    if (!pagination && hasMetaPaginationFields) {
      const { requestId: _requestId, ...restMeta } = meta;
      pagination = {
        ...restMeta,
        ...(restMeta.currentPage === undefined && restMeta.page !== undefined
          ? { currentPage: restMeta.page }
          : {}),
        ...(restMeta.totalItems === undefined && restMeta.total !== undefined
          ? { totalItems: restMeta.total }
          : {}),
        ...(restMeta.total === undefined && restMeta.totalItems !== undefined
          ? { total: restMeta.totalItems }
          : {}),
      };
    }

    return {
      ...payload,
      errCode: payload.errCode !== undefined ? payload.errCode : 0,
      pagination,
    };
  }
  return payload;
};

axiosClient.interceptors.request.use(
  (config) => {
    config.withCredentials = true;
    config.headers["Cache-Control"] = "no-cache";
    config.headers["Pragma"] = "no-cache";
    const method = (config.method || "get").toLowerCase();
    if (["post", "put", "patch", "delete"].includes(method)) {
      const xsrfToken = getXsrfToken();
      if (xsrfToken) {
        config.headers["X-XSRF-TOKEN"] = xsrfToken;
      }
    }
    if (
      method === "post" &&
      typeof config.url === "string" &&
      config.url.includes("/order/create-new-order") &&
      !config.headers["X-Idempotency-Key"] &&
      !config.headers["x-idempotency-key"]
    ) {
      config.headers["X-Idempotency-Key"] = createIdempotencyKey();
    }
    return config;
  },
  (error) => Promise.reject(error),
);

axiosClient.interceptors.response.use(
  (response) => {
    syncXsrfTokenFromResponse(response);
    return normalizeSuccessEnvelope(response.data);
  },
  async (error) => {
    syncXsrfTokenFromResponse(error);
    const originalRequest = error.config;
    const isRefreshRequest = originalRequest?.url?.includes("/user/refresh-token");

    // Self-heal cross-origin XSRF token mismatch once if backend exposed fresh token
    const errData = error.response?.data;
    const envelopeCode = errData?.error?.code || errData?.code;
    const isCsrfError =
      error.response?.status === 403 &&
      (envelopeCode === "CSRF_TOKEN_INVALID" ||
        envelopeCode === "CSRF_ERROR" ||
        (typeof errData?.errMessage === "string" &&
          errData.errMessage.includes("CSRF")));

    if (
      isCsrfError &&
      originalRequest &&
      !originalRequest._csrfRetry
    ) {
      originalRequest._csrfRetry = true;
      if (!inMemoryXsrfToken) {
        try {
          await axios.get(`${appConfig.apiUrl}/user/get-me`, { withCredentials: true }).then(syncXsrfTokenFromResponse).catch(syncXsrfTokenFromResponse);
        } catch {
          // Ignore prefetch error
        }
      }
      if (inMemoryXsrfToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers["X-XSRF-TOKEN"] = inMemoryXsrfToken;
        return axiosClient(originalRequest);
      }
    }
    // Intercept Account Locked error (403 with code AUTH_ACCOUNT_LOCKED / ACCOUNT_LOCKED or lock message)
    const isLockedError =
      error.response?.status === 403 &&
      (envelopeCode === "AUTH_ACCOUNT_LOCKED" ||
        envelopeCode === "ACCOUNT_LOCKED" ||
        (typeof errData?.errMessage === "string" &&
          errData.errMessage.toLowerCase().includes("khóa")));

    if (isLockedError) {
      const reason =
        errData?.errMessage || "Tài khoản của bạn đã bị quản trị viên khóa.";
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("tiêntech:account_locked", {
            detail: { reason },
          })
        );
      }
      store.dispatch(removeUser());
      store.dispatch(clearCart());
      clearXsrfToken();
      broadcastAuthEvent("ACCOUNT_LOCKED", { reason });
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/login")
      ) {
        window.location.assign("/login?reason=locked");
      }
      if (errData?.errMessage) {
        error.errMessage = errData.errMessage;
      }
      return Promise.reject(error);
    }

    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?.skipAuthRefresh &&
      !isRefreshRequest
    ) {
      if (isRefreshing || isCrossTabRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => axiosClient(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;
      broadcastAuthEvent("REFRESH_START");

      try {
        const xsrfToken = getXsrfToken();
        const response = await axios.post(
          `${appConfig.apiUrl}/user/refresh-token`,
          {},
          {
            withCredentials: true,
            headers: xsrfToken ? { "X-XSRF-TOKEN": xsrfToken } : {},
          },
        );

        if (response.data?.success !== true && response.data?.errCode !== 0) {
          throw new Error(
            response.data?.errMessage ||
              response.data?.error?.code ||
              "Refresh token failed",
          );
        }

        isRefreshing = false;
        broadcastAuthEvent("REFRESH_DONE");
        processQueue(null);

        return axiosClient(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        broadcastAuthEvent("REFRESH_FAILED");
        processQueue(refreshError);

        // Logout user on any refresh failure (status 401/403/400 or custom thrown error)
        if (
          refreshError.response?.status === 401 ||
          refreshError.response?.status === 403 ||
          refreshError.response?.status === 400 ||
          !refreshError.response
        ) {
          store.dispatch(removeUser());
          store.dispatch(clearCart());
          broadcastAuthEvent("LOGOUT");
        }

        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status) {
      error.statusCode = error.response.status;
    }
    if (errData?.meta) {
      error.meta = errData.meta;
    }
    if (errData?.error && typeof errData.error === "object") {
      if (errData.error.code) error.code = errData.error.code;
      if (errData.error.details !== undefined) error.details = errData.error.details;
      if (errData.error.message && !error.errMessage) {
        error.errMessage = errData.error.message;
      }
    }
    if (error.response?.data?.errCode !== undefined) {
      error.errCode = error.response.data.errCode;
    } else if (errData?.success === false) {
      error.errCode = -1;
    }
    if (error.response?.data?.code && !error.code) {
      error.code = error.response.data.code;
    }
    if (error.response?.data?.errMessage) {
      error.errMessage = error.response.data.errMessage;
    } else if (error.code && !error.errMessage) {
      error.errMessage = error.code;
    }
    if (error.response?.data?.message) {
      error.serverMessage = error.response.data.message;
    }

    return Promise.reject(error);
  },
);

export default axiosClient;


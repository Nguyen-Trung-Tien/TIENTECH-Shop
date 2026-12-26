import { Lock as FiLock, AlertTriangle as FiAlertTriangle, LogOut as FiLogOut } from "lucide-react";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Dialog as RadixDialog } from "radix-ui";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { removeUser } from "../../redux/userSlice";
import { clearCart } from "../../redux/cartSlice";
import { logoutUserApi } from "../../api/userApi";
import { disconnectSocket } from "../../utils/socket";

const COUNTDOWN_SECONDS = 8;

const AccountLockedModal = () => {
  const { t } = useTranslation("common");
  const [isOpen, setIsOpen] = useState(false);
  const [lockReason, setLockReason] = useState("");
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const handleLogoutAndRedirect = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      await logoutUserApi().catch(() => {});
    } finally {
      dispatch(removeUser());
      dispatch(clearCart());
      disconnectSocket();
      setIsOpen(false);
      navigate("/login", { replace: true });
    }
  }, [dispatch, navigate]);

  const triggerLockedModal = useCallback((reason) => {
    setLockReason(reason || t("accountLocked.defaultReason"));
    setCountdown(COUNTDOWN_SECONDS);
    setIsOpen(true);

    // Call logout immediately in background to invalidate backend refresh tokens
    logoutUserApi().catch(() => {});
  }, [t]);

  useEffect(() => {
    // Listen for custom event from axiosClient interceptor
    const onAccountLockedEvent = (event) => {
      triggerLockedModal(event.detail?.reason);
    };

    window.addEventListener("tiêntech:account_locked", onAccountLockedEvent);
    return () => {
      window.removeEventListener("tiêntech:account_locked", onAccountLockedEvent);
    };
  }, [triggerLockedModal]);

  // Handle countdown when modal opens
  useEffect(() => {
    if (!isOpen) return;

    timerRef.current = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isOpen]);

  // Trigger logout when countdown reaches 0
  useEffect(() => {
    if (isOpen && countdown === 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      handleLogoutAndRedirect();
    }
  }, [isOpen, countdown, handleLogoutAndRedirect]);

  return (
    <RadixDialog.Root open={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay className="fixed inset-0 z-[99998] bg-black/75" />
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 select-none pointer-events-none">
              <RadixDialog.Content
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="locked-modal-title"
                aria-describedby="locked-modal-desc"
                onEscapeKeyDown={(e) => e.preventDefault()}
                onPointerDownOutside={(e) => e.preventDefault()}
                onInteractOutside={(e) => e.preventDefault()}
                className="pointer-events-auto w-full max-w-md max-h-[90dvh] flex flex-col focus:outline-none"
              >
                <Motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="w-full max-h-[90dvh] flex flex-col bg-[var(--surface-1)] border border-red-200 dark:border-red-900/50 rounded-[var(--radius-lg)] shadow-2xl overflow-hidden min-w-0"
                >
            {/* Header with Danger Accent */}
            <div className="bg-gradient-to-r from-red-600 to-rose-600 px-6 py-5 text-white flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <FiLock className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="locked-modal-title" className="text-lg font-bold truncate">
                  {t("accountLocked.title")}
                </h3>
                <p className="text-xs text-red-100 flex items-center gap-1.5 mt-0.5">
                  <FiAlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("accountLocked.badge")}</span>
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-sm text-gray-700 dark:text-gray-300">
              <p id="locked-modal-desc" className="leading-relaxed">
                {t("accountLocked.description")}
              </p>

              {lockReason && (
                <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/40 rounded-xl text-red-800 dark:text-red-300 min-w-0">
                  <span className="font-semibold block text-xs uppercase tracking-wider mb-1 text-red-600 dark:text-red-400">
                    {t("accountLocked.reasonLabel")}
                  </span>
                  <p className="text-xs break-words [overflow-wrap:anywhere] leading-relaxed">
                    {lockReason}
                  </p>
                </div>
              )}

              <div className="p-3 bg-gray-50 dark:bg-dark-bg/60 rounded-xl text-xs text-gray-500 dark:text-gray-400 leading-relaxed border border-gray-100 dark:border-gray-800">
                {t("accountLocked.supportNote")}
              </div>

              {/* Action & Auto-logout countdown */}
              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleLogoutAndRedirect}
                  className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-medium rounded-xl shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                >
                  <FiLogOut className="w-4 h-4 shrink-0" />
                  <span>{t("accountLocked.logoutNow", { seconds: countdown })}</span>
                </button>
              </div>
            </div>
                </Motion.div>
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
};

export default AccountLockedModal;


import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { LazyMotion, domAnimation, MotionConfig } from "framer-motion";
import { DialogContext } from "./dialogContextObject";
import { AlertPopup } from "../components/ui/AlertPopup";
import { ConfirmModal } from "../components/ui/Modal";
import Textarea from "../components/ui/Textarea";
import i18n from "../i18n";

export const DialogProvider = ({ children }) => {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState("");
  const queueRef = useRef([]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => {
        item.resolve(item.type === "confirm" ? false : undefined);
      });
    };
  }, []);

  const currentDialog = queue[0] || null;

  const enqueueDialog = useCallback((dialogConfig) => {
    return new Promise((resolve) => {
      setQueue((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          ...dialogConfig,
          resolve,
        },
      ]);
    });
  }, []);

  const shiftDialog = useCallback((result) => {
    setQueue((prev) => {
      const [current, ...rest] = prev;
      if (current?.resolve) {
        current.resolve(result);
      }
      return rest;
    });
    setInputValue("");
    setInputError("");
    setLoading(false);
  }, []);

  const alert = useCallback(
    (options = {}) => {
      const normalized =
        typeof options === "string" ? { message: options } : options;
      return enqueueDialog({
        type: "alert",
        title: normalized.title ?? i18n.t("common:confirm.defaultTitle"),
        message: normalized.message ?? "",
        confirmText: normalized.confirmText ?? i18n.t("common:actions.understood"),
        variant: normalized.variant ?? "info",
        autoClose: normalized.autoClose ?? 0,
        icon: normalized.icon,
      });
    },
    [enqueueDialog]
  );

  const confirm = useCallback(
    (options = {}) => {
      const normalized =
        typeof options === "string" ? { message: options } : options;
      return enqueueDialog({
        type: "confirm",
        title: normalized.title ?? i18n.t("common:confirm.defaultTitle"),
        message: normalized.message ?? "",
        confirmText: normalized.confirmText ?? i18n.t("common:actions.confirm"),
        cancelText: normalized.cancelText ?? i18n.t("common:actions.cancel"),
        variant: normalized.variant ?? "primary",
        icon: normalized.icon,
        onConfirm: normalized.onConfirm,
        requireInput: Boolean(normalized.requireInput),
        inputLabel: normalized.inputLabel ?? i18n.t("common:confirm.defaultInputLabel"),
        inputPlaceholder: normalized.inputPlaceholder ?? i18n.t("common:confirm.defaultInputPlaceholder"),
        inputRequiredMessage:
          normalized.inputRequiredMessage ?? i18n.t("common:confirm.defaultInputRequired"),
        initialValue: normalized.initialValue ?? "",
      });
    },
    [enqueueDialog]
  );

  useEffect(() => {
    if (currentDialog?.type === "confirm" && currentDialog.requireInput) {
      setInputValue(currentDialog.initialValue || "");
      setInputError("");
    }
  }, [currentDialog]);

  const handleConfirmAction = useCallback(async () => {
    if (!currentDialog) return;

    if (currentDialog.type === "alert") {
      shiftDialog(undefined);
      return;
    }

    if (currentDialog.requireInput) {
      const trimmed = inputValue.trim();
      if (!trimmed) {
        setInputError(currentDialog.inputRequiredMessage);
        return;
      }
      if (typeof currentDialog.onConfirm === "function") {
        try {
          setLoading(true);
          await currentDialog.onConfirm(trimmed);
          shiftDialog(trimmed);
        } catch {
          setLoading(false);
        }
      } else {
        shiftDialog(trimmed);
      }
      return;
    }

    if (typeof currentDialog.onConfirm === "function") {
      try {
        setLoading(true);
        await currentDialog.onConfirm();
        shiftDialog(true);
      } catch {
        setLoading(false);
      }
    } else {
      shiftDialog(true);
    }
  }, [currentDialog, inputValue, shiftDialog]);

  const handleCloseAction = useCallback(() => {
    if (!currentDialog || loading) return;
    shiftDialog(currentDialog.type === "confirm" ? false : undefined);
  }, [currentDialog, loading, shiftDialog]);

  const contextValue = useMemo(
    () => ({
      alert,
      confirm,
    }),
    [alert, confirm]
  );

  return (
    <DialogContext.Provider value={contextValue}>
      {children}

      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          {currentDialog?.type === "alert" && (
            <AlertPopup
              isOpen={true}
              onClose={handleCloseAction}
              onConfirm={handleConfirmAction}
              title={currentDialog.title}
              message={currentDialog.message}
              confirmText={currentDialog.confirmText}
              variant={currentDialog.variant}
              autoClose={currentDialog.autoClose}
              icon={currentDialog.icon}
            />
          )}

          {currentDialog?.type === "confirm" && (
            <ConfirmModal
              isOpen={true}
              onClose={handleCloseAction}
              onConfirm={handleConfirmAction}
              title={currentDialog.title}
              message={currentDialog.message}
              confirmText={currentDialog.confirmText}
              cancelText={currentDialog.cancelText}
              variant={currentDialog.variant}
              icon={currentDialog.icon}
              loading={loading}
            >
              {currentDialog.requireInput && (
                <div className="w-full text-left mt-1">
                  <Textarea
                    label={currentDialog.inputLabel}
                    placeholder={currentDialog.inputPlaceholder}
                    value={inputValue}
                    onChange={(e) => {
                      setInputValue(e.target.value);
                      if (inputError) setInputError("");
                    }}
                    error={inputError}
                    rows={3}
                  />
                </div>
              )}
            </ConfirmModal>
          )}
        </LazyMotion>
      </MotionConfig>
    </DialogContext.Provider>
  );
};

export default DialogProvider;

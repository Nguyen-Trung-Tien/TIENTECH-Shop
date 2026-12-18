import { Tag as FiTag, X as FiX, ChevronRight as FiChevronRight, AlertCircle } from "lucide-react";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { getActiveVouchersApi, checkVoucherApi } from "../../api/voucherApi";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { Modal, Loader, Button } from "../ui";

const LEGACY_VOUCHER_ERRCODE_MAP = {
  1: "VOUCHER_INVALID_OR_EXPIRED",
  2: "VOUCHER_USAGE_EXCEEDED",
  3: "VOUCHER_MIN_ORDER_NOT_MET",
  4: "VOUCHER_ALREADY_USED",
};

const VoucherSelector = ({ subtotal, onApply, appliedVoucher, onRemove }) => {
  const { t, i18n } = useTranslation(["checkout", "errors", "common"]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [inlineError, setInlineError] = useState("");

  useEffect(() => {
    if (showModal) {
      fetchVouchers();
    }
  }, [showModal]);

  const fetchVouchers = async () => {
    setLoading(true);
    try {
      const res = await getActiveVouchersApi();
      if (res?.errCode === 0 || res?.success) {
        setVouchers(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resolveVoucherError = (errOrRes) => {
    const code =
      errOrRes?.response?.data?.error?.code ||
      errOrRes?.response?.data?.code ||
      errOrRes?.error?.code ||
      errOrRes?.code ||
      LEGACY_VOUCHER_ERRCODE_MAP[errOrRes?.errCode];

    if (code && i18n.exists(`errors:${code}`)) {
      return t(`errors:${code}`);
    }
    return t("errors:VOUCHER_INVALID_OR_EXPIRED");
  };

  const applyVoucherCode = async (rawCode) => {
    const code = String(rawCode || "").trim().toUpperCase();
    if (!code) {
      const msg = t("checkout:voucher.enterCodeRequired");
      setInlineError(msg);
      return;
    }

    setInlineError("");
    setChecking(true);
    try {
      const res = await checkVoucherApi({
        code,
        orderTotal: Number(subtotal) || 0,
      });

      if ((res?.errCode === 0 || res?.success) && res?.data) {
        onApply({
          id: res.data.id,
          code: res.data.code || code,
          discountAmount: Number(res.data.discountAmount || 0),
          type: res.data.type,
          value: res.data.value,
        });
        setCodeInput("");
        setShowModal(false);
        showSuccessToast(
          t("checkout:voucher.applySuccess", {
            code: res.data.code || code,
            amount: Number(res.data.discountAmount || 0).toLocaleString(),
          }),
        );
      } else {
        const msg = resolveVoucherError(res);
        setInlineError(msg);
        showErrorToast(msg);
      }
    } catch (err) {
      const msg = resolveVoucherError(err);
      setInlineError(msg);
      showErrorToast(msg);
    } finally {
      setChecking(false);
    }
  };

  const handleSubmitCode = (e) => {
    e.preventDefault();
    applyVoucherCode(codeInput);
  };

  const handleSelectFromModal = (v) => {
    const minOrder = Number(v.minOrderValue || 0);
    if (subtotal < minOrder) {
      const msg = t("errors:VOUCHER_MIN_ORDER_NOT_MET");
      setInlineError(msg);
      showErrorToast(msg);
      return;
    }
    applyVoucherCode(v.code);
  };

  return (
    <div className="mt-4 space-y-3">
      {appliedVoucher ? (
        <div className="flex items-center justify-between gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl transition-colors min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-none shrink-0">
              <FiTag size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                {t("checkout:voucher.applied")}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {appliedVoucher.code}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">
                -{Number(appliedVoucher.discountAmount).toLocaleString()}₫
              </p>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="text-[10px] font-bold text-slate-500 dark:text-dark-text-secondary hover:text-primary transition-colors underline cursor-pointer"
              >
                {t("checkout:voucher.change")}
              </button>
            </div>
            <button
              type="button"
              onClick={onRemove}
              aria-label={t("checkout:voucher.remove")}
              title={t("checkout:voucher.remove")}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <FiX size={14} />
              <span>{t("checkout:voucher.remove")}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <form onSubmit={handleSubmitCode} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                if (inlineError) setInlineError("");
              }}
              placeholder={t("checkout:voucher.inputPlaceholder")}
              aria-label={t("checkout:voucher.inputPlaceholder")}
              className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white placeholder:normal-case placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
            <Button
              type="submit"
              variant="default"
              loading={checking}
              disabled={checking}
              className="h-11 px-5 rounded-xl text-xs font-bold shrink-0"
            >
              {checking ? t("checkout:voucher.applying") : t("checkout:voucher.apply")}
            </Button>
          </form>

          {inlineError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 px-1"
            >
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span className="break-words">{inlineError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="w-full flex items-center justify-between p-3.5 bg-white dark:bg-dark-bg border-2 border-dashed border-slate-200 dark:border-dark-border rounded-2xl hover:border-primary dark:hover:border-primary-light hover:bg-slate-50 dark:hover:bg-dark-surface transition-all group cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FiTag
                className="text-slate-400 dark:text-dark-text-secondary group-hover:text-primary dark:group-hover:text-primary-light transition-colors shrink-0"
                size={18}
              />
              <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-dark-text-secondary group-hover:text-slate-900 dark:group-hover:text-white transition-colors truncate">
                {t("checkout:voucher.chooseFromList")}
              </span>
            </div>
            <FiChevronRight className="size-4 text-slate-300 dark:text-slate-700 group-hover:text-primary dark:group-hover:text-primary-light shrink-0" />
          </button>
        </div>
      )}

      {/* Modal Selection */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={t("checkout:voucher.modalTitle")}
        subtitle={t("checkout:voucher.modalSubtitle")}
        size="md"
        bodyClassName="p-0"
      >
        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4 custom-scrollbar">
          {loading ? (
            <div className="py-10 text-center space-y-3">
              <Loader size="lg" className="mx-auto text-primary dark:text-primary-light" />
              <p className="text-xs font-bold text-slate-400 dark:text-dark-text-secondary animate-pulse uppercase">
                {t("checkout:voucher.loading")}
              </p>
            </div>
          ) : vouchers.length > 0 ? (
            vouchers.map((v) => {
              const minOrder = Number(v.minOrderValue || 0);
              const isEligible = subtotal >= minOrder;
              const isSelected = appliedVoucher?.code === v.code;

              return (
                <Motion.div
                  key={v.id}
                  whileHover={isEligible ? { scale: 1.015, y: -2 } : {}}
                  whileTap={isEligible ? { scale: 0.985 } : {}}
                  transition={{ duration: 0.15 }}
                  onClick={() => isEligible && !checking && handleSelectFromModal(v)}
                  className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer group ${
                    isSelected
                      ? "border-primary dark:border-primary-light bg-primary/5 dark:bg-primary-light/10 shadow-md shadow-primary/10 ring-2 ring-primary/20"
                      : isEligible
                        ? "border-slate-100 dark:border-dark-border bg-white dark:bg-dark-bg hover:border-primary/40 dark:hover:border-primary-light/40 hover:shadow-md"
                        : "border-slate-50 dark:border-dark-border bg-slate-50 dark:bg-dark-bg opacity-60 grayscale cursor-not-allowed"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span
                        className={`text-sm font-black uppercase tracking-widest break-all ${
                          isSelected
                            ? "text-primary dark:text-primary-light"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {v.code}
                      </span>
                      {(v.isPublic === false || (Array.isArray(v.targetUserIds) && v.targetUserIds.length > 0)) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          {t("checkout:voucher.privateBadge")}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                      {v.type === "percentage"
                        ? `-${Number(v.value)}%`
                        : `-${Number(v.value).toLocaleString()}₫`}
                    </span>
                  </div>
                  {v.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1.5 break-words">
                      {v.description}
                    </p>
                  )}
                  <p className="text-[11px] font-semibold text-slate-400 dark:text-dark-text-secondary">
                    {t("checkout:voucher.minOrderHint", {
                      amount: minOrder.toLocaleString(),
                    })}
                  </p>
                </Motion.div>
              );
            })
          ) : (
            <p className="text-center text-xs font-semibold text-slate-400 py-8">
              {t("checkout:voucher.empty")}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default VoucherSelector;

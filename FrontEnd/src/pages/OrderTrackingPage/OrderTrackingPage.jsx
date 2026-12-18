import { Search as FiSearch, Package as FiPackage, Clock as FiClock, CheckCircle2 as FiCheckCircle, CreditCard as FiCreditCard, ShoppingBag as FiShoppingBag } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import {
  PageShell,
  Card,
  CardContent,
  Input,
  Button,
  AlertBanner,
} from "../../components/ui";
import { trackOrderPublic } from "../../api/orderApi";
import { StatusBadge } from "../../components/ui";
import { statusMap, paymentStatusMap } from "../../utils/StatusMap";
import { formatCurrency } from "../../utils/format";
import { getProductImage, handleImageError } from "../../utils/imageHelper";

const OrderTrackingPage = () => {
  const { t, i18n } = useTranslation(["orders", "errors"]);
  const [orderCode, setOrderCode] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const trackMutation = useMutation({
    mutationFn: ({ code, contactInfo }) =>
      trackOrderPublic({ orderCode: code, contact: contactInfo }),
    onSuccess: (res) => {
      if (res?.errCode === 0 && res.data) {
        setOrder(res.data);
        setError("");
      } else {
        setOrder(null);
        const code = res?.error?.code;
        setError(code ? t(`errors:${code}`, { defaultValue: res?.errMessage || t("orders:tracking.notFound") }) : (res?.errMessage || t("orders:tracking.notFound")));
      }
    },
    onError: (err) => {
      setOrder(null);
      const code = err?.response?.data?.error?.code;
      setError(
        code
          ? t(`errors:${code}`, { defaultValue: t("orders:tracking.mismatchError") })
          : err?.response?.data?.errMessage || t("orders:tracking.mismatchError"),
      );
    },
  });

  const loading = trackMutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading) return;
    const trimmedCode = orderCode.trim();
    const trimmedContact = contact.trim();
    if (!trimmedCode || !trimmedContact) {
      setError(t("orders:tracking.missingFields"));
      return;
    }
    setError("");
    trackMutation.mutate({ code: trimmedCode, contactInfo: trimmedContact });
  };

  return (
    <PageShell
      title={t("tracking.title")}
      subtitle={t("tracking.subtitle")}
      backTo="/"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="border-surface-200 dark:border-dark-border">
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={t("tracking.orderCodeLabel")}
                  required
                  placeholder={t("tracking.orderCodePlaceholder")}
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                />
                <Input
                  label={t("tracking.contactLabel")}
                  required
                  placeholder={t("tracking.contactPlaceholder")}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>

              {error && (
                <AlertBanner variant="error"
                  message={error}
                  onDismiss={() => setError("")}
                />
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-xs text-surface-500 dark:text-dark-text-secondary">
                  {t("tracking.privacyHint")}
                </p>
                <Button
                  type="submit"
                  loading={loading}
                  leftIcon={<FiSearch />}
                  className="w-full sm:w-auto"
                >
                  {t("tracking.submit")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {order && (
          <Card className="border-surface-200 dark:border-dark-border">
            <CardContent className="p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-200 dark:border-dark-border">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary">
                    {t("tracking.orderCodeLabel")}
                  </p>
                  <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white break-words [overflow-wrap:anywhere]">
                    #{order.orderCode}
                  </h2>
                  {order.receiverName && (
                    <p className="text-xs text-surface-500 dark:text-dark-text-secondary mt-0.5">
                      {t("tracking.receiver")} <span className="font-semibold text-surface-700 dark:text-slate-200">{order.receiverName}</span>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge map={statusMap} status={order.status} />
                  <StatusBadge map={paymentStatusMap} status={order.paymentStatus} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-3.5 rounded-2xl bg-surface-50 dark:bg-dark-bg border border-surface-200/70 dark:border-dark-border">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary flex items-center gap-1.5">
                    <FiClock className="size-3.5 shrink-0" /> {t("orderDate")}
                  </p>
                  <p className="font-bold mt-1 text-surface-900 dark:text-white">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN")
                      : "—"}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-50 dark:bg-dark-bg border border-surface-200/70 dark:border-dark-border">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary flex items-center gap-1.5">
                    <FiCreditCard className="size-3.5 shrink-0" /> {t("tracking.methodLabel")}
                  </p>
                  <p className="font-bold mt-1 uppercase text-surface-900 dark:text-white">
                    {order.paymentMethod || "COD"}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-50 dark:bg-dark-bg border border-surface-200/70 dark:border-dark-border">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary flex items-center gap-1.5">
                    <FiPackage className="size-3.5 shrink-0" /> {t("tracking.totalAmount")}
                  </p>
                  <p className="font-black mt-1 text-primary dark:text-primary-light">
                    {formatCurrency(order.totalPrice || 0)}
                  </p>
                </div>
              </div>

              {Array.isArray(order.confirmationHistory) && order.confirmationHistory.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary">
                    {t("tracking.statusHistory")}
                  </h3>
                  <div className="space-y-2.5">
                    {order.confirmationHistory.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-xl bg-surface-50 dark:bg-dark-bg border border-surface-200/60 dark:border-dark-border min-w-0"
                      >
                        <FiCheckCircle className="w-4 h-4 text-primary dark:text-primary-light shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-surface-900 dark:text-white break-words">
                            {statusMap[entry.status]?.label || entry.status}
                          </p>
                          {entry.note && (
                            <p className="text-xs text-surface-600 dark:text-dark-text-secondary mt-0.5 break-words [overflow-wrap:anywhere]">
                              {entry.note}
                            </p>
                          )}
                          {(entry.timestamp || entry.at) && (
                            <p className="text-[11px] text-surface-400 dark:text-slate-500 mt-0.5">
                              {new Date(entry.timestamp || entry.at).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN")}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-surface-500 dark:text-dark-text-secondary flex items-center gap-1.5">
                  <FiShoppingBag className="size-3.5 shrink-0" /> {t("tracking.itemsTitle", { count: order.orderItems?.length || 0 })}
                </h3>
                <div className="divide-y divide-surface-200 dark:divide-dark-border rounded-2xl border border-surface-200 dark:border-dark-border overflow-hidden">
                  {(order.orderItems || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white dark:bg-dark-surface min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                          src={getProductImage(item.image)}
                          alt={item.productName}
                          onError={handleImageError}
                          className="size-14 rounded-xl object-cover border border-surface-200 dark:border-dark-border shrink-0 bg-surface-50 dark:bg-dark-bg"
                        />
                        <div className="min-w-0 flex-1">
                          {item.slug ? (
                            <Link
                              to={`/product-detail/${item.slug}`}
                              className="text-sm font-bold text-surface-900 dark:text-white hover:text-primary dark:hover:text-primary-light transition-colors break-words [overflow-wrap:anywhere]"
                            >
                              {item.productName}
                            </Link>
                          ) : (
                            <p className="text-sm font-bold text-surface-900 dark:text-white break-words [overflow-wrap:anywhere]">
                              {item.productName}
                            </p>
                          )}
                          <p className="text-xs text-surface-500 dark:text-dark-text-secondary mt-0.5">
                            {t("tracking.quantity", { count: item.quantity })}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-black text-surface-900 dark:text-white shrink-0 self-end sm:self-center">
                        {formatCurrency(Number(item.price || 0) * Number(item.quantity || 1))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </PageShell>
  );
};

export default OrderTrackingPage;

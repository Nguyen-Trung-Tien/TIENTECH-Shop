import {
  MapPin as FiMapPin,
  User as FiUser,
  Phone,
  Truck as FiTruck,
  Info as FiInfo,
  Copy,
  Check,
  Calendar,
  ExternalLink,
} from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { showSuccessToast } from "../../../utils/toastHelper";

const InfoRow = ({ label, value, icon: Icon }) => (
  <div className="flex items-start justify-between py-2.5 border-b border-[var(--border-subtle)] last:border-0 gap-4 min-w-0">
    <div className="flex items-center gap-2 text-[var(--text-muted)] shrink-0 pt-0.5">
      {Icon &&
        (React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === "function" || Icon?.$$typeof ? (
          <Icon className="size-3.5" aria-hidden="true" />
        ) : null)}
      <span className="text-xs font-medium">{label}</span>
    </div>
    <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] text-right break-words [overflow-wrap:anywhere] min-w-0 flex-1">
      {value || "—"}
    </span>
  </div>
);

const DeliveryInfo = ({ order }) => {
  const { t, i18n } = useTranslation("orders");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const [copiedTrack, setCopiedTrack] = useState(false);

  if (!order) return null;

  const hasShippingMeta = Boolean(
    order.shippingProvider ||
      order.trackingCode ||
      order.shippingStatus ||
      order.estimatedDeliveryAt,
  );

  const handleCopyTracking = () => {
    if (!order.trackingCode || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(String(order.trackingCode)).then(() => {
      setCopiedTrack(true);
      showSuccessToast(
        t("orderDetail.copiedTrackingToast", { code: order.trackingCode }),
      );
      setTimeout(() => setCopiedTrack(false), 1800);
    });
  };

  return (
    <div className="bg-[var(--surface-1)] p-4 sm:p-6 rounded-xl border border-[var(--border-subtle)] shadow-xs space-y-5 print:border print:shadow-none print:avoid-break">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiMapPin className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
          <span>{t("orderDetail.deliveryTitle")}</span>
        </h3>
        {order.orderCode && (
          <Link
            to={`/track-order?code=${encodeURIComponent(order.orderCode)}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline print:hidden"
          >
            <span>{t("orderDetail.trackJourneyBtn")}</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
        <div>
          <InfoRow
            label={t("orderDetail.receiver")}
            value={order.receiverName || order.user?.username}
            icon={FiUser}
          />
          <InfoRow
            label={t("orderDetail.phone")}
            value={order.receiverPhone || order.user?.phone}
            icon={Phone}
          />
          <InfoRow label="Email" value={order.user?.email} icon={FiInfo} />
        </div>
        <div>
          <InfoRow
            label={t("orderDetail.address")}
            value={order.shippingAddress}
            icon={FiMapPin}
          />
          {order.note && (
            <InfoRow label={t("orderDetail.note")} value={order.note} icon={FiInfo} />
          )}
        </div>
      </div>

      {hasShippingMeta && (
        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
          <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
            <FiTruck className="size-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t("orderDetail.shippingSectionTitle")}</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {order.shippingProvider && (
              <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <p className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                  {t("orderDetail.shippingProvider")}
                </p>
                <p className="text-xs sm:text-sm font-bold uppercase text-[var(--text-primary)] mt-0.5">
                  {order.shippingProvider}
                </p>
              </div>
            )}

            {order.trackingCode && (
              <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <p className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                  {t("orderDetail.trackingCode")}
                </p>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <code className="text-xs sm:text-sm font-mono font-bold text-[var(--accent-primary)] truncate">
                    {order.trackingCode}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyTracking}
                    aria-label={t("orderDetail.copyTrackingAria")}
                    className="text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer shrink-0 print:hidden"
                  >
                    {copiedTrack ? (
                      <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {order.estimatedDeliveryAt && (
              <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <p className="text-[10px] font-mono uppercase text-[var(--text-muted)] flex items-center gap-1">
                  <Calendar className="size-3" aria-hidden="true" />
                  <span>{t("orderDetail.estimatedDelivery")}</span>
                </p>
                <p className="text-xs sm:text-sm font-bold font-mono text-[var(--text-primary)] mt-0.5">
                  {new Date(order.estimatedDeliveryAt).toLocaleDateString(numLocale)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryInfo;

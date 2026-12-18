import { MapPin as FiMapPin, User as FiUser, Truck as FiTruck, Info as FiInfo } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

const InfoRow = ({ label, value, icon: Icon }) => (
  <div className="flex items-start justify-between py-3 border-b border-surface-100 dark:border-dark-border last:border-0 gap-4 min-w-0">
    <div className="flex items-center gap-2 text-surface-400 dark:text-dark-text-secondary shrink-0 pt-0.5">
      {Icon && (React.isValidElement(Icon) ? Icon : (typeof Icon === "function" || Icon?.$$typeof) ? <Icon size={14} /> : null)}
      <span className="text-[13px] font-medium uppercase tracking-wider">
        {label}
      </span>
    </div>
    <span className="text-[14px] font-bold text-surface-900 dark:text-white text-right break-words [overflow-wrap:anywhere] min-w-0 flex-1">
      {value || "-"}
    </span>
  </div>
);

const DeliveryInfo = ({ order }) => {
  const { t } = useTranslation("orders");
  if (!order) return null;

  return (
    <div className="bg-white dark:bg-dark-surface p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-[32px] border border-surface-200 dark:border-dark-border shadow-sm print:border print:shadow-none print:avoid-break">
      <h3 className="text-base sm:text-lg font-semibold text-surface-900 dark:text-white mb-4 sm:mb-6 flex items-center gap-3">
        <FiMapPin className="size-5 text-primary shrink-0" /> {t("orderDetail.deliveryTitle")}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
        <div className="space-y-1">
          <InfoRow
            label={t("orderDetail.receiver")}
            value={order.receiverName || order.user?.username}
            icon={FiUser}
          />
          <InfoRow
            label={t("orderDetail.phone")}
            value={order.receiverPhone || order.user?.phone}
            icon={FiTruck}
          />
          <InfoRow
            label="Email"
            value={order.user?.email}
            icon={FiInfo}
          />
        </div>
        <div className="space-y-1">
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
    </div>
  );
};

export default DeliveryInfo;

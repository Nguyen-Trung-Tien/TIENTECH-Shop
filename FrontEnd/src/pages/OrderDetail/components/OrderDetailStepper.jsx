import { Clock as FiClock, CheckCircle2 as FiCheckCircle, Package as FiPackage, Truck as FiTruck } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

const steps = [
  { key: "pending", labelKey: "orderDetail.stepPending", icon: FiClock },
  { key: "confirmed", labelKey: "orderDetail.stepConfirmed", icon: FiCheckCircle },
  { key: "processing", labelKey: "orderDetail.stepProcessing", icon: FiPackage },
  { key: "shipped", labelKey: "orderDetail.stepShipped", icon: FiTruck },
  { key: "delivered", labelKey: "orderDetail.stepDelivered", icon: FiCheckCircle },
  { key: "completed", labelKey: "orderDetail.stepCompleted", icon: FiCheckCircle },
];

const OrderDetailStepper = ({ orderStatus }) => {
  const { t } = useTranslation("orders");
  const effectiveStatus = orderStatus === "shipping" ? "shipped" : orderStatus;
  const currentStepIndex = Math.max(
    0,
    steps.findIndex((s) => s.key === effectiveStatus),
  );
  const isCancelled =
    orderStatus === "cancelled" || orderStatus === "cancel_requested";

  if (isCancelled) return null;

  return (
    <div className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-10 border border-surface-200 dark:border-dark-border shadow-sm mb-6 sm:mb-10 print:hidden">
      {/* Mobile Compact Status */}
      <div className="md:hidden flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
            {(() => {
              const currentStep = steps[currentStepIndex] || steps[0];
              const Icon = currentStep.icon;
              return (
                Icon && (React.isValidElement(Icon) ? Icon : (typeof Icon === "function" || Icon?.$$typeof) ? <Icon size={18} /> : null)
              );
            })()}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary block">
              {t("orderDetail.stepStatusTitle", { current: currentStepIndex + 1, total: steps.length })}
            </span>
            <span className="text-sm font-black text-primary truncate block">
              {steps[currentStepIndex]?.labelKey ? t(steps[currentStepIndex].labelKey) : t("orderDetail.stepProcessing")}
            </span>
          </div>
        </div>
        <div className="w-20 bg-slate-100 dark:bg-dark-bg h-2 rounded-full overflow-hidden shrink-0">
          <div
            className="bg-primary h-full rounded-full transition-all duration-500"
            style={{
              width: `${((currentStepIndex + 1) / steps.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Desktop Stepper */}
      <div className="hidden md:block">
        <div className="relative flex justify-between">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 dark:bg-dark-bg -translate-y-1/2 z-0"></div>
          <div
            className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 z-0 transition-all duration-1000 shadow-[0_0_10px_rgba(var(--color-primary-rgb),0.5)]"
            style={{
              width: `${(currentStepIndex / (steps.length - 1)) * 100}%`,
            }}
          ></div>

          {steps.map((step, idx) => {
            const isActive = idx <= currentStepIndex;
            const Icon = step.icon;
            return (
              <div
                key={step.key}
                className="relative z-10 flex flex-col items-center"
              >
                <div
                  className={`size-12 rounded-full flex items-center justify-center border-4 dark:border-dark-surface transition-all duration-500 ${
                    isActive
                      ? "bg-primary text-white scale-110 shadow-lg"
                      : "bg-slate-100 dark:bg-dark-bg text-slate-400 dark:text-dark-text-secondary"
                  }`}
                >
                  {Icon &&
                    (React.isValidElement(Icon) ? Icon : (typeof Icon === "function" || Icon?.$$typeof) ? <Icon size={20} /> : null)}
                </div>
                <span
                  className={`absolute top-16 text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${
                    isActive
                      ? "text-primary"
                      : "text-slate-400 dark:text-dark-text-secondary"
                  }`}
                >
                  {t(step.labelKey)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-20"></div>
      </div>
    </div>
  );
};

export default OrderDetailStepper;

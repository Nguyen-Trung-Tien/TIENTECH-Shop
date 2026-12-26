import {
  Clock as FiClock,
  CheckCircle2 as FiCheckCircle,
  Package as FiPackage,
  Truck as FiTruck,
} from "lucide-react";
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
    <div className="bg-[var(--surface-1)] rounded-xl p-4 sm:p-6 border border-[var(--border-subtle)] shadow-xs mb-6 print:hidden">
      {/* Mobile Compact Status */}
      <div className="md:hidden flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
            {(() => {
              const currentStep = steps[currentStepIndex] || steps[0];
              const Icon = currentStep.icon;
              return <Icon className="size-5" aria-hidden="true" />;
            })()}
          </div>
          <div className="min-w-0">
            <span className="text-xs font-mono text-[var(--text-muted)] block">
              {t("orderDetail.stepStatusTitle", {
                current: currentStepIndex + 1,
                total: steps.length,
              })}
            </span>
            <span className="text-sm font-bold text-[var(--accent-primary)] truncate block">
              {steps[currentStepIndex]?.labelKey
                ? t(steps[currentStepIndex].labelKey)
                : t("orderDetail.stepProcessing")}
            </span>
          </div>
        </div>
        <div className="w-20 bg-[var(--surface-2)] h-2 rounded-full overflow-hidden shrink-0">
          <div
            className="bg-[var(--accent-primary)] h-full rounded-full transition-all duration-500"
            style={{
              width: `${((currentStepIndex + 1) / steps.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Desktop Stepper */}
      <div className="hidden md:block pt-1 pb-2">
        <div className="relative flex justify-between">
          <div className="absolute top-5 left-5 right-5 h-1 rounded-full bg-[var(--surface-2)] z-0" />
          <div
            className="absolute top-5 left-5 h-1 rounded-full bg-[var(--accent-primary)] z-0 transition-all duration-500"
            style={{
              width: `calc(${(currentStepIndex / (steps.length - 1)) * 100}% - 10px)`,
            }}
          />

          {steps.map((step, idx) => {
            const isActive = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;
            const Icon = step.icon;
            return (
              <div
                key={step.key}
                className="relative z-10 flex flex-col items-center gap-2.5 flex-1"
              >
                <div
                  className={`size-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isActive
                      ? `bg-[var(--accent-primary)] text-white ${isCurrent ? "ring-4 ring-blue-500/20" : ""}`
                      : "bg-[var(--surface-0)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                  }`}
                >
                  <Icon className="size-4.5" aria-hidden="true" />
                </div>
                <span
                  className={`text-xs font-medium text-center leading-tight ${
                    isActive
                      ? "text-[var(--accent-primary)] font-semibold"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {t(step.labelKey)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default OrderDetailStepper;

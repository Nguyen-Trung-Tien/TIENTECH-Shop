import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const formatTimeParts = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return {
    h: String(h).padStart(2, "0"),
    m: String(m).padStart(2, "0"),
    s: String(s).padStart(2, "0"),
  };
};

const FlashSaleCountdown = ({ targetDate, label }) => {
  const { t } = useTranslation("catalog");
  const [timeLeft, setTimeLeft] = useState(() => {
    if (!targetDate) return 0;
    return Math.max(
      0,
      Math.floor((new Date(targetDate).getTime() - Date.now()) / 1000),
    );
  });

  useEffect(() => {
    if (!targetDate) {
      setTimeLeft(0);
      return undefined;
    }

    const computeRemaining = () =>
      Math.max(
        0,
        Math.floor((new Date(targetDate).getTime() - Date.now()) / 1000),
      );

    setTimeLeft(computeRemaining());

    const timer = window.setInterval(() => {
      const next = computeRemaining();
      setTimeLeft(next);
      if (next <= 0) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [targetDate]);

  const { h, m, s } = formatTimeParts(timeLeft);

  return (
    <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
      {label && (
        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] hidden sm:inline">
          {label}
        </span>
      )}
      <div className="flex items-center gap-1.5 font-mono tabular-nums">
        {[
          { val: h, unit: t("flashSale.hours") },
          { val: m, unit: t("flashSale.minutes") },
          { val: s, unit: t("flashSale.seconds") },
        ].map((item, idx) => (
          <React.Fragment key={item.unit}>
            <div className="flex flex-col items-center">
              <span className="min-w-[34px] h-8 px-1.5 rounded-md bg-[var(--text-primary)] text-[var(--surface-0)] font-bold text-sm inline-flex items-center justify-center">
                {item.val}
              </span>
              <span className="text-[9px] font-semibold text-[var(--text-muted)] uppercase mt-0.5">
                {item.unit}
              </span>
            </div>
            {idx < 2 && (
              <span className="text-sm font-bold text-rose-500 self-start mt-1.5">
                :
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default FlashSaleCountdown;

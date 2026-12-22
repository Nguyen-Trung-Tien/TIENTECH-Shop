import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Gift,
  Sparkles,
  CheckCircle2,
  Calculator,
  ArrowRight,
  Lock,
  History,
  AlertTriangle,
} from "lucide-react";
import {
  LOYALTY_TIERS,
  POINT_VALUE_VND,
  EARN_UNIT_VND,
  MAX_POINTS_DISCOUNT_RATIO,
  getTierProgress,
} from "../../utils/loyaltyHelper";
import { formatCurrency } from "../../utils/format";
import {
  getLoyaltySummaryApi,
  getLoyaltyHistoryApi,
  listLoyaltyRewardsApi,
  redeemLoyaltyRewardApi,
} from "./loyaltyApi";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import AppPagination from "../../components/Pagination/Pagination";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

const TIER_ACCENTS = {
  Bronze: "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
  Silver: "text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20",
  Gold: "text-amber-600 dark:text-amber-300 bg-amber-500/15 border-amber-500/30",
  Platinum: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
};

const LoyaltyPage = () => {
  const { t, i18n } = useTranslation("features");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const user = useSelector((state) => state.user.user);
  const queryClient = useQueryClient();
  const [simulatedOrder, setSimulatedOrder] = useState(5000000);
  const [historyPage, setHistoryPage] = useState(1);

  useDocumentMeta({
    title: t("loyalty.title", "Chương trình Hạng Thành Viên & Đổi Điểm"),
    description: t(
      "loyalty.subtitle",
      "Tích lũy điểm thưởng trên mỗi đơn hàng và đổi ưu đãi độc quyền tại TIENTECH Shop.",
    ),
    canonicalPath: "/loyalty",
  });

  const summaryQuery = useQuery({
    queryKey: ["loyalty-summary"],
    enabled: Boolean(user),
    retry: 1,
    queryFn: async () => {
      const res = await getLoyaltySummaryApi();
      return res?.data ?? res ?? null;
    },
  });

  const historyQuery = useQuery({
    queryKey: ["loyalty-history", historyPage],
    enabled: Boolean(user),
    retry: 1,
    queryFn: async () => {
      const res = await getLoyaltyHistoryApi({ page: historyPage, limit: 8 });
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
    },
  });

  const rewardsQuery = useQuery({
    queryKey: ["loyalty-rewards"],
    retry: 1,
    queryFn: async () => {
      const res = await listLoyaltyRewardsApi();
      return res?.data ?? res ?? [];
    },
  });

  const redeemMutation = useMutation({
    mutationFn: (rewardId) => {
      const key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `redeem-${rewardId}-${Date.now()}`;
      return redeemLoyaltyRewardApi(rewardId, key);
    },
    onSuccess: (res) => {
      const voucherCode = res?.data?.voucherCode;
      showSuccessToast(
        voucherCode
          ? t("loyalty.redeemSuccessVoucher", { code: voucherCode })
          : t("loyalty.redeemSuccess"),
      );
      queryClient.invalidateQueries({ queryKey: ["loyalty-summary"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-history"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-rewards"] });
    },
    onError: (err) => {
      const code = err?.response?.data?.error?.code;
      showErrorToast(
        code === "INSUFFICIENT_POINTS"
          ? t("loyalty.errInsufficient")
          : code === "REWARD_OUT_OF_STOCK"
            ? t("loyalty.errOutOfStock")
            : t("loyalty.errGeneric"),
      );
    },
  });

  const userPoints = Number(summaryQuery.data?.points ?? user?.points ?? 0);
  const expiringPoints = Number(summaryQuery.data?.expiringPoints ?? 0);
  const expiringCutoffDays = Number(summaryQuery.data?.expiringCutoffDays ?? 30);
  const progress = getTierProgress(userPoints, summaryQuery.data?.rank || user?.rank);
  const rewards = Array.isArray(rewardsQuery.data) ? rewardsQuery.data : [];
  const historyItems = Array.isArray(historyQuery.data?.items)
    ? historyQuery.data.items
    : [];
  const historyTotalPages = Math.max(
    1,
    Number(historyQuery.data?.pagination?.totalPages) || 1,
  );
  const tierAccent = TIER_ACCENTS[progress.currentTier.name] || TIER_ACCENTS.Bronze;

  const estimatedEarn = Math.floor(Math.max(0, simulatedOrder) / EARN_UNIT_VND);
  const maxDiscount = Math.floor(
    Math.max(0, simulatedOrder) * MAX_POINTS_DISCOUNT_RATIO,
  );
  const maxPointsRedeem = Math.floor(maxDiscount / POINT_VALUE_VND);

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-8">
      <div className="container-custom space-y-6">
        {/* Precision Membership Card */}
        <section className="relative overflow-hidden rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-8 space-y-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.3] dark:opacity-[0.15]"
            style={{
              backgroundImage:
                "radial-gradient(var(--border-strong) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono font-bold uppercase tracking-wider ${tierAccent}`}
              >
                <Award className="size-3.5 shrink-0" aria-hidden="true" />
                <span>TIENTECH REWARDS</span>
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {user
                  ? t(progress.currentTier.labelKey, progress.currentTier.label)
                  : t("loyalty.guestTitle")}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] max-w-xl">
                {user
                  ? t(progress.currentTier.perkKey, progress.currentTier.perk)
                  : t("loyalty.guestSubtitle")}
              </p>
            </div>

            {user ? (
              <div className="rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] px-5 py-4 text-left sm:text-right shrink-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  {t("loyalty.currentPoints")}
                </p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                  {progress.points.toLocaleString(numLocale)}
                </p>
                <p className="text-xs font-mono tabular-nums text-[var(--text-secondary)] mt-0.5">
                  = {formatCurrency(progress.points * POINT_VALUE_VND)}
                </p>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-semibold text-xs sm:text-sm shrink-0 transition-colors"
              >
                <Lock className="size-4" aria-hidden="true" />
                <span>{t("loyalty.loginToView")}</span>
              </Link>
            )}
          </div>

          {user && (
            <div className="relative z-10 space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>{t(progress.currentTier.labelKey, progress.currentTier.label)}</span>
                <span className="font-mono tabular-nums">
                  {progress.nextTier
                    ? t("loyalty.pointsToNext", {
                        points: progress.pointsToNext.toLocaleString(numLocale),
                        tier: t(progress.nextTier.labelKey, progress.nextTier.label),
                      })
                    : t("loyalty.maxTierReached")}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Tier Benefits */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles
              className="size-4 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)] tracking-tight">
              {t("loyalty.tierBenefitsTitle")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {LOYALTY_TIERS.map((tier) => {
              const isCurrent = user && progress.currentTier.name === tier.name;
              return (
                <div
                  key={tier.name}
                  className={`p-4 sm:p-5 rounded-xl border transition-colors space-y-2.5 ${
                    isCurrent
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/40"
                      : "border-[var(--border-subtle)] bg-[var(--surface-1)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {t(tier.labelKey, tier.label)}
                    </span>
                    {isCurrent && (
                      <CheckCircle2
                        className="size-4 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-xs font-mono font-semibold tabular-nums text-[var(--text-muted)]">
                    {t("loyalty.fromPoints", { points: tier.minPoints.toLocaleString(numLocale) })}
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t(tier.perkKey, tier.perk)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Points Simulator */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator
                className="size-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("loyalty.simulatorTitle")}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {t("loyalty.simulatorDescPrefix", { earn: formatCurrency(EARN_UNIT_VND) })}{" "}
              <strong>{t("loyalty.simulatorOnePoint")}</strong>. {t("loyalty.simulatorDescMid")}{" "}
              <strong>{formatCurrency(POINT_VALUE_VND)}</strong>{" "}
              {t("loyalty.simulatorMaxRatio", { pct: Math.round(MAX_POINTS_DISCOUNT_RATIO * 100) })}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                {t("loyalty.orderValueLabel")}
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={simulatedOrder}
                onChange={(e) => setSimulatedOrder(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] font-mono font-bold tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  {t("loyalty.pointsEarnedLabel")}
                </p>
                <p className="text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  +{estimatedEarn.toLocaleString(numLocale)}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60">
                <p className="text-xs text-[var(--accent-primary)] font-semibold">
                  {t("loyalty.maxDiscountLabel")}
                </p>
                <p className="text-xl font-extrabold font-mono text-[var(--text-primary)] tabular-nums mt-0.5">
                  {formatCurrency(maxDiscount)}
                </p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  {t("loyalty.approxPoints", { points: maxPointsRedeem.toLocaleString(numLocale) })}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Gift className="size-4 text-rose-500" aria-hidden="true" />
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  {t("loyalty.howToUseTitle")}
                </h2>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="size-4 text-emerald-500 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("loyalty.perk1")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="size-4 text-emerald-500 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("loyalty.perk2")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="size-4 text-emerald-500 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("loyalty.perk3")}</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/flash-sale"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors"
              >
                <span>{t("loyalty.flashSaleCta")}</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/my-hub"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
              >
                {t("loyalty.myHubCta")}
              </Link>
            </div>
          </div>
        </section>

        {/* Rewards & History */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Gift className="size-4 text-amber-500" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("loyalty.rewardsTitle")}
              </h2>
            </div>
            {rewardsQuery.isLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-lg bg-[var(--surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : rewards.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--text-muted)] py-6 text-center">
                {t("loyalty.rewardsEmpty")}
              </p>
            ) : (
              <div className="space-y-2.5">
                {rewards.map((reward) => {
                  const canRedeem =
                    Boolean(user) &&
                    userPoints >= Number(reward.pointsCost) &&
                    Number(reward.stock) > 0;
                  return (
                    <div
                      key={reward.id}
                      className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {reward.title}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                          {t("loyalty.rewardMeta", {
                            points: Number(reward.pointsCost).toLocaleString(numLocale),
                            stock: reward.stock,
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canRedeem || redeemMutation.isPending}
                        onClick={() => redeemMutation.mutate(reward.id)}
                        className="h-8 px-3.5 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                      >
                        {t("loyalty.redeemNow")}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History
                className="size-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("loyalty.historyTitle")}
              </h2>
            </div>
            {expiringPoints > 0 && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {t("loyalty.expiringBanner", {
                    points: expiringPoints.toLocaleString(numLocale),
                    days: expiringCutoffDays,
                  })}
                </span>
              </div>
            )}
            {!user ? (
              <p className="text-xs sm:text-sm text-[var(--text-muted)] py-6 text-center">
                {t("loyalty.loginToViewHistory")}
              </p>
            ) : historyQuery.isLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-[var(--surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : historyItems.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--text-muted)] py-6 text-center">
                {t("loyalty.historyEmpty")}
              </p>
            ) : (
              <div className="space-y-2">
                {historyItems.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[var(--text-primary)] truncate">
                          {tx.description || tx.type}
                        </p>
                        {tx.type === "expire" && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-mono font-bold uppercase shrink-0">
                            {t("loyalty.expiredBadge")}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        {new Date(tx.createdAt).toLocaleDateString(numLocale)}
                      </p>
                    </div>
                    <span
                      className={`font-bold font-mono tabular-nums shrink-0 ${
                        Number(tx.points) >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {Number(tx.points) >= 0 ? `+${tx.points}` : tx.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <AppPagination
              page={historyPage}
              totalPages={historyTotalPages}
              onPageChange={setHistoryPage}
              loading={historyQuery.isLoading}
              className="flex items-center justify-center gap-1.5 pt-2"
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default LoyaltyPage;

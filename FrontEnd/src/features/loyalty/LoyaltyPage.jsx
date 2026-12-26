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
  Ticket,
  ShoppingBag,
  Copy,
  Check,
  ShoppingCart,
  Clock,
  Tag,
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
  getMyLoyaltyVouchersApi,
  listLoyaltyRewardsApi,
  redeemLoyaltyRewardApi,
} from "./loyaltyApi";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import AppPagination from "../../components/Pagination/Pagination";
import { Modal, Button } from "../../components/ui";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

const TIER_ACCENTS = {
  Bronze: "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
  Silver: "text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20",
  Gold: "text-amber-600 dark:text-amber-300 bg-amber-500/15 border-amber-500/30",
  Platinum: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
};

const HISTORY_FILTERS = [
  { id: "all", labelKey: "loyalty.filterAll" },
  { id: "earn", labelKey: "loyalty.filterEarn" },
  { id: "redeem", labelKey: "loyalty.filterRedeem" },
  { id: "adjust", labelKey: "loyalty.filterAdjust" },
  { id: "expire", labelKey: "loyalty.filterExpire" },
];

const VOUCHER_STATUS_FILTERS = [
  { id: "all", labelKey: "loyalty.filterAll" },
  { id: "available", labelKey: "loyalty.voucherStatusAvailable" },
  { id: "used", labelKey: "loyalty.voucherStatusUsed" },
  { id: "expired", labelKey: "loyalty.voucherStatusExpired" },
];

const formatVoucherBadge = (voucher, t) => {
  if (!voucher) return null;
  const val = Number(voucher.value || 0);
  if (voucher.type === "percentage") {
    return t("loyalty.discountPercent", { value: val });
  }
  return t("loyalty.discountFixed", { value: formatCurrency(val) });
};

const LoyaltyPage = () => {
  const { t, i18n } = useTranslation("features");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const user = useSelector((state) => state.user.user);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("rewards");
  const [simulatedOrder, setSimulatedOrder] = useState(5000000);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyType, setHistoryType] = useState("all");
  const [voucherFilter, setVoucherFilter] = useState("all");

  const [confirmReward, setConfirmReward] = useState(null);
  const [redeemResult, setRedeemResult] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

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
    queryKey: ["loyalty-history", historyPage, historyType],
    enabled: Boolean(user),
    retry: 1,
    queryFn: async () => {
      const params = { page: historyPage, limit: 8 };
      if (historyType !== "all") params.type = historyType;
      const res = await getLoyaltyHistoryApi(params);
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
    },
  });

  const myVouchersQuery = useQuery({
    queryKey: ["loyalty-my-vouchers"],
    enabled: Boolean(user),
    retry: 1,
    queryFn: async () => {
      const res = await getMyLoyaltyVouchersApi();
      const list = res?.data ?? res ?? [];
      return Array.isArray(list) ? list : [];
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
      const data = res?.data ?? res ?? {};
      setConfirmReward(null);
      setRedeemResult({
        voucherCode: data.voucherCode || null,
        rewardTitle: data.rewardTitle || confirmReward?.title || "",
        balanceAfter: data.balanceAfter,
        pointsSpent: confirmReward?.pointsCost || 0,
      });
      showSuccessToast(
        data.voucherCode
          ? t("loyalty.redeemSuccessVoucher", { code: data.voucherCode })
          : t("loyalty.redeemSuccess"),
      );
      queryClient.invalidateQueries({ queryKey: ["loyalty-summary"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-history"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-rewards"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-my-vouchers"] });
    },
    onError: (err) => {
      const code = err?.response?.data?.error?.code;
      showErrorToast(
        code === "INSUFFICIENT_POINTS"
          ? t("loyalty.errInsufficient")
          : code === "REWARD_OUT_OF_STOCK"
            ? t("loyalty.errOutOfStock")
            : code === "REWARD_VOUCHER_EXPIRED" || code === "REWARD_VOUCHER_INACTIVE"
              ? t("loyalty.errVoucherUnavailable")
              : t("loyalty.errGeneric"),
      );
    },
  });

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showSuccessToast(t("loyalty.copiedVoucherToast", { code }));
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2200);
    } catch {
      showErrorToast(t("loyalty.copyFailed"));
    }
  };

  const userPoints = Number(summaryQuery.data?.points ?? user?.points ?? 0);
  const expiringPoints = Number(summaryQuery.data?.expiringPoints ?? 0);
  const expiringCutoffDays = Number(summaryQuery.data?.expiringCutoffDays ?? 30);
  const progress = getTierProgress(userPoints, summaryQuery.data?.rank || user?.rank);
  const rewards = Array.isArray(rewardsQuery.data) ? rewardsQuery.data : [];
  const myVouchers = Array.isArray(myVouchersQuery.data) ? myVouchersQuery.data : [];
  const availableVouchersCount = myVouchers.filter((v) => v.status === "available").length;
  const filteredVouchers =
    voucherFilter === "all"
      ? myVouchers
      : myVouchers.filter((v) => v.status === voucherFilter);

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

  const txTypeMeta = (type) => {
    switch (type) {
      case "earn":
        return {
          label: t("loyalty.filterEarn"),
          cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        };
      case "redeem":
        return {
          label: t("loyalty.filterRedeem"),
          cls: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
        };
      case "adjust":
        return {
          label: t("loyalty.filterAdjust"),
          cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        };
      case "expire":
        return {
          label: t("loyalty.expiredBadge"),
          cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
        };
      default:
        return {
          label: type,
          cls: "bg-[var(--surface-2)] text-[var(--text-secondary)]",
        };
    }
  };

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-8">
      <div className="container-custom space-y-6">
        {/* Block 1: Precision Membership Card + Expiring Banner */}
        <section className="relative overflow-hidden rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-8 space-y-5">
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
            <div className="relative z-10 space-y-3 pt-2 border-t border-[var(--border-subtle)]">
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

              {expiringPoints > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      {t("loyalty.expiringBanner", {
                        points: expiringPoints.toLocaleString(numLocale),
                        days: expiringCutoffDays,
                      })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("rewards")}
                    className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    {t("loyalty.useNowCta")}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Block 2: 3-Step Visual Guide */}
        <section className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="size-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <h2 className="text-base font-extrabold text-[var(--text-primary)] tracking-tight">
                {t("loyalty.guideTitle")}
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {t("loyalty.guideRateSummary", {
                earn: formatCurrency(EARN_UNIT_VND),
                value: formatCurrency(POINT_VALUE_VND),
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {[
              {
                step: "01",
                icon: ShoppingBag,
                title: t("loyalty.step1Title"),
                desc: t("loyalty.step1Desc", { earn: formatCurrency(EARN_UNIT_VND) }),
                accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
              },
              {
                step: "02",
                icon: Gift,
                title: t("loyalty.step2Title"),
                desc: t("loyalty.step2Desc", {
                  value: formatCurrency(POINT_VALUE_VND),
                  pct: Math.round(MAX_POINTS_DISCOUNT_RATIO * 100),
                }),
                accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
              },
              {
                step: "03",
                icon: Ticket,
                title: t("loyalty.step3Title"),
                desc: t("loyalty.step3Desc"),
                accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center justify-center size-8 rounded-lg ${item.accent}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[var(--text-muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Block 3: 3-Tab Loyalty Hub */}
        <section className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
          <div
            role="tablist"
            aria-label={t("loyalty.title")}
            className="flex items-center gap-1 p-2 border-b border-[var(--border-subtle)] bg-[var(--surface-0)]/60 overflow-x-auto"
          >
            {[
              {
                id: "rewards",
                icon: Gift,
                label: t("loyalty.tabRewards"),
                count: rewards.length,
              },
              {
                id: "vouchers",
                icon: Ticket,
                label: t("loyalty.tabMyVouchers"),
                count: user ? availableVouchersCount : 0,
              },
              {
                id: "history",
                icon: History,
                label: t("loyalty.tabHistory"),
                count: null,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[var(--accent-primary)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.count !== null && tab.count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-[var(--surface-2)] text-[var(--text-primary)]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6">
            {/* TAB 1: REWARDS CATALOG */}
            {activeTab === "rewards" && (
              <div className="space-y-4">
                {rewardsQuery.isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-44 rounded-xl bg-[var(--surface-2)] animate-pulse"
                      />
                    ))}
                  </div>
                ) : rewards.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <Gift
                      className="size-10 mx-auto text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[var(--text-muted)]">
                      {t("loyalty.rewardsEmpty")}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {rewards.map((reward) => {
                      const cost = Number(reward.pointsCost || 0);
                      const stock = Number(reward.stock || 0);
                      const missingPoints = Math.max(0, cost - userPoints);
                      const outOfStock = stock <= 0;
                      const canRedeem = Boolean(user) && !outOfStock && missingPoints === 0;
                      const voucherBadge = formatVoucherBadge(reward.voucher, t);
                      const minOrder = Number(reward.voucher?.minOrderValue || 0);

                      return (
                        <div
                          key={reward.id}
                          className="rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] p-4 flex flex-col justify-between gap-4 hover:border-[var(--accent-primary)]/50 transition-colors"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              {voucherBadge ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] text-xs font-bold font-mono">
                                  <Tag className="size-3" aria-hidden="true" />
                                  {voucherBadge}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold">
                                  <Gift className="size-3" aria-hidden="true" />
                                  {t("loyalty.physicalGiftBadge")}
                                </span>
                              )}
                              <span
                                className={`text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full ${
                                  outOfStock
                                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold"
                                    : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                                }`}
                              >
                                {outOfStock
                                  ? t("loyalty.outOfStockBadge")
                                  : t("loyalty.stockLeft", { count: stock })}
                              </span>
                            </div>

                            <div>
                              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
                                {reward.title}
                              </h3>
                              {reward.description && (
                                <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                                  {reward.description}
                                </p>
                              )}
                            </div>

                            {reward.voucher && (
                              <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--text-muted)]">
                                <span className="px-2 py-0.5 rounded bg-[var(--surface-1)] border border-[var(--border-subtle)]">
                                  {minOrder > 0
                                    ? t("loyalty.minOrderBadge", {
                                        amount: formatCurrency(minOrder),
                                      })
                                    : t("loyalty.noMinOrder")}
                                </span>
                                {reward.voucher.type === "percentage" &&
                                  Number(reward.voucher.maxDiscount || 0) > 0 && (
                                    <span className="px-2 py-0.5 rounded bg-[var(--surface-1)] border border-[var(--border-subtle)]">
                                      {t("loyalty.maxDiscountBadge", {
                                        amount: formatCurrency(reward.voucher.maxDiscount),
                                      })}
                                    </span>
                                  )}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                            <div>
                              <p className="text-base font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                                {cost.toLocaleString(numLocale)}{" "}
                                <span className="text-xs font-semibold">
                                  {t("loyalty.pointsUnit")}
                                </span>
                              </p>
                              {user && missingPoints > 0 && !outOfStock && (
                                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                                  {t("loyalty.missingPoints", {
                                    points: missingPoints.toLocaleString(numLocale),
                                  })}
                                </p>
                              )}
                            </div>

                            {user ? (
                              <button
                                type="button"
                                disabled={!canRedeem || redeemMutation.isPending}
                                onClick={() => setConfirmReward(reward)}
                                className="h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                              >
                                {outOfStock
                                  ? t("loyalty.outOfStockBadge")
                                  : t("loyalty.redeemNow")}
                              </button>
                            ) : (
                              <Link
                                to="/login"
                                className="inline-flex items-center h-9 px-3.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                              >
                                {t("loyalty.loginShort")}
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: MY REDEEMED VOUCHERS WALLET */}
            {activeTab === "vouchers" && (
              <div className="space-y-4">
                {!user ? (
                  <div className="py-10 text-center space-y-3">
                    <Lock
                      className="size-9 mx-auto text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[var(--text-secondary)]">
                      {t("loyalty.loginToViewVouchers")}
                    </p>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold"
                    >
                      {t("loyalty.loginToView")}
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {VOUCHER_STATUS_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setVoucherFilter(f.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            voucherFilter === f.id
                              ? "bg-[var(--accent-primary)] text-white"
                              : "bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {t(f.labelKey)}
                        </button>
                      ))}
                    </div>

                    {myVouchersQuery.isLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {[1, 2].map((i) => (
                          <div
                            key={i}
                            className="h-32 rounded-xl bg-[var(--surface-2)] animate-pulse"
                          />
                        ))}
                      </div>
                    ) : filteredVouchers.length === 0 ? (
                      <div className="py-10 text-center space-y-3">
                        <Ticket
                          className="size-10 mx-auto text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        <p className="text-sm text-[var(--text-secondary)]">
                          {t("loyalty.myVouchersEmpty")}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab("rewards")}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Gift className="size-3.5" aria-hidden="true" />
                          {t("loyalty.exploreRewardsCta")}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {filteredVouchers.map((v) => {
                          const isAvailable = v.status === "available";
                          const isUsed = v.status === "used";
                          const badge = formatVoucherBadge(v, t);
                          return (
                            <div
                              key={v.id}
                              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                                isAvailable
                                  ? "bg-[var(--surface-0)] border-[var(--border-subtle)]"
                                  : "bg-[var(--surface-0)]/50 border-[var(--border-subtle)] opacity-70"
                              }`}
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                                      {v.name || v.code}
                                    </p>
                                    {badge && (
                                      <p className="text-xs font-mono font-bold text-[var(--accent-primary)] mt-0.5">
                                        {badge}
                                        {Number(v.minOrderValue) > 0
                                          ? ` · ${t("loyalty.minOrderBadge", {
                                              amount: formatCurrency(v.minOrderValue),
                                            })}`
                                          : ""}
                                      </p>
                                    )}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                                      isAvailable
                                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                        : isUsed
                                          ? "bg-slate-500/15 text-slate-500"
                                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                    }`}
                                  >
                                    {isAvailable
                                      ? t("loyalty.voucherStatusAvailable")
                                      : isUsed
                                        ? t("loyalty.voucherStatusUsed")
                                        : t("loyalty.voucherStatusExpired")}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--surface-1)] border border-dashed border-[var(--border-strong)]">
                                  <code className="text-xs sm:text-sm font-mono font-bold text-[var(--text-primary)] truncate">
                                    {v.code}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCode(v.code)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer shrink-0"
                                  >
                                    {copiedCode === v.code ? (
                                      <>
                                        <Check className="size-3.5" aria-hidden="true" />
                                        {t("loyalty.copied")}
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="size-3.5" aria-hidden="true" />
                                        {t("loyalty.copyCode")}
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] pt-1">
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Clock className="size-3.5" aria-hidden="true" />
                                  {t("loyalty.validUntil", {
                                    date: v.endDate
                                      ? new Date(v.endDate).toLocaleDateString(numLocale)
                                      : "—",
                                  })}
                                </span>
                                {isAvailable && (
                                  <Link
                                    to="/cart"
                                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                                  >
                                    <ShoppingCart className="size-3.5" aria-hidden="true" />
                                    {t("loyalty.useAtCart")}
                                  </Link>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: POINTS HISTORY */}
            {activeTab === "history" && (
              <div className="space-y-4">
                {!user ? (
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] py-8 text-center">
                    {t("loyalty.loginToViewHistory")}
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {HISTORY_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setHistoryType(f.id);
                            setHistoryPage(1);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            historyType === f.id
                              ? "bg-[var(--accent-primary)] text-white"
                              : "bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {t(f.labelKey)}
                        </button>
                      ))}
                    </div>

                    {historyQuery.isLoading ? (
                      <div className="space-y-2.5">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="h-14 rounded-lg bg-[var(--surface-2)] animate-pulse"
                          />
                        ))}
                      </div>
                    ) : historyItems.length === 0 ? (
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] py-8 text-center">
                        {t("loyalty.historyEmpty")}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {historyItems.map((tx) => {
                          const meta = txTypeMeta(tx.type);
                          const pts = Number(tx.points || 0);
                          return (
                            <div
                              key={tx.id}
                              className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase shrink-0 ${meta.cls}`}
                                  >
                                    {meta.label}
                                  </span>
                                  <p className="font-semibold text-[var(--text-primary)] truncate">
                                    {tx.description || tx.type}
                                  </p>
                                </div>
                                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                                  {new Date(tx.createdAt).toLocaleString(numLocale)}
                                  {tx.balanceAfter != null && (
                                    <span>
                                      {" · "}
                                      {t("loyalty.balanceAfterLabel", {
                                        balance: Number(tx.balanceAfter).toLocaleString(numLocale),
                                      })}
                                    </span>
                                  )}
                                </p>
                              </div>
                              <span
                                className={`font-bold font-mono tabular-nums shrink-0 ${
                                  pts >= 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                {pts >= 0 ? `+${pts.toLocaleString(numLocale)}` : pts.toLocaleString(numLocale)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <AppPagination
                      page={historyPage}
                      totalPages={historyTotalPages}
                      onPageChange={setHistoryPage}
                      loading={historyQuery.isLoading}
                      className="flex items-center justify-center gap-1.5 pt-2"
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Block 4: Tier Benefits & Points Simulator */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Award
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
                    {t("loyalty.fromPoints", {
                      points: tier.minPoints.toLocaleString(numLocale),
                    })}
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t(tier.perkKey, tier.perk)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Points Simulator + Quick CTAs */}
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
              <strong>{t("loyalty.simulatorOnePoint")}</strong>.{" "}
              {t("loyalty.simulatorDescMid")}{" "}
              <strong>{formatCurrency(POINT_VALUE_VND)}</strong>{" "}
              {t("loyalty.simulatorMaxRatio", {
                pct: Math.round(MAX_POINTS_DISCOUNT_RATIO * 100),
              })}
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
                  {t("loyalty.approxPoints", {
                    points: maxPointsRedeem.toLocaleString(numLocale),
                  })}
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
      </div>

      {/* Confirm Redeem Modal */}
      <Modal
        isOpen={Boolean(confirmReward)}
        onClose={() => !redeemMutation.isPending && setConfirmReward(null)}
        title={t("loyalty.confirmRedeemTitle")}
        subtitle={t("loyalty.confirmRedeemSubtitle")}
        size="sm"
        loading={redeemMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmReward(null)}
              disabled={redeemMutation.isPending}
            >
              {t("loyalty.cancelBtn")}
            </Button>
            <Button
              type="button"
              loading={redeemMutation.isPending}
              onClick={() => confirmReward && redeemMutation.mutate(confirmReward.id)}
            >
              {t("loyalty.confirmRedeemBtn")}
            </Button>
          </>
        }
      >
        {confirmReward && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-1">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {confirmReward.title}
              </p>
              {formatVoucherBadge(confirmReward.voucher, t) && (
                <p className="text-xs font-mono font-semibold text-[var(--accent-primary)]">
                  {formatVoucherBadge(confirmReward.voucher, t)}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">
                  {t("loyalty.currentBalanceLabel")}
                </span>
                <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                  {userPoints.toLocaleString(numLocale)} {t("loyalty.pointsUnit")}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">
                  {t("loyalty.pointsToDeductLabel")}
                </span>
                <span className="font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  -{Number(confirmReward.pointsCost || 0).toLocaleString(numLocale)}{" "}
                  {t("loyalty.pointsUnit")}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="font-semibold text-[var(--text-primary)]">
                  {t("loyalty.balanceAfterConfirmLabel")}
                </span>
                <span className="font-mono font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {Math.max(0, userPoints - Number(confirmReward.pointsCost || 0)).toLocaleString(
                    numLocale,
                  )}{" "}
                  {t("loyalty.pointsUnit")}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Redeem Success Modal */}
      <Modal
        isOpen={Boolean(redeemResult)}
        onClose={() => setRedeemResult(null)}
        title={t("loyalty.redeemDoneTitle")}
        subtitle={redeemResult?.rewardTitle}
        size="sm"
        footer={
          <>
            {redeemResult?.voucherCode && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRedeemResult(null);
                  setActiveTab("vouchers");
                }}
              >
                {t("loyalty.viewMyVouchersBtn")}
              </Button>
            )}
            <Link
              to="/cart"
              onClick={() => setRedeemResult(null)}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors"
            >
              <ShoppingCart className="size-4" aria-hidden="true" />
              {t("loyalty.useAtCart")}
            </Link>
          </>
        }
      >
        {redeemResult && (
          <div className="space-y-4 text-center">
            <div className="mx-auto size-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {t("loyalty.redeemDoneDesc", {
                balance: Number(redeemResult.balanceAfter ?? 0).toLocaleString(numLocale),
              })}
            </p>
            {redeemResult.voucherCode && (
              <div className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-dashed border-[var(--accent-primary)] space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  {t("loyalty.yourPersonalVoucherCode")}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <code className="text-base sm:text-lg font-mono font-extrabold text-[var(--accent-primary)]">
                    {redeemResult.voucherCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(redeemResult.voucherCode)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] text-xs font-bold cursor-pointer"
                  >
                    {copiedCode === redeemResult.voucherCode ? (
                      <>
                        <Check className="size-3.5" aria-hidden="true" />
                        {t("loyalty.copied")}
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        {t("loyalty.copyCode")}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LoyaltyPage;

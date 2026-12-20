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

const TIER_STYLES = {
  Bronze: "from-amber-700 to-orange-600",
  Silver: "from-slate-500 to-slate-700",
  Gold: "from-yellow-500 to-amber-600",
  Platinum: "from-cyan-500 to-blue-600",
};

const LoyaltyPage = () => {
  const { t } = useTranslation("features");
  const user = useSelector((state) => state.user.user);
  const queryClient = useQueryClient();
  const [simulatedOrder, setSimulatedOrder] = useState(5000000);
  const [historyPage, setHistoryPage] = useState(1);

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
          ? `Đổi thưởng thành công! Mã voucher: ${voucherCode}`
          : "Đổi thưởng thành công!",
      );
      queryClient.invalidateQueries({ queryKey: ["loyalty-summary"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-history"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-rewards"] });
    },
    onError: (err) => {
      const code = err?.response?.data?.error?.code;
      showErrorToast(
        code === "INSUFFICIENT_POINTS"
          ? "Bạn chưa đủ điểm để đổi phần thưởng này."
          : code === "REWARD_OUT_OF_STOCK"
            ? "Phần thưởng đã hết lượt đổi."
            : "Không thể đổi thưởng lúc này.",
      );
    },
  });

  const userPoints = Number(summaryQuery.data?.points ?? user?.points ?? 0);
  const expiringPoints = Number(summaryQuery.data?.expiringPoints ?? 0);
  const expiringCutoffDays = Number(summaryQuery.data?.expiringCutoffDays ?? 30);
  const progress = getTierProgress(userPoints, summaryQuery.data?.rank || user?.rank);
  const rewards = Array.isArray(rewardsQuery.data) ? rewardsQuery.data : [];
  const historyItems = Array.isArray(historyQuery.data?.items) ? historyQuery.data.items : [];
  const historyTotalPages = Math.max(1, Number(historyQuery.data?.pagination?.totalPages) || 1);
  const heroGradient = TIER_STYLES[progress.currentTier.name] || TIER_STYLES.Bronze;

  const estimatedEarn = Math.floor(Math.max(0, simulatedOrder) / EARN_UNIT_VND);
  const maxDiscount = Math.floor(Math.max(0, simulatedOrder) * MAX_POINTS_DISCOUNT_RATIO);
  const maxPointsRedeem = Math.floor(maxDiscount / POINT_VALUE_VND);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Member Card */}
      <section className={`rounded-3xl bg-gradient-to-br ${heroGradient} text-white p-6 sm:p-10 shadow-xl space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
              <Award className="size-3.5" />
              TienTech Rewards
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              {user ? progress.currentTier.label : "Chương trình Hạng Thành Viên"}
            </h1>
            <p className="text-sm text-white/90 max-w-xl">
              {user
                ? progress.currentTier.perk
                : "Đăng nhập để xem điểm tích lũy, theo dõi tiến trình thăng hạng và đổi ưu đãi trực tiếp khi thanh toán."}
            </p>
          </div>

          {user ? (
            <div className="rounded-2xl bg-white/15 backdrop-blur-sm px-5 py-4 text-left sm:text-right shrink-0">
              <p className="text-xs uppercase tracking-wider text-white/80">Điểm hiện có</p>
              <p className="text-3xl sm:text-4xl font-black tabular-nums">
                {progress.points.toLocaleString("vi-VN")}
              </p>
              <p className="text-xs text-white/85 mt-0.5">
                ≈ {formatCurrency(progress.points * POINT_VALUE_VND)}
              </p>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 shrink-0"
            >
              <Lock className="size-4" />
              Đăng nhập xem điểm
            </Link>
          )}
        </div>

        {user && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-white/90">
              <span>{progress.currentTier.label}</span>
              <span>
                {progress.nextTier
                  ? `Còn ${progress.pointsToNext.toLocaleString("vi-VN")} điểm lên ${progress.nextTier.label}`
                  : "Bạn đã đạt hạng cao nhất"}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${progress.progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Tier Benefits */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Đặc quyền 4 hạng thành viên
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LOYALTY_TIERS.map((tier) => {
            const isCurrent = user && progress.currentTier.name === tier.name;
            return (
              <div
                key={tier.name}
                className={`p-5 rounded-2xl border transition-all space-y-3 ${
                  isCurrent
                    ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 shadow-sm"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900 dark:text-white">{tier.label}</span>
                  {isCurrent && <CheckCircle2 className="size-5 text-blue-600 dark:text-blue-400" />}
                </div>
                <p className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  Từ {tier.minPoints.toLocaleString("vi-VN")} điểm
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tier.perk}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Points Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="size-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tính nhanh điểm thưởng</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Mỗi {formatCurrency(EARN_UNIT_VND)} chi tiêu tích được <strong>1 điểm</strong>.
            Mỗi điểm có giá trị <strong>{formatCurrency(POINT_VALUE_VND)}</strong> (tối đa{" "}
            {Math.round(MAX_POINTS_DISCOUNT_RATIO * 100)}% giá trị đơn hàng).
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Giá trị đơn hàng dự kiến (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={simulatedOrder}
              onChange={(e) => setSimulatedOrder(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Điểm tích thêm</p>
              <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                +{estimatedEarn.toLocaleString("vi-VN")}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">Giảm tối đa bằng điểm</p>
              <p className="text-xl font-black text-blue-700 dark:text-blue-300 tabular-nums">
                {formatCurrency(maxDiscount)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                (~{maxPointsRedeem.toLocaleString("vi-VN")} điểm)
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="size-5 text-rose-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Dùng điểm khi mua sắm</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                <span>Điểm tự động cộng vào tài khoản ngay khi đơn hàng giao thành công.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                <span>Có thể kết hợp điểm thưởng cùng mã giảm giá (voucher) ngay tại bước thanh toán.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                <span>Theo dõi bảo hành, thu cũ đổi mới và cảnh báo giá tại Trung tâm Quyền lợi.</span>
              </li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/flash-sale"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Săn Flash Sale
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/my-hub"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Trung tâm Quyền lợi
            </Link>
          </div>
        </div>
      </section>

      {/* Rewards & History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Gift className="size-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Đổi điểm lấy ưu đãi</h2>
          </div>
          {rewardsQuery.isLoading ? (
            <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
          ) : rewards.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Hiện chưa có phần thưởng đổi điểm nào đang mở.
            </p>
          ) : (
            <div className="space-y-3">
              {rewards.map((reward) => {
                const canRedeem = Boolean(user) && userPoints >= Number(reward.pointsCost) && Number(reward.stock) > 0;
                return (
                  <div key={reward.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{reward.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {Number(reward.pointsCost).toLocaleString("vi-VN")} điểm • Còn {reward.stock} lượt
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canRedeem || redeemMutation.isPending}
                      onClick={() => redeemMutation.mutate(reward.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      Đổi ngay
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="size-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Lịch sử điểm gần đây</h2>
          </div>
          {expiringPoints > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Bạn có <strong>{expiringPoints.toLocaleString("vi-VN")} điểm</strong> sắp hết hạn trong vòng {expiringCutoffDays} ngày tới.
              </span>
            </div>
          )}
          {!user ? (
            <p className="text-sm text-slate-500 py-6 text-center">Đăng nhập để xem lịch sử cộng / trừ điểm.</p>
          ) : historyQuery.isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
          ) : historyItems.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Bạn chưa có giao dịch điểm thưởng nào.
            </p>
          ) : (
            <div className="space-y-2.5">
              {historyItems.map((tx) => (
                <div key={tx.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{tx.description || tx.type}</p>
                      {tx.type === "expire" && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase shrink-0">
                          Hết hạn
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                  <span className={`font-bold tabular-nums shrink-0 ${Number(tx.points) >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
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
  );
};

export default LoyaltyPage;

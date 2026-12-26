import { useTranslation } from "react-i18next";
import React from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  X,
  Edit3,
  Lock,
  Award,
  Star,
  Calendar,
  User,
  Package,
  MapPin,
  Heart,
  ShieldCheck,
} from "lucide-react";
import { Button } from "../../../components/ui";
import { getTierProgress, LOYALTY_TIERS } from "../../../utils/loyaltyHelper";
import { getRankConfig } from "./profileConstants";

const RankBadgeIcon = ({ iconType }) => {
  if (iconType === "star") return <Star className="size-3" aria-hidden="true" />;
  if (iconType === "award") return <Award className="size-3" aria-hidden="true" />;
  return <User className="size-3" aria-hidden="true" />;
};

const ProfileHeroCard = ({
  user,
  formData,
  isEditing,
  onToggleEdit,
  onOpenAvatarModal,
  onOpenPasswordModal,
  onSwitchTab,
}) => {
  const { t, i18n } = useTranslation("auth");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const rankConfig = getRankConfig(user?.rank);
  const tierInfo = getTierProgress(user?.points, user?.rank);

  return (
    <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] shadow-xs overflow-hidden">
      <div className="h-1 w-full bg-[var(--accent-primary)]" />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Identity + Actions Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onOpenAvatarModal}
              title={t("profilePage.changeAvatarTitle")}
              aria-label={t("profilePage.changeAvatarTitle")}
              className="group relative size-20 sm:size-[84px] rounded-xl border border-[var(--border-subtle)] overflow-hidden bg-[var(--surface-0)] shrink-0 cursor-pointer"
            >
              <img
                src={formData.avatar || "/images/no-image.png"}
                alt={formData.username}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute inset-0 bg-slate-950/55 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="text-white size-5 mb-0.5" aria-hidden="true" />
                <span className="text-[10px] font-semibold text-white">
                  {t("profilePage.changeAvatarShort")}
                </span>
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight break-words [overflow-wrap:anywhere]">
                  {formData.username || t("profilePage.defaultUser")}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${rankConfig.badgeBg}`}
                >
                  <RankBadgeIcon iconType={rankConfig.iconType} />
                  {t(rankConfig.labelKey, rankConfig.fallbackLabel)}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm text-[var(--text-secondary)]">
                <span className="break-all">{formData.email}</span>
                {user?.isActive !== false && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    {t("profilePage.verifiedEmailBadge")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Button
              variant={isEditing ? "secondary" : "primary"}
              size="sm"
              className="flex-1 sm:flex-initial h-10 px-4 rounded-xl font-semibold"
              icon={isEditing ? X : Edit3}
              onClick={onToggleEdit}
            >
              {isEditing ? t("profilePage.cancelEdit") : t("profilePage.editProfile")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-initial h-10 px-4 rounded-xl font-semibold"
              icon={Lock}
              onClick={onOpenPasswordModal}
            >
              {t("profilePage.changePwdBtn")}
            </Button>
          </div>
        </div>

        {/* 3 Crisp Stat Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center gap-3 min-w-0">
            <span className="size-10 rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Award className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)] truncate">
                {t("profilePage.memberRankLabel")}
              </p>
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                {user?.rank || t("profilePage.defaultRank")}
              </p>
            </div>
          </div>

          <Link
            to="/loyalty"
            className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] hover:border-emerald-500/50 flex items-center gap-3 min-w-0 transition-colors"
          >
            <span className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Star className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)] truncate">
                {t("profilePage.pointsLabel")}
              </p>
              <p className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {(user?.points || 0).toLocaleString(numLocale)} PTS
              </p>
            </div>
          </Link>

          <div className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center gap-3 min-w-0">
            <span className="size-10 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Calendar className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)] truncate">
                {t("profilePage.joinedSinceLabel")}
              </p>
              <p className="text-sm font-bold font-mono text-[var(--text-primary)] tabular-nums truncate">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString(numLocale)
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Loyalty Tier Progress Bar */}
        <div className="p-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {t("profilePage.tierProgress", { tier: tierInfo.currentTier.label })}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-semibold tabular-nums shrink-0">
                {tierInfo.points.toLocaleString(numLocale)} PTS
              </span>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              {tierInfo.nextTier
                ? t("profilePage.pointsNeededForNext", {
                    points: tierInfo.pointsToNext.toLocaleString(numLocale),
                    tier: tierInfo.nextTier.label,
                  })
                : t("profilePage.maxTierMessage")}
            </span>
          </div>

          <div className="w-full h-2 bg-[var(--surface-2)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent-primary)] rounded-full transition-all duration-500"
              style={{ width: `${tierInfo.progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] flex-wrap gap-2">
            {LOYALTY_TIERS.map((tier) => (
              <span
                key={tier.name}
                className={
                  tier.name === tierInfo.currentTier.name
                    ? "text-[var(--accent-primary)] font-bold"
                    : ""
                }
              >
                {tier.name} ({tier.minPoints.toLocaleString(numLocale)})
              </span>
            ))}
          </div>
        </div>

        {/* Quick Ecosystem Shortcuts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Link
            to="/orders"
            className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-0)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <Package className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("profilePage.shortcuts.orders")}</span>
          </Link>
          <Link
            to="/loyalty"
            className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-0)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <Award className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("profilePage.shortcuts.loyalty")}</span>
          </Link>
          {onSwitchTab ? (
            <button
              type="button"
              onClick={() => onSwitchTab("address")}
              className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-0)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("profilePage.shortcuts.address")}</span>
            </button>
          ) : (
            <Link
              to="/profile?tab=address"
              className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-0)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
            >
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("profilePage.shortcuts.address")}</span>
            </Link>
          )}
          <Link
            to="/wishlist"
            className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-0)] text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <Heart className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("profilePage.shortcuts.wishlist")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeroCard;

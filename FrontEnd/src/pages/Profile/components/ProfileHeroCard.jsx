import { useTranslation } from "react-i18next";
import React from "react";
import {
  Camera,
  X,
  Edit3,
  Lock,
  Award,
  Star,
  Calendar,
  User,
} from "lucide-react";
import { Button } from "../../../components/ui";
import { getTierProgress, LOYALTY_TIERS } from "../../../utils/loyaltyHelper";
import { getRankConfig } from "./profileConstants";

const RankBadgeIcon = ({ iconType }) => {
  if (iconType === "star") return <Star className="size-3" />;
  if (iconType === "award") return <Award className="size-3" />;
  return <User className="size-3" />;
};

const ProfileHeroCard = ({
  user,
  formData,
  isEditing,
  onToggleEdit,
  onOpenAvatarModal,
  onOpenPasswordModal,
}) => {
  const { t } = useTranslation("auth");
  const rankConfig = getRankConfig(user?.rank);
  const tierInfo = getTierProgress(user?.points, user?.rank);

  return (
    <div className="bg-white dark:bg-[#111c33] rounded-2xl border border-slate-200/80 dark:border-slate-700/70 shadow-xs overflow-hidden">
      {/* Subtle Top Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Identity + Actions Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onOpenAvatarModal}
              title={t("profilePage.changeAvatarTitle")}
              aria-label={t("profilePage.changeAvatarTitle")}
              className="group relative size-20 sm:size-[88px] rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 cursor-pointer shadow-xs"
            >
              <img
                src={formData.avatar || "/images/no-image.png"}
                alt={formData.username}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute inset-0 bg-slate-950/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="text-white size-5 mb-0.5" />
                <span className="text-[10px] font-semibold text-white">Đổi ảnh</span>
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight break-words [overflow-wrap:anywhere]">
                  {formData.username || t("profilePage.defaultUser")}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${rankConfig.badgeBg}`}
                >
                  <RankBadgeIcon iconType={rankConfig.iconType} />
                  {rankConfig.label}
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 break-all">
                {formData.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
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
              className="flex-1 sm:flex-initial h-10 px-4 rounded-xl font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              icon={Lock}
              onClick={onOpenPasswordModal}
            >
              {t("profilePage.changePwdBtn")}
            </Button>
          </div>
        </div>

        {/* 3 Crisp Stat Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center gap-3 min-w-0">
            <span className="size-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Award className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {t("profilePage.memberRankLabel")}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {user?.rank || t("profilePage.defaultRank")}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center gap-3 min-w-0">
            <span className="size-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Star className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {t("profilePage.pointsLabel")}
              </p>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                {(user?.points || 0).toLocaleString()} PTS
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center gap-3 min-w-0">
            <span className="size-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Calendar className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {t("profilePage.joinedSinceLabel")}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums truncate">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("vi-VN")
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Compact Loyalty Tier Progress Bar */}
        <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-800 dark:text-white truncate">
                {t("profilePage.tierProgress", { tier: tierInfo.currentTier.label })}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold tabular-nums shrink-0">
                {tierInfo.points.toLocaleString()} PTS
              </span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {tierInfo.nextTier
                ? `Cần thêm ${tierInfo.pointsToNext.toLocaleString()} điểm để lên ${tierInfo.nextTier.label}`
                : "Bạn đang ở hạng thành viên cao nhất!"}
            </span>
          </div>

          <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${tierInfo.progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 flex-wrap gap-2">
            {LOYALTY_TIERS.map((tier) => (
              <span
                key={tier.name}
                className={
                  tier.name === tierInfo.currentTier.name
                    ? "text-blue-600 dark:text-blue-400 font-semibold"
                    : ""
                }
              >
                {tier.name} ({tier.minPoints.toLocaleString()})
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeroCard;

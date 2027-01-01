import { useTranslation } from "react-i18next";
import React, { useState, useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ErrorState } from "../../../components/shared";
import { hasPermission, PERMISSIONS } from "../../../utils/rbac";
import {
  SlidersHorizontal,
  Activity,
  Mail,
  CreditCard,
  Globe,
  Shield,
  Zap,
  RefreshCw,
  Save,
  Search,
  X,
} from "lucide-react";
import {
  getAllSettingsAdminApi,
  updateSettingAdminApi,
  bulkUpdateSettingsAdminApi,
  toggleOtpSettingAdminApi,
  flushRedisCacheAdminApi,
  getSystemHealthAdminApi,
} from "../../../api/systemSettingApi";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import { useTheme } from "../../../context/useTheme";
import { useSystemSettings } from "../../../context/useSystemSettings";
import { showErrorToast, showSuccessToast, showInfoToast } from "../../../utils/toastHelper";
import AdminPageShell from "../../components/AdminPageShell";
import VectorIndexCard from "./VectorIndexCard";
import { ConfirmModal } from "../../../components/ui";
import { useUnsavedChangesGuard } from "../../../hooks/useUnsavedChangesGuard";
import { SETTING_CATEGORY_TABS } from "./components/settingsConstants";
import SystemSettingsStats from "./components/SystemSettingsStats";
import SettingFieldCard from "./components/SettingFieldCard";
import SystemHealthSidebar from "./components/SystemHealthSidebar";

const TabIcon = ({ iconType }) => {
  switch (iconType) {
    case "activity":
      return <Activity className="size-3.5 shrink-0" />;
    case "mail":
      return <Mail className="size-3.5 shrink-0" />;
    case "credit":
      return <CreditCard className="size-3.5 shrink-0" />;
    case "globe":
      return <Globe className="size-3.5 shrink-0" />;
    case "shield":
      return <Shield className="size-3.5 shrink-0" />;
    case "zap":
      return <Zap className="size-3.5 shrink-0" />;
    default:
      return <SlidersHorizontal className="size-3.5 shrink-0" />;
  }
};

const SystemSettingsPage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [flushingCache, setFlushingCache] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "all";
  const searchQuery = searchParams.get("q") || "";
  const currentUserRole = useSelector((state) => state?.user?.user?.role);
  const isRoot = hasPermission(currentUserRole, PERMISSIONS.SETTINGS_SECURITY_MANAGE);
  const ROOT_ONLY_KEYS = useMemo(() => new Set(["REQUIRE_OTP_VERIFICATION", "MAX_LOGIN_ATTEMPTS", "OTP_EXPIRES_MINUTES", "MAINTENANCE_MODE", "MAINTENANCE_MESSAGE"]), []);
  const isRootOnlyKey = useCallback((k) => ROOT_ONLY_KEYS.has(String(k || "").toUpperCase()) || /(SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY|WEBHOOK_KEY)/i.test(String(k || "")), [ROOT_ONLY_KEYS]);
  const setActiveTab = useCallback((tab) => {
    const next = new URLSearchParams(searchParams);
    if (!tab || tab === "all") next.delete("tab"); else next.set("tab", tab);
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const setSearchQuery = useCallback((q) => {
    const next = new URLSearchParams(searchParams);
    if (!q) next.delete("q"); else next.set("q", q);
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const [showFlushModal, setShowFlushModal] = useState(false);
  const [pendingMaintenanceItem, setPendingMaintenanceItem] = useState(null);

  const [formValues, setFormValues] = useState({});
  const [initialValues, setInitialValues] = useState({});

  const isDirty = useMemo(
    () => Object.keys(formValues).some((k) => formValues[k] !== initialValues[k]),
    [formValues, initialValues],
  );
  useUnsavedChangesGuard(isDirty);

  const { setTheme, isDark } = useTheme();
  const { refetchSettings } = useSystemSettings();

  const settingsQuery = useQuery({
    queryKey: ["admin", "system-settings"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await getAllSettingsAdminApi();
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || t("settings.loadError"));
      }
      const data = res.data || [];
      const values = {};
      data.forEach((s) => {
        if (s.value === "true" || s.value === true) values[s.key] = true;
        else if (s.value === "false" || s.value === false) values[s.key] = false;
        else values[s.key] = s.value;
      });
      setFormValues(values);
      setInitialValues(values);
      return data;
    },
  });

  const healthQuery = useQuery({
    queryKey: ["admin", "system-health"],
    staleTime: 15 * 1000,
    queryFn: async () => {
      const res = await getSystemHealthAdminApi();
      if (res?.errCode !== 0 && res?.success !== true) {
        return null;
      }
      return res.data;
    },
  });

  const rawSettings = useMemo(
    () => settingsQuery.data ?? [],
    [settingsQuery.data],
  );
  const loading = settingsQuery.isLoading;
  const healthData = healthQuery.data ?? null;
  const healthLoading = healthQuery.isFetching;

  const fetchData = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "system-settings"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "system-health"] }),
    ]);
  }, [queryClient]);

  const fetchHealthOnly = useCallback(async () => {
    const res = await healthQuery.refetch();
    if (res.data) {
      showSuccessToast(t("settings.refreshedToast"));
    }
  }, [healthQuery, t]);

  const handleFieldChange = useCallback((key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const executeToggleSetting = useCallback(
    async (item) => {
      const currentState = Boolean(formValues[item.key]);
      const nextState = !currentState;
      setSavingKey(item.key);
      handleFieldChange(item.key, nextState);
      try {
        let res;
        if (item.key === "REQUIRE_OTP_VERIFICATION") {
          res = await toggleOtpSettingAdminApi(nextState);
        } else {
          res = await updateSettingAdminApi({
            key: item.key,
            value: String(nextState),
            description: item.description,
            category: item.category,
            isPublic: item.isPublic,
          });
        }

        if (res.errCode === 0) {
          setInitialValues((prev) => ({ ...prev, [item.key]: nextState }));
          let friendlyMsg = t("settings.toggleToast", { state: nextState ? t("settings.stateOn") : t("settings.stateOff"), name: item.description || item.key });
          if (item.key === "MAINTENANCE_MODE") {
            friendlyMsg = nextState
              ? t("settings.maintenanceOnToast")
              : t("settings.maintenanceOffToast");
          } else if (item.key.includes("PAYMENT_")) {
            friendlyMsg = nextState
              ? t("settings.paymentOnToast", { name: item.description || item.key })
              : t("settings.paymentOffToast", { name: item.description || item.key });
          }
          showSuccessToast(res.errMessage, friendlyMsg);
          if (typeof refetchSettings === "function") refetchSettings();
        } else {
          handleFieldChange(item.key, currentState);
          showErrorToast(res.errMessage, t("settings.updateFail"));
        }
      } catch (err) {
        console.error("Toggle setting error:", err);
        handleFieldChange(item.key, currentState);
        showErrorToast(err, t("settings.updateFail"));
      } finally {
        setSavingKey(null);
      }
    },
    [formValues, handleFieldChange, refetchSettings, t],
  );

  const handleToggleSetting = useCallback(
    async (item) => {
      const currentState = Boolean(formValues[item.key]);
      if (item.key === "MAINTENANCE_MODE" && !currentState) {
        setPendingMaintenanceItem(item);
        return;
      }
      await executeToggleSetting(item);
    },
    [formValues, executeToggleSetting],
  );

  const handleSaveSingle = useCallback(
    async (item) => {
      const val = formValues[item.key];
      setSavingKey(item.key);
      try {
        const res = await updateSettingAdminApi({
          key: item.key,
          value: String(val),
          description: item.description,
          category: item.category,
          isPublic: item.isPublic,
        });
        if (res.errCode === 0) {
          setInitialValues((prev) => ({ ...prev, [item.key]: val }));
          showSuccessToast(t("settings.savedItemToast", { name: item.description || item.key }));
          if (typeof refetchSettings === "function") refetchSettings();
        } else {
          showErrorToast(res.errMessage, t("settings.saveFail"));
        }
      } catch (err) {
        console.error("Save single setting error:", err);
        showErrorToast(err, t("settings.saveFail"));
      } finally {
        setSavingKey(null);
      }
    },
    [formValues, refetchSettings, t],
  );

  const handleRevertSingle = useCallback(
    (key) => {
      setFormValues((prev) => ({ ...prev, [key]: initialValues[key] }));
    },
    [initialValues],
  );

  const handleSaveAll = async () => {
    if (!isDirty) {
      showInfoToast(t("settings.noChangesInfo"));
      return;
    }
    try {
      setSaving(true);
      const payload = Object.entries(formValues)
        .filter(([key, val]) => val !== initialValues[key])
        .map(([key, val]) => {
          const original = rawSettings.find((s) => s.key === key);
          return {
            key,
            value: String(val),
            category: original?.category || "general",
            description: original?.description || "",
            isPublic:
              original?.isPublic !== undefined ? Boolean(original.isPublic) : true,
          };
        });
      const res = await bulkUpdateSettingsAdminApi(payload);
      if (res.errCode === 0) {
        setInitialValues({ ...formValues });
        showSuccessToast(res.errMessage, t("settings.savedAllToast"));
        if (typeof refetchSettings === "function") refetchSettings();
      } else {
        showErrorToast(res.errMessage, t("settings.saveAllErr"));
      }
    } catch (error) {
      console.error("Save settings error:", error);
      showErrorToast(error, t("settings.saveAllServerErr"));
    } finally {
      setSaving(false);
    }
  };

  const handleFlushCache = async () => {
    try {
      setFlushingCache(true);
      const res = await flushRedisCacheAdminApi();
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("settings.cacheClearedToast"));
        setShowFlushModal(false);
        fetchHealthOnly();
      } else {
        showErrorToast(res.errMessage, t("settings.cacheClearFail"));
      }
    } catch (error) {
      console.error("Flush cache error:", error);
      showErrorToast(error, t("settings.cacheConnErr"));
    } finally {
      setFlushingCache(false);
    }
  };

  const filteredSettings = useMemo(() => {
    return rawSettings.filter((item) => {
      const matchesCategory =
        activeTab === "all" ||
        item.category === activeTab ||
        (activeTab === "store" && item.category === "seo");
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description &&
          item.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [rawSettings, activeTab, searchQuery]);

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal className="size-4.5" />
          </span>
          <span>{t("settings.pageTitle")}</span>
        </span>
      }
      subtitle={t("settings.pageSubtitle")}
      actions={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            title={t("settings.reloadTitle")}
            className="flex items-center justify-center gap-2 px-4 h-10 rounded-xl bg-white dark:bg-dark-surface hover:bg-slate-50 dark:hover:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:text-primary font-black uppercase tracking-wider text-[11px] transition-all cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{t("settings.resyncBtn")}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving || !isDirty}
            className={`flex items-center justify-center gap-2 px-5 h-10 rounded-xl font-black uppercase tracking-wider text-xs transition-all shadow-md active:scale-95 cursor-pointer ${
              isDirty
                ? "bg-primary hover:bg-primary/90 text-white shadow-primary/25"
                : "bg-slate-200 dark:bg-dark-bg text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none"
            }`}
          >
            {saving ? (
              <UnifiedSpinner size="xs" variant="white" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>
              {saving ? t("settings.savingBtn") : isDirty ? t("settings.saveChangesBtn") : t("settings.savedBtn")}
            </span>
          </button>
        </div>
      }
    >
      <SystemSettingsStats
        settingsCount={rawSettings.length}
        healthData={healthData}
        isMaintenanceMode={Boolean(formValues.MAINTENANCE_MODE)}
      />

      {!isRoot && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs font-semibold text-amber-800 dark:text-amber-300">
          {t("settings.partialAdminNotice", "Tài khoản Admin có thể chỉnh sửa cấu hình vận hành cửa hàng; riêng mục bảo mật hệ thống (OTP, Bảo trì, Xóa Cache) chỉ dành cho Root.")}
        </div>
      )}
      {settingsQuery.isError ? (
        <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border p-10">
          <ErrorState message={t("settings.loadError")} onRetry={() => settingsQuery.refetch()} />
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-28 gap-4 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border">
          <UnifiedSpinner size="lg" variant="primary" />
          <p className="text-sm font-bold text-slate-500 dark:text-dark-text-secondary">
            {t("settings.loadingConfig")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border p-4 rounded-2xl shadow-2xs space-y-3">
              <div className="relative">
                <Search className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t("settings.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 bg-slate-50 dark:bg-dark-bg border border-slate-200/80 dark:border-dark-border rounded-xl pl-9 pr-8 text-xs font-semibold focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("settings.clearSearchAria")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                {SETTING_CATEGORY_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const count =
                    tab.id === "all"
                      ? rawSettings.length
                      : rawSettings.filter(
                          (s) =>
                            s.category === tab.id ||
                            (tab.id === "store" && s.category === "seo"),
                        ).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        isActive
                          ? "bg-primary text-white shadow-sm shadow-primary/20 scale-[1.01]"
                          : "bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary hover:bg-slate-200 dark:hover:bg-dark-border hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <TabIcon iconType={tab.iconType} />
                      <span>{t(`settings.tabs.${tab.id}`, tab.label)}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-200/80 dark:bg-dark-border text-slate-500 dark:text-dark-text-secondary"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {filteredSettings.length === 0 ? (
                <div className="bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border rounded-2xl p-12 text-center space-y-3 shadow-2xs">
                  <SlidersHorizontal className="size-8 mx-auto text-slate-400" />
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                    {t("settings.emptySearch")}
                  </h3>
                </div>
              ) : (
                filteredSettings.map((item) => (
                  <SettingFieldCard
                    key={item.key}
                    item={item}
                    currentValue={formValues[item.key] ?? ""}
                    initialValue={initialValues[item.key]}
                    savingKey={savingKey}
                    readOnly={!isRoot && isRootOnlyKey(item.key)}
                    onFieldChange={handleFieldChange}
                    onToggleSetting={handleToggleSetting}
                    onSaveSingle={handleSaveSingle}
                    onRevertSingle={handleRevertSingle}
                  />
                ))
              )}
            </div>
            <VectorIndexCard />
          </div>

          <SystemHealthSidebar
            healthData={healthData}
            healthLoading={healthLoading}
            onRefreshHealth={fetchHealthOnly}
            flushingCache={flushingCache}
            onOpenFlushModal={() => setShowFlushModal(true)}
            isDark={isDark}
            onSetTheme={setTheme}
          />
        </div>
      )}

      <ConfirmModal
        isOpen={showFlushModal}
        onClose={() => !flushingCache && setShowFlushModal(false)}
        onConfirm={handleFlushCache}
        title={t("settings.confirmClearCacheTitle")}
        message={t("settings.confirmClearCacheMsg")}
        confirmText={t("settings.confirmClearCacheBtn")}
        cancelText={t("settings.cancelBtn")}
        variant="warning"
        loading={flushingCache}
      />

      <ConfirmModal
        isOpen={Boolean(pendingMaintenanceItem)}
        onClose={() => setPendingMaintenanceItem(null)}
        onConfirm={async () => {
          const target = pendingMaintenanceItem;
          setPendingMaintenanceItem(null);
          if (target) await executeToggleSetting(target);
        }}
        title={t("settings.confirmMaintenanceTitle")}
        message={t("settings.confirmMaintenanceMsg")}
        confirmText={t("settings.confirmMaintenanceBtn")}
        cancelText={t("settings.cancelBtn")}
        variant="danger"
      />
    </AdminPageShell>
  );
};

export default SystemSettingsPage;

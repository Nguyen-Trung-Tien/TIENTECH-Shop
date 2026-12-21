import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, ArrowRightLeft, CheckCircle2, ArrowRight, Clock } from "lucide-react";
import {
  estimateTradeInApi,
  createTradeInRequestApi,
  getMyTradeInRequestsApi,
  ConditionGrade,
  TradeInEstimateResult,
  TradeInRequestItem,
} from "./tradeInApi";
import { useTranslation } from "react-i18next";
import { PageShell, Button, Input, Select, Textarea } from "../../components/ui";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";
import { getAllProductApi } from "../../api/productApi";

export const TradeInPage: React.FC = () => {
  const { t, i18n } = useTranslation("catalog");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  useDocumentMeta({
    title: t("tradeIn.title"),
    description: t("tradeIn.subtitle"),
    canonicalPath: "/trade-in",
  });

  const [deviceCategory, setDeviceCategory] = useState("smartphone");
  const [deviceModel, setDeviceModel] = useState("");
  const [storageCapacity, setStorageCapacity] = useState("");
  const [conditionGrade, setConditionGrade] = useState<ConditionGrade>("good");
  const [conditionNotes, setConditionNotes] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [targetProductId, setTargetProductId] = useState("");
  const [estimate, setEstimate] = useState<TradeInEstimateResult | null>(null);
  const [submittedCode, setSubmittedCode] = useState("");
  const [loading, setLoading] = useState(false);

  const { data: catalogProducts = [] } = useQuery<
    Array<{ id: number; name: string; basePrice?: number }>
  >({
    queryKey: ["trade-in", "target-products"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await getAllProductApi(1, 50)) as unknown as {
        errCode?: number;
        data?:
          | Array<{ id: number; name: string; basePrice?: number }>
          | { products?: Array<{ id: number; name: string; basePrice?: number }> };
      };
      if (Array.isArray(res?.data)) return res.data;
      if (res?.data && "products" in res.data && Array.isArray(res.data.products)) {
        return res.data.products;
      }
      return [];
    },
    retry: false,
  });

  const selectedTargetProduct =
    catalogProducts.find((p) => String(p.id) === String(targetProductId)) || null;
  const previewUpgradeDelta =
    selectedTargetProduct?.basePrice && estimate
      ? Math.max(
          0,
          Number(selectedTargetProduct.basePrice) -
            Number(estimate.estimatedMaxPrice || 0),
        )
      : null;

  const {
    data: myRequests = [],
    isLoading: loadingRequests,
    refetch: refetchMyRequests,
  } = useQuery<TradeInRequestItem[]>({
    queryKey: ["trade-in", "my-requests"],
    queryFn: async () => {
      const res = (await getMyTradeInRequestsApi()) as unknown as {
        errCode?: number;
        data?: TradeInRequestItem[];
      };
      return res?.errCode === 0 && Array.isArray(res.data) ? res.data : [];
    },
    retry: false,
  });

  const handleEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceModel.trim()) return;
    setLoading(true);
    try {
      const res = (await estimateTradeInApi({
        deviceCategory,
        deviceModel,
        storageCapacity,
        conditionGrade,
        conditionNotes,
      })) as unknown as { errCode?: number; data?: TradeInEstimateResult };
      if (res?.errCode === 0 && res.data) {
        setEstimate(res.data);
      }
    } catch (err) {
      showErrorToast(err, t("tradeIn.estimateError"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = (await createTradeInRequestApi({
        customerName,
        customerPhone,
        deviceCategory,
        deviceModel,
        storageCapacity,
        conditionGrade,
        conditionNotes,
        targetProductId: targetProductId ? Number(targetProductId) : null,
      })) as unknown as {
        errCode?: number;
        data?: { requestCode: string };
        errMessage?: string;
      };
      if (res?.errCode === 0 && res.data) {
        setSubmittedCode(res.data.requestCode);
        showSuccessToast(res.errMessage || t("tradeIn.submittedSuccess"));
        refetchMyRequests();
      }
    } catch (err) {
      showErrorToast(err, t("tradeIn.submitError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title={t("tradeIn.pageTitle")}
      subtitle={t("tradeIn.pageSubtitle")}
      backTo="/"
    >
      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleEstimate}
          className="lg:col-span-7 bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <ArrowRightLeft className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t("tradeIn.deviceInfoTitle")}</span>
            </h3>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              AI VALUATION
            </span>
          </div>

          <Select
            label={t("tradeIn.categoryLabel")}
            value={deviceCategory}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
              setDeviceCategory(e.target.value)
            }
            options={[
              { value: "smartphone", label: t("tradeIn.categories.smartphone") },
              { value: "laptop", label: t("tradeIn.categories.laptop") },
              { value: "tablet", label: t("tradeIn.categories.tablet") },
              { value: "smartwatch", label: t("tradeIn.categories.smartwatch") },
              { value: "audio", label: t("tradeIn.categories.audio") },
            ]}
          />

          <Input
            label={t("tradeIn.modelLabel")}
            required
            value={deviceModel}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setDeviceModel(e.target.value)
            }
            placeholder={t("tradeIn.modelPlaceholder")}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t("tradeIn.storageLabel")}
              value={storageCapacity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setStorageCapacity(e.target.value)
              }
              placeholder={t("tradeIn.storagePlaceholder")}
            />
            <Select
              label={t("tradeIn.conditionLabel")}
              value={conditionGrade}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                setConditionGrade(e.target.value as ConditionGrade)
              }
              options={[
                { value: "like_new", label: t("tradeIn.conditions.like_new") },
                { value: "good", label: t("tradeIn.conditions.good") },
                { value: "fair", label: t("tradeIn.conditions.fair") },
                { value: "damaged", label: t("tradeIn.conditions.damaged") },
              ]}
            />
          </div>

          <Textarea
            label={t("tradeIn.notesLabel")}
            value={conditionNotes}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setConditionNotes(e.target.value)
            }
            placeholder={t("tradeIn.notesPlaceholder")}
          />

          <Button
            type="submit"
            variant="primary"
            icon={Sparkles}
            loading={loading}
            className="w-full justify-center min-h-[44px]"
          >
            {t("tradeIn.estimateBtn")}
          </Button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] space-y-4">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--text-muted)]">
              {t("tradeIn.resultTitle")}
            </h3>
            {estimate ? (
              <div className="space-y-3.5">
                <div className="p-4 rounded-lg bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60">
                  <span className="text-xs text-[var(--accent-primary)] font-semibold block">
                    {t("tradeIn.estimatedPriceLabel")}
                  </span>
                  <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[var(--text-primary)] mt-1">
                    {estimate.estimatedMinPrice.toLocaleString(numLocale)}đ –{" "}
                    {estimate.estimatedMaxPrice.toLocaleString(numLocale)}đ
                  </p>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                  {estimate.reasoning}
                </p>

                {submittedCode ? (
                  <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-mono">
                      {t("tradeIn.submittedCode", { code: submittedCode })}
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitRequest}
                    className="space-y-3 pt-3 border-t border-[var(--border-subtle)]"
                  >
                    <Input
                      label={t("tradeIn.customerNameLabel")}
                      required
                      value={customerName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCustomerName(e.target.value)
                      }
                      placeholder={t("tradeIn.customerNamePlaceholder")}
                    />
                    <Input
                      label={t("tradeIn.customerPhoneLabel")}
                      required
                      value={customerPhone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCustomerPhone(e.target.value)
                      }
                      placeholder="09xxxxxxxx"
                    />
                    <Select
                      label={t("tradeIn.targetProductLabel")}
                      value={targetProductId}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setTargetProductId(e.target.value)
                      }
                    >
                      <option value="">{t("tradeIn.targetProductEmpty")}</option>
                      {catalogProducts.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name}
                          {p.basePrice
                            ? ` (${Number(p.basePrice).toLocaleString(numLocale)}đ)`
                            : ""}
                        </option>
                      ))}
                    </Select>
                    {previewUpgradeDelta !== null && selectedTargetProduct && (
                      <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs flex items-center justify-between gap-2">
                        <span className="text-[var(--text-secondary)] truncate">
                          {t("tradeIn.upgradeDeltaPreview", { name: selectedTargetProduct.name })}
                        </span>
                        <span className="font-extrabold font-mono tabular-nums text-[var(--accent-primary)] shrink-0">
                          {previewUpgradeDelta.toLocaleString(numLocale)}đ
                        </span>
                      </div>
                    )}
                    <Button
                      type="submit"
                      variant="primary"
                      loading={loading}
                      className="w-full justify-center"
                    >
                      {t("tradeIn.submitRequestBtn")}
                    </Button>
                  </form>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[var(--surface-0)] border border-dashed border-[var(--border-strong)] space-y-2">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {t("tradeIn.emptyHint")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {loadingRequests ? (
        <section className="max-w-4xl mx-auto mt-8 space-y-3">
          <div className="h-5 w-56 rounded-md bg-[var(--surface-2)] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-36 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] animate-pulse" />
            <div className="h-36 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] animate-pulse" />
          </div>
        </section>
      ) : myRequests.length > 0 ? (
        <section className="max-w-4xl mx-auto mt-8 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              {t("tradeIn.myRequestsTitle")}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRequests.map((item) => (
              <div
                key={item.id}
                className="bg-[var(--surface-1)] p-4 rounded-xl border border-[var(--border-subtle)] space-y-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono font-bold text-[var(--text-muted)]">
                      {item.requestCode}
                    </p>
                    <p className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                      {item.deviceModel} {item.storageCapacity || ""}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--surface-2)] text-[var(--text-primary)] uppercase shrink-0">
                    {item.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)] block">
                      {t("tradeIn.estimatedTradeIn")}
                    </span>
                    <span className="font-bold font-mono tabular-nums text-[var(--text-primary)]">
                      {Number(item.estimatedMinPrice).toLocaleString(numLocale)}đ –{" "}
                      {Number(item.estimatedMaxPrice).toLocaleString(numLocale)}đ
                    </span>
                  </div>
                  {item.finalOfferPrice !== null &&
                    item.finalOfferPrice !== undefined && (
                      <div>
                        <span className="text-[var(--text-muted)] block">
                          {t("tradeIn.finalOfferPrice")}
                        </span>
                        <span className="font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {Number(item.finalOfferPrice).toLocaleString(numLocale)}đ
                        </span>
                      </div>
                    )}
                </div>

                {item.aiAssessment?.reasoning && (
                  <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[var(--accent-primary)]">
                      <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{t("tradeIn.aiReportTitle")}</span>
                    </div>
                    <p className="leading-relaxed break-words">
                      {item.aiAssessment.reasoning}
                    </p>
                  </div>
                )}

                {item.targetProduct && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <span className="text-[var(--text-muted)] block">
                        {t("tradeIn.upgradeProduct")}
                      </span>
                      <Link
                        to={`/product-detail/${item.targetProduct.slug}`}
                        className="font-bold text-[var(--accent-primary)] hover:underline truncate inline-flex items-center gap-1"
                      >
                        <span>{item.targetProduct.name}</span>
                        <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                    {item.estimatedUpgradeDelta !== null &&
                      item.estimatedUpgradeDelta !== undefined && (
                        <div className="text-right shrink-0">
                          <span className="text-[var(--text-muted)] block">
                            {t("tradeIn.estimatedDelta")}
                          </span>
                          <span className="font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                            {Number(item.estimatedUpgradeDelta).toLocaleString(numLocale)}đ
                          </span>
                        </div>
                      )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </PageShell>
  );
};

export default TradeInPage;

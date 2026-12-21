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
  const { t } = useTranslation("catalog");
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
      showErrorToast(err, "Không thể định giá thiết bị lúc này.");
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
        showSuccessToast(res.errMessage || "Đã gửi yêu cầu thu cũ đổi mới!");
        refetchMyRequests();
      }
    } catch (err) {
      showErrorToast(err, "Gửi yêu cầu thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title="Thu cũ đổi mới thông minh"
      subtitle="Nhận báo giá ước tính tức thì từ AI TIENTECH và đặt lịch thẩm định lên đời thiết bị mới."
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
              <span>Thông tin thiết bị cũ</span>
            </h3>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              AI VALUATION
            </span>
          </div>

          <Select
            label="Danh mục thiết bị"
            value={deviceCategory}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
              setDeviceCategory(e.target.value)
            }
            options={[
              { value: "smartphone", label: "Điện thoại (Smartphone)" },
              { value: "laptop", label: "Laptop / MacBook" },
              { value: "tablet", label: "Máy tính bảng (iPad / Tablet)" },
              { value: "smartwatch", label: "Đồng hồ thông minh" },
              { value: "audio", label: "Tai nghe / Loa" },
            ]}
          />

          <Input
            label="Tên dòng máy"
            required
            value={deviceModel}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setDeviceModel(e.target.value)
            }
            placeholder="Ví dụ: iPhone 15 Pro Max hoặc MacBook Air M2"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Dung lượng / Cấu hình"
              value={storageCapacity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setStorageCapacity(e.target.value)
              }
              placeholder="Ví dụ: 256GB / 16GB RAM"
            />
            <Select
              label="Tình trạng ngoại hình & pin"
              value={conditionGrade}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                setConditionGrade(e.target.value as ConditionGrade)
              }
              options={[
                { value: "like_new", label: "Như mới (99%, không trầy)" },
                { value: "good", label: "Tốt (Trầy nhẹ, pin > 85%)" },
                { value: "fair", label: "Khá (Cấn nhẹ / pin yếu)" },
                { value: "damaged", label: "Hư hỏng / Lỗi màn hình" },
              ]}
            />
          </div>

          <Textarea
            label="Ghi chú chi tiết (nếu có)"
            value={conditionNotes}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setConditionNotes(e.target.value)
            }
            placeholder="Ví dụ: Còn hộp, fullbox, pin 91%, chưa từng sửa chữa..."
          />

          <Button
            type="submit"
            variant="primary"
            icon={Sparkles}
            loading={loading}
            className="w-full justify-center min-h-[44px]"
          >
            Định giá bằng AI ngay
          </Button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] space-y-4">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--text-muted)]">
              Kết quả ước tính
            </h3>
            {estimate ? (
              <div className="space-y-3.5">
                <div className="p-4 rounded-lg bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60">
                  <span className="text-xs text-[var(--accent-primary)] font-semibold block">
                    Giá thu dự kiến
                  </span>
                  <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[var(--text-primary)] mt-1">
                    {estimate.estimatedMinPrice.toLocaleString("vi-VN")}đ –{" "}
                    {estimate.estimatedMaxPrice.toLocaleString("vi-VN")}đ
                  </p>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                  {estimate.reasoning}
                </p>

                {submittedCode ? (
                  <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-mono">
                      Đã gửi yêu cầu! Mã hồ sơ: {submittedCode}
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitRequest}
                    className="space-y-3 pt-3 border-t border-[var(--border-subtle)]"
                  >
                    <Input
                      label="Họ và tên"
                      required
                      value={customerName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCustomerName(e.target.value)
                      }
                      placeholder="Nguyễn Văn A"
                    />
                    <Input
                      label="Số điện thoại liên hệ"
                      required
                      value={customerPhone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setCustomerPhone(e.target.value)
                      }
                      placeholder="09xxxxxxxx"
                    />
                    <Select
                      label="Sản phẩm muốn lên đời (tùy chọn)"
                      value={targetProductId}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setTargetProductId(e.target.value)
                      }
                    >
                      <option value="">-- Chưa chọn sản phẩm --</option>
                      {catalogProducts.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name}
                          {p.basePrice
                            ? ` (${Number(p.basePrice).toLocaleString("vi-VN")}đ)`
                            : ""}
                        </option>
                      ))}
                    </Select>
                    {previewUpgradeDelta !== null && selectedTargetProduct && (
                      <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs flex items-center justify-between gap-2">
                        <span className="text-[var(--text-secondary)] truncate">
                          Bù thêm dự kiến ({selectedTargetProduct.name})
                        </span>
                        <span className="font-extrabold font-mono tabular-nums text-[var(--accent-primary)] shrink-0">
                          {previewUpgradeDelta.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    )}
                    <Button
                      type="submit"
                      variant="primary"
                      loading={loading}
                      className="w-full justify-center"
                    >
                      Gửi yêu cầu thẩm định
                    </Button>
                  </form>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[var(--surface-0)] border border-dashed border-[var(--border-strong)] space-y-2">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Điền thông tin thiết bị bên trái và bấm &ldquo;Định giá bằng AI ngay&rdquo; để xem mức giá thu mua tham khảo và dự toán chi phí lên đời máy mới.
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
              Yêu cầu thu cũ & báo cáo thẩm định AI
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
                      Ước tính thu cũ
                    </span>
                    <span className="font-bold font-mono tabular-nums text-[var(--text-primary)]">
                      {Number(item.estimatedMinPrice).toLocaleString("vi-VN")}đ –{" "}
                      {Number(item.estimatedMaxPrice).toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                  {item.finalOfferPrice !== null &&
                    item.finalOfferPrice !== undefined && (
                      <div>
                        <span className="text-[var(--text-muted)] block">
                          Giá đề xuất cuối
                        </span>
                        <span className="font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {Number(item.finalOfferPrice).toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    )}
                </div>

                {item.aiAssessment?.reasoning && (
                  <div className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[var(--accent-primary)]">
                      <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Báo cáo thẩm định AI</span>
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
                        Lên đời sản phẩm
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
                            Bù thêm dự kiến
                          </span>
                          <span className="font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                            {Number(item.estimatedUpgradeDelta).toLocaleString("vi-VN")}đ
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

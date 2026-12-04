import React, { useState } from "react";
import { Sparkles, ArrowRightLeft, CheckCircle2 } from "lucide-react";
import {
  estimateTradeInApi,
  createTradeInRequestApi,
  ConditionGrade,
  TradeInEstimateResult,
} from "./tradeInApi";
import { useTranslation } from "react-i18next";
import { PageShell, Button, Input, Select, Textarea } from "../../components/ui";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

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
  const [estimate, setEstimate] = useState<TradeInEstimateResult | null>(null);
  const [submittedCode, setSubmittedCode] = useState("");
  const [loading, setLoading] = useState(false);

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
      })) as unknown as { errCode?: number; data?: { requestCode: string }; errMessage?: string };
      if (res?.errCode === 0 && res.data) {
        setSubmittedCode(res.data.requestCode);
        showSuccessToast(res.errMessage || "Đã gửi yêu cầu thu cũ đổi mới!");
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
      <div className="max-w-3xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleEstimate}
          className="lg:col-span-3 bg-white dark:bg-dark-surface p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-dark-border shadow-soft space-y-4"
        >
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ArrowRightLeft className="size-4 text-primary" /> Thông tin thiết bị cũ
          </h3>

          <Select
            label="Danh mục thiết bị"
            value={deviceCategory}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDeviceCategory(e.target.value)}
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
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDeviceModel(e.target.value)}
            placeholder="Ví dụ: iPhone 15 Pro Max hoặc MacBook Air M2"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Dung lượng / Cấu hình"
              value={storageCapacity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStorageCapacity(e.target.value)}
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
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setConditionNotes(e.target.value)}
            placeholder="Ví dụ: Còn hộp, fullbox, pin 91%, chưa từng sửa chữa..."
          />

          <Button type="submit" variant="primary" icon={Sparkles} loading={loading} className="w-full justify-center min-h-[44px]">
            Định giá bằng AI ngay
          </Button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-dark-surface p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-dark-border shadow-soft space-y-4">
            <h3 className="text-sm font-black uppercase text-slate-400">Kết quả ước tính</h3>
            {estimate ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold block">
                    Giá thu dự kiến
                  </span>
                  <p className="text-lg font-black text-indigo-900 dark:text-white mt-1">
                    {estimate.estimatedMinPrice.toLocaleString("vi-VN")}đ –{" "}
                    {estimate.estimatedMaxPrice.toLocaleString("vi-VN")}đ
                  </p>
                </div>
                <p className="text-xs text-slate-600 dark:text-dark-text-secondary leading-relaxed break-words">
                  {estimate.reasoning}
                </p>

                {submittedCode ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>Đã gửi yêu cầu! Mã hồ sơ: {submittedCode}</span>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRequest} className="space-y-3 pt-2 border-t border-slate-100 dark:border-dark-border">
                    <Input
                      label="Họ và tên"
                      required
                      value={customerName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                    />
                    <Input
                      label="Số điện thoại liên hệ"
                      required
                      value={customerPhone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerPhone(e.target.value)}
                      placeholder="09xxxxxxxx"
                    />
                    <Button type="submit" variant="primary" loading={loading} className="w-full justify-center">
                      Gửi yêu cầu thẩm định
                    </Button>
                  </form>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Điền thông tin thiết bị bên trái và bấm &ldquo;Định giá bằng AI ngay&rdquo; để xem mức giá thu mua tham khảo.
              </p>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
};

export default TradeInPage;

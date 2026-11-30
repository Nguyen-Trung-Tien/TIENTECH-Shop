import React, { useState } from "react";
import { ShieldCheck, Search, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { lookupWarrantyApi, WarrantyLookupResult } from "./warrantyApi";
import { PageShell, Button, Input } from "../../components/UI";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

export const WarrantyLookupPage: React.FC = () => {
  useDocumentMeta({
    title: "Tra cứu bảo hành điện tử",
    description: "Kiểm tra thời hạn bảo hành chính hãng theo số Serial hoặc IMEI tại TIENTECH Shop.",
    canonicalPath: "/warranty-lookup",
  });

  const [serial, setSerial] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [record, setRecord] = useState<WarrantyLookupResult | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serial.trim()) return;
    setLoading(true);
    setError("");
    setRecord(null);
    try {
      const res = (await lookupWarrantyApi(serial)) as unknown as {
        errCode?: number;
        errMessage?: string;
        data?: WarrantyLookupResult;
      };
      if (res?.errCode === 0 && res.data) {
        setRecord(res.data);
      } else {
        setError(res?.errMessage || "Không tìm thấy thông tin bảo hành.");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { errMessage?: string } } })?.response?.data?.errMessage ||
        "Không tìm thấy mã IMEI / Serial này trong hệ thống.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title="Tra cứu bảo hành điện tử"
      subtitle="Nhập mã IMEI hoặc Serial trên thân máy / hóa đơn để kiểm tra thời hạn bảo hành chính hãng."
      backTo="/"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <form
          onSubmit={handleLookup}
          className="bg-white dark:bg-dark-surface p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-dark-border shadow-soft flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1 min-w-0">
            <Input
              value={serial}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSerial(e.target.value)}
              placeholder="Ví dụ: 356982104512345 hoặc SN-TT2026..."
              icon={Search}
              required
            />
          </div>
          <Button type="submit" variant="primary" loading={loading} className="min-h-[44px] shrink-0">
            Kiểm tra ngay
          </Button>
        </form>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-center gap-3 text-rose-700 dark:text-rose-300 text-sm font-medium">
            <AlertTriangle className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{error}</span>
          </div>
        )}

        {record && (
          <div className="bg-white dark:bg-dark-surface p-6 rounded-2xl border border-slate-200 dark:border-dark-border shadow-soft space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-dark-border">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="size-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-black text-slate-900 dark:text-white break-words">
                    {record.product?.name || "Thiết bị TIENTECH"}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">IMEI/Serial: {record.serialOrImei}</p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-black uppercase self-start sm:self-center ${
                  record.status === "active"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                }`}
              >
                {record.status === "active" ? `Còn ${record.daysRemaining} ngày` : record.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-dark-bg">
                <span className="text-slate-400 block mb-1">Ngày kích hoạt</span>
                <span className="font-bold text-slate-800 dark:text-white">
                  {record.activatedAt ? new Date(record.activatedAt).toLocaleDateString("vi-VN") : "—"}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-dark-bg">
                <span className="text-slate-400 block mb-1">Ngày hết hạn</span>
                <span className="font-bold text-slate-800 dark:text-white">
                  {record.expiresAt ? new Date(record.expiresAt).toLocaleDateString("vi-VN") : "—"}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-dark-bg">
                <span className="text-slate-400 block mb-1">SĐT chủ sở hữu</span>
                <span className="font-bold text-slate-800 dark:text-white">{record.maskedPhone || "***"}</span>
              </div>
            </div>

            {Array.isArray(record.claimHistory) && record.claimHistory.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-black uppercase text-slate-400 flex items-center gap-1.5">
                  <Clock className="size-3.5" /> Lịch sử bảo hành
                </h4>
                <div className="space-y-2">
                  {record.claimHistory.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs p-3 rounded-xl bg-slate-50 dark:bg-dark-bg">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-800 dark:text-white break-words">{item.note}</p>
                        <span className="text-[11px] text-slate-400">
                          {item.at ? new Date(item.at).toLocaleString("vi-VN") : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
};

export default WarrantyLookupPage;

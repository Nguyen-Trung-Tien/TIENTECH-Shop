import React, { useState } from "react";
import {
  ShieldCheck,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Laptop,
  FileText,
} from "lucide-react";
import { lookupWarrantyApi, WarrantyLookupResult } from "./warrantyApi";
import { useTranslation } from "react-i18next";
import { PageShell, Button, Input } from "../../components/ui";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

export const WarrantyLookupPage: React.FC = () => {
  const { t } = useTranslation("catalog");
  useDocumentMeta({
    title: t("warranty.title"),
    description: t("warranty.subtitle"),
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
        setError(res?.errMessage || t("warranty.notFound"));
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { errMessage?: string } } })?.response
          ?.data?.errMessage || t("warranty.notFound");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const imeiGuides = [
    {
      icon: Smartphone,
      title: t("warranty.guidePhoneTitle", "Điện thoại / Tablet"),
      desc: t(
        "warranty.guidePhoneDesc",
        "Mở ứng dụng Gọi điện và bấm *#06# hoặc kiểm tra trong Cài đặt > Giới thiệu.",
      ),
    },
    {
      icon: Laptop,
      title: t("warranty.guideLaptopTitle", "Laptop / Linh kiện PC"),
      desc: t(
        "warranty.guideLaptopDesc",
        "Xem tem Serial Number (S/N) ở mặt đáy máy hoặc vỏ hộp chính hãng.",
      ),
    },
    {
      icon: FileText,
      title: t("warranty.guideInvoiceTitle", "Hóa đơn TIENTECH"),
      desc: t(
        "warranty.guideInvoiceDesc",
        "Tra cứu mã Serial in trực tiếp trên hóa đơn điện tử hoặc mục Đơn hàng của bạn.",
      ),
    },
  ];

  return (
    <PageShell
      title={t("warranty.title")}
      subtitle={t("warranty.subtitle")}
      backTo="/"
    >
      <div className="max-w-3xl mx-auto space-y-5">
        <form
          onSubmit={handleLookup}
          className="bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1 min-w-0">
            <Input
              value={serial}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setSerial(e.target.value)
              }
              placeholder={t("warranty.serialPlaceholder")}
              icon={Search}
              required
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            className="min-h-[44px] shrink-0"
          >
            {loading ? t("warranty.searching") : t("warranty.lookupBtn")}
          </Button>
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-600 dark:text-rose-400 text-sm font-semibold">
            <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
              {error}
            </span>
          </div>
        )}

        {record ? (
          <div className="bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="size-11 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-6" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-[var(--text-primary)] break-words">
                    {record.product?.name || "Thiết bị TIENTECH"}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono">
                    IMEI/Serial: {record.serialOrImei}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-md text-xs font-mono font-bold uppercase self-start sm:self-center ${
                  record.status === "active"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                }`}
              >
                {record.status === "active"
                  ? `Còn ${record.daysRemaining} ngày`
                  : record.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] block mb-1">
                  Ngày kích hoạt
                </span>
                <span className="font-bold font-mono tabular-nums text-[var(--text-primary)]">
                  {record.activatedAt
                    ? new Date(record.activatedAt).toLocaleDateString("vi-VN")
                    : "—"}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] block mb-1">
                  Ngày hết hạn
                </span>
                <span className="font-bold font-mono tabular-nums text-[var(--text-primary)]">
                  {record.expiresAt
                    ? new Date(record.expiresAt).toLocaleDateString("vi-VN")
                    : "—"}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] block mb-1">
                  SĐT chủ sở hữu
                </span>
                <span className="font-bold font-mono text-[var(--text-primary)]">
                  {record.maskedPhone || "***"}
                </span>
              </div>
            </div>

            {Array.isArray(record.claimHistory) &&
              record.claimHistory.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>Lịch sử bảo hành</span>
                  </h4>
                  <div className="space-y-2">
                    {record.claimHistory.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 text-xs p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]"
                      >
                        <CheckCircle2
                          className="size-4 text-emerald-500 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[var(--text-primary)] break-words">
                            {item.note}
                          </p>
                          <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            {item.at
                              ? new Date(item.at).toLocaleString("vi-VN")
                              : ""}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        ) : (
          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-4">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {t("warranty.guideHeading", "Cách tìm nhanh mã IMEI / Serial")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {imeiGuides.map((guide, idx) => {
                const Icon = guide.icon;
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-2"
                  >
                    <div className="size-8 rounded-md bg-[var(--surface-2)] text-[var(--accent-primary)] flex items-center justify-center">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {guide.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
};

export default WarrantyLookupPage;

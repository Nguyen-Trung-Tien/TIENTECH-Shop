import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { RefreshCw, Search, ShieldCheck, Plus, Wrench, History, Trash2 } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import {
  getAdminWarrantiesApi,
  registerAdminWarrantyApi,
  updateAdminWarrantyClaimApi,
  deleteAdminWarrantyApi,
} from "../../../api/phase1AdminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const STATUS_META = {
  active: { label: "Còn hạn", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  in_repair: { label: "Đang bảo hành", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  replaced: { label: "Đã đổi máy", cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  expired: { label: "Hết hạn", cls: "bg-slate-500/15 text-slate-600 dark:text-slate-400" },
  void: { label: "Từ chối BH", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const WarrantyManage = () => {
  const { t } = useTranslation(["features", "common"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [registerOpen, setRegisterOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("action") === "create") {
      setRegisterOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [regForm, setRegForm] = useState({ orderItemId: "", serialOrImei: "", warrantyMonths: 12 });

  const [claimTarget, setClaimTarget] = useState(null);
  const [claimForm, setClaimForm] = useState({ status: "in_repair", note: "", replacementSerial: "" });
  const [historyTarget, setHistoryTarget] = useState(null);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-warranties", statusFilter, search, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminWarrantiesApi({
        page,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  const registerMutation = useMutation({
    mutationFn: registerAdminWarrantyApi,
    onSuccess: () => {
      showSuccessToast("Đã kích hoạt bảo hành điện tử.");
      queryClient.invalidateQueries({ queryKey: ["admin-warranties"] });
      setRegisterOpen(false);
      setRegForm({ orderItemId: "", serialOrImei: "", warrantyMonths: 12 });
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.errMessage || "Không thể kích hoạt bảo hành.");
    },
  });

  const claimMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminWarrantyClaimApi(id, payload),
    onSuccess: (res, vars) => {
      const updated = res?.data ?? res;
      showSuccessToast("Đã cập nhật trạng thái bảo hành.");
      queryClient.setQueriesData({ queryKey: ["admin-warranties"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((w) =>
            w.id === vars.id ? { ...w, ...(updated && typeof updated === "object" ? updated : { status: vars.payload.status }) } : w,
          ),
        };
      });
      queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
      setClaimTarget(null);
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.errMessage || "Không thể cập nhật phiếu bảo hành.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminWarrantyApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast("Đã xóa phiếu bảo hành.");
      queryClient.setQueriesData({ queryKey: ["admin-warranties"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((w) => w.id !== id) };
      });
    },
    onError: (err) => showErrorToast(err, "Không thể xóa phiếu bảo hành."),
  });

  const handleDelete = async (w) => {
    await confirm({
      title: "Xóa phiếu bảo hành?",
      message: `Xác nhận xóa phiếu bảo hành Serial/IMEI ${w.serialOrImei}. Hành động này sẽ được ghi vào Audit Log.`,
      confirmText: "Xóa",
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(w.id),
    });
  };

  return (
    <AdminPageShell
      title={t("features:adminWarranty.title")}
      subtitle={t("features:adminWarranty.subtitle")}
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("common:loading", "Đang tải...") : t("features:adminWarranty.refresh")}
          </button>
          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("features:adminWarranty.createBtn")}
          </button>
        </>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex flex-wrap gap-1.5">
            {["all", "active", "in_repair", "replaced", "expired", "void"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setStatusFilter(k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === k
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                }`}
              >
                {t(`features:adminWarranty.status.${k}`, STATUS_META[k]?.label || k)}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã IMEI / Serial..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
        </div>
      }
    >
      <Motion.div
        variants={FADE_UP_VARIANTS}
        initial="hidden"
        animate="visible"
        className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip"
      >
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-10 text-center text-sm text-rose-500">Không thể tải dữ liệu bảo hành.</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldCheck className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">Chưa có phiếu bảo hành nào.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="py-3 px-4">IMEI / Serial</th>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Đơn hàng</th>
                  <th className="py-3 px-4">Hết hạn</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {items.map((w) => {
                  const meta = STATUS_META[w.status] || STATUS_META.active;
                  return (
                    <tr key={w.id} className="hover:bg-[var(--adm-surface-2)]/40">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[var(--adm-text-1)]">
                        {w.serialOrImei}
                      </td>
                      <td className="py-3 px-4 text-[var(--adm-text-1)]">{w.product?.name || "—"}</td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                        {w.order?.orderCode || `#${w.orderId}`}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                        {w.expiresAt ? new Date(w.expiresAt).toLocaleDateString("vi-VN") : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(w)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                        >
                          <History className="size-3" />
                          Lịch sử
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClaimTarget(w);
                            setClaimForm({ status: w.status, note: "", replacementSerial: "" });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] hover:bg-[var(--adm-accent-solid)] hover:text-white cursor-pointer"
                        >
                          <Wrench className="size-3" />
                          Xử lý
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => handleDelete(w)}
                          aria-label="Xóa phiếu bảo hành"
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 disabled:opacity-40 cursor-pointer align-middle"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="pb-4">
          <AppPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </Motion.div>

      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Kích hoạt bảo hành mới"
        subtitle="Gắn mã Serial/IMEI với sản phẩm trong đơn hàng để khách hàng tra cứu."
        size="md"
        loading={registerMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setRegisterOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="warranty-register-form" loading={registerMutation.isPending}>
              Kích hoạt
            </Button>
          </>
        }
      >
        <form
          id="warranty-register-form"
          onSubmit={(e) => {
            e.preventDefault();
            registerMutation.mutate({
              orderItemId: Number(regForm.orderItemId),
              serialOrImei: regForm.serialOrImei.trim(),
              warrantyMonths: Number(regForm.warrantyMonths || 12),
            });
          }}
          className="space-y-3"
        >
          <ModalGuideBanner>
            Lấy <strong>orderItemId</strong> từ chi tiết đơn hàng đã giao. Mỗi mã Serial/IMEI phải duy nhất (4–120 ký tự).
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              ID sản phẩm trong đơn hàng (orderItemId) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              min={1}
              placeholder="VD: 1024"
              value={regForm.orderItemId}
              onChange={(e) => setRegForm((s) => ({ ...s, orderItemId: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Mã IMEI / Serial <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={120}
              placeholder="VD: SN-2026-ABCDEF"
              value={regForm.serialOrImei}
              onChange={(e) => setRegForm((s) => ({ ...s, serialOrImei: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="4–120 ký tự." value={regForm.serialOrImei} minLength={4} maxLength={120} />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Thời hạn bảo hành (tháng) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={60}
              placeholder="12"
              value={regForm.warrantyMonths}
              onChange={(e) => setRegForm((s) => ({ ...s, warrantyMonths: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="Từ 1–60 tháng." />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title="Cập nhật bảo hành"
        subtitle={claimTarget?.serialOrImei}
        size="md"
        loading={claimMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setClaimTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" form="warranty-claim-update-form" loading={claimMutation.isPending}>
              Lưu cập nhật
            </Button>
          </>
        }
      >
        <form
          id="warranty-claim-update-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!claimTarget) return;
            claimMutation.mutate({ id: claimTarget.id, payload: claimForm });
          }}
          className="space-y-3"
        >
          <select
            value={claimForm.status}
            onChange={(e) => setClaimForm((s) => ({ ...s, status: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
          >
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          {claimForm.status === "replaced" && (
            <input
              type="text"
              placeholder="Mã IMEI / Serial máy đổi mới (tùy chọn)"
              value={claimForm.replacementSerial}
              onChange={(e) => setClaimForm((s) => ({ ...s, replacementSerial: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          )}
          <Textarea
            label={
              claimForm.status === "void"
                ? t("warranties.voidReasonLabel", "Lý do từ chối bảo hành")
                : t("warranties.techNoteLabel", "Ghi chú xử lý kỹ thuật")
            }
            required
            minLength={2}
            rows={4}
            placeholder={
              claimForm.status === "void"
                ? t("warranties.voidReasonPlaceholder", "Bắt buộc nhập lý do từ chối bảo hành...")
                : t("warranties.techNotePlaceholder", "Ghi chú xử lý kỹ thuật...")
            }
            value={claimForm.note}
            onChange={(e) => setClaimForm((s) => ({ ...s, note: e.target.value }))}
            suggestionsLabel={t("textareaSuggestions.label")}
            suggestions={t("textareaSuggestions.warrantyNote", { returnObjects: true })}
            onSelectSuggestion={(val) => setClaimForm((s) => ({ ...s, note: val }))}
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Lịch sử bảo hành"
        subtitle={historyTarget?.serialOrImei}
        size="lg"
      >
        {Array.isArray(historyTarget?.claimHistory) && historyTarget.claimHistory.length > 0 ? (
          <div className="space-y-3">
            {historyTarget.claimHistory.map((entry, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase text-[var(--adm-text-1)]">{entry.action || "UPDATE"}</span>
                  <span className="text-[var(--adm-text-3)]">
                    {entry.at ? new Date(entry.at).toLocaleString("vi-VN") : "—"}
                  </span>
                </div>
                {entry.note && <p className="text-[var(--adm-text-2)] break-words">{entry.note}</p>}
                {entry.replacementSerial && (
                  <p className="font-mono text-[var(--adm-accent)]">
                    Serial đổi mới: {entry.replacementSerial}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--adm-text-2)] text-center py-6">
            Chưa có lịch sử xử lý bảo hành nào.
          </p>
        )}
      </Modal>
    </AdminPageShell>
  );
};

export default WarrantyManage;

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import {
  ShieldAlert,
  UserCheck,
  CheckCircle2,
  Send,
  Mail,
  User,
  Phone,
} from "lucide-react";
import { submitContactApi } from "../../api/contactApi";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { Modal, Button } from "../ui";
import { ModalGuideBanner, FieldMeta } from "../shared/ModalFieldHelpers";

const AccountSupportModal = ({
  show,
  onClose,
  defaultEmail = "",
  defaultType = "mokhoataikhoan",
}) => {
  const { t } = useTranslation(["auth", "common"]);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [alreadyPendingTicket, setAlreadyPendingTicket] = useState(null);

  const schema = useMemo(
    () =>
      z.object({
        subject: z.enum(["mokhoataikhoan", "kichhoattaikhoan"]),
        name: z.string().trim().min(1, t("auth:accountSupport.nameRequired")).max(120),
        email: z.string().trim().email(t("auth:accountSupport.emailInvalid")).max(160),
        phone: z.string().trim().max(30).optional().default(""),
        message: z.string().trim().min(10, t("auth:accountSupport.messageMin")).max(3000),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: defaultType === "kichhoattaikhoan" ? "kichhoattaikhoan" : "mokhoataikhoan",
      name: "",
      email: defaultEmail || "",
      phone: "",
      message: "",
    },
  });

  const selectedSubject = watch("subject");

  useEffect(() => {
    if (show) {
      setSubmittedTicket(null);
      setAlreadyPendingTicket(null);
      reset({
        subject: defaultType === "kichhoattaikhoan" ? "kichhoattaikhoan" : "mokhoataikhoan",
        name: "",
        email: defaultEmail || "",
        phone: "",
        message: "",
      });
    }
  }, [show, defaultEmail, defaultType, reset]);

  const onSubmit = async (values) => {
    try {
      const res = await submitContactApi(values);
      if (res?.errCode === 0 || res?.success === true) {
        setSubmittedTicket(res.data || { ticketCode: "TK" });
        showSuccessToast(null, t("auth:accountSupport.successTitle"));
      } else {
        const code = res?.error?.code || res?.errorCode;
        if (code === "ACCOUNT_SUPPORT_ALREADY_PENDING") {
          const existingCode = res?.error?.details?.[0]?.ticketCode || res?.details?.[0]?.ticketCode || "TK";
          setAlreadyPendingTicket({ ticketCode: existingCode });
        }
        showErrorToast(res);
      }
    } catch (err) {
      const data = err?.response?.data;
      const code = data?.error?.code || data?.errorCode;
      if (code === "ACCOUNT_SUPPORT_ALREADY_PENDING") {
        const existingCode = data?.error?.details?.[0]?.ticketCode || data?.details?.[0]?.ticketCode || "TK";
        setAlreadyPendingTicket({ ticketCode: existingCode });
      }
      showErrorToast(err);
    }
  };

  const isDone = Boolean(submittedTicket || alreadyPendingTicket);

  return (
    <Modal
      isOpen={show}
      onClose={onClose}
      title={t("auth:accountSupport.title")}
      subtitle={t("auth:accountSupport.subtitle")}
      size="lg"
      loading={isSubmitting}
      footer={
        isDone ? (
          <Button type="button" variant="primary" onClick={onClose} className="w-full sm:w-auto">
            {t("auth:accountSupport.close")}
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("auth:accountSupport.close")}
            </Button>
            <Button
              type="submit"
              form="account-support-form"
              variant="primary"
              loading={isSubmitting}
              disabled={isSubmitting}
              icon={Send}
            >
              {isSubmitting
                ? t("auth:accountSupport.submitting")
                : t("auth:accountSupport.submit")}
            </Button>
          </>
        )
      }
    >
      {isDone ? (
          <div
            className={`rounded-xl border p-5 text-center space-y-3 ${
              alreadyPendingTicket
                ? "border-amber-200 dark:border-amber-800/40 bg-amber-50/70 dark:bg-amber-950/20"
                : "border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/70 dark:bg-emerald-950/20"
            }`}
          >
            <div
              className={`size-12 rounded-full flex items-center justify-center mx-auto ${
                alreadyPendingTicket
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {alreadyPendingTicket ? (
                <ShieldAlert className="size-6" />
              ) : (
                <CheckCircle2 className="size-6" />
              )}
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {alreadyPendingTicket
                ? t("auth:accountSupport.alreadyPendingTitle")
                : t("auth:accountSupport.successTitle")}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {alreadyPendingTicket
                ? t("auth:accountSupport.alreadyPendingDesc", {
                    ticketCode: alreadyPendingTicket.ticketCode || "TK",
                  })
                : t("auth:accountSupport.successDesc", {
                    ticketCode: submittedTicket.ticketCode || "TK",
                  })}
            </p>
          </div>
        ) : (
          <form id="account-support-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <ModalGuideBanner>
              Vui lòng cung cấp đúng email đã đăng ký và mô tả rõ vấn đề (10–3000 ký tự) để đội ngũ CSKH phản hồi nhanh nhất.
            </ModalGuideBanner>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
                {t("auth:accountSupport.typeLabel")}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setValue("subject", "mokhoataikhoan", { shouldValidate: true })}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                    selectedSubject === "mokhoataikhoan"
                      ? "border-primary bg-primary/10 text-primary dark:text-blue-400"
                      : "border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-bg"
                  }`}
                >
                  <ShieldAlert className="size-4 shrink-0" />
                  <span>{t("auth:accountSupport.typeUnlock")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setValue("subject", "kichhoattaikhoan", { shouldValidate: true })}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                    selectedSubject === "kichhoattaikhoan"
                      ? "border-primary bg-primary/10 text-primary dark:text-blue-400"
                      : "border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-bg"
                  }`}
                >
                  <UserCheck className="size-4 shrink-0" />
                  <span>{t("auth:accountSupport.typeActivate")}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <User className="size-3.5 text-slate-400" />
                  {t("auth:accountSupport.nameLabel")}
                </label>
                <input
                  type="text"
                  {...register("name")}
                  placeholder={t("auth:accountSupport.namePlaceholder")}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                {errors.name && (
                  <p className="text-xs text-rose-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Phone className="size-3.5 text-slate-400" />
                  {t("auth:accountSupport.phoneLabel")}
                </label>
                <input
                  type="tel"
                  {...register("phone")}
                  placeholder={t("auth:accountSupport.phonePlaceholder")}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Mail className="size-3.5 text-slate-400" />
                {t("auth:accountSupport.emailLabel")}
              </label>
              <input
                type="email"
                {...register("email")}
                placeholder={t("auth:accountSupport.emailPlaceholder")}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {errors.email && (
                <p className="text-xs text-rose-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("auth:accountSupport.messageLabel")}
              </label>
              <textarea
                rows={4}
                maxLength={3000}
                {...register("message")}
                placeholder={t("auth:accountSupport.messagePlaceholder")}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
              />
              <FieldMeta
                helperText="Tối thiểu 10 ký tự."
                value={watch("message") || ""}
                minLength={10}
                maxLength={3000}
              />
              {errors.message && (
                <p className="text-xs text-rose-500">{errors.message.message}</p>
              )}
            </div>
          </form>
        )}
    </Modal>
  );
};

export default AccountSupportModal;

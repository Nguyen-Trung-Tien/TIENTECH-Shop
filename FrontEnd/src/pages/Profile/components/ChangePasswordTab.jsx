import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { KeyRound, Lock } from "lucide-react";
import { Button, Input } from "../../../components/ui";
import PasswordStrengthMeter from "../../../components/ForgotPasswordModal/PasswordStrengthMeter";
import { createChangePasswordSchema } from "../../../features/account/schemas";
import { useChangePasswordMutation } from "../../../features/account/queries";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";

const ChangePasswordTab = () => {
  const { t } = useTranslation(["auth", "common"]);

  const schema = useMemo(
    () => createChangePasswordSchema((k) => t(`auth:${k}`)),
    [t],
  );

  const changePasswordMutation = useChangePasswordMutation();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    resolver: zodResolver(schema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = watch("newPassword");
  const busy = isSubmitting || changePasswordMutation.isPending;

  const onSubmit = async ({ oldPassword, newPassword }) => {
    try {
      await changePasswordMutation.mutateAsync({ oldPassword, newPassword });
      showSuccessToast(t("auth:profilePage.changePwdSuccess"));
      reset();
    } catch (err) {
      showErrorToast(err, t("auth:profilePage.changePwdFail"));
    }
  };

  const fields = [
    {
      name: "oldPassword",
      label: t("auth:profilePage.oldPwdLabel"),
      placeholder: t("auth:profilePage.oldPwdPlaceholder"),
      autoComplete: "current-password",
    },
    {
      name: "newPassword",
      label: t("auth:profilePage.newPwdLabel"),
      placeholder: t("auth:profilePage.newPwdPlaceholder"),
      autoComplete: "new-password",
    },
    {
      name: "confirmPassword",
      label: t("auth:profilePage.confirmPwdLabel"),
      placeholder: t("auth:profilePage.confirmPwdPlaceholder"),
      autoComplete: "new-password",
    },
  ];

  return (
    <div className="bg-[var(--surface-1)] rounded-2xl p-5 sm:p-6 border border-[var(--border-subtle)] shadow-xs">
      <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[var(--border-subtle)]">
        <div className="size-10 rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          <KeyRound className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
            {t("common:account.password")}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {t("auth:profilePage.changePwdSubtitle")}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4 max-w-lg"
      >
        {fields.map(({ name, label, placeholder, autoComplete }) => (
          <div key={name} className="space-y-1.5">
            <Input
              id={`change-${name}`}
              type="password"
              label={label}
              placeholder={placeholder}
              autoComplete={autoComplete}
              icon={Lock}
              error={errors[name]?.message}
              required
              {...register(name)}
            />
            {name === "newPassword" && (
              <PasswordStrengthMeter password={newPasswordValue} />
            )}
          </div>
        ))}

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            className="h-10 px-5 rounded-xl font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]"
            loading={busy}
            disabled={busy}
            loadingText={t("common:actions.saving")}
          >
            {t("common:actions.update")}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordTab;

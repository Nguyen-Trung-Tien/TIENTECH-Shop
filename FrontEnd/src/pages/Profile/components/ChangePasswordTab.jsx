import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { KeyRound, Lock } from "lucide-react";
import { Button, Input } from "../../../components/ui";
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

  const busy = isSubmitting || changePasswordMutation.isPending;

  const onSubmit = async ({ oldPassword, newPassword }) => {
    try {
      await changePasswordMutation.mutateAsync({ oldPassword, newPassword });
      showSuccessToast("Đổi mật khẩu thành công!");
      reset();
    } catch (err) {
      showErrorToast(err);
    }
  };

  const fields = [
    {
      name: "oldPassword",
      label: "Mật khẩu hiện tại",
      placeholder: "Nhập mật khẩu hiện tại",
      autoComplete: "current-password",
    },
    {
      name: "newPassword",
      label: "Mật khẩu mới",
      placeholder: "Tối thiểu 8 ký tự (hoa, thường, số, ký tự đặc biệt)",
      autoComplete: "new-password",
    },
    {
      name: "confirmPassword",
      label: "Xác nhận mật khẩu mới",
      placeholder: "Nhập lại mật khẩu mới",
      autoComplete: "new-password",
    },
  ];

  return (
    <div className="bg-white dark:bg-[#111c33] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-700/70 shadow-xs">
      <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="size-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <KeyRound className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            {t("common:account.password")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Cập nhật mật khẩu định kỳ để bảo vệ tài khoản của bạn.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4 max-w-lg"
      >
        {fields.map(({ name, label, placeholder, autoComplete }) => (
          <Input
            key={name}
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
        ))}

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            className="h-10 px-5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700"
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

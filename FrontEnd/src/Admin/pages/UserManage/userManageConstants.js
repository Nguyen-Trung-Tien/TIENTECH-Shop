import i18n from "../../../i18n";
import { ROLE_LABELS } from "../../../utils/rbac";

export const getUserStatusDisplay = (item) => {
  const status = item.accountStatus || (item.isActive ? "active" : "suspended");
  if (status === "active" || item.isActive) {
    return {
      label: i18n.t("admin:usersUi.statusLabels.active"),
      colorClass:
        "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40",
      dotClass: "bg-emerald-500 animate-pulse",
    };
  }
  if (status === "pending") {
    return {
      label: i18n.t("admin:usersUi.statusLabels.pendingOtp"),
      colorClass:
        "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40",
      dotClass: "bg-amber-500",
    };
  }
  return {
    label: i18n.t("admin:usersUi.statusLabels.locked"),
    colorClass:
      "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40",
    dotClass: "bg-rose-500",
  };
};

export const getUserFormFields = (editUser) => [
  {
    name: "avatar",
    label: i18n.t("admin:usersUi.form.avatar"),
    type: "image",
    variant: "avatar",
    fullWidth: true,
    placeholder: "Ảnh đại diện tài khoản (JPG, PNG, WEBP — tối đa 5MB).",
  },
  {
    name: "username",
    label: i18n.t("admin:usersUi.form.username"),
    placeholder: i18n.t("admin:usersUi.form.usernamePlaceholder"),
    required: true,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "example@mail.com",
    required: true,
  },
  ...(!editUser
    ? [
        {
          name: "password",
          label: i18n.t("admin:usersUi.form.password"),
          type: "password",
          placeholder: i18n.t("admin:usersUi.form.passwordPlaceholder"),
          required: true,
        },
      ]
    : []),
  {
    name: "phone",
    label: i18n.t("admin:usersUi.form.phone"),
    placeholder: i18n.t("admin:usersUi.form.phonePlaceholder"),
  },
  {
    name: "role",
    label: i18n.t("admin:usersUi.form.role"),
    type: "select",
    options: [
      { label: ROLE_LABELS.admin, value: "admin" },
      { label: ROLE_LABELS.manager, value: "manager" },
      { label: ROLE_LABELS.sales, value: "sales" },
      { label: ROLE_LABELS.support, value: "support" },
      { label: ROLE_LABELS.warehouse, value: "warehouse" },
      { label: ROLE_LABELS.content, value: "content" },
      { label: ROLE_LABELS.customer, value: "customer" },
    ],
    required: true,
  },
  {
    name: "address",
    label: i18n.t("admin:usersUi.form.address"),
    placeholder: i18n.t("admin:usersUi.form.addressPlaceholder"),
    fullWidth: true,
  },
  ...(editUser
    ? [
        {
          name: "points",
          label: "Điểm tích lũy (Loyalty)",
          type: "number",
          placeholder: "0",
        },
        {
          name: "rank",
          label: "Hạng thành viên",
          type: "select",
          options: [
            { label: "Bronze", value: "Bronze" },
            { label: "Silver", value: "Silver" },
            { label: "Gold", value: "Gold" },
            { label: "Platinum", value: "Platinum" },
          ],
        },
      ]
    : []),
];

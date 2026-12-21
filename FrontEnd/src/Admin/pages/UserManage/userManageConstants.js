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
    placeholder: i18n.t("admin:usersUi.avatarHint"),
  },
  {
    name: "username",
    label: i18n.t("admin:usersUi.form.username"),
    placeholder: i18n.t("admin:usersUi.form.usernamePlaceholder"),
    minLength: 3,
    maxLength: 50,
    helperText: i18n.t("admin:usersUi.usernameHelper"),
    required: true,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "example@mail.com",
    maxLength: 160,
    helperText: i18n.t("admin:usersUi.emailHelper"),
    required: true,
  },
  ...(!editUser
    ? [
        {
          name: "password",
          label: i18n.t("admin:usersUi.form.password"),
          type: "password",
          placeholder: i18n.t("admin:usersUi.form.passwordPlaceholder"),
          minLength: 6,
          maxLength: 100,
          helperText: i18n.t("admin:usersUi.passwordHelper"),
          required: true,
        },
      ]
    : []),
  {
    name: "phone",
    label: i18n.t("admin:usersUi.form.phone"),
    placeholder: i18n.t("admin:usersUi.form.phonePlaceholder"),
    minLength: 9,
    maxLength: 15,
    pattern: "^[0-9+\\s-]{9,15}$",
    helperText: i18n.t("admin:usersUi.phoneHelper"),
  },
  {
    name: "role",
    label: i18n.t("admin:usersUi.form.role"),
    type: "select",
    options: [
      { label: i18n.t("admin:roles.admin", ROLE_LABELS.admin), value: "admin" },
      { label: i18n.t("admin:roles.manager", ROLE_LABELS.manager), value: "manager" },
      { label: i18n.t("admin:roles.sales", ROLE_LABELS.sales), value: "sales" },
      { label: i18n.t("admin:roles.support", ROLE_LABELS.support), value: "support" },
      { label: i18n.t("admin:roles.warehouse", ROLE_LABELS.warehouse), value: "warehouse" },
      { label: i18n.t("admin:roles.content", ROLE_LABELS.content), value: "content" },
      { label: i18n.t("admin:roles.customer", ROLE_LABELS.customer), value: "customer" },
    ],
    required: true,
  },
  {
    name: "address",
    label: i18n.t("admin:usersUi.form.address"),
    placeholder: i18n.t("admin:usersUi.form.addressPlaceholder"),
    maxLength: 255,
    helperText: i18n.t("admin:usersUi.addressHelper"),
    fullWidth: true,
  },
  ...(editUser
    ? [
        {
          name: "points",
          label: i18n.t("admin:usersUi.pointsLabel"),
          type: "number",
          min: 0,
          max: 10000000,
          step: 1,
          placeholder: "0",
          helperText: i18n.t("admin:usersUi.pointsHelper"),
        },
        {
          name: "rank",
          label: i18n.t("admin:usersUi.rankLabel"),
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

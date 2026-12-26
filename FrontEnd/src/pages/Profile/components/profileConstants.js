export const getRankConfig = (rank) => {
  switch (rank) {
    case "Platinum":
      return {
        labelKey: "profilePage.ranks.platinum",
        fallbackLabel: "Bạch Kim",
        gradient: "from-cyan-500 via-blue-600 to-indigo-600",
        badgeBg:
          "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/25",
        iconType: "star",
      };
    case "Gold":
      return {
        labelKey: "profilePage.ranks.gold",
        fallbackLabel: "Vàng Sáng",
        gradient: "from-amber-400 via-yellow-500 to-orange-500",
        badgeBg:
          "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
        iconType: "award",
      };
    case "Silver":
      return {
        labelKey: "profilePage.ranks.silver",
        fallbackLabel: "Bạc Sang",
        gradient: "from-slate-400 via-slate-500 to-zinc-600",
        badgeBg:
          "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
        iconType: "award",
      };
    default:
      return {
        labelKey: "profilePage.ranks.bronze",
        fallbackLabel: "Thành Viên",
        gradient: "from-blue-500 to-indigo-600",
        badgeBg:
          "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25",
        iconType: "user",
      };
  }
};

export const PROFILE_FORM_FIELDS = [
  {
    name: "username",
    labelKey: "profilePage.fields.usernameLabel",
    placeholderKey: "profilePage.fields.usernamePlaceholder",
    iconType: "user",
  },
  {
    name: "email",
    labelKey: "profilePage.fields.emailLabel",
    placeholderKey: "profilePage.fields.emailPlaceholder",
    iconType: "mail",
    type: "email",
    readOnly: true,
  },
  {
    name: "phone",
    labelKey: "profilePage.fields.phoneLabel",
    placeholderKey: "profilePage.fields.phonePlaceholder",
    iconType: "phone",
    type: "tel",
  },
  {
    name: "address",
    labelKey: "profilePage.fields.addressLabel",
    placeholderKey: "profilePage.fields.addressPlaceholder",
    iconType: "map",
    colSpan: true,
  },
];

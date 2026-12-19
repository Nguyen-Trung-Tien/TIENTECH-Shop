import {
  LayoutDashboard,
  BarChart3,
  Search,
  ShoppingBag,
  CreditCard,
  Package,
  Layers,
  Tag,
  Users,
  TicketPercent,
  MessageSquare,
  Mail,
  MessageCircle,
  Settings2,
  ArrowLeftRight,
  ShieldCheck,
  Boxes,
  ShieldAlert,
  ShoppingCart,
  SlidersHorizontal,
  FileText,
  Award,
  ReceiptText,
} from "lucide-react";

/**
 * Single Source of Truth for the Dual-Pane Admin Console navigation.
 * Shared by AdminRail, AdminSubNav, AdminTopbar, and CommandPaletteModal.
 */
export const getAdminDomains = (t) => [
  {
    id: "overview",
    label: t("sidebar.sections.overview"),
    icon: LayoutDashboard,
    defaultTo: "/admin/dashboard",
    items: [
      {
        to: "/admin/dashboard",
        label: t("sidebar.items.dashboard"),
        icon: LayoutDashboard,
      },
      {
        to: "/admin/revenue",
        label: t("sidebar.items.revenue"),
        icon: BarChart3,
      },
      {
        to: "/admin/search",
        label: t("header.routes./admin/search"),
        icon: Search,
      },
    ],
  },
  {
    id: "commerce",
    label: t("sidebar.sections.sales"),
    icon: ShoppingBag,
    defaultTo: "/admin/orders",
    badgeKeys: ["cancelRequestedCount", "returnRequestedCount"],
    items: [
      {
        to: "/admin/orders",
        label: t("sidebar.items.allOrders"),
        icon: ShoppingBag,
        exactNoTab: true,
      },
      {
        to: "/admin/orders?tab=cancel_requested",
        label: t("sidebar.items.cancelRequests"),
        icon: ShoppingBag,
        badgeKey: "cancelRequestedCount",
        badgeTone: "rose",
      },
      {
        to: "/admin/orders?tab=return_requested",
        label: t("sidebar.items.returnRequests"),
        icon: ShoppingBag,
        badgeKey: "returnRequestedCount",
        badgeTone: "amber",
      },
      {
        to: "/admin/invoices",
        label: t("sidebar.items.invoices"),
        icon: ReceiptText,
      },
      {
        to: "/admin/payment",
        label: t("sidebar.items.payment"),
        icon: CreditCard,
      },
    ],
  },
  {
    id: "catalog",
    label: t("sidebar.sections.catalog"),
    icon: Package,
    defaultTo: "/admin/products",
    badgeKeys: ["lowStockCount"],
    items: [
      {
        to: "/admin/products",
        label: t("sidebar.items.products"),
        icon: Package,
        badgeKey: "lowStockCount",
        badgeTone: "amber",
      },
      {
        to: "/admin/categories",
        label: t("sidebar.items.categories"),
        icon: Layers,
      },
      {
        to: "/admin/brands",
        label: t("sidebar.items.brands"),
        icon: Tag,
      },
      {
        to: "/admin/attributes",
        label: t("sidebar.items.attributes"),
        icon: SlidersHorizontal,
      },
      {
        to: "/admin/inventory",
        label: t("sidebar.items.inventory"),
        icon: Boxes,
      },
      {
        to: "/admin/articles",
        label: t("sidebar.items.articles"),
        icon: FileText,
      },
    ],
  },
  {
    id: "customers",
    label: t("sidebar.sections.customers"),
    icon: Users,
    defaultTo: "/admin/users",
    badgeKeys: ["pendingTradeInsCount", "inRepairWarrantiesCount", "abandonedCartsCount"],
    items: [
      {
        to: "/admin/users",
        label: t("sidebar.items.users"),
        icon: Users,
      },
      {
        to: "/admin/vouchers",
        label: t("sidebar.items.vouchers"),
        icon: TicketPercent,
      },
      {
        to: "/admin/loyalty",
        label: t("sidebar.items.loyalty"),
        icon: Award,
      },
      {
        to: "/admin/abandoned-carts",
        label: t("sidebar.items.abandonedCarts"),
        icon: ShoppingCart,
        badgeKey: "abandonedCartsCount",
        badgeTone: "amber",
      },
      {
        to: "/admin/trade-in",
        label: t("sidebar.items.tradeIn"),
        icon: ArrowLeftRight,
        badgeKey: "pendingTradeInsCount",
        badgeTone: "amber",
      },
      {
        to: "/admin/warranties",
        label: t("sidebar.items.warranties"),
        icon: ShieldCheck,
        badgeKey: "inRepairWarrantiesCount",
        badgeTone: "rose",
      },
      {
        to: "/admin/reviews",
        label: t("sidebar.items.reviews"),
        icon: MessageSquare,
      },
      {
        to: "/admin/contacts",
        label: t("sidebar.items.contacts"),
        icon: Mail,
      },
      {
        to: "/admin/live-chat",
        label: t("sidebar.items.liveChat"),
        icon: MessageCircle,
      },
    ],
  },
  {
    id: "system",
    label: t("sidebar.sections.config"),
    icon: Settings2,
    defaultTo: "/admin/settings",
    items: [
      {
        to: "/admin/audit-logs",
        label: t("sidebar.items.auditLogs"),
        icon: ShieldAlert,
      },
      {
        to: "/admin/settings",
        label: t("sidebar.items.settings"),
        icon: Settings2,
      },
    ],
  },
];

export const isAdminNavItemActive = (item, pathname, search) => {
  const fullPath = `${pathname}${search || ""}`;
  if (item.to.includes("?")) {
    return fullPath === item.to;
  }
  if (item.exactNoTab) {
    return (
      (pathname === item.to || pathname.startsWith("/admin/order/")) &&
      !String(search || "").includes("tab=")
    );
  }
  if (item.to === "/admin/dashboard") {
    return pathname === "/admin" || pathname === "/admin/dashboard";
  }
  if (item.to === "/admin/products") {
    return (
      pathname.startsWith("/admin/products") ||
      pathname.startsWith("/admin/product/")
    );
  }
  return pathname.startsWith(item.to);
};

export const findActiveDomain = (domains, pathname, search) => {
  for (const domain of domains) {
    if (domain.items.some((item) => isAdminNavItemActive(item, pathname, search))) {
      return domain;
    }
  }
  return domains[0];
};

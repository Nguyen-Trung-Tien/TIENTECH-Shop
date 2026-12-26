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

import { hasPermission, hasAnyPermission } from "../../utils/rbac";

/**
 * Single Source of Truth for the Dual-Pane Admin Console navigation.
 * Shared by AdminRail, AdminSubNav, AdminTopbar, Sidebar, and CommandPaletteModal.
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
        permission: "dashboard:view",
      },
      {
        to: "/admin/revenue",
        label: t("sidebar.items.revenue"),
        icon: BarChart3,
        permission: "revenue:view",
      },
      {
        to: "/admin/search",
        label: t("header.routes./admin/search"),
        icon: Search,
        permission: "dashboard:view",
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
        permission: "orders:read",
      },
      {
        to: "/admin/orders?tab=cancel_requested",
        label: t("sidebar.items.cancelRequests"),
        icon: ShoppingBag,
        badgeKey: "cancelRequestedCount",
        badgeTone: "rose",
        permission: "orders:read",
      },
      {
        to: "/admin/orders?tab=return_requested",
        label: t("sidebar.items.returnRequests"),
        icon: ShoppingBag,
        badgeKey: "returnRequestedCount",
        badgeTone: "amber",
        permission: "orders:read",
      },
      {
        to: "/admin/invoices",
        label: t("sidebar.items.invoices"),
        icon: ReceiptText,
        permission: "invoices:read",
      },
      {
        to: "/admin/payment",
        label: t("sidebar.items.payment"),
        icon: CreditCard,
        permission: "payments:read",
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
        permission: "products:read",
      },
      {
        to: "/admin/categories",
        label: t("sidebar.items.categories"),
        icon: Layers,
        permission: "categories:manage",
      },
      {
        to: "/admin/brands",
        label: t("sidebar.items.brands"),
        icon: Tag,
        permission: "brands:manage",
      },
      {
        to: "/admin/attributes",
        label: t("sidebar.items.attributes"),
        icon: SlidersHorizontal,
        permission: "attributes:manage",
      },
      {
        to: "/admin/inventory",
        label: t("sidebar.items.inventory"),
        icon: Boxes,
        permission: "inventory:read",
      },
      {
        to: "/admin/articles",
        label: t("sidebar.items.articles"),
        icon: FileText,
        permission: "articles:manage",
      },
    ],
  },
  {
    id: "marketing",
    label: t("sidebar.sections.marketing", { defaultValue: "Growth & Marketing" }),
    icon: TicketPercent,
    defaultTo: "/admin/vouchers",
    badgeKeys: ["abandonedCartsCount"],
    items: [
      {
        to: "/admin/vouchers",
        label: t("sidebar.items.vouchers"),
        icon: TicketPercent,
        permission: "vouchers:read",
      },
      {
        to: "/admin/loyalty",
        label: t("sidebar.items.loyalty"),
        icon: Award,
        permission: "loyalty:manage",
      },
      {
        to: "/admin/abandoned-carts",
        label: t("sidebar.items.abandonedCarts"),
        icon: ShoppingCart,
        badgeKey: "abandonedCartsCount",
        badgeTone: "amber",
        permission: "abandoned_carts:manage",
      },
    ],
  },
  {
    id: "afterSales",
    label: t("sidebar.sections.afterSales", { defaultValue: "After-Sales" }),
    icon: ShieldCheck,
    defaultTo: "/admin/warranties",
    badgeKeys: ["pendingTradeInsCount", "inRepairWarrantiesCount"],
    items: [
      {
        to: "/admin/trade-in",
        label: t("sidebar.items.tradeIn"),
        icon: ArrowLeftRight,
        badgeKey: "pendingTradeInsCount",
        badgeTone: "amber",
        permission: "trade_in:read",
      },
      {
        to: "/admin/warranties",
        label: t("sidebar.items.warranties"),
        icon: ShieldCheck,
        badgeKey: "inRepairWarrantiesCount",
        badgeTone: "rose",
        permission: "warranty:read",
      },
    ],
  },
  {
    id: "customers",
    label: t("sidebar.sections.customers"),
    icon: Users,
    defaultTo: "/admin/users",
    items: [
      {
        to: "/admin/users",
        label: t("sidebar.items.users"),
        icon: Users,
        permission: "users:read",
      },
      {
        to: "/admin/reviews",
        label: t("sidebar.items.reviews"),
        icon: MessageSquare,
        permission: "reviews:read",
      },
      {
        to: "/admin/contacts",
        label: t("sidebar.items.contacts"),
        icon: Mail,
        permission: "tickets:manage",
      },
      {
        to: "/admin/live-chat",
        label: t("sidebar.items.liveChat"),
        icon: MessageCircle,
        permission: "live_chat:manage",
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
        permission: "audit_logs:view",
      },
      {
        to: "/admin/settings",
        label: t("sidebar.items.settings"),
        icon: Settings2,
        permission: "settings:manage",
      },
    ],
  },
];

export const filterAdminDomainsByRole = (domains, role) =>
  (domains || [])
    .map((domain) => ({
      ...domain,
      items: (domain.items || []).filter((item) => {
        if (!item.permission && !item.permissions) return true;
        if (item.permissions) return hasAnyPermission(role, item.permissions);
        return hasPermission(role, item.permission);
      }),
    }))
    .filter((domain) => domain.items.length > 0);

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

/**
 * Pure rule-based engine that turns realtime Admin telemetry
 * (dashboard counts, sidebar counters, AI vector index status)
 * into prioritized Next-Best-Action & Quick-Create suggestions.
 *
 * Returns at most `maxItems` actions sorted by priority:
 *   critical -> warning -> opportunity
 */
export function buildAdminSmartSuggestions({
  dashboardData = {},
  counters = {},
  vectorStatus = null,
  maxItems = 6,
} = {}) {
  const cancelCount = Number(
    dashboardData?.cancelRequestedCount ?? counters?.cancelRequestedCount ?? 0,
  );
  const returnCount = Number(
    dashboardData?.returnRequestedCount ?? counters?.returnRequestedCount ?? 0,
  );
  const lowStockCount = Number(
    dashboardData?.lowStockCount ?? counters?.lowStockCount ?? 0,
  );
  const abandonedCartsCount = Number(
    counters?.abandonedCartsCount ?? dashboardData?.abandonedCartsCount ?? 0,
  );
  const pendingTradeInsCount = Number(counters?.pendingTradeInsCount ?? 0);
  const inRepairWarrantiesCount = Number(counters?.inRepairWarrantiesCount ?? 0);

  const missingEmbeddings = Number(
    vectorStatus?.missingEmbeddings ??
      vectorStatus?.missing ??
      (vectorStatus?.totalProducts != null && vectorStatus?.indexedCount != null
        ? Math.max(0, Number(vectorStatus.totalProducts) - Number(vectorStatus.indexedCount))
        : 0),
  );

  const actions = [];

  if (cancelCount > 0) {
    actions.push({
      id: "cancelOrders",
      priority: "critical",
      count: cancelCount,
      type: "link",
      to: "/admin/orders?tab=cancel_requested",
      i18nKey: "adminSmart.actions.cancelOrders",
    });
  }

  if (returnCount > 0) {
    actions.push({
      id: "returnOrders",
      priority: "critical",
      count: returnCount,
      type: "link",
      to: "/admin/orders?tab=return_requested",
      i18nKey: "adminSmart.actions.returnOrders",
    });
  }

  if (lowStockCount > 0) {
    actions.push({
      id: "lowStock",
      priority: "warning",
      count: lowStockCount,
      type: "link",
      to: "/admin/inventory?action=restock",
      i18nKey: "adminSmart.actions.lowStock",
    });
  }

  if (abandonedCartsCount > 0) {
    actions.push({
      id: "abandonedCarts",
      priority: "warning",
      count: abandonedCartsCount,
      type: "link",
      to: "/admin/vouchers?preset=recovery",
      i18nKey: "adminSmart.actions.abandonedCarts",
    });
  }

  if (pendingTradeInsCount > 0) {
    actions.push({
      id: "pendingTradeIns",
      priority: "warning",
      count: pendingTradeInsCount,
      type: "link",
      to: "/admin/trade-in",
      i18nKey: "adminSmart.actions.pendingTradeIns",
    });
  }

  if (inRepairWarrantiesCount > 0) {
    actions.push({
      id: "inRepairWarranties",
      priority: "warning",
      count: inRepairWarrantiesCount,
      type: "link",
      to: "/admin/warranties",
      i18nKey: "adminSmart.actions.inRepairWarranties",
    });
  }

  if (missingEmbeddings > 0) {
    actions.push({
      id: "missingEmbeddings",
      priority: "opportunity",
      count: missingEmbeddings,
      type: "syncVector",
      i18nKey: "adminSmart.actions.missingEmbeddings",
    });
  }

  // Always offer proactive growth / Quick-Create suggestions if queue has room
  const proactive = [
    {
      id: "createVoucher",
      priority: "opportunity",
      count: 0,
      type: "link",
      to: "/admin/vouchers",
      i18nKey: "adminSmart.actions.createVoucher",
    },
    {
      id: "createArticle",
      priority: "opportunity",
      count: 0,
      type: "link",
      to: "/admin/articles",
      i18nKey: "adminSmart.actions.createArticle",
    },
    {
      id: "viewForecast",
      priority: "opportunity",
      count: 0,
      type: "link",
      to: "/admin/revenue",
      i18nKey: "adminSmart.actions.viewForecast",
    },
  ];

  for (const item of proactive) {
    if (actions.length >= maxItems) break;
    actions.push(item);
  }

  const order = { critical: 0, warning: 1, opportunity: 2 };
  return actions
    .sort((a, b) => (order[a.priority] ?? 9) - (order[b.priority] ?? 9))
    .slice(0, maxItems);
}

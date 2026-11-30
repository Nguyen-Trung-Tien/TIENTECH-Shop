"use strict";
const { addIndexIfNotExists, removeIndexIfExists } = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface) {
    // Orders hot query indexes
    await addIndexIfNotExists(queryInterface, "Orders", ["userId", "createdAt"], {
      name: "idx_orders_user_created",
    });
    await addIndexIfNotExists(queryInterface, "Orders", ["status", "createdAt"], {
      name: "idx_orders_status_created",
    });
    await addIndexIfNotExists(queryInterface, "Orders", ["paymentStatus", "createdAt"], {
      name: "idx_orders_payment_status_created",
    });

    // Notifications unread count & feed index
    await addIndexIfNotExists(queryInterface, "Notifications", ["userId", "isRead", "createdAt"], {
      name: "idx_notifications_user_read_created",
    });

    // AuditLogs query indexes
    await addIndexIfNotExists(queryInterface, "AuditLogs", ["adminId", "createdAt"], {
      name: "idx_auditlogs_admin_created",
    });
    await addIndexIfNotExists(queryInterface, "AuditLogs", ["targetUserId", "createdAt"], {
      name: "idx_auditlogs_target_created",
    });
    await addIndexIfNotExists(queryInterface, "AuditLogs", ["action", "createdAt"], {
      name: "idx_auditlogs_action_created",
    });

    // OrderItems return workflow index
    await addIndexIfNotExists(queryInterface, "OrderItems", ["orderId", "returnStatus"], {
      name: "idx_orderitems_order_return",
    });

    // Vouchers active window index
    await addIndexIfNotExists(queryInterface, "Vouchers", ["isActive", "startDate", "endDate"], {
      name: "idx_vouchers_active_window",
    });

    // CartItems composite lookup index
    await addIndexIfNotExists(queryInterface, "CartItems", ["cartId", "productId", "variantId"], {
      name: "idx_cartitems_cart_product_variant",
    });
  },

  async down(queryInterface) {
    await removeIndexIfExists(queryInterface, "Orders", "idx_orders_user_created");
    await removeIndexIfExists(queryInterface, "Orders", "idx_orders_status_created");
    await removeIndexIfExists(queryInterface, "Orders", "idx_orders_payment_status_created");
    await removeIndexIfExists(queryInterface, "Notifications", "idx_notifications_user_read_created");
    await removeIndexIfExists(queryInterface, "AuditLogs", "idx_auditlogs_admin_created");
    await removeIndexIfExists(queryInterface, "AuditLogs", "idx_auditlogs_target_created");
    await removeIndexIfExists(queryInterface, "AuditLogs", "idx_auditlogs_action_created");
    await removeIndexIfExists(queryInterface, "OrderItems", "idx_orderitems_order_return");
    await removeIndexIfExists(queryInterface, "Vouchers", "idx_vouchers_active_window");
    await removeIndexIfExists(queryInterface, "CartItems", "idx_cartitems_cart_product_variant");
  },
};

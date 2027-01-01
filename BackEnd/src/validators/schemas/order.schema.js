const { z } = require("zod");

const orderSchema = z.object({
  body: z.object({
    userId: z.union([z.string(), z.number()]).optional(),
    shippingAddress: z.string().min(1, "Địa chỉ giao hàng không được để trống"),
    shippingProvince: z.string().max(255).nullable().optional(),
    shippingProvider: z.preprocess(
      (val) => (typeof val === "string" ? val.toLowerCase() : val),
      z.enum(["ghn", "ghtk"])
    ).optional(),
    receiverName: z.string().min(1, "Tên người nhận không được để trống"),
    receiverPhone: z.string().min(1, "Số điện thoại người nhận không được để trống"),
    paymentMethod: z.preprocess(
      (val) => (typeof val === "string" ? val.toLowerCase() : val),
      z.enum(["cod", "bank", "paypal", "momo", "vnpay"])
    ).default("cod"),
    note: z.string().nullable().optional(),
    voucherCode: z.string().nullable().optional(),
    pointsUsed: z.coerce.number().int().min(0, "Số điểm sử dụng không hợp lệ").optional().default(0),
    checkoutMode: z.enum(["cart", "buy_now"]).optional(),
    paymentStatus: z.string().optional(),
    paypalDetails: z.any().optional(),
    orderItems: z.array(z.object({
      productId: z.union([z.string(), z.number()]),
      variantId: z.union([z.string(), z.number()]).nullable().optional(),
      quantity: z.coerce.number().int().positive("Số lượng phải lớn hơn 0"),
      cartItemId: z.union([z.string(), z.number()]).nullable().optional(),
    })).min(1, "Đơn hàng phải có ít nhất một sản phẩm"),
  }),
});

const trackOrderSchema = z.object({
  body: z.object({
    orderCode: z.string().trim().min(3, "Vui lòng nhập mã đơn hàng hợp lệ").max(64),
    contact: z.string().trim().min(5, "Vui lòng nhập số điện thoại hoặc email đặt hàng").max(120),
  }),
});

const changePaymentMethodSchema = z.object({
  body: z.object({
    paymentMethod: z.preprocess(
      (val) => (typeof val === "string" ? val.toLowerCase() : val),
      z.enum(["cod", "bank", "paypal", "momo", "vnpay"])
    ),
  }),
});

const cartItemSchema = z.object({
  body: z.object({
    productId: z.union([z.string(), z.number()]),
    variantId: z.union([z.string(), z.number()]).nullable().optional(),
    quantity: z.number().int().positive("Số lượng phải lớn hơn 0"),
    cartId: z.union([z.string(), z.number()]).optional(),
  }),
});

const updateCartItemSchema = z.object({
  body: z.object({
    quantity: z.number().int().positive("Số lượng phải lớn hơn 0"),
  }),
});

const createCartSchema = z.object({
  body: z.object({
    userId: z.union([z.string(), z.number()]).optional(),
  }).passthrough().optional(),
});

const updateCartSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID giỏ hàng không hợp lệ"),
  }),
  body: z.object({}).passthrough(),
});

const validateCartSchema = z.object({
  body: z.object({
    items: z.array(
      z.object({
        productId: z.coerce.number().int().positive("Mã sản phẩm không hợp lệ"),
        variantId: z.coerce.number().int().positive().nullable().optional(),
        quantity: z.coerce.number().int().positive("Số lượng phải lớn hơn 0"),
      }).passthrough()
    ),
  }),
});

const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Thiếu mã đơn hàng"),
  }),
  body: z.object({
    status: z.enum([
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "shipping",
      "delivered",
      "completed",
      "cancelled",
      "cancel_requested",
      "return_requested",
      "returned",
      "refunded",
    ]),
    cancelReason: z.string().max(500).optional(),
    reason: z.string().max(500).optional(),
    trackingNumber: z.string().max(100).optional(),
  }),
});

const bulkUpdateOrderStatusSchema = z.object({
  body: z
    .object({
      orderIds: z
        .array(z.union([z.string().min(1), z.number().int().positive()]))
        .min(1, "Vui lòng chọn ít nhất một đơn hàng")
        .max(50, "Tối đa chỉ xử lý 50 đơn hàng mỗi lần"),
      status: z.enum([
        "confirmed",
        "processing",
        "shipped",
        "shipping",
        "delivered",
        "completed",
        "cancelled",
      ]),
      reason: z.string().max(500).optional(),
    })
    .refine(
      (data) =>
        data.status !== "cancelled" ||
        (typeof data.reason === "string" && data.reason.trim().length > 0),
      {
        message: "Vui lòng nhập lý do khi hủy đơn hàng hàng loạt",
        path: ["reason"],
      }
    ),
});

const returnRequestSchema = z.object({
  body: z
    .object({
      orderItemId: z.coerce.number().int().positive().optional(),
      orderId: z.union([z.string().min(1), z.number().int().positive()]).optional(),
      reason: z.string().min(3, "Vui lòng nhập lý do hoàn trả").max(1000),
      images: z.array(z.string()).optional(),
    })
    .refine((data) => Boolean(data.orderItemId || data.orderId), {
      message: "orderItemId là bắt buộc",
      path: ["orderItemId"],
    }),
});

const returnActionSchema = z.object({
  body: z
    .object({
      orderItemId: z.coerce.number().int().positive().optional(),
      orderId: z.union([z.string().min(1), z.number().int().positive()]).optional(),
      action: z.enum(["approve", "reject", "approved", "rejected"]),
      adminNote: z.string().max(1000).optional(),
    })
    .refine((data) => Boolean(data.orderItemId || data.orderId), {
      message: "orderItemId là bắt buộc",
      path: ["orderItemId"],
    }),
});

const createOrderItemSchema = z.object({
  body: z.object({
    orderId: z.coerce.number().int().positive("Mã đơn hàng không hợp lệ"),
    productId: z.coerce.number().int().positive("Mã sản phẩm không hợp lệ"),
    quantity: z.coerce.number().int().positive("Số lượng phải lớn hơn 0"),
    price: z.coerce.number().nonnegative().optional(),
  }).passthrough(),
});

const updateOrderItemSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID chi tiết đơn hàng không hợp lệ"),
  }),
  body: z.object({
    quantity: z.coerce.number().int().positive().optional(),
  }).passthrough(),
});

const orderItemReturnRequestSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID chi tiết đơn hàng không hợp lệ"),
  }),
  body: z.object({
    reason: z.string().trim().min(3, "Vui lòng nhập lý do trả hàng").max(1000),
  }).passthrough(),
});

const orderItemProcessReturnSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID chi tiết đơn hàng không hợp lệ"),
  }),
  body: z.object({
    status: z.string().optional(),
    action: z.string().optional(),
  }).passthrough().refine((b) => Boolean(b.status || b.action), {
    message: "Thiếu trạng thái hoặc hành động xử lý trả hàng",
  }),
});

const createPaymentSchema = z.object({
  body: z
    .object({
      orderId: z.union([z.string(), z.number()]).refine((val) => String(val).trim().length > 0, {
        message: "Mã đơn hàng (orderId) là bắt buộc",
      }),
      method: z.string().trim().min(1, "Phương thức thanh toán là bắt buộc").max(50).optional(),
      paymentMethod: z.string().trim().min(1, "Phương thức thanh toán là bắt buộc").max(50).optional(),
      amount: z.coerce.number().positive("Số tiền thanh toán phải lớn hơn 0").optional(),
      note: z.string().max(1000).optional(),
      transactionId: z.string().max(200).optional(),
    })
    .refine((data) => Boolean(data.method || data.paymentMethod), {
      message: "Phương thức thanh toán là bắt buộc",
      path: ["method"],
    }),
});

const paypalCaptureSchema = z.object({
  body: z.object({
    orderId: z.coerce.number().int().positive("Mã đơn hàng không hợp lệ"),
    paypalOrderId: z.string().trim().min(5, "Mã PayPal Order không hợp lệ").max(128),
  }),
});

const updateOrderPaymentStatusSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("Mã đơn hàng không hợp lệ"),
  }),
  body: z.object({
    paymentStatus: z.enum(["unpaid", "paid", "refunded"]),
  }).passthrough(),
});

const updatePaymentSchema = z.object({
  params: z.object({
    orderId: z.coerce.number().int().positive("Mã đơn hàng không hợp lệ"),
  }),
  body: z.object({
    paymentStatus: z.string().min(1).optional(),
    status: z.string().min(1).optional(),
    note: z.string().max(1000).optional(),
    transactionId: z.string().max(200).optional(),
  }).passthrough(),
});

const completePaymentSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("Mã thanh toán không hợp lệ"),
  }),
  body: z.object({
    transactionId: z.string().max(200).optional(),
  }).passthrough().optional(),
});

const refundPaymentSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("Mã thanh toán không hợp lệ"),
  }),
  body: z.object({
    note: z.string().max(1000).optional(),
    refundNote: z.string().max(1000).optional(),
  }).passthrough().optional(),
});

const createVnpayPaymentSchema = z.object({
  body: z.object({
    orderCode: z.string().trim().min(1, "Thiếu mã đơn hàng (orderCode)").max(100),
  }).passthrough(),
});

module.exports = {
  orderSchema,
  trackOrderSchema,
  changePaymentMethodSchema,
  cartItemSchema,
  updateCartItemSchema,
  createCartSchema,
  updateCartSchema,
  validateCartSchema,
  updateOrderStatusSchema,
  bulkUpdateOrderStatusSchema,
  returnRequestSchema,
  returnActionSchema,
  createOrderItemSchema,
  updateOrderItemSchema,
  orderItemReturnRequestSchema,
  orderItemProcessReturnSchema,
  createPaymentSchema,
  paypalCaptureSchema,
  updateOrderPaymentStatusSchema,
  updatePaymentSchema,
  completePaymentSchema,
  refundPaymentSchema,
  createVnpayPaymentSchema,
};

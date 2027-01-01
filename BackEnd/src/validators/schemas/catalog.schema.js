const { z } = require("zod");

const voucherSchema = z.object({
  body: z
    .object({
      code: z.string().min(3, "Mã voucher phải ít nhất 3 ký tự").max(20),
      name: z.string().min(1, "Tên voucher không được để trống"),
      description: z.string().max(1000).nullable().optional(),
      type: z.enum(["percentage", "fixed"]),
      value: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
        z.number().positive("Giá trị phải lớn hơn 0"),
      ),
      minOrderValue: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? 0 : Number(val)),
        z.number().nonnegative().optional().default(0),
      ),
      maxDiscount: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? null : Number(val)),
        z.number().nonnegative().nullable().optional(),
      ),
      startDate: z.string().refine((val) => !isNaN(Date.parse(val)), "Ngày bắt đầu không hợp lệ"),
      endDate: z.string().refine((val) => !isNaN(Date.parse(val)), "Ngày kết thúc không hợp lệ"),
      maxUsage: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? 100 : Number(val)),
        z.number().int().positive().optional().default(100),
      ),
      perUserUsage: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? 1 : Number(val)),
        z.number().int().positive().optional().default(1),
      ),
      isActive: z.boolean().optional().default(true),
      isPublic: z.boolean().optional().default(true),
      targetUserIds: z.array(z.coerce.number().int().positive()).nullable().optional(),
    })
    .refine((d) => new Date(d.startDate) < new Date(d.endDate), {
      message: "Ngày kết thúc phải sau ngày bắt đầu",
      path: ["endDate"],
    })
    .refine((d) => d.type !== "percentage" || d.value <= 100, {
      message: "Phần trăm giảm giá không được vượt quá 100%",
      path: ["value"],
    }),
});

const updateVoucherSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID voucher không hợp lệ"),
  }),
  body: z
    .object({
      code: z.string().min(3, "Mã voucher phải ít nhất 3 ký tự").max(20).optional(),
      name: z.string().min(1).optional(),
      description: z.string().max(1000).nullable().optional(),
      type: z.enum(["percentage", "fixed"]).optional(),
      value: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
        z.number().positive("Giá trị phải lớn hơn 0").optional(),
      ),
      minOrderValue: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
        z.number().nonnegative().optional(),
      ),
      maxDiscount: z.preprocess(
        (val) => (val === "" || val === null ? null : val === undefined ? undefined : Number(val)),
        z.number().nonnegative().nullable().optional(),
      ),
      startDate: z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), "Ngày bắt đầu không hợp lệ")
        .optional(),
      endDate: z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), "Ngày kết thúc không hợp lệ")
        .optional(),
      maxUsage: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
        z.number().int().positive().optional(),
      ),
      perUserUsage: z.preprocess(
        (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
        z.number().int().positive().optional(),
      ),
      isActive: z.boolean().optional(),
      isPublic: z.boolean().optional(),
      targetUserIds: z.array(z.coerce.number().int().positive()).nullable().optional(),
    })
    .refine((d) => !d.startDate || !d.endDate || new Date(d.startDate) < new Date(d.endDate), {
      message: "Ngày kết thúc phải sau ngày bắt đầu",
      path: ["endDate"],
    })
    .refine((d) => d.type !== "percentage" || d.value === undefined || d.value <= 100, {
      message: "Phần trăm giảm giá không được vượt quá 100%",
      path: ["value"],
    }),
});

const checkVoucherSchema = z.object({
  body: z.object({
    code: z.string().min(1, "Thiếu mã voucher"),
    orderTotal: z.number().positive("Tổng đơn hàng phải lớn hơn 0"),
  }),
});

const createProductSchema = z.object({
  body: z.object({
    name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? "Tên sản phẩm không được để trống"
            : "Tên sản phẩm phải là chuỗi ký tự",
      })
      .min(1, "Tên sản phẩm không được để trống"),
    sku: z.string().optional(),
    slug: z.string().optional(),
    brandId: z.union([z.string(), z.number(), z.null()]).optional(),
    categoryId: z.union([z.string(), z.number(), z.null()]).optional(),
    basePrice: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
      z.number().nonnegative("Giá sản phẩm không hợp lệ").optional(),
    ),
    price: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
      z.number().nonnegative("Giá sản phẩm không hợp lệ").optional(),
    ),
    discount: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
      z.number().min(0, "Giảm giá phải >= 0").max(100, "Giảm giá không vượt quá 100%").optional(),
    ),
    stock: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
      z.number().int().nonnegative("Tồn kho không được âm").optional(),
    ),
    totalStock: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? undefined : Number(val)),
      z.number().int().nonnegative("Tồn kho không được âm").optional(),
    ),
    description: z.string().nullable().optional(),
    specifications: z.any().optional(),
    variants: z.any().optional(),
    attributes: z.any().optional(),
    options: z.any().optional(),
    image: z.any().optional(),
    deletedImages: z.any().optional(),
    isActive: z.union([z.boolean(), z.string(), z.number()]).optional(),
    hasVariants: z.union([z.boolean(), z.string(), z.number()]).optional(),
    isFlashSale: z.union([z.boolean(), z.string(), z.number()]).optional(),
    flashSalePrice: z.preprocess(
      (val) => (val === "" || val === null ? null : val === undefined ? undefined : Number(val)),
      z.number().nonnegative("Giá Flash Sale không hợp lệ").nullable().optional(),
    ),
    flashSaleStart: z.union([z.string(), z.null()]).optional(),
    flashSaleEnd: z.union([z.string(), z.null()]).optional(),
    flashSaleStock: z.preprocess(
      (val) => (val === "" || val === null ? null : val === undefined ? undefined : Number(val)),
      z.number().int().positive("Hạn mức Flash Sale phải > 0").nullable().optional(),
    ),
    flashSaleMaxPerUser: z.preprocess(
      (val) => (val === "" || val === null ? null : val === undefined ? undefined : Number(val)),
      z.number().int().positive("Giới hạn mỗi khách phải > 0").nullable().optional(),
    ),
  }),
});

const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
});

const generateDescriptionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, "Vui lòng nhập tên sản phẩm").max(255),
    keywords: z.string().max(2000).optional().default(""),
  }).passthrough(),
});

const brandCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, "Tên thương hiệu không được để trống").max(150),
    slug: z.string().max(200).optional(),
    description: z.string().nullable().optional(),
  }).passthrough(),
});

const brandUpdateSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID thương hiệu không hợp lệ"),
  }),
  body: z.object({
    name: z.string().trim().min(1, "Tên thương hiệu không được để trống").max(150).optional(),
  }).passthrough(),
});

const categoryCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, "Tên danh mục không được để trống").max(150),
    slug: z.string().max(200).optional(),
    description: z.string().nullable().optional(),
    parentId: z.union([z.coerce.number().int().positive(), z.literal(""), z.null()]).optional(),
  }).passthrough(),
});

const categoryUpdateSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID danh mục không hợp lệ"),
  }),
  body: z.object({
    name: z.string().trim().min(1, "Tên danh mục không được để trống").max(150).optional(),
  }).passthrough(),
});

const variantCreateSchema = z.object({
  body: z.object({
    productId: z.coerce.number().int().positive("Mã sản phẩm không hợp lệ"),
    sku: z.string().trim().min(1, "SKU biến thể không được để trống").max(100),
    price: z.coerce.number().nonnegative("Giá biến thể không hợp lệ"),
    discount: z.coerce.number().min(0).max(100).optional().default(0),
    stock: z.coerce.number().int().nonnegative("Tồn kho không hợp lệ").optional().default(0),
  }).passthrough(),
});

const variantUpdateSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID biến thể không hợp lệ"),
  }),
  body: z.object({
    price: z.coerce.number().nonnegative("Giá biến thể không hợp lệ").optional(),
    discount: z.coerce.number().min(0).max(100).optional(),
    stock: z.coerce.number().int().nonnegative("Tồn kho không hợp lệ").optional(),
  }).passthrough(),
});

const wishlistAddSchema = z.object({
  body: z.object({
    productId: z.coerce.number().int().positive("Mã sản phẩm không hợp lệ"),
  }).passthrough(),
});

const syncEmbeddingsSchema = z.object({
  body: z
    .object({
      mode: z.enum(["missing", "stale", "all"]).optional().default("missing"),
    })
    .passthrough()
    .optional(),
});

const compareAiVerdictSchema = z.object({
  body: z
    .object({
      productIds: z
        .array(z.coerce.number().int().positive("ID sản phẩm không hợp lệ"))
        .min(2, "Cần ít nhất 2 sản phẩm để AI phân tích so sánh")
        .max(4, "Chỉ so sánh tối đa 4 sản phẩm cùng lúc"),
      useCase: z
        .enum(["general", "gaming", "office", "creative", "student", "battery"])
        .optional()
        .default("general"),
    })
    .passthrough(),
});

module.exports = {
  voucherSchema,
  updateVoucherSchema,
  checkVoucherSchema,
  createProductSchema,
  updateProductSchema,
  generateDescriptionSchema,
  brandCreateSchema,
  brandUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  variantCreateSchema,
  variantUpdateSchema,
  wishlistAddSchema,
  syncEmbeddingsSchema,
  compareAiVerdictSchema,
};

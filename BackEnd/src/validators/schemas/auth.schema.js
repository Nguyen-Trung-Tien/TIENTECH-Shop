const { z } = require("zod");

const strongPasswordSchema = z
  .string({
    error: (issue) =>
      issue.input === undefined
        ? "Mật khẩu là bắt buộc"
        : "Mật khẩu phải là chuỗi ký tự",
  })
  .min(8, "Mật khẩu phải có ít nhất 8 ký tự")
  .regex(/[A-Z]/, "Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa")
  .regex(/[a-z]/, "Mật khẩu phải chứa ít nhất 1 chữ cái viết thường")
  .regex(/\d/, "Mật khẩu phải chứa ít nhất 1 chữ số")
  .regex(
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/,
    "Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt",
  );

const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
    password: z.string().min(1, "Mật khẩu không được để trống"),
  }),
});

const registerSchema = z.object({
  body: z
    .object({
      email: z.string().email("Email không hợp lệ"),
      password: strongPasswordSchema,
      username: z
        .string()
        .min(3, "Tên người dùng phải có ít nhất 3 ký tự")
        .max(50, "Tên người dùng không được vượt quá 50 ký tự"),
      phone: z.union([z.string(), z.literal(""), z.null()]).optional(),
      address: z.union([z.string(), z.literal(""), z.null()]).optional(),
      avatar: z.any().optional(),
      confirmPassword: z.string().optional(),
      role: z
        .enum([
          "customer",
          "admin",
          "manager",
          "sales",
          "support",
          "warehouse",
          "content",
        ])
        .optional(),
      isActive: z.union([z.boolean(), z.string(), z.number()]).optional(),
    })
    .refine(
      (data) => !data.confirmPassword || data.password === data.confirmPassword,
      {
        message: "Mật khẩu xác nhận không khớp",
        path: ["confirmPassword"],
      },
    ),
});

const changePasswordSchema = z.object({
  body: z.object({
    oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu cũ"),
    newPassword: strongPasswordSchema,
  }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
  }),
});

const verifyResetTokenSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
    token: z.string().min(1, "Thiếu mã xác thực"),
  }),
});

const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
    token: z.string().min(1, "Thiếu mã xác thực"),
    newPassword: strongPasswordSchema,
  }),
});

const resetPasswordWithBackupCodeSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
    backupCode: z
      .string()
      .trim()
      .min(6, "Mã dự phòng không hợp lệ")
      .max(24, "Mã dự phòng không hợp lệ"),
    newPassword: strongPasswordSchema,
  }),
});

const verifyEmailSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
    token: z.string().min(1, "Thiếu mã xác thực"),
  }),
});

const resendVerificationSchema = z.object({
  body: z.object({
    email: z.string().email("Email không hợp lệ"),
  }),
});

const updateUserSchema = z.object({
  body: z
    .object({
      id: z.union([z.string(), z.number()]).optional(),
      username: z
        .string()
        .min(3, "Tên người dùng phải có ít nhất 3 ký tự")
        .max(50, "Tên người dùng không được vượt quá 50 ký tự")
        .optional(),
      email: z.string().email("Email không hợp lệ").optional(),
      phone: z.union([z.string(), z.literal(""), z.null()]).optional(),
      address: z.union([z.string(), z.literal(""), z.null()]).optional(),
      avatar: z.any().optional(),
      receiveEmail: z.union([z.boolean(), z.string(), z.number()]).optional(),
    })
    .strict(),
});

const adminUpdateUserSchema = z.object({
  body: z
    .object({
      id: z.union([z.string(), z.number()]).optional(),
      username: z
        .string()
        .min(3, "Tên người dùng phải có ít nhất 3 ký tự")
        .max(50, "Tên người dùng không được vượt quá 50 ký tự")
        .optional(),
      email: z.string().email("Email không hợp lệ").optional(),
      phone: z.union([z.string(), z.literal(""), z.null()]).optional(),
      address: z.union([z.string(), z.literal(""), z.null()]).optional(),
      avatar: z.any().optional(),
      receiveEmail: z.union([z.boolean(), z.string(), z.number()]).optional(),
      role: z
        .enum([
          "customer",
          "admin",
          "manager",
          "sales",
          "support",
          "warehouse",
          "content",
        ])
        .optional(),
      points: z.coerce
        .number()
        .int("Điểm tích lũy phải là số nguyên")
        .min(0, "Điểm tích lũy phải >= 0")
        .max(10000000, "Điểm tích lũy tối đa 10.000.000")
        .optional(),
      rank: z.enum(["Bronze", "Silver", "Gold", "Platinum"]).optional(),
      isActive: z.union([z.boolean(), z.string(), z.number()]).optional(),
    })
    .strict(),
});

const adminUpdateUserStatusSchema = z.object({
  body: z
    .object({
      userId: z.union([z.string(), z.number()]),
      status: z.enum(["active", "inactive", "suspended"]),
      reason: z.string().max(255).optional(),
    })
    .strict(),
});

const adminBulkUserStatusSchema = z.object({
  body: z
    .object({
      userIds: z
        .array(z.union([z.string(), z.number()]))
        .min(1, "Danh sách người dùng không được để trống")
        .max(50, "Tối đa 50 tài khoản mỗi lần"),
      status: z.enum(["active", "inactive", "suspended"]),
      reason: z.string().max(255).optional(),
    })
    .strict(),
});

const toggleOtpSchema = z.object({
  body: z.object({
    enabled: z.boolean().optional(),
    requireOtp: z.boolean().optional(),
  }),
});

const addressSchema = z.object({
  body: z.object({
    fullName: z.string().min(1, "Họ tên không được để trống"),
    phone: z.string().min(1, "Số điện thoại không được để trống"),
    province: z.string().min(1, "Tỉnh/Thành phố không được để trống"),
    ward: z.string().min(1, "Phường/Xã không được để trống"),
    detailAddress: z.string().min(1, "Địa chỉ chi tiết không được để trống"),
    isDefault: z.boolean().optional().default(false),
  }),
});

const addressIdParamSchema = z.object({
  params: z.object({
    addressId: z.coerce.number().int().positive("ID địa chỉ không hợp lệ"),
  }),
});

module.exports = {
  strongPasswordSchema,
  loginSchema,
  registerSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  verifyResetTokenSchema,
  resetPasswordSchema,
  resetPasswordWithBackupCodeSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  updateUserSchema,
  adminUpdateUserSchema,
  adminUpdateUserStatusSchema,
  adminBulkUserStatusSchema,
  toggleOtpSchema,
  addressSchema,
  addressIdParamSchema,
};

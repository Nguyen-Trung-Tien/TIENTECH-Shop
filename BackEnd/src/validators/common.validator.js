const { z } = require("zod");

const positiveIntString = (label = "ID") =>
  z.coerce
    .number({ invalid_type_error: `${label} phải là số nguyên dương.` })
    .int(`${label} phải là số nguyên dương.`)
    .positive(`${label} phải là số nguyên dương.`);

const productIdParamSchema = z.object({
  params: z.object({
    productId: positiveIntString("Mã sản phẩm"),
  }),
});

const sessionIdParamSchema = z.object({
  params: z.object({
    sessionId: z.string().uuid("Mã phiên đăng nhập không hợp lệ."),
  }),
});

const twoFactorEnableSchema = z.object({
  body: z.object({
    code: z
      .string({ required_error: "Vui lòng nhập mã xác thực 6 số." })
      .trim()
      .regex(/^\d{6}$/, "Mã OTP 2FA phải gồm đúng 6 chữ số."),
  }),
});

const twoFactorDisableSchema = z.object({
  body: z.object({
    password: z.string().min(1, "Vui lòng nhập mật khẩu để tắt 2FA.").optional(),
    code: z
      .string({ required_error: "Vui lòng nhập mã OTP 6 số hoặc mã dự phòng." })
      .trim()
      .min(6, "Mã xác thực không hợp lệ."),
  }),
});

const twoFactorVerifyLoginSchema = z.object({
  body: z.object({
    tempToken: z.string().min(10, "Phiên xác thực 2FA không hợp lệ."),
    code: z
      .string({ required_error: "Vui lòng nhập mã OTP 2FA." })
      .trim()
      .min(6, "Mã xác thực không hợp lệ."),
  }),
});

module.exports = {
  positiveIntString,
  productIdParamSchema,
  sessionIdParamSchema,
  twoFactorEnableSchema,
  twoFactorDisableSchema,
  twoFactorVerifyLoginSchema,
};

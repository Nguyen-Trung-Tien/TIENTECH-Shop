const { z } = require("zod");

const reviewSchema = z.object({
  body: z.object({
    productId: z.preprocess((val) => (val === "" || val === undefined || val === null ? undefined : Number(val)), z.number().int()),
    rating: z.preprocess((val) => (val === "" || val === undefined || val === null ? undefined : Number(val)), z.number().int().min(1, "Đánh giá tối thiểu 1 sao").max(5, "Đánh giá tối đa 5 sao")),
    comment: z.string().min(1, "Nội dung đánh giá không được để trống"),
    images: z.array(z.string()).optional(),
  }),
});

const updateReviewSchema = z.object({
  body: z.object({
    rating: z.coerce.number().int().min(1, "Đánh giá tối thiểu 1 sao").max(5, "Đánh giá tối đa 5 sao").optional(),
    comment: z.string().trim().min(1, "Nội dung đánh giá không được để trống").max(2000).optional(),
    isApproved: z.boolean().optional(),
  }),
});

const reviewReplySchema = z.object({
  body: z.object({
    reviewId: z.coerce.number().int().positive("Thiếu mã đánh giá hợp lệ"),
    comment: z.string().trim().min(1, "Nội dung phản hồi không được để trống").max(2000),
  }).passthrough(),
});

const broadcastNotificationSchema = z.object({
  body: z.object({
    title: z.string().min(1, "Tiêu đề không được để trống").max(200),
    message: z.string().min(1, "Nội dung không được để trống").max(2000),
    type: z.string().max(50).optional(),
    link: z.string().max(500).optional(),
    target: z.enum(["all", "user"]).optional().default("all"),
    targetUserId: z.union([z.string(), z.number(), z.null()]).optional(),
    targetUrl: z.string().max(500).optional(),
  }),
});

const updateSystemSettingSchema = z.object({
  body: z.object({
    key: z.string().trim().min(1, "Key cấu hình không được để trống").max(100),
    value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
    description: z.string().max(500).optional(),
  }),
});

const bulkSystemSettingSchema = z.object({
  body: z.object({
    settings: z
      .array(
        z.object({
          key: z.string().trim().min(1, "Key cấu hình không được để trống").max(100),
          value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
          description: z.string().max(500).optional(),
        })
      )
      .min(1, "Danh sách cấu hình không được để trống"),
  }),
});

const contactSchema = z.object({
  body: z.object({
    name: z.string().trim().max(120).optional(),
    email: z.string().trim().email("Email không hợp lệ").max(160).optional(),
    phone: z.string().trim().max(30).optional().default(""),
    subject: z.string().trim().max(120).optional().default("tuvansanpham"),
    message: z
      .string()
      .trim()
      .min(5, "Nội dung cần hỗ trợ phải có ít nhất 5 ký tự")
      .max(3000, "Nội dung tối đa 3000 ký tự"),
    userId: z.union([z.string(), z.number()]).optional(),
  }),
});

const updateContactTicketSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID yêu cầu liên hệ không hợp lệ"),
  }),
  body: z.object({
    status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
    adminReply: z.string().trim().max(4000).optional(),
    sendEmailReply: z.boolean().optional(),
  }),
});

const bulkDeleteTicketsSchema = z.object({
  body: z.object({
    ids: z
      .array(z.coerce.number().int().positive())
      .min(1, "Vui lòng chọn ít nhất 1 yêu cầu để xóa")
      .max(100, "Tối đa 100 yêu cầu mỗi lần xóa"),
  }),
});

const updateUserTicketSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID yêu cầu không hợp lệ"),
  }),
  body: z.object({
    subject: z.string().trim().min(3, "Chủ đề tối thiểu 3 ký tự").max(120).optional(),
    message: z.string().trim().min(5, "Nội dung cần hỗ trợ tối thiểu 5 ký tự").max(3000).optional(),
    phone: z.string().trim().max(30).optional().nullable(),
  }),
});

const chatAskSchema = z.object({
  body: z.object({
    message: z.string().trim().min(1, "Bạn phải gửi kèm 'message' dạng text.").max(500, "Tin nhắn quá dài, vui lòng rút gọn."),
    userId: z.union([z.string(), z.number()]).nullable().optional(),
    history: z.array(z.any()).max(20).optional(),
  }).passthrough(),
});

const MAX_VISUAL_SEARCH_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_DATA_URI_RE = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i;

const chatVisualSearchSchema = z.object({
  body: z.object({
    image: z
      .string()
      .min(10, "VALIDATION_ERROR")
      .refine((val) => {
        const str = String(val || "").trim();
        const match = str.match(ALLOWED_IMAGE_DATA_URI_RE);
        const base64Body = match ? match[2].replace(/\s+/g, "") : str.replace(/\s+/g, "");
        if (!/^[A-Za-z0-9+/=]+$/.test(base64Body)) return false;
        const estimatedBytes = Math.floor((base64Body.length * 3) / 4);
        return estimatedBytes > 0 && estimatedBytes <= MAX_VISUAL_SEARCH_IMAGE_BYTES;
      }, "IMAGE_TOO_LARGE_OR_INVALID"),
  }).passthrough(),
});

const chatPredictSchema = z.object({
  body: z.object({
    productId: z.coerce.number().int().positive("Bạn phải gửi kèm 'productId' hợp lệ."),
  }).passthrough(),
});

const chatFengShuiSchema = z.object({
  body: z.object({
    birthYear: z.coerce.number().int().min(1900, "Năm sinh không hợp lệ").max(2100, "Năm sinh không hợp lệ"),
    gender: z.enum(["male", "female"]).optional().default("male"),
    message: z.string().trim().min(1, "Bạn phải gửi kèm 'message' dạng text.").max(500, "Tin nhắn quá dài, vui lòng rút gọn."),
  }).passthrough(),
});

const emptyActionSchema = z.object({
  body: z.any().optional(),
});

const idParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID không hợp lệ"),
  }),
  body: z.any().optional(),
});

const resolveAccountTicketSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID yêu cầu liên hệ không hợp lệ"),
  }),
  body: z.object({
    action: z.enum(["unlock", "activate"]).optional().default("unlock"),
    adminReply: z.string().trim().max(4000).optional(),
  }),
});

module.exports = {
  reviewSchema,
  updateReviewSchema,
  reviewReplySchema,
  broadcastNotificationSchema,
  updateSystemSettingSchema,
  bulkSystemSettingSchema,
  contactSchema,
  updateContactTicketSchema,
  resolveAccountTicketSchema,
  bulkDeleteTicketsSchema,
  updateUserTicketSchema,
  chatAskSchema,
  chatVisualSearchSchema,
  chatPredictSchema,
  chatFengShuiSchema,
  emptyActionSchema,
  idParamSchema,
};

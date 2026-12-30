const logger = require("../../utils/logger");
const nodemailer = require("nodemailer");
const redis = require("../../config/redis");
require("dotenv").config({ quiet: true });

const emailUser = (process.env.EMAIL_USER || "").trim();
const emailPass = (process.env.EMAIL_PASS || "").replace(/\s+/g, "");

const MAX_MEMORY_GUARD_KEYS = 2000;
const SINGLE_EMAIL_REGEX = /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sanitizeEmailAddress = (raw) => {
  if (typeof raw !== "string") return null;
  if (/[\r\n,;]/.test(raw)) return null;
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length > 254) return null;
  if (!SINGLE_EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
};

const sanitizeSubject = (raw) => {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\r\n]+/g, " ").trim().slice(0, 200);
};

const getDailyEmailLimit = () => {
  const parsed = Number.parseInt(process.env.EMAIL_DAILY_LIMIT || "400", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 400;
};

const getDefaultCooldownSeconds = () => {
  const parsed = Number.parseInt(process.env.EMAIL_COOLDOWN_SECONDS || "60", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 60;
};

const getUtcDateBucket = () => new Date().toISOString().slice(0, 10);

/**
 * Transporter SMTP Configuration
 * Direct TLS connection to smtp.gmail.com on port 465 for rock-solid delivery on cloud containers (Render).
 */
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: emailUser,
    pass: emailPass,
  },
  tls: {
    rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "false",
  },
  connectionTimeout: 10000,
  greetingTimeout: 5000,
  socketTimeout: 15000,
});

// Verify SMTP Connection readiness on startup
if (process.env.NODE_ENV !== "test") {
  transporter.verify((error) => {
    if (error) {
      logger.warn(
        "[SMTP VERIFY] Cannot connect to Gmail SMTP:",
        error.message,
      );
    } else {
      logger.info(
        `[SMTP VERIFY] Connected to Gmail SMTP (${emailUser || "NO_USER"}) successfully!`,
      );
    }
  });
}

/**
 * Helper to get the canonical Frontend URL across FRONTEND_URL and URL_REACT
 */
const getFrontendUrl = () => {
  const url = (
    process.env.FRONTEND_URL ||
    process.env.URL_REACT ||
    "http://localhost:3000"
  ).trim();
  return url.endsWith("/") ? url : `${url}/`;
};

/**
 * Send email with automatic exponential backoff retry (up to 3 attempts)
 */
const sendMailWithRetry = async (mailOptions, retries = 3, delayMs = 500) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const info = await transporter.sendMail(mailOptions);
      logger.info(
        `[EMAIL SENT SUCCESS] MessageId: ${info.messageId} to ${mailOptions.to}`,
      );
      return true;
    } catch (error) {
      logger.error(
        `[EMAIL ATTEMPT ${attempt}/${retries}] Failed for ${mailOptions.to}:`,
        error.message,
      );
      if (attempt === retries) return false;
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
  return false;
};

/**
 * Precision Tech Hybrid Email Shell (HTML/CSS inline only, Light/Dark mail client friendly)
 */
const renderEmailShell = ({
  accent = "#1d4ed8",
  headerTitle = "TIENTECH Shop",
  headerSubtitle = "",
  bodyHtml = "",
  footerText = `© ${new Date().getFullYear()} TIENTECH Shop. All rights reserved.`,
}) => `
  <!doctype html>
  <html lang="vi">
    <head>
      <meta charset="UTF-8" />
      <meta name="color-scheme" content="light dark" />
      <meta name="supported-color-schemes" content="light dark" />
      <style>
        @media (prefers-color-scheme: dark) {
          .tt-email-bg { background-color: #0b0f19 !important; }
          .tt-email-card { background-color: #111827 !important; border-color: #1f2937 !important; }
          .tt-email-text { color: #f8fafc !important; }
          .tt-email-muted { color: #94a3b8 !important; }
          .tt-email-box { background-color: #1e293b !important; border-color: #334155 !important; }
          .tt-email-footer { background-color: #0b0f19 !important; border-top-color: #1f2937 !important; }
        }
      </style>
    </head>
    <body style="margin:0;padding:0;background-color:#fbfbfa;">
      <div class="tt-email-bg" style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background-color:#fbfbfa;padding:24px;">
        <div class="tt-email-card" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e2e8f0;">
          <div style="background-color:${accent};color:#ffffff;text-align:center;padding:20px 24px;">
            <h2 style="margin:0;font-size:20px;font-weight:800;letter-spacing:-0.02em;">${headerTitle}</h2>
            ${headerSubtitle ? `<p style="margin:6px 0 0 0;font-size:13px;opacity:0.92;">${headerSubtitle}</p>` : ""}
          </div>
          <div class="tt-email-text" style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;">
            ${bodyHtml}
          </div>
          <div class="tt-email-footer" style="background-color:#f4f4f0;text-align:center;padding:14px 24px;border-top:1px solid #e2e8f0;">
            <p class="tt-email-muted" style="font-size:12px;color:#64748b;margin:0;">${footerText}</p>
          </div>
        </div>
      </div>
    </body>
  </html>
`;

class EmailService {
  constructor() {
    this._memoryCooldowns = new Map();
    this._memoryDailyQuota = { day: getUtcDateBucket(), count: 0 };
  }

  _resetGuardsForTest() {
    this._memoryCooldowns.clear();
    this._memoryDailyQuota = { day: getUtcDateBucket(), count: 0 };
  }

  async _checkAndSetCooldown(cooldownKey, cooldownSeconds) {
    if (!cooldownKey || !cooldownSeconds || cooldownSeconds <= 0) return true;
    const normalizedKey = `email:cooldown:${String(cooldownKey).trim().toLowerCase()}`;

    if (process.env.NODE_ENV !== "test" && redis.isRedisConnected() && redis.redisClient) {
      try {
        const result = await redis.redisClient.set(normalizedKey, "1", {
          NX: true,
          EX: cooldownSeconds,
        });
        return result === "OK";
      } catch (err) {
        logger.warn("[EMAIL COOLDOWN REDIS FALLBACK]", err?.message);
      }
    }

    const now = Date.now();
    if (this._memoryCooldowns.size >= MAX_MEMORY_GUARD_KEYS) {
      for (const [k, exp] of this._memoryCooldowns.entries()) {
        if (now >= exp) this._memoryCooldowns.delete(k);
      }
      while (this._memoryCooldowns.size >= MAX_MEMORY_GUARD_KEYS) {
        const oldest = this._memoryCooldowns.keys().next().value;
        if (oldest === undefined) break;
        this._memoryCooldowns.delete(oldest);
      }
    }

    const existingExp = this._memoryCooldowns.get(normalizedKey);
    if (existingExp && now < existingExp) {
      return false;
    }
    this._memoryCooldowns.set(normalizedKey, now + cooldownSeconds * 1000);
    return true;
  }

  async _checkAndReserveDailyQuota() {
    const limit = getDailyEmailLimit();
    const today = getUtcDateBucket();
    const redisKey = `email:quota:${today}`;

    if (process.env.NODE_ENV !== "test" && redis.isRedisConnected() && redis.redisClient) {
      try {
        const count = await redis.redisClient.incr(redisKey);
        if (count === 1) {
          await redis.redisClient.expire(redisKey, 90000);
        }
        return count <= limit;
      } catch (err) {
        logger.warn("[EMAIL QUOTA REDIS FALLBACK]", err?.message);
      }
    }

    if (this._memoryDailyQuota.day !== today) {
      this._memoryDailyQuota = { day: today, count: 0 };
    }
    if (this._memoryDailyQuota.count >= limit) {
      return false;
    }
    this._memoryDailyQuota.count += 1;
    return true;
  }

  async sendEmail(to, subject, html, options = {}) {
    const safeTo = sanitizeEmailAddress(to);
    const safeSubject = sanitizeSubject(subject);

    if (!safeTo || !safeSubject) {
      logger.warn(
        "[EMAIL BLOCKED] Invalid recipient address or empty/malformed subject.",
      );
      return false;
    }

    const enforceGuards =
      options.enforceGuards === true || process.env.NODE_ENV !== "test";

    if (enforceGuards) {
      if (options.cooldownKey) {
        const cooldownSec =
          Number.isFinite(Number(options.cooldownSeconds)) &&
          Number(options.cooldownSeconds) > 0
            ? Number(options.cooldownSeconds)
            : getDefaultCooldownSeconds();
        const allowedCooldown = await this._checkAndSetCooldown(
          options.cooldownKey,
          cooldownSec,
        );
        if (!allowedCooldown) {
          logger.warn(
            `[EMAIL COOLDOWN ACTIVE] Skipped duplicate email for key=${options.cooldownKey}`,
          );
          return false;
        }
      }

      const withinQuota = await this._checkAndReserveDailyQuota();
      if (!withinQuota) {
        logger.error(
          `[EMAIL QUOTA EXCEEDED] Daily outbound email limit (${getDailyEmailLimit()}) reached. Blocked send to ${safeTo}.`,
        );
        return false;
      }
    }

    if (process.env.NODE_ENV === "test") {
      return true;
    }

    if (!emailUser) {
      logger.warn(
        "[EMAIL SKIPPED] Missing EMAIL_USER configuration.",
      );
      return false;
    }

    const mailOptions = {
      from: `"TIENTECH Shop" <${emailUser}>`,
      to: safeTo,
      subject: safeSubject,
      html,
    };
    return await sendMailWithRetry(mailOptions);
  }

  sendEmailAsync(emailFn, ...args) {
    setImmediate(async () => {
      try {
        await emailFn(...args);
      } catch (err) {
        logger.error("[EMAIL ASYNC ERROR]:", err);
      }
    });
  }

  async sendForgotPasswordEmail(user, token) {
    if (!user?.email) return false;
    const subject = "[TIENTECH] Khoi phuc mat khau tai khoan";
    const cleanBase = String(getFrontendUrl() || "").replace(/\/+$/, "");
    const resetUrl = `${cleanBase}/reset-password?email=${encodeURIComponent(user.email)}&token=${encodeURIComponent(token)}`;
    const safeUsername = escapeHtml(user.username || "bạn");
    const safeToken = escapeHtml(token);
    const html = renderEmailShell({
      accent: "#1d4ed8",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Khôi phục mật khẩu tài khoản",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${safeUsername},</h3>
        <p class="tt-email-muted" style="color: #475569; font-size: 14px; line-height: 1.6;">
          Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản TIENTECH. Bạn có thể nhấn trực tiếp vào nút bên dưới để đặt lại mật khẩu nhanh chóng:
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${resetUrl}"
             style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 26px; border-radius: 10px; font-weight: 700; font-size: 14px;">
            Đặt lại mật khẩu ngay
          </a>
        </div>
        <p class="tt-email-muted" style="color: #475569; font-size: 14px; line-height: 1.6;">
          Hoặc sao chép mã xác nhận một lần sau đây để nhập trong ứng dụng:
        </p>
        <div style="text-align: center; margin: 20px 0;">
          <div class="tt-email-box" style="display: inline-block; background: #eff6ff; border: 1px solid #1d4ed8; border-radius: 8px; padding: 12px 24px; font-family: monospace; font-size: 20px; font-weight: 800; color: #1d4ed8; letter-spacing: 2px; font-variant-numeric: tabular-nums;">
            ${safeToken}
          </div>
        </div>
        <p class="tt-email-muted" style="color: #64748b; font-size: 12px; word-break: break-all;">
          Nếu nút không hoạt động, mở đường dẫn: <a href="${resetUrl}" style="color: #2563eb;">${resetUrl}</a>
        </p>
        <p class="tt-email-muted" style="color: #64748b; font-size: 13px;">Liên kết và mã xác nhận chỉ sử dụng một lần và có hiệu lực trong vòng 15 phút. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
        <p style="margin-top: 20px; font-size: 14px; font-weight: 600;">Trân trọng,<br>Đội ngũ hỗ trợ TIENTECH</p>
      `,
      footerText: "Đây là email tự động, vui lòng không trả lời trực tiếp.",
    });
    return await this.sendEmail(user.email, subject, html, {
      cooldownKey: `forgot-password:${String(user.email).trim().toLowerCase()}`,
    });
  }

  async sendVerificationEmail(user, token) {
    if (!user?.email) return false;
    const subject = "[TIENTECH] Xac nhan tai khoan dang ky";

    const baseUrl = getFrontendUrl();
    const verificationUrl = `${baseUrl}verify-email?email=${encodeURIComponent(user.email)}&token=${encodeURIComponent(token)}`;
    const safeUsername = escapeHtml(user.username || "bạn");
    const safeToken = escapeHtml(token);

    const html = renderEmailShell({
      accent: "#1d4ed8",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Xác nhận tài khoản đăng ký",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Chào mừng ${safeUsername} đến với TIENTECH!</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">Cảm ơn bạn đã đăng ký. Vui lòng xác nhận tài khoản của bạn bằng cách nhấn vào nút bên dưới:</p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${verificationUrl}"
             style="display: inline-block; background-color: #1d4ed8; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 14px;">
            Xác nhận tài khoản
          </a>
        </div>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569;">Hoặc bạn có thể sử dụng mã xác nhận này trong ứng dụng:</p>
        <div style="text-align: center; margin: 18px 0;">
          <div class="tt-email-box" style="display: inline-block; background: #f4f4f0; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 20px; font-family: monospace; font-size: 20px; font-weight: 800; color: #0f172a; letter-spacing: 3px; font-variant-numeric: tabular-nums;">
            ${safeToken}
          </div>
        </div>
        <p class="tt-email-muted" style="font-size: 13px; color: #64748b;">Link xác nhận này sẽ hết hạn sau 24 giờ.</p>
        <p style="margin-top: 20px; font-size: 14px;">Trân trọng,<br>Đội ngũ TIENTECH</p>
      `,
    });
    return await this.sendEmail(user.email, subject, html, {
      cooldownKey: `verify-email:${String(user.email).trim().toLowerCase()}`,
    });
  }

  async isEmailOptedIn(user) {
    if (!user || !user.email) return false;

    // Explicit false check (boolean, string, or number)
    if (
      user.receiveEmail === false ||
      user.receiveEmail === "false" ||
      user.receiveEmail === 0 ||
      user.receiveEmail === "0"
    ) {
      logger.info(
        `[EMAIL SKIPPED] User #${user.id || "?"} (${user.email}) has opted out of email notifications.`,
      );
      return false;
    }

    // Fail-safe: if receiveEmail was omitted by the caller query, check database directly
    if (user.receiveEmail === undefined && user.id) {
      try {
        const db = require("../../models");
        const dbUser = await db.User.findByPk(user.id, {
          attributes: ["id", "receiveEmail"],
        });
        if (
          dbUser &&
          (dbUser.receiveEmail === false ||
            dbUser.receiveEmail === "false" ||
            dbUser.receiveEmail === 0 ||
            dbUser.receiveEmail === "0")
        ) {
          logger.info(
            `[EMAIL SKIPPED DB] User #${user.id} (${user.email}) has receiveEmail=false in DB.`,
          );
          return false;
        }
      } catch (err) {
        logger.warn("[EMAIL OPT-IN CHECK ERROR]", err.message);
      }
    }

    return true;
  }

  async sendOrderCreatedEmail(user, order) {
    if (!(await this.isEmailOptedIn(user))) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const safeGreetingName = escapeHtml(user.username || order.receiverName || "Quý khách");
    const safeReceiver = escapeHtml(order.receiverName || user.username || "N/A");
    const safePhone = escapeHtml(order.receiverPhone || user.phone || "N/A");
    const safeAddress = escapeHtml(order.shippingAddress || "Địa chỉ mặc định");
    const safePayment = escapeHtml(order.paymentMethod || "COD");
    const subject = `[TIENTECH] Dat hang thanh cong - Don hang #${order.orderCode || order.id}`;
    const clientUrl = getFrontendUrl();

    const itemsHtml = Array.isArray(order.orderItems)
      ? order.orderItems
          .map(
            (item) => `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; font-size: 13px; color: #1e293b;">
              <strong>${escapeHtml(item.productName || "Sản phẩm")}</strong>
              ${item.variantName ? `<br><small style="color: #64748b;">Phân loại: ${escapeHtml(item.variantName)}</small>` : ""}
            </td>
            <td style="padding: 10px; font-size: 13px; color: #475569; text-align: center;">x${Number(item.quantity) || 0}</td>
            <td style="padding: 10px 0; font-size: 13px; color: #2563eb; font-weight: 700; text-align: right;">
              ${Number(item.price || item.subtotal || 0).toLocaleString("vi-VN")}₫
            </td>
          </tr>
        `,
          )
          .join("")
      : "";

    const html = renderEmailShell({
      accent: "#1d4ed8",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Cảm ơn quý khách đã đặt hàng!",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${safeGreetingName},</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Đơn hàng <strong style="color: #1d4ed8; font-family: monospace;">#${displayOrderCode}</strong> của bạn đã được tiếp nhận thành công vào hệ thống và đang được xử lý.
        </p>

        <div class="tt-email-box" style="margin: 18px 0; background: #fbfbfa; border-radius: 8px; padding: 16px; border: 1px solid #e2e8f0;">
          <h4 class="tt-email-text" style="margin: 0 0 10px 0; color: #0f172a; font-size: 14px;">Thông Tin Giao Hàng</h4>
          <table style="width: 100%; font-size: 13px; line-height: 1.7;">
            <tr><td style="width: 110px; font-weight: 700;">Người nhận:</td><td>${safeReceiver} (${safePhone})</td></tr>
            <tr><td style="font-weight: 700;">Địa chỉ:</td><td>${safeAddress}</td></tr>
            <tr><td style="font-weight: 700;">Thanh toán:</td><td style="text-transform: uppercase;">${safePayment}</td></tr>
          </table>

          ${
            itemsHtml
              ? `
            <hr style="border: 0; border-top: 1px dashed #cbd5e1; margin: 12px 0;" />
            <table style="width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums;">
              ${itemsHtml}
            </table>
          `
              : ""
          }

          <hr style="border: 0; border-top: 1px solid #cbd5e1; margin: 12px 0;" />
          <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 800; font-variant-numeric: tabular-nums;">
            <span>Tổng thanh toán:</span>
            <span style="color: #dc2626;">${Number(order.totalPrice).toLocaleString("vi-VN")}₫</span>
          </div>
        </div>

        <div style="text-align: center; margin: 22px 0;">
          <a href="${clientUrl.replace(/\/$/, "")}/orders"
             style="display: inline-block; background-color: #1d4ed8; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 13px;">
            Theo dõi tình trạng đơn hàng
          </a>
        </div>

        <p class="tt-email-muted" style="margin-top: 18px; color: #64748b; font-size: 13px; line-height: 1.6;">
          Nếu bạn có bất kỳ thắc mắc nào, vui lòng liên hệ hotline <b>1900 6868</b> hoặc phản hồi qua email này.
        </p>
      `,
    });

    return await this.sendEmail(user.email, subject, html);
  }

  async sendOrderShippingEmail(user, order) {
    if (!(await this.isEmailOptedIn(user))) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH] Don hang #${order.orderCode || order.id} dang tren duong giao`;
    const clientUrl = getFrontendUrl();

    const html = renderEmailShell({
      accent: "#0284c7",
      headerTitle: "TIENTECH Logistics",
      headerSubtitle: "Đơn hàng của bạn đang được vận chuyển!",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${escapeHtml(user.username || order.receiverName || "Quý khách")},</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Đơn hàng <strong style="color: #0284c7; font-family: monospace;">#${displayOrderCode}</strong> đã được đóng gói cẩn thận và bàn giao cho đơn vị vận chuyển.
        </p>

        <div class="tt-email-box" style="margin: 18px 0; background: #f0f9ff; border-radius: 8px; padding: 16px; border: 1px solid #bae6fd;">
          <h4 style="margin: 0 0 8px 0; color: #0369a1; font-size: 14px;">Địa Chỉ Nhận Hàng</h4>
          <p style="margin: 0; font-size: 13px; line-height: 1.6; font-variant-numeric: tabular-nums;">
            <b>Người nhận:</b> ${escapeHtml(order.receiverName || user.username || "Quý khách")} (${escapeHtml(order.receiverPhone || user.phone || "N/A")})<br>
            <b>Địa chỉ:</b> ${escapeHtml(order.shippingAddress || "Địa chỉ mặc định")}<br>
            <b>Số tiền cần thanh toán khi nhận:</b> <span style="color: #dc2626; font-weight: 800;">${order.paymentStatus === "paid" ? "0₫ (Đã thanh toán trước)" : `${Number(order.totalPrice).toLocaleString("vi-VN")}₫`}</span>
          </p>
        </div>

        <div style="text-align: center; margin: 22px 0;">
          <a href="${clientUrl.replace(/\/$/, "")}/orders"
             style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 13px;">
            Xem chi tiết tiến trình giao hàng
          </a>
        </div>

        <p class="tt-email-muted" style="margin-top: 18px; color: #64748b; font-size: 13px; line-height: 1.6;">
          Vui lòng giữ điện thoại luôn mở để nhân viên giao hàng liên hệ thuận tiện nhất.
        </p>
      `,
    });

    return await this.sendEmail(user.email, subject, html);
  }

  async sendOrderDeliveredEmail(user, order) {
    if (!(await this.isEmailOptedIn(user))) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH] Don hang #${order.orderCode || order.id} da duoc giao thanh cong`;
    const clientUrl = getFrontendUrl();

    const html = renderEmailShell({
      accent: "#059669",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Đơn hàng đã được giao thành công",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${escapeHtml(user.username || order.receiverName || "Quý khách")},</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Đơn hàng <strong style="color: #1d4ed8; font-family: monospace;">#${displayOrderCode}</strong> của bạn đã được <b>giao thành công</b>.
        </p>

        <div class="tt-email-box" style="margin: 18px 0; background: #fbfbfa; border-radius: 8px; padding: 16px; border: 1px solid #e2e8f0; font-variant-numeric: tabular-nums;">
          <h4 class="tt-email-text" style="margin: 0 0 10px 0; color: #0f172a; font-size: 14px;">Thông tin đơn hàng</h4>
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; line-height: 1.8;">
            <li><strong>Mã đơn hàng:</strong> <span style="color: #1d4ed8; font-weight: 700; font-family: monospace;">#${displayOrderCode}</span></li>
            <li><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.shippingAddress || "Địa chỉ mặc định")}</li>
            <li><strong>Tổng thanh toán:</strong> <span style="color: #dc2626; font-weight: 800;">${Number(order.totalPrice).toLocaleString("vi-VN")}₫</span></li>
          </ul>
        </div>

        <div style="text-align: center; margin: 22px 0;">
          <a href="${clientUrl.replace(/\/$/, "")}/orders"
            style="display: inline-block; background-color: #1d4ed8; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 13px;">
            Đánh giá sản phẩm ngay
          </a>
        </div>

        <p class="tt-email-muted" style="margin-top: 18px; color: #64748b; font-size: 13px; line-height: 1.6;">
          Cảm ơn bạn đã tin tưởng và mua sắm tại <b>TIENTECH Shop</b>!
        </p>
      `,
    });

    return await this.sendEmail(user.email, subject, html);
  }

  async sendOrderConfirmedEmail(user, order) {
    if (!(await this.isEmailOptedIn(user))) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH] Don hang #${order.orderCode || order.id} da duoc xac nhan`;
    const clientUrl = getFrontendUrl();

    const html = renderEmailShell({
      accent: "#1d4ed8",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Đơn hàng đã được xác nhận",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${escapeHtml(user.username || order.receiverName || "Quý khách")},</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Đơn hàng <strong style="color: #1d4ed8; font-family: monospace;">#${displayOrderCode}</strong> của bạn đã được <b>xác nhận thành công</b> và đang được chuẩn bị để giao đến bạn.
        </p>

        <div class="tt-email-box" style="margin: 18px 0; background: #fbfbfa; border-radius: 8px; padding: 16px; border: 1px solid #e2e8f0; font-variant-numeric: tabular-nums;">
          <h4 class="tt-email-text" style="margin: 0 0 10px 0; color: #0f172a; font-size: 14px;">Thông tin đơn hàng</h4>
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; line-height: 1.8;">
            <li><strong>Mã đơn hàng:</strong> <span style="color: #1d4ed8; font-weight: 700; font-family: monospace;">#${displayOrderCode}</span></li>
            <li><strong>Ngày đặt:</strong> ${new Date(order.createdAt).toLocaleDateString("vi-VN")}</li>
            <li><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.shippingAddress || "Mặc định")}</li>
            <li><strong>Tổng thanh toán:</strong> <span style="color: #dc2626; font-weight: 800;">${Number(order.totalPrice).toLocaleString("vi-VN")}₫</span></li>
          </ul>
        </div>

        <div style="text-align: center; margin: 22px 0;">
          <a href="${clientUrl.replace(/\/$/, "")}/orders"
            style="display: inline-block; background-color: #1d4ed8; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 13px;">
            Xem chi tiết đơn hàng
          </a>
        </div>

        <p class="tt-email-muted" style="margin-top: 18px; color: #64748b; font-size: 13px; line-height: 1.6;">
          Cảm ơn bạn đã tin tưởng và mua sắm tại <b>TIENTECH Shop</b>!
        </p>
      `,
    });

    return await this.sendEmail(user.email, subject, html);
  }

  async sendOrderCancelledEmail(user, order, cancelReason) {
    if (!(await this.isEmailOptedIn(user))) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH] Thong bao huy don hang #${order.orderCode || order.id}`;

    const html = renderEmailShell({
      accent: "#dc2626",
      headerTitle: "TIENTECH Shop",
      headerSubtitle: "Thông báo đơn hàng đã bị hủy",
      bodyHtml: `
        <h3 class="tt-email-text" style="color: #0f172a; margin-top: 0; font-size: 16px;">Xin chào ${escapeHtml(user.username || "Quý khách")},</h3>
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Đơn hàng <strong style="color: #dc2626; font-family: monospace;">#${displayOrderCode}</strong> của bạn đã được hủy thành công.
        </p>

        <div class="tt-email-box" style="margin: 18px 0; background: #fef2f2; border-radius: 8px; padding: 16px; border: 1px solid #fecaca;">
          <h4 style="margin: 0 0 6px 0; color: #991b1b; font-size: 14px;">Lý do hủy đơn:</h4>
          <p style="margin: 0; font-size: 13px; color: #7f1d1d; font-weight: 600;">${escapeHtml(cancelReason || "Theo yêu cầu của khách hàng hoặc sự cố vận hành.")}</p>
        </div>

        <p class="tt-email-muted" style="color: #64748b; font-size: 13px; line-height: 1.6;">
          Nếu bạn đã thanh toán qua cổng trực tuyến (VNPay / PayPal / MoMo), số tiền sẽ được hoàn trả tự động theo quy định của cổng thanh toán.
        </p>
      `,
    });

    return await this.sendEmail(user.email, subject, html);
  }

  async sendAdminNewOrderEmail(adminEmail, order, user) {
    if (!adminEmail) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH ADMIN] Don hang moi #${order.orderCode || order.id} - ${Number(order.totalPrice).toLocaleString("vi-VN")}d`;

    const html = renderEmailShell({
      accent: "#059669",
      headerTitle: "THÔNG BÁO ĐƠN HÀNG MỚI",
      headerSubtitle: "TIENTECH Admin Portal",
      bodyHtml: `
        <p class="tt-email-muted" style="font-size: 14px; color: #475569; line-height: 1.6;">
          Khách hàng <b>${escapeHtml(user?.username || order.receiverName || "Khách vãng lai")}</b> vừa hoàn tất đặt đơn hàng mới trên hệ thống.
        </p>

        <div class="tt-email-box" style="margin: 16px 0; background: #f0fdf4; border-radius: 8px; padding: 16px; border: 1px solid #bbf7d0; font-variant-numeric: tabular-nums;">
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; line-height: 1.9;">
            <li><strong>Mã đơn hàng:</strong> <span style="font-family: monospace;">#${displayOrderCode}</span></li>
            <li><strong>Người nhận:</strong> ${escapeHtml(order.receiverName || user?.username || "N/A")} - ${escapeHtml(order.receiverPhone || user?.phone || "N/A")}</li>
            <li><strong>Địa chỉ giao:</strong> ${escapeHtml(order.shippingAddress || "N/A")}</li>
            <li><strong>Phương thức:</strong> ${escapeHtml(order.paymentMethod || "COD")}</li>
            <li><strong>Tổng tiền:</strong> <span style="color: #dc2626; font-weight: 800; font-size: 15px;">${Number(order.totalPrice).toLocaleString("vi-VN")}₫</span></li>
          </ul>
        </div>

        <p class="tt-email-muted" style="font-size: 13px; color: #64748b;">
          Vui lòng đăng nhập Admin Portal để xác nhận và đóng gói giao hàng cho khách.
        </p>
      `,
    });

    return await this.sendEmail(adminEmail, subject, html);
  }

  async sendAdminOrderCancelledEmail(adminEmail, order, user, cancelReason) {
    if (!adminEmail) return false;

    const displayOrderCode = escapeHtml(order.orderCode || order.id);
    const subject = `[TIENTECH ADMIN] Don hang #${order.orderCode || order.id} da bi huy`;

    const html = renderEmailShell({
      accent: "#dc2626",
      headerTitle: "ĐƠN HÀNG ĐÃ BỊ HỦY",
      headerSubtitle: "TIENTECH Admin Portal",
      bodyHtml: `
        <p class="tt-email-text" style="font-size: 14px;">Đơn hàng <strong style="font-family: monospace;">#${displayOrderCode}</strong> của khách <b>${escapeHtml(user?.username || order.receiverName || "N/A")}</b> đã chuyển sang trạng thái HỦY.</p>
        <p class="tt-email-muted" style="font-size: 13px;"><strong>Lý do:</strong> ${escapeHtml(cancelReason || "N/A")}</p>
        <p class="tt-email-text" style="font-size: 14px; font-variant-numeric: tabular-nums;"><strong>Giá trị đơn:</strong> ${Number(order.totalPrice).toLocaleString("vi-VN")}₫</p>
      `,
    });

    return await this.sendEmail(adminEmail, subject, html);
  }
}

const emailService = new EmailService();

module.exports = {
  EmailService,
  emailService,
  escapeHtml,
  sanitizeEmailAddress,
  sanitizeSubject,
  sendEmail: (to, subject, html, options) => emailService.sendEmail(to, subject, html, options),
  sendEmailAsync: (fn, ...args) => emailService.sendEmailAsync(fn, ...args),
  sendForgotPasswordEmail: (user, token) =>
    emailService.sendForgotPasswordEmail(user, token),
  sendOrderCreatedEmail: (user, order) =>
    emailService.sendOrderCreatedEmail(user, order),
  sendOrderShippingEmail: (user, order) =>
    emailService.sendOrderShippingEmail(user, order),
  sendOrderDeliveredEmail: (user, order) =>
    emailService.sendOrderDeliveredEmail(user, order),
  sendOrderConfirmedEmail: (user, order) =>
    emailService.sendOrderConfirmedEmail(user, order),
  sendOrderCancelledEmail: (user, order, reason) =>
    emailService.sendOrderCancelledEmail(user, order, reason),
  sendAdminNewOrderEmail: (adminEmail, order, user) =>
    emailService.sendAdminNewOrderEmail(adminEmail, order, user),
  sendAdminOrderCancelledEmail: (adminEmail, order, user, reason) =>
    emailService.sendAdminOrderCancelledEmail(adminEmail, order, user, reason),
  sendVerificationEmail: (user, token) =>
    emailService.sendVerificationEmail(user, token),
};

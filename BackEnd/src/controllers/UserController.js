const logger = require("../utils/logger");
const UserService = require("../services/user/UserService");
const { hasPermission, PERMISSIONS } = require("../config/rbac");
const AuthService = require("../services/user/AuthService");
const TwoFactorService = require("../services/user/TwoFactorService");
const SessionService = require("../services/user/SessionService");
const { handleError, handleResponse, handleFileUpload, sendError } = require("../utils/controllerHelper");
const { verifyRefreshToken } = require("../utils/jwtHelper");
const { getFrontendUrl } = require("../config/corsConfig");
const crypto = require("crypto");

const setAuthCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === "production";
  const sameSite = isProduction ? "None" : "Lax";
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite,
  };

  const xsrfToken = crypto.randomBytes(24).toString("hex");
  res.cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie("refreshToken", refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.cookie("XSRF-TOKEN", xsrfToken, {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.setHeader("X-XSRF-TOKEN", xsrfToken);
};

const handleCreateNewUser = async (req, res) => {
  try {
    const isAdminCreatingUser =
      req.user &&
      hasPermission(req.user.role, PERMISSIONS.USERS_MANAGE) &&
      req.body.isActive !== undefined;
    const userData = {
      ...req.body,
      creatorRole: isAdminCreatingUser ? req.user.role : "customer",
    };
    const avatarUrl = await handleFileUpload(req, "avatars");
    if (avatarUrl) userData.avatar = avatarUrl;

    const result = await UserService.createNewUser(userData);

    // SECURITY: On self-registration requiring OTP, clear any stale auth cookies
    // so reloading /verify-account cannot auto-login a previous session.
    if (result.errCode === 0 && result.requireOtp && !isAdminCreatingUser) {
      const isProduction = process.env.NODE_ENV === "production";
      const sameSite = isProduction ? "None" : "Lax";
      const cookieOptions = { httpOnly: true, secure: isProduction, sameSite };
      res.clearCookie("accessToken", cookieOptions);
      res.clearCookie("refreshToken", cookieOptions);
      res.clearCookie("XSRF-TOKEN", { httpOnly: false, secure: isProduction, sameSite });
    }

    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleCreateNewUser");
  }
};

const handleLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return handleResponse(res, {
        errCode: 3,
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: [{ field: !email ? "email" : "password", issue: "REQUIRED" }],
      });
    }

    const result = await AuthService.login(email, password, req);
    if (result.errCode === 0) {
      if (result.data?.requires2FA) {
        return handleResponse(res, result);
      }
      setAuthCookies(res, result.data.accessToken, result.data.refreshToken);
      const sanitizedData = { ...result.data };
      delete sanitizedData.accessToken;
      delete sanitizedData.refreshToken;
      return handleResponse(res, { ...result, data: sanitizedData });
    }
    if (result.errorCode) {
      return sendError(res, result.errorCode, result.statusCode || 429, result.details || []);
    }
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleLogin");
  }
};

const handleRefreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return handleResponse(res, {
        errCode: 1,
        statusCode: 401,
        code: "UNAUTHORIZED",
        details: [{ field: "refreshToken", issue: "REQUIRED" }],
      });
    }

    const result = await AuthService.refreshToken(refreshToken);
    if (result.errCode === 0) {
      setAuthCookies(res, result.data.accessToken, result.data.refreshToken);
      const sanitizedData = { ...result.data };
      delete sanitizedData.accessToken;
      delete sanitizedData.refreshToken;
      return handleResponse(res, { ...result, data: sanitizedData });
    }
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleRefreshToken");
  }
};

const handleGetMe = async (req, res) => {
  try {
    const result = await UserService.getMyProfile(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetMe");
  }
};

const handleUpdateUser = async (req, res) => {
  try {
    const id = req.body.id || req.user?.id;
    if (!id) {
      return handleResponse(res, {
        errCode: 1,
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: [{ field: "id", issue: "REQUIRED" }],
      });
    }

    const isElevated = hasPermission(req.user.role, PERMISSIONS.USERS_MANAGE);
    if (!isElevated && String(req.user.id) !== String(id)) {
      return handleResponse(res, {
        errCode: 403,
        statusCode: 403,
        code: "FORBIDDEN_RESOURCE_ACCESS",
      });
    }

    const updateData = { ...req.body };
    const avatarUrl = await handleFileUpload(req, "avatars");
    if (avatarUrl) updateData.avatar = avatarUrl;

    const result = await UserService.updateUser(id, updateData, req.user.role, req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUpdateUser");
  }
};

const handleGetAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, +req.query.page || 1);
    const limit = Math.min(100, Math.max(1, +req.query.limit || 10));
    const search = req.query.query || "";
    const filters = {
      status: req.query.status,
      role: req.query.role,
    };
    const result = await UserService.getAllUsers(page, limit, search, filters);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetAllUsers");
  }
};

const handleUpdateUserStatus = async (req, res) => {
  try {
    const adminId = req.user.id;
    const { userId, status, reason } = req.body;
    const result = await UserService.updateUserStatus({
      adminId,
      adminRole: req.user.role,
      targetUserId: userId,
      status,
      reason,
      req,
    });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUpdateUserStatus");
  }
};

const handleBulkUpdateUserStatus = async (req, res) => {
  try {
    const adminId = req.user.id;
    const { userIds, status, reason } = req.body;
    const result = await UserService.bulkUpdateUserStatus({
      adminId,
      adminRole: req.user.role,
      userIds,
      status,
      reason,
      req,
    });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleBulkUpdateUserStatus");
  }
};

const handleGetUserMetrics = async (req, res) => {
  try {
    const result = await UserService.getUserMetrics();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetUserMetrics");
  }
};

const handleGetUserAuditLogs = async (req, res) => {
  try {
    const page = Math.max(1, +req.query.page || 1);
    const limit = Math.min(100, Math.max(1, +req.query.limit || 10));
    const targetUserId = req.query.targetUserId || null;
    const action = req.query.action || null;
    const result = await UserService.getUserAuditLogs(page, limit, targetUserId, action);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetUserAuditLogs");
  }
};

const handleGetUserById = async (req, res) => {
  try {
    const userId = req.params.id;
    const isElevated = hasPermission(req.user.role, PERMISSIONS.USERS_READ);
    if (!isElevated && String(req.user.id) !== String(userId)) {
      return handleResponse(res, {
        errCode: 403,
        statusCode: 403,
        code: "FORBIDDEN_RESOURCE_ACCESS",
      });
    }
    const result = await UserService.getUserById(userId);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetUserById");
  }
};

const handleDeleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const isElevated = hasPermission(req.user.role, PERMISSIONS.USERS_MANAGE);
    if (!isElevated && String(req.user.id) !== String(id)) {
      return handleResponse(res, {
        errCode: 403,
        statusCode: 403,
        code: "FORBIDDEN_RESOURCE_ACCESS",
      });
    }
    const result = await UserService.deleteUser(id, req.user.id, req.user.role);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleDeleteUser");
  }
};

const handleLogout = async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    const accessToken = (authHeader && authHeader.split(" ")[1]) || req.cookies?.accessToken;
    const refreshToken = req.cookies?.refreshToken;

    let userId = req.user?.id;
    if (!userId && refreshToken) {
      const decoded = verifyRefreshToken(refreshToken);
      userId = decoded?.id;
    }

    await AuthService.logout(userId, accessToken);

    const isProduction = process.env.NODE_ENV === "production";
    const sameSite = isProduction ? "None" : "Lax";
    const cookieOptions = { httpOnly: true, secure: isProduction, sameSite };
    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);
    res.clearCookie("XSRF-TOKEN", { httpOnly: false, secure: isProduction, sameSite });

    return handleResponse(res, { errCode: 0, data: null });
  } catch (e) {
    return handleError(res, e, "handleLogout");
  }
};

const handleChangePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await AuthService.updatePassword(req.user.id, oldPassword, newPassword);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleChangePassword");
  }
};

const handleForgotPassword = async (req, res) => {
  try {
    const result = await AuthService.forgotPassword(req.body.email);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleForgotPassword");
  }
};

const handleVerifyResetToken = async (req, res) => {
  try {
    const result = await AuthService.verifyResetToken(req.body.email, req.body.token);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleVerifyResetToken");
  }
};

const handleResetPassword = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;
    const result = await AuthService.resetPassword(email, token, newPassword);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleResetPassword");
  }
};

const handleResetPasswordWithBackupCode = async (req, res) => {
  try {
    const { email, backupCode, newPassword } = req.body;
    const result = await AuthService.resetPasswordWithBackupCode(email, backupCode, newPassword);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleResetPasswordWithBackupCode");
  }
};

const handleVerifyEmail = async (req, res) => {
  try {
    const result = await AuthService.verifyEmail(req.body.email, req.body.token);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleVerifyEmail");
  }
};

const handleResendVerification = async (req, res) => {
  try {
    const result = await AuthService.resendVerificationEmail(req.body.email);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleResendVerification");
  }
};

const handleGoogleAuthCallback = async (req, res) => {
  const state = req.oauthFrom ?? req.query.state;
  const isAdmin = state === "admin" || (typeof state === "string" && state.includes("admin"));
  const frontendUrl = getFrontendUrl();
  const failureBase = isAdmin
    ? `${frontendUrl}/admin/login`
    : `${frontendUrl}/login`;

  try {
    const result = await AuthService.processGoogleAuth(req.user, isAdmin);
    if (result.errCode !== 0) {
      const errorParam = result.errorType || "auth_failed";
      return res.redirect(`${failureBase}?error=${errorParam}`);
    }

    const { accessToken, refreshToken } = result.data;
    setAuthCookies(res, accessToken, refreshToken);

    const redirectTarget = isAdmin
      ? `${frontendUrl}/login-success?target=admin`
      : `${frontendUrl}/login-success`;

    return res.redirect(redirectTarget);
  } catch (error) {
    logger.error("Google Auth callback error:", error);
    return res.redirect(`${failureBase}?error=server_error`);
  }
};

const handleVerifyTwoFactorLogin = async (req, res) => {
  try {
    const { tempToken, code } = req.body;
    const result = await AuthService.verifyTwoFactorLogin(tempToken, code, req);
    if (result.errCode === 0) {
      setAuthCookies(res, result.data.accessToken, result.data.refreshToken);
      const sanitizedData = { ...result.data };
      delete sanitizedData.accessToken;
      delete sanitizedData.refreshToken;
      return handleResponse(res, { ...result, data: sanitizedData });
    }
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleVerifyTwoFactorLogin");
  }
};

const handleSetupTwoFactor = async (req, res) => {
  try {
    const result = await TwoFactorService.setupTwoFactor(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleSetupTwoFactor");
  }
};

const handleEnableTwoFactor = async (req, res) => {
  try {
    const result = await TwoFactorService.enableTwoFactor(req.user.id, req.body.code);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleEnableTwoFactor");
  }
};

const handleDisableTwoFactor = async (req, res) => {
  try {
    const result = await TwoFactorService.disableTwoFactor(req.user.id, req.body);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleDisableTwoFactor");
  }
};

const handleGetSessions = async (req, res) => {
  try {
    const result = await SessionService.listUserSessions(req.user.id, req.cookies?.refreshToken);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetSessions");
  }
};

const handleRevokeSession = async (req, res) => {
  try {
    const result = await SessionService.revokeSession(req.user.id, req.params.sessionId);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleRevokeSession");
  }
};

const handleRevokeOtherSessions = async (req, res) => {
  try {
    const result = await SessionService.revokeOtherSessions(req.user.id, req.cookies?.refreshToken);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleRevokeOtherSessions");
  }
};

module.exports = {
  handleCreateNewUser,
  handleLogin,
  handleRefreshToken,
  handleUpdateUser,
  handleGetAllUsers,
  handleGetUserById,
  handleDeleteUser,
  handleLogout,
  handleChangePassword,
  handleForgotPassword,
  handleResetPassword,
  handleResetPasswordWithBackupCode,
  handleVerifyResetToken,
  handleGetMe,
  handleVerifyEmail,
  handleResendVerification,
  handleGoogleAuthCallback,
  handleUpdateUserStatus,
  handleBulkUpdateUserStatus,
  handleGetUserMetrics,
  handleGetUserAuditLogs,
  handleVerifyTwoFactorLogin,
  handleSetupTwoFactor,
  handleEnableTwoFactor,
  handleDisableTwoFactor,
  handleGetSessions,
  handleRevokeSession,
  handleRevokeOtherSessions,
};

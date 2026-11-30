import React from "react";
import AlertBanner from "./AlertBanner";

/**
 * Compatibility wrapper around unified AlertBanner (variant="error").
 */
const ErrorBanner = ({
  title = "Đã xảy ra lỗi",
  message,
  onRetry,
  className = "",
}) => {
  if (!message) return null;
  return (
    <AlertBanner
      variant="error"
      title={title}
      message={message}
      onRetry={onRetry}
      className={className}
    />
  );
};

export default ErrorBanner;

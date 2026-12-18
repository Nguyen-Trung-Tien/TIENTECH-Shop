import React, { useRef } from "react";
import { cn } from "../../utils/cn";

/**
 * 6-digit OTP Input supporting auto-focus advance, backspace navigation, and 1-paste fill.
 */
export const OtpInput = ({
  length = 6,
  value = "",
  onChange,
  disabled = false,
  error = false,
  className = "",
}) => {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const updateAt = (index, char) => {
    const next = [...digits];
    next[index] = char;
    onChange?.(next.join(""));
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      updateAt(index, "");
      return;
    }
    if (raw.length > 1) {
      const sliced = raw.slice(0, length);
      onChange?.(sliced);
      const targetIdx = Math.min(sliced.length, length - 1);
      inputsRef.current[targetIdx]?.focus();
      return;
    }
    updateAt(index, raw);
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (pasted) {
      onChange?.(pasted);
      const targetIdx = Math.min(pasted.length, length - 1);
      inputsRef.current[targetIdx]?.focus();
    }
  };

  return (
    <div className={cn("flex items-center justify-center gap-2", className)}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          value={digit}
          aria-label={`OTP digit ${index + 1}`}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={cn(
            "w-10 h-12 sm:w-11 sm:h-12 text-center font-mono text-lg font-bold tabular-nums rounded-[var(--radius-sm)] border bg-[var(--surface-1)] text-[var(--text-primary)] outline-none transition-colors",
            error
              ? "border-[var(--semantic-danger)] focus:ring-2 focus:ring-[var(--semantic-danger)]/20"
              : "border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        />
      ))}
    </div>
  );
};

export default OtpInput;

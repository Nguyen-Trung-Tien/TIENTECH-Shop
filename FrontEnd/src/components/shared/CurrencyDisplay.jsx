import React from "react";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "../../utils/format";

/**
 * Locale-reactive currency display component (VND base, formatted by vi/en locale).
 */
const CurrencyDisplay = ({ amount, className = "" }) => {
  const { i18n } = useTranslation();
  return <span className={`tabular-nums ${className}`}>{formatCurrency(amount, i18n.language)}</span>;
};

export default CurrencyDisplay;

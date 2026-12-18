import { HelpCircle as FiHelpCircle, ChevronDown as FiChevronDown, Search as FiSearch, Package as FiPackage, Shield as FiShield, CreditCard as FiCreditCard, RefreshCw as FiRefreshCw, PhoneCall as FiPhoneCall } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { m, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

const FAQPage = () => {
  const { t } = useTranslation("common");
  const [activeCategory, setActiveCategory] = useState("all");
  const [openIndex, setOpenIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const categories = [
    { id: "all", label: t("support.faq.categories.all"), icon: <FiHelpCircle className="size-3.5 shrink-0" /> },
    { id: "product", label: t("support.faq.categories.product"), icon: <FiShield className="size-3.5 shrink-0" /> },
    { id: "order", label: t("support.faq.categories.order"), icon: <FiPackage className="size-3.5 shrink-0" /> },
    { id: "payment", label: t("support.faq.categories.payment"), icon: <FiCreditCard className="size-3.5 shrink-0" /> },
    { id: "warranty", label: t("support.faq.categories.warranty"), icon: <FiRefreshCw className="size-3.5 shrink-0" /> },
  ];

  const rawFaqs = t("support.faq.items", { returnObjects: true });
  const faqs = Array.isArray(rawFaqs) ? rawFaqs : [];

  const filteredFaqs = faqs.filter((item) => {
    const matchesCategory =
      activeCategory === "all" || item.category === activeCategory;
    const matchesSearch =
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="flex-1 bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors duration-200 py-6 sm:py-8">
      <div className="w-full max-w-[1140px] mx-auto px-3 sm:px-6 min-w-0">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-6">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
            {t("support.faq.title")}
          </h1>
          <p className="text-[var(--text-secondary)] text-sm">
            {t("support.faq.subtitle")}
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto mb-5">
          <div className="relative">
            <input
              type="search"
              placeholder={t("support.faq.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-md text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary"
            />
            <FiSearch className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-2 mb-6 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                setOpenIndex(null);
              }}
              className={`h-9 px-3 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                activeCategory === cat.id
                  ? "bg-primary text-white border-primary"
                  : "bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* FAQ Accordion List */}
        <div className="max-w-3xl mx-auto space-y-2.5">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-8 bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)]">
              <FiHelpCircle className="size-8 text-[var(--text-muted)] mx-auto mb-2" aria-hidden="true" />
              <p className="font-semibold text-[var(--text-secondary)] text-sm">
                {t("support.faq.empty")}
              </p>
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFAQ(idx)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--surface-2)]/50 transition-colors"
                  >
                    <span className="font-bold text-[var(--text-primary)] text-sm sm:text-base">
                      {faq.question}
                    </span>
                    <FiChevronDown
                      className={`size-4 text-[var(--text-muted)] transition-transform duration-200 shrink-0 ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <m.div
                        initial={{ opacity: 0, scaleY: 0.96 }}
                        animate={{ opacity: 1, scaleY: 1 }}
                        exit={{ opacity: 0, scaleY: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="origin-top"
                      >
                        <div className="px-4 pb-4 pt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)]">
                          {faq.answer}
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom CTA */}
        <div className="max-w-3xl mx-auto mt-8 p-5 rounded-lg bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-center space-y-3 transition-colors duration-200">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">{t("support.faq.ctaTitle")}</h3>
          <p className="text-[var(--text-secondary)] text-sm max-w-md mx-auto">
            {t("support.faq.ctaDesc")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-xs rounded-md transition-colors cursor-pointer"
            >
              {t("support.faq.sendContact")}
            </Link>
            <a
              href="tel:0123456789"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[var(--surface-0)] text-[var(--text-primary)] font-semibold text-xs rounded-md border border-[var(--border-subtle)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <FiPhoneCall className="size-3.5" aria-hidden="true" />
              <span>{t("support.faq.hotline")}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQPage;

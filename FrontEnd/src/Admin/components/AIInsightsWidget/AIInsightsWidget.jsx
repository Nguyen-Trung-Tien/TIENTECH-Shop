import { Cpu as FiCpu, TrendingUp as FiTrendingUp, AlertCircle as FiAlertCircle, ShoppingBag as FiShoppingBag, ChevronUp as FiChevronUp } from "lucide-react";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getAIInsights } from "../../../api/adminApi";
import { m as Motion, AnimatePresence } from "framer-motion";
import { showSuccessToast } from "../../../utils/toastHelper";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";

const AIInsightsWidget = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  // Khởi tạo trạng thái đóng/mở từ localStorage để ghi nhớ lựa chọn của người dùng
  const [isExpanded, setIsExpanded] = useState(() => {
    const saved = localStorage.getItem("ai_consultant_expanded");
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem("ai_consultant_expanded", JSON.stringify(isExpanded));
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) {
      setLoading(false);
      return;
    }

    const fetchInsights = async () => {
      setLoading(true);
      try {
        const res = await getAIInsights();
        if (res.errCode === 0) {
          setInsights(res.data);
        }
      } catch {
        console.error("Failed to load AI insights");
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, [isExpanded]);

  return (
    <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border shadow-soft overflow-hidden transition-all duration-500">
      {/* Header - Luôn hiển thị để Bật/Tắt */}
      <div
        className="p-6 cursor-pointer flex items-center justify-between bg-slate-50/50 dark:bg-dark-bg/50 hover:bg-slate-100 dark:hover:bg-dark-bg transition-all"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <div
            className={`size-10 rounded-xl flex items-center justify-center shadow-lg transition-all ${isExpanded ? "bg-indigo-600 text-white scale-110 shadow-indigo-600/20" : "bg-slate-200 dark:bg-dark-card border border-transparent dark:border-dark-border text-slate-500 dark:text-dark-text-secondary"}`}
          >
            <FiCpu className={isExpanded ? "animate-pulse" : ""} />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight uppercase">
              AI Business Consultant
            </h3>
            <p className="text-[9px] font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-widest">
              Gợi ý chiến lược thông minh từ TienTech AI
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {!isExpanded && (
            <span className="hidden md:inline text-[9px] font-black text-slate-500 dark:text-dark-text-secondary bg-white dark:bg-dark-bg px-3 py-1 rounded-full uppercase tracking-widest border border-slate-200 dark:border-dark-border">
              Nhấn để mở phân tích
            </span>
          )}
          <div
            className={`size-8 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-white/5 text-slate-400 transition-transform ${isExpanded ? "rotate-0" : "rotate-180"}`}
          >
            <FiChevronUp className="size-4" />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <Motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="overflow-hidden"
          >
            {loading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-4">
                <UnifiedSpinner size="md" variant="primary" />
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-dark-text-secondary">
                  Đang phân tích dữ liệu hệ thống...
                </p>
              </div>
            ) : insights ? (
              <div className="p-4 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 border-t border-slate-100 dark:border-dark-border">
                {/* Promotion Suggestions */}
                <div className="space-y-4">
                  <h4 className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
                    <FiTrendingUp className="text-rose-500" /> Đẩy mạnh doanh số
                  </h4>
                  <div className="bg-slate-50 dark:bg-dark-bg/50 rounded-2xl p-4 sm:p-5 border border-slate-100 dark:border-dark-border">
                    <ul className="space-y-3">
                      {insights.promotionSuggestions?.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                        >
                          <span className="size-1 rounded-full bg-rose-500 mt-1.5 flex-shrink-0"></span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Restock Suggestions */}
                <div className="space-y-4">
                  <h4 className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
                    <FiShoppingBag className="text-sky-500" /> Quản lý tồn kho
                  </h4>
                  <div className="bg-slate-50 dark:bg-dark-bg/50 rounded-2xl p-4 sm:p-5 border border-slate-100 dark:border-dark-border">
                    <ul className="space-y-3">
                      {insights.restockSuggestions?.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                        >
                          <span className="size-1 rounded-full bg-sky-500 mt-1.5 flex-shrink-0"></span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Strategic Advice & 1-Click Action */}
                <div className="md:col-span-2 border-t border-slate-100 dark:border-dark-border pt-4 sm:pt-6 mt-2">
                  <div className="bg-indigo-50/50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/10 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                      <div className="size-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                        <FiAlertCircle size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-1">
                          Lời khuyên chiến lược từ AI
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                          {insights.strategicAdvice}
                        </p>
                      </div>
                    </div>

                    <Link
                      to="/admin/vouchers"
                      onClick={() => showSuccessToast("AI đã đề xuất cấu hình Flash Sale 15% cho bạn tại trang Vouchers!")}
                      className="w-full md:w-auto text-center justify-center px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-primary to-blue-600 hover:from-primary-hover hover:to-blue-700 rounded-xl shadow-md shrink-0 flex items-center gap-2 transition cursor-pointer"
                    >
                      <FiCpu className="w-4 h-4 animate-spin" /> 1-Click Tạo Flash Sale AI
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500 dark:text-dark-text-secondary text-xs italic">
                Không có dữ liệu phân tích.
              </div>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIInsightsWidget;

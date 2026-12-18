import { BookOpen as FiBookOpen, Cpu as FiCpu, Compass as FiCompass, Shield as FiShield, CheckCircle2 as FiCheckCircle, Star as FiStar, Award as FiAward, Layers as FiLayers, HelpCircle as FiHelpCircle, ChevronDown as FiChevronDown, ChevronUp as FiChevronUp, MessageSquare } from "lucide-react";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { sanitizeHtml } from "../../../utils/sanitizeHtml";
import { Palette, Sparkles, Lightbulb, Monitor, Leaf } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { getFengShuiDetailApi } from "../../../api/chatApi";
import ReviewComponent from "../../../components/ReviewComponent/ReviewComponent";

const ProductDescriptionTabs = ({
  product,
  mergedSpecs,
  displayVariant,
  activeTab: controlledTab,
  onTabChange,
  reviews = [],
  reviewsSummary,
  user,
  pagination,
  reviewPage,
  ratingFilter,
  hasImageFilter,
  onPageChange,
  onFilterChange,
  onSubmitReview,
  submittingReview,
  reviewEligibility,
}) => {
  const { t } = useTranslation("catalog");
  const [internalTab, setInternalTab] = useState("description");
  const activeTab = controlledTab || internalTab;
  const handleTabSelect = (tabId) => {
    if (onTabChange) {
      onTabChange(tabId);
    } else {
      setInternalTab(tabId);
    }
  };

  // Collapse / Expand States for optimal readability
  const COLLAPSED_DESC_HEIGHT = 280;
  const descContentRef = useRef(null);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [canExpandDescription, setCanExpandDescription] = useState(false);
  const [isSpecsExpanded, setIsSpecsExpanded] = useState(false);
  const [isFengShuiTableExpanded, setIsFengShuiTableExpanded] = useState(false);

  useEffect(() => {
    setIsDescriptionExpanded(false);
  }, [product?.id]);

  useEffect(() => {
    if (activeTab !== "description") return;
    const el = descContentRef.current;
    if (!el) return;

    const measure = () => {
      setCanExpandDescription(el.scrollHeight > COLLAPSED_DESC_HEIGHT + 24);
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [activeTab, product?.description, product?.id]);

  // Tab 3 Feng Shui Year Lookup (Tải động từ máy chủ Backend - Không hardcode)
  const [fengShuiYear, setFengShuiYear] = useState("1998");
  const [fsData, setFsData] = useState(null);
  const [loadingFs, setLoadingFs] = useState(false);

  const fetchTabFengShui = useCallback(async (yr) => {
    setLoadingFs(true);
    try {
      const res = await getFengShuiDetailApi(yr);
      if (res?.errCode === 0 && res.data) {
        setFsData(res.data);
      }
    } catch (err) {
      console.error("Lỗi tải phong thủy tab từ máy chủ:", err);
    } finally {
      setLoadingFs(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== "fengshui") return;
    fetchTabFengShui(fengShuiYear);
  }, [activeTab, fengShuiYear, fetchTabFengShui]);

  const totalReviews = reviewsSummary?.totalReviews ?? 0;

  const tabs = [
    {
      id: "description",
      label: "Mô Tả",
      fullLabel: "Đặc Điểm & Mô Tả",
      icon: <FiBookOpen className="size-4 shrink-0" />,
      badge: "Chi tiết",
    },
    {
      id: "specs",
      label: "Thông Số",
      fullLabel: "Thông Số Kỹ Thuật",
      icon: <FiCpu className="size-4 shrink-0" />,
      badge: `${mergedSpecs.length} mục`,
    },
    {
      id: "reviews",
      label: `Đánh Giá (${totalReviews})`,
      fullLabel: "Đánh Giá (Reviews)",
      icon: <MessageSquare className="size-4 shrink-0" />,
      badge: `${totalReviews}`,
    },
    {
      id: "fengshui",
      label: "AI Color & Setup",
      fullLabel: "AI Tech Color & Setup Advisor",
      icon: <FiCompass className="size-4 shrink-0" />,
      badge: "Setup 4.0",
    },
    {
      id: "warranty",
      label: "Chính Sách",
      fullLabel: "Chính Sách & Bảo Hành",
      icon: <FiShield className="size-4 shrink-0" />,
      badge: "VIP 24T",
    },
  ];

  // Helper to extract top key specs for the quick overview
  const keySpecs = mergedSpecs.slice(0, 4);

  // Determine if description is HTML
  const isHtmlDescription =
    typeof product?.description === "string" &&
    /<[a-z][\s\S]*>/i.test(product.description);

  return (
    <div className="bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border rounded-3xl shadow-sm overflow-hidden">
      {/* Tab Navigation Header */}
      <div className="p-2 sm:p-2.5 border-b border-slate-100 dark:border-dark-border bg-slate-50/70 dark:bg-dark-card/50">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleTabSelect(tab.id)}
                className={`relative w-full h-11 sm:h-12 flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 rounded-2xl text-xs sm:text-sm font-bold transition-colors cursor-pointer min-w-0 ${
                  isActive
                    ? "text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface bg-white/60 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-dark-border/60"
                }`}
              >
                {isActive && (
                  <Motion.span
                    layoutId="product-detail-active-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-primary shadow-md shadow-primary/25 ring-2 ring-primary/20"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2 min-w-0">
                  {tab.icon}
                  <span className="truncate hidden sm:inline">
                    {tab.fullLabel}
                  </span>
                  <span className="truncate sm:hidden">{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`hidden xl:inline-block text-[10px] px-1.5 py-0.5 rounded-full font-semibold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="p-5 sm:p-8">
        <AnimatePresence mode="wait">
          {activeTab === "description" && (
            <Motion.div
              key="description"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-dark-border pb-4 flex-wrap gap-2">
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <FiLayers className="size-4 text-primary shrink-0" />
                    Đặc Điểm & Đánh Giá Chi Tiết Sản Phẩm
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary">
                    Trải nghiệm đẳng cấp công nghệ tinh xảo từ{" "}
                    {product?.brand?.name || "TIENTECH"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <FiCheckCircle className="size-3.5 shrink-0" /> Kiểm định chính hãng 100%
                </div>
              </div>

              {/* Quick Specs Glance Grid */}
              {keySpecs.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-slate-50/70 dark:bg-dark-card/60 rounded-2xl border border-slate-100 dark:border-dark-border">
                  {keySpecs.map((spec, i) => (
                    <div key={i} className="flex items-center gap-2 min-w-0">
                      <span className="p-1.5 rounded-xl bg-white dark:bg-dark-surface text-primary shadow-xs text-xs shrink-0">
                        {spec.icon}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 block truncate">
                          {spec.name}
                        </span>
                        <span className="text-xs font-bold text-slate-800 dark:text-white block truncate">
                          {spec.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Collapsible Product Narrative Content */}
              <div className="relative">
                <div
                  ref={descContentRef}
                  style={
                    !isDescriptionExpanded && canExpandDescription
                      ? { maxHeight: `${COLLAPSED_DESC_HEIGHT}px` }
                      : undefined
                  }
                  className={`relative transition-all duration-300 ${
                    !isDescriptionExpanded && canExpandDescription
                      ? "overflow-hidden"
                      : ""
                  }`}
                >
                  {product?.description ? (
                    isHtmlDescription ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: sanitizeHtml(product.description),
                        }}
                        className="prose dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-sm leading-relaxed space-y-3 break-words [overflow-wrap:anywhere] min-w-0"
                      />
                    ) : (
                      <div className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed space-y-3.5 min-w-0">
                        {product.description.split("\n\n").map((para, i) => (
                          <p key={i} className="leading-relaxed break-words [overflow-wrap:anywhere]">
                            {para}
                          </p>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="space-y-4 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                      <p>
                        <strong className="text-slate-900 dark:text-white">
                          {product?.name}
                        </strong>{" "}
                        là kiệt tác công nghệ kết hợp giữa cơ khí chính xác và
                        sức mạnh xử lý vượt trội. Được tối ưu hóa cho cả công
                        việc sáng tạo, đa nhiệm lẫn giải trí đỉnh cao.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border">
                          <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm mb-1 flex items-center gap-2">
                            <FiStar className="size-3.5 text-amber-500 fill-amber-500 shrink-0" />{" "}
                            Hoàn thiện kim loại cao cấp
                          </div>
                          <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                            Vật liệu chế tác cao cấp mang tính Kim vững chãi,
                            chống xước, tản nhiệt tối ưu và sang trọng trong mọi
                            góc nhìn.
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border">
                          <div className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm mb-1 flex items-center gap-2">
                            <FiAward className="size-4 text-primary shrink-0" /> Hiệu năng dẫn
                            đầu phân khúc
                          </div>
                          <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                            Tốc độ phản hồi tức thì, khả năng đa nhiệm mượt mà
                            giúp luồng công việc thông suốt và đạt năng suất cực
                            đại.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Gradient Fade Overlay when collapsed & overflowed */}
                  {!isDescriptionExpanded && canExpandDescription && (
                    <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-white via-white/85 to-transparent dark:from-dark-surface dark:via-dark-surface/85 pointer-events-none" />
                  )}
                </div>

                {/* Nút Xem Thêm / Thu Gọn Nội Dung (chỉ hiện khi nội dung thực sự dài hơn ngưỡng thu gọn) */}
                {canExpandDescription && (
                  <div className="text-center pt-3 relative z-10">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isDescriptionExpanded;
                        setIsDescriptionExpanded(next);
                        if (!next && descContentRef.current) {
                          descContentRef.current.scrollIntoView({
                            behavior: "smooth",
                            block: "nearest",
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-primary/10 hover:bg-primary text-primary hover:text-white font-bold text-xs transition-all shadow-xs cursor-pointer border border-primary/20"
                    >
                      <span>
                        {isDescriptionExpanded
                          ? t("productDetail.collapseArticle")
                          : t("productDetail.expandArticle")}
                      </span>
                      {isDescriptionExpanded ? (
                        <FiChevronUp size={15} />
                      ) : (
                        <FiChevronDown size={15} />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </Motion.div>
          )}

          {activeTab === "specs" && (
            <Motion.div
              key="specs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-dark-border pb-4 flex-wrap gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FiCpu className="size-4 text-primary shrink-0" />
                  Bảng Thông Số Kỹ Thuật Toàn Diện ({mergedSpecs.length} mục)
                </h3>
                {displayVariant && (
                  <span className="text-xs font-semibold text-primary dark:text-primary-light bg-primary/10 px-3 py-1 rounded-full">
                    Phiên bản: {displayVariant.name || displayVariant.sku}
                  </span>
                )}
              </div>

              {mergedSpecs.length > 0 ? (
                <div className="space-y-4">
                  <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-dark-border">
                    <table className="w-full border-collapse text-xs sm:text-sm" data-testid="specs-table">
                      <tbody>
                        {(isSpecsExpanded
                          ? mergedSpecs
                          : mergedSpecs.slice(0, 8)
                        ).map((spec, idx) => (
                          <tr
                            key={idx}
                            className={`border-b border-slate-100 dark:border-dark-border last:border-b-0 transition-colors ${
                              idx % 2 === 0
                                ? "bg-slate-50/50 dark:bg-dark-card/30"
                                : "bg-white dark:bg-dark-surface"
                            } hover:bg-primary/5`}
                          >
                            <th
                              scope="row"
                              className="py-3.5 px-4 sm:px-6 text-left font-medium text-slate-600 dark:text-dark-text-secondary w-2/5 sm:w-1/3 align-top"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="p-1 rounded-lg bg-slate-100 dark:bg-dark-card text-slate-500 dark:text-slate-300 text-xs shrink-0">
                                  {spec.icon}
                                </span>
                                <span className="break-words">{spec.name}</span>
                              </div>
                            </th>
                            <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-900 dark:text-white sm:text-right break-words [overflow-wrap:anywhere]">
                              {spec.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Nút Xem Tất Cả Thông Số / Thu Gọn */}
                  {mergedSpecs.length > 8 && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => setIsSpecsExpanded(!isSpecsExpanded)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-dark-card hover:bg-primary hover:text-white text-slate-700 dark:text-slate-200 font-bold text-xs transition-all cursor-pointer border border-slate-200 dark:border-dark-border"
                      >
                        <span>
                          {isSpecsExpanded
                            ? "Thu gọn bớt thông số"
                            : `Xem tất cả ${mergedSpecs.length} thông số chi tiết`}
                        </span>
                        {isSpecsExpanded ? (
                          <FiChevronUp size={15} />
                        ) : (
                          <FiChevronDown size={15} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-10 text-center text-slate-400 text-sm">
                  Thông số chi tiết đang được cập nhật cho sản phẩm này.
                </div>
              )}
            </Motion.div>
          )}

          {activeTab === "reviews" && (
            <Motion.div
              key="reviews"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <ReviewComponent
                reviews={reviews}
                reviewsSummary={reviewsSummary}
                user={user}
                pagination={pagination}
                reviewPage={reviewPage}
                ratingFilter={ratingFilter}
                hasImageFilter={hasImageFilter}
                onPageChange={onPageChange}
                onFilterChange={onFilterChange}
                onSubmitReview={onSubmitReview}
                submittingReview={submittingReview}
                reviewEligibility={reviewEligibility}
                embedded
              />
            </Motion.div>
          )}

          {activeTab === "fengshui" && (
            <Motion.div
              key="fengshui"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Header */}
              <div className="border-b border-slate-100 dark:border-dark-border pb-4">
                <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-wider mb-1">
                  <Palette className="size-3.5" aria-hidden="true" />
                  <span>AI Tech Color &amp; Setup Advisor</span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Gợi Ý Phối Màu Thiết Bị &amp; Bố Trí Góc Setup Công Nghệ
                </h3>
                <p className="text-xs text-slate-500 dark:text-dark-text-secondary mt-1">
                  Dữ liệu được tính toán từ AI Tech Color &amp; Setup Engine
                  giúp tối ưu thẩm mỹ màu sắc, công thái học và cảm hứng làm việc.
                </p>
              </div>

              {/* Tra Cứu Nhanh Năm Sinh Phối Màu (API Động) */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50/70 via-white to-blue-50/50 dark:from-dark-card dark:to-dark-surface border border-amber-200/80 dark:border-dark-border space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <FiCompass className="size-4 text-amber-500 shrink-0" /> Tra cứu bảng màu
                    hợp cá tính từ AI Advisor:
                  </div>
                  <select
                    value={fengShuiYear}
                    onChange={(e) => setFengShuiYear(e.target.value)}
                    className="bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-white"
                  >
                    {Array.from({ length: 45 }, (_, i) => 2012 - i).map(
                      (yr) => (
                        <option key={yr} value={yr}>
                          Năm sinh: {yr}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                {loadingFs && (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Đang tải gợi ý phối màu &amp; setup từ TienTech AI...
                  </div>
                )}

                {!loadingFs && fsData && (
                  <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs space-y-2">
                    <div className="flex items-center justify-between font-extrabold text-sm border-b border-black/10 dark:border-white/10 pb-1.5">
                      <span>
                        Cung Phi {fsData.cungPhi} (Hành {fsData.element}) • Năm{" "}
                        {fsData.year}
                      </span>
                      <span className="text-[11px] font-bold">
                        Mệnh Niên: {fsData.menhNien}
                      </span>
                    </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <p className="flex items-start gap-1.5">
                        <Sparkles className="size-3.5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>Bảng màu tương hợp:</strong>{" "}
                          {fsData.supportColors?.join(", ")}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <Palette className="size-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>Màu chủ đạo gợi ý:</strong>{" "}
                          {fsData.luckyColors?.join(", ")}
                        </span>
                      </p>
                    </div>
                    <p className="pt-1 text-[11px] border-t border-black/5 dark:border-white/5 flex items-start gap-1.5">
                      <Lightbulb className="size-3.5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong>Gợi ý góc setup:</strong> {fsData.advice}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* 3 Trụ Cột Bố Trí Góc Setup Công Nghệ */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4.5 rounded-2xl bg-gradient-to-b from-amber-50/60 to-white dark:from-dark-card dark:to-dark-surface border border-amber-200/60 dark:border-amber-900/40 space-y-2">
                  <div className="text-xs font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Ánh Sáng &amp; Góc Nhìn Chính</span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Vị Trí Đặt Màn Hình &amp; Máy Chính
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-dark-text-secondary leading-relaxed">
                    Đặt màn hình ngang tầm mắt, vuông góc nguồn sáng cửa sổ để
                    giảm chói, duy trì sự tập trung và hiệu suất làm việc tối ưu.
                  </p>
                </div>

                <div className="p-4.5 rounded-2xl bg-gradient-to-b from-blue-50/60 to-white dark:from-dark-card dark:to-dark-surface border border-blue-200/60 dark:border-blue-900/40 space-y-2">
                  <div className="text-xs font-black text-primary dark:text-primary-light uppercase tracking-wider flex items-center gap-1.5">
                    <Palette className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Đồng Bộ Tone Màu Phụ Kiện</span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Cân Bằng Thẩm Mỹ &amp; Công Thái Học
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-dark-text-secondary leading-relaxed">
                    Phối bàn phím, chuột và deskmat theo bảng màu tương hợp tạo
                    không gian gọn mắt, truyền cảm hứng cho những giờ làm việc dài.
                  </p>
                </div>

                <div className="p-4.5 rounded-2xl bg-gradient-to-b from-emerald-50/60 to-white dark:from-dark-card dark:to-dark-surface border border-emerald-200/60 dark:border-emerald-900/40 space-y-2">
                  <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Leaf className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Tối Ưu Không Gian &amp; Góc Setup</span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Vệ Sinh &amp; Trật Tự Dây Cáp
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-dark-text-secondary leading-relaxed">
                    Sắp xếp gọn gàng dây sạc và dock hub giúp góc làm việc tối giản,
                    giảm nhiễu thị giác. Vệ sinh màn hình và tối ưu lưu trữ định kỳ
                    để thiết bị vận hành mượt mà, bền bỉ.
                  </p>
                </div>
              </div>

              {/* Bảng Màu Chủ Đạo & Phong Cách Setup từ AI Advisor */}
              {fsData?.elements && fsData.elements.length > 0 && (
                <div className="rounded-2xl border border-slate-200/80 dark:border-dark-border overflow-hidden">
                  <div className="p-4 bg-slate-50 dark:bg-dark-card flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <FiCompass className="size-4 text-primary shrink-0" /> Bảng Màu Đại Diện
                      Theo Phong Cách (AI Tech Color Advisor)
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setIsFengShuiTableExpanded(!isFengShuiTableExpanded)
                      }
                      className="text-xs font-bold text-primary dark:text-primary-light flex items-center gap-1 cursor-pointer"
                    >
                      <span>
                        {isFengShuiTableExpanded
                          ? "Thu gọn bảng"
                          : "Xem toàn bộ"}
                      </span>
                      {isFengShuiTableExpanded ? (
                        <FiChevronUp size={14} />
                      ) : (
                        <FiChevronDown size={14} />
                      )}
                    </button>
                  </div>

                  {isFengShuiTableExpanded && (
                    <div className="p-4 bg-white dark:bg-dark-surface border-t border-slate-100 dark:border-dark-border text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                        {fsData.elements.map((el) => (
                          <div
                            key={el.key}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-dark-card border border-slate-200 dark:border-dark-border"
                          >
                            <span className="text-lg block mb-1">
                              {el.icon}
                            </span>
                            <strong className="text-slate-800 dark:text-white block mb-0.5">
                              {el.name}
                            </strong>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                              {el.colors}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Motion.div>
          )}

          {activeTab === "warranty" && (
            <Motion.div
              key="warranty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="border-b border-slate-100 dark:border-dark-border pb-4">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FiShield className="size-4 text-primary shrink-0" />
                  Đặc Quyền Khách Hàng TIENTECH Diamond
                </h3>
                <p className="text-xs text-slate-500 dark:text-dark-text-secondary mt-1">
                  An tâm tuyệt đối với tiêu chuẩn bảo hành và dịch vụ hậu mãi
                  chu đáo hàng đầu.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <FiCheckCircle className="size-4 text-emerald-500 shrink-0" /> 1 Đổi 1 Trong
                    30 Ngày Đầu
                  </div>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                    Nếu phát sinh lỗi từ nhà sản xuất, khách hàng được đổi ngay
                    máy mới nguyên hộp mà không mất thêm bất kỳ chi phí nào.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <FiCheckCircle className="size-4 text-emerald-500 shrink-0" /> Bảo Hành
                    Chính Hãng 12-24 Tháng
                  </div>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                    Bảo hành điện tử toàn diện theo số Serial/IMEI, tiếp nhận và
                    hỗ trợ tại các trung tâm ủy quyền chính hãng trên toàn quốc.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <FiCheckCircle className="size-4 text-emerald-500 shrink-0" /> Hỗ Trợ Kỹ
                    Thuật Trọn Đời
                  </div>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                    Miễn phí cài đặt phần mềm, vệ sinh máy định kỳ và tư vấn
                    nâng cấp máy trong suốt vòng đời sử dụng sản phẩm.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <FiHelpCircle className="size-4 text-primary shrink-0" /> Hotline Tiếp Nhận
                    Nhanh
                  </div>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
                    Hỗ trợ qua tổng đài 1800 6868 (miễn phí cước) hoặc hệ thống
                    Live Chat thông minh trên ứng dụng web TIENTECH.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="text-slate-700 dark:text-slate-300">
                  <strong className="text-primary font-bold">
                    Cam kết vàng:
                  </strong>{" "}
                  Mọi sản phẩm đều được kích hoạt bảo hành điện tử chính hãng kể
                  từ ngày nhận hàng.
                </div>
                <div className="text-primary font-bold flex items-center gap-1 shrink-0">
                  <FiCheckCircle className="size-4 text-emerald-500 shrink-0" /> Bảo vệ quyền
                  lợi 100%
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default React.memo(ProductDescriptionTabs);

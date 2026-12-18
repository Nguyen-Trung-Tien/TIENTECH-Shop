import { HelpCircle as FiHelpCircle, ChevronDown as FiChevronDown, Search as FiSearch, Package as FiPackage, Shield as FiShield, CreditCard as FiCreditCard, RefreshCw as FiRefreshCw, PhoneCall as FiPhoneCall } from "lucide-react";
import React, { useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

const FAQPage = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [openIndex, setOpenIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const categories = [
    { id: "all", label: "Tất cả câu hỏi", icon: <FiHelpCircle className="size-3.5 shrink-0" /> },
    { id: "product", label: "Sản phẩm & AI Setup", icon: <FiShield className="size-3.5 shrink-0" /> },
    { id: "order", label: "Đơn hàng & Giao hàng", icon: <FiPackage className="size-3.5 shrink-0" /> },
    { id: "payment", label: "Thanh toán", icon: <FiCreditCard className="size-3.5 shrink-0" /> },
    { id: "warranty", label: "Bảo hành & Đổi trả", icon: <FiRefreshCw className="size-3.5 shrink-0" /> },
  ];

  const faqs = [
    {
      category: "product",
      question: "TienTech cam kết chất lượng thiết bị công nghệ như thế nào?",
      answer:
        "100% thiết bị công nghệ, linh kiện và phụ kiện setup tại TienTech đều là hàng chính hãng nguyên seal, đầy đủ hóa đơn VAT và tem bảo hành điện tử từ nhà phân phối ủy quyền tại Việt Nam.",
    },
    {
      category: "product",
      question: "AI Tech Color & Setup Advisor hoạt động như thế nào?",
      answer:
        "Bạn có thể mở công cụ 'AI Color & Setup' trên website để nhận gợi ý phối màu thiết bị (bàn phím, chuột, laptop, màn hình) hợp cá tính và tối ưu không gian bàn làm việc. Ngoài ra, đội ngũ kỹ thuật viên TienTech luôn sẵn sàng tư vấn 1-1 qua hotline hoặc khung chat.",
    },
    {
      category: "order",
      question: "Thời gian giao hàng mất bao lâu?",
      answer:
        "Nội thành TP.HCM và Hà Nội: Giao nhanh từ 1 - 2 ngày làm việc. Các tỉnh thành khác: Giao từ 2 - 4 ngày làm việc thông qua đối tác vận chuyển hỏa tốc.",
    },
    {
      category: "order",
      question: "Tôi có được kiểm tra hàng trước khi thanh toán không?",
      answer:
        "Có! TienTech áp dụng chính sách ĐỒNG KIỂM áp dụng cho tất cả đơn hàng. Bạn có quyền mở hộp kiểm tra đúng mẫu mã, kích thước và giấy kiểm định trước khi thanh toán cho nhân viên giao hàng.",
    },
    {
      category: "payment",
      question: "TienTech hỗ trợ các hình thức thanh toán nào?",
      answer:
        "Chúng tôi hỗ trợ nhiều hình thức linh hoạt: Thanh toán khi nhận hàng (COD), Chuyển khoản ngân hàng qua mã QR (giảm 5%), Cổng thanh toán quét mã VNPay, PayPal và trả góp qua thẻ tín dụng.",
    },
    {
      category: "payment",
      question: "Thanh toán qua website có đảm bảo an toàn không?",
      answer:
        "Hệ thống thanh toán trực tuyến của TienTech đạt chuẩn bảo mật mã hóa SSL 256-bit cao nhất. Chúng tôi tuyệt đối không lưu trữ thông tin thẻ ngân hàng hay tài khoản cá nhân của quý khách.",
    },
    {
      category: "warranty",
      question: "Chính sách bảo hành thiết bị công nghệ quy định như thế nào?",
      answer:
        "Mọi thiết bị chính hãng tại TienTech đều được bảo hành phần cứng theo tiêu chuẩn nhà sản xuất (12–36 tháng), hỗ trợ vệ sinh, kiểm tra và tối ưu phần mềm MIỄN PHÍ TRỌN ĐỜI. Lỗi kỹ thuật phát sinh được xử lý tiếp nhận nhanh trong 24–48h.",
    },
    {
      category: "warranty",
      question: "Nếu muốn đổi màu sắc, phiên bản hoặc nâng cấp mẫu khác thì sao?",
      answer:
        "Trong vòng 7 ngày kể từ khi nhận hàng (sản phẩm còn nguyên tem/hộp), bạn được hỗ trợ đổi màu sắc, đổi cấu hình hoặc nâng cấp sang mẫu mới có giá trị bằng hoặc cao hơn hoàn toàn miễn phí.",
    },
  ];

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
            Câu Hỏi Thường Gặp (FAQ)
          </h1>
          <p className="text-[var(--text-secondary)] text-sm">
            Tổng hợp giải đáp chi tiết nhất cho các câu hỏi thường gặp của khách hàng
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto mb-5">
          <div className="relative">
            <input
              type="search"
              placeholder="Tìm kiếm câu hỏi (vd: bảo hành, đổi trả, thanh toán...)"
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
                Không tìm thấy câu hỏi phù hợp với từ khóa của bạn.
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
          <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">Vẫn chưa tìm thấy câu trả lời?</h3>
          <p className="text-[var(--text-secondary)] text-sm max-w-md mx-auto">
            Hãy liên hệ với đội ngũ hỗ trợ TienTech để nhận tư vấn trực tiếp và nhanh chóng nhất.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-xs rounded-md transition-colors cursor-pointer"
            >
              Gửi Liên Hệ
            </Link>
            <a
              href="tel:0123456789"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[var(--surface-0)] text-[var(--text-primary)] font-semibold text-xs rounded-md border border-[var(--border-subtle)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <FiPhoneCall className="size-3.5" aria-hidden="true" />
              <span>Hotline 0123 456 789</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQPage;

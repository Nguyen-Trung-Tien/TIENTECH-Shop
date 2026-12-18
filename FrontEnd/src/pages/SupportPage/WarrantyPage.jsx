import { Shield as FiShield, CheckCircle2 as FiCheckCircle, Award as FiAward, Wrench as FiTool, RotateCcw as FiRotateCcw, HelpCircle as FiHelpCircle } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const WarrantyPage = () => {
  const toc = [
    { id: "cam-ket", label: "Cam kết bảo hành" },
    { id: "dieu-khoan", label: "Điều khoản chi tiết" },
    { id: "quy-trinh", label: "Quy trình bảo hành" },
    { id: "lien-he", label: "Yêu cầu hỗ trợ" },
  ];

  const policies = [
    {
      icon: <FiAward className="size-5 text-amber-500" aria-hidden="true" />,
      title: "Cam Kết Chính Hãng 100%",
      desc: "Tất cả thiết bị và linh kiện tại TienTech đều là hàng chính hãng nguyên seal, đầy đủ số serial & bảo hành ủy quyền.",
    },
    {
      icon: <FiTool className="size-5 text-blue-500" aria-hidden="true" />,
      title: "Vệ Sinh & Bảo Dưỡng Phần Cứng",
      desc: "Miễn phí vệ sinh laptop, tra keo tản nhiệt, cân chỉnh phím cơ & kiểm tra sức khỏe pin định kỳ trong 12 tháng đầu.",
    },
    {
      icon: <FiRotateCcw className="size-5 text-emerald-500" aria-hidden="true" />,
      title: "Bảo Hành 1 Đổi 1 Trong 7 Ngày",
      desc: "Đổi mới lập tức thiết bị nếu phát sinh lỗi phần cứng từ nhà sản xuất hoặc hư hại trong quá trình vận chuyển.",
    },
    {
      icon: <FiShield className="size-5 text-primary" aria-hidden="true" />,
      title: "Thẻ Bảo Hành Điện Tử",
      desc: "Tất cả đơn hàng đều được lưu trữ thông tin bảo hành điện tử theo Số điện thoại / Mã đơn hàng cực kỳ tiện lợi.",
    },
  ];

  const steps = [
    {
      step: "01",
      title: "Cung Cấp Thông Tin",
      desc: "Khách hàng đọc Số Điện Thoại mua hàng hoặc Mã đơn hàng / Serial máy cho nhân viên chăm sóc.",
    },
    {
      step: "02",
      title: "Gửi Thiết Bị Kiểm Tra",
      desc: "Mang trực tiếp tới Showroom hoặc gửi chuyển phát bảo hiểm theo hướng dẫn của tổng đài.",
    },
    {
      step: "03",
      title: "Chẩn Đoán & Bảo Hành",
      desc: "Kỹ thuật viên tiến hành kiểm tra phần cứng, vệ sinh, xử lý bảo hành chính hãng trong 24-48h.",
    },
    {
      step: "04",
      title: "Bàn Giao Cho Khách",
      desc: "Gửi lại thiết bị hoàn thiện, niêm phong chống sốc tận tay quý khách kèm biên bản nghiệm thu.",
    },
  ];

  return (
    <EditorialPolicyLayout
      badge="Chính sách bảo hành"
      title="Chính Sách Bảo Hành & Kiểm Định"
      subtitle="TienTech tự hào mang đến trải nghiệm an tâm tuyệt đối với chính sách bảo hành chính hãng và bảo dưỡng thiết bị công nghệ uy tín."
      toc={toc}
    >
      {/* Core Policy Grid */}
      <section id="cam-ket" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {policies.map((p, idx) => (
          <div
            key={idx}
            className="p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-2"
          >
            <div className="size-9 rounded-md bg-[var(--surface-2)] flex items-center justify-center">
              {p.icon}
            </div>
            <h3 className="font-bold text-[var(--text-primary)] text-sm sm:text-base">
              {p.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {p.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Detailed Terms Section */}
      <section id="dieu-khoan" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiShield className="size-4 text-emerald-600" aria-hidden="true" /> Điều Khoản Bảo Hành Chi Tiết
        </h2>

        <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          <div className="p-3.5 rounded-md bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/40">
            <h4 className="font-bold text-emerald-900 dark:text-emerald-300 mb-1.5 flex items-center gap-1.5 text-sm">
              <FiCheckCircle className="size-4 text-emerald-600" aria-hidden="true" /> Phạm Vi Bảo Hành &amp; Bảo Dưỡng Tiêu Chuẩn
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              <li>Bảo hành lỗi kỹ thuật phần cứng chính hãng 12 - 36 tháng theo từng dòng máy.</li>
              <li>Vệ sinh bụi bẩn, kiểm tra tản nhiệt và bảo dưỡng thiết bị định kỳ miễn phí trong năm đầu.</li>
              <li>Hỗ trợ cập nhật firmware, tối ưu hiệu năng và cân chỉnh màn hình chuẩn màu tại showroom.</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)]">
            <h4 className="font-bold text-[var(--text-primary)] mb-1.5 text-sm">
              Trường Hợp Hỗ Trợ Có Tính Phí (Ưu Đãi Khách Hàng)
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              <li>Thiết bị hư hỏng do rơi vỡ, va đập mạnh hoặc vào nước từ phía người sử dụng.</li>
              <li>Khách hàng có nhu cầu nâng cấp RAM, SSD hoặc thay thế linh kiện ngoài phạm vi bảo hành.</li>
              <li>Sửa chữa, khôi phục thiết bị đã hết hạn bảo hành chính hãng với chi phí trợ giá từ TienTech.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Warranty Process Timeline */}
      <section id="quy-trinh" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiTool className="size-4 text-primary" aria-hidden="true" /> Quy Trình Bảo Hành
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {steps.map((st, idx) => (
            <div key={idx} className="flex items-start gap-3 p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <span className="size-8 rounded-md bg-primary/10 text-primary dark:text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                {st.step}
              </span>
              <div className="min-w-0">
                <h4 className="font-bold text-[var(--text-primary)] text-sm">
                  {st.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {st.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Contact */}
      <section id="lien-he" className="scroll-mt-24 text-center p-5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3">
        <FiHelpCircle className="size-6 text-primary mx-auto" aria-hidden="true" />
        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">Cần hỗ trợ bảo hành sản phẩm ngay?</h3>
        <p className="text-[var(--text-secondary)] text-sm max-w-md mx-auto">
          Liên hệ với bộ phận CSKH hoặc tra cứu trực tiếp bằng số Serial / Mã đơn hàng.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Link
            to="/warranty-lookup"
            className="inline-flex items-center justify-center h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-xs rounded-md transition-colors"
          >
            Tra Cứu Bảo Hành
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center h-9 px-4 bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] font-semibold text-xs rounded-md transition-colors"
          >
            Yêu Cầu Bảo Hành
          </Link>
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default WarrantyPage;

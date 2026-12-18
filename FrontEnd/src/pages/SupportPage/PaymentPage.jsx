import { CreditCard as FiCreditCard, Shield as FiShield, Check as FiCheck, Lock as FiLock, Zap as FiZap, DollarSign as FiDollarSign } from "lucide-react";
import React from "react";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const PaymentPage = () => {
  const toc = [
    { id: "phuong-thuc", label: "Phương thức thanh toán" },
    { id: "bao-mat", label: "Cam kết bảo mật" },
  ];

  const paymentMethods = [
    {
      name: "Thanh Toán Khi Nhận Hàng (COD)",
      desc: "Nhận hàng, mở hộp kiểm tra đúng mẫu mã và thanh toán tiền mặt trực tiếp cho nhân viên giao hàng.",
      badge: "Phổ biến",
      icon: <FiDollarSign className="size-5 text-emerald-500" aria-hidden="true" />,
    },
    {
      name: "Chuyển Khoản Ngân Hàng QR Code",
      desc: "Quét mã VietQR thanh toán nhanh qua ứng dụng ngân hàng (MB, Vietcombank, Techcombank, TPBank...). Chiết khấu ngay 5%.",
      badge: "Ưu đãi -5%",
      icon: <FiZap className="size-5 text-amber-500" aria-hidden="true" />,
    },
    {
      name: "Ví Điện Tử & Cổng VNPay",
      desc: "Hỗ trợ thanh toán qua VNPay-QR, Ví MoMo, ZaloPay nhanh chóng và an toàn tuyệt đối.",
      badge: "Tiện lợi",
      icon: <FiCreditCard className="size-5 text-blue-500" aria-hidden="true" />,
    },
    {
      name: "Thanh Toán Quốc Tế PayPal / Visa",
      desc: "Chấp nhận các loại thẻ tín dụng quốc tế Visa, Mastercard, JCB và tài khoản PayPal toàn cầu.",
      badge: "Quốc tế",
      icon: <FiLock className="size-5 text-primary" aria-hidden="true" />,
    },
  ];

  return (
    <EditorialPolicyLayout
      badge="Thanh toán trực tuyến"
      title="Hướng Dẫn Thanh Toán Trực Tuyến"
      subtitle="TienTech áp dụng các công nghệ bảo mật thanh toán tiên tiến nhất, mang tới trải nghiệm mua sắm linh hoạt, nhanh chóng và tin cậy."
      toc={toc}
    >
      {/* Payment Methods Grid */}
      <section id="phuong-thuc" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {paymentMethods.map((method, idx) => (
          <div
            key={idx}
            className="p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="size-9 rounded-md bg-[var(--surface-2)] flex items-center justify-center shrink-0">
                {method.icon}
              </div>
              <span className="px-2.5 py-0.5 bg-primary/10 text-primary dark:text-blue-400 font-semibold text-[11px] uppercase tracking-wider rounded-md border border-primary/20">
                {method.badge}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {method.name}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {method.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Security Commitment Box */}
      <section id="bao-mat" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiShield className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Cam Kết Bảo Mật Thông Tin Giao Dịch
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tiêu chuẩn an toàn thông tin thanh toán chuẩn quốc tế
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              title: "Mã Hóa SSL 256-Bit",
              desc: "Toàn bộ thông tin đường truyền giữa khách hàng và ngân hàng được bảo mật mã hóa mức cao nhất.",
            },
            {
              title: "Không Lưu Thẻ Ngân Hàng",
              desc: "TienTech tuyệt đối không lưu giữ số thẻ hay mã CVC/OTP của quý khách trên hệ thống máy chủ.",
            },
            {
              title: "Xác Thực OTP 2 Lớp",
              desc: "Mọi giao dịch trực tuyến đều yêu cầu xác thực OTP gửi về số điện thoại chính chủ của quý khách.",
            },
          ].map((item, idx) => (
            <div key={idx} className="p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <h4 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm mb-1 flex items-center gap-1.5">
                <FiCheck className="size-3.5 text-emerald-500 shrink-0" aria-hidden="true" /> {item.title}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default PaymentPage;

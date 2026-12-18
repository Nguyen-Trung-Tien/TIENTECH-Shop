import { Truck as FiTruck, Clock as FiClock, Box as FiBox, RefreshCcw as FiRefreshCcw, CheckCircle2 as FiCheckCircle, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const ShippingPage = () => {
  const toc = [
    { id: "bang-phi", label: "Bảng phí & Thời gian" },
    { id: "doi-tra", label: "Điều kiện đổi trả 7 ngày" },
    { id: "dong-kiem", label: "Quy định đồng kiểm" },
  ];

  const shippingRates = [
    {
      area: "Nội Thành TP.HCM & Hà Nội",
      time: "1 - 2 Ngày làm việc",
      fee: "20.000 VNĐ (Freeship đơn > 500k)",
    },
    {
      area: "Các Tỉnh/Thành Khác",
      time: "2 - 4 Ngày làm việc",
      fee: "30.000 VNĐ (Freeship đơn > 500k)",
    },
    {
      area: "Giao Hàng Hỏa Tốc (2H)",
      time: "Trong vòng 2 Giờ",
      fee: "Theo cước phí AhaMove / Grab",
    },
  ];

  return (
    <EditorialPolicyLayout
      badge="Vận chuyển & Đổi trả"
      title="Chính Sách Vận Chuyển & Đổi Trả"
      subtitle="TienTech hỗ trợ giao hàng hỏa tốc toàn quốc, quyền lợi kiểm tra hàng trước khi thanh toán và đổi trả dễ dàng trong vòng 7 ngày."
      toc={toc}
    >
      {/* Shipping Rates Table */}
      <section id="bang-phi" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)]">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <FiTruck className="size-4 text-amber-600" aria-hidden="true" /> Bảng Phí & Thời Gian Vận Chuyển
        </h2>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-3">Khu Vực Giao Hàng</th>
                <th className="py-2.5 px-3">Thời Gian Dự Kiến</th>
                <th className="py-2.5 px-3">Phí Vận Chuyển</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm font-medium">
              {shippingRates.map((r, i) => (
                <tr key={i} className="hover:bg-[var(--surface-2)]/50">
                  <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-2">
                      <FiBox className="size-4 text-amber-500 shrink-0" aria-hidden="true" /> {r.area}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[var(--text-secondary)] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <FiClock className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" /> {r.time}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {r.fee}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7-Day Return Policy Section */}
      <section id="doi-tra" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiRefreshCcw className="size-4 text-amber-600" aria-hidden="true" /> Điều Kiện Đổi Trả Hàng (7 Ngày)
        </h2>

        <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {[
            "Sản phẩm còn nguyên tem mác, hộp đựng, thẻ bảo hành và chứng thư kiểm định đi kèm.",
            "Sản phẩm không có dấu hiệu đã qua sử dụng nặng hoặc rơi vỡ do tác động ngoại lực.",
            "Miễn phí đổi màu sắc/cấu hình hoặc nâng cấp sang mẫu mới có giá trị tương đương hoặc cao hơn.",
          ].map((rule, idx) => (
            <div key={idx} className="flex items-start gap-2.5 p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <FiCheckCircle className="size-4 text-emerald-600 mt-0.5 shrink-0" aria-hidden="true" />
              <p>{rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Inspection Rule */}
      <section id="dong-kiem" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiAlertCircle className="size-4 text-rose-600" aria-hidden="true" /> Quy Định Kiểm Hàng (Đồng Kiểm)
        </h2>

        <div className="space-y-3 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          <p>
            Khi shipper giao hàng đến, quý khách được quyền mở niêm phong hộp carton bên ngoài để kiểm tra đúng model, màu sắc thiết bị, phụ kiện tiêu chuẩn và phiếu bảo hành đi kèm.
          </p>
          <p className="p-3.5 rounded-md bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40 font-medium text-rose-900 dark:text-rose-300">
            Lưu ý: Nếu phát hiện móp vỡ hộp hoặc thiếu hàng, quý khách vui lòng từ chối nhận hàng và gọi ngay Hotline 0123 456 789 để được hỗ trợ xử lý đổi mới trong 5 phút.
          </p>
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default ShippingPage;

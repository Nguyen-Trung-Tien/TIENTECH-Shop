export const TECH_CATEGORIES = [
  "Tất cả",
  "Hướng dẫn mua",
  "So sánh",
  "Thủ thuật",
  "Đánh giá",
];

export const TECH_ARTICLES = [
  {
    slug: "huong-dan-chon-laptop-lap-trinh-2026",
    title: "Hướng dẫn chọn Laptop lập trình & đồ họa đáng mua năm 2026",
    category: "Hướng dẫn mua",
    readTime: "6 phút đọc",
    publishedAt: "2026-12-10",
    summary:
      "Phân tích chi tiết cấu hình tối thiểu cho dev web, mobile, AI/ML: chọn bao nhiêu RAM, màn hình nào đỡ mỏi mắt và ưu tiên CPU nào để dùng bền 4–5 năm.",
    takeaways: [
      "Tối thiểu 16GB RAM (nên chọn 32GB nếu chạy Docker, máy ảo hoặc IDE nặng).",
      "Ưu tiên SSD NVMe PCIe Gen 4 từ 512GB–1TB để build project nhanh.",
      "Màn hình IPS/OLED độ phủ màu cao, độ sáng từ 350 nits trở lên.",
    ],
    sections: [
      {
        heading: "1. RAM & SSD quan trọng hơn bạn nghĩ",
        body: "Trong công việc lập trình thực tế, nghẽn cổ chai phổ biến nhất không phải CPU mà là thiếu RAM khi mở đồng thời trình duyệt, Docker và IDE. Đầu tư thẳng 32GB RAM ngay từ đầu thường kinh tế hơn việc nâng cấp giữa chừng.",
      },
      {
        heading: "2. Chọn màn hình & bàn phím để làm việc cả ngày",
        body: "Tỷ lệ màn hình 16:10 giúp hiển thị nhiều dòng code hơn đáng kể so với 16:9 truyền thống. Hãy ưu tiên bàn phím có hành trình phím tốt và pin thực tế trên 7 tiếng.",
      },
    ],
  },
  {
    slug: "so-sanh-sac-nhanh-pd-va-gan",
    title: "Sạc GaN là gì? Có nên đổi sang củ sạc GaN cho điện thoại & laptop?",
    category: "So sánh",
    readTime: "4 phút đọc",
    publishedAt: "2026-12-05",
    summary:
      "So sánh hiệu suất, kích thước và độ an toàn nhiệt giữa củ sạc Silicon truyền thống và công nghệ Gallium Nitride (GaN) thế hệ mới.",
    takeaways: [
      "Củ sạc GaN nhỏ gọn hơn 30–50% ở cùng mức công suất.",
      "Ít tỏa nhiệt hơn, phù hợp mang theo khi di chuyển hoặc du lịch.",
      "Một củ sạc GaN 65W–100W có thể sạc chung cho cả điện thoại, máy tính bảng và ultrabook.",
    ],
    sections: [
      {
        heading: "Ưu thế về kích thước & tản nhiệt",
        body: "Nhờ vật liệu bán dẫn Gallium Nitride có hiệu suất chuyển đổi năng lượng cao hơn, củ sạc GaN giảm thất thoát điện năng dưới dạng nhiệt, giúp thiết kế nhỏ gọn mà vẫn giữ ổn định khi sạc công suất cao.",
      },
      {
        heading: "Lưu ý chọn cáp đi kèm",
        body: "Để đạt đủ 65W hoặc 100W chuẩn USB-C PD, bạn cần cáp hỗ trợ E-Marker chuẩn 5A. Đừng dùng cáp thường công suất thấp nếu muốn sạc laptop.",
      },
    ],
  },
  {
    slug: "meo-tang-tuoi-tho-pin-thiet-bi-cong-nghe",
    title: "5 thói quen giúp tăng gấp đôi tuổi thọ pin điện thoại & laptop",
    category: "Thủ thuật",
    readTime: "5 phút đọc",
    publishedAt: "2026-11-28",
    summary:
      "Cách sạc pin đúng khoa học: giới hạn sạc 80%, tránh nhiệt độ cao và nhận biết thời điểm nên thay pin hoặc thu cũ đổi mới.",
    takeaways: [
      "Giữ pin trong khoảng 20%–80% cho nhu cầu sử dụng hằng ngày.",
      "Tránh vừa sạc nhanh vừa chơi game nặng làm pin quá nhiệt.",
      "Luôn sử dụng củ sạc và cáp đạt chứng nhận an toàn.",
    ],
    sections: [
      {
        heading: "Nhiệt độ là kẻ thù số 1 của pin Lithium-ion",
        body: "Sạc đầy 100% không làm hỏng pin nhanh bằng việc để máy nóng trên 40°C liên tục. Hãy tháo ốp lưng quá dày khi sạc nhanh nếu cảm thấy máy nóng lên bất thường.",
      },
      {
        heading: "Khi nào nên cân nhắc Thu cũ đổi mới?",
        body: "Nếu dung lượng pin tối đa dưới 80% và hiệu năng thiết bị không còn đáp ứng nhu cầu, chương trình Thu cũ đổi mới giúp bạn tiết kiệm đáng kể chi phí nâng cấp máy mới.",
      },
    ],
  },
  {
    slug: "tu-van-chon-cong-suat-nguon-psu-build-pc",
    title: "Cách tính công suất nguồn (PSU) chuẩn khi Build PC không lo sập nguồn",
    category: "Đánh giá",
    readTime: "5 phút đọc",
    publishedAt: "2026-11-20",
    summary:
      "Quy tắc cộng dư 25–30% công suất thực tế và lý do chứng nhận 80 Plus giúp hệ thống chạy êm, bền bỉ hơn nhiều năm.",
    takeaways: [
      "Cộng TDP thực tế của CPU + GPU + ~100W cho các linh kiện còn lại rồi nhân 1.25.",
      "Ưu tiên nguồn đạt chuẩn 80 Plus Bronze/Gold từ thương hiệu uy tín.",
      "Dùng công cụ PC Builder của TienTech để ước tính nhanh công suất trước khi mua.",
    ],
    sections: [
      {
        heading: "Tại sao không nên mua nguồn sát tải 100%?",
        body: "Bộ nguồn hoạt động hiệu quả nhất và êm nhất ở mức tải 50%–70%. Chừa khoảng dư công suất còn giúp bạn thoải mái nâng cấp GPU trong tương lai mà không phải thay nguồn.",
      },
    ],
  },
];

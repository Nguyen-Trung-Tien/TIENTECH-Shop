import { Users as FiUsers, Target as FiTarget, Eye as FiEye, Award as FiAward, TrendingUp as FiTrendingUp, Shield as FiShield } from "lucide-react";
import React from "react";
import { m as Motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import imgPro1 from "../../assets/about-pro1.webp";
import imgPro2 from "../../assets/about-pro1.webp";
import imgPro3 from "../../assets/about-pro2.webp";
import Logo from "../../components/ui/Logo";
import Button from "../../components/ui/Button";
import { PageShell } from "../../components/ui";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";

const teamMembers = [
  {
    name: "Nguyễn Trung Tiến",
    role: "CEO & Founder",
    img: imgPro1,
    desc: "Kiến tạo tầm nhìn và định hướng chiến lược phát triển bền vững cho hệ sinh thái công nghệ.",
  },
  {
    name: "Nguyễn Trung Tiến",
    role: "CTO",
    img: imgPro2,
    desc: "Dẫn dắt đội ngũ kỹ thuật và tối ưu hóa hệ thống công nghệ mang lại trải nghiệm tốt nhất.",
  },
  {
    name: "Nguyễn Trung Tiến",
    role: "Creative Director",
    img: imgPro3,
    desc: "Người đứng sau những thiết kế và trải nghiệm người dùng tinh tế, hiện đại.",
  },
];

const AboutPage = () => {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  useDocumentMeta({
    title: t("about.metaTitle"),
    description: t("about.metaDescription"),
    canonicalPath: "/about",
  });

  const localizedTeamMembers = [
    { ...teamMembers[0], desc: t("about.teamMembers.ceoDesc") },
    { ...teamMembers[1], desc: t("about.teamMembers.ctoDesc") },
    { ...teamMembers[2], desc: t("about.teamMembers.creativeDesc") },
  ];

  return (
    <PageShell maxWidthClass="w-full" className="pb-0">
      {/* HERO SECTION */}
      <section className="relative py-8 sm:py-10 bg-[var(--surface-1)] text-[var(--text-primary)] overflow-hidden border-b border-[var(--border-subtle)] transition-colors duration-200">
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl">
          <Motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary dark:text-blue-400 text-xs font-semibold mb-4">
              <span className="size-1.5 rounded-full bg-primary"></span>
              <span>{t("about.badge")} &bull; TienTech Shop</span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] mb-3 leading-tight tracking-tight">
              {t("about.heroLine1")} <br />
              <span className="text-primary dark:text-blue-400">
                {t("about.heroLine2")}
              </span>
            </h1>

            <p className="text-[var(--text-secondary)] text-sm max-w-xl mb-5 font-normal leading-relaxed">
              {t("about.heroDesc")}
            </p>

            <div className="flex flex-wrap justify-center gap-2.5">
              <Button variant="primary" size="md" className="h-9" onClick={() => navigate("/products")}>
                {t("about.exploreProducts")}
              </Button>
              <Button variant="outline" size="md" className="h-9" onClick={() => navigate("/contact")}>
                {t("about.contactSupport")}
              </Button>
            </div>
          </Motion.div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)]">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: t("about.stats.customers"), val: "50,000+", icon: FiUsers, sub: t("about.stats.customersSub") },
              { label: t("about.stats.authentic"), val: "100%", icon: FiShield, sub: t("about.stats.authenticSub") },
              { label: t("about.stats.experience"), val: "05+", icon: FiAward, sub: t("about.stats.experienceSub") },
              { label: t("about.stats.growth"), val: "200%+", icon: FiTrendingUp, sub: t("about.stats.growthSub") }
            ].map((s, i) => (
              <div key={i} className="flex flex-col p-3 sm:p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] text-[var(--text-muted)] font-medium truncate">{s.sub}</span>
                  <div className="size-7 rounded-md bg-primary/10 text-primary dark:text-blue-400 flex items-center justify-center shrink-0">
                    <s.icon className="size-3.5" aria-hidden="true" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] mb-0.5 leading-none tabular-nums">{s.val}</p>
                <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STORY SECTION */}
      <section className="py-8 sm:py-10 bg-[var(--surface-0)] transition-colors border-b border-[var(--border-subtle)]">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center">
            <Motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative min-w-0"
            >
              <div className="rounded-lg p-2 bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1519389950473-47ba0277781c"
                  alt="TienTech Team"
                  className="w-full h-auto rounded-md object-cover"
                />
              </div>
            </Motion.div>

            <Motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="min-w-0"
            >
              <span className="text-xs font-semibold text-primary dark:text-blue-400 uppercase tracking-wider block mb-1.5">
                {t("about.storyBadge")}
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] mb-3 leading-tight tracking-tight">
                {t("about.storyTitle1")} <br />
                <span className="text-primary dark:text-blue-400">{t("about.storyTitle2")}</span>
              </h2>
              <div className="space-y-3 text-[var(--text-secondary)] text-sm leading-relaxed">
                <p>
                  <strong className="text-[var(--text-primary)] font-bold">TienTech Shop</strong> {t("about.storyP1")}
                </p>
                <p>
                  {t("about.storyP2")}
                </p>
              </div>

              {/* Development Milestones */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4">
                {[
                  { year: "2022", text: t("about.milestones.y2022") },
                  { year: "2024", text: t("about.milestones.y2024") },
                  { year: "2026", text: t("about.milestones.y2026") }
                ].map((m, i) => (
                  <div key={i} className="text-left min-w-0">
                    <p className="text-lg sm:text-xl font-black text-primary dark:text-blue-400 tabular-nums">{m.year}</p>
                    <p className="text-xs font-medium text-[var(--text-muted)] mt-0.5 leading-snug">{m.text}</p>
                  </div>
                ))}
              </div>
            </Motion.div>
          </div>
        </div>
      </section>

      {/* MISSION & VISION */}
      <section className="py-8 sm:py-10 bg-[var(--surface-1)] transition-colors border-b border-[var(--border-subtle)]">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-4 sm:p-5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]"
            >
              <div className="size-9 bg-primary text-white rounded-md flex items-center justify-center mb-3">
                <FiTarget className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] mb-1.5 tracking-tight">
                {t("about.missionTitle")}
              </h3>
              <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                {t("about.missionDesc")}
              </p>
            </Motion.div>

            <Motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.05 }}
              className="p-4 sm:p-5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]"
            >
              <div className="size-9 bg-emerald-600 text-white rounded-md flex items-center justify-center mb-3">
                <FiEye className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] mb-1.5 tracking-tight">
                {t("about.visionTitle")}
              </h3>
              <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                {t("about.visionDesc")}
              </p>
            </Motion.div>
          </div>
        </div>
      </section>

      {/* TEAM SECTION */}
      <section className="py-8 sm:py-10 bg-[var(--surface-0)] transition-colors border-b border-[var(--border-subtle)]">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-6">
            <span className="text-xs font-semibold text-primary dark:text-blue-400 uppercase tracking-wider block mb-1">
              {t("about.teamBadge")}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
              {t("about.teamTitle")}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              {t("about.teamSubtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {localizedTeamMembers.map((member, idx) => (
              <Motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                className="p-3 sm:p-4 bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] flex flex-col items-center text-center min-w-0"
              >
                <div className="relative w-full aspect-square rounded-md overflow-hidden mb-3 bg-[var(--surface-2)]">
                  <img
                    src={member.img}
                    alt={member.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                <h4 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  {member.name}
                </h4>
                <p className="text-primary dark:text-blue-400 font-semibold text-xs mb-1.5">
                  {member.role}
                </p>
                <p className="text-[var(--text-muted)] text-xs leading-relaxed line-clamp-3">
                  {member.desc}
                </p>
              </Motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="py-8 sm:py-10 bg-[var(--surface-1)] transition-colors">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="p-5 sm:p-6 rounded-lg bg-[var(--surface-0)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-center transition-colors duration-200">
            <h2 className="text-lg sm:text-xl font-extrabold mb-2 tracking-tight text-[var(--text-primary)]">
              {t("about.ctaTitle")}
            </h2>
            <p className="text-[var(--text-secondary)] text-sm mb-4 max-w-md mx-auto leading-relaxed">
              {t("about.ctaDesc")}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button variant="primary" size="md" className="h-9" onClick={() => navigate("/products")}>
                {t("about.shopNow")}
              </Button>
              <Button variant="outline" size="md" className="h-9" onClick={() => navigate("/contact")}>
                {t("about.contactAdvice")}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
};

export default AboutPage;
import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { SNAPPY_TRANSITION } from "../../styles/motion";

export const BackToTopButton = ({ threshold = 420, isCompareBarVisible = false }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          key="back-to-top"
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
          onClick={scrollToTop}
          initial={{ opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.9 }}
          transition={SNAPPY_TRANSITION}
          whileTap={{ scale: 0.92 }}
          className={`fixed z-40 right-4 sm:right-[18px] md:right-[26px] md:bottom-[8.75rem] size-10 rounded-full bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-md hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] flex items-center justify-center transition-[bottom,color,border-color] duration-200 cursor-pointer ${
            isCompareBarVisible
              ? "bottom-[calc(18.5rem+env(safe-area-inset-bottom))]"
              : "bottom-[calc(11.5rem+env(safe-area-inset-bottom))]"
          }`}
        >
          <ArrowUp className="size-4" aria-hidden="true" />
        </m.button>
      )}
    </AnimatePresence>
  );
};

export default BackToTopButton;

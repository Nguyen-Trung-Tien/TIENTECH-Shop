import { sanitizeHtml } from "./sanitizeHtml";

export const ARTICLE_CATEGORIES = [
  { value: "news", labelKey: "articles.catNews", fallback: "Tin công nghệ" },
  { value: "review", labelKey: "articles.catReview", fallback: "Đánh giá sản phẩm" },
  { value: "guide", labelKey: "articles.catGuide", fallback: "Hướng dẫn & Thủ thuật" },
  { value: "build-pc", labelKey: "articles.catBuildPc", fallback: "Tư vấn Build PC" },
  { value: "comparison", labelKey: "articles.catComparison", fallback: "So sánh sản phẩm" },
];

export const generateSlug = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);

export const estimateReadingTime = (text) => {
  const plain = String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`-]+/g, " ")
    .trim();
  const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const minutes = Math.max(1, Math.ceil(wordCount / 220));
  return { wordCount, minutes };
};

const escapeHtml = (str) =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const isSafeUrl = (url) => {
  const trimmed = String(url || "").trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|\/|#)/i.test(trimmed);
};

const formatInline = (text) => {
  let out = escapeHtml(text);

  // Inline images ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, url) => {
    if (!isSafeUrl(url)) return "";
    return `<figure class="my-5"><img src="${url.trim()}" alt="${alt}" loading="lazy" class="w-full rounded-xl border border-[var(--border-subtle)] object-cover max-h-[480px]" />${
      alt
        ? `<figcaption class="mt-2 text-center text-xs text-[var(--text-muted)]">${alt}</figcaption>`
        : ""
    }</figure>`;
  });

  // Links [label](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) => {
    if (!isSafeUrl(url)) return label;
    const isExternal = /^https?:\/\//i.test(url.trim());
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${url.trim()}"${attrs} class="text-[var(--accent-primary)] font-semibold underline underline-offset-2 hover:opacity-80">${label}</a>`;
  });

  // Inline code `code`
  out = out.replace(
    /`([^`]+)`/g,
    '<code class="px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-primary)] font-mono text-[0.88em]">$1</code>',
  );

  // Bold **text**
  out = out.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="font-bold text-[var(--text-primary)]">$1</strong>',
  );

  // Italic *text*
  out = out.replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  return out;
};

export const extractArticleToc = (markdown) => {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const toc = [];
  const usedIds = new Map();
  let inCodeBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line);
    if (!match) continue;

    const level = match[1].length;
    const text = match[2].replace(/[*_`]/g, "").trim();
    const baseId = generateSlug(text) || `section-${toc.length + 1}`;
    const count = usedIds.get(baseId) || 0;
    usedIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

    toc.push({ id, text, level });
  }

  return toc;
};

export const renderArticleMarkdown = (markdown) => {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const htmlParts = [];
  const usedIds = new Map();

  let inCodeBlock = false;
  let codeLines = [];
  let listType = null; // "ul" | "ol" | null
  let paragraphLines = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join("<br />");
    htmlParts.push(
      `<p class="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">${joined}</p>`,
    );
    paragraphLines = [];
  };

  const flushList = () => {
    if (!listType) return;
    htmlParts.push(listType === "ul" ? "</ul>" : "</ol>");
    listType = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("```")) {
      flushParagraph();
      flushList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        htmlParts.push(
          `<pre class="my-4 p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] overflow-x-auto text-xs sm:text-sm font-mono text-[var(--text-primary)]"><code>${escapeHtml(
            codeLines.join("\n"),
          )}</code></pre>`,
        );
        inCodeBlock = false;
        codeLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      htmlParts.push('<hr class="my-6 border-[var(--border-subtle)]" />');
      continue;
    }

    // Headings ## or ###
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = Math.max(2, headingMatch[1].length);
      const rawText = headingMatch[2].trim();
      const cleanText = rawText.replace(/[*_`]/g, "").trim();
      const baseId = generateSlug(cleanText) || "section";
      const count = usedIds.get(baseId) || 0;
      usedIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      const cls =
        level === 2
          ? "mt-7 mb-2.5 text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)] scroll-mt-24"
          : "mt-5 mb-2 text-base sm:text-lg font-bold text-[var(--text-primary)] scroll-mt-24";
      htmlParts.push(`<h${level} id="${id}" class="${cls}">${formatInline(rawText)}</h${level}>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      flushParagraph();
      flushList();
      htmlParts.push(
        `<blockquote class="my-4 pl-4 py-2 border-l-4 border-[var(--accent-primary)] bg-[var(--surface-1)] rounded-r-lg text-sm sm:text-base italic text-[var(--text-secondary)]">${formatInline(
          trimmed.slice(2),
        )}</blockquote>`,
      );
      continue;
    }

    // Unordered list
    const ulMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (ulMatch) {
      flushParagraph();
      if (listType !== "ul") {
        flushList();
        listType = "ul";
        htmlParts.push(
          '<ul class="my-3 pl-5 list-disc space-y-1.5 text-sm sm:text-base text-[var(--text-secondary)]">',
        );
      }
      htmlParts.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    // Ordered list
    const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (olMatch) {
      flushParagraph();
      if (listType !== "ol") {
        flushList();
        listType = "ol";
        htmlParts.push(
          '<ol class="my-3 pl-5 list-decimal space-y-1.5 text-sm sm:text-base text-[var(--text-secondary)]">',
        );
      }
      htmlParts.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    // Standalone image line
    if (/^!\[([^\]]*)\]\(([^)]+)\)$/.test(trimmed)) {
      flushParagraph();
      flushList();
      htmlParts.push(formatInline(trimmed));
      continue;
    }

    flushList();
    paragraphLines.push(formatInline(trimmed));
  }

  flushParagraph();
  flushList();

  return sanitizeHtml(htmlParts.join("\n"));
};

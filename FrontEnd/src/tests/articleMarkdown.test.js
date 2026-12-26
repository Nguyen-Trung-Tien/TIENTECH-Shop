import { describe, it, expect } from "vitest";
import {
  generateSlug,
  estimateReadingTime,
  extractArticleToc,
  renderArticleMarkdown,
} from "../utils/articleMarkdown";

describe("articleMarkdown utilities", () => {
  it("generates clean Vietnamese slugs", () => {
    expect(generateSlug("Đánh giá Laptop Gaming RTX 5070 — Đỉnh cao 2026!")).toBe(
      "danh-gia-laptop-gaming-rtx-5070-dinh-cao-2026",
    );
  });

  it("estimates word count and reading time", () => {
    const words = Array.from({ length: 450 }, () => "tientech").join(" ");
    const stats = estimateReadingTime(`## Tiêu đề\n${words}`);
    expect(stats.wordCount).toBeGreaterThanOrEqual(450);
    expect(stats.minutes).toBe(3);
  });

  it("extracts H2 and H3 headings for Table of Contents", () => {
    const md = [
      "## 1. Thiết kế",
      "Nội dung...",
      "### 1.1 Màn hình OLED",
      "```js",
      "## Not a heading inside code block",
      "```",
      "## 2. Hiệu năng",
    ].join("\n");

    const toc = extractArticleToc(md);
    expect(toc).toHaveLength(3);
    expect(toc[0]).toEqual({ id: "1-thiet-ke", text: "1. Thiết kế", level: 2 });
    expect(toc[1].level).toBe(3);
    expect(toc[2].id).toBe("2-hieu-nang");
  });

  it("renders Markdown elements cleanly and neutralizes XSS script injection", () => {
    const md = [
      "## Tổng quan",
      "Sản phẩm **cực mạnh** với `RTX 5070`.",
      "- Điểm cộng 1",
      "> Trích dẫn hay",
      "<script>alert('xss')</script>",
    ].join("\n");

    const html = renderArticleMarkdown(md);
    expect(html).toContain('<h2 id="tong-quan"');
    expect(html).toContain("<strong");
    expect(html).toContain("<code");
    expect(html).toContain("<ul");
    expect(html).toContain("<blockquote");
    expect(html).not.toContain("<script>");
  });
});

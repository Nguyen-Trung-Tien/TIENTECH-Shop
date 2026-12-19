import { useEffect } from "react";

interface SeoHeadProps {
  title: string;
  description?: string;
  image?: string;
  url?: string;
  jsonLd?: Record<string, unknown> | null;
}

const upsertMeta = (attr: "name" | "property", key: string, content: string) => {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

export const SeoHead = ({ title, description, image, url, jsonLd }: SeoHeadProps) => {
  useEffect(() => {
    if (title) document.title = title;
    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
    }
    if (title) upsertMeta("property", "og:title", title);
    if (image) upsertMeta("property", "og:image", image);
    if (url) upsertMeta("property", "og:url", url);

    const scriptId = "tientech-jsonld";
    const existing = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existing || document.createElement("script");
      script.id = scriptId;
      script.setAttribute("type", "application/ld+json");
      script.textContent = JSON.stringify(jsonLd);
      if (!existing) document.head.appendChild(script);
    } else if (existing) {
      existing.remove();
    }
  }, [title, description, image, url, jsonLd]);

  return null;
};

export default SeoHead;

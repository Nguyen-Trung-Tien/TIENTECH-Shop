import DOMPurify from "dompurify";

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i;

let hooksRegistered = false;
const ensureHooks = () => {
  if (hooksRegistered || typeof DOMPurify.addHook !== "function") return;
  hooksRegistered = true;

  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("target") === "_blank") {
      node.setAttribute("rel", "noopener noreferrer");
    }
    if (node.hasAttribute && node.hasAttribute("src")) {
      const src = String(node.getAttribute("src") || "").trim();
      if (src.toLowerCase().startsWith("data:") && !SAFE_DATA_IMAGE_REGEX.test(src)) {
        node.removeAttribute("src");
      }
    }
  });
};

/**
 * Sanitize untrusted HTML strings before rendering via dangerouslySetInnerHTML.
 * Uses DOMPurify with strict tag/attribute/URI allow-listing.
 */
export const sanitizeHtml = (html) => {
  if (!html || typeof html !== "string") return "";
  if (typeof window === "undefined") {
    return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
  }

  ensureHooks();

  return DOMPurify.sanitize(html, {
    FORBID_TAGS: [
      "script",
      "iframe",
      "object",
      "embed",
      "style",
      "link",
      "meta",
      "base",
      "form",
      "svg",
      "math",
      "template",
      "applet",
      "frame",
      "frameset",
    ],
    FORBID_ATTR: ["srcdoc"],
    ADD_ATTR: ["target", "rel"],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|data:image\/(?:png|jpeg|jpg|gif|webp);base64,|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
  });
};

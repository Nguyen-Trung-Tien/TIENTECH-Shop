const xss = require("xss");

const richTextFilter = new xss.FilterXSS({
  whiteList: {
    p: ["class"],
    br: [],
    strong: ["class"],
    b: ["class"],
    em: ["class"],
    i: ["class"],
    u: ["class"],
    s: ["class"],
    ul: ["class"],
    ol: ["class"],
    li: ["class"],
    h1: ["class"],
    h2: ["class"],
    h3: ["class"],
    h4: ["class"],
    h5: ["class"],
    h6: ["class"],
    blockquote: ["class"],
    code: ["class"],
    pre: ["class"],
    a: ["href", "target", "rel", "title", "class"],
    img: ["src", "alt", "title", "width", "height", "class"],
    table: ["class"],
    thead: ["class"],
    tbody: ["class"],
    tr: ["class"],
    th: ["class"],
    td: ["class"],
    hr: [],
    span: ["class"],
    div: ["class"],
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object", "embed", "svg", "math", "template"],
  onTagAttr: (tag, name, value) => {
    if ((name === "href" || name === "src") && /^\s*(javascript|vbscript):/i.test(value)) {
      return "";
    }
    if (tag === "a" && name === "target" && value === "_blank") {
      return 'target="_blank" rel="noopener noreferrer"';
    }
  },
});

const plainTextFilter = new xss.FilterXSS({
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object", "embed", "svg", "math", "template"],
});

const sanitizeHtmlServer = (dirty) => {
  if (!dirty || typeof dirty !== "string") return "";
  return richTextFilter.process(dirty);
};

const stripHtmlServer = (dirty) => {
  if (!dirty || typeof dirty !== "string") return "";
  return plainTextFilter.process(dirty).trim();
};

module.exports = {
  sanitizeHtmlServer,
  stripHtmlServer,
};

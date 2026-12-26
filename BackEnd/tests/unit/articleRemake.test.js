jest.mock("../../src/models", () => ({
  Article: {
    count: jest.fn(),
    sum: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    increment: jest.fn().mockResolvedValue(undefined),
  },
  User: {},
}));

jest.mock("../../src/config/redis", () => ({
  getOrSetCache: jest.fn((_k, _ttl, fn) => fn()),
  deleteCacheByPattern: jest.fn().mockResolvedValue(undefined),
  incrHashCounter: jest.fn().mockResolvedValue(true),
  flushHashCounters: jest.fn().mockResolvedValue({}),
}));

jest.mock("../../src/services/common/MediaService", () => ({
  uploadValidatedImage: jest.fn(),
}));

jest.mock("../../src/config/gemini", () => ({
  generateContentWithFallback: jest.fn(),
}));

const db = require("../../src/models");
const MediaService = require("../../src/services/common/MediaService");
const { generateContentWithFallback } = require("../../src/config/gemini");
const ArticleService = require("../../src/services/content/ArticleService");

describe("Articles Remake — Service Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("getAdminArticleOverview returns aggregated KPI counts and total views", async () => {
    db.Article.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(9)
      .mockResolvedValueOnce(3);
    db.Article.sum.mockResolvedValueOnce(4580);

    const res = await ArticleService.getAdminArticleOverview();
    expect(res.errCode).toBe(0);
    expect(res.data).toEqual({
      totalCount: 12,
      publishedCount: 9,
      draftCount: 3,
      totalViews: 4580,
    });
  });

  test("getArticleBySlug attaches relatedArticles from DB", async () => {
    db.Article.findOne.mockResolvedValue({
      toJSON: () => ({
        id: 5,
        title: "RTX 5070 Review",
        slug: "rtx-5070-review",
        category: "review",
      }),
    });
    db.Article.findAll
      .mockResolvedValueOnce([
        { toJSON: () => ({ id: 6, title: "RTX 5080 Review", slug: "rtx-5080-review", category: "review" }) },
      ])
      .mockResolvedValueOnce([
        { toJSON: () => ({ id: 7, title: "Build PC 2026", slug: "build-pc-2026", category: "build-pc" }) },
      ]);

    const res = await ArticleService.getArticleBySlug("rtx-5070-review");
    expect(res.errCode).toBe(0);
    expect(res.data.relatedArticles).toHaveLength(2);
    expect(res.data.relatedArticles[0].slug).toBe("rtx-5080-review");
  });

  test("uploadArticleImage delegates to MediaService and returns url + publicId", async () => {
    MediaService.uploadValidatedImage.mockResolvedValue({
      errCode: 0,
      data: { imageUrl: "https://cdn.example.com/articles/cover.webp", publicId: "articles/cover" },
    });

    const res = await ArticleService.uploadArticleImage({ buffer: Buffer.from("img") });
    expect(res.errCode).toBe(0);
    expect(res.statusCode).toBe(201);
    expect(res.data.url).toBe("https://cdn.example.com/articles/cover.webp");
  });

  test("generateAiArticleAssist handles outline, seo, and 503 unavailability cleanly", async () => {
    generateContentWithFallback.mockResolvedValueOnce({
      text: JSON.stringify({
        content: "## 1. Tổng quan\n- Hiệu năng mạnh mẽ",
        summary: "Đánh giá chi tiết laptop gaming 2026.",
        tags: ["laptop", "gaming"],
      }),
    });

    const outlineRes = await ArticleService.generateAiArticleAssist({
      mode: "outline",
      title: "Đánh giá Laptop Gaming 2026",
      category: "review",
    });
    expect(outlineRes.errCode).toBe(0);
    expect(outlineRes.data.content).toContain("## 1. Tổng quan");
    expect(outlineRes.data.tags).toEqual(["laptop", "gaming"]);

    const unavailableErr = new Error("AI_SERVICE_UNAVAILABLE");
    unavailableErr.status = 503;
    unavailableErr.code = "AI_SERVICE_UNAVAILABLE";
    generateContentWithFallback.mockRejectedValueOnce(unavailableErr);

    const failRes = await ArticleService.generateAiArticleAssist({
      mode: "seo",
      title: "Test",
      content: "Long enough content for SEO analysis.",
    });
    expect(failRes.statusCode).toBe(503);
    expect(failRes.errMessage).toBe("AI_SERVICE_UNAVAILABLE");
  });
});

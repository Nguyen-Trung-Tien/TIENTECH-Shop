const crypto = require("crypto");
const sharp = require("sharp");
const { detectImageMime } = require("./imageValidator");
const AppError = require("./AppError");

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Validates magic bytes (JPEG/PNG/WebP), enforces 5MB max, generates a safe UUID filename,
 * and optimizes/converts the image to WebP using sharp.
 */
const processSafeImage = async (buffer) => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new AppError("VALIDATION_ERROR", 400, [
      { field: "image", issue: "INVALID_IMAGE_BUFFER" },
    ]);
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError("VALIDATION_ERROR", 400, [
      { field: "image", issue: "IMAGE_TOO_LARGE_MAX_5MB" },
    ]);
  }

  const detectedMime = detectImageMime(buffer);
  if (!detectedMime) {
    throw new AppError("VALIDATION_ERROR", 400, [
      { field: "image", issue: "INVALID_IMAGE_MAGIC_BYTES" },
    ]);
  }

  const uuidName = `${crypto.randomUUID()}.webp`;
  const processedBuffer = await sharp(buffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();

  return {
    buffer: processedBuffer,
    filename: uuidName,
    publicId: uuidName.replace(/\.webp$/, ""),
    mimeType: "image/webp",
  };
};

module.exports = {
  processSafeImage,
  MAX_IMAGE_BYTES,
};

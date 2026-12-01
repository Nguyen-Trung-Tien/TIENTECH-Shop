const { uploadToCloudinary, deleteFromCloudinary } = require("../../config/cloudinaryConfig");
const { validateImageBuffer } = require("../../utils/imageValidator");

class MediaService {
  async uploadValidatedImage(file, folder) {
    if (!file || !file.buffer) {
      return { errCode: 1, errMessage: "Không tìm thấy tệp hình ảnh." };
    }
    if (!validateImageBuffer(file.buffer)) {
      return { errCode: 2, errMessage: "Ảnh không hợp lệ (magic bytes mismatch)." };
    }
    const uploaded = await uploadToCloudinary(file.buffer, folder);
    return {
      errCode: 0,
      data: {
        imageUrl: uploaded.secure_url,
        publicId: uploaded.public_id,
      },
    };
  }

  async uploadValidatedImageBatch(files = [], folder, isPrimary = false) {
    for (const file of files) {
      if (!validateImageBuffer(file.buffer)) {
        return { errCode: 2, errMessage: "Ảnh chi tiết không hợp lệ (magic bytes mismatch)." };
      }
    }

    const uploadedList = await Promise.all(
      files.map((file) => uploadToCloudinary(file.buffer, folder)),
    );

    return {
      errCode: 0,
      data: uploadedList.map((u) => ({
        imageUrl: u.secure_url,
        publicId: u.public_id,
        isPrimary,
      })),
    };
  }

  async prepareProductImages({ files = {}, fallbackImageUrl = null, isUpdate = false } = {}) {
    const primaryFile = files?.image?.[0] || null;
    const galleryFiles = files?.images || [];
    const imageRecords = [];
    let primaryImageUrl = null;

    if (primaryFile) {
      const upPrimary = await this.uploadValidatedImage(primaryFile, "products");
      if (upPrimary.errCode !== 0) {
        return { errCode: 2, statusCode: 400, errMessage: upPrimary.errMessage };
      }
      primaryImageUrl = upPrimary.data.imageUrl;
      imageRecords.push({ ...upPrimary.data, isPrimary: true });
    } else if (
      !isUpdate &&
      fallbackImageUrl &&
      typeof fallbackImageUrl === "string" &&
      fallbackImageUrl.trim()
    ) {
      primaryImageUrl = fallbackImageUrl.trim();
      imageRecords.push({
        imageUrl: primaryImageUrl,
        publicId: null,
        isPrimary: true,
      });
    }

    if (galleryFiles.length > 0) {
      const upGallery = await this.uploadValidatedImageBatch(
        galleryFiles,
        "products/gallery",
        false
      );
      if (upGallery.errCode !== 0) {
        return { errCode: 2, statusCode: 400, errMessage: upGallery.errMessage };
      }
      imageRecords.push(...upGallery.data);
    }

    return { errCode: 0, data: { imageRecords, primaryImageUrl } };
  }

  async deleteImage(publicId) {
    if (!publicId) return;
    await deleteFromCloudinary(publicId);
  }
}

module.exports = new MediaService();

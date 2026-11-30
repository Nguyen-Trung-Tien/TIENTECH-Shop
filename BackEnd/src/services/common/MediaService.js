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

  async deleteImage(publicId) {
    if (!publicId) return;
    await deleteFromCloudinary(publicId);
  }
}

module.exports = new MediaService();

const cloudinary = require("cloudinary").v2;
const { processSafeImage } = require("../utils/imageProcessor");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadToCloudinary = async (buffer, folder = "general") => {
  const { buffer: optimizedBuffer, publicId } = await processSafeImage(buffer);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        format: "webp",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(optimizedBuffer);
  });
};

module.exports = { cloudinary, uploadToCloudinary };

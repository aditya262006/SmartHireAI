const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

// Configure Cloudinary with credentials from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Uploads a buffer directly to Cloudinary via streams.
 * @param {Buffer} buffer The file buffer (e.g. from req.file.buffer)
 * @param {string} folder The Cloudinary folder to store the file
 * @param {string} resourceType 'auto', 'image', 'video', or 'raw'
 * @returns {Promise<Object>} The Cloudinary upload result object
 */
exports.uploadBufferToCloudinary = (buffer, folder = 'smarthire', resourceType = 'auto') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: resourceType,
      },
      (error, result) => {
        if (result) {
          resolve(result);
        } else {
          reject(error);
        }
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

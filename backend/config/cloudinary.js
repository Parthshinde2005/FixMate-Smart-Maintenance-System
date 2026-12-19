const cloudinary = require('cloudinary').v2;

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return true;
}

/**
 * Uploads an image buffer directly to Cloudinary using upload_stream.
 * Returns { url, publicId }.
 */
function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    if (!configureCloudinary()) {
      const error = new Error(
        'Image upload is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
      );
      error.statusCode = 503;
      return reject(error);
    }

    const targetFolder = folder || process.env.CLOUDINARY_FOLDER || 'fixmate/complaints';

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: targetFolder,
        resource_type: 'image',
        transformation: [{ width: 1280, height: 1280, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );

    stream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId) {
  if (!publicId || !configureCloudinary()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    // Non-fatal cleanup error
    if (process.env.NODE_ENV !== 'test') {
      console.warn('[Cloudinary] Failed to remove old image:', err.message);
    }
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  configureCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};

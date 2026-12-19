const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/apiError');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const validMime = ALLOWED_MIME_TYPES.has(file.mimetype);
  const validExt = ALLOWED_EXTENSIONS.has(ext);

  if (!validMime || !validExt) {
    return cb(
      new ApiError(400, 'Only JPG, JPEG, PNG, and WEBP image files are allowed.')
    );
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

module.exports = {
  uploadComplaintImage: upload.single('image'),
  MAX_FILE_SIZE_BYTES,
};

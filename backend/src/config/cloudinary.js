import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';

// Credentials come from backend/.env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const FOLDER = 'unipvcshare/materials';
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// multer keeps the file in memory (req.file.buffer); it is then sent to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'image'));
  },
});

// Middleware: reads an optional "image" file from a multipart/form-data request.
// Upload problems (too big, not an image) become a 400 { error } response.
// Requests sent as JSON go through unchanged.
export function imageUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Image is too large (max 5 MB)' });
    }
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: 'Only one image (jpg, png, webp or gif) is allowed in the "image" field' });
    }
    next(err);
  });
}

// Options for uploadImage: profile pictures are cropped to a small square around the face.
export const AVATAR_UPLOAD = {
  folder: 'unipvcshare/avatars',
  transformation: { width: 400, height: 400, crop: 'fill', gravity: 'face' },
};

// Sends an image buffer to Cloudinary and resolves with its public https URL.
// options can override the Cloudinary upload options (folder, transformation...).
export function uploadImage(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, ...options, resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url)),
    );
    stream.end(buffer);
  });
}

// Gets the Cloudinary public_id back from a URL we stored, e.g.
// https://res.cloudinary.com/<cloud>/image/upload/v123/unipvcshare/materials/abc.jpg
//   -> unipvcshare/materials/abc
function publicIdFromUrl(url) {
  const match = /\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i.exec(String(url ?? ''));
  return match ? match[1] : null;
}

// Deletes an image we uploaded. Never throws: a failed clean-up is only logged.
export async function deleteImage(url) {
  const publicId = publicIdFromUrl(url);
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Could not delete image from Cloudinary:', err);
  }
}

export default cloudinary;

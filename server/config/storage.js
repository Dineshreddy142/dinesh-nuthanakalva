import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

const hasCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Upload a Multer file buffer to Cloudinary when configured,
 * or fall back to local /uploads storage for zero-config local dev.
 */
export async function uploadFile(file, folder = "portfolio") {
  if (!file) return null;

  if (hasCloudinary) {
    const resourceType = file.mimetype === "application/pdf" ? "raw" : "image";
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `dinesh-portfolio/${folder}`, resource_type: resourceType },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      fileType: resourceType === "raw" ? "pdf" : "image",
      originalName: file.originalname,
    };
  }

  // Local fallback
  const targetDir = path.join(UPLOADS_DIR, folder);
  await fs.mkdir(targetDir, { recursive: true });
  const ext = path.extname(file.originalname) || (file.mimetype === "application/pdf" ? ".pdf" : ".png");
  const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
  const filename = `${Date.now()}-${safeBase}${ext}`;
  await fs.writeFile(path.join(targetDir, filename), file.buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    fileType: file.mimetype === "application/pdf" ? "pdf" : "image",
    originalName: file.originalname,
  };
}

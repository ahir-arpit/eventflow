import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import type { Request, Response, NextFunction } from "express";

const UPLOAD_DIR = path.resolve(__dirname, "..", "..", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Map validated MIME types to safe extensions instead of trusting client filenames
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || ".png";
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (_req, file, cb) => {
    if (!MIME_TO_EXT[file.mimetype]) {
      cb(new Error("Only JPEG, PNG, WEBP, and GIF images are allowed."));
      return;
    }
    cb(null, true);
  },
});

export function uploadSingleImage(fieldName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    upload.single(fieldName)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "Image file size must be 5MB or less." });
        }
        return res.status(400).json({
          error: err instanceof Error ? err.message : "File upload failed.",
        });
      }
      next();
    });
  };
}

export function uploadEventMedia(req: Request, res: Response, next: NextFunction) {
  upload.fields([
    { name: "banner", maxCount: 1 },
    { name: "logo", maxCount: 1 },
  ])(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "Each image file size must be 5MB or less." });
      }
      return res.status(400).json({
        error: err instanceof Error ? err.message : "Media upload failed.",
      });
    }
    next();
  });
}

export async function removeUploadedFile(filePath?: string): Promise<void> {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to remove uploaded file:", err);
    }
  }
}

export async function removeUploadedFiles(
  files: Express.Multer.File[] | Record<string, Express.Multer.File[]> | undefined
): Promise<void> {
  if (!files) return;
  const list = Array.isArray(files) ? files : Object.values(files).flat();
  await Promise.all(list.map((f) => removeUploadedFile(f.path)));
}

export async function removeUploadedUrl(publicUrl?: string): Promise<void> {
  if (!publicUrl || !publicUrl.startsWith("/uploads/")) return;
  const filename = path.basename(publicUrl);
  if (!filename || filename === ".gitkeep") return;
  await removeUploadedFile(path.join(UPLOAD_DIR, filename));
}

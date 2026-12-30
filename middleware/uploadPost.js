import multer from "multer";
import path from "path";
import fs from "fs";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "./clodnary.js";

const hasCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);

export const ensureDir = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};

export const createUploader = (folder, localDir) => {
    if (hasCloudinary) {
        const storage = new CloudinaryStorage({
            cloudinary,
            params: {
                folder,
                resource_type: "auto",
                allowed_formats: ["jpg", "png", "jpeg", "webp", "gif", "mp4", "mov", "avi", "mkv", "webm"]
            }
        });
        return multer({ storage });
    }

    ensureDir(localDir);
    const storage = multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, localDir),
        filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname) || "";
            const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
            cb(null, unique);
        }
    });
    return multer({ storage });
};

export const getUploadedFileUrl = (req, file, localPublicPrefix) => {
    if (file?.path && /^https?:\/\//i.test(file.path)) {
        return file.path;
    }
    return `${req.protocol}://${req.get("host")}${localPublicPrefix}/${file.filename}`;
};

const uploads = createUploader("public/post", "uploads/post");

export default uploads;

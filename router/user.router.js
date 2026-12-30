import express from "express";
import path from "path";
import {
    register,
    login,
    logOut,
    userVerified,
    userProfile,
    profileUpdate,
    searchUsers,
    ProfileUpload,
    followUnfollow,
    getFollowersAndFollowing,
    discoverUsers
} from "../controller/user.controller.js";
import { auth } from "../middleware/auth.js";
import { ensureDir } from "../middleware/uploadPost.js";
import multer from "multer";

const router = express.Router();

const profileDir = "public/profile";
ensureDir(profileDir);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, profileDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname) || ".jpg";
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
});

const upload = multer({ storage });

router.post("/register", register);
router.post("/login", login);
router.get("/logout", logOut);
router.get("/verification", userVerified);
router.post("/verification", userVerified);
router.post("/profile", auth, upload.single("imageName"), ProfileUpload);
router.get("/profile", auth, userProfile);
router.put("/update", auth, profileUpdate);
router.get("/searchUsers", auth, searchUsers);
router.post("/follow/:id", auth, followUnfollow);
router.get("/connection", auth, getFollowersAndFollowing);
router.get("/discover", auth, discoverUsers);

export default router;

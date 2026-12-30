import fs from "fs";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import express from "express";
import multer from "multer";
import { ensureDir, getUploadedFileUrl } from "../middleware/uploadPost.js";

const getSecret = () => process.env.secure_key || "local_dev_social_jwt_secret";
const makeId = () => crypto.randomBytes(12).toString("hex");

function stripPassword(user) {
    if (!user) return null;
    const { password, ...rest } = user;
    return rest;
}

function makeInitialData(port) {
    const baseUrl = `http://localhost:${port}`;
    const passwordHash = bcrypt.hashSync("demo1234", 10);
    const now = Date.now();

    const alexId = "u_alex_0001";
    const mayaId = "u_maya_0002";
    const rohanId = "u_rohan_0003";
    const sofiaId = "u_sofia_0004";
    const liamId = "u_liam_0005";

    const users = [
        {
            _id: alexId,
            name: "Alex Rivera",
            email: "demo@social.app",
            username: "alexrivera",
            password: passwordHash,
            bio: "Product designer & weekend photographer. Capturing light, cities, and quiet mornings.",
            profile: {},
            followers: [mayaId, sofiaId, liamId],
            following: [mayaId, rohanId],
            isVerified: true
        },
        {
            _id: mayaId,
            name: "Maya Chen",
            email: "maya@social.app",
            username: "maya.chen",
            password: passwordHash,
            bio: "Coffee roaster & visual storyteller. Always chasing warm window light.",
            profile: {},
            followers: [alexId, rohanId],
            following: [alexId, sofiaId],
            isVerified: true
        },
        {
            _id: rohanId,
            name: "Rohan Kapoor",
            email: "rohan@social.app",
            username: "rohan.k",
            password: passwordHash,
            bio: "Alpine hiker, film shooter, and outdoor filmmaker based in Mumbai.",
            profile: {},
            followers: [alexId],
            following: [mayaId],
            isVerified: true
        },
        {
            _id: sofiaId,
            name: "Sofia Martinez",
            email: "sofia@social.app",
            username: "sofia.m",
            password: passwordHash,
            bio: "Creative coder building expressive interfaces & ambient night workspaces.",
            profile: {},
            followers: [mayaId],
            following: [alexId],
            isVerified: true
        },
        {
            _id: liamId,
            name: "Liam Brooks",
            email: "liam@social.app",
            username: "liam.dev",
            password: passwordHash,
            bio: "Full-stack engineer, vinyl collector, and late-night espresso enthusiast.",
            profile: {},
            followers: [],
            following: [alexId],
            isVerified: true
        }
    ];

    const posts = [
        {
            _id: "p_001",
            author: alexId,
            caption: "Golden hour from the rooftop before the city lights took over. Best 15 minutes of the week.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-city.png` }],
            likes: [{ user: mayaId }, { user: rohanId }, { user: sofiaId }],
            comments: [
                { _id: "c_001", user: mayaId, text: "The color grading on this shot is unreal." },
                { _id: "c_002", user: rohanId, text: "Need to shoot from this spot next weekend!" }
            ],
            tags: ["cityscape", "goldenhour", "photography"],
            createdAt: new Date(now - 1000 * 60 * 35).toISOString()
        },
        {
            _id: "p_002",
            author: mayaId,
            caption: "Slow Sunday pour-over, blank sketchbook, and zero calendar notifications.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-coffee.png` }],
            likes: [{ user: alexId }, { user: sofiaId }, { user: liamId }],
            comments: [
                { _id: "c_003", user: alexId, text: "My ideal morning right here." }
            ],
            tags: ["coffee", "minimalism", "mornings"],
            createdAt: new Date(now - 1000 * 60 * 140).toISOString()
        },
        {
            _id: "p_003",
            author: rohanId,
            caption: "First light cutting through the mist at 3,200m. Worth every cold step up the ridge.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-nature.png` }],
            likes: [{ user: alexId }, { user: mayaId }, { user: liamId }],
            comments: [
                { _id: "c_004", user: liamId, text: "Looks straight out of a cinema reel." },
                { _id: "c_005", user: sofiaId, text: "Saving this as my desktop wallpaper!" }
            ],
            tags: ["nature", "hiking", "sunrise"],
            createdAt: new Date(now - 1000 * 60 * 320).toISOString()
        },
        {
            _id: "p_004",
            author: sofiaId,
            caption: "Late-night splash experiment in neon blue and crimson macro light.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-studio.png` }],
            likes: [{ user: alexId }, { user: mayaId }],
            comments: [
                { _id: "c_006", user: alexId, text: "That reflection symmetry is wild." }
            ],
            tags: ["macro", "lighting", "art"],
            createdAt: new Date(now - 1000 * 60 * 580).toISOString()
        }
    ];

    const expiresAt = new Date(now + 24 * 60 * 60 * 1000).toISOString();
    const stories = [
        {
            _id: "s_001",
            author: alexId,
            media: { type: "image", url: `${baseUrl}/public/seed/post-city.png`, duration: 10 },
            expiresAt,
            createdAt: new Date(now - 1000 * 60 * 30).toISOString()
        },
        {
            _id: "s_002",
            author: mayaId,
            media: { type: "image", url: `${baseUrl}/public/seed/post-coffee.png`, duration: 10 },
            expiresAt,
            createdAt: new Date(now - 1000 * 60 * 60).toISOString()
        },
        {
            _id: "s_003",
            author: rohanId,
            media: { type: "image", url: `${baseUrl}/public/seed/post-nature.png`, duration: 10 },
            expiresAt,
            createdAt: new Date(now - 1000 * 60 * 90).toISOString()
        },
        {
            _id: "s_004",
            author: sofiaId,
            media: { type: "image", url: `${baseUrl}/public/seed/post-studio.png`, duration: 10 },
            expiresAt,
            createdAt: new Date(now - 1000 * 60 * 120).toISOString()
        }
    ];

    const messages = [
        {
            _id: "m_001",
            senderId: mayaId,
            receiverId: alexId,
            text: "Hey Alex! Loved the rooftop photo from tonight.",
            createdAt: new Date(now - 1000 * 60 * 28).toISOString()
        },
        {
            _id: "m_002",
            senderId: alexId,
            receiverId: mayaId,
            text: "Thanks Maya! Grabbing coffee at that spot on Friday?",
            createdAt: new Date(now - 1000 * 60 * 24).toISOString()
        },
        {
            _id: "m_003",
            senderId: mayaId,
            receiverId: alexId,
            text: "100% yes — let's aim for 9am for the good light.",
            createdAt: new Date(now - 1000 * 60 * 20).toISOString()
        },
        {
            _id: "m_004",
            senderId: rohanId,
            receiverId: alexId,
            text: "Sending you the raw mountain frames later today!",
            createdAt: new Date(now - 1000 * 60 * 90).toISOString()
        }
    ];

    return { users, posts, stories, reels: [], messages };
}

function makeDiskMulter(dir) {
    ensureDir(dir);
    return multer({
        storage: multer.diskStorage({
            destination: (_req, _file, cb) => cb(null, dir),
            filename: (_req, file, cb) => {
                const ext = path.extname(file.originalname) || ".jpg";
                cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
            }
        })
    });
}

export function mountLocalDevBackend(app, port) {
    const dataDir = path.join(process.cwd(), "data");
    ensureDir(dataDir);
    const dbPath = path.join(dataDir, "dev-db.json");

    let db;
    if (fs.existsSync(dbPath)) {
        try {
            db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
        } catch {
            db = makeInitialData(port);
        }
    } else {
        db = makeInitialData(port);
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }

    const save = () => fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    const findUser = (id) => db.users.find((u) => u._id === id);
    const publicUser = (id) => {
        const u = findUser(id);
        if (!u) return null;
        return {
            _id: u._id,
            name: u.name,
            username: u.username,
            email: u.email,
            bio: u.bio || "",
            profile: u.profile || {},
            isVerified: Boolean(u.isVerified)
        };
    };

    const populatePost = (p) => ({
        ...p,
        author: publicUser(p.author),
        comments: (p.comments || []).map((c) => ({ ...c, user: publicUser(c.user) }))
    });

    const localAuth = (req, res, next) => {
        try {
            let token = req.cookies?.token;
            if (!token && req.headers.authorization?.startsWith("Bearer ")) {
                token = req.headers.authorization.split(" ")[1];
            }
            if (!token) return res.status(401).json({ message: "Unauthorized user. No token provided." });
            req.user = jwt.verify(token, getSecret());
            next();
        } catch {
            return res.status(401).json({ error: "Unauthorized user | Invalid token" });
        }
    };

    const signToken = (user) =>
        jwt.sign(
            { _id: user._id, email: user.email, name: user.name, username: user.username },
            getSecret(),
            { expiresIn: "7d" }
        );

    const profileUpload = makeDiskMulter("public/profile");
    const postUpload = makeDiskMulter("uploads/post");
    const storyUpload = makeDiskMulter("uploads/story");
    const reelUpload = makeDiskMulter("uploads/reel");

    // Users
    app.get("/users", (_req, res) => {
        res.json(db.users.map((u) => publicUser(u._id)));
    });

    app.post("/register", (req, res) => {
        let { name, email, password, username } = req.body;
        if (!name || !email || !password || !username) {
            return res.status(400).json({ message: "All fields are required" });
        }
        email = email.trim().toLowerCase();
        username = username.trim();
        if (db.users.some((u) => u.email === email || u.username === username)) {
            return res.status(400).json({ message: "User with this email or username already exists" });
        }
        const user = {
            _id: `u_${makeId()}`,
            name: name.trim(),
            email,
            username,
            password: bcrypt.hashSync(password, 10),
            bio: "",
            profile: {},
            followers: [],
            following: [],
            isVerified: true
        };
        db.users.push(user);
        save();
        res.status(201).json({ message: "Account created! You can log in now.", user: stripPassword(user) });
    });

    app.post("/login", (req, res) => {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        const user = db.users.find((u) => u.email === email.trim().toLowerCase());
        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(400).json({ message: "Invalid email or password" });
        }
        const token = signToken(user);
        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "Lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        res.json({ message: "Login success", token, user: stripPassword(user) });
    });

    app.get("/logout", (_req, res) => {
        res.clearCookie("token");
        res.json({ message: "Logout success" });
    });

    app.get("/profile", localAuth, (req, res) => {
        const user = findUser(req.user._id);
        if (!user) return res.status(404).json({ message: "User Not Found!" });
        res.json({ message: "Profile Found!", userProfile: stripPassword(user) });
    });

    app.post("/profile", localAuth, profileUpload.single("imageName"), (req, res) => {
        if (!req.file) return res.status(400).json({ error: "No image provided" });
        const user = findUser(req.user._id);
        if (!user) return res.status(404).json({ error: "User not found" });
        user.profile = { ...(user.profile || {}), imageName: req.file.filename };
        save();
        res.json({ message: "Profile updated", imageName: req.file.filename, user: stripPassword(user) });
    });

    app.put("/update", localAuth, (req, res) => {
        const user = findUser(req.user._id);
        if (!user) return res.status(404).json({ message: "User Not Found!" });
        const { name, username, bio } = req.body;
        if (name) user.name = name.trim();
        if (username) user.username = username.trim();
        if (typeof bio === "string") user.bio = bio.trim();
        save();
        const safe = stripPassword(user);
        res.json({ message: "Profile Updated Successfully!", updatedUser: safe, user: safe });
    });

    const handleSearch = (req, res) => {
        const q = (req.query.query || "").trim().toLowerCase();
        const me = findUser(req.user._id);
        const followingSet = new Set(me?.following || []);
        const users = db.users
            .filter((u) => u._id !== req.user._id)
            .filter(
                (u) =>
                    !q ||
                    u.name.toLowerCase().includes(q) ||
                    u.username.toLowerCase().includes(q) ||
                    (u.bio || "").toLowerCase().includes(q)
            )
            .map((u) => ({
                ...publicUser(u._id),
                followersCount: u.followers.length,
                isFollowed: followingSet.has(u._id)
            }));
        res.json({ users });
    };
    app.get("/searchUsers", localAuth, handleSearch);
    app.get("/discover", localAuth, handleSearch);

    app.post("/follow/:id", localAuth, (req, res) => {
        const me = findUser(req.user._id);
        const target = findUser(req.params.id);
        if (!me || !target) return res.status(404).json({ message: "User not found" });
        if (me._id === target._id) return res.status(400).json({ message: "You can't follow yourself" });

        const already = me.following.includes(target._id);
        if (already) {
            me.following = me.following.filter((id) => id !== target._id);
            target.followers = target.followers.filter((id) => id !== me._id);
            save();
            return res.json({ message: "Unfollowed successfully", isFollowed: false });
        }
        me.following.push(target._id);
        target.followers.push(me._id);
        save();
        return res.json({ message: "Followed successfully", isFollowed: true });
    });

    app.get("/connection", localAuth, (req, res) => {
        const me = findUser(req.user._id);
        if (!me) return res.status(404).json({ message: "User not found" });
        res.json({
            followers: me.followers.map((id) => publicUser(id)).filter(Boolean),
            following: me.following.map((id) => publicUser(id)).filter(Boolean)
        });
    });

    // Posts
    const api = express.Router();
    api.get("/getAllPost", (_req, res) => {
        const posts = [...db.posts]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .map(populatePost);
        res.json({ message: "All posts fetched successfully", posts });
    });

    api.get("/getPost", localAuth, (req, res) => {
        const posts = db.posts
            .filter((p) => p.author === req.user._id)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .map(populatePost);
        res.json({ message: "Logged-in user's posts fetched successfully", posts });
    });

    api.get("/getPost/:id", (req, res) => {
        const p = db.posts.find((x) => x._id === req.params.id);
        if (!p) return res.status(404).json({ error: "Post not found" });
        res.json({ message: "Post fetched", post: populatePost(p) });
    });

    api.post("/createPost", localAuth, postUpload.single("media"), (req, res) => {
        if (!req.file) return res.status(400).json({ error: "Media file required" });
        const fileType = req.file.mimetype.split("/")[0];
        const url = getUploadedFileUrl(req, req.file, "/uploads/post");
        const post = {
            _id: `p_${makeId()}`,
            author: req.user._id,
            caption: req.body.caption || "",
            media: [{ type: fileType, url }],
            likes: [],
            comments: [],
            tags: req.body.tags ? JSON.parse(req.body.tags) : [],
            createdAt: new Date().toISOString()
        };
        db.posts.unshift(post);
        save();
        res.status(201).json({ message: "Post created", post: populatePost(post) });
    });

    api.delete("/deletePost/:id", localAuth, (req, res) => {
        const idx = db.posts.findIndex((p) => p._id === req.params.id && p.author === req.user._id);
        if (idx === -1) return res.status(404).json({ error: "Post not found or unauthorized" });
        db.posts.splice(idx, 1);
        save();
        res.json({ message: "Post deleted" });
    });

    api.put("/like/:id", localAuth, (req, res) => {
        const post = db.posts.find((p) => p._id === req.params.id);
        if (!post) return res.status(404).json({ error: "Post not found" });
        const liked = post.likes.some((l) => l.user === req.user._id);
        if (liked) post.likes = post.likes.filter((l) => l.user !== req.user._id);
        else post.likes.push({ user: req.user._id });
        save();
        res.json({ message: liked ? "Post unliked" : "Post liked", isLiked: !liked, likesCount: post.likes.length });
    });

    api.post("/comment/:id", localAuth, (req, res) => {
        const post = db.posts.find((p) => p._id === req.params.id);
        if (!post) return res.status(404).json({ error: "Post not found" });
        if (!req.body.text?.trim()) return res.status(400).json({ error: "Comment text is required" });
        const c = { _id: `c_${makeId()}`, user: req.user._id, text: req.body.text.trim() };
        post.comments.push(c);
        save();
        const populatedComments = post.comments.map((x) => ({ ...x, user: publicUser(x.user) }));
        res.status(201).json({
            message: "Comment added",
            comment: populatedComments[populatedComments.length - 1],
            comments: populatedComments
        });
    });

    api.get("/getComments/:id", (req, res) => {
        const post = db.posts.find((p) => p._id === req.params.id);
        if (!post) return res.status(404).json({ error: "Post not found" });
        res.json({
            message: "All comments fetched successfully",
            comments: post.comments.map((c) => ({ ...c, user: publicUser(c.user) }))
        });
    });

    api.get("/getLike/:id", (req, res) => {
        const post = db.posts.find((p) => p._id === req.params.id);
        if (!post) return res.status(404).json({ error: "Post not found" });
        res.json({
            message: "All likes fetched successfully",
            likes: post.likes.map((l) => ({ ...l, user: publicUser(l.user) }))
        });
    });
    app.use("/api", api);

    // Stories
    const story = express.Router();
    story.get("/stories", (_req, res) => {
        const now = Date.now();
        const active = db.stories
            .filter((s) => new Date(s.expiresAt).getTime() > now)
            .map((s) => ({ ...s, author: publicUser(s.author) }));
        res.json(active);
    });

    story.get("/stories/user/:id", (req, res) => {
        const now = Date.now();
        const list = db.stories
            .filter((s) => s.author === req.params.id && new Date(s.expiresAt).getTime() > now)
            .map((s) => ({ ...s, author: publicUser(s.author) }));
        res.json(list);
    });

    story.get("/stories/:id", (req, res) => {
        const s = db.stories.find((x) => x._id === req.params.id);
        if (!s) return res.status(404).json({ error: "Story not found" });
        res.json({ ...s, author: publicUser(s.author) });
    });

    story.post("/create", localAuth, storyUpload.single("media"), (req, res) => {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });
        const fileUrl = getUploadedFileUrl(req, req.file, "/uploads/story");
        const fileType = req.file.mimetype.split("/")[0];
        const s = {
            _id: `s_${makeId()}`,
            author: req.user._id,
            media: { type: req.body.type || fileType, duration: Number(req.body.duration) || 10, url: fileUrl },
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            createdAt: new Date().toISOString()
        };
        db.stories.push(s);
        save();
        res.status(201).json({ message: "Story created", story: { ...s, author: publicUser(s.author) } });
    });

    story.delete("/stories/:id", localAuth, (req, res) => {
        const idx = db.stories.findIndex((x) => x._id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Story not found" });
        if (db.stories[idx].author !== req.user._id) return res.status(403).json({ error: "Forbidden" });
        db.stories.splice(idx, 1);
        save();
        res.json({ message: "Story deleted" });
    });
    app.use("/story", story);

    // Reels
    const reel = express.Router();
    reel.get("/reels", (_req, res) => {
        const list = [...db.reels]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .map((r) => ({ ...r, createdBy: publicUser(r.createdBy) }));
        res.json(list);
    });

    reel.post("/reels", localAuth, reelUpload.single("video"), (req, res) => {
        if (!req.body.description) return res.status(400).json({ error: "Description is required" });
        if (!req.file) return res.status(400).json({ error: "Video file is required" });
        const r = {
            _id: `r_${makeId()}`,
            description: req.body.description.trim(),
            videoUrl: getUploadedFileUrl(req, req.file, "/uploads/reel"),
            views: 0,
            createdBy: req.user._id,
            createdAt: new Date().toISOString()
        };
        db.reels.unshift(r);
        save();
        res.status(201).json({
            success: true,
            message: "Reel created successfully",
            reel: { ...r, createdBy: publicUser(r.createdBy) }
        });
    });

    reel.delete("/reels/:id", localAuth, (req, res) => {
        const idx = db.reels.findIndex((r) => r._id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: "Reel not found" });
        db.reels.splice(idx, 1);
        save();
        res.json({ message: "Reel deleted successfully" });
    });
    app.use("/reel", reel);

    // Messages
    const msg = express.Router();
    msg.get("/messages/:receiverId", localAuth, (req, res) => {
        const me = req.user._id;
        const other = req.params.receiverId;
        const list = db.messages
            .filter(
                (m) =>
                    (m.senderId === me && m.receiverId === other) ||
                    (m.senderId === other && m.receiverId === me)
            )
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((m) => ({
                ...m,
                senderId: publicUser(m.senderId),
                receiverId: publicUser(m.receiverId)
            }));
        res.json({ success: true, data: list, count: list.length });
    });

    msg.post("/messages/:receiverId", localAuth, (req, res) => {
        const text = req.body.text?.trim();
        if (!text) return res.status(400).json({ success: false, message: "Text is required" });
        const m = {
            _id: `m_${makeId()}`,
            senderId: req.user._id,
            receiverId: req.params.receiverId,
            text,
            createdAt: new Date().toISOString()
        };
        db.messages.push(m);
        save();
        res.status(201).json({ success: true, message: "Message sent successfully", data: m });
    });
    app.use("/Msg", msg);

    console.log("Local JSON dev store ready at data/dev-db.json (demo login: demo@social.app / demo1234)");
}


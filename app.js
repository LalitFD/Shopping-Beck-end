import bodyParser from "body-parser";
import express from "express";
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import router from "./router/user.router.js";
import { Prouter } from "./router/post.router.js";
import Srouter from "./router/story.router.js";
import rrouter from "./router/reel.router.js";
import MRouter from "./router/message.router.js";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";
import { User } from "./models/User.js";
import { ensureDir } from "./middleware/uploadPost.js";
import { seedDatabase } from "./db/seed.js";
import { mountLocalDevBackend } from "./db/localStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",").map((s) => s.trim()) : [])
];

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(null, true);
        }
    },
    credentials: true
};

app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

ensureDir(path.join(__dirname, "public", "profile"));
ensureDir(path.join(__dirname, "public", "seed"));
ensureDir(path.join(__dirname, "uploads", "post"));
ensureDir(path.join(__dirname, "uploads", "story"));
ensureDir(path.join(__dirname, "uploads", "reel"));

app.use("/public", express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let dbMode = "unknown";

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", db: dbMode });
});

const io = new Server(httpServer, {
    cors: corsOptions
});

const onlineUsers = new Map();

io.on("connection", (socket) => {
    socket.on("register", (userId) => {
        onlineUsers.set(socket.id, userId);
        io.emit("online_users", Array.from(new Set(onlineUsers.values())));
    });

    socket.on("private_message", ({ senderId, receiverId, text }) => {
        io.emit("receive_private_message", {
            senderId,
            receiverId,
            text,
            createdAt: new Date()
        });
    });

    socket.on("disconnect", () => {
        onlineUsers.delete(socket.id);
        io.emit("online_users", Array.from(new Set(onlineUsers.values())));
    });
});

const PORT = Number(process.env.PORT) || 3000;

async function start() {
    const useLocal = process.env.USE_LOCAL_STORE === "true" || !process.env.URL;

    if (!useLocal) {
        try {
            await mongoose.connect(process.env.URL, { serverSelectionTimeoutMS: 2500 });
            dbMode = "mongo";
            console.log("Connected to MongoDB:", process.env.URL);

            app.get("/users", async (_req, res) => {
                try {
                    const users = await User.find({}, "username email name bio profile isVerified");
                    res.json(users);
                } catch (err) {
                    res.status(500).json({ error: err.message });
                }
            });
            app.use("/", router);
            app.use("/api", Prouter);
            app.use("/story", Srouter);
            app.use("/reel", rrouter);
            app.use("/Msg", MRouter);

            await seedDatabase(PORT);
        } catch (err) {
            console.warn("MongoDB unavailable, using local JSON dev store:", err.message);
            dbMode = "local-json";
            mountLocalDevBackend(app, PORT);
        }
    } else {
        dbMode = "local-json";
        mountLocalDevBackend(app, PORT);
    }

    httpServer.listen(PORT, () => {
        console.log(`Server + Socket.io started on http://localhost:${PORT} (db: ${dbMode})`);
    });
}

start().catch((err) => {
    console.error("Startup failed:", err);
    process.exit(1);
});

import { Story } from "../models/Story.js";
import { getUploadedFileUrl } from "../middleware/uploadPost.js";

export const getAllStories = async (_req, res) => {
    try {
        const stories = await Story.find({
            expiresAt: { $gt: new Date() }
        })
            .sort({ createdAt: -1 })
            .populate("author", "name username email profile");

        res.status(200).json(stories);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getStoryById = async (req, res) => {
    try {
        const story = await Story.findById(req.params.id).populate(
            "author",
            "name email username profile"
        );

        if (!story) {
            return res.status(404).json({ error: "Story not found" });
        }

        res.status(200).json(story);
    } catch (err) {
        console.error("Error:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createStory = async (req, res) => {
    try {
        const { type, duration } = req.body;

        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const fileUrl = getUploadedFileUrl(req, req.file, "/uploads/story");
        const fileType = req.file.mimetype.split("/")[0];

        const story = new Story({
            author: req.user._id,
            media: {
                type: type || fileType,
                duration: Number(duration) || 15,
                url: fileUrl
            },
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });

        const saved = await story.save();

        res.status(201).json({
            message: "Story created",
            story: saved
        });
    } catch (err) {
        console.error("Error:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteStory = async (req, res) => {
    try {
        const story = await Story.findById(req.params.id);
        if (!story) return res.status(404).json({ error: "Story not found" });

        if (story.author.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: "Not authorized to delete this story" });
        }

        await story.deleteOne();
        res.status(200).json({ message: "Story deleted" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getStoriesByUser = async (req, res) => {
    try {
        const stories = await Story.find({
            author: req.params.id,
            expiresAt: { $gt: new Date() }
        })
            .sort({ createdAt: 1 })
            .populate("author", "name username profile email");

        res.status(200).json(stories);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

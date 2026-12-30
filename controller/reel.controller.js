import { Reel } from "../models/Reel.js";
import { getUploadedFileUrl } from "../middleware/uploadPost.js";

export const getAllReels = async (_req, res) => {
    try {
        const reels = await Reel.find()
            .populate("createdBy", "name username email profile")
            .sort({ createdAt: -1 });

        res.status(200).json(reels);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getReelById = async (req, res) => {
    try {
        const reel = await Reel.findById(req.params.id).populate(
            "createdBy",
            "name username email profile"
        );

        if (!reel) {
            return res.status(404).json({ error: "Reel not found" });
        }
        res.status(200).json(reel);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createReel = async (req, res) => {
    try {
        const createdBy = req.user._id;
        const { description } = req.body;

        if (!description) {
            return res.status(400).json({ error: "Description is required" });
        }

        if (!req.file) {
            return res.status(400).json({ error: "Video file is required" });
        }

        const videoUrl = getUploadedFileUrl(req, req.file, "/uploads/reel");

        const newReel = new Reel({
            description: description.trim(),
            videoUrl,
            createdBy
        });

        const savedReel = await newReel.save();

        const populatedReel = await Reel.findById(savedReel._id).populate(
            "createdBy",
            "name email username profile"
        );

        res.status(201).json({
            success: true,
            message: "Reel created successfully",
            reel: populatedReel
        });
    } catch (err) {
        console.error("Error creating reel:", err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteReel = async (req, res) => {
    try {
        const reel = await Reel.findByIdAndDelete(req.params.id);

        if (!reel) {
            return res.status(404).json({ error: "Reel not found" });
        }

        res.status(200).json({ message: "Reel deleted successfully" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getReelsByUser = async (req, res) => {
    try {
        const reels = await Reel.find({ createdBy: req.params.userId })
            .populate("createdBy", "name username email profile")
            .sort({ createdAt: -1 });

        res.status(200).json(reels);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

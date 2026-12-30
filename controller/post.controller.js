import { Post } from "../models/Post.js";
import { getUploadedFileUrl } from "../middleware/uploadPost.js";

export const getAllPosts = async (_request, response) => {
    try {
        const posts = await Post.find()
            .sort({ createdAt: -1 })
            .populate("author", "name username profile isVerified")
            .populate("comments.user", "name username profile");

        return response.status(200).json({
            message: "All posts fetched successfully",
            posts
        });
    } catch (err) {
        console.error(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const getPost = async (request, response) => {
    try {
        const { id } = request.params;

        const post = await Post.findById(id)
            .populate("author", "name username profile isVerified")
            .populate("likes.user", "name username profile")
            .populate("comments.user", "name username profile");

        if (!post) {
            return response.status(404).json({ error: "Post not found" });
        }

        return response.status(200).json({ message: "Post fetched", post });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const createPost = async (req, res) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!req.file) {
            return res.status(400).json({ error: "Media file required" });
        }

        const fileType = req.file.mimetype.split("/")[0];
        const fileUrl = getUploadedFileUrl(req, req.file, "/uploads/post");

        const post = new Post({
            author: req.user._id,
            caption: req.body.caption || "",
            media: [{ type: fileType, url: fileUrl }],
            tags: req.body.tags ? JSON.parse(req.body.tags) : []
        });

        const saved = await post.save();
        const populated = await Post.findById(saved._id).populate(
            "author",
            "name username profile isVerified"
        );

        res.status(201).json({
            message: "Post created",
            post: populated
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
};

export const deletePost = async (request, response) => {
    try {
        const { id } = request.params;
        const userId = request.user._id;

        const post = await Post.findOneAndDelete({ _id: id, author: userId });

        if (!post) {
            return response.status(404).json({ error: "Post not found or unauthorized" });
        }

        return response.status(200).json({ message: "Post deleted" });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const getLoggedInUserPosts = async (req, res) => {
    try {
        const userId = req.user._id;

        const posts = await Post.find({ author: userId })
            .populate("author", "name username profile isVerified")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Logged-in user's posts fetched successfully",
            posts
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

export const toggleLike = async (request, response) => {
    try {
        const { id } = request.params;
        const userId = request.user._id.toString();

        const post = await Post.findById(id);
        if (!post) {
            return response.status(404).json({ error: "Post not found" });
        }

        const isLiked = post.likes.some(
            (like) => (like.user?._id || like.user)?.toString() === userId
        );

        if (isLiked) {
            post.likes = post.likes.filter(
                (like) => (like.user?._id || like.user)?.toString() !== userId
            );
        } else {
            post.likes.push({ user: userId });
        }

        await post.save();

        return response.status(200).json({
            message: isLiked ? "Post unliked" : "Post liked",
            isLiked: !isLiked,
            likesCount: post.likes.length
        });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const addComment = async (request, response) => {
    try {
        const { id } = request.params;
        const { text } = request.body;
        const userId = request.user._id;

        if (!text?.trim()) {
            return response.status(400).json({ error: "Comment text is required" });
        }

        const post = await Post.findById(id);
        if (!post) {
            return response.status(404).json({ error: "Post not found" });
        }

        post.comments.push({ user: userId, text: text.trim() });
        await post.save();

        const updated = await Post.findById(id).populate(
            "comments.user",
            "name username profile"
        );
        const addedComment = updated.comments[updated.comments.length - 1];

        return response.status(201).json({
            message: "Comment added",
            comment: addedComment,
            comments: updated.comments
        });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const getPostComments = async (req, res) => {
    try {
        const { id } = req.params;

        const post = await Post.findById(id).populate(
            "comments.user",
            "name username profile"
        );

        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }

        return res.status(200).json({
            message: "All comments fetched successfully",
            comments: post.comments
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

export const getPostLikes = async (req, res) => {
    try {
        const { id } = req.params;

        const post = await Post.findById(id).populate(
            "likes.user",
            "name username profile"
        );

        if (!post) {
            return res.status(404).json({ error: "Post not found" });
        }

        return res.status(200).json({
            message: "All likes fetched successfully",
            likes: post.likes
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

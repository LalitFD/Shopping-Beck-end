import { User } from "../models/User.js";
import dotenv from "dotenv";
dotenv.config();
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";

const getSecret = () => process.env.secure_key || "local_dev_social_jwt_secret";
const isProd = () => process.env.NODE_ENV === "production";
const hasMailConfig = () => Boolean(process.env.mail_id && process.env.mail_password);

export const generateToken = (user) => {
    const payload = {
        _id: user._id,
        email: user.email,
        name: user.name,
        username: user.username
    };

    return jwt.sign(payload, getSecret(), { expiresIn: "7d" });
};

export const login = async (request, response) => {
    try {
        const { email, password } = request.body;

        if (!email || !password) {
            return response.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
        if (!user) {
            return response.status(400).json({ message: "Invalid email or password" });
        }

        const isValidPassword = bcrypt.compareSync(password, user.password);
        if (!isValidPassword) {
            return response.status(400).json({ message: "Invalid email or password" });
        }

        // In local dev without SMTP configured, ensure accounts aren't stuck unverified
        if (!user.isVerified && !hasMailConfig()) {
            user.isVerified = true;
            await user.save();
        }

        const safeUser = user.toObject();
        delete safeUser.password;

        const token = generateToken(safeUser);

        response.cookie("token", token, {
            httpOnly: true,
            secure: isProd(),
            sameSite: isProd() ? "None" : "Lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return response.status(200).json({ message: "Login success", token, user: safeUser });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ message: "Internal server error" });
    }
};

export const ProfileUpload = async (request, response) => {
    try {
        if (!request.file) {
            return response.status(400).json({ error: "No image file provided" });
        }

        const user = await User.findById(request.user._id);
        if (!user) {
            return response.status(404).json({ error: "User not found" });
        }

        if (!user.profile) user.profile = {};
        user.profile.imageName = request.file.filename;
        await user.save();

        const safeUser = user.toObject();
        delete safeUser.password;

        return response.status(200).json({
            message: "Profile updated successfully",
            imageName: request.file.filename,
            user: safeUser
        });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const logOut = async (_request, response) => {
    try {
        response.clearCookie("token");
        return response.status(200).json({ message: "Logout success" });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const sendEmail = (name, email, token) => {
    if (!hasMailConfig()) {
        console.log(`[dev] Skipping SMTP email for ${email} (no mail credentials configured).`);
        return Promise.resolve();
    }

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.mail_id,
            pass: process.env.mail_password
        }
    });

    const baseUrl = isProd()
        ? (process.env.BACKEND_URL || "https://shopping-beck-end.onrender.com")
        : `http://localhost:${process.env.PORT || 3000}`;

    const verifyUrl = `${baseUrl}/verification?token=${token}&email=${encodeURIComponent(email)}`;

    const mailOptions = {
        from: process.env.mail_id,
        to: email,
        subject: "Verify Your Social Account",
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #f9f9f9;">
          <h2 style="color: #333;">Hello, ${name}</h2>
          <p style="font-size: 16px; color: #555;">
            Thank you for registering with Social! Click the button below to verify your account:
          </p>
          <a href="${verifyUrl}" style="display: inline-block; padding: 12px 24px; background-color: #22c55e; color: #000; font-size: 16px; border-radius: 6px; text-decoration: none; margin-top: 20px; font-weight: bold;">
            Verify Your Account
          </a>
        </div>`
    };

    return transporter.sendMail(mailOptions).catch((error) => {
        console.log("Email send error:", error.message);
    });
};

export const userVerified = async (request, response) => {
    try {
        let { email, token } = request.method === "GET" ? request.query : request.body;
        email = email ? email.trim().replace(/\/$/, "") : null;

        if (!email || !token) {
            return response.status(400).json({ error: "Email and token are required" });
        }

        const user = await User.findOne({ email, verificationToken: token });
        if (!user) {
            if (request.method === "GET") {
                return response.status(400).send(
                    `<div style="text-align:center;padding:50px;font-family:Arial,sans-serif;"><h2 style="color:red;">Invalid or Expired Verification Link</h2></div>`
                );
            }
            return response.status(400).json({ error: "Invalid or expired verification token" });
        }

        if (user.isVerified) {
            if (request.method === "GET") {
                return response.status(200).send(
                    `<div style="text-align:center;padding:50px;font-family:Arial,sans-serif;"><h2>Account Already Verified</h2></div>`
                );
            }
            return response.status(200).json({ message: "Account already verified" });
        }

        await User.updateOne(
            { email, verificationToken: token },
            { $set: { isVerified: true }, $unset: { verificationToken: 1 } }
        );

        if (request.method === "GET") {
            return response.status(200).send(
                `<div style="text-align:center;padding:50px;font-family:Arial,sans-serif;"><h2 style="color:green;">Account Verified Successfully!</h2><p>You can now login to your account.</p></div>`
            );
        }
        return response.status(200).json({ message: "User verified successfully", success: true });
    } catch (err) {
        console.error("Verification error:", err);
        return response.status(500).json({ error: "Internal server error" });
    }
};

export const userProfile = async (request, response) => {
    try {
        const id = request.user?._id;
        if (!id) {
            return response.status(401).json({ message: "User Not Logged in!" });
        }

        const profile = await User.findById(id).select("-password").lean();
        if (!profile) {
            return response.status(404).json({ message: "User Not Found!" });
        }

        return response.status(200).json({ message: "Profile Found!", userProfile: profile });
    } catch (err) {
        console.error("Error in Finding User Profile:", err);
        return response.status(500).json({ error: "Internal Server Error" });
    }
};

export const profileUpdate = async (request, response) => {
    try {
        const id = request.user?._id;
        const { name, username, bio } = request.body;

        if (!id) {
            return response.status(401).json({ message: "User Not Logged in!" });
        }

        const updatedUser = await User.findByIdAndUpdate(
            id,
            { name, username, bio },
            { new: true }
        ).select("-password");

        if (!updatedUser) {
            return response.status(404).json({ message: "User Not Found!" });
        }

        return response.status(200).json({
            message: "Profile Updated Successfully!",
            updatedUser,
            user: updatedUser
        });
    } catch (err) {
        console.error("Error in Updating User Profile:", err);
        return response.status(500).json({ error: "Internal Server Error" });
    }
};

export const register = async (request, response) => {
    try {
        let { name, email, password, username } = request.body;

        if (!name || !email || !password || !username) {
            return response.status(400).json({ message: "All fields are required" });
        }

        email = email.trim().toLowerCase();
        username = username.trim();

        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return response.status(400).json({
                message: "User with this email or username already exists"
            });
        }

        const saltKey = bcrypt.genSaltSync(12);
        const hashedPassword = bcrypt.hashSync(password, saltKey);

        const verificationToken =
            Math.random().toString(36).substring(2, 15) +
            Math.random().toString(36).substring(2, 15);

        const autoVerify = !hasMailConfig();

        const newUser = await User.create({
            name: name.trim(),
            email,
            password: hashedPassword,
            username,
            isVerified: autoVerify,
            verificationToken: autoVerify ? undefined : verificationToken
        });

        if (!autoVerify) {
            await sendEmail(name, email, verificationToken);
        }

        return response.status(201).json({
            message: autoVerify
                ? "Account created! You can log in now."
                : "User created. Check your email for verification.",
            user: {
                _id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                username: newUser.username,
                isVerified: newUser.isVerified
            }
        });
    } catch (err) {
        console.log(err);
        return response.status(500).json({ message: "Internal server error" });
    }
};

export const searchUsers = async (req, res) => {
    try {
        const query = (req.query.query || "").trim();
        const currentUserId = req.user._id;

        const filter = { _id: { $ne: currentUserId } };
        if (query) {
            filter.$or = [
                { name: { $regex: query, $options: "i" } },
                { username: { $regex: query, $options: "i" } },
                { bio: { $regex: query, $options: "i" } }
            ];
        }

        const [users, currentUser] = await Promise.all([
            User.find(filter).select("name username bio profile followers following isVerified"),
            User.findById(currentUserId).select("following")
        ]);

        const followingIds = new Set((currentUser?.following || []).map((id) => id.toString()));

        const enriched = users.map((u) => ({
            _id: u._id,
            name: u.name,
            username: u.username,
            bio: u.bio || "",
            profile: u.profile || {},
            followersCount: u.followers?.length || 0,
            isVerified: Boolean(u.isVerified),
            isFollowed: followingIds.has(u._id.toString())
        }));

        return res.status(200).json({ users: enriched });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Internal server error" });
    }
};

export const followUnfollow = async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const targetUserId = req.params.id;

        if (currentUserId.toString() === targetUserId.toString()) {
            return res.status(400).json({ message: "You can't follow yourself" });
        }

        const currentUser = await User.findById(currentUserId);
        const targetUser = await User.findById(targetUserId);

        if (!currentUser || !targetUser) {
            return res.status(404).json({ message: "User not found" });
        }

        const isFollowing = currentUser.following.some(
            (id) => id.toString() === targetUserId.toString()
        );

        if (isFollowing) {
            currentUser.following.pull(targetUserId);
            targetUser.followers.pull(currentUserId);
            await currentUser.save();
            await targetUser.save();
            return res.json({ message: "Unfollowed successfully", isFollowed: false });
        } else {
            currentUser.following.push(targetUserId);
            targetUser.followers.push(currentUserId);
            await currentUser.save();
            await targetUser.save();
            return res.json({ message: "Followed successfully", isFollowed: true });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getFollowersAndFollowing = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate("followers", "name username bio profile isVerified")
            .populate("following", "name username bio profile isVerified");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({
            followers: user.followers,
            following: user.following
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const discoverUsers = searchUsers;

import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Post } from "../models/Post.js";
import { Story } from "../models/Story.js";
import { Message } from "../models/Message.js";

export async function seedDatabase(port = 3000) {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
        return;
    }

    const baseUrl = `http://localhost:${port}`;
    const passwordHash = bcrypt.hashSync("demo1234", 10);

    const [alex, maya, rohan, sofia, liam] = await User.create([
        {
            name: "Alex Rivera",
            email: "demo@social.app",
            username: "alexrivera",
            password: passwordHash,
            bio: "Product designer & weekend photographer. Capturing light, cities, and quiet mornings.",
            isVerified: true
        },
        {
            name: "Maya Chen",
            email: "maya@social.app",
            username: "maya.chen",
            password: passwordHash,
            bio: "Coffee roaster & visual storyteller. Always chasing warm window light.",
            isVerified: true
        },
        {
            name: "Rohan Kapoor",
            email: "rohan@social.app",
            username: "rohan.k",
            password: passwordHash,
            bio: "Alpine hiker, film shooter, and outdoor filmmaker based in Mumbai.",
            isVerified: true
        },
        {
            name: "Sofia Martinez",
            email: "sofia@social.app",
            username: "sofia.m",
            password: passwordHash,
            bio: "Creative coder building expressive interfaces & ambient night workspaces.",
            isVerified: true
        },
        {
            name: "Liam Brooks",
            email: "liam@social.app",
            username: "liam.dev",
            password: passwordHash,
            bio: "Full-stack engineer, vinyl collector, and late-night espresso enthusiast.",
            isVerified: true
        }
    ]);

    // Relationships
    alex.following = [maya._id, rohan._id];
    alex.followers = [maya._id, sofia._id, liam._id];
    maya.following = [alex._id, sofia._id];
    maya.followers = [alex._id, rohan._id];
    rohan.following = [maya._id];
    rohan.followers = [alex._id];
    sofia.following = [alex._id];
    sofia.followers = [maya._id];
    liam.following = [alex._id];
    liam.followers = [];

    await Promise.all([alex.save(), maya.save(), rohan.save(), sofia.save(), liam.save()]);

    const now = Date.now();

    await Post.create([
        {
            author: alex._id,
            caption: "Golden hour from the rooftop before the city lights took over. Best 15 minutes of the week.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-city.png` }],
            likes: [{ user: maya._id }, { user: rohan._id }, { user: sofia._id }],
            comments: [
                { user: maya._id, text: "The color grading on this shot is unreal." },
                { user: rohan._id, text: "Need to shoot from this spot next weekend!" }
            ],
            tags: ["cityscape", "goldenhour", "photography"],
            createdAt: new Date(now - 1000 * 60 * 35)
        },
        {
            author: maya._id,
            caption: "Slow Sunday pour-over, blank sketchbook, and zero calendar notifications.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-coffee.png` }],
            likes: [{ user: alex._id }, { user: sofia._id }, { user: liam._id }],
            comments: [
                { user: alex._id, text: "My ideal morning right here." }
            ],
            tags: ["coffee", "minimalism", "mornings"],
            createdAt: new Date(now - 1000 * 60 * 140)
        },
        {
            author: rohan._id,
            caption: "First light cutting through the mist at 3,200m. Worth every cold step up the ridge.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-nature.png` }],
            likes: [{ user: alex._id }, { user: maya._id }, { user: liam._id }],
            comments: [
                { user: liam._id, text: "Looks straight out of a cinema reel." },
                { user: sofia._id, text: "Saving this as my desktop wallpaper!" }
            ],
            tags: ["nature", "hiking", "sunrise"],
            createdAt: new Date(now - 1000 * 60 * 320)
        },
        {
            author: sofia._id,
            caption: "Late-night desk reset. New ambient lighting and fresh dark-mode prototypes in progress.",
            media: [{ type: "image", url: `${baseUrl}/public/seed/post-studio.png` }],
            likes: [{ user: alex._id }, { user: maya._id }],
            comments: [
                { user: alex._id, text: "That emerald glow ties the whole desk together." }
            ],
            tags: ["workspace", "design", "setup"],
            createdAt: new Date(now - 1000 * 60 * 580)
        }
    ]);

    const expiresAt = new Date(now + 24 * 60 * 60 * 1000);
    await Story.create([
        {
            author: alex._id,
            media: { type: "image", url: `${baseUrl}/public/seed/post-city.png`, duration: 10 },
            expiresAt
        },
        {
            author: maya._id,
            media: { type: "image", url: `${baseUrl}/public/seed/post-coffee.png`, duration: 10 },
            expiresAt
        },
        {
            author: rohan._id,
            media: { type: "image", url: `${baseUrl}/public/seed/post-nature.png`, duration: 10 },
            expiresAt
        },
        {
            author: sofia._id,
            media: { type: "image", url: `${baseUrl}/public/seed/post-studio.png`, duration: 10 },
            expiresAt
        }
    ]);

    await Message.create([
        {
            senderId: maya._id,
            receiverId: alex._id,
            text: "Hey Alex! Loved the rooftop photo from tonight.",
            createdAt: new Date(now - 1000 * 60 * 28)
        },
        {
            senderId: alex._id,
            receiverId: maya._id,
            text: "Thanks Maya! Grabbing coffee at that spot on Friday?",
            createdAt: new Date(now - 1000 * 60 * 24)
        },
        {
            senderId: maya._id,
            receiverId: alex._id,
            text: "100% yes — let's aim for 9am for the good light.",
            createdAt: new Date(now - 1000 * 60 * 20)
        },
        {
            senderId: rohan._id,
            receiverId: alex._id,
            text: "Sending you the raw mountain frames later today!",
            createdAt: new Date(now - 1000 * 60 * 90)
        }
    ]);

    console.log("Seeded demo data (demo login: demo@social.app / demo1234)");
}


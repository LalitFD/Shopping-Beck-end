import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";

const getSecret = () => process.env.secure_key || "local_dev_social_jwt_secret";

export const auth = async (request, response, next) => {
    try {
        let token = request.cookies?.token;

        if (!token && request.headers.authorization?.startsWith("Bearer ")) {
            token = request.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return response.status(401).json({ message: "Unauthorized user. No token provided." });
        }
        const decode = jwt.verify(token, getSecret());
        request.user = decode;
        next();
    } catch (err) {
        console.log("JWT Verification Error:", err.message);
        return response.status(401).json({ error: "Unauthorized user | Invalid token" });
    }
};

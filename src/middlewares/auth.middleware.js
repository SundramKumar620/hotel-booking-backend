import jwt from "jsonwebtoken";
import prisma from "../prisma.js";
import { failure } from "../utils/response.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export async function auth(req, res, next) {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader) {
            return failure(res, "UNAUTHORIZED", 401);
        }
        const parts = authHeader.split(" ")

        if (parts.length !== 2 || parts[0] !== "Bearer") {
            return failure(res, "UNAUTHORIZED", 401);
        }

        const token = parts[1];

        const payload = jwt.verify(token, JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: { id: payload.userId }
        })

        if (!user) {
            return failure(res, "UNAUTHORIZED", 401);
        }

        req.user = user;

        next();
    } catch (error) {

        return failure(res, "UNAUTHORIZED", 401);

    }

}


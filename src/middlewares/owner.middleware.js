// src/middlewares/owner.middleware.js
import { failure } from "../utils/response.js";

export async function requireOwner(req, res, next) {

    if (!req.user) {
        return failure(res, "UNAUTHORIZED", 401);
    }

    if (req.user.role !== "owner") {
        return failure(res, "FORBIDDEN", 403);
    }

    next();
}

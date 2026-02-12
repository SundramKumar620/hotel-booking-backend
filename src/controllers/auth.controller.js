import prisma from "../prisma.js";
import { success, failure } from "../utils/response.js";
import z from "zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "development_secret";
const saltRounds = 10;


export const signupSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(["customer", "owner"]).optional().default("customer"),
    phone: z.string().min(10).optional()
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
})

function sanitizeUser(user) {
    const { password, ...rest } = user;
    return rest;
}

export async function signup(req, res) {
    try {
        const parsed = signupSchema.parse(req.body);

        const hashed = await bcrypt.hash(parsed.password, saltRounds);

        const user = await prisma.user.create({
            data: {
                name: parsed.name,
                email: parsed.email.toLowerCase(),
                password: hashed,
                role: parsed.role,
                phone: parsed.phone || null
            }
        });

        const userSafe = sanitizeUser(user);

        return success(res, { user: userSafe });
    } catch (err) {

        if (err instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        if (err?.code === "P2002") {

            const target = (err.meta && err.meta.target) || [];

            if (target.includes("email")) {
                return failure(res, "EMAIL_ALREADY_EXISTS", 409);
            }

            return failure(res, "ALREADY_EXISTS", 409);
        }

        console.error("Signup error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

export async function login(req, res) {

    try {
        const parsed = loginSchema.parse(req.body)

        const user = await prisma.user.findUnique({
            where: { email: parsed.email.toLowerCase() }
        })

        if (!user) return failure(res, "INVALID_CREDENTIALS", 401);

        const isMathch = await bcrypt.compare(parsed.password, user.password)
        if (!isMathch) return failure(res, "INVALID_CREDENTIALS", 401);

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" })

        const userSafe = sanitizeUser(user)

        return success(res, { token, user: userSafe })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        console.error("Login error:", error);
        return failure(res, "INTERNAL_ERROR", 500);
    }

}
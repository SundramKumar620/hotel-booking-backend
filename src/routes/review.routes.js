import express from "express";
import { auth } from "../middlewares/auth.middleware.js";
import { createReview } from "../controllers/review.controller.js";

const router = express.Router();

router.post("/", auth, createReview);

export default router;

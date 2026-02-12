import express from "express";
import { auth } from "../middlewares/auth.middleware.js";
import { createBooking, cancelBooking } from "../controllers/booking.controller.js";

const router = express.Router();

router.post("/", auth, createBooking);

router.put("/:bookingId/cancel", auth, cancelBooking)

export default router;

import express from "express";
import { auth } from "../middlewares/auth.middleware.js";
import { createBooking, cancelBooking, getMyBookings } from "../controllers/booking.controller.js";

const router = express.Router();

router.post("/", auth, createBooking);

router.get("/", auth, getMyBookings)

router.put("/:bookingId/cancel", auth, cancelBooking)

export default router;

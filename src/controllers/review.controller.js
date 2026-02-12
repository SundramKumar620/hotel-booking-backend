import prisma from "../prisma.js";
import { z } from "zod";
import { success, failure } from "../utils/response.js";

const reviewSchema = z.object({
    bookingId: z.string(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().optional()
});

export async function createReview(req, res) {
    try {
        const parsed = reviewSchema.parsed(req.body)

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId }
        })

        if (!booking) {
            return failure(res, "BOOKING_NOT_FOUND", 404);
        }

        if (booking.userId !== req.user.id) {
            return failure(res, "FORBIDDEN", 403);
        }

        if (booking.status !== "confirmed") {
            return failure(res, "INVALID_BOOKING_STATUS", 400);
        }

        const now = new Date();
        if (new Date(booking.checkOutDate) > now) {
            return failure(res, "STAY_NOT_COMPLETED", 400);
        }

        const result = await prisma.$transaction(async (tx) => {

            const existingReview = await tx.review.findUnique({
                where: { bookingId: parsed.bookingId }
            });

            if (existingReview) {
                throw new Error("ALREADY_REVIEWED");
            }

            const review = await tx.review.create({
                data: {
                    userId: req.user.id,
                    bookingId: parsed.bookingId,
                    hotelId: booking.hotelId,
                    rating: parsed.rating,
                    comment: parsed.comment || null
                }
            });

            const hotel = await tx.hotel.findUnique({
                where: { id: booking.hotelId }
            });

            const newTotalReviews = hotel.totalReviews + 1;

            const newRating = ((hotel.rating * hotel.totalReviews) + parsed.rating) / newTotalReviews;

            await tx.hotel.update({
                where: { id: booking.hotelId },
                data: {
                    rating: newRating,
                    totalReviews: newTotalReviews
                }
            });

            return review;
        });

        return success(res, result);

    } catch (err) {

        if (err instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        if (err.message === "ALREADY_REVIEWED") {
            return failure(res, "ALREADY_REVIEWED", 409);
        }

        console.error("Review error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}
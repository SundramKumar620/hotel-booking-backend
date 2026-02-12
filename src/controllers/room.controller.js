import prisma from "../prisma.js";
import { z } from "zod";
import { success, failure } from "../utils/response.js";

const roomSchema = z.object({
    roomNumber: z.string().min(1),
    roomType: z.string().min(2),
    pricePerNight: z.number().positive(),
    maxOccupancy: z.number().int().positive()
});

export async function createRoom(req, res) {
    try {
        const parsed = roomSchema.parse(req.body);

        const { hotelId } = req.params;

        const hotel = await prisma.hotel.findUnique({
            where: { id: hotelId }
        });

        if (!hotel) {
            return failure(res, "HOTEL_NOT_FOUND", 404);
        }

        if (hotel.ownerId !== req.user.id) {
            return failure(res, "FORBIDDEN", 403);
        }

        const room = await prisma.room.create({
            data: {
                roomNumber: parsed.roomNumber,
                roomType: parsed.roomType,
                pricePerNight: parsed.pricePerNight,
                maxOccupancy: parsed.maxOccupancy,
                hotelId
            }
        });

        return success(res, room);

    } catch (err) {
        if (err instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        if (err.code === "P2002") {
            return failure(res, "ROOM_ALREADY_EXISTS", 409);
        }

        console.error("Create room error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

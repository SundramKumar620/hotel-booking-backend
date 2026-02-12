import prisma from "../prisma.js";
import { z } from "zod";
import { success, failure } from "../utils/response.js";

const bookingSchema = z.object({
    roomId: z.string(),
    checkInDate: z.string(),
    checkOutDate: z.string(),
    guests: z.number().int().positive()
});

export async function createBooking(req, res) {
    try {
        const parsed = bookingSchema.parse(req.body);

        const checkIn = new Date(parsed.checkInDate);
        const checkOut = new Date(parsed.checkOutDate);

        if (checkIn >= checkOut) {
            return failure(res, "INVALID_DATES", 400);
        }

        if (checkIn <= new Date()) {
            return failure(res, "CHECKIN_MUST_BE_FUTURE", 400);
        }

        const room = await prisma.room.findUnique({
            where: { id: parsed.roomId },
            include: { hotel: true }
        });

        if (!room) {
            return failure(res, "ROOM_NOT_FOUND", 404);
        }

        if (room.hotel.ownerId === req.user.id) {
            return failure(res, "CANNOT_BOOK_OWN_HOTEL", 403);
        }

        if (parsed.guests > room.capacity) {
            return failure(res, "EXCEEDS_ROOM_CAPACITY", 400);
        }

        const overlapping = await prisma.booking.findFirst({
            where: {
                roomId: parsed.roomId,
                status: "confirmed",
                checkInDate: { lt: checkOut },
                checkOutDate: { gt: checkIn }
            }
        });

        if (overlapping) {
            return failure(res, "ROOM_NOT_AVAILABLE", 409);
        }

        const nights = Math.ceil(
            (checkOut - checkIn) / (1000 * 60 * 60 * 24)
        );

        const totalPrice = nights * room.pricePerNight;

        const booking = await prisma.booking.create({
            data: {
                userId: req.user.id,
                roomId: parsed.roomId,
                hotelId: room.hotelId,
                checkInDate: checkIn,
                checkOutDate: checkOut,
                guests: parsed.guests,
                totalPrice,
                status: "confirmed"
            }
        });

        return success(res, booking);

    } catch (err) {
        if (err instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        console.error("Booking error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

export async function cancelBooking(req, res) {
    try {
        const { bookingId } = req.params;

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId }
        });

        if (!booking) {
            return failure(res, "BOOKING_NOT_FOUND", 404);
        }

        if (booking.userId !== req.user.id) {
            return failure(res, "FORBIDDEN", 403);
        }

        if (booking.status === "cancelled") {
            return failure(res, "BOOKING_ALREADY_CANCELLED", 400);
        }

        const now = new Date();
        const checkIn = new Date(booking.checkInDate);

        const hoursUntilCheckIn =
            (checkIn - now) / (1000 * 60 * 60);

        if (hoursUntilCheckIn < 24) {
            return failure(res, "CANNOT_CANCEL_WITHIN_24H", 400);
        }

        const updated = await prisma.booking.update({
            where: { id: bookingId },
            data: {
                status: "cancelled",
                cancelledAt: new Date()
            }
        });

        return success(res, updated);

    } catch (err) {
        console.error("Cancel booking error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

export async function getAllBooking(req, res) {
  try {
    const userId = req.user.id;

    const {
      status,
      from,
      to,
      page = "1",
      limit = "10"
    } = req.query;

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 50);
    const skip = (pageNum - 1) * limitNum;

    const where = {
      userId
    };

    if (status) {
      where.status = status;
    }

    if (from || to) {
      where.checkInDate = {};

      if (from) {
        const fromDate = new Date(from);
        if (!isNaN(fromDate)) {
          where.checkInDate.gte = fromDate;
        }
      }

      if (to) {
        const toDate = new Date(to);
        if (!isNaN(toDate)) {
          where.checkInDate.lte = toDate;
        }
      }
    }

    const [total, bookings] = await prisma.$transaction([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          checkInDate: "desc"
        },
        include: {
          room: {
            select: {
              id: true,
              roomNumber: true,
              roomType: true,
              pricePerNight: true
            }
          },
          hotel: {
            select: {
              id: true,
              name: true,
              city: true,
              country: true
            }
          }
        }
      })
    ]);

    return success(res, {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
      bookings
    });

  } catch (error) {
    console.error("Get all bookings error:", error);
    return failure(res, "INTERNAL_ERROR", 500);
  }
}


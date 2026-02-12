import prisma from "../prisma.js";
import { success, failure } from "../utils/response.js";
import z from "zod";

const hotelSchema = z.object({
    name: z.string().min(2),
    city: z.string().min(2),
    country: z.string().min(2),
    description: z.string().optional()
})

export async function createHotel(req, res) {
    try {
        const parsed = hotelSchema.parse(req.body);

        const hotel = await prisma.hotel.create({
            data: {
                name: parsed.name,
                city: parsed.city,
                country: parsed.country,
                description: parsed.description || null,
                ownerId: req.user.id
            }
        });

        return success(res, hotel);
    } catch (err) {
        if (err instanceof z.ZodError) {
            return failure(res, "INVALID_REQUEST", 400);
        }

        console.error("Create hotel error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

export async function listHotels(req, res) {
    try {
        const { city, country } = req.query;

        const filters = {};

        if (city) {
            filters.city = city;
        }

        if (country) {
            filters.country = country;
        }

        const hotels = await prisma.hotel.findMany({
            where: filters,
            include: {
                rooms: true
            }
        });

        const hotelsWithPricing = hotels.map(hotel => {
            let minPricePerNight = null;

            if (hotel.rooms.length > 0) {
                minPricePerNight = Math.min(
                    ...hotel.rooms.map(r => r.pricePerNight)
                );
            }

            return {
                ...hotel,
                minPricePerNight
            };
        });

        return success(res, hotelsWithPricing);

    } catch (err) {
        console.error("List hotels error:", err);
        return failure(res, "INTERNAL_ERROR", 500);
    }
}

export async function getHotelById(req, res) {
  try {
    const { hotelId } = req.params;

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        rooms: true
      }
    });

    if (!hotel) {
      return failure(res, "HOTEL_NOT_FOUND", 404);
    }

    let minPricePerNight = null;

    if (hotel.rooms.length > 0) {
      minPricePerNight = Math.min(
        ...hotel.rooms.map(r => r.pricePerNight)
      );
    }

    return success(res, {
      ...hotel,
      minPricePerNight
    });

  } catch (err) {
    console.error("Get hotel error:", err);
    return failure(res, "INTERNAL_ERROR", 500);
  }
}

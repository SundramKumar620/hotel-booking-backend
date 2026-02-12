import express from "express"
import { auth } from "../middlewares/auth.middleware.js"
import { requireOwner } from "../middlewares/owner.middleware.js";
import { createHotel, listHotels , getHotelById} from "../controllers/hotel.controller.js";

const router = express.Router()

router.post("/", auth, requireOwner, createHotel)
router.get("/", listHotels)
router.get("/:hotelId", getHotelById)

export default router
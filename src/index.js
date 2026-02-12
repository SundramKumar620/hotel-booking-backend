import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import hotelsRoutes from "./routes/hotels.routes.js";
import roomRoutes from "./routes/room.routes.js";
import bookingRoutes from "./routes/booking.routes.js"
import reviewRouter from "./routes/review.routes.js"


dotenv.config();

const port = process.env.PORT || 3000;

const app = express();

app.use(cors())
app.use(express.json())

app.get("/health", (req, res) => {
    res.json({ success: true, data: "API running", erro: null })
})

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/hotels/:hotelId/rooms", roomRoutes)
app.use("/api/v1/hotels", hotelsRoutes)
app.use("/api/v1/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);


app.listen(port, () => {
    console.log(`Server running on port ${port}`)
})
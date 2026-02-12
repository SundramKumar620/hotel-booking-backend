import express from "express"
import { auth } from "../middlewares/auth.middleware.js"
import { requireOwner } from "../middlewares/owner.middleware.js";
import { createRoom } from "../Controllers/room.controller.js";

const router = express.Router({ mergeParams: true })

router.post("/", auth, requireOwner, createRoom);

export default router;
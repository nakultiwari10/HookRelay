
import express from "express";

import {authMiddleware} from "../middleware/auth.middleware.js";

import {
    replayDelivery
} from "../../controllers/delivery.controller.js";

const router = express.Router();

router.post(
    "/:deliveryId/replay",
    authMiddleware,
    replayDelivery
);

export default router;

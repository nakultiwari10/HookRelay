
import express from "express";

import {
  createEvent,
  getEvents
} from "../../controllers/event.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, createEvent);

router.get(
  "/organization/:organizationId",
  authMiddleware,
  getEvents
);

export default router;

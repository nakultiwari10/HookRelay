
import express from "express";

import {
  createWebhook,
  getWebhooks
} from "../../controllers/webhook.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, createWebhook);

router.get(
  "/organization/:organizationId",
  authMiddleware,
  getWebhooks
);

export default router;

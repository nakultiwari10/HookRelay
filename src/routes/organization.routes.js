
import express from "express";

import {
  createOrganization,
  getOrganizations
} from "../../controllers/organization.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, createOrganization);

router.get("/", authMiddleware, getOrganizations);

export default router;

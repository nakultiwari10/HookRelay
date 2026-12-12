import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import healthRoutes from "./routes/health.routes.js";
import userRoutes from "./routes/user.routes.js";
import { notFound } from "./middleware/notfound.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import organizationRoutes from "./routes/organization.routes.js";
import webhookRoutes from "./routes/webhook.routes.js";
import eventRoutes from "./routes/event.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
const app = express();

// Security headers
app.use(helmet());

// Allow frontend requests
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

// Parse incoming JSON
app.use(express.json({ limit: "1mb" }));

// Log incoming requests
app.use(morgan("dev"));

// Health API
app.use("/api/health", healthRoutes);
app.use("/api/users",userRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/organizations", organizationRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/deliveries", deliveryRoutes);
// Handle unknown routes
app.use(notFound);

// Handle errors
app.use(errorHandler);

export default app;
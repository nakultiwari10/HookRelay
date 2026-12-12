
import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "./src/config/db.js";

const app = express();
const PORT = 5001;

const SECRET = process.env.WEBHOOK_SECRET;

// Store processed idempotency keys
const processedEventSchema = new mongoose.Schema(
    {
        idempotencyKey: {
            type: String,
            required: true,
            unique: true
        }
    },
    { timestamps: true }
);

const ProcessedEvent = mongoose.model(
    "ProcessedEvent",
    processedEventSchema
);

app.post(
    "/webhook",
    express.raw({ type: "application/json" }),
    async (req, res) => {
        try {
            console.log("\n----------------------------");
            console.log("Webhook request received");

            // 1. Verify HMAC
            const receivedSignature =
                req.headers["x-hookrelay-signature"];

            if (!SECRET || !receivedSignature) {
                return res.status(401).json({
                    message: "Missing secret or signature"
                });
            }

            const expectedSignature =
                "sha256=" +
                crypto
                    .createHmac("sha256", SECRET)
                    .update(req.body)
                    .digest("hex");

            const received = Buffer.from(receivedSignature);
            const expected = Buffer.from(expectedSignature);

            if (
                received.length !== expected.length ||
                !crypto.timingSafeEqual(received, expected)
            ) {
                console.log("HMAC verification: FAILED");

                return res.status(401).json({
                    message: "Invalid signature"
                });
            }

            console.log("HMAC verification: PASSED");

            // 2. Get idempotency key
            const key = req.headers["idempotency-key"];

            if (!key) {
                return res.status(400).json({
                    message: "Missing idempotency key"
                });
            }

            console.log("Idempotency Key:", key);

            // 3. Atomically claim this key
            try {
                await ProcessedEvent.create({
                    idempotencyKey: key
                });
            } catch (error) {
                if (error.code === 11000) {
                    console.log("Duplicate event detected!");

                    return res.status(200).json({
                        success: true,
                        duplicate: true,
                        message: "Event already processed"
                    });
                }

                throw error;
            }

            // 4. Process the business operation
            console.log("Processing business operation...");
            console.log("Event processed successfully!");

            // 5. Simulate lost response after processing
            return res.status(500).json({
                message: "Simulating lost response after processing"
            });

        } catch (error) {
            console.error("Receiver error:", error.message);

            return res.status(500).json({
                message: "Internal receiver error"
            });
        }
    }
);

// Connect MongoDB before accepting requests
await connectDB();
await ProcessedEvent.init();

app.listen(PORT, () => {
    console.log(`Test receiver running on http://localhost:${PORT}`);
});

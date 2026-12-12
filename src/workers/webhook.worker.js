
import { Worker } from "bullmq";
import crypto from "node:crypto";

import redisConnection from "../config/redis.js";

import Delivery from "../../models/delivery.js";
import Event from "../../models/event.js";
import Webhook from "../../models/webhook.js";

const webhookWorker = new Worker(
    "webhook-delivery",

    async (job) => {
        const { deliveryId } = job.data;

        const maxAttempts = Number(job.opts.attempts ?? 1);
        const currentAttempt = job.attemptsMade + 1;

        console.log("\n================================");
        console.log("PROCESSING WEBHOOK DELIVERY");
        console.log("Job ID:", job.id);
        console.log("Delivery ID:", deliveryId);
        console.log(`Attempt: ${currentAttempt}/${maxAttempts}`);
        console.log("================================");

        const delivery = await Delivery.findById(deliveryId);

        if (!delivery) {
            throw new Error("Delivery record not found");
        }

        try {
            // Mark this attempt as processing
            delivery.status = "processing";
            delivery.attempts += 1;
            delivery.responseStatus = null;

            await delivery.save();

            // Fetch the Event
            const event = await Event.findById(delivery.event);

            if (!event) {
                throw new Error("Event not found");
            }

            // Fetch the Webhook and its hidden secret
            const webhook = await Webhook.findById(
                delivery.webhook
            ).select("+secret");

            if (!webhook || !webhook.isActive) {
                throw new Error("Webhook not found or inactive");
            }

            if (!webhook.secret) {
                throw new Error("Webhook signing secret is missing");
            }

            // Create the request body
            const body = JSON.stringify({
                eventId: event._id.toString(),
                eventType: event.eventType,
                payload: event.payload
            });

            // Generate HMAC SHA-256 signature
            const signature = crypto
                .createHmac("sha256", webhook.secret)
                .update(body)
                .digest("hex");

            // Send webhook request
            const response = await fetch(webhook.url, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "X-HookRelay-Signature": `sha256=${signature}`,
                    "X-HookRelay-Event-Id": event._id.toString(),
                    "X-HookRelay-Delivery-Id": delivery._id.toString(),
                    "Idempotency-Key": event._id.toString()
                },

                body,

                signal: AbortSignal.timeout(10000)
            });

            const responseBody = await response.text();

            delivery.responseStatus = response.status;

            if (!response.ok) {
                throw new Error(
                    `Webhook returned HTTP ${response.status}: ${responseBody.slice(0, 500)}`
                );
            }

            // Successful delivery
            delivery.status = "success";
            delivery.deliveredAt = new Date();
            delivery.lastError = null;

            await delivery.save();

            console.log("\n================================");
            console.log("WEBHOOK DELIVERY SUCCESSFUL");
            console.log("Delivery ID:", deliveryId);
            console.log("HTTP Status:", response.status);
            console.log("================================\n");

            return {
                success: true,
                deliveryId,
                responseStatus: response.status
            };

        } catch (error) {
            // Determine whether BullMQ will retry this job
            const willRetry = currentAttempt < maxAttempts;

            delivery.status = willRetry ? "pending" : "failed";
            delivery.lastError = error.message;

            await delivery.save();

            console.error("\n================================");
            console.error(
                `WEBHOOK DELIVERY FAILED: ${currentAttempt}/${maxAttempts}`
            );
            console.error("Delivery ID:", deliveryId);
            console.error("Error:", error.message);
            console.error(
                willRetry
                    ? "Next action: BullMQ will retry this job."
                    : "Next action: Maximum attempts reached."
            );
            console.error("================================\n");

            // BullMQ must receive the error to perform its retry logic
            throw error;
        }
    },

    {
        connection: redisConnection,
        concurrency: 5
    }
);

// BullMQ job completed successfully
webhookWorker.on("completed", (job, result) => {
    console.log("\n[BULLMQ] Job completed:", job.id);
    console.log("[BULLMQ] Delivery ID:", result?.deliveryId);
});

// BullMQ job failed after exhausting attempts
webhookWorker.on("failed", (job, error) => {
    console.error("\n[BULLMQ] Job failed:", job?.id);
    console.error("[BULLMQ] Error:", error.message);
});

// Worker-level errors
webhookWorker.on("error", (error) => {
    console.error("[WORKER ERROR]:", error.message);
});

export default webhookWorker;

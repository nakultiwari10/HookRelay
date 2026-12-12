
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
console.log("Job options:", job.opts);
console.log("Max attempts:", job.opts.attempts);
        console.log("Processing delivery:", deliveryId);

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
                .update(body) .digest("hex");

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
                throw new 
               Error(
                    `Webhook returned HTTP ${response.status}: ${responseBody.slice(0, 500)}`
                );
            }

            // Successful delivery
            delivery.status = "success";
            delivery.deliveredAt = new Date();
            delivery.lastError = null;

            await delivery.save();

            console.log("Delivery successful:", deliveryId);

            return {
                success: true,
                deliveryId,
                responseStatus: response.status
            };

        } catch (error) {
            // Determine whether BullMQ will retry this job
            const maxAttempts = Number(job.opts.attempts ?? 1);

            const currentAttempt = job.attemptsMade + 1;

            const willRetry = currentAttempt < maxAttempts;

            delivery.status = willRetry ? "pending" : "failed";
            delivery.lastError = error.message;

            await delivery.save();

            console.error(
                `Delivery attempt ${currentAttempt}/${maxAttempts} failed:`,
                error.message
            );

            // BullMQ must receive the error to perform its retry logic
            throw error;
        }
    },

    {
        connection: redisConnection,
        concurrency: 5
    }
);

webhookWorker.on("completed", (job) => {
    console.log("Job completed:", job.id);
});

webhookWorker.on("failed",(job,error) => {
console.log("job failed", job?.id,error.message);
});

webhookWorker.on("error", (error) => {
    console.error("Worker error:", error.message);
});

export default webhookWorker;

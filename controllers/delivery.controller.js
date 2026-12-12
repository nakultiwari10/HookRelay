
import crypto from "node:crypto";

import Delivery from "../models/delivery.js";
import Organization from "../models/organization.js";

import webhookQueue from "../src/queues/webhook.queue.js";

export const replayDelivery = async (req, res, next) => {
    try {
        const { deliveryId } = req.params;

        // 1. Find the Delivery
        const delivery = await Delivery.findById(deliveryId);

        if (!delivery) {
            const error = new Error("Delivery not found");
            error.statusCode = 404;
            throw error;
        }

        // 2. Check organization membership
        const organization = await Organization.findOne({
            _id: delivery.organization,
            "members.user": req.user.userId
        });

        if (!organization) {
            const error = new Error("Access denied");
            error.statusCode = 403;
            throw error;
        }

        // 3. Only failed deliveries can be replayed
        if (delivery.status !== "failed") {
            const error = new Error(
                "Only failed deliveries can be replayed"
            );

            error.statusCode = 400;
            throw error;
        }

        // 4. Reset the Delivery status
        delivery.status = "pending";
        delivery.lastError = null;
        delivery.responseStatus = null;

        await delivery.save();

        // 5. Add a new job to BullMQ
        const replayJobId = `replay-${delivery._id}-${crypto.randomUUID()}`;

        await webhookQueue.add(
            "deliver-webhook",
            {
                deliveryId: delivery._id.toString()
            },
            {
                jobId: replayJobId
            }
        );

        res.status(200).json({
            success: true,
            message: "Delivery replay queued",
            data: {
                deliveryId: delivery._id,
                status: delivery.status,
                jobId: replayJobId
            }
        });

    } catch (error) {
        next(error);
    }
};

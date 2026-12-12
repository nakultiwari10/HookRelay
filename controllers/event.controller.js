
import Event from "../models/event.js";
import Organization from "../models/organization.js";
import Webhook from "../models/webhook.js";
import Delivery from "../models/delivery.js";

import webhookQueue from "../src/queues/webhook.queue.js";

// Create an event and schedule its webhook deliveries
export const createEvent = async (req, res, next) => {
    try {
        const { organizationId, eventType, payload } = req.body;

        // 1. Validate input
        if (!organizationId || !eventType || payload === undefined) {
            const error = new Error(
                "Organization, event type and payload are required"
            );
            error.statusCode = 400;
            throw error;
        }

        // 2. Check organization membership
        const organization = await Organization.findOne({
            _id: organizationId,
            "members.user": req.user.userId
        });

        if (!organization) {
            const error = new Error(
                "Organization not found or access denied"
            );
            error.statusCode = 404;
            throw error;
        }

        // 3. Save the event in MongoDB
        const event = await Event.create({
            organization: organizationId,
            eventType,
            payload,
            status: "pending"
        });

        // 4. Find all active webhooks for this organization
        const webhooks = await Webhook.find({
            organization: organizationId,
            isActive: true
        });

        // 5. Create one Delivery for each webhook
        const deliveries = await Delivery.insertMany(
            webhooks.map((webhook) => ({
                event: event._id,
                webhook: webhook._id,
                organization: organizationId,
                status: "pending"
            }))
        );

        // 6. Add one BullMQ job for each Delivery
        for (const delivery of deliveries) {
    await webhookQueue.add(
        "deliver-webhook",
        {
            deliveryId: delivery._id.toString()
        },
        {
            jobId: delivery._id.toString(),
            attempts: 4,
            backoff: {
                type: "exponential",
                delay: 1000
            }
        }
    );
}

        // 7. Send response
        res.status(201).json({
            success: true,
            message: "Event created and deliveries queued",
            data: {
                event,
                totalWebhooks: webhooks.length,
                totalDeliveries: deliveries.length
            }
        });

    } catch (error) {
        next(error);
    }
};


// Get all events belonging to an organization
export const getEvents = async (req, res, next) => {
    try {
        const { organizationId } = req.params;

        // Verify organization membership
        const organization = await Organization.findOne({
            _id: organizationId,
            "members.user": req.user.userId
        });

        if (!organization) {
            const error = new Error(
                "Organization not found or access denied"
            );
            error.statusCode = 404;
            throw error;
        }

        // Fetch organization's events
        const events = await Event.find({
            organization: organizationId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: events.length,
            data: events
        });

    } catch (error) {
        next(error);
    }
};

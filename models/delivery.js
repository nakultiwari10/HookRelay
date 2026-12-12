import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema(
    {
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true
        },

        webhook: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Webhook",
            required: true
        },

        organization: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organization",
            required: true
        },

        status: {
            type: String,
            enum: ["pending", "processing", "success", "failed"],
            default: "pending"
        },

        attempts: {
            type: Number,
            default: 0
        },

        responseStatus: {
            type: Number,
            default: null
        },

        lastError: {
            type: String,
            default: null
        },

        deliveredAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

deliverySchema.index(
    { event: 1, webhook: 1 },
    { unique: true }
);

const Delivery = mongoose.model("Delivery", deliverySchema);

export default Delivery;

import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

const webhookQueue = new Queue("webhook-delivery", {
    connection: redisConnection,

    defaultJobOptions: {
        attempts: 4,
        backoff: {
            type: "exponential",
            delay: 1000
        },
        removeOnComplete: 1000,
        removeOnFail: 5000
    }
});

export default webhookQueue;

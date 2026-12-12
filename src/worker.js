
import "dotenv/config";

import {connectDB} from "./config/db.js";
import redisConnection from "./config/redis.js";

await connectDB();

const { default: webhookWorker } = await import(
    "./workers/webhook.worker.js"
);

console.log("HookRelay background worker started");

const shutdown = async () => {
    console.log("Shutting down worker...");

    await webhookWorker.close();
    await redisConnection.quit();

    process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

import IORedis from "ioredis";

const redisConnection = new IORedis(
    process.env.REDIS_URL,
    {
        maxRetriesPerRequest: null
    }
);

redisConnection.on("connect", () => {
    console.log("Redis connected successfully");
});

redisConnection.on("error", (err) => {
    console.log("Redis error:", err.message);
});

export default redisConnection;
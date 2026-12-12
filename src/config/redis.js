import IORedis from "ioredis";

const redisConnection= new IORedis({
    host : (process.env.REDIS_HOST||"127.0.0.0"),
    port :Number(process.env.REDIS_PORT||6379),
  maxRetriesPerRequest: null

});

redisConnection.on("connect",()=>{
console.log("connected to the Redis");
});

redisConnection.on("error", (err) => {
    console.log("Redis error:", err.message);
});

export default redisConnection;
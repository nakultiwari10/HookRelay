import mongoose from "mongoose";
 
export const getHealth = (req, res) => {

    res.status(200).json({
        success: true,
        message: "HookRelay API is running",

        database:
            mongoose.connection.readyState === 1
                ? "connected"
                : "disconnected",

        uptime: process.uptime(),

        timestamp: new Date().toISOString()
    });

};
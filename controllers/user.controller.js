
import User from "../models/user.js";

// Create a random user
export const createUser = async (req, res) => {
    try {
        const user = await User.create({
            name: "Rahul Sharma",
            email: `rahul${Date.now()}@gmail.com`,
            passwordHash: "temporary_hash"
        });

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all users
export const getUsers = async (req, res) => {
    try {
        const users = await User.find();

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

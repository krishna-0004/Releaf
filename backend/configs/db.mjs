// configs/db.mjs
import mongoose from "mongoose";

let connectionPromise = null;

export const ConnectDB = async () => {
    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL is not configured");
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    connectionPromise = (async () => {
        try {
            const mongooseInstance = await mongoose.connect(
                process.env.MONGO_URL,
                {
                    dbName: process.env.DB_NAME || "ReLeaf",
                    serverSelectionTimeoutMS: 5000,
                    socketTimeoutMS: 45000,
                    maxPoolSize: 10,
                    minPoolSize: 2,
                    heartbeatFrequencyMS: 10000,
                }
            );
            console.log(`MongoDB connected: ${mongooseInstance.connection.host}`);
            return mongooseInstance.connection;

        } catch (err) {
            console.error("MongoDB connection failed:", err.message);
            throw err;
        } finally {
            connectionPromise = null;
        }
    })();
    return connectionPromise;
};

export const checkMongoHealth = () => {
    return mongoose.connection.readyState === 1;
};
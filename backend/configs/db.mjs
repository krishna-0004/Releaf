// db.mjs
import mongoose from "mongoose";

let isConnected = false;

export const ConnectDB = async () => {
    if (isConnected) return;

    try {
        const conn = await mongoose.connect(process.env.MONGO_URL, {
            dbName: process.env.DB_NAME || 'ReLeaf',
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });
        
        isConnected = true

        console.log(`mongodb connected: ${conn.connection.host}`);
    } catch(err){
        console.error("connection faild", err.message);
        throw err
    }
};

export const checkMongoHealth = async() => {
    try {
        return mongoose.connection.readyState === 1;
    } catch {
        return false
    }
};
//server.mjs

import dotenv from "dotenv"
dotenv.config();

import http from 'http';
import mongoose from "mongoose";
import { ConnectDB } from "./configs/db.mjs";

const PORT = process.env.PORT || 4000;
let server;

async function start() {
    try {

        await ConnectDB();
        
        const { default: app } = await import("./app.mjs");

        server = http.createServer(app);

        server.listen(PORT, () => {
            console.log(
                `server running at ${process.env.BACKEND_URL || `http://localhost:${PORT}`}`
            );
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server...`);

  if (server) {
    server.close(() => {
      console.log("HTTP server closed");
    });
  }

  await mongoose.connection.close(false);
  console.log("MongoDB connection closed");

  process.exit(0);
}

["SIGINT", "SIGTERM"].forEach((signal) => {
  process.on(signal, () => shutdown(signal));
});

start();

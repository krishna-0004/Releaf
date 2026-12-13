//server.mjs

import dotenv from "dotenv"
dotenv.config();

import http from 'http';
import mongoose from "mongoose";

import { ConnectDB } from "./configs/db.mjs";
import { startKeepAlive } from "./utils/keepAlive.mjs";

const PORT = process.env.PORT || 4000;
let server;
let keepAliveHandle;
let shuttingDown = false;

async function start() {
    try {
        await ConnectDB();
        const { default: app } = await import("./app.mjs");
        server = http.createServer(app);

        server.listen(PORT, () => {
            console.log(
                `server running at ${process.env.BACKEND_URL || `http://localhost:${PORT}`}`
            );
            keepAliveHandle = startKeepAlive();
        });

        server.on("error", (err) => {
          console.error("HTTP server error:", err);
        })
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
}

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`\nReceived ${signal}. Closing server...`);

  keepAliveHandle?.stop();

  if (server) {
    await new Promise((resolve) => {
      server.close((err) => {
        if (err) {
          console.error("HTTP server close failed:", err);
        } else {
          console.log("HTTP server closed");
        }

        resolve();
      });
    });
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
    console.log("MongoDB connection closed");
  }

  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();

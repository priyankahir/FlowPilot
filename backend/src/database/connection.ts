import mongoose from "mongoose";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

/** Registered once connected, so a failed startup is reported only by its caller. */
function logConnectionChanges(): void {
  mongoose.connection
    .on("disconnected", () => logger.warn("MongoDB disconnected"))
    .on("reconnected", () => logger.info("MongoDB reconnected"))
    .on("error", (error: Error) => {
      logger.error({ err: error }, "MongoDB connection error");
    });
}

export async function connectDatabase(uri = env.MONGODB_URI): Promise<void> {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5_000,
    });
    // Unique indexes enforce business rules, so they must exist before any write.
    await Promise.all(
      Object.values(mongoose.models).map((model) => model.init()),
    );
  } catch (error) {
    // The driver error carries a full topology dump that buries the reason.
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not connect to MongoDB (check that it is running and MONGODB_URI is correct): ${reason}`,
    );
  }
  logConnectionChanges();
  logger.info({ database: mongoose.connection.name }, "MongoDB connected");
}

export async function disconnectDatabase(): Promise<void> {
  mongoose.connection.removeAllListeners("disconnected");
  await mongoose.disconnect();
}

/** Round-trips to the server: a cached "connected" state can be stale. */
export async function isDatabaseReachable(): Promise<boolean> {
  const { db } = mongoose.connection;
  if (
    !db ||
    mongoose.connection.readyState !== mongoose.ConnectionStates.connected
  ) {
    return false;
  }
  try {
    await db.command({ ping: 1 }, { timeoutMS: 2_000 });
    return true;
  } catch {
    return false;
  }
}

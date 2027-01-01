import { MongoBackend } from "@agendajs/mongo-backend";
import { Agenda } from "agenda";
import mongoose from "mongoose";
import { logger } from "../config/logger.js";

let agenda: Agenda | undefined;

/**
 * The job queue, on the connection of Mongoose. The API only adds jobs to it. They
 * are worked on after start(), which only the worker calls.
 */
export async function getAgenda(): Promise<Agenda> {
  if (!agenda) {
    const { db } = mongoose.connection;
    if (!db) throw new Error("The job queue needs a database connection");
    agenda = new Agenda({
      backend: new MongoBackend({
        mongo: db,
        // By default priority would only decide between jobs of the same millisecond.
        sort: { priority: "desc", nextRunAt: "asc" },
      }),
      processEvery: "5 seconds",
      removeOnComplete: true,
    });
    agenda.on("error", (error) => {
      logger.error({ err: error }, "Job queue error");
    });
  }
  await agenda.ready;
  return agenda;
}

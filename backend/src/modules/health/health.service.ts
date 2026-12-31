import { isDatabaseReachable } from "../../database/connection.js";

export type HealthReport = {
  status: "ok" | "degraded";
  database: "up" | "down";
};

export async function getHealthReport(): Promise<HealthReport> {
  const databaseUp = await isDatabaseReachable();
  return {
    status: databaseUp ? "ok" : "degraded",
    database: databaseUp ? "up" : "down",
  };
}

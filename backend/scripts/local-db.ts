/**
 * Runs a real MongoDB for development without installing one. Data persists in
 * backend/.data. A single-node replica set is used because the subscription
 * and payment flows need multi-document transactions.
 */
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

const dbPath = resolve(import.meta.dirname, "../.data/mongodb");
await mkdir(dbPath, { recursive: true });

const replicaSet = await MongoMemoryReplSet.create({
  replSet: { name: "flowpilot", count: 1, storageEngine: "wiredTiger" },
  instanceOpts: [{ port: 27017, dbPath }],
});

process.stdout.write(
  `Local MongoDB is running. Press Ctrl+C to stop.\n${replicaSet.getUri("flowpilot")}\n`,
);

const stop = () => {
  void replicaSet
    .stop({ doCleanup: false, force: false })
    .finally(() => process.exit(0));
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

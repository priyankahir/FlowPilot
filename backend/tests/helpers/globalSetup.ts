import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    mongoUri: string;
  }
}

export const readConfiguredUri = () => {
  if (process.env.TEST_MONGODB_URI) return process.env.TEST_MONGODB_URI;
  return existsSync(".env")
    ? parseEnv(readFileSync(".env", "utf8")).TEST_MONGODB_URI
    : undefined;
};

/** Deletes documents rather than the database, which needs only read and write access. */
async function emptyDatabase(uri: string) {
  const connection = await mongoose.createConnection(uri).asPromise();
  try {
    // A mistyped name must not cost anyone their data.
    if (!connection.name.endsWith("_test")) {
      throw new Error("The TEST_MONGODB_URI database name must end in _test");
    }
    const collections = await connection.listCollections();
    await Promise.all(
      collections.map(({ name }) => connection.collection(name).deleteMany({})),
    );
  } finally {
    await connection.close();
  }
}

/** Provides one empty database per run. Test files share it, so they use unique data. */
export default async function setup(project: TestProject) {
  const configuredUri = readConfiguredUri();
  const localServer = configuredUri
    ? undefined
    : await MongoMemoryReplSet.create({
        replSet: { count: 1, storageEngine: "wiredTiger" },
      });
  const uri = configuredUri ?? localServer?.getUri("flowpilot_test") ?? "";

  await emptyDatabase(uri);
  project.provide("mongoUri", uri);
  return () => localServer?.stop();
}

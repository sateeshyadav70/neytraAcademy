import type { FullConfig } from "@playwright/test";
import mongoose from "mongoose";

export default async function teardown(config: FullConfig) {
  const database = String(config.metadata.database);
  if (!/^neytra_e2e_[0-9a-f]{16}$/.test(database))
    throw new Error("Invalid test database");
  const connection = await mongoose
    .createConnection("mongodb://127.0.0.1:27017/" + database)
    .asPromise();
  try {
    if (connection.name === database) await connection.dropDatabase();
  } finally {
    await connection.close();
  }
}

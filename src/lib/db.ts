import "server-only";
import { MongoClient } from "mongodb";

// Same MongoDB as the Peak iOS app. One client is reused across requests
// (and across hot reloads in dev).
const globalForMongo = globalThis as unknown as { _mongo?: Promise<MongoClient> };

export async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Missing MONGODB_URI environment variable");

  globalForMongo._mongo ??= new MongoClient(uri).connect().catch((error) => {
    globalForMongo._mongo = undefined;
    console.error("Failed to connect to MongoDB:", error);
    throw new Error("Database connection failed");
  });
  const client = await globalForMongo._mongo;
  return client.db(process.env.MONGODB_DB_NAME || "tracking-workout-app");
}

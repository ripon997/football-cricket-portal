import mongoose, { type Mongoose } from "mongoose";

/**
 * Serverless-safe cached Mongoose connection.
 *
 * The URI is read lazily on first connect (not at module load) so importing
 * this module never fails during static analysis / build steps that do not have
 * the database environment configured. The value is never logged, never
 * included in an error message, and never returned to a client.
 */
interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = (global.mongooseCache ??= {
  conn: null,
  promise: null,
});

export async function connectToDatabase(): Promise<Mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI environment variable is not defined");
    }

    cached.promise = mongoose
      .connect(uri, {
        // Fail fast instead of buffering operations while disconnected.
        bufferCommands: false,
        serverSelectionTimeoutMS: 10_000,
      })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Allow a later request to retry the connection.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectToDatabase;

import mongoose from 'mongoose';
const MONGODB_URI = process.env.MONGODB_URI || '';
if (!MONGODB_URI) console.warn('[PeerLink] MONGODB_URI not set - set it in .env.local');
interface Cached { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null; }
// @ts-ignore global cache for dev hot reload
let cached: Cached = (globalThis as any).mongoose || { conn: null, promise: null };
if (!(globalThis as any).mongoose) (globalThis as any).mongoose = cached;
export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, { dbName: 'peerlink', bufferCommands: false });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

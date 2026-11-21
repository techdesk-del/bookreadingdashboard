import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { Employee } from '@/models/Employee';
import { BookReading } from '@/models/BookReading';
import { INITIAL_EMPLOYEES, INITIAL_BOOKS } from '@/data/initialSeed';
import { broadcastSyncEvent } from '@/lib/realtime';

interface MongoCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  mode: string;
  seeded: boolean;
  seedPromise: Promise<void> | null;
  changeStreamStarted: boolean;
  memServer?: { getUri: (otherDb?: string) => string; stop: () => Promise<boolean> };
}

const g = globalThis as unknown as { __urbangaonMongo?: MongoCache };
if (!g.__urbangaonMongo) {
  g.__urbangaonMongo = {
    conn: null,
    promise: null,
    mode: 'connecting',
    seeded: false,
    seedPromise: null,
    changeStreamStarted: false,
  };
}

const cache = g.__urbangaonMongo;

function normalizeMongoUri(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  // If Atlas URI has no database name path (e.g. mongodb+srv://.../ or mongodb+srv://...net), append /urbangaon_reading
  const match = trimmed.match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)(\/?)(\?.*)?$/);
  if (match) {
    const [, hostPart, , queryPart = ''] = match;
    const sep = queryPart ? '&' : '?';
    const hasRetry = queryPart.includes('retryWrites=');
    return `${hostPart}/urbangaon_reading${queryPart}${hasRetry ? '' : `${sep}retryWrites=true&w=majority`}`;
  }
  return trimmed;
}

async function resolveMongoUri(): Promise<{ uri: string; mode: string }> {
  const envUri = process.env.MONGODB_URI?.trim();
  if (envUri) {
    const normalized = normalizeMongoUri(envUri);
    const isAtlas = normalized.startsWith('mongodb+srv://') || normalized.includes('mongodb.net');
    return { uri: normalized, mode: isAtlas ? 'MongoDB Atlas' : 'MongoDB (Configured)' };
  }

  // On Vercel / serverless environments, never attempt embedded MongoMemoryServer (read-only FS)
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new Error(
      'MONGODB_URI environment variable is not set. Add MONGODB_URI in your Vercel Project Settings → Environment Variables and redeploy.'
    );
  }

  // Try local MongoDB first with short timeout (local development only)
  const localUri = 'mongodb://127.0.0.1:27017/urbangaon_reading';
  try {
    const testConn = await mongoose
      .createConnection(localUri, {
        serverSelectionTimeoutMS: 1200,
        connectTimeoutMS: 1200,
      })
      .asPromise();
    await testConn.close();
    return { uri: localUri, mode: 'MongoDB Local' };
  } catch {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(process.cwd(), '.mongodb-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }
    if (!cache.memServer) {
      cache.memServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'urbangaon_reading',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
    }
    return {
      uri: cache.memServer!.getUri('urbangaon_reading'),
      mode: 'MongoDB Embedded (Persistent)',
    };
  }
}

async function ensureSeeded(): Promise<void> {
  if (cache.seeded) return;
  if (!cache.seedPromise) {
    cache.seedPromise = (async () => {
      const [empCount, bookCount] = await Promise.all([
        Employee.countDocuments(),
        BookReading.countDocuments(),
      ]);
      if (empCount === 0 && bookCount === 0) {
        await Employee.insertMany(INITIAL_EMPLOYEES, { ordered: false }).catch(() => { });
        await BookReading.insertMany(INITIAL_BOOKS);
      }
      cache.seeded = true;
    })().finally(() => {
      cache.seedPromise = null;
    });
  }
  await cache.seedPromise;
}

function tryStartChangeStreams(): void {
  // Skip persistent change streams on short-lived serverless functions (Vercel uses live sync polling + SSE)
  if (process.env.VERCEL || cache.changeStreamStarted) return;
  cache.changeStreamStarted = true;
  try {
    const bookStream = BookReading.watch([], { fullDocument: 'updateLookup' });
    bookStream.on('change', () => {
      broadcastSyncEvent('db:change', { summary: 'Live MongoDB Atlas book update' });
    });
    bookStream.on('error', () => {
      bookStream.close().catch(() => { });
    });

    const empStream = Employee.watch([], { fullDocument: 'updateLookup' });
    empStream.on('change', () => {
      broadcastSyncEvent('db:change', { summary: 'Live MongoDB Atlas employee update' });
    });
    empStream.on('error', () => {
      empStream.close().catch(() => { });
    });
  } catch {
    // Ignore on standalone
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    await ensureSeeded();
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = (async () => {
      const { uri, mode } = await resolveMongoUri();
      cache.mode = mode;
      const conn = await mongoose.connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
        maxPoolSize: 10,
      });
      return conn;
    })();
  }

  try {
    cache.conn = await cache.promise;
    await ensureSeeded();
    tryStartChangeStreams();
    return cache.conn;
  } catch (err) {
    cache.promise = null;
    cache.conn = null;
    throw err;
  }
}

export function getMongoStatus() {
  return {
    mode: cache.mode,
    connected: mongoose.connection.readyState === 1,
  };
}

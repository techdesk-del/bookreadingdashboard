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

async function resolveMongoUri(): Promise<{ uri: string; mode: string }> {
  const envUri = process.env.MONGODB_URI?.trim();
  if (envUri) {
    const isAtlas = envUri.startsWith('mongodb+srv://') || envUri.includes('mongodb.net');
    return { uri: envUri, mode: isAtlas ? 'MongoDB Atlas' : 'MongoDB (Configured)' };
  }

  // Try local MongoDB first with short timeout
  const localUri = 'mongodb://127.0.0.1:27017/urbangaon_reading';
  try {
    const testConn = await mongoose.createConnection(localUri, {
      serverSelectionTimeoutMS: 1200,
      connectTimeoutMS: 1200,
    }).asPromise();
    await testConn.close();
    return { uri: localUri, mode: 'MongoDB Local' };
  } catch {
    // Fallback: start real persistent embedded MongoDB (WiredTiger) stored in ./.mongodb-data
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
        await Employee.insertMany(INITIAL_EMPLOYEES, { ordered: false }).catch(() => {});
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
  if (cache.changeStreamStarted) return;
  cache.changeStreamStarted = true;
  try {
    // Change Streams work on MongoDB Replica Sets / Atlas (silently skipped on standalone)
    const bookStream = BookReading.watch([], { fullDocument: 'updateLookup' });
    bookStream.on('change', () => {
      broadcastSyncEvent('db:change', { summary: 'Live MongoDB Atlas book update' });
    });
    bookStream.on('error', () => {
      bookStream.close().catch(() => {});
    });

    const empStream = Employee.watch([], { fullDocument: 'updateLookup' });
    empStream.on('change', () => {
      broadcastSyncEvent('db:change', { summary: 'Live MongoDB Atlas employee update' });
    });
    empStream.on('error', () => {
      empStream.close().catch(() => {});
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
    throw err;
  }
}

export function getMongoStatus() {
  return {
    mode: cache.mode,
    connected: mongoose.connection.readyState === 1,
  };
}

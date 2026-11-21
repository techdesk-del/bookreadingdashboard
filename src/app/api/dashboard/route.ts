import { NextResponse } from 'next/server';
import { connectDB, getMongoStatus } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { Employee } from '@/models/Employee';
import { buildDashboardPayload } from '@/lib/analytics';
import { getRealtimeStats } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const [books, employees] = await Promise.all([
      BookReading.find().sort({ createdAt: -1 }).lean(),
      Employee.find().sort({ name: 1 }).lean(),
    ]);

    const mongo = getMongoStatus();
    const rt = getRealtimeStats();

    const payload = buildDashboardPayload(books, employees, {
      mode: mongo.mode,
      connected: mongo.connected,
      activeClients: rt.activeClients,
      lastUpdated: rt.lastUpdated,
    });

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    console.error('[GET /api/dashboard]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load dashboard' },
      { status: 500 }
    );
  }
}

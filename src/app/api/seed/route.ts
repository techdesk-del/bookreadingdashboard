import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Employee } from '@/models/Employee';
import { BookReading } from '@/models/BookReading';
import { INITIAL_EMPLOYEES, INITIAL_BOOKS } from '@/data/initialSeed';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    await connectDB();
    await Promise.all([Employee.deleteMany({}), BookReading.deleteMany({})]);
    await Employee.insertMany(INITIAL_EMPLOYEES);
    await BookReading.insertMany(INITIAL_BOOKS);

    broadcastSyncEvent('data:reset', {
      summary: 'Reset database to original UrbanGaon Excel dataset',
    });

    return NextResponse.json({
      ok: true,
      employees: INITIAL_EMPLOYEES.length,
      books: INITIAL_BOOKS.length,
    });
  } catch (err) {
    console.error('[POST /api/seed]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reset dataset' },
      { status: 500 }
    );
  }
}

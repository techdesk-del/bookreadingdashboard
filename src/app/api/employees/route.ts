import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Employee } from '@/models/Employee';
import { BookReading } from '@/models/BookReading';
import { serializeEmployee } from '@/lib/analytics';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const docs = await Employee.find().sort({ name: 1 }).lean();
    return NextResponse.json(docs.map(serializeEmployee));
  } catch (err) {
    console.error('[GET /api/employees]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch employees' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Employee name is required' }, { status: 400 });
    }

    const employeeId = String(body.employeeId || '').trim();
    const department = String(body.department || '').trim();

    const existing = await Employee.findOne({ name });
    if (existing) {
      existing.employeeId = employeeId || existing.employeeId;
      existing.department = department || existing.department;
      await existing.save();

      await BookReading.updateMany(
        { employeeName: name },
        { $set: { employeeId: existing.employeeId, department: existing.department } }
      );

      broadcastSyncEvent('employee:updated', {
        entityId: existing._id.toString(),
        summary: `Updated employee ${name}`,
      });
      return NextResponse.json(serializeEmployee(existing.toObject()));
    }

    const created = await Employee.create({ name, employeeId, department });

    broadcastSyncEvent('employee:created', {
      entityId: created._id.toString(),
      summary: `Added employee ${name}`,
    });

    return NextResponse.json(serializeEmployee(created.toObject()), { status: 201 });
  } catch (err) {
    console.error('[POST /api/employees]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save employee' },
      { status: 500 }
    );
  }
}

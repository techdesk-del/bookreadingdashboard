import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { Employee } from '@/models/Employee';
import { serializeBook } from '@/lib/analytics';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const docs = await BookReading.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(docs.map(serializeBook));
  } catch (err) {
    console.error('[GET /api/books]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch books' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();

    const employeeName = String(body.employeeName || '').trim();
    const bookTitle = String(body.bookTitle || '').trim();
    if (!employeeName || !bookTitle) {
      return NextResponse.json(
        { error: 'Employee Name and Book Title are required' },
        { status: 400 }
      );
    }

    let employeeId = String(body.employeeId || '').trim();
    let department = String(body.department || '').trim();

    // Ensure employee exists and sync metadata
    const existingEmp = await Employee.findOne({ name: employeeName });
    if (existingEmp) {
      if (!employeeId) employeeId = existingEmp.employeeId;
      if (!department) department = existingEmp.department;
    } else {
      await Employee.create({ name: employeeName, employeeId, department });
    }

    const totalPages = Math.max(0, Number(body.totalPages || 0));
    let pagesRead = Math.max(0, Number(body.pagesRead || 0));
    const status = ['Reading', 'Completed', 'Dropped'].includes(body.status)
      ? body.status
      : 'Reading';
    if (status === 'Completed' && totalPages > 0 && pagesRead === 0) {
      pagesRead = totalPages;
    }
    if (totalPages > 0 && pagesRead > totalPages) {
      pagesRead = totalPages;
    }

    const created = await BookReading.create({
      employeeName,
      employeeId,
      department,
      bookTitle,
      author: String(body.author || '').trim(),
      startDate: body.startDate ? String(body.startDate).trim() : null,
      endDate: body.endDate ? String(body.endDate).trim() : null,
      totalPages,
      pagesRead,
      status,
      presentation: body.presentation === 'Done' ? 'Done' : '-',
      remarks: String(body.remarks || '').trim(),
    });

    broadcastSyncEvent('book:created', {
      entityId: created._id.toString(),
      summary: `${employeeName} logged "${bookTitle}"`,
    });

    return NextResponse.json(serializeBook(created.toObject()), { status: 201 });
  } catch (err) {
    console.error('[POST /api/books]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create book log' },
      { status: 500 }
    );
  }
}

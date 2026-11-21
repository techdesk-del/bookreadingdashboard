import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { serializeBook } from '@/lib/analytics';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await request.json();

    const existing = await BookReading.findById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Book log not found' }, { status: 404 });
    }

    if (body.employeeName !== undefined) existing.employeeName = String(body.employeeName).trim();
    if (body.employeeId !== undefined) existing.employeeId = String(body.employeeId).trim();
    if (body.department !== undefined) existing.department = String(body.department).trim();
    if (body.bookTitle !== undefined) existing.bookTitle = String(body.bookTitle).trim();
    if (body.author !== undefined) existing.author = String(body.author).trim();
    if (body.startDate !== undefined) existing.startDate = body.startDate ? String(body.startDate).trim() : null;
    if (body.endDate !== undefined) existing.endDate = body.endDate ? String(body.endDate).trim() : null;
    if (body.totalPages !== undefined) existing.totalPages = Math.max(0, Number(body.totalPages) || 0);
    if (body.pagesRead !== undefined) existing.pagesRead = Math.max(0, Number(body.pagesRead) || 0);
    if (body.status !== undefined && ['Reading', 'Completed', 'Dropped'].includes(body.status)) {
      existing.status = body.status;
      if (body.status === 'Completed' && existing.totalPages > 0 && body.pagesRead === undefined) {
        existing.pagesRead = existing.totalPages;
      }
    }
    if (body.presentation !== undefined) {
      existing.presentation = body.presentation === 'Done' ? 'Done' : '-';
    }
    if (body.remarks !== undefined) existing.remarks = String(body.remarks).trim();

    if (existing.totalPages > 0 && existing.pagesRead > existing.totalPages) {
      existing.pagesRead = existing.totalPages;
    }

    await existing.save();

    broadcastSyncEvent('book:updated', {
      entityId: existing._id.toString(),
      summary: `Updated "${existing.bookTitle}" (${existing.employeeName})`,
    });

    return NextResponse.json(serializeBook(existing.toObject()));
  } catch (err) {
    console.error('[PATCH /api/books/[id]]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update book log' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const deleted = await BookReading.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Book log not found' }, { status: 404 });
    }

    broadcastSyncEvent('book:deleted', {
      entityId: id,
      summary: `Removed "${deleted.bookTitle}" (${deleted.employeeName})`,
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[DELETE /api/books/[id]]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete book log' },
      { status: 500 }
    );
  }
}

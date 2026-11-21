import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Employee } from '@/models/Employee';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await context.params;
    const deleted = await Employee.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }
    broadcastSyncEvent('employee:deleted', {
      entityId: id,
      summary: `Removed employee ${deleted.name}`,
    });
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error('[DELETE /api/employees/[id]]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete employee' },
      { status: 500 }
    );
  }
}

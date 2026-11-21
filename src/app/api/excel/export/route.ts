import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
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
      BookReading.find().sort({ employeeName: 1, startDate: 1 }).lean(),
      Employee.find().sort({ name: 1 }).lean(),
    ]);

    const payload = buildDashboardPayload(books, employees, {
      ...getMongoStatus(),
      ...getRealtimeStats(),
    });

    const wb = XLSX.utils.book_new();

    // Sheet 1: Form Responses
    const formRows = payload.books.map((b, idx) => ({
      'Sr. No.': idx + 1,
      'Employee Name': b.employeeName,
      'Employee ID / Department': [b.employeeId, b.department].filter(Boolean).join(' / '),
      'Book Title': b.bookTitle,
      Author: b.author,
      'Start Date': b.startDate || '',
      'End Date': b.endDate || '',
      'Total Pages': b.totalPages,
      'Pages Read': b.pagesRead,
      '% Complete': `${b.percentComplete}%`,
      Status: b.status,
      Presentation: b.presentation,
      'Remarks / Key Takeaway': b.remarks,
      'Days Taken': b.daysTaken ?? '',
    }));
    const ws1 = XLSX.utils.json_to_sheet(formRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'Form Responses');

    // Sheet 2: MIS Dashboard
    const misRows = payload.employeeSummaries.map(e => ({
      'Employee Name': e.employeeName,
      'Employee ID': e.employeeId,
      Department: e.department,
      'Total Books': e.totalBooks,
      Completed: e.completed,
      'In Progress': e.inProgress,
      'Books Presented': e.booksPresented,
      'Total Pages Read': e.totalPagesRead,
      'Avg Days per Book': e.avgDaysPerBook ?? '-',
      'Currently Reading': e.currentlyReading.join(', ') || '-',
    }));
    const ws2 = XLSX.utils.json_to_sheet(misRows);
    XLSX.utils.book_append_sheet(wb, ws2, 'MIS Dashboard');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="UrbanGaon-Book-Reading-MIS-${new Date()
          .toISOString()
          .slice(0, 10)}.xlsx"`,
      },
    });
  } catch (err) {
    console.error('[GET /api/excel/export]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to export Excel' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { connectDB } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { Employee } from '@/models/Employee';
import { broadcastSyncEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

function normalizeExcelDate(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number' && val > 10000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(epoch.getTime() + Math.round(val) * 86400000).toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return null;
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const formData = await request.formData();
    const file = formData.get('file');
    const mode = String(formData.get('mode') || 'merge'); // 'replace' | 'merge'

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please upload an .xlsx file' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(Buffer.from(arrayBuffer), { type: 'buffer' });
    const sheetName = wb.SheetNames.includes('Form Responses')
      ? 'Form Responses'
      : wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });

    // Find header row containing "Book Title"
    let headerIdx = rows.findIndex(r =>
      r.some(cell => String(cell).toLowerCase().includes('book title'))
    );
    if (headerIdx === -1) headerIdx = 0;

    const headers = rows[headerIdx].map(h => String(h).trim().toLowerCase());
    const findCol = (preds: string[]) =>
      headers.findIndex(h => preds.some(p => h.includes(p)));

    const idxName = findCol(['employee name (helper)']) !== -1
      ? findCol(['employee name (helper)'])
      : findCol(['employee name']);
    const idxNamePrimary = findCol(['employee name']);
    const idxIdDeptHelper = findCol(['employee id/dept (helper)']);
    const idxIdDept = findCol(['employee id']);
    const idxTitle = findCol(['book title']);
    const idxAuthor = findCol(['author']);
    const idxStart = findCol(['start date']);
    const idxEnd = findCol(['end date']);
    const idxTotal = findCol(['total pages']);
    const idxRead = findCol(['pages read']);
    const idxStatus = findCol(['status']);
    const idxPres = findCol(['presentation']);
    const idxRemarks = findCol(['remarks', 'takeaway']);

    const parsedEmployees = new Map<string, { name: string; employeeId: string; department: string }>();
    const parsedBooks: Array<{
      employeeName: string;
      employeeId: string;
      department: string;
      bookTitle: string;
      author: string;
      startDate: string | null;
      endDate: string | null;
      totalPages: number;
      pagesRead: number;
      status: 'Reading' | 'Completed' | 'Dropped';
      presentation: 'Done' | '-';
      remarks: string;
    }> = [];

    let lastEmpName = '';
    let lastIdDept = '';

    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => String(c).trim() === '')) continue;

      const helperName = idxName !== -1 ? String(r[idxName] || '').trim() : '';
      const primaryName = idxNamePrimary !== -1 ? String(r[idxNamePrimary] || '').trim() : '';
      const rawName = helperName || primaryName || lastEmpName;
      if (!rawName) continue;
      lastEmpName = rawName;

      const helperIdDept = idxIdDeptHelper !== -1 ? String(r[idxIdDeptHelper] || '').trim() : '';
      const primaryIdDept = idxIdDept !== -1 ? String(r[idxIdDept] || '').trim() : '';
      const rawIdDept = helperIdDept || primaryIdDept || lastIdDept;
      if (rawIdDept) lastIdDept = rawIdDept;

      const [employeeId = '', ...deptParts] = rawIdDept.split('/').map(s => s.trim());
      const department = deptParts.join(' / ');

      if (!parsedEmployees.has(rawName)) {
        parsedEmployees.set(rawName, { name: rawName, employeeId, department });
      }

      const bookTitle = idxTitle !== -1 ? String(r[idxTitle] || '').trim() : '';
      if (!bookTitle) continue;

      const rawStatus = idxStatus !== -1 ? String(r[idxStatus] || '').trim() : 'Reading';
      const status = (['Reading', 'Completed', 'Dropped'].includes(rawStatus)
        ? rawStatus
        : 'Reading') as 'Reading' | 'Completed' | 'Dropped';
      const rawPres = idxPres !== -1 ? String(r[idxPres] || '').trim() : '-';

      parsedBooks.push({
        employeeName: rawName,
        employeeId,
        department,
        bookTitle,
        author: idxAuthor !== -1 ? String(r[idxAuthor] || '').trim() : '',
        startDate: idxStart !== -1 ? normalizeExcelDate(r[idxStart]) : null,
        endDate: idxEnd !== -1 ? normalizeExcelDate(r[idxEnd]) : null,
        totalPages: idxTotal !== -1 ? Number(r[idxTotal]) || 0 : 0,
        pagesRead: idxRead !== -1 ? Number(r[idxRead]) || 0 : 0,
        status,
        presentation: rawPres === 'Done' ? 'Done' : '-',
        remarks: idxRemarks !== -1 ? String(r[idxRemarks] || '').trim() : '',
      });
    }

    if (mode === 'replace') {
      await Promise.all([Employee.deleteMany({}), BookReading.deleteMany({})]);
    }

    for (const emp of parsedEmployees.values()) {
      await Employee.findOneAndUpdate(
        { name: emp.name },
        { $set: { employeeId: emp.employeeId, department: emp.department } },
        { upsert: true }
      );
    }

    let importedBooks = 0;
    for (const b of parsedBooks) {
      await BookReading.findOneAndUpdate(
        { employeeName: b.employeeName, bookTitle: b.bookTitle },
        { $set: b },
        { upsert: true }
      );
      importedBooks++;
    }

    broadcastSyncEvent('data:imported', {
      summary: `Imported ${importedBooks} books & ${parsedEmployees.size} employees from Excel`,
    });

    return NextResponse.json({
      ok: true,
      importedBooks,
      importedEmployees: parsedEmployees.size,
    });
  } catch (err) {
    console.error('[POST /api/excel/import]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to import Excel file' },
      { status: 500 }
    );
  }
}

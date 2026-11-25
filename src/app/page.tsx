import React from 'react';
import { connectDB, getMongoStatus } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { Employee } from '@/models/Employee';
import { buildDashboardPayload } from '@/lib/analytics';
import { getRealtimeStats } from '@/lib/realtime';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  try {
    await connectDB();
    const [books, employees] = await Promise.all([
      BookReading.find().sort({ createdAt: -1 }).lean(),
      Employee.find().sort({ name: 1 }).lean(),
    ]);

    const mongo = getMongoStatus();
    const rt = getRealtimeStats();

    const initialData = buildDashboardPayload(books, employees, {
      mode: mongo.mode,
      connected: mongo.connected,
      activeClients: rt.activeClients,
      lastUpdated: rt.lastUpdated,
    });

    return <DashboardClient initialData={initialData} />;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to connect to MongoDB.';
    console.error('[HomePage] MongoDB connection error:', err);

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <img
            src="/urbangaon-logo.jpg"
            alt="UrbanGaon — a perfect balance"
            className="mb-4 h-9 w-auto object-contain"
          />
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            <h1 className="text-base font-semibold text-slate-900">
              MongoDB Connection Required
            </h1>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            UrbanGaon Book Reading MIS could not connect to MongoDB. Please verify your deployment
            configuration:
          </p>
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-mono text-xs text-red-700 break-words">
            {message}
          </div>
          <ol className="mt-4 list-decimal space-y-2 pl-4 text-xs text-slate-700">
            <li>
              In <strong>Vercel → Project Settings → Environment Variables</strong>, add{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5">MONGODB_URI</code> with your
              MongoDB Atlas connection string.
            </li>
            <li>
              In <strong>MongoDB Atlas → Network Access</strong>, add{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5">0.0.0.0/0</code> so Vercel
              serverless functions can connect.
            </li>
            <li>Redeploy the project on Vercel and refresh this page.</li>
          </ol>
        </div>
      </main>
    );
  }
}

import React from 'react';
import { connectDB, getMongoStatus } from '@/lib/mongodb';
import { BookReading } from '@/models/BookReading';
import { Employee } from '@/models/Employee';
import { buildDashboardPayload } from '@/lib/analytics';
import { getRealtimeStats } from '@/lib/realtime';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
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
}

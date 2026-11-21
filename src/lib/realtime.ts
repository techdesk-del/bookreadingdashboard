import { EventEmitter } from 'events';

export interface SyncEvent {
  type: 'book:created' | 'book:updated' | 'book:deleted' | 'employee:created' | 'employee:updated' | 'employee:deleted' | 'data:imported' | 'data:reset' | 'db:change';
  timestamp: string;
  entityId?: string;
  summary?: string;
}

interface RealtimeGlobal {
  emitter?: EventEmitter;
  clientCount?: number;
  lastUpdated?: string;
}

const g = globalThis as unknown as { __urbangaonRealtime?: RealtimeGlobal };
if (!g.__urbangaonRealtime) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(200);
  g.__urbangaonRealtime = {
    emitter,
    clientCount: 0,
    lastUpdated: new Date().toISOString(),
  };
}

export function getRealtimeEmitter(): EventEmitter {
  return g.__urbangaonRealtime!.emitter!;
}

export function broadcastSyncEvent(
  type: SyncEvent['type'],
  details?: { entityId?: string; summary?: string }
): void {
  const now = new Date().toISOString();
  g.__urbangaonRealtime!.lastUpdated = now;
  const payload: SyncEvent = {
    type,
    timestamp: now,
    entityId: details?.entityId,
    summary: details?.summary,
  };
  g.__urbangaonRealtime!.emitter!.emit('sync', payload);
}

export function incrementClientCount(): number {
  g.__urbangaonRealtime!.clientCount = (g.__urbangaonRealtime!.clientCount || 0) + 1;
  return g.__urbangaonRealtime!.clientCount;
}

export function decrementClientCount(): number {
  g.__urbangaonRealtime!.clientCount = Math.max(0, (g.__urbangaonRealtime!.clientCount || 1) - 1);
  return g.__urbangaonRealtime!.clientCount;
}

export function getRealtimeStats() {
  return {
    activeClients: g.__urbangaonRealtime!.clientCount || 0,
    lastUpdated: g.__urbangaonRealtime!.lastUpdated || new Date().toISOString(),
  };
}

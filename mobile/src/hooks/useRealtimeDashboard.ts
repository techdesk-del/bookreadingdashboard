import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { api } from '../services/api';
import type { DashboardPayload } from '../types/dashboard';

const LIVE_SYNC_INTERVAL_MS = 5000;

export function useRealtimeDashboard() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSynced, setIsSynced] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const inFlightRef = useRef(false);

  const fetchLatest = useCallback(async (opts?: { silent?: boolean; isPull?: boolean }) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    if (opts?.isPull) setRefreshing(true);
    else if (!opts?.silent) setLoading(true);

    try {
      const payload = await api.getDashboard();
      setData(payload);
      setError(null);
      setIsSynced(true);
      setLastSyncedAt(new Date());
    } catch (err) {
      setIsSynced(false);
      setError(err instanceof Error ? err.message : 'Unable to reach server');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load + live 5s sync while app is in foreground
  useEffect(() => {
    fetchLatest();

    const timer = setInterval(() => {
      if (appStateRef.current === 'active') {
        fetchLatest({ silent: true });
      }
    }, LIVE_SYNC_INTERVAL_MS);

    const sub = AppState.addEventListener('change', nextState => {
      const wasBackground = appStateRef.current !== 'active';
      appStateRef.current = nextState;
      if (wasBackground && nextState === 'active') {
        fetchLatest({ silent: true });
      }
    });

    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [fetchLatest]);

  return {
    data,
    loading,
    refreshing,
    error,
    isSynced,
    lastSyncedAt,
    refresh: () => fetchLatest({ isPull: true }),
    syncNow: () => fetchLatest({ silent: true }),
  };
}

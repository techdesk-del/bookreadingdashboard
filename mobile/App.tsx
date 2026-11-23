import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  LayoutDashboard,
  ListChecks,
  Users,
  Settings,
} from 'lucide-react-native';
import { useRealtimeDashboard } from './src/hooks/useRealtimeDashboard';
import HeaderBar from './src/components/HeaderBar';
import BookFormModal from './src/components/BookFormModal';
import EmployeeFormModal from './src/components/EmployeeFormModal';
import OverviewScreen from './src/screens/OverviewScreen';
import ReadingLogScreen from './src/screens/ReadingLogScreen';
import EmployeesScreen from './src/screens/EmployeesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { colors, radii, spacing } from './src/theme/tokens';
import type { BookReadingDTO, EmployeeDTO } from './src/types/dashboard';

type TabKey = 'overview' | 'log' | 'employees' | 'settings';

function MainApp() {
  const {
    data,
    loading,
    refreshing,
    error,
    isSynced,
    lastSyncedAt,
    refresh,
    syncNow,
  } = useRealtimeDashboard();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string>('ALL');

  // Modals
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookReadingDTO | null>(null);
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDTO | null>(null);

  const openLogBookForEmployee = (emp: {
    employeeName: string;
    employeeId: string;
    department: string;
  }) => {
    setEditingBook({
      _id: '',
      employeeName: emp.employeeName,
      employeeId: emp.employeeId,
      department: emp.department,
      bookTitle: '',
      author: '',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: null,
      totalPages: 0,
      pagesRead: 0,
      percentComplete: 0,
      status: 'Reading',
      presentation: '-',
      remarks: '',
      daysTaken: null,
    });
    setBookModalOpen(true);
  };

  const drillDownEmployee = (name: string) => {
    setSelectedEmployeeFilter(name);
    setActiveTab('log');
  };

  const headerTitle =
    activeTab === 'overview'
      ? 'UrbanGaon MIS'
      : activeTab === 'log'
      ? 'Book Reading Log'
      : activeTab === 'employees'
      ? 'Employees'
      : 'Settings & SOP';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <HeaderBar
        title={headerTitle}
        isSynced={isSynced}
        dbMode={data?.dbInfo.mode}
        onSync={refresh}
        onAddBook={() => {
          setEditingBook(null);
          setBookModalOpen(true);
        }}
      />

      <View style={styles.body}>
        {loading && !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.navy} />
            <Text style={styles.loadingText}>Syncing with MongoDB Atlas...</Text>
          </View>
        ) : error && !data ? (
          <View style={styles.center}>
            <Text style={styles.errorTitle}>Connection Error</Text>
            <Text style={styles.errorSub}>{error}</Text>
            <TouchableOpacity onPress={refresh} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Retry Sync</Text>
            </TouchableOpacity>
          </View>
        ) : data ? (
          <>
            {activeTab === 'overview' && (
              <OverviewScreen
                data={data}
                refreshing={refreshing}
                onRefresh={refresh}
                onSelectEmployee={drillDownEmployee}
              />
            )}

            {activeTab === 'log' && (
              <ReadingLogScreen
                data={data}
                refreshing={refreshing}
                onRefresh={refresh}
                onSyncNow={syncNow}
                selectedEmployeeFilter={selectedEmployeeFilter}
                onClearEmployeeFilter={() => setSelectedEmployeeFilter('ALL')}
                onEditBook={book => {
                  setEditingBook(book);
                  setBookModalOpen(true);
                }}
                onAddBookForEmployee={openLogBookForEmployee}
              />
            )}

            {activeTab === 'employees' && (
              <EmployeesScreen
                data={data}
                refreshing={refreshing}
                onRefresh={refresh}
                onAddEmployee={() => {
                  setEditingEmployee(null);
                  setEmpModalOpen(true);
                }}
                onEditEmployee={emp => {
                  setEditingEmployee(emp);
                  setEmpModalOpen(true);
                }}
                onViewEmployeeBooks={drillDownEmployee}
                onLogBookForEmployee={openLogBookForEmployee}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsScreen
                data={data}
                lastSyncedAt={lastSyncedAt}
                onSyncNow={syncNow}
              />
            )}
          </>
        ) : null}
      </View>

      {/* Bottom Tab Navigation */}
      <View style={styles.tabBar}>
        <TabButton
          label="Overview"
          active={activeTab === 'overview'}
          icon={
            <LayoutDashboard
              size={20}
              color={activeTab === 'overview' ? colors.navy : colors.textMuted}
            />
          }
          onPress={() => setActiveTab('overview')}
        />
        <TabButton
          label="Log"
          badge={data?.summary.totalBooksLogged}
          active={activeTab === 'log'}
          icon={
            <ListChecks
              size={20}
              color={activeTab === 'log' ? colors.navy : colors.textMuted}
            />
          }
          onPress={() => setActiveTab('log')}
        />
        <TabButton
          label="Team"
          badge={data?.summary.totalEmployees}
          active={activeTab === 'employees'}
          icon={
            <Users
              size={20}
              color={activeTab === 'employees' ? colors.navy : colors.textMuted}
            />
          }
          onPress={() => setActiveTab('employees')}
        />
        <TabButton
          label="Settings"
          active={activeTab === 'settings'}
          icon={
            <Settings
              size={20}
              color={activeTab === 'settings' ? colors.navy : colors.textMuted}
            />
          }
          onPress={() => setActiveTab('settings')}
        />
      </View>

      {/* Modals */}
      <BookFormModal
        visible={bookModalOpen}
        onClose={() => {
          setBookModalOpen(false);
          setEditingBook(null);
        }}
        onSaved={syncNow}
        employees={data?.employees || []}
        initialBook={editingBook}
      />

      <EmployeeFormModal
        visible={empModalOpen}
        onClose={() => {
          setEmpModalOpen(false);
          setEditingEmployee(null);
        }}
        onSaved={syncNow}
        initialEmployee={editingEmployee}
      />
    </SafeAreaView>
  );
}

function TabButton({
  label,
  icon,
  active,
  badge,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.tabBtn}>
      <View style={styles.tabIconWrap}>
        {icon}
        {badge !== undefined && badge > 0 && (
          <View style={[styles.tabBadge, active && styles.tabBadgeActive]}>
            <Text style={styles.tabBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  body: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: 10,
  },
  loadingText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  errorTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  errorSub: { fontSize: 12, color: colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    marginTop: 6,
    backgroundColor: colors.navy,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  retryBtnText: { fontSize: 13, fontWeight: '600', color: colors.white },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabIconWrap: { position: 'relative' },
  tabBadge: {
    position: 'absolute',
    top: -5,
    right: -14,
    backgroundColor: colors.textMuted,
    borderRadius: radii.full,
    minWidth: 16,
    height: 15,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeActive: { backgroundColor: colors.navy },
  tabBadgeText: { fontSize: 9, fontWeight: '700', color: colors.white },
  tabLabel: { fontSize: 10, fontWeight: '600', color: colors.textMuted },
  tabLabelActive: { color: colors.navy },
});

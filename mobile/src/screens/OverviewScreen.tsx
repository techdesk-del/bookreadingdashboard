import React from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import KpiGrid from '../components/KpiGrid';
import EmployeeCharts from '../components/EmployeeCharts';
import { colors, radii, spacing } from '../theme/tokens';
import type { DashboardPayload } from '../types/dashboard';

interface OverviewScreenProps {
  data: DashboardPayload;
  refreshing: boolean;
  onRefresh: () => void;
  onSelectEmployee: (employeeName: string) => void;
}

export default function OverviewScreen({
  data,
  refreshing,
  onRefresh,
  onSelectEmployee,
}: OverviewScreenProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.navy}
        />
      }
    >
      <KpiGrid summary={data.summary} />

      <EmployeeCharts
        employeeSummaries={data.employeeSummaries}
        departmentSummaries={data.departmentSummaries}
      />

      {/* Employee-wise MIS Summary */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Employee-wise MIS Summary</Text>
          <Text style={styles.sectionSub}>Tap any employee to view their books</Text>
        </View>

        {data.employeeSummaries.map((emp, idx) => (
          <TouchableOpacity
            key={emp.employeeName}
            activeOpacity={0.7}
            onPress={() => onSelectEmployee(emp.employeeName)}
            style={[styles.empRow, idx > 0 && styles.empRowBorder]}
          >
            <View style={styles.empLeft}>
              <Text style={styles.empName}>{emp.employeeName}</Text>
              <Text style={styles.empMeta}>
                {[emp.employeeId, emp.department].filter(Boolean).join(' / ') || 'Unassigned'}
              </Text>
              {emp.currentlyReading.length > 0 && (
                <Text style={styles.readingNow} numberOfLines={1}>
                  Reading: {emp.currentlyReading.join(', ')}
                </Text>
              )}
            </View>

            <View style={styles.empRight}>
              <View style={styles.statPills}>
                <View style={styles.pillNeutral}>
                  <Text style={styles.pillNeutralText}>{emp.totalBooks}b</Text>
                </View>
                <View style={styles.pillEmerald}>
                  <Text style={styles.pillEmeraldText}>{emp.completed} done</Text>
                </View>
              </View>
              <Text style={styles.pagesText}>
                {emp.totalPagesRead.toLocaleString()} pgs
                {emp.avgDaysPerBook !== null ? ` • ${emp.avgDaysPerBook}d avg` : ''}
              </Text>
            </View>

            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  sectionHeader: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  sectionSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  empRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  empRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  empLeft: { flex: 1 },
  empName: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  empMeta: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  readingNow: {
    fontSize: 11,
    color: colors.blue,
    fontWeight: '500',
    marginTop: 3,
  },
  empRight: { alignItems: 'flex-end', gap: 4 },
  statPills: { flexDirection: 'row', gap: 5 },
  pillNeutral: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  pillNeutralText: { fontSize: 10, fontWeight: '700', color: colors.textPrimary },
  pillEmerald: {
    backgroundColor: colors.emeraldLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  pillEmeraldText: { fontSize: 10, fontWeight: '700', color: colors.emeraldDark },
  pagesText: { fontSize: 10, color: colors.textSecondary },
});

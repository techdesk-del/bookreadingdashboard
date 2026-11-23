import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';
import type {
  DepartmentSummaryDTO,
  EmployeeSummaryDTO,
} from '../types/dashboard';

interface EmployeeChartsProps {
  employeeSummaries: EmployeeSummaryDTO[];
  departmentSummaries: DepartmentSummaryDTO[];
}

export default function EmployeeCharts({
  employeeSummaries,
  departmentSummaries,
}: EmployeeChartsProps) {
  const activeReaders = employeeSummaries.filter(e => e.totalBooks > 0).slice(0, 8);
  const maxBooks = Math.max(1, ...activeReaders.map(e => e.totalBooks));

  const activeDepts = departmentSummaries.filter(d => d.books > 0);
  const maxDeptPages = Math.max(1, ...activeDepts.map(d => d.pagesRead));

  return (
    <View style={styles.wrapper}>
      {/* Books per Employee Horizontal Stacked Bar Chart */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.cardTitle}>Books by Employee</Text>
            <Text style={styles.cardSub}>Completed vs. In Progress</Text>
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.teal }]} />
              <Text style={styles.legendText}>Done</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.blue }]} />
              <Text style={styles.legendText}>Reading</Text>
            </View>
          </View>
        </View>

        <View style={styles.barList}>
          {activeReaders.map(emp => {
            const compPct = (emp.completed / maxBooks) * 100;
            const progPct = (emp.inProgress / maxBooks) * 100;
            return (
              <View key={emp.employeeName} style={styles.barRow}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barName} numberOfLines={1}>
                    {emp.employeeName}
                  </Text>
                  <Text style={styles.barCount}>
                    {emp.completed} done • {emp.inProgress} active ({emp.totalBooks})
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  {emp.completed > 0 && (
                    <View
                      style={[
                        styles.barSeg,
                        { width: `${compPct}%`, backgroundColor: colors.teal },
                      ]}
                    />
                  )}
                  {emp.inProgress > 0 && (
                    <View
                      style={[
                        styles.barSeg,
                        { width: `${progPct}%`, backgroundColor: colors.blue },
                      ]}
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Department Reading Footprint */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.cardTitle}>Department Footprint</Text>
            <Text style={styles.cardSub}>Pages read across active departments</Text>
          </View>
          <Text style={styles.badgeText}>{activeDepts.length} depts</Text>
        </View>

        <View style={styles.deptGrid}>
          {activeDepts.map(dept => {
            const pct = Math.max(8, Math.round((dept.pagesRead / maxDeptPages) * 100));
            return (
              <View key={dept.department} style={styles.deptTile}>
                <View style={styles.deptTop}>
                  <Text style={styles.deptName} numberOfLines={1}>
                    {dept.department}
                  </Text>
                  <Text style={styles.deptBooks}>{dept.books}b</Text>
                </View>
                <Text style={styles.deptPages}>{dept.pagesRead.toLocaleString()}</Text>
                <Text style={styles.deptSub}>pages • {dept.completed} done</Text>
                <View style={styles.deptTrack}>
                  <View style={[styles.deptFill, { width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  legend: {
    flexDirection: 'row',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  barList: {
    gap: spacing.md,
  },
  barRow: {
    gap: 4,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barName: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  barCount: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  barTrack: {
    flexDirection: 'row',
    height: 10,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  barSeg: {
    height: 10,
  },
  deptGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  deptTile: {
    width: '48.4%',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  deptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deptName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 4,
  },
  deptBooks: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  deptPages: {
    marginTop: 6,
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  deptSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  deptTrack: {
    marginTop: 8,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
  deptFill: {
    height: 5,
    backgroundColor: colors.blue,
    borderRadius: radii.full,
  },
});

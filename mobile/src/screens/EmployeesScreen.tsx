import React from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Plus, Pencil, BookOpen } from 'lucide-react-native';
import { colors, radii, spacing } from '../theme/tokens';
import type { DashboardPayload, EmployeeDTO } from '../types/dashboard';

interface EmployeesScreenProps {
  data: DashboardPayload;
  refreshing: boolean;
  onRefresh: () => void;
  onAddEmployee: () => void;
  onEditEmployee: (emp: EmployeeDTO) => void;
  onViewEmployeeBooks: (name: string) => void;
  onLogBookForEmployee: (emp: {
    employeeName: string;
    employeeId: string;
    department: string;
  }) => void;
}

export default function EmployeesScreen({
  data,
  refreshing,
  onRefresh,
  onAddEmployee,
  onEditEmployee,
  onViewEmployeeBooks,
  onLogBookForEmployee,
}: EmployeesScreenProps) {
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
      <View style={styles.topRow}>
        <View>
          <Text style={styles.heading}>
            Registered Employees ({data.employeeSummaries.length})
          </Text>
          <Text style={styles.sub}>Active readers & pending team members</Text>
        </View>
        <TouchableOpacity onPress={onAddEmployee} style={styles.addBtn}>
          <Plus size={14} color={colors.white} />
          <Text style={styles.addBtnText}>Employee</Text>
        </TouchableOpacity>
      </View>

      {data.employeeSummaries.map(emp => {
        const empDoc = data.employees.find(e => e.name === emp.employeeName) || null;
        return (
          <View key={emp.employeeName} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.infoCol}>
                <Text style={styles.name}>{emp.employeeName}</Text>
                <Text style={styles.meta}>
                  {[emp.employeeId, emp.department].filter(Boolean).join(' • ') ||
                    'Department not assigned'}
                </Text>
              </View>
              {empDoc && (
                <TouchableOpacity
                  onPress={() => onEditEmployee(empDoc)}
                  style={styles.editBtn}
                >
                  <Pencil size={14} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.statsBox}>
              <View style={styles.statCell}>
                <Text style={styles.statVal}>{emp.totalBooks}</Text>
                <Text style={styles.statLbl}>Books</Text>
              </View>
              <View style={styles.statCell}>
                <Text style={[styles.statVal, { color: colors.emeraldDark }]}>
                  {emp.completed}
                </Text>
                <Text style={styles.statLbl}>Completed</Text>
              </View>
              <View style={styles.statCell}>
                <Text style={styles.statVal}>{emp.totalPagesRead.toLocaleString()}</Text>
                <Text style={styles.statLbl}>Pages</Text>
              </View>
            </View>

            {emp.currentlyReading.length > 0 && (
              <View style={styles.readingBanner}>
                <BookOpen size={13} color={colors.blue} />
                <Text style={styles.readingText} numberOfLines={1}>
                  Reading: {emp.currentlyReading.join(', ')}
                </Text>
              </View>
            )}

            <View style={styles.cardFooter}>
              <TouchableOpacity onPress={() => onViewEmployeeBooks(emp.employeeName)}>
                <Text style={styles.linkBlue}>View Log ({emp.totalBooks})</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  onLogBookForEmployee({
                    employeeName: emp.employeeName,
                    employeeId: emp.employeeId,
                    department: emp.department,
                  })
                }
              >
                <Text style={styles.linkDark}>+ Log Book</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  sub: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.navy,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  addBtnText: { fontSize: 12, fontWeight: '600', color: colors.white },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  infoCol: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  editBtn: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
  },
  statsBox: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingVertical: 10,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  statLbl: { fontSize: 10, color: colors.textSecondary, marginTop: 2 },
  readingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.blueLight,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  readingText: { flex: 1, fontSize: 11, fontWeight: '600', color: colors.blue },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: spacing.sm + 2,
  },
  linkBlue: { fontSize: 12, fontWeight: '600', color: colors.blue },
  linkDark: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
});

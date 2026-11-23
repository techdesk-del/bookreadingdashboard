import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Users,
  FileText,
  Award,
} from 'lucide-react-native';
import { colors, radii, spacing } from '../theme/tokens';
import type { DashboardSummaryDTO } from '../types/dashboard';

interface KpiGridProps {
  summary: DashboardSummaryDTO;
}

export default function KpiGrid({ summary }: KpiGridProps) {
  const participationPct = Math.round(
    (summary.uniqueParticipatingEmployees / Math.max(1, summary.totalEmployees)) * 100
  );

  const cards = [
    {
      label: 'Total Books',
      value: String(summary.totalBooksLogged),
      sub: `${summary.booksPresented} presented`,
      color: colors.textPrimary,
      icon: <BookOpen size={15} color={colors.textSecondary} />,
    },
    {
      label: 'Completed',
      value: String(summary.booksCompleted),
      sub: `${summary.completionRate}% rate`,
      color: colors.emeraldDark,
      icon: <CheckCircle2 size={15} color={colors.emerald} />,
    },
    {
      label: 'In Progress',
      value: String(summary.booksInProgress),
      sub: `${summary.booksDropped} dropped`,
      color: colors.blue,
      icon: <Clock size={15} color={colors.blue} />,
    },
    {
      label: 'Active Readers',
      value: `${summary.uniqueParticipatingEmployees}/${summary.totalEmployees}`,
      sub: `${participationPct}% active`,
      color: colors.textPrimary,
      icon: <Users size={15} color={colors.blue} />,
    },
    {
      label: 'Pages Read',
      value: summary.totalPagesRead.toLocaleString(),
      sub: 'All employees',
      color: colors.textPrimary,
      icon: <FileText size={15} color={colors.textSecondary} />,
    },
    {
      label: 'Avg Days / Book',
      value: summary.avgDaysToFinish ? `${summary.avgDaysToFinish}d` : '—',
      sub: 'Completed books',
      color: colors.textPrimary,
      icon: <Award size={15} color={colors.amber} />,
    },
  ];

  return (
    <View style={styles.grid}>
      {cards.map(card => (
        <View key={card.label} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.label}>{card.label}</Text>
            <View style={styles.iconWrap}>{card.icon}</View>
          </View>
          <Text style={[styles.value, { color: card.color }]}>{card.value}</Text>
          <Text style={styles.sub}>{card.sub}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  card: {
    width: '48.2%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    marginTop: spacing.sm,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sub: {
    marginTop: 2,
    fontSize: 11,
    color: colors.textMuted,
  },
});

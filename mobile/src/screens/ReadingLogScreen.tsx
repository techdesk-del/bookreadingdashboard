import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { Search, Plus, Pencil, Trash2, X } from 'lucide-react-native';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme/tokens';
import type {
  BookReadingDTO,
  DashboardPayload,
  ReadingStatus,
} from '../types/dashboard';

interface ReadingLogScreenProps {
  data: DashboardPayload;
  refreshing: boolean;
  onRefresh: () => void;
  onSyncNow: () => void;
  selectedEmployeeFilter: string;
  onClearEmployeeFilter: () => void;
  onEditBook: (book: BookReadingDTO) => void;
  onAddBookForEmployee: (employee: {
    employeeName: string;
    employeeId: string;
    department: string;
  }) => void;
}

const STATUS_FILTERS = ['ALL', 'Reading', 'Completed', 'Dropped'] as const;

export default function ReadingLogScreen({
  data,
  refreshing,
  onRefresh,
  onSyncNow,
  selectedEmployeeFilter,
  onClearEmployeeFilter,
  onEditBook,
  onAddBookForEmployee,
}: ReadingLogScreenProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.books.filter(b => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (selectedEmployeeFilter !== 'ALL' && b.employeeName !== selectedEmployeeFilter) {
        return false;
      }
      if (q) {
        const hay = `${b.bookTitle} ${b.author} ${b.employeeName} ${b.employeeId} ${b.department} ${b.remarks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.books, search, statusFilter, selectedEmployeeFilter]);

  // Group books per employee so each employee name appears ONCE with all their books stacked inside
  const employeeGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        employeeName: string;
        employeeId: string;
        department: string;
        books: BookReadingDTO[];
      }
    >();

    for (const book of filteredBooks) {
      let group = map.get(book.employeeName);
      if (!group) {
        group = {
          employeeName: book.employeeName,
          employeeId: book.employeeId,
          department: book.department,
          books: [],
        };
        map.set(book.employeeName, group);
      } else {
        if (!group.employeeId && book.employeeId) group.employeeId = book.employeeId;
        if (!group.department && book.department) group.department = book.department;
      }
      group.books.push(book);
    }

    const list = [...map.values()];
    for (const g of list) {
      g.books.sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
    }
    list.sort((a, b) => {
      if (b.books.length !== a.books.length) return b.books.length - a.books.length;
      return a.employeeName.localeCompare(b.employeeName);
    });
    return list;
  }, [filteredBooks]);

  const handleCycleStatus = async (book: BookReadingDTO) => {
    const order: ReadingStatus[] = ['Reading', 'Completed', 'Dropped'];
    const next = order[(order.indexOf(book.status) + 1) % order.length];
    const patch: Partial<BookReadingDTO> = { status: next };
    if (next === 'Completed' && book.totalPages > 0) {
      patch.pagesRead = book.totalPages;
      if (!book.endDate) patch.endDate = new Date().toISOString().slice(0, 10);
    }
    try {
      await api.updateBook(book._id, patch);
      onSyncNow();
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleTogglePresentation = async (book: BookReadingDTO) => {
    const next = book.presentation === 'Done' ? '-' : 'Done';
    try {
      await api.updateBook(book._id, { presentation: next });
      onSyncNow();
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleDelete = (book: BookReadingDTO) => {
    Alert.alert(
      'Delete Book Log',
      `Remove "${book.bookTitle}" (${book.employeeName})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteBook(book._id);
              onSyncNow();
            } catch (err) {
              Alert.alert('Delete Failed', err instanceof Error ? err.message : 'Error');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Search + Status Filters */}
      <View style={styles.filterBar}>
        <View style={styles.searchWrap}>
          <Search size={15} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search book, author, employee..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={15} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {STATUS_FILTERS.map(st => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {st === 'ALL' ? 'All' : st}
                </Text>
              </TouchableOpacity>
            );
          })}

          {selectedEmployeeFilter !== 'ALL' && (
            <TouchableOpacity onPress={onClearEmployeeFilter} style={styles.activeEmpChip}>
              <Text style={styles.activeEmpChipText}>{selectedEmployeeFilter}</Text>
              <X size={12} color={colors.blue} />
            </TouchableOpacity>
          )}
        </ScrollView>

        <Text style={styles.countMeta}>
          Showing {filteredBooks.length} books across {employeeGroups.length}{' '}
          {employeeGroups.length === 1 ? 'employee' : 'employees'}
        </Text>
      </View>

      {/* Grouped Employee Book Cards */}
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
        {employeeGroups.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No reading logs match your current filters.</Text>
          </View>
        ) : (
          employeeGroups.map((group, groupIdx) => {
            const doneCount = group.books.filter(b => b.status === 'Completed').length;
            return (
              <View key={group.employeeName} style={styles.groupCard}>
                {/* Employee Group Header (Name shown ONCE) */}
                <View style={styles.groupHeader}>
                  <View style={styles.groupHeaderLeft}>
                    <View style={styles.indexBadge}>
                      <Text style={styles.indexText}>{groupIdx + 1}</Text>
                    </View>
                    <View style={styles.groupTitleWrap}>
                      <Text style={styles.groupEmpName}>{group.employeeName}</Text>
                      <Text style={styles.groupEmpMeta}>
                        {[group.employeeId, group.department].filter(Boolean).join(' / ') || '—'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.groupHeaderRight}>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>
                        {group.books.length}b • {doneCount}✓
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        onAddBookForEmployee({
                          employeeName: group.employeeName,
                          employeeId: group.employeeId,
                          department: group.department,
                        })
                      }
                      style={styles.addSmallBtn}
                    >
                      <Plus size={13} color={colors.blue} />
                      <Text style={styles.addSmallText}>Book</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Stacked Books for this Employee */}
                {group.books.map((book, bIdx) => {
                  const statusStyle =
                    book.status === 'Completed'
                      ? { bg: colors.emeraldLight, border: colors.emeraldBorder, text: colors.emeraldDark }
                      : book.status === 'Dropped'
                      ? { bg: colors.roseLight, border: colors.roseBorder, text: colors.rose }
                      : { bg: colors.blueLight, border: colors.blueBorder, text: colors.blue };

                  return (
                    <View
                      key={book._id}
                      style={[styles.bookItem, bIdx > 0 && styles.bookItemBorder]}
                    >
                      <View style={styles.bookTopRow}>
                        <View style={styles.bookTitleCol}>
                          <Text style={styles.bookTitle}>{book.bookTitle}</Text>
                          <Text style={styles.bookAuthor}>
                            {book.author || 'Unknown author'}
                          </Text>
                        </View>
                        <View style={styles.bookActions}>
                          <TouchableOpacity
                            onPress={() => onEditBook(book)}
                            style={styles.actionIcon}
                          >
                            <Pencil size={14} color={colors.textSecondary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDelete(book)}
                            style={styles.actionIcon}
                          >
                            <Trash2 size={14} color={colors.rose} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {book.remarks ? (
                        <Text style={styles.remarks}>“{book.remarks}”</Text>
                      ) : null}

                      {/* Progress Bar */}
                      <View style={styles.progressBlock}>
                        <View style={styles.progressLabels}>
                          <Text style={styles.progressMeta}>
                            {book.pagesRead} / {book.totalPages} pages
                          </Text>
                          <Text style={styles.progressPct}>{book.percentComplete}%</Text>
                        </View>
                        <ProgressBar percent={book.percentComplete} status={book.status} />
                      </View>

                      {/* Bottom Metadata + Quick Live Toggles */}
                      <View style={styles.bookFooter}>
                        <View style={styles.badgeGroup}>
                          <TouchableOpacity
                            onPress={() => handleCycleStatus(book)}
                            style={[
                              styles.statusPill,
                              { backgroundColor: statusStyle.bg, borderColor: statusStyle.border },
                            ]}
                          >
                            <Text style={[styles.statusPillText, { color: statusStyle.text }]}>
                              {book.status}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => handleTogglePresentation(book)}
                            style={[
                              styles.presPill,
                              book.presentation === 'Done' && styles.presPillDone,
                            ]}
                          >
                            <Text
                              style={[
                                styles.presPillText,
                                book.presentation === 'Done' && styles.presPillTextDone,
                              ]}
                            >
                              {book.presentation === 'Done' ? 'Presented ✓' : 'Presentation: -'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        <Text style={styles.dateMeta}>
                          {book.daysTaken !== null ? `${book.daysTaken}d` : book.startDate || '—'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    height: 38,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: colors.textPrimary },
  chipsRow: { gap: 8, paddingVertical: 2 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
  },
  filterChipActive: { backgroundColor: colors.navy },
  filterChipText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  filterChipTextActive: { color: colors.white },
  activeEmpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: colors.blueLight,
    borderWidth: 1,
    borderColor: colors.blueBorder,
  },
  activeEmpChipText: { fontSize: 11, fontWeight: '600', color: colors.blue },
  countMeta: { fontSize: 11, color: colors.textMuted, fontWeight: '500' },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 32,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: colors.textSecondary },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  groupHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  indexBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: { fontSize: 11, fontWeight: '700', color: colors.white },
  groupTitleWrap: { flex: 1 },
  groupEmpName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  groupEmpMeta: { fontSize: 11, color: colors.textSecondary },
  groupHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  countBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  countBadgeText: { fontSize: 10, fontWeight: '700', color: colors.textPrimary },
  addSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.blueLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  addSmallText: { fontSize: 11, fontWeight: '600', color: colors.blue },
  bookItem: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    gap: 8,
  },
  bookItemBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  bookTopRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  bookTitleCol: { flex: 1 },
  bookTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  bookAuthor: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  bookActions: { flexDirection: 'row', gap: 6 },
  actionIcon: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
  },
  remarks: { fontSize: 11, fontStyle: 'italic', color: colors.textSecondary },
  progressBlock: { gap: 4 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressMeta: { fontSize: 11, color: colors.textSecondary },
  progressPct: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  bookFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  badgeGroup: { flexDirection: 'row', gap: 6 },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  presPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
  },
  presPillDone: {
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: colors.tealBorder,
  },
  presPillText: { fontSize: 10, fontWeight: '600', color: colors.textSecondary },
  presPillTextDone: { color: colors.teal },
  dateMeta: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
});

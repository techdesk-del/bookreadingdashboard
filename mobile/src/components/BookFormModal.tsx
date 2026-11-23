import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { X } from 'lucide-react-native';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme/tokens';
import type {
  BookReadingDTO,
  EmployeeDTO,
  PresentationStatus,
  ReadingStatus,
} from '../types/dashboard';

interface BookFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  employees: EmployeeDTO[];
  initialBook?: BookReadingDTO | null;
}

const STATUSES: ReadingStatus[] = ['Reading', 'Completed', 'Dropped'];

export default function BookFormModal({
  visible,
  onClose,
  onSaved,
  employees,
  initialBook,
}: BookFormModalProps) {
  const [employeeName, setEmployeeName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalPages, setTotalPages] = useState('');
  const [pagesRead, setPagesRead] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('Reading');
  const [presentation, setPresentation] = useState<PresentationStatus>('-');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isEdit = Boolean(initialBook?._id);

  useEffect(() => {
    if (!visible) return;
    setError('');
    if (initialBook) {
      setEmployeeName(initialBook.employeeName);
      setEmployeeId(initialBook.employeeId);
      setDepartment(initialBook.department);
      setBookTitle(initialBook.bookTitle);
      setAuthor(initialBook.author);
      setStartDate(initialBook.startDate || new Date().toISOString().slice(0, 10));
      setEndDate(initialBook.endDate || '');
      setTotalPages(initialBook.totalPages ? String(initialBook.totalPages) : '');
      setPagesRead(String(initialBook.pagesRead ?? '0'));
      setStatus(initialBook.status);
      setPresentation(initialBook.presentation);
      setRemarks(initialBook.remarks || '');
    } else {
      setEmployeeName('');
      setEmployeeId('');
      setDepartment('');
      setBookTitle('');
      setAuthor('');
      setStartDate(new Date().toISOString().slice(0, 10));
      setEndDate('');
      setTotalPages('');
      setPagesRead('0');
      setStatus('Reading');
      setPresentation('-');
      setRemarks('');
    }
  }, [visible, initialBook]);

  const handlePickEmployee = (emp: EmployeeDTO) => {
    setEmployeeName(emp.name);
    setEmployeeId(emp.employeeId);
    setDepartment(emp.department);
  };

  const handleStatusPress = (nextStatus: ReadingStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'Completed' && totalPages) {
      setPagesRead(totalPages);
      if (!endDate) setEndDate(new Date().toISOString().slice(0, 10));
    }
  };

  const handleSubmit = async () => {
    if (!employeeName.trim() || !bookTitle.trim()) {
      setError('Employee Name and Book Title are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        employeeName: employeeName.trim(),
        employeeId: employeeId.trim(),
        department: department.trim(),
        bookTitle: bookTitle.trim(),
        author: author.trim(),
        startDate: startDate.trim() || null,
        endDate: endDate.trim() || null,
        totalPages: Number(totalPages) || 0,
        pagesRead: Number(pagesRead) || 0,
        status,
        presentation,
        remarks: remarks.trim(),
      };

      if (isEdit && initialBook) {
        await api.updateBook(initialBook._id, payload);
      } else {
        await api.createBook(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  const pct =
    Number(totalPages) > 0
      ? Math.min(100, Math.round((Number(pagesRead || 0) / Number(totalPages)) * 100))
      : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              {isEdit ? 'Edit Book Reading Entry' : 'Log New Book Reading'}
            </Text>
            <Text style={styles.headerSub}>Syncs live to MongoDB Atlas</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Quick employee chips */}
          {!isEdit && employees.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>Quick Select Employee</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {employees.map(emp => {
                  const selected = emp.name === employeeName;
                  return (
                    <TouchableOpacity
                      key={emp._id}
                      onPress={() => handlePickEmployee(emp)}
                      style={[styles.chip, selected && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                        {emp.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.label}>Employee Name *</Text>
            <TextInput
              value={employeeName}
              onChangeText={setEmployeeName}
              placeholder="e.g. Yudhister Tiwari"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>Employee ID</Text>
              <TextInput
                value={employeeId}
                onChangeText={setEmployeeId}
                placeholder="UG00013"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={styles.half}>
              <Text style={styles.label}>Department</Text>
              <TextInput
                value={department}
                onChangeText={setDepartment}
                placeholder="Sales & Operations"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Book Title *</Text>
            <TextInput
              value={bookTitle}
              onChangeText={setBookTitle}
              placeholder="e.g. Zero to One"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Author</Text>
            <TextInput
              value={author}
              onChangeText={setAuthor}
              placeholder="e.g. Peter Thiel"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                placeholder="2026-11-23"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={styles.half}>
              <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                placeholder="Optional"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>Total Pages</Text>
              <TextInput
                value={totalPages}
                onChangeText={setTotalPages}
                keyboardType="numeric"
                placeholder="250"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={styles.half}>
              <Text style={styles.label}>Pages Read ({pct}%)</Text>
              <TextInput
                value={pagesRead}
                onChangeText={setPagesRead}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.segmentRow}>
              {STATUSES.map(st => {
                const active = status === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => handleStatusPress(st)}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Team Presentation</Text>
            <View style={styles.segmentRow}>
              {(['-', 'Done'] as PresentationStatus[]).map(pr => {
                const active = presentation === pr;
                return (
                  <TouchableOpacity
                    key={pr}
                    onPress={() => setPresentation(pr)}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {pr === 'Done' ? 'Done' : 'Pending (-)'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Remarks / Key Takeaway</Text>
            <TextInput
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={3}
              placeholder="Key takeaway, target finish date, or notes..."
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.textArea]}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={saving}
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.saveBtnText}>
                {isEdit ? 'Save Changes' : 'Add Book Log'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  headerSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  closeBtn: {
    padding: 6,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  body: { flex: 1 },
  bodyContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  errorBox: {
    backgroundColor: colors.roseLight,
    borderWidth: 1,
    borderColor: colors.roseBorder,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: { color: colors.rose, fontSize: 12, fontWeight: '600' },
  section: { gap: 6 },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  textArea: { minHeight: 74, textAlignVertical: 'top' },
  chipScroll: { flexGrow: 0 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.textPrimary },
  chipTextActive: { color: colors.white },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  segmentText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  segmentTextActive: { color: colors.white },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.lg,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  saveBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 14, fontWeight: '600', color: colors.white },
});

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X } from 'lucide-react-native';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme/tokens';
import type { EmployeeDTO } from '../types/dashboard';

interface EmployeeFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialEmployee?: EmployeeDTO | null;
}

export default function EmployeeFormModal({
  visible,
  onClose,
  onSaved,
  initialEmployee,
}: EmployeeFormModalProps) {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setError('');
    if (initialEmployee) {
      setName(initialEmployee.name);
      setEmployeeId(initialEmployee.employeeId);
      setDepartment(initialEmployee.department);
    } else {
      setName('');
      setEmployeeId('');
      setDepartment('');
    }
  }, [visible, initialEmployee]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Employee name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.saveEmployee({
        name: name.trim(),
        employeeId: employeeId.trim(),
        department: department.trim(),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {initialEmployee ? 'Edit Employee Profile' : 'Add Employee'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                editable={!initialEmployee}
                placeholder="e.g. Ananya Sharma"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, initialEmployee && styles.inputDisabled]}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Employee ID</Text>
              <TextInput
                value={employeeId}
                onChangeText={setEmployeeId}
                placeholder="e.g. UG00045"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Department / Role</Text>
              <TextInput
                value={department}
                onChangeText={setDepartment}
                placeholder="e.g. Legal, Talent, Engineering"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={saving}
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.saveText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  closeBtn: { padding: 4 },
  body: { padding: spacing.lg, gap: spacing.md },
  errorBox: {
    backgroundColor: colors.roseLight,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  errorText: { fontSize: 12, color: colors.rose, fontWeight: '600' },
  field: { gap: 5 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  inputDisabled: { backgroundColor: colors.surfaceMuted, color: colors.textSecondary },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
  },
  cancelText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  saveBtn: {
    flex: 2,
    paddingVertical: 11,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
    alignItems: 'center',
  },
  saveText: { fontSize: 13, fontWeight: '600', color: colors.white },
});

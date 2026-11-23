import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BookMarked, Plus, RefreshCw } from 'lucide-react-native';
import { colors, radii, spacing } from '../theme/tokens';

interface HeaderBarProps {
  title: string;
  subtitle?: string;
  isSynced: boolean;
  dbMode?: string;
  onSync: () => void;
  onAddBook: () => void;
}

export default function HeaderBar({
  title,
  subtitle,
  isSynced,
  dbMode,
  onSync,
  onAddBook,
}: HeaderBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.brandIcon}>
          <BookMarked size={18} color={colors.white} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isSynced ? colors.emerald : colors.amber },
              ]}
            />
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle || (isSynced ? `Live • ${dbMode || 'MongoDB'}` : 'Reconnecting...')}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={onSync}
          activeOpacity={0.7}
          style={styles.iconBtn}
          accessibilityLabel="Sync now"
        >
          <RefreshCw size={16} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onAddBook}
          activeOpacity={0.8}
          style={styles.primaryBtn}
        >
          <Plus size={15} color={colors.white} />
          <Text style={styles.primaryBtnText}>Log Book</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  subtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radii.md,
    gap: 4,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
});

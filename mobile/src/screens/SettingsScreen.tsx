import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import { Download, Database, RotateCcw, Globe } from 'lucide-react-native';
import { api } from '../services/api';
import { getApiBaseUrl, setApiBaseUrl } from '../config/env';
import { colors, radii, spacing } from '../theme/tokens';
import type { DashboardPayload } from '../types/dashboard';

interface SettingsScreenProps {
  data: DashboardPayload;
  lastSyncedAt: Date | null;
  onSyncNow: () => void;
}

export default function SettingsScreen({
  data,
  lastSyncedAt,
  onSyncNow,
}: SettingsScreenProps) {
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());

  const handleSaveServerUrl = () => {
    if (!serverUrl.trim().startsWith('http')) {
      Alert.alert('Invalid URL', 'Enter a valid http:// or https:// URL');
      return;
    }
    setApiBaseUrl(serverUrl);
    onSyncNow();
    Alert.alert('Server Updated', `Connected to ${getApiBaseUrl()}`);
  };

  const handleExportExcel = async () => {
    const url = api.getExcelExportUrl();
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Export URL', url);
    }
  };

  const handleResetSeed = () => {
    Alert.alert(
      'Reset to Baseline Excel',
      'Restore MongoDB to the original UrbanGaon Excel dataset (15 employees, 35 books)?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.resetSeed();
              onSyncNow();
              Alert.alert('Done', 'Database restored to baseline dataset.');
            } catch (err) {
              Alert.alert('Reset Failed', err instanceof Error ? err.message : 'Error');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {/* Database & Sync Status */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Database size={16} color={colors.emerald} />
          <Text style={styles.cardTitle}>MongoDB & Live Sync</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Storage Engine</Text>
          <Text style={styles.infoValue}>{data.dbInfo.mode}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Connection</Text>
          <Text style={[styles.infoValue, { color: colors.emeraldDark }]}>
            {data.dbInfo.connected ? 'Connected' : 'Offline'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Last Synced</Text>
          <Text style={styles.infoValue}>
            {lastSyncedAt ? lastSyncedAt.toLocaleTimeString() : 'Just now'}
          </Text>
        </View>
      </View>

      {/* Excel Export & Data Actions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Excel Reports & Data</Text>
        <Text style={styles.cardSub}>
          Download live MIS workbooks (.xlsx) directly from MongoDB Atlas
        </Text>

        <TouchableOpacity onPress={handleExportExcel} style={styles.exportBtn}>
          <Download size={15} color={colors.white} />
          <Text style={styles.exportBtnText}>Download Live Excel (.xlsx)</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleResetSeed} style={styles.resetBtn}>
          <RotateCcw size={14} color={colors.textSecondary} />
          <Text style={styles.resetBtnText}>Reset to Baseline Excel Data</Text>
        </TouchableOpacity>
      </View>

      {/* Backend API Server Configuration */}
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Globe size={16} color={colors.blue} />
          <Text style={styles.cardTitle}>API Endpoint</Text>
        </View>
        <Text style={styles.cardSub}>
          Points to your deployed Vercel MERN backend (or local LAN server)
        </Text>
        <TextInput
          value={serverUrl}
          onChangeText={setServerUrl}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <TouchableOpacity onPress={handleSaveServerUrl} style={styles.saveUrlBtn}>
          <Text style={styles.saveUrlText}>Apply & Reconnect</Text>
        </TouchableOpacity>
      </View>

      {/* Office SOP */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>UrbanGaon Reading SOP</Text>
        <Text style={styles.sopItem}>
          1. Log each book with Title, Author, Start Date, Total Pages, and Pages Read.
        </Text>
        <Text style={styles.sopItem}>
          2. % Complete and Days Taken calculate automatically on the server.
        </Text>
        <Text style={styles.sopItem}>
          3. Keep End Date blank while still reading; use Remarks for target dates.
        </Text>
        <Text style={styles.sopItem}>
          4. Mark Presentation as Done once shared with the office team.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 10,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  cardSub: { fontSize: 12, color: colors.textSecondary },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  infoLabel: { fontSize: 12, color: colors.textSecondary },
  infoValue: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.emerald,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  exportBtnText: { fontSize: 13, fontWeight: '700', color: colors.white },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  resetBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  saveUrlBtn: {
    backgroundColor: colors.navy,
    paddingVertical: 11,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  saveUrlText: { fontSize: 13, fontWeight: '600', color: colors.white },
  sopItem: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
});

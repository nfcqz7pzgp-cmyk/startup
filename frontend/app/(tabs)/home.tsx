import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/stores/authStore';
import { useSessionStore } from '../../src/stores/sessionStore';
import api from '../../src/api/client';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

export default function Home() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { activeSession, setActiveSession } = useSessionStore();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sessionRes, statsRes] = await Promise.all([
        api.get('/api/sessions/active'),
        api.get('/api/stats'),
      ]);
      setActiveSession(sessionRes.data.session);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Load data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartGoal = () => {
    router.push('/goal-select');
  };

  const handleContinueSession = () => {
    if (activeSession) {
      router.push('/focus-mode');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'Guardian'}</Text>
          </View>
          <View style={styles.shieldContainer}>
            <Text style={styles.shield}>🛡️</Text>
          </View>
        </View>

        {/* Active Session Card */}
        {activeSession ? (
          <TouchableOpacity style={styles.activeSessionCard} onPress={handleContinueSession}>
            <View style={styles.sessionHeader}>
              <Ionicons name="time" size={24} color={colors.warning} />
              <Text style={styles.sessionBadge}>IN PROGRESS</Text>
            </View>
            <Text style={styles.sessionGoal}>{activeSession.goal_name}</Text>
            <Text style={styles.sessionDuration}>{activeSession.duration_minutes} minutes</Text>
            <TouchableOpacity style={styles.continueButton} onPress={handleContinueSession}>
              <Text style={styles.continueButtonText}>Continue Session</Text>
              <Ionicons name="arrow-forward" size={20} color={colors.surface} />
            </TouchableOpacity>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.startCard} onPress={handleStartGoal}>
            <Ionicons name="add-circle" size={48} color={colors.primary} />
            <Text style={styles.startTitle}>Start a Goal</Text>
            <Text style={styles.startSubtitle}>Choose a goal and begin your focus session</Text>
          </TouchableOpacity>
        )}

        {/* Stats */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Your Progress</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats?.streak_days || 0}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
              <Ionicons name="flame" size={32} color={colors.warning} />
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats?.total_sessions || 0}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
              <Ionicons name="checkmark-circle" size={32} color={colors.accent} />
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats?.total_photos_verified || 0}</Text>
              <Text style={styles.statLabel}>Photos Verified</Text>
              <Ionicons name="camera" size={32} color={colors.info} />
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{Math.floor((stats?.total_focus_minutes || 0) / 60)}h</Text>
              <Text style={styles.statLabel}>Focus Time</Text>
              <Ionicons name="time" size={32} color={colors.primary} />
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/(tabs)/activity')}>
            <Ionicons name="list" size={24} color={colors.primary} />
            <Text style={styles.actionText}>View Activity Log</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    ...typography.body,
    color: colors.textSecondary,
  },
  userName: {
    ...typography.h2,
    color: colors.primary,
  },
  shieldContainer: {
    backgroundColor: colors.surface,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shield: {
    fontSize: 32,
  },
  activeSessionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: colors.warning,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sessionBadge: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '700',
    marginLeft: 8,
  },
  sessionGoal: {
    ...typography.h2,
    color: colors.text,
    marginBottom: 4,
  },
  sessionDuration: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  continueButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    ...typography.button,
    color: colors.surface,
    marginRight: 8,
  },
  startCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  startTitle: {
    ...typography.h3,
    color: colors.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  startSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statsContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h1,
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  quickActions: {
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    marginLeft: 12,
  },
});

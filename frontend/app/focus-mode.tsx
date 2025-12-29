import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSessionStore } from '../src/stores/sessionStore';
import api from '../src/api/client';
import { colors } from '../src/theme/colors';
import { typography } from '../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

export default function FocusMode() {
  const router = useRouter();
  const { activeSession, setActiveSession } = useSessionStore();
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!activeSession) {
      router.replace('/(tabs)/home');
      return;
    }

    // Calculate time remaining
    const startTime = new Date(activeSession.start_time).getTime();
    const endTime = startTime + activeSession.duration_minutes * 60 * 1000;
    const now = Date.now();
    const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
    setTimeRemaining(remaining);

    // Timer
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleComplete = async () => {
    if (!activeSession) return;

    try {
      await api.post('/api/sessions/complete', {}, {
        params: { session_id: activeSession._id },
      });
      router.push('/photo-capture');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to complete session');
    }
  };

  if (!activeSession) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.shieldContainer}>
          <Text style={styles.shield}>🛡️</Text>
        </View>

        <Text style={styles.title}>Focus Mode Active</Text>
        <Text style={styles.goalName}>{activeSession.goal_name}</Text>

        <View style={styles.timerContainer}>
          <Text style={styles.timer}>{formatTime(timeRemaining)}</Text>
          <Text style={styles.timerLabel}>{completed ? 'Time\'s up!' : 'remaining'}</Text>
        </View>

        <View style={styles.messageContainer}>
          <Text style={styles.message}>
            {completed
              ? '✅ Great work! Now submit proof of your work.'
              : '💪 Stay focused. Your discipline is building.'}
          </Text>
        </View>

        {completed && (
          <TouchableOpacity style={styles.completeButton} onPress={handleComplete}>
            <Text style={styles.completeButtonText}>Submit Photo Proof</Text>
            <Ionicons name="camera" size={24} color={colors.surface} />
          </TouchableOpacity>
        )}

        <View style={styles.tips}>
          <Ionicons name="information-circle" size={20} color={colors.textSecondary} />
          <Text style={styles.tipsText}>
            You must complete the full duration and submit photo proof to earn credit.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shieldContainer: {
    backgroundColor: colors.surface,
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  shield: {
    fontSize: 56,
  },
  title: {
    ...typography.h2,
    color: colors.surface,
    marginBottom: 8,
  },
  goalName: {
    ...typography.bodyLarge,
    color: colors.surface,
    opacity: 0.8,
    marginBottom: 48,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  timer: {
    fontSize: 72,
    fontWeight: '700',
    color: colors.surface,
    marginBottom: 8,
  },
  timerLabel: {
    ...typography.body,
    color: colors.surface,
    opacity: 0.8,
  },
  messageContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
    width: '100%',
  },
  message: {
    ...typography.bodyLarge,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 28,
  },
  completeButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 24,
  },
  completeButtonText: {
    ...typography.button,
    color: colors.surface,
    marginRight: 12,
  },
  tips: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primaryDark,
    borderRadius: 12,
    padding: 16,
  },
  tipsText: {
    ...typography.caption,
    color: colors.surface,
    opacity: 0.8,
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
});

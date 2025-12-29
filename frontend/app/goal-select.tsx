import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSessionStore } from '../src/stores/sessionStore';
import api from '../src/api/client';
import { colors } from '../src/theme/colors';
import { typography } from '../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

interface Goal {
  _id: string;
  name: string;
  category: string;
  icon: string;
}

export default function GoalSelect() {
  const router = useRouter();
  const { setActiveSession } = useSessionStore();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      const response = await api.get('/api/goals');
      setGoals(response.data.goals);
    } catch (error) {
      console.error('Load goals error:', error);
      Alert.alert('Error', 'Failed to load goals');
    }
  };

  const handleStartSession = async () => {
    if (!selectedGoal) {
      Alert.alert('Select Goal', 'Please select a goal first');
      return;
    }

    const durationNum = parseInt(duration);
    if (!durationNum || durationNum < 5 || durationNum > 240) {
      Alert.alert('Invalid Duration', 'Duration must be between 5 and 240 minutes');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/sessions/start', {
        goal_id: selectedGoal._id,
        goal_name: selectedGoal.name,
        duration_minutes: durationNum,
      });
      setActiveSession(response.data.session);
      router.replace('/focus-mode');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Select Goal</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.subtitle}>What do you want to work on?</Text>

        <View style={styles.goalsContainer}>
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal._id}
              style={[
                styles.goalCard,
                selectedGoal?._id === goal._id && styles.goalCardSelected,
              ]}
              onPress={() => setSelectedGoal(goal)}
            >
              <Ionicons
                name={goal.icon as any}
                size={32}
                color={selectedGoal?._id === goal._id ? colors.surface : colors.primary}
              />
              <Text
                style={[
                  styles.goalName,
                  selectedGoal?._id === goal._id && styles.goalNameSelected,
                ]}
              >
                {goal.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.durationSection}>
          <Text style={styles.label}>Duration (minutes)</Text>
          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            placeholder="30"
            keyboardType="number-pad"
            placeholderTextColor={colors.textLight}
          />
          <View style={styles.presetButtons}>
            {[15, 30, 45, 60].map((min) => (
              <TouchableOpacity
                key={min}
                style={[
                  styles.presetButton,
                  duration === String(min) && styles.presetButtonActive,
                ]}
                onPress={() => setDuration(String(min))}
              >
                <Text
                  style={[
                    styles.presetText,
                    duration === String(min) && styles.presetTextActive,
                  ]}
                >
                  {min}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.startButton, loading && styles.buttonDisabled]}
          onPress={handleStartSession}
          disabled={loading}
        >
          <Text style={styles.startButtonText}>
            {loading ? 'Starting...' : 'Start Focus Session'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
  },
  title: {
    ...typography.h2,
    color: colors.primary,
  },
  placeholder: {
    width: 40,
  },
  scrollContent: {
    padding: 24,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  goalsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  goalCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: colors.border,
  },
  goalCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  goalName: {
    ...typography.body,
    color: colors.text,
    marginTop: 12,
    textAlign: 'center',
  },
  goalNameSelected: {
    color: colors.surface,
    fontWeight: '600',
  },
  durationSection: {
    marginBottom: 32,
  },
  label: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 12,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    marginBottom: 16,
  },
  presetButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetButtonActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  presetText: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  presetTextActive: {
    color: colors.surface,
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  startButtonText: {
    ...typography.button,
    color: colors.surface,
  },
});

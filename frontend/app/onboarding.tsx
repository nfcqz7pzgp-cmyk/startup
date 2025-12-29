import React, { useState } from 'react';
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
import { useAuthStore } from '../src/stores/authStore';
import api from '../src/api/client';
import { colors } from '../src/theme/colors';
import { typography } from '../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

const GOALS = [
  { id: 'study', name: 'Study/Learning', icon: 'book' as const },
  { id: 'coding', name: 'Coding/Development', icon: 'code' as const },
  { id: 'gym', name: 'Gym/Exercise', icon: 'fitness' as const },
  { id: 'reading', name: 'Reading', icon: 'book-outline' as const },
];

const STRICTNESS_LEVELS = [
  { id: 'easy', name: 'Easy', desc: 'Gentle reminders, flexible scheduling' },
  { id: 'medium', name: 'Medium', desc: 'Balanced approach, moderate accountability' },
  { id: 'hard', name: 'Hard', desc: 'Strict mode, maximum accountability' },
];

export default function Onboarding() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();
  const [step, setStep] = useState(1);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [strictness, setStrictness] = useState('medium');
  const [loading, setLoading] = useState(false);

  const toggleGoal = (goalName: string) => {
    setSelectedGoals(prev =>
      prev.includes(goalName)
        ? prev.filter(g => g !== goalName)
        : [...prev, goalName]
    );
  };

  const handleComplete = async () => {
    if (selectedGoals.length === 0) {
      Alert.alert('Select Goals', 'Please select at least one goal');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/onboarding/complete', {
        selected_goals: selectedGoals,
        strictness_level: strictness,
      });
      
      // Update user state
      if (user) {
        setUser({ ...user, onboarding_complete: true });
      }
      
      router.replace('/(tabs)/home');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {step === 1 && (
          <View style={styles.content}>
            <Text style={styles.emoji}>🎯</Text>
            <Text style={styles.title}>Welcome to Aegis</Text>
            <Text style={styles.subtitle}>Let's set up your discipline journey</Text>
            <Text style={styles.description}>
              Aegis is your guardian against distractions. Choose your goals, prove your work with photos, and let AI keep you accountable.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={() => setStep(2)}>
              <Text style={styles.primaryButtonText}>Get Started</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 2 && (
          <View style={styles.content}>
            <Text style={styles.title}>Choose Your Goals</Text>
            <Text style={styles.subtitle}>What do you want to focus on?</Text>
            
            <View style={styles.goalGrid}>
              {GOALS.map(goal => (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    selectedGoals.includes(goal.name) && styles.goalCardSelected,
                  ]}
                  onPress={() => toggleGoal(goal.name)}
                >
                  <Ionicons
                    name={goal.icon}
                    size={32}
                    color={selectedGoals.includes(goal.name) ? colors.surface : colors.primary}
                  />
                  <Text
                    style={[
                      styles.goalName,
                      selectedGoals.includes(goal.name) && styles.goalNameSelected,
                    ]}
                  >
                    {goal.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, selectedGoals.length === 0 && styles.buttonDisabled]}
              onPress={() => setStep(3)}
              disabled={selectedGoals.length === 0}
            >
              <Text style={styles.primaryButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 3 && (
          <View style={styles.content}>
            <Text style={styles.title}>Choose Strictness</Text>
            <Text style={styles.subtitle}>How accountable do you want to be?</Text>
            
            <View style={styles.strictnessContainer}>
              {STRICTNESS_LEVELS.map(level => (
                <TouchableOpacity
                  key={level.id}
                  style={[
                    styles.strictnessCard,
                    strictness === level.id && styles.strictnessCardSelected,
                  ]}
                  onPress={() => setStrictness(level.id)}
                >
                  <Text
                    style={[
                      styles.strictnessName,
                      strictness === level.id && styles.strictnessNameSelected,
                    ]}
                  >
                    {level.name}
                  </Text>
                  <Text
                    style={[
                      styles.strictnessDesc,
                      strictness === level.id && styles.strictnessDescSelected,
                    ]}
                  >
                    {level.desc}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.buttonDisabled]}
              onPress={handleComplete}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Setting up...' : 'Complete Setup'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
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
    flexGrow: 1,
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 64,
    textAlign: 'center',
    marginBottom: 24,
  },
  title: {
    ...typography.h1,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.surface,
  },
  goalGrid: {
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
  strictnessContainer: {
    marginBottom: 32,
  },
  strictnessCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: colors.border,
  },
  strictnessCardSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  strictnessName: {
    ...typography.h3,
    color: colors.text,
    marginBottom: 4,
  },
  strictnessNameSelected: {
    color: colors.surface,
  },
  strictnessDesc: {
    ...typography.body,
    color: colors.textSecondary,
  },
  strictnessDescSelected: {
    color: colors.surface,
    opacity: 0.9,
  },
});

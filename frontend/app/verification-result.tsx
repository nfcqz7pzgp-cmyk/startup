import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSessionStore } from '../src/stores/sessionStore';
import { colors } from '../src/theme/colors';
import { typography } from '../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

interface VerificationResult {
  verified: boolean;
  confidence: number;
  feedback: string;
  status: 'pass' | 'retry';
}

export default function VerificationResult() {
  const router = useRouter();
  const { setActiveSession } = useSessionStore();
  const params = useLocalSearchParams();
  
  const result: VerificationResult = params.result 
    ? JSON.parse(params.result as string) 
    : { verified: false, confidence: 0, feedback: '', status: 'retry' };

  const handleFinish = () => {
    setActiveSession(null);
    router.replace('/(tabs)/home');
  };

  const handleRetry = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {result.status === 'pass' ? (
          <>
            <View style={[styles.iconContainer, styles.successIcon]}>
              <Ionicons name="checkmark-circle" size={80} color={colors.success} />
            </View>
            <Text style={styles.title}>Verified!</Text>
            <Text style={styles.subtitle}>Goal Completed Successfully</Text>
          </>
        ) : (
          <>
            <View style={[styles.iconContainer, styles.retryIcon]}>
              <Ionicons name="close-circle" size={80} color={colors.warning} />
            </View>
            <Text style={styles.title}>Needs Retry</Text>
            <Text style={styles.subtitle}>Photo didn't meet verification criteria</Text>
          </>
        )}

        <View style={styles.feedbackCard}>
          <View style={styles.confidenceRow}>
            <Text style={styles.confidenceLabel}>AI Confidence:</Text>
            <Text style={styles.confidenceValue}>
              {Math.round(result.confidence * 100)}%
            </Text>
          </View>
          <Text style={styles.feedback}>{result.feedback}</Text>
        </View>

        {result.status === 'pass' ? (
          <View style={styles.successMessage}>
            <Ionicons name="trophy" size={32} color={colors.warning} />
            <Text style={styles.successText}>
              🎉 Great work! Your session has been recorded and your streak continues.
            </Text>
          </View>
        ) : (
          <View style={styles.retryMessage}>
            <Ionicons name="information-circle" size={24} color={colors.info} />
            <Text style={styles.retryText}>
              Please take a clearer photo showing your actual work (desk, screen, equipment, etc.)
            </Text>
          </View>
        )}

        <View style={styles.actions}>
          {result.status === 'pass' ? (
            <TouchableOpacity style={styles.primaryButton} onPress={handleFinish}>
              <Text style={styles.primaryButtonText}>Back to Home</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity style={styles.primaryButton} onPress={handleRetry}>
                <Ionicons name="camera" size={24} color={colors.surface} />
                <Text style={styles.primaryButtonText}>Take Another Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleFinish}>
                <Text style={styles.secondaryButtonText}>Skip for Now</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 24,
  },
  successIcon: {},
  retryIcon: {},
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    marginBottom: 32,
    textAlign: 'center',
  },
  feedbackCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    width: '100%',
    marginBottom: 24,
  },
  confidenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  confidenceLabel: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  confidenceValue: {
    ...typography.h3,
    color: colors.primary,
  },
  feedback: {
    ...typography.body,
    color: colors.text,
    lineHeight: 24,
  },
  successMessage: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: colors.success,
  },
  successText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    marginLeft: 16,
    lineHeight: 24,
  },
  retryMessage: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: colors.info,
  },
  retryText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    marginLeft: 16,
    lineHeight: 24,
  },
  actions: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.surface,
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    ...typography.button,
    color: colors.textSecondary,
  },
});

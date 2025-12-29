import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSessionStore } from '../src/stores/sessionStore';
import * as ImagePicker from 'expo-image-picker';
import api from '../src/api/client';
import { colors } from '../src/theme/colors';
import { typography } from '../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

export default function PhotoCapture() {
  const router = useRouter();
  const { activeSession } = useSessionStore();
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is needed to take photos');
      return false;
    }
    return true;
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const handleChoosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to choose photo');
    }
  };

  const handleSubmit = async () => {
    if (!image || !activeSession) return;

    setUploading(true);
    try {
      // Extract base64 without data:image prefix
      const base64Data = image.split(',')[1];

      // Upload photo
      const uploadResponse = await api.post('/api/photos/upload', {
        session_id: activeSession._id,
        image_base64: base64Data,
        mime_type: 'image/jpeg',
      });

      // Verify photo with AI
      const verifyResponse = await api.post(
        '/api/photos/verify',
        {},
        { params: { photo_id: uploadResponse.data.photo_id } }
      );

      // Navigate to results
      router.replace({
        pathname: '/verification-result',
        params: { result: JSON.stringify(verifyResponse.data.verification) },
      });
    } catch (error: any) {
      console.error('Submit error:', error);
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit photo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Proof of Work</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Text style={styles.subtitle}>Take a photo of your work to verify completion</Text>

        {image ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.image} />
            <TouchableOpacity style={styles.retakeButton} onPress={() => setImage(null)}>
              <Ionicons name="refresh" size={20} color={colors.primary} />
              <Text style={styles.retakeText}>Retake</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraPlaceholder}>
            <Ionicons name="camera" size={64} color={colors.textLight} />
            <Text style={styles.placeholderText}>No photo taken yet</Text>
          </View>
        )}

        <View style={styles.examples}>
          <Text style={styles.examplesTitle}>Good examples:</Text>
          <View style={styles.examplesList}>
            <View style={styles.exampleItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.exampleText}>Study: Desk with books/notes</Text>
            </View>
            <View style={styles.exampleItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.exampleText}>Coding: Screen with code editor</Text>
            </View>
            <View style={styles.exampleItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.exampleText}>Gym: Equipment or workout area</Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          {!image && (
            <>
              <TouchableOpacity style={styles.primaryButton} onPress={handleTakePhoto}>
                <Ionicons name="camera" size={24} color={colors.surface} />
                <Text style={styles.primaryButtonText}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleChoosePhoto}>
                <Ionicons name="images" size={24} color={colors.primary} />
                <Text style={styles.secondaryButtonText}>Choose from Gallery</Text>
              </TouchableOpacity>
            </>
          )}
          {image && (
            <TouchableOpacity
              style={[styles.submitButton, uploading && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={uploading}
            >
              <Text style={styles.submitButtonText}>
                {uploading ? 'Verifying...' : 'Submit for AI Verification'}
              </Text>
              <Ionicons name="arrow-forward" size={24} color={colors.surface} />
            </TouchableOpacity>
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
  content: {
    flex: 1,
    padding: 24,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    marginBottom: 16,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  retakeText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: 8,
  },
  cameraPlaceholder: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderText: {
    ...typography.body,
    color: colors.textLight,
    marginTop: 16,
  },
  examples: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  examplesTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 12,
  },
  examplesList: {
    gap: 8,
  },
  exampleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  exampleText: {
    ...typography.body,
    color: colors.textSecondary,
    marginLeft: 12,
  },
  actions: {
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
    marginLeft: 12,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryButtonText: {
    ...typography.button,
    color: colors.primary,
    marginLeft: 12,
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    ...typography.button,
    color: colors.surface,
    marginRight: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

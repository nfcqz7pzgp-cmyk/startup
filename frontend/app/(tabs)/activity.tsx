import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  FlatList,
} from 'react-native';
import api from '../../src/api/client';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { Ionicons } from '@expo/vector-icons';

interface ActivityItem {
  _id: string;
  type: string;
  goal_name?: string;
  duration?: number;
  timestamp: string;
}

export default function Activity() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      const response = await api.get('/api/activity/timeline');
      setActivities(response.data.activities);
    } catch (error) {
      console.error('Load activities error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'session_started':
        return 'play-circle';
      case 'goal_completed':
        return 'checkmark-circle';
      case 'photo_verified':
        return 'camera';
      default:
        return 'ellipse';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'session_started':
        return colors.info;
      case 'goal_completed':
        return colors.success;
      case 'photo_verified':
        return colors.accent;
      default:
        return colors.textLight;
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const renderActivity = ({ item }: { item: ActivityItem }) => (
    <View style={styles.activityItem}>
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: getActivityColor(item.type) + '20' },
        ]}
      >
        <Ionicons
          name={getActivityIcon(item.type) as any}
          size={24}
          color={getActivityColor(item.type)}
        />
      </View>
      <View style={styles.activityContent}>
        <Text style={styles.activityTitle}>
          {item.type === 'session_started' && 'Started focus session'}
          {item.type === 'goal_completed' && 'Completed goal'}
          {item.type === 'photo_verified' && 'Photo verified'}
        </Text>
        {item.goal_name && (
          <Text style={styles.activitySubtitle}>{item.goal_name}</Text>
        )}
        <Text style={styles.activityTime}>{formatTime(item.timestamp)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Activity Timeline</Text>
      </View>
      <FlatList
        data={activities}
        renderItem={renderActivity}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="list" size={64} color={colors.textLight} />
            <Text style={styles.emptyText}>No activities yet</Text>
            <Text style={styles.emptySubtext}>Complete goals to see your timeline</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    ...typography.h2,
    color: colors.primary,
  },
  listContent: {
    padding: 24,
  },
  activityItem: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  activitySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  activityTime: {
    ...typography.caption,
    color: colors.textLight,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 64,
  },
  emptyText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    ...typography.body,
    color: colors.textLight,
    marginTop: 8,
  },
});

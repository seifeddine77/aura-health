import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { apiClient } from '../../src/services/apiClient';

interface ConversationItem {
  id: string;
  title: string;
  updated_at: string;
}

const DEMO_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'demo-fatigue-tsh',
    title: 'Fatigue matinale & bilan thyroïdien TSH',
    updated_at: '2026-11-22T09:30:00Z',
  },
  {
    id: 'demo-sleep-magnesium',
    title: 'Amélioration du sommeil profond & magnésium bisglycinate',
    updated_at: '2026-11-18T14:15:00Z',
  },
  {
    id: 'demo-gut-inflammation',
    title: 'Perméabilité intestinale et vision Rate-Estomac en MTC',
    updated_at: '2026-11-10T18:00:00Z',
  },
];

export default function HistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationItem[]>(DEMO_CONVERSATIONS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const data = await (apiClient as any).request('/v1/chat/conversations');
      if (Array.isArray(data) && data.length > 0) {
        setConversations(data);
      } else {
        setConversations(DEMO_CONVERSATIONS);
      }
    } catch {
      setConversations(DEMO_CONVERSATIONS);
    } finally {
      setLoading(false);
    }
  };

  const handleStartNew = () => {
    router.push('/chat/new');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={[Typography.h1, styles.title]}>{t('tabs.history')}</Text>
        <TouchableOpacity style={styles.newChatBtn} onPress={handleStartNew}>
          <Text style={styles.newChatBtnText}>+ New Chat</Text>
        </TouchableOpacity>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={[Typography.h3, styles.emptyTitle]}>No Discussions Yet</Text>
          <Text style={[Typography.body, styles.emptyText]}>
            Ask your first integrative health question to begin.
          </Text>
          <TouchableOpacity style={styles.startBtn} onPress={handleStartNew}>
            <Text style={styles.startBtnText}>Start Consultation</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.convCard}
              onPress={() => router.push(`/chat/${item.id}`)}
            >
              <Text style={styles.convTitle}>{item.title}</Text>
              <Text style={styles.convDate}>
                {new Date(item.updated_at).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  title: {
    color: Colors.text,
  },
  newChatBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  newChatBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  list: {
    padding: 20,
  },
  convCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  convTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  convDate: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 24,
  },
  startBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import AuraIcon from '../../src/components/AuraIcon';

interface ConversationItem {
  id: string;
  title: string;
  updated_at: string;
}

const DEMO_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'demo-fatigue-tsh',
    title: 'Morning fatigue & TSH thyroid panel analysis',
    updated_at: '2026-11-22T09:30:00Z',
  },
  {
    id: 'demo-sleep-magnesium',
    title: 'Deep sleep optimization & magnesium bisglycinate',
    updated_at: '2026-11-18T14:15:00Z',
  },
  {
    id: 'demo-gut-inflammation',
    title: 'Gut health & Spleen-Stomach energetic balance in TCM',
    updated_at: '2026-11-10T18:00:00Z',
  },
];

export default function HistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationItem[]>(DEMO_CONVERSATIONS);
  const [searchQuery, setSearchQuery] = useState('');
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

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.innerContainer}>
        {/* Header */}
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.screenTitle}>{t('tabs.history')}</Text>
            <Text style={styles.screenSub}>Review your past integrative clinical dialogues</Text>
          </View>
          <TouchableOpacity style={styles.newChatBtn} onPress={handleStartNew} activeOpacity={0.85}>
            <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.newChatBtnText}>New Consultation</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <AuraIcon name="search" size={16} color="#94A3B8" strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search discussions by topic or keyword..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <AuraIcon name="x" size={16} color="#94A3B8" strokeWidth={2} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* List of Conversations */}
        {filteredConversations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <AuraIcon name="message-circle" size={32} color="#0D9488" strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>No Consultations Found</Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? 'No discussions matched your search term.'
                : 'Ask your first integrative health inquiry to begin.'}
            </Text>
            <TouchableOpacity style={styles.startBtn} onPress={handleStartNew} activeOpacity={0.85}>
              <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.startBtnText}>Start Consultation</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.convCard}
                onPress={() => router.push(`/chat/${item.id}`)}
                activeOpacity={0.7}
              >
                <View style={styles.convIconBox}>
                  <AuraIcon name="message-circle" size={18} color="#0D9488" strokeWidth={2} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.convTitle}>{item.title}</Text>
                  <Text style={styles.convDate}>
                    {new Date(item.updated_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>

                <AuraIcon name="chevron-right" size={18} color="#CBD5E1" strokeWidth={2} />
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 24 : 12,
    maxWidth: 960,
    alignSelf: 'center',
    width: '100%',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  screenSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  newChatBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  list: {
    paddingBottom: 40,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  convIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  convTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  convDate: {
    fontSize: 12,
    color: '#64748B',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
    marginBottom: 20,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

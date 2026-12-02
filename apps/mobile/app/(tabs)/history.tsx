import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import { useAuthStore } from '../../src/store/authStore';
import AuraIcon from '../../src/components/AuraIcon';

interface ConversationItem {
  id: string;
  title: string;
  updated_at: string;
}

export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ConversationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      setErrorMsg(t('historyExtra.signInErr'));
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiClient.getConversations();
      setConversations(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setConversations([]);
      setErrorMsg(err?.message || t('historyExtra.loadErr'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, t]);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await apiClient.deleteConversation(deleteTarget.id);
      setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      setErrorMsg(err?.message || t('historyExtra.deleteErr'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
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
            <Text style={styles.screenTitle}>{t('history.title')}</Text>
            <Text style={styles.screenSub}>
              {loading ? t('common.loading') : t('history.subtitle')}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.newChatBtn}
            onPress={() => router.push('/chat/new')}
            activeOpacity={0.85}
          >
            <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.newChatBtnText}>{t('history.startNew')}</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <AuraIcon name="search" size={16} color="#94A3B8" strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('historyExtra.searchPlaceholder')}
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

        <View style={{ height: 4 }} />

        {errorMsg && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: 12,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: '#B91C1C' }}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* List */}
        {filteredConversations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <AuraIcon name="message-circle" size={32} color="#0D9488" strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>{t('history.emptyTitle')}</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? t('history.emptySub') : t('history.emptySub')}
            </Text>
            <TouchableOpacity
              style={styles.startBtn}
              onPress={() => router.push('/chat/new')}
              activeOpacity={0.85}
            >
              <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.startBtnText}>{t('historyExtra.startBtn')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isDemo = item.id.startsWith('demo-');
              return (
                <View style={styles.convCard}>
                  <TouchableOpacity
                    style={styles.convMainBtn}
                    onPress={() => router.push(`/chat/${item.id}`)}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        styles.convIconBox,
                        isDemo && { backgroundColor: '#FEF3C7' },
                      ]}
                    >
                      <AuraIcon
                        name={isDemo ? 'book-open' : 'message-circle'}
                        size={18}
                        color={isDemo ? '#D97706' : '#0D9488'}
                        strokeWidth={2}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.titleTagRow}>
                        <Text style={styles.convTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                      </View>
                      <Text style={styles.convDate}>
                        {isDemo ? `${t('historyExtra.referenceCase')} • ` : `${t('historyExtra.savedThread')} • `}
                        {new Date(item.updated_at).toLocaleDateString(
                          i18n.language?.startsWith('fr')
                            ? 'fr-FR'
                            : i18n.language?.startsWith('ar')
                            ? 'ar-TN'
                            : 'en-US',
                          {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.cardActions}>
                    {!isDemo && (
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => setDeleteTarget(item)}
                        activeOpacity={0.75}
                      >
                        <AuraIcon name="trash" size={15} color="#DC2626" strokeWidth={2} />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => router.push(`/chat/${item.id}`)}
                      activeOpacity={0.75}
                    >
                      <AuraIcon name="chevron-right" size={18} color="#CBD5E1" strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>

      {/* Delete Confirmation Modal */}
      <Modal visible={Boolean(deleteTarget)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('history.deleteModalTitle')}</Text>
            <Text style={styles.modalSub}>{t('history.deleteModalBody')}</Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeleteTarget(null)}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={handleConfirmDelete}
                disabled={deleting}
              >
                <Text style={styles.modalDeleteText}>
                  {deleting ? t('common.loading') : t('common.delete')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#F8FAFC' },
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
  screenTitle: { fontSize: 26, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  screenSub: { fontSize: 13, color: '#64748B', marginTop: 2 },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  newChatBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 16 },
  filterPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  filterPillActive: { backgroundColor: '#0D9488', borderColor: '#0D9488' },
  filterPillText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  filterPillTextActive: { color: '#FFFFFF' },
  list: { paddingBottom: 40 },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  convMainBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  convIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  convTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  convDate: { fontSize: 12, color: '#64748B' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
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
  startBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    width: '100%',
    maxWidth: 380,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 18 },
  modalBtnRow: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  modalDeleteBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalDeleteText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});

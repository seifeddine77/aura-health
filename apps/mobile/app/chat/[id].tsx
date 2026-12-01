import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import StructuredMedicalCard from '../../src/components/StructuredMedicalCard';
import { sendChatMessageStream } from '../../src/services/chatService';
import { apiClient } from '../../src/services/apiClient';
import { useScreenPrivacy } from '../../src/hooks/useScreenPrivacy';
import AuraIcon from '../../src/components/AuraIcon';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachedTitle?: string;
  errorStatus?: number;
}

interface LabPanelOption {
  id: string;
  title: string;
  report_date: string;
  highlights: string;
}

function extractDynamicDoctorSummary(messages: ChatMessage[]) {
  const userQueries = messages.filter((m) => m.role === 'user').map((m) => m.content);
  const assistantMsgs = messages.filter((m) => m.role === 'assistant');
  const lastAssistant = assistantMsgs[assistantMsgs.length - 1]?.content || '';

  const extractSection = (pattern: RegExp) => {
    const match = lastAssistant.match(pattern);
    return match ? match[1].replace(/\*\*/g, '').replace(/\*/g, '').trim() : '';
  };

  const modernTheme = extractSection(
    /###\s*2\.\s*[^\n]+\n([\s\S]*?)(?=(?:\n###\s*3\.|$))/i
  );
  const tcmTheme = extractSection(
    /###\s*3\.\s*[^\n]+\n([\s\S]*?)(?=(?:\n###\s*4\.|$))/i
  );
  const followUpRaw = extractSection(
    /###\s*4\.\s*[^\n]+\n([\s\S]*?)(?=(?:\n###\s*5\.|$))/i
  );
  const questionsRaw = extractSection(
    /###\s*5\.\s*[^\n]+\n([\s\S]*?)(?=(?:\n###\s*6\.|$))/i
  );

  const followUps = followUpRaw
    ? followUpRaw
        .split('\n')
        .map((l) => l.replace(/^[•\-*\d.]+\s*/, '').trim())
        .filter(Boolean)
    : ['Review foundational blood biomarkers relevant to ongoing symptoms.'];

  const questions = questionsRaw
    ? questionsRaw
        .split('\n')
        .map((l) => l.replace(/^\d+\.\s*/, '').trim())
        .filter(Boolean)
    : ['Which confirmatory laboratory panels should we order next given my history?'];

  const themesCombined =
    modernTheme || tcmTheme
      ? `${modernTheme ? `Functional Medicine: ${modernTheme.slice(0, 260)}${modernTheme.length > 260 ? '...' : ''}` : ''}${
          modernTheme && tcmTheme ? '\n\n' : ''
        }${tcmTheme ? `TCM Context: ${tcmTheme.replace(/Traditional Holistic Approach.*?:\s*/i, '').slice(0, 220)}...` : ''}`
      : 'Evaluating root nutritional reserves, neuro-endocrine rhythms, and integrative balance related to your logged symptoms.';

  return { userQueries, themesCombined, followUps, questions };
}

export default function ChatScreen() {
  const { t } = useTranslation();
  useScreenPrivacy();
  const { id, initialPrompt, attachReportId, attachReportTitle } = useLocalSearchParams<{
    id?: string;
    initialPrompt?: string;
    attachReportId?: string;
    attachReportTitle?: string;
  }>();
  const router = useRouter();

  const [conversationId, setConversationId] = useState<string | undefined>(
    id && id !== 'new' ? id : undefined
  );
  const [conversationTitle, setConversationTitle] = useState<string>(() => t('chatCard.screenTitle'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedResponse, setStreamedResponse] = useState('');

  // Attachments state
  const [attachedPanel, setAttachedPanel] = useState<LabPanelOption | null>(() =>
    attachReportId
      ? {
          id: attachReportId,
          title: attachReportTitle || 'Attached Lab Panel',
          report_date: '',
          highlights: 'Clinical biomarkers included in consultation context',
        }
      : null
  );
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [availablePanels, setAvailablePanels] = useState<LabPanelOption[]>([]);
  const [loadingPanels, setLoadingPanels] = useState(false);

  // Doctor sheet modal
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);
  const didAutoStartRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialPrompt && didAutoStartRef.current !== initialPrompt) {
      didAutoStartRef.current = initialPrompt;
      const shortTitle =
        initialPrompt.length > 44 ? `${initialPrompt.slice(0, 44)}...` : initialPrompt;
      setConversationTitle(shortTitle);
      const initialAtt = attachReportId
        ? {
            id: attachReportId,
            title: attachReportTitle || 'Attached Lab Panel',
            report_date: '',
            highlights: '',
          }
        : undefined;
      handleSend(initialPrompt, initialAtt);
    } else if (id && id !== 'new') {
      setConversationId(id);
      loadConversation(id);
    }
  }, [initialPrompt, id]);

  const loadConversation = async (convId: string) => {
    setLoadError(null);
    try {
      const data = await apiClient.getConversationDetail(convId);
      if (data?.title) {
        setConversationTitle(data.title);
      }
      if (Array.isArray(data?.messages) && data.messages.length > 0) {
        setMessages(
          data.messages.map((m: any) => ({
            id: String(m.id),
            role: m.role,
            content: m.content,
            attachedTitle: m.attachments?.[0]?.title,
          }))
        );
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load conversation from server.');
    }
  };

  const openAttachModal = async () => {
    setShowAttachModal(true);
    setLoadingPanels(true);
    try {
      const reports = await apiClient.getReports();
      const userPanels: LabPanelOption[] = Array.isArray(reports)
        ? reports.map((r: any) => ({
            id: String(r.id),
            title:
              r.raw_extraction?.lab_name ||
              r.raw_extraction?.panel_name ||
              `Analyzed Lab Panel (${r.report_date})`,
            report_date: r.report_date,
            highlights: Array.isArray(r.results)
              ? r.results
                  .slice(0, 4)
                  .map((m: any) => `${m.marker_name.split(' ')[0]} ${m.value}`)
                  .join(' • ')
              : 'Laboratory panel',
          }))
        : [];
      setAvailablePanels(userPanels);
    } catch {
      setAvailablePanels([]);
    } finally {
      setLoadingPanels(false);
    }
  };

  const handleSend = async (customText?: string, overrideAttach?: LabPanelOption) => {
    const textToSend = customText || inputText;
    if (!textToSend.trim() || isStreaming) return;

    const panelToUse = overrideAttach || attachedPanel;
    const attachmentsPayload = panelToUse
      ? [{ report_id: panelToUse.id, title: panelToUse.title }]
      : [];

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
      attachedTitle: panelToUse?.title,
    };

    if (messages.length === 0) {
      const shortTitle =
        textToSend.trim().length > 44
          ? `${textToSend.trim().slice(0, 44)}...`
          : textToSend.trim();
      setConversationTitle(shortTitle);
    }

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) {
      setInputText('');
      setAttachedPanel(null);
    }
    setIsStreaming(true);
    setStreamedResponse('');

    let currentResponse = '';

    await sendChatMessageStream(
      textToSend.trim(),
      conversationId,
      (token: string) => {
        currentResponse += token;
        setStreamedResponse(currentResponse);
        flatListRef.current?.scrollToEnd({ animated: true });
      },
      () => {
        setIsStreaming(false);
        router.push('/emergency');
      },
      (newConvId: string) => {
        setConversationId(newConvId);
        const assistantMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: currentResponse,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setStreamedResponse('');
        setIsStreaming(false);
      },
      (errorMsg: string, statusCode?: number) => {
        setIsStreaming(false);
        const errMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: errorMsg,
          errorStatus: statusCode || 500,
        };
        setMessages((prev) => [...prev, errMsg]);
      },
      attachmentsPayload
    );
  };

  const getContextualFollowUps = (): string[] => {
    const fullText = messages.map((m) => m.content).join(' ').toLowerCase();
    if (fullText.includes('ferritin') || fullText.includes('tsh') || fullText.includes('thyroid') || fullText.includes('thyroïde') || fullText.includes('فيريتين')) {
      return [
        t('chatCard.fuThyroid1'),
        t('chatCard.fuThyroid2'),
        t('chatCard.fuThyroid3'),
      ];
    }
    if (fullText.includes('sleep') || fullText.includes('magnesium') || fullText.includes('liver') || fullText.includes('sommeil') || fullText.includes('foie') || fullText.includes('النوم')) {
      return [
        t('chatCard.fuSleep1'),
        t('chatCard.fuSleep2'),
        t('chatCard.fuSleep3'),
      ];
    }
    if (fullText.includes('gut') || fullText.includes('bloat') || fullText.includes('sibo') || fullText.includes('ballonnement') || fullText.includes('انتفاخ')) {
      return [
        t('chatCard.fuGut1'),
        t('chatCard.fuGut2'),
        t('chatCard.fuGut3'),
      ];
    }
    return [
      t('chatCard.fuDefault1'),
      t('chatCard.fuDefault2'),
      t('chatCard.fuDefault3'),
    ];
  };

  const doctorSummary = extractDynamicDoctorSummary(messages);

  const buildSummaryText = () =>
    `AURAHEALTH PHYSICIAN DISCUSSION SHEET\nTopic: ${conversationTitle}\nDate: ${new Date().toLocaleDateString()}\n\nPATIENT INQUIRIES DISCUSSED:\n${doctorSummary.userQueries
      .map((q) => `• ${q}`)
      .join('\n')}\n\nINTEGRATIVE THEMES:\n${doctorSummary.themesCombined}\n\nSUGGESTED FOLLOW-UPS / LABS:\n${doctorSummary.followUps
      .map((f) => `• ${f}`)
      .join('\n')}\n\nQUESTIONS TO ASK MY DOCTOR:\n${doctorSummary.questions
      .map((q, idx) => `${idx + 1}. ${q}`)
      .join('\n')}\n\nDisclaimer: Educational summary provided for physician consultation preparation only.`;

  const handleCopySummary = () => {
    const txt = buildSummaryText();
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(txt);
      setCopiedBanner(true);
      setTimeout(() => setCopiedBanner(false), 2500);
    } else {
      Share.share({ message: txt }).catch(() => {});
    }
  };

  const handlePrintSummary = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.print) {
      window.print();
    } else {
      handleCopySummary();
    }
  };

  const followUpChips = getContextualFollowUps();

  return (
    <SafeAreaView style={styles.safeContainer}>
      <Stack.Screen
        options={{
          title: conversationTitle,
          headerTitleAlign: 'center',
          headerBackTitle: t('common.back'),
          headerRight: () => (
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={() => setShowSummaryModal(true)}
              activeOpacity={0.75}
            >
              <AuraIcon name="file-text" size={15} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.headerActionBtnText}>{t('chatCard.doctorSheet')}</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.keyboardView}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            loadError ? (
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
                <AuraIcon name="alert-triangle" size={15} color="#DC2626" strokeWidth={2} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: '#B91C1C' }}>
                  {loadError}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            !isStreaming ? (
              <View style={styles.emptyWelcomeBox}>
                <View style={styles.welcomeIconBadge}>
                  <AuraIcon name="leaf" size={26} color="#0D9488" strokeWidth={2.2} />
                </View>
                <Text style={styles.welcomeTitle}>{t('chatCard.welcomeTitle')}</Text>
                <Text style={styles.welcomeSub}>
                  {t('chatCard.welcomeSub')}
                </Text>
                <View style={styles.starterGrid}>
                  {[
                    t('chatCard.starter1'),
                    t('chatCard.starter2'),
                    t('chatCard.starter3'),
                  ].map((prompt, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.starterChip}
                      onPress={() => handleSend(prompt)}
                      activeOpacity={0.8}
                    >
                      <AuraIcon name="sparkles" size={14} color="#0D9488" strokeWidth={2} />
                      <Text style={styles.starterChipText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            if (item.role === 'user') {
              return (
                <View style={styles.userBubbleWrap}>
                  {item.attachedTitle && (
                    <View style={styles.bubbleAttachTag}>
                      <AuraIcon name="clipboard" size={11} color="#0F766E" strokeWidth={2.2} />
                      <Text style={styles.bubbleAttachText}>{item.attachedTitle}</Text>
                    </View>
                  )}
                  <View style={styles.userBubble}>
                    <Text style={styles.userText}>{item.content}</Text>
                  </View>
                </View>
              );
            }
            if (item.errorStatus) {
              return (
                <View
                  style={{
                    backgroundColor: '#FEF2F2',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: '#FECACA',
                    marginVertical: 8,
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AuraIcon name="alert-triangle" size={16} color="#DC2626" strokeWidth={2.2} />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#991B1B' }}>
                      {item.errorStatus === 429
                        ? 'Daily Consultation Quota Reached'
                        : item.errorStatus === 403
                        ? 'Consent Required'
                        : item.errorStatus === 401
                        ? 'Authentication Required'
                        : 'Consultation Unavailable'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, color: '#7F1D1D', lineHeight: 19 }}>{item.content}</Text>
                  {(item.errorStatus === 429 || item.errorStatus === 403 || item.errorStatus === 401) && (
                    <TouchableOpacity
                      style={{
                        alignSelf: 'flex-start',
                        backgroundColor: '#0D9488',
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                      onPress={() => {
                        if (item.errorStatus === 429) router.push('/paywall');
                        else if (item.errorStatus === 403) router.push('/(auth)/onboarding');
                        else router.push('/(auth)/login');
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                        {item.errorStatus === 429
                          ? t('chatCard.upgradePremiumBtn')
                          : item.errorStatus === 403
                          ? t('chatCard.reviewConsentsBtn')
                          : t('chatCard.signInBtn')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            }
            return <StructuredMedicalCard content={item.content} />;
          }}
          ListFooterComponent={
            <View>
              {isStreaming ? (
                <View style={styles.streamingContainer}>
                  {streamedResponse ? (
                    <StructuredMedicalCard content={streamedResponse} />
                  ) : (
                    <View style={styles.loadingRow}>
                      <ActivityIndicator size="small" color="#0D9488" />
                      <Text style={styles.loadingText}>
                        {t('chatCard.synthesizing')}
                      </Text>
                    </View>
                  )}
                </View>
              ) : null}

              {!isStreaming && messages.length > 0 && (
                <View style={styles.followUpSection}>
                  <View style={styles.followUpHeader}>
                    <AuraIcon name="sparkles" size={13} color="#0D9488" strokeWidth={2.2} />
                    <Text style={styles.followUpTitle}>{t('chatCard.followUpsTitle')}</Text>
                  </View>
                  <View style={styles.chipRow}>
                    {followUpChips.map((chip, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.followUpChip}
                        onPress={() => handleSend(chip)}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.followUpChipText}>{chip}</Text>
                        <AuraIcon name="arrow-right" size={12} color="#0D9488" strokeWidth={2} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          }
        />

        {/* Attached Lab Panel Chip Preview */}
        {attachedPanel && (
          <View style={styles.attachedBar}>
            <View style={styles.attachedChip}>
              <AuraIcon name="clipboard" size={13} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.attachedChipText} numberOfLines={1}>
                {t('chatCard.attachPanel')}: {attachedPanel.title}
              </Text>
              <TouchableOpacity onPress={() => setAttachedPanel(null)} activeOpacity={0.7}>
                <AuraIcon name="x" size={14} color="#0F766E" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Input Bar */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={styles.attachBtn}
            onPress={openAttachModal}
            activeOpacity={0.75}
          >
            <AuraIcon name="clipboard" size={18} color="#0D9488" strokeWidth={2} />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder={t('chatCard.askPlaceholder')}
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={(val) => setInputText(val.replace(/^\n+/, ''))}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => {
              if (Platform.OS === 'web') handleSend();
            }}
            onKeyPress={(e: any) => {
              if (
                Platform.OS === 'web' &&
                e.nativeEvent?.key === 'Enter' &&
                !e.nativeEvent?.shiftKey
              ) {
                e.preventDefault?.();
                handleSend();
                setTimeout(() => setInputText(''), 10);
              }
            }}
          />

          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputText.trim() || isStreaming) && styles.sendBtnDisabled,
            ]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isStreaming}
            activeOpacity={0.85}
          >
            <AuraIcon name="send" size={16} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Inline Lab Panel Attachment Modal */}
      <Modal visible={showAttachModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AuraIcon name="clipboard" size={18} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.modalTitle}>{t('chatCard.attachModalTitle')}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowAttachModal(false)} activeOpacity={0.7}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              {t('chatCard.attachModalSub')}
            </Text>

            {loadingPanels ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0D9488" />
              </View>
            ) : availablePanels.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 12 }}>
                  {t('chatCard.attachEmpty')}
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 320, marginBottom: 14 }}>
                {availablePanels.map((panel) => {
                  const selected = attachedPanel?.id === panel.id;
                  return (
                    <TouchableOpacity
                      key={panel.id}
                      style={[styles.panelOptionCard, selected && styles.panelOptionSelected]}
                      onPress={() => {
                        setAttachedPanel(panel);
                        setShowAttachModal(false);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={styles.panelIconCircle}>
                        <AuraIcon name="activity" size={17} color="#0D9488" strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.panelTitle}>{panel.title}</Text>
                        <Text style={styles.panelHighlights}>{panel.highlights}</Text>
                      </View>
                      <AuraIcon
                        name={selected ? 'check-circle' : 'plus-circle'}
                        size={18}
                        color="#0D9488"
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.uploadNewLinkBtn}
              onPress={() => {
                setShowAttachModal(false);
                router.push('/(tabs)/reports');
              }}
              activeOpacity={0.8}
            >
              <AuraIcon name="upload-cloud" size={15} color="#0F766E" strokeWidth={2} />
              <Text style={styles.uploadNewLinkText}>Upload or Enter New Lab Report</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Dynamic Physician Discussion Sheet Modal */}
      <Modal visible={showSummaryModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AuraIcon name="file-text" size={20} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.modalTitle}>Physician Discussion Sheet</Text>
              </View>
              <TouchableOpacity onPress={() => setShowSummaryModal(false)} activeOpacity={0.7}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSub}>
                Dynamically synthesized from your current dialogue for medical review.
              </Text>

              {copiedBanner && (
                <View style={styles.copiedToast}>
                  <AuraIcon name="check-circle" size={14} color="#15803D" strokeWidth={2.2} />
                  <Text style={styles.copiedToastText}>
                    Physician sheet copied to clipboard cleanly.
                  </Text>
                </View>
              )}

              <View style={styles.sheetSection}>
                <Text style={styles.sheetLabel}>PATIENT INQUIRIES DISCUSSED</Text>
                {doctorSummary.userQueries.length > 0 ? (
                  doctorSummary.userQueries.map((q, i) => (
                    <Text key={i} style={styles.sheetBody}>
                      • {q}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.sheetBody}>• General preventive integrative inquiry</Text>
                )}
              </View>

              <View style={styles.sheetSection}>
                <Text style={styles.sheetLabel}>INTEGRATIVE PHYSIOLOGICAL THEMES</Text>
                <Text style={styles.sheetBody}>{doctorSummary.themesCombined}</Text>
              </View>

              <View style={styles.sheetSection}>
                <Text style={styles.sheetLabel}>SUGGESTED FOLLOW-UPS & LAB CONTEXT</Text>
                {doctorSummary.followUps.map((f, i) => (
                  <Text key={i} style={styles.sheetBody}>
                    • {f}
                  </Text>
                ))}
              </View>

              <View style={styles.sheetSection}>
                <Text style={styles.sheetLabel}>QUESTIONS TO ASK YOUR DOCTOR</Text>
                {doctorSummary.questions.map((q, i) => (
                  <Text key={i} style={styles.sheetBody}>
                    {i + 1}. {q}
                  </Text>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={handleCopySummary}
                activeOpacity={0.75}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AuraIcon name="copy" size={14} color="#334155" strokeWidth={2} />
                  <Text style={styles.modalCloseBtnText}>Copy Text</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalShareBtn}
                onPress={handlePrintSummary}
                activeOpacity={0.85}
              >
                <AuraIcon name="printer" size={14} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.modalShareBtnText}>Print / Export</Text>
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
  keyboardView: { flex: 1, maxWidth: 960, width: '100%', alignSelf: 'center' },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 12,
  },
  headerActionBtnText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  messageList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
  emptyWelcomeBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  welcomeIconBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  welcomeTitle: { fontSize: 19, fontWeight: '800', color: '#0F172A', marginBottom: 6, textAlign: 'center' },
  welcomeSub: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19, marginBottom: 18, maxWidth: 420 },
  starterGrid: { width: '100%', gap: 8 },
  starterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  starterChipText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#334155' },
  userBubbleWrap: { alignItems: 'flex-end', marginVertical: 8 },
  bubbleAttachTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 4,
  },
  bubbleAttachText: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#0D9488',
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '82%',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  userText: { color: '#FFFFFF', fontSize: 15, lineHeight: 22, fontWeight: '500' },
  streamingContainer: { marginVertical: 4 },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginVertical: 8,
  },
  loadingText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  followUpSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 12,
    marginBottom: 8,
  },
  followUpHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  followUpTitle: { fontSize: 12, fontWeight: '700', color: '#0F766E', letterSpacing: 0.2 },
  chipRow: { gap: 8 },
  followUpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDFA',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  followUpChipText: { flex: 1, fontSize: 13, color: '#0F766E', fontWeight: '600', paddingRight: 8 },
  attachedBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  attachedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  attachedChipText: { fontSize: 12, fontWeight: '700', color: '#0F766E', maxWidth: 260 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 100,
    minHeight: 40,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#CBD5E1' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '100%',
    maxWidth: 540,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  modalScroll: { marginBottom: 16 },
  copiedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  copiedToastText: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  sheetSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sheetLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0D9488',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  sheetBody: { fontSize: 13, color: '#334155', lineHeight: 20 },
  modalActionRow: { flexDirection: 'row', gap: 12 },
  modalCloseBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  modalShareBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalShareBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  panelOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  panelOptionSelected: { backgroundColor: '#F0FDFA', borderColor: '#0D9488' },
  panelIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  panelTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  panelHighlights: { fontSize: 11, color: '#64748B', marginTop: 2 },
  uploadNewLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 11,
    borderRadius: 12,
  },
  uploadNewLinkText: { fontSize: 13, fontWeight: '700', color: '#0F766E' },
});

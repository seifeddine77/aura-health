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
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import StructuredMedicalCard from '../../src/components/StructuredMedicalCard';
import { sendChatMessageStream } from '../../src/services/chatService';
import AuraIcon from '../../src/components/AuraIcon';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatScreen() {
  const { id, initialPrompt } = useLocalSearchParams<{ id?: string; initialPrompt?: string }>();
  const { t } = useTranslation();
  const router = useRouter();

  const [conversationId, setConversationId] = useState<string | undefined>(
    id !== 'new' ? id : undefined
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedResponse, setStreamedResponse] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (initialPrompt) {
      handleSend(initialPrompt);
    } else if (id === 'demo-fatigue-tsh' || id === 'demo-sleep-magnesium' || id === 'demo-gut-inflammation') {
      setMessages([
        {
          id: '1',
          role: 'user',
          content: 'I have persistent morning fatigue and my TSH level is 3.85 mIU/L. How can I understand this integratively?',
        },
        {
          id: '2',
          role: 'assistant',
          content: `### 1. Plain Summary
A TSH level of 3.85 mIU/L falls within the broad conventional laboratory reference range (0.4–4.5 mIU/L), but in functional medicine it often reflects subclinical thyroid slowing, especially when accompanied by morning lethargy.

### 2. Conventional & Functional Context
TSH (Thyroid Stimulating Hormone) is the pituitary messenger that signals your thyroid gland. A level in the upper quartile often warrants testing free active hormones (Free T3, Free T4) and anti-TPO antibodies, alongside cellular iron (Ferritin) and Vitamin D reserves.

### 3. Integrative Perspectives & TCM
• **Functional Medicine**: Ensure adequate cofactors for T4-to-T3 conversion (Selenium 100–200 mcg, Zinc, cellular iron).
• **Traditional Chinese Medicine**: Morning fatigue is frequently correlated with Kidney Yang and Spleen Qi deficiency. Favor warming, easily digestible cooked breakfasts (warm oatmeal, fresh ginger tea) and avoid cold or raw iced foods in the morning.

### 4. Questions for Your Doctor
1. "Could we evaluate Free T3, Free T4, and thyroid antibody levels (anti-TPO)?"
2. "Are my ferritin and Vitamin D levels optimal to support thyroid hormone conversion?"

---
*Disclaimer: AuraHealth provides educational health information only and does not provide medical diagnosis or treatment.*`,
        },
      ]);
    }
  }, [initialPrompt, id]);

  const handleSend = async (customText?: string) => {
    const textToSend = customText || inputText;
    if (!textToSend.trim() || isStreaming) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsStreaming(true);
    setStreamedResponse('');

    let currentResponse = '';

    await sendChatMessageStream(
      textToSend.trim(),
      conversationId,
      // On Token
      (token: string) => {
        currentResponse += token;
        setStreamedResponse(currentResponse);
        flatListRef.current?.scrollToEnd({ animated: true });
      },
      // On Emergency
      (emergencyPayload: any) => {
        setIsStreaming(false);
        router.push('/emergency');
      },
      // On Done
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
      // On Error
      (errorMsg: string) => {
        setIsStreaming(false);
        const errMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `⚠️ ${errorMsg}`,
        };
        setMessages((prev) => [...prev, errMsg]);
      }
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'AI Consultation',
          headerTitleAlign: 'center',
          headerBackTitle: 'Back',
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.keyboardView}
      >
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messageList}
          renderItem={({ item }) => {
            if (item.role === 'user') {
              return (
                <View style={styles.userBubble}>
                  <Text style={styles.userText}>{item.content}</Text>
                </View>
              );
            }
            return <StructuredMedicalCard content={item.content} />;
          }}
          ListFooterComponent={
            isStreaming ? (
              <View style={styles.streamingContainer}>
                {streamedResponse ? (
                  <StructuredMedicalCard content={streamedResponse} />
                ) : (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={styles.loadingText}>Synthesizing integrative perspective...</Text>
                  </View>
                )}
              </View>
            ) : null
          }
        />

        {/* Input Bar */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={styles.attachBtn}
            onPress={() => router.push('/(tabs)/reports')}
            activeOpacity={0.7}
          >
            <AuraIcon name="clipboard" size={18} color="#0D9488" strokeWidth={2} />
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder={t('home.askPlaceholder')}
            placeholderTextColor={Colors.textMuted}
            value={inputText}
            onChangeText={(val) => setInputText(val.replace(/^\n+/, ''))}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => {
              if (Platform.OS === 'web') {
                handleSend();
              }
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
            style={[styles.sendBtn, !inputText.trim() || isStreaming ? styles.sendBtnDisabled : null]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isStreaming}
            activeOpacity={0.85}
          >
            <AuraIcon name="send" size={16} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  messageList: {
    padding: 16,
    paddingBottom: 24,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: '85%',
    marginVertical: 6,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
  },
  streamingContainer: {
    marginTop: 8,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginVertical: 8,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  attachBtn: {
    padding: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 15,
    color: Colors.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

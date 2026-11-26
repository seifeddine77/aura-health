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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import StructuredMedicalCard from '../../src/components/StructuredMedicalCard';
import { sendChatMessageStream } from '../../src/services/chatService';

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
          content: 'J’ai une fatigue persistante le matin et ma TSH est à 3.85 mIU/L. Que comprendre de manière intégrative ?',
        },
        {
          id: '2',
          role: 'assistant',
          content: `### 1. Résumé Clair
Une TSH à 3.85 mIU/L se situe dans l'intervalle conventionnel standard (0.4–4.5 mIU/L), mais peut refléter en médecine fonctionnelle un fonctionnement thyroïdien ralenti, surtout face à une fatigue matinale tenace.

### 2. Contexte Conventionnel & Fonctionnel
La TSH (Thyroid Stimulating Hormone) est le signal hypophysaire régulant la thyroïde. Un niveau proche du seuil haut justifie souvent d'évaluer la conversion périphérique vers la T3 libre active et de vérifier la ferritine et la vitamine D.

### 3. Perspectives Intégratives & MTC
• **Approche Fonctionnelle** : Soutien des cofacteurs métaboliques (Sélénium 100-200µg, Zinc, Fer).
• **Perspective Traditionnelle Chinoise** : La fatigue au réveil est rattachée à une insuffisance de Yang du Rein et de Qi de la Rate. Favoriser une alimentation tiède et digeste le matin (porridges chauds, infusions de gingembre).

### 4. Questions pour Votre Médecin
1. "Pouvons-nous doser la T3 libre, la T4 libre et les anticorps anti-TPO ?"
2. "Ma ferritine est-elle suffisante pour assurer une bonne oxygénation cellulaire ?"

---
*Avertissement : AuraHealth fournit des informations éducatives et ne remplace pas un avis médical.*`,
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
          >
            <Text style={{ fontSize: 20 }}>📎</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            placeholder={t('home.askPlaceholder')}
            placeholderTextColor={Colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
          />

          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() || isStreaming ? styles.sendBtnDisabled : null]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || isStreaming}
          >
            <Text style={styles.sendBtnText}>➤</Text>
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

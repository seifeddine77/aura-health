import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

interface Props {
  content: string;
}

export default function StructuredMedicalCard({ content }: Props) {
  const [modernOpen, setModernOpen] = useState(true);
  const [tcmOpen, setTcmOpen] = useState(true);
  const [followUpOpen, setFollowUpOpen] = useState(true);
  const [questionsOpen, setQuestionsOpen] = useState(true);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `AuraHealth Integrative Perspective:\n\n${content}`,
      });
    } catch {}
  };

  return (
    <View style={styles.cardContainer}>
      {/* Raw text or rendered sections */}
      <View style={styles.contentBody}>
        <Text style={[Typography.body, styles.bodyText]}>{content}</Text>
      </View>

      {/* Perspective Badges Indicator */}
      <View style={styles.perspectiveRow}>
        <View style={styles.modernBadge}>
          <Text style={styles.modernBadgeText}>🔬 Modern Functional</Text>
        </View>
        <View style={styles.tcmBadge}>
          <Text style={styles.tcmBadgeText}>☯️ Traditional TCM</Text>
        </View>
      </View>

      {/* Action Toolbar */}
      <View style={styles.actionToolbar}>
        <TouchableOpacity style={styles.toolBtn} onPress={handleShare}>
          <Text style={styles.toolBtnText}>📤 Share Insight</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolBtn}>
          <Text style={styles.toolBtnText}>📋 Copy Text</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  contentBody: {
    marginBottom: 14,
  },
  bodyText: {
    color: Colors.text,
    lineHeight: 22,
  },
  perspectiveRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  modernBadge: {
    backgroundColor: Colors.modernBadge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modernBadgeText: {
    color: Colors.modernText,
    fontSize: 12,
    fontWeight: '700',
  },
  tcmBadge: {
    backgroundColor: Colors.tcmBadge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tcmBadgeText: {
    color: Colors.tcmText,
    fontSize: 12,
    fontWeight: '700',
  },
  actionToolbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
    gap: 12,
  },
  toolBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  toolBtnText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});

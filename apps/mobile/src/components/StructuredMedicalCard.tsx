import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Platform,
} from 'react-native';
import AuraIcon, { IconName } from './AuraIcon';
import { useTranslation } from 'react-i18next';

interface Props {
  content: string;
}

interface ParsedSection {
  id: string;
  type: 'summary' | 'conventional' | 'tcm' | 'suggestions' | 'questions' | 'warning' | 'general';
  title: string;
  badge: string;
  iconName: IconName;
  iconColor: string;
  badgeBg: string;
  badgeText: string;
  cardBorder: string;
  accentBg: string;
  body: string;
}

export default function StructuredMedicalCard({ content }: Props) {
  const { t } = useTranslation();
  const { sections, disclaimer, rawFallback } = parseMedicalContent(content, t);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    sections.forEach((s) => {
      initial[s.id] = true;
    });
    return initial;
  });

  const [copiedStatus, setCopiedStatus] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `AuraHealth Integrative Consultation:\n\n${content}`,
      });
    } catch (err) {
      if (__DEV__) console.warn('Share sheet dismissed or unavailable', err);
    }
  };

  const handleCopyText = (textToCopy: string, label: string) => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      setCopiedStatus(label);
      setTimeout(() => setCopiedStatus(null), 2000);
    } else {
      Share.share({ message: textToCopy });
    }
  };

  if (sections.length > 0) {
    return (
      <View style={styles.cardContainer}>
        {/* Top Header Indicator Bar */}
        <View style={styles.topBadgeBar}>
          <View style={styles.integratedPill}>
            <AuraIcon name="sparkles" size={14} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.integratedPillText}>{t('chatCard.headerTitle')}</Text>
          </View>
          <View style={styles.badgeGroup}>
            <View style={styles.modernBadge}>
              <AuraIcon name="microscope" size={12} color="#0369A1" strokeWidth={2.2} />
              <Text style={styles.modernBadgeText}>{t('chatCard.functionalTag')}</Text>
            </View>
            <View style={styles.tcmBadge}>
              <AuraIcon name="compass" size={12} color="#B45309" strokeWidth={2.2} />
              <Text style={styles.tcmBadgeText}>{t('chatCard.tcmTag')}</Text>
            </View>
          </View>
        </View>

        {/* Render Each Parsed Section */}
        {sections.map((section) => {
          const isOpen = expandedSections[section.id] !== false;
          return (
            <View
              key={section.id}
              style={[
                styles.sectionCard,
                { borderColor: section.cardBorder, backgroundColor: section.accentBg },
              ]}
            >
              {/* Accordion Header */}
              <TouchableOpacity
                style={styles.sectionHeader}
                onPress={() => toggleSection(section.id)}
                activeOpacity={0.7}
              >
                <View style={styles.headerLeft}>
                  <View style={[styles.sectionIconCircle, { backgroundColor: section.badgeBg }]}>
                    <AuraIcon name={section.iconName} size={18} color={section.iconColor} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                    <View style={[styles.badgeTag, { backgroundColor: section.badgeBg }]}>
                      <Text style={[styles.badgeTagText, { color: section.badgeText }]}>
                        {section.badge}
                      </Text>
                    </View>
                  </View>
                </View>
                <AuraIcon
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color="#64748B"
                  strokeWidth={2}
                />
              </TouchableOpacity>

              {/* Collapsible Content */}
              {isOpen && (
                <View style={styles.sectionBody}>
                  {renderFormattedText(section.body)}

                  {/* Section copy trigger */}
                  <View style={styles.sectionFooter}>
                    <TouchableOpacity
                      style={styles.microCopyBtn}
                      onPress={() => handleCopyText(section.body, section.id)}
                      activeOpacity={0.7}
                    >
                      <AuraIcon
                        name={copiedStatus === section.id ? 'check' : 'copy'}
                        size={12}
                        color="#64748B"
                        strokeWidth={2}
                      />
                      <Text style={styles.microCopyText}>
                        {copiedStatus === section.id ? t('chatCard.copied') : t('chatCard.copy')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          );
        })}

        {/* Clinical Disclaimer */}
        {disclaimer && (
          <View style={styles.disclaimerContainer}>
            <AuraIcon name="shield-check" size={16} color="#0D9488" strokeWidth={2} />
            <Text style={styles.disclaimerText}>{disclaimer}</Text>
          </View>
        )}

        {/* Global Toolbar */}
        <View style={styles.actionToolbar}>
          <TouchableOpacity style={styles.toolBtn} onPress={handleShare} activeOpacity={0.7}>
            <AuraIcon name="share" size={13} color="#475569" strokeWidth={2} />
            <Text style={styles.toolBtnText}>{t('chatCard.shareReport')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => handleCopyText(content, 'all')}
            activeOpacity={0.7}
          >
            <AuraIcon
              name={copiedStatus === 'all' ? 'check' : 'copy'}
              size={13}
              color="#475569"
              strokeWidth={2}
            />
            <Text style={styles.toolBtnText}>
              {copiedStatus === 'all' ? t('chatCard.copiedAll') : t('chatCard.copyAll')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Fallback for unstructured or streaming text
  return (
    <View style={styles.cardContainer}>
      <View style={styles.perspectiveRow}>
        <View style={styles.modernBadge}>
          <AuraIcon name="microscope" size={12} color="#0369A1" strokeWidth={2.2} />
          <Text style={styles.modernBadgeText}>Functional Medicine</Text>
        </View>
        <View style={styles.tcmBadge}>
          <AuraIcon name="compass" size={12} color="#B45309" strokeWidth={2.2} />
          <Text style={styles.tcmBadgeText}>Traditional TCM</Text>
        </View>
      </View>

      <View style={styles.contentBody}>
        {renderFormattedText(rawFallback)}
      </View>

      <View style={styles.actionToolbar}>
        <TouchableOpacity style={styles.toolBtn} onPress={handleShare} activeOpacity={0.7}>
          <AuraIcon name="share" size={13} color="#475569" strokeWidth={2} />
          <Text style={styles.toolBtnText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolBtn}
          onPress={() => handleCopyText(content, 'raw')}
          activeOpacity={0.7}
        >
          <AuraIcon
            name={copiedStatus === 'raw' ? 'check' : 'copy'}
            size={13}
            color="#475569"
            strokeWidth={2}
          />
          <Text style={styles.toolBtnText}>
            {copiedStatus === 'raw' ? 'Copied' : 'Copy'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function parseMedicalContent(
  rawContent: string,
  t: (k: string) => string
): {
  sections: ParsedSection[];
  disclaimer?: string;
  rawFallback: string;
} {
  if (!rawContent) {
    return { sections: [], rawFallback: '' };
  }

  let cleanContent = rawContent;
  let disclaimerText: string | undefined;

  const disclaimerMatch = rawContent.match(
    /(?:\n---|\n)?(?:\*(?:Disclaimer|Avertissement\s*|إخلاء مسؤولية):|\b(?:Disclaimer|Avertissement\s*|إخلاء مسؤولية):)\s*([\s\S]*?)(?:\*|$)/i
  );
  if (disclaimerMatch) {
    disclaimerText = disclaimerMatch[1].trim();
    cleanContent = rawContent.replace(disclaimerMatch[0], '').trim();
  }

  const sectionRegex = /(?:^|\n)###\s+([^\n]+)\n([\s\S]*?)(?=(?:\n###\s+|$))/g;
  const sections: ParsedSection[] = [];
  let match: RegExpExecArray | null;

  while ((match = sectionRegex.exec(cleanContent)) !== null) {
    const rawTitle = match[1].trim();
    let rawBody = match[2].trim();
    rawBody = rawBody.replace(/(?:\r?\n)?---\s*$/g, '').trim();

    const lower = rawTitle.toLowerCase();
    let type: ParsedSection['type'] = 'general';
    let badge = t('chatCard.badgeDefault');
    let iconName: IconName = 'clipboard';
    let iconColor = '#0D9488';
    let badgeBg = '#E0F2FE';
    let badgeText = '#0369A1';
    let cardBorder = '#E2E8F0';
    let accentBg = '#FFFFFF';

    if (
      lower.includes('summary') ||
      lower.includes('résumé') ||
      lower.includes('synthèse') ||
      lower.includes('الخلاصة') ||
      lower.includes('ملخص') ||
      lower.includes('1.')
    ) {
      type = 'summary';
      badge = t('chatCard.badgeSummary');
      iconName = 'sparkles';
      iconColor = '#0284C7';
      badgeBg = '#E0F2FE';
      badgeText = '#0369A1';
      cardBorder = '#BAE6FD';
      accentBg = '#F0F9FF';
    } else if (
      lower.includes('modern') ||
      lower.includes('functional') ||
      lower.includes('conventional') ||
      lower.includes('moderne') ||
      lower.includes('fonctionnelle') ||
      lower.includes('الطب الحديث') ||
      lower.includes('الوظيفي') ||
      lower.includes('2.')
    ) {
      type = 'conventional';
      badge = t('chatCard.badgeModern');
      iconName = 'microscope';
      iconColor = '#0D9488';
      badgeBg = '#E0F7FA';
      badgeText = '#00796B';
      cardBorder = '#99F6E4';
      accentBg = '#F0FDFA';
    } else if (
      lower.includes('traditional') ||
      lower.includes('tcm') ||
      lower.includes('chinese') ||
      lower.includes('mtc') ||
      lower.includes('traditionnelle') ||
      lower.includes('الصيني') ||
      lower.includes('3.')
    ) {
      type = 'tcm';
      badge = t('chatCard.badgeTcm');
      iconName = 'compass';
      iconColor = '#D97706';
      badgeBg = '#FEF3C7';
      badgeText = '#B45309';
      cardBorder = '#FDE68A';
      accentBg = '#FFFBEB';
    } else if (
      lower.includes('follow-up') ||
      lower.includes('suggestions') ||
      lower.includes('lifestyle') ||
      lower.includes('actions') ||
      lower.includes('suivi') ||
      lower.includes('خطوات') ||
      lower.includes('توصيات') ||
      lower.includes('4.')
    ) {
      type = 'suggestions';
      badge = t('chatCard.badgeSuggestions');
      iconName = 'activity';
      iconColor = '#059669';
      badgeBg = '#D1FAE5';
      badgeText = '#065F46';
      cardBorder = '#A7F3D0';
      accentBg = '#ECFDF5';
    } else if (
      lower.includes('questions') ||
      lower.includes('doctor') ||
      lower.includes('médecin') ||
      lower.includes('أسئلة') ||
      lower.includes('طبيب') ||
      lower.includes('5.')
    ) {
      type = 'questions';
      badge = t('chatCard.badgeQuestions');
      iconName = 'message-circle';
      iconColor = '#7C3AED';
      badgeBg = '#EDE9FE';
      badgeText = '#5B21B6';
      cardBorder = '#DDD6FE';
      accentBg = '#F5F3FF';
    } else if (
      lower.includes('when to seek') ||
      lower.includes('seek care') ||
      lower.includes('red flag') ||
      lower.includes('consulter') ||
      lower.includes('urgence') ||
      lower.includes('طوارئ') ||
      lower.includes('تنبيه') ||
      lower.includes('6.')
    ) {
      type = 'warning';
      badge = t('chatCard.badgeWarning');
      iconName = 'alert-triangle';
      iconColor = '#DC2626';
      badgeBg = '#FEE2E2';
      badgeText = '#991B1B';
      cardBorder = '#FECACA';
      accentBg = '#FEF2F2';
    }

    const cleanTitle = rawTitle.replace(/^\d+\.\s*/, '');

    sections.push({
      id: `sec-${sections.length}-${type}`,
      type,
      title: cleanTitle,
      badge,
      iconName,
      iconColor,
      badgeBg,
      badgeText,
      cardBorder,
      accentBg,
      body: rawBody,
    });
  }

  return {
    sections,
    disclaimer: disclaimerText,
    rawFallback: cleanContent,
  };
}

function renderFormattedText(text: string) {
  if (!text) return null;

  const lines = text.split('\n');

  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <View key={idx} style={{ height: 6 }} />;
    }

    const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
    const isNumbered = /^\d+\.\s+/.test(trimmed);

    if (isBullet) {
      const cleanBulletText = trimmed.replace(/^[•\-\*]\s*/, '');
      return (
        <View key={idx} style={styles.bulletRow}>
          <View style={styles.bulletDotCircle} />
          <Text style={styles.bulletText}>{renderInlineBold(cleanBulletText)}</Text>
        </View>
      );
    }

    if (isNumbered) {
      const match = trimmed.match(/^(\d+\.)\s+(.*)/);
      const numLabel = match ? match[1] : '1.';
      const rest = match ? match[2] : trimmed;
      return (
        <View key={idx} style={styles.numberedRow}>
          <Text style={styles.numberedBadge}>{numLabel}</Text>
          <Text style={styles.numberedText}>{renderInlineBold(rest)}</Text>
        </View>
      );
    }

    return (
      <Text key={idx} style={styles.paragraphText}>
        {renderInlineBold(trimmed)}
      </Text>
    );
  });
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={index} style={styles.boldText}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <Text key={index} style={{ fontStyle: 'italic' }}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return part;
  });
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
    elevation: 3,
    maxWidth: '100%',
  },
  topBadgeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 8,
  },
  integratedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  integratedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  badgeGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  perspectiveRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  modernBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modernBadgeText: {
    color: '#0369A1',
    fontSize: 11,
    fontWeight: '700',
  },
  tcmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tcmBadgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  sectionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  badgeTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeTagText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sectionBody: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 12,
  },
  paragraphText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
    marginBottom: 6,
  },
  boldText: {
    fontWeight: '700',
    color: '#0F172A',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    paddingLeft: 4,
  },
  bulletDotCircle: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0D9488',
    marginTop: 8,
    marginRight: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
    lineHeight: 21,
  },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    paddingLeft: 4,
  },
  numberedBadge: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7C3AED',
    marginRight: 8,
    lineHeight: 20,
  },
  numberedText: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
    lineHeight: 21,
  },
  sectionFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  microCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderRadius: 6,
  },
  microCopyText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'flex-start',
    gap: 10,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  contentBody: {
    marginBottom: 14,
  },
  actionToolbar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
    gap: 12,
    justifyContent: 'flex-end',
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  toolBtnText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
});

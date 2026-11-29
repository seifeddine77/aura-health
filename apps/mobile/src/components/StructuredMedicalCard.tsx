import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Platform,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

interface Props {
  content: string;
}

interface ParsedSection {
  id: string;
  type: 'summary' | 'conventional' | 'tcm' | 'suggestions' | 'questions' | 'warning' | 'general';
  title: string;
  badge: string;
  icon: string;
  badgeBg: string;
  badgeText: string;
  cardBorder: string;
  accentBg: string;
  body: string;
}

export default function StructuredMedicalCard({ content }: Props) {
  // Parsing logic
  const { sections, disclaimer, rawFallback } = parseMedicalContent(content);

  // Expanded state map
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
    } catch {}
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

  // If content has structured sections
  if (sections.length > 0) {
    return (
      <View style={styles.cardContainer}>
        {/* Header Indicator */}
        <View style={styles.topBadgeBar}>
          <View style={styles.integratedPill}>
            <Text style={styles.integratedPillText}>🌿 Integrative Health Analysis</Text>
          </View>
          <View style={styles.badgeGroup}>
            <View style={styles.modernBadge}>
              <Text style={styles.modernBadgeText}>🔬 Functional</Text>
            </View>
            <View style={styles.tcmBadge}>
              <Text style={styles.tcmBadgeText}>☯️ TCM</Text>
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
                  <Text style={styles.sectionIcon}>{section.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                    <View style={[styles.badgeTag, { backgroundColor: section.badgeBg }]}>
                      <Text style={[styles.badgeTagText, { color: section.badgeText }]}>
                        {section.badge}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text style={styles.chevron}>{isOpen ? '▲' : '▼'}</Text>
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
                    >
                      <Text style={styles.microCopyText}>
                        {copiedStatus === section.id ? '✓ Copied' : '📋 Copy'}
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
            <Text style={styles.disclaimerIcon}>🛡️</Text>
            <Text style={styles.disclaimerText}>{disclaimer}</Text>
          </View>
        )}

        {/* Global Toolbar */}
        <View style={styles.actionToolbar}>
          <TouchableOpacity style={styles.toolBtn} onPress={handleShare}>
            <Text style={styles.toolBtnText}>📤 Share Report</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolBtn}
            onPress={() => handleCopyText(content, 'all')}
          >
            <Text style={styles.toolBtnText}>
              {copiedStatus === 'all' ? '✓ Copied All' : '📋 Copy Consultation'}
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
          <Text style={styles.modernBadgeText}>🔬 Functional Medicine</Text>
        </View>
        <View style={styles.tcmBadge}>
          <Text style={styles.tcmBadgeText}>☯️ Traditional TCM</Text>
        </View>
      </View>

      <View style={styles.contentBody}>
        {renderFormattedText(rawFallback)}
      </View>

      <View style={styles.actionToolbar}>
        <TouchableOpacity style={styles.toolBtn} onPress={handleShare}>
          <Text style={styles.toolBtnText}>📤 Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolBtn}
          onPress={() => handleCopyText(content, 'raw')}
        >
          <Text style={styles.toolBtnText}>
            {copiedStatus === 'raw' ? '✓ Copied' : '📋 Copy Text'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// -------------------------------------------------------------
// Helper: Parser for 6-section medical response format
// -------------------------------------------------------------
function parseMedicalContent(rawContent: string): {
  sections: ParsedSection[];
  disclaimer?: string;
  rawFallback: string;
} {
  if (!rawContent) {
    return { sections: [], rawFallback: '' };
  }

  // Separate disclaimer if present
  let cleanContent = rawContent;
  let disclaimerText: string | undefined;

  const disclaimerMatch = rawContent.match(
    /(?:\n---|\n)?(?:\*Disclaimer:|\bDisclaimer:)\s*([\s\S]*?)(?:\*|$)/i
  );
  if (disclaimerMatch) {
    disclaimerText = `Disclaimer: ${disclaimerMatch[1].trim()}`;
    cleanContent = rawContent.replace(disclaimerMatch[0], '').trim();
  }

  const sectionRegex = /(?:^|\n)###\s+([^\n]+)\n([\s\S]*?)(?=(?:\n###\s+|$))/g;
  const sections: ParsedSection[] = [];
  let match: RegExpExecArray | null;

  while ((match = sectionRegex.exec(cleanContent)) !== null) {
    const rawTitle = match[1].trim();
    let rawBody = match[2].trim();
    // Clean trailing horizontal dividers
    rawBody = rawBody.replace(/(?:\r?\n)?---\s*$/g, '').trim();

    const lower = rawTitle.toLowerCase();
    let type: ParsedSection['type'] = 'general';
    let badge = 'Perspective';
    let icon = '📋';
    let badgeBg = '#E0F2FE';
    let badgeText = '#0369A1';
    let cardBorder = '#E2E8F0';
    let accentBg = '#FFFFFF';

    if (lower.includes('summary') || lower.includes('1.')) {
      type = 'summary';
      badge = 'Executive Summary';
      icon = '💡';
      badgeBg = '#E0F2FE';
      badgeText = '#0369A1';
      cardBorder = '#BAE6FD';
      accentBg = '#F0F9FF';
    } else if (lower.includes('modern') || lower.includes('functional') || lower.includes('conventional') || lower.includes('2.')) {
      type = 'conventional';
      badge = 'Modern Biochemical';
      icon = '🔬';
      badgeBg = '#E0F7FA';
      badgeText = '#00796B';
      cardBorder = '#99F6E4';
      accentBg = '#F0FDFA';
    } else if (lower.includes('traditional') || lower.includes('tcm') || lower.includes('chinese') || lower.includes('3.')) {
      type = 'tcm';
      badge = 'Holistic Energetics';
      icon = '☯️';
      badgeBg = '#FEF3C7';
      badgeText = '#B45309';
      cardBorder = '#FDE68A';
      accentBg = '#FFFBEB';
    } else if (lower.includes('follow-up') || lower.includes('suggestions') || lower.includes('lifestyle') || lower.includes('4.')) {
      type = 'suggestions';
      badge = 'Actionable Protocol';
      icon = '🌿';
      badgeBg = '#D1FAE5';
      badgeText = '#065F46';
      cardBorder = '#A7F3D0';
      accentBg = '#ECFDF5';
    } else if (lower.includes('questions') || lower.includes('doctor') || lower.includes('5.')) {
      type = 'questions';
      badge = 'Clinical Dialogue';
      icon = '🩺';
      badgeBg = '#EDE9FE';
      badgeText = '#5B21B6';
      cardBorder = '#DDD6FE';
      accentBg = '#F5F3FF';
    } else if (lower.includes('when to seek') || lower.includes('seek care') || lower.includes('red flag') || lower.includes('6.')) {
      type = 'warning';
      badge = 'Urgent Safety';
      icon = '⚠️';
      badgeBg = '#FEE2E2';
      badgeText = '#991B1B';
      cardBorder = '#FECACA';
      accentBg = '#FEF2F2';
    }

    // Strip leading numbering from clean display title
    const cleanTitle = rawTitle.replace(/^\d+\.\s*/, '');

    sections.push({
      id: `sec-${sections.length}-${type}`,
      type,
      title: cleanTitle,
      badge,
      icon,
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

// -------------------------------------------------------------
// Helper: Render formatted paragraphs, bold text, and bullet lists
// -------------------------------------------------------------
function renderFormattedText(text: string) {
  if (!text) return null;

  const lines = text.split('\n');

  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <View key={idx} style={{ height: 6 }} />;
    }

    // Check for bullet list
    const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
    // Check for numbered list
    const isNumbered = /^\d+\.\s+/.test(trimmed);

    if (isBullet) {
      const cleanBulletText = trimmed.replace(/^[•\-\*]\s*/, '');
      return (
        <View key={idx} style={styles.bulletRow}>
          <Text style={styles.bulletDot}>•</Text>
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

    // Regular paragraph
    return (
      <Text key={idx} style={styles.paragraphText}>
        {renderInlineBold(trimmed)}
      </Text>
    );
  });
}

// Inline bold formatter (**bold**)
function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return (
        <Text key={index} style={styles.boldText}>
          {inner}
        </Text>
      );
    }
    return part;
  });
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    maxWidth: '100%',
  },
  topBadgeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 8,
  },
  integratedPill: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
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
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modernBadgeText: {
    color: '#0369A1',
    fontSize: 11,
    fontWeight: '700',
  },
  tcmBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tcmBadgeText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 12,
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
    gap: 10,
  },
  sectionIcon: {
    fontSize: 22,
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
  chevron: {
    fontSize: 12,
    color: '#64748B',
    paddingLeft: 8,
  },
  sectionBody: {
    paddingHorizontal: 14,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 10,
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
  bulletDot: {
    fontSize: 16,
    color: '#0D9488',
    marginRight: 8,
    lineHeight: 20,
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
    marginTop: 6,
  },
  microCopyBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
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
    borderRadius: 10,
    padding: 12,
    marginTop: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'flex-start',
    gap: 8,
  },
  disclaimerIcon: {
    fontSize: 16,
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

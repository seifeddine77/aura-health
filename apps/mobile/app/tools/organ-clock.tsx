import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  MeridianWindow,
  getActiveMeridianInfo,
  getLocalizedOrganClock,
} from '../../src/features/tcmClockData';
import { useAuthStore } from '../../src/store/authStore';
import AuraIcon from '../../src/components/AuraIcon';

export default function OrganClockScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { isAuthenticated, canAccessChat } = useAuthStore();
  const [now, setNow] = useState<Date>(() => new Date());
  const liveInfo = getActiveMeridianInfo(now, i18n.language);
  const localizedClock = getLocalizedOrganClock(i18n.language);

  const [selectedId, setSelectedId] = useState<string>(liveInfo.current.id);
  const [followLive, setFollowLive] = useState<boolean>(true);

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setNow(d);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (followLive) {
      setSelectedId(liveInfo.current.id);
    }
  }, [liveInfo.current.id, followLive]);

  const inspected: MeridianWindow =
    localizedClock.find((m) => m.id === selectedId) || liveInfo.current;
  const isInspectingLive = inspected.id === liveInfo.current.id;

  const formatCountdown = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  // Helper to build SVG wedge paths on 24h dial (320x320 coordinate space, center 160,160)
  const cx = 160;
  const cy = 160;
  const outerR = 142;
  const innerR = 66;

  const describeWedge = (index: number) => {
    const stepDeg = 30;
    const startDeg = index * stepDeg - 90 - stepDeg / 2;
    const endDeg = startDeg + stepDeg;
    const toRad = (deg: number) => (deg * Math.PI) / 180;

    const x1 = cx + outerR * Math.cos(toRad(startDeg));
    const y1 = cy + outerR * Math.sin(toRad(startDeg));
    const x2 = cx + outerR * Math.cos(toRad(endDeg));
    const y2 = cy + outerR * Math.sin(toRad(endDeg));

    const ix1 = cx + innerR * Math.cos(toRad(endDeg));
    const iy1 = cy + innerR * Math.sin(toRad(endDeg));
    const ix2 = cx + innerR * Math.cos(toRad(startDeg));
    const iy2 = cy + innerR * Math.sin(toRad(startDeg));

    const midDeg = startDeg + stepDeg / 2;
    const labelR = (outerR + innerR) / 2;
    const lx = cx + labelR * Math.cos(toRad(midDeg));
    const ly = cy + labelR * Math.sin(toRad(midDeg));

    const path = [
      `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 0 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
      'Z',
    ].join(' ');

    return { path, lx, ly };
  };

  const handleSelectWedge = (id: string) => {
    setSelectedId(id);
    setFollowLive(id === liveInfo.current.id);
  };

  const handleConsultOrgan = () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (!canAccessChat) {
      router.push('/(auth)/onboarding');
      return;
    }
    router.push({
      pathname: '/chat/new',
      params: { initialPrompt: inspected.inquiryPrompt },
    });
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Navigation Back */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.75}
          >
            <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.backBtnText}>{t('common.back')}</Text>
          </TouchableOpacity>

          {!isInspectingLive && (
            <TouchableOpacity
              style={styles.liveJumpBtn}
              onPress={() => {
                setSelectedId(liveInfo.current.id);
                setFollowLive(true);
              }}
              activeOpacity={0.8}
            >
              <AuraIcon name="clock" size={13} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.liveJumpText}>{t('toolsExtra.jumpNow')} ({liveInfo.formattedTime})</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Live Circadian Banner */}
        <View style={styles.liveBannerCard}>
          <View style={styles.liveBannerTop}>
            <View style={styles.liveStatusPill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveStatusText}>
                {t('toolsExtra.activeMeridian')} • {liveInfo.formattedTime}
              </Text>
            </View>
            <View
              style={[
                styles.elementPill,
                {
                  backgroundColor: liveInfo.current.elementBg,
                  borderColor: liveInfo.current.elementBorder,
                },
              ]}
            >
              <Text style={[styles.elementPillText, { color: liveInfo.current.elementColor }]}>
                {liveInfo.current.elementLabel || liveInfo.current.element} • {liveInfo.current.polarity}
              </Text>
            </View>
          </View>

          <Text style={styles.liveOrganTitle}>
            {t('toolsExtra.meridianLabel')} {liveInfo.current.organ} ({liveInfo.current.timeRange})
          </Text>
          <Text style={styles.liveOrganHeadline}>{liveInfo.current.headline}</Text>

          <View style={styles.progressSection}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressCaption}>{t('toolsExtra.currentCycle')}</Text>
              <Text style={styles.progressCountdown}>
                {t('toolsExtra.shiftsTo')} {liveInfo.next.organ} {t('toolsExtra.inTime')} {formatCountdown(liveInfo.minutesRemaining)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${liveInfo.progressPercent}%`,
                    backgroundColor: liveInfo.current.elementColor,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Interactive 24h Horary Organ Clock */}
        <View style={styles.clockCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardHeading}>{t('toolsExtra.clockTitle')}</Text>
              <Text style={styles.cardSub}>
                {t('toolsExtra.clockSub')}
              </Text>
            </View>
          </View>

          {Platform.OS === 'web' && (
            <View style={styles.svgDialContainer}>
              <svg width={320} height={320} viewBox="0 0 320 320" style={{ maxWidth: '100%' }}>
                {localizedClock.map((item, idx) => {
                  const { path, lx, ly } = describeWedge(idx);
                  const isSelected = item.id === inspected.id;
                  const isLive = item.id === liveInfo.current.id;
                  const fill = isSelected
                    ? item.elementColor
                    : isLive
                    ? item.elementBg
                    : '#F8FAFC';
                  const stroke = isSelected ? '#0F172A' : isLive ? item.elementColor : '#CBD5E1';
                  const textColor = isSelected ? '#FFFFFF' : '#334155';

                  return (
                    <g
                      key={item.id}
                      onClick={() => handleSelectWedge(item.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <path
                        d={path}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? 2 : 1.2}
                      />
                      <text
                        x={lx}
                        y={ly - 4}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill={textColor}
                        fontFamily="system-ui, -apple-system, sans-serif"
                      >
                        {item.organ.split(' ')[0]}
                      </text>
                      <text
                        x={lx}
                        y={ly + 8}
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="600"
                        fill={isSelected ? '#E2E8F0' : '#64748B'}
                        fontFamily="system-ui, -apple-system, sans-serif"
                      >
                        {item.shortRange}
                      </text>
                    </g>
                  );
                })}
                {/* Inner Hub */}
                <circle cx={cx} cy={cy} r={innerR - 4} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={1.5} />
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0D9488"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {isInspectingLive ? t('toolsExtra.liveNowHub') : t('toolsExtra.selectedHub')}
                </text>
                <text
                  x={cx}
                  y={cy + 6}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="#0F172A"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {inspected.organ.split(' ')[0]}
                </text>
                <text
                  x={cx}
                  y={cy + 22}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="600"
                  fill="#64748B"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {inspected.shortRange}h
                </text>
              </svg>
            </View>
          )}

          {/* Tactile Pill Selector (works cleanly on mobile + quick accessible desktop selection) */}
          <View style={styles.pillGrid}>
            {localizedClock.map((item) => {
              const active = item.id === inspected.id;
              const live = item.id === liveInfo.current.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.meridianChip,
                    active && {
                      backgroundColor: item.elementColor,
                      borderColor: item.elementColor,
                    },
                    !active && live && {
                      borderColor: item.elementColor,
                      backgroundColor: item.elementBg,
                    },
                  ]}
                  onPress={() => handleSelectWedge(item.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.meridianChipOrgan,
                      active && { color: '#FFFFFF' },
                    ]}
                    numberOfLines={1}
                  >
                    {item.organ}
                  </Text>
                  <Text
                    style={[
                      styles.meridianChipTime,
                      active && { color: '#E2E8F0' },
                    ]}
                  >
                    {item.shortRange}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Detailed Inspector Panel for Selected Meridian */}
        <View style={styles.detailCard}>
          <View style={styles.detailTopRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.detailBadgesRow}>
                <View
                  style={[
                    styles.elementPill,
                    {
                      backgroundColor: inspected.elementBg,
                      borderColor: inspected.elementBorder,
                    },
                  ]}
                >
                  <Text style={[styles.elementPillText, { color: inspected.elementColor }]}>
                    {t('toolsExtra.elementWord')} {inspected.elementLabel || inspected.element} • {inspected.polarity}
                  </Text>
                </View>
                {isInspectingLive && (
                  <View style={styles.nowTag}>
                    <Text style={styles.nowTagText}>{t('toolsExtra.activeNowBadge')}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.detailTitle}>{t('toolsExtra.meridianLabel')} {inspected.organ}</Text>
              <Text style={styles.detailWindow}>{inspected.timeRange}</Text>
            </View>
          </View>

          {/* Modern Physiology */}
          <View style={styles.modernBox}>
            <View style={styles.boxHeader}>
              <AuraIcon name="microscope" size={14} color="#0369A1" strokeWidth={2.2} />
              <Text style={styles.modernBoxLabel}>{t('toolsExtra.modernPhysiology')}</Text>
            </View>
            <Text style={styles.boxBody}>{inspected.modernPhysiology}</Text>
          </View>

          {/* TCM Energetics */}
          <View style={styles.tcmBox}>
            <View style={styles.boxHeader}>
              <AuraIcon name="compass" size={14} color="#B45309" strokeWidth={2.2} />
              <Text style={styles.tcmBoxLabel}>{t('toolsExtra.tcmEnergetics')}</Text>
            </View>
            <Text style={styles.boxBody}>{inspected.tcmEnergetics}</Text>
          </View>

          {/* Practical Guidance Grid */}
          <View style={styles.guidanceRow}>
            <View style={styles.guidanceCardDo}>
              <View style={styles.guidanceHeader}>
                <AuraIcon name="check-circle" size={14} color="#059669" strokeWidth={2.2} />
                <Text style={[styles.guidanceLabel, { color: '#065F46' }]}>{t('toolsExtra.alignWith')}</Text>
              </View>
              <Text style={styles.guidanceText}>{inspected.supportiveAction}</Text>
            </View>

            <View style={styles.guidanceCardAvoid}>
              <View style={styles.guidanceHeader}>
                <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2.2} />
                <Text style={[styles.guidanceLabel, { color: '#991B1B' }]}>{t('toolsExtra.minimize')}</Text>
              </View>
              <Text style={styles.guidanceText}>{inspected.avoidAction}</Text>
            </View>
          </View>

          {/* Acupoint & Emotion Footer */}
          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <AuraIcon name="sparkles" size={14} color="#0D9488" strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>{t('toolsExtra.acupointLabel')}</Text>
                <Text style={styles.metaValue}>{inspected.acupoint}</Text>
              </View>
            </View>
            <View style={styles.metaItem}>
              <AuraIcon name="heart" size={14} color="#E11D48" strokeWidth={2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>{t('toolsExtra.emotionLabel')}</Text>
                <Text style={styles.metaValue}>{inspected.emotionFocus}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.consultBtn}
            onPress={handleConsultOrgan}
            activeOpacity={0.85}
          >
            <AuraIcon name="message-circle" size={16} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.consultBtnText}>
              {t('toolsExtra.consultAuraPrefix')} {inspected.organ}
            </Text>
            <AuraIcon name="arrow-right" size={15} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 20 : 12,
    paddingBottom: 40,
    maxWidth: 920,
    width: '100%',
    alignSelf: 'center',
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },
  liveJumpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  liveJumpText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  liveBannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  liveBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  liveStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  liveStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: 0.4,
  },
  elementPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  elementPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  liveOrganTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  liveOrganHeadline: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 14,
  },
  progressSection: {
    gap: 6,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressCaption: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  progressCountdown: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  progressTrack: {
    height: 7,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  clockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: {
    marginBottom: 14,
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  svgDialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  meridianChip: {
    minWidth: 94,
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  meridianChipOrgan: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  meridianChipTime: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 1,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  detailTopRow: {
    marginBottom: 14,
  },
  detailBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  nowTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  nowTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  detailWindow: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0D9488',
    marginTop: 2,
  },
  modernBox: {
    backgroundColor: '#F0F9FF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginBottom: 10,
  },
  tcmBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 12,
  },
  boxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  modernBoxLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0369A1',
    letterSpacing: 0.4,
  },
  tcmBoxLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
    letterSpacing: 0.4,
  },
  boxBody: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },
  guidanceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  guidanceCardDo: {
    flex: 1,
    minWidth: 220,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  guidanceCardAvoid: {
    flex: 1,
    minWidth: 220,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  guidanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  guidanceLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  guidanceText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  metaItem: {
    flex: 1,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 1,
  },
  consultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
  },
  consultBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

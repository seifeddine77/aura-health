import React from 'react';
import { View, Text, Platform, StyleSheet } from 'react-native';

export type IconName =
  | 'leaf'
  | 'activity'
  | 'clipboard'
  | 'message-circle'
  | 'user'
  | 'upload-cloud'
  | 'file-text'
  | 'alert-triangle'
  | 'shield-check'
  | 'microscope'
  | 'compass'
  | 'moon'
  | 'zap'
  | 'check'
  | 'check-circle'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-right'
  | 'chevron-left'
  | 'arrow-right'
  | 'arrow-left'
  | 'search'
  | 'send'
  | 'edit'
  | 'share'
  | 'copy'
  | 'sparkles'
  | 'phone'
  | 'trash'
  | 'download'
  | 'x'
  | 'lock'
  | 'heart'
  | 'pill'
  | 'plus'
  | 'info';

interface AuraIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: any;
}

// Crisp modern SVG path definitions (Feather / Apple SF Symbols style)
const ICON_PATHS: Record<IconName, { d?: string; paths?: string[]; circles?: { cx: number; cy: number; r: number }[]; lines?: { x1: number; y1: number; x2: number; y2: number }[]; poly?: string[] }> = {
  leaf: {
    d: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z',
    paths: ['M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12'],
  },
  activity: {
    d: 'M22 12h-4l-3 9L9 3l-3 9H2',
  },
  clipboard: {
    paths: [
      'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
      'M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1Z',
    ],
  },
  'message-circle': {
    d: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z',
  },
  user: {
    paths: [
      'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2',
    ],
    circles: [{ cx: 12, cy: 7, r: 4 }],
  },
  'upload-cloud': {
    paths: [
      'M16 16l-4-4-4 4',
      'M12 12v9',
      'M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3',
    ],
  },
  'file-text': {
    paths: [
      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
      'M14 2v6h6',
      'M16 13H8',
      'M16 17H8',
      'M10 9H8',
    ],
  },
  'alert-triangle': {
    paths: [
      'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
      'M12 9v4',
      'M12 17h.01',
    ],
  },
  'shield-check': {
    paths: [
      'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
      'M9 12l2 2 4-4',
    ],
  },
  microscope: {
    paths: [
      'M6 18h8',
      'M3 22h18',
      'M14 22a7 7 0 1 0 0-14h-1',
      'M9 14h2',
      'M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2',
      'M12 6V3a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3',
    ],
  },
  compass: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z'],
  },
  moon: {
    d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
  },
  zap: {
    d: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  },
  check: {
    d: 'M20 6L9 17l-5-5',
  },
  'check-circle': {
    paths: [
      'M22 11.08V12a10 10 0 1 1-5.93-9.14',
      'M22 4L12 14.01l-3-3',
    ],
  },
  'chevron-down': {
    d: 'M6 9l6 6 6-6',
  },
  'chevron-up': {
    d: 'M18 15l-6-6-6 6',
  },
  'chevron-right': {
    d: 'M9 18l6-6-6-6',
  },
  'chevron-left': {
    d: 'M15 18l-6-6 6-6',
  },
  'arrow-right': {
    paths: ['M5 12h14', 'M12 5l7 7-7 7'],
  },
  'arrow-left': {
    paths: ['M19 12H5', 'M12 19l-7-7 7-7'],
  },
  search: {
    circles: [{ cx: 11, cy: 11, r: 8 }],
    lines: [{ x1: 21, y1: 21, x2: 16.65, y2: 16.65 }],
  },
  send: {
    paths: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  },
  edit: {
    paths: [
      'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7',
      'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
    ],
  },
  share: {
    circles: [
      { cx: 18, cy: 5, r: 3 },
      { cx: 6, cy: 12, r: 3 },
      { cx: 18, cy: 19, r: 3 },
    ],
    lines: [
      { x1: 8.59, y1: 13.51, x2: 15.42, y2: 17.49 },
      { x1: 15.41, y1: 6.51, x2: 8.59, y2: 10.49 },
    ],
  },
  copy: {
    paths: [
      'M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
      'M16 4h2a2 2 0 0 1 2 2v4',
      'M21 14H11a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2z',
    ],
  },
  sparkles: {
    paths: [
      'M12 3v3m0 12v3m9-9h-3M6 12H3m14.36-5.36l-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0l-2.12-2.12M7.76 7.76L5.64 5.64',
    ],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  phone: {
    d: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
  },
  trash: {
    paths: [
      'M3 6h18',
      'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
      'M10 11v6',
      'M14 11v6',
    ],
  },
  download: {
    paths: [
      'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
      'M7 10l5 5 5-5',
      'M12 15V3',
    ],
  },
  x: {
    lines: [
      { x1: 18, y1: 6, x2: 6, y2: 18 },
      { x1: 6, y1: 6, x2: 18, y2: 18 },
    ],
  },
  lock: {
    paths: [
      'M7 11V7a5 5 0 0 1 10 0v4',
      'M4 11h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z',
    ],
  },
  heart: {
    d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  },
  pill: {
    paths: [
      'M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z',
      'M8.5 8.5l7 7',
    ],
  },
  plus: {
    lines: [
      { x1: 12, y1: 5, x2: 12, y2: 19 },
      { x1: 5, y1: 12, x2: 19, y2: 12 },
    ],
  },
  info: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    lines: [
      { x1: 12, y1: 16, x2: 12, y2: 12 },
      { x1: 12, y1: 8, x2: 12.01, y2: 8 },
    ],
  },
};

export default function AuraIcon({
  name,
  size = 20,
  color = '#0D9488',
  strokeWidth = 2,
  style,
}: AuraIconProps) {
  const iconDef = ICON_PATHS[name] || ICON_PATHS.activity;

  if (Platform.OS === 'web') {
    return (
      <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ display: 'block' }}
        >
          {iconDef.d && <path d={iconDef.d} />}
          {iconDef.paths && iconDef.paths.map((p, i) => <path key={i} d={p} />)}
          {iconDef.circles &&
            iconDef.circles.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={c.r} />)}
          {iconDef.lines &&
            iconDef.lines.map((l, i) => (
              <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
            ))}
        </svg>
      </View>
    );
  }

  // Native typography fallback
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ fontSize: size * 0.8, color }}>•</Text>
    </View>
  );
}

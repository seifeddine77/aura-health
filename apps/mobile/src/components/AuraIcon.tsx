import React from 'react';
import { View, Text, Platform } from 'react-native';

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
  | 'plus-circle'
  | 'info'
  | 'sun'
  | 'clock'
  | 'flame'
  | 'droplet'
  | 'wind'
  | 'eye'
  | 'eye-off'
  | 'log-out'
  | 'log-in'
  | 'sliders'
  | 'trending-up'
  | 'bar-chart'
  | 'calendar'
  | 'award'
  | 'refresh-cw'
  | 'layers'
  | 'globe'
  | 'help-circle'
  | 'printer'
  | 'book-open';

interface AuraIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: any;
}

const ICON_PATHS: Record<
  IconName,
  {
    d?: string;
    paths?: string[];
    circles?: { cx: number; cy: number; r: number }[];
    lines?: { x1: number; y1: number; x2: number; y2: number }[];
    rects?: { x: number; y: number; width: number; height: number; rx?: number }[];
  }
> = {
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
    paths: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'],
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
  'chevron-down': { d: 'M6 9l6 6 6-6' },
  'chevron-up': { d: 'M18 15l-6-6-6 6' },
  'chevron-right': { d: 'M9 18l6-6-6-6' },
  'chevron-left': { d: 'M15 18l-6-6 6-6' },
  'arrow-right': { paths: ['M5 12h14', 'M12 5l7 7-7 7'] },
  'arrow-left': { paths: ['M19 12H5', 'M12 19l-7-7 7-7'] },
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
    paths: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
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
  'plus-circle': {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    lines: [
      { x1: 12, y1: 8, x2: 12, y2: 16 },
      { x1: 8, y1: 12, x2: 16, y2: 12 },
    ],
  },
  info: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    lines: [
      { x1: 12, y1: 16, x2: 12, y2: 12 },
      { x1: 12, y1: 8, x2: 12.01, y2: 8 },
    ],
  },
  sun: {
    circles: [{ cx: 12, cy: 12, r: 4 }],
    lines: [
      { x1: 12, y1: 2, x2: 12, y2: 4 },
      { x1: 12, y1: 20, x2: 12, y2: 22 },
      { x1: 4.93, y1: 4.93, x2: 6.34, y2: 6.34 },
      { x1: 17.66, y1: 17.66, x2: 19.07, y2: 19.07 },
      { x1: 2, y1: 12, x2: 4, y2: 12 },
      { x1: 20, y1: 12, x2: 22, y2: 12 },
      { x1: 6.34, y1: 17.66, x2: 4.93, y2: 19.07 },
      { x1: 19.07, y1: 4.93, x2: 17.66, y2: 6.34 },
    ],
  },
  clock: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M12 6v6l4 2'],
  },
  flame: {
    d: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  },
  droplet: {
    d: 'M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z',
  },
  wind: {
    paths: [
      'M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2',
      'M9.6 4.6A2 2 0 1 1 11 8H2',
      'M12.6 19.4A2 2 0 1 0 14 16H2',
    ],
  },
  eye: {
    paths: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  'eye-off': {
    paths: [
      'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24',
    ],
    lines: [{ x1: 1, y1: 1, x2: 23, y2: 23 }],
  },
  'log-out': {
    paths: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  },
  'log-in': {
    paths: ['M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4', 'M10 17l5-5-5-5', 'M15 12H3'],
  },
  sliders: {
    lines: [
      { x1: 4, y1: 21, x2: 4, y2: 14 },
      { x1: 4, y1: 10, x2: 4, y2: 3 },
      { x1: 12, y1: 21, x2: 12, y2: 12 },
      { x1: 12, y1: 8, x2: 12, y2: 3 },
      { x1: 20, y1: 21, x2: 20, y2: 16 },
      { x1: 20, y1: 12, x2: 20, y2: 3 },
      { x1: 1, y1: 14, x2: 7, y2: 14 },
      { x1: 9, y1: 8, x2: 15, y2: 8 },
      { x1: 17, y1: 16, x2: 23, y2: 16 },
    ],
  },
  'trending-up': {
    paths: ['M23 6l-9.5 9.5-5-5L1 18', 'M17 6h6v6'],
  },
  'bar-chart': {
    lines: [
      { x1: 12, y1: 20, x2: 12, y2: 10 },
      { x1: 18, y1: 20, x2: 18, y2: 4 },
      { x1: 6, y1: 20, x2: 6, y2: 16 },
    ],
  },
  calendar: {
    rects: [{ x: 3, y: 4, width: 18, height: 18, rx: 2 }],
    lines: [
      { x1: 16, y1: 2, x2: 16, y2: 6 },
      { x1: 8, y1: 2, x2: 8, y2: 6 },
      { x1: 3, y1: 10, x2: 21, y2: 10 },
    ],
  },
  award: {
    circles: [{ cx: 12, cy: 8, r: 7 }],
    paths: ['M8.21 13.89L7 23l5-3 5 3-1.21-9.12'],
  },
  'refresh-cw': {
    paths: [
      'M23 4v6h-6',
      'M1 20v-6h6',
      'M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    ],
  },
  layers: {
    paths: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  },
  globe: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    lines: [{ x1: 2, y1: 12, x2: 22, y2: 12 }],
    paths: ['M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'],
  },
  'help-circle': {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3'],
    lines: [{ x1: 12, y1: 17, x2: 12.01, y2: 17 }],
  },
  printer: {
    paths: [
      'M6 9V2h12v7',
      'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2',
    ],
    rects: [{ x: 6, y: 14, width: 12, height: 8 }],
  },
  'book-open': {
    paths: [
      'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z',
      'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
    ],
  },
};

export function GoogleBrandIcon({ size = 18 }: { size?: number }) {
  if (Platform.OS !== 'web') return <Text style={{ fontWeight: '800', color: '#4285F4' }}>G</Text>;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AppleBrandIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  if (Platform.OS !== 'web') return <Text style={{ color, fontWeight: '700' }}>A</Text>;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ display: 'block' }}>
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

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
          {iconDef.rects &&
            iconDef.rects.map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.width} height={r.height} rx={r.rx || 0} />
            ))}
        </svg>
      </View>
    );
  }

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ fontSize: size * 0.75, color }}>•</Text>
    </View>
  );
}

import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Enable native OS screen-capture and snapshot privacy on sensitive health screens.
 * Safely no-ops on Web and test environments.
 */
export function useScreenPrivacy(enabled: boolean = true): void {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') {
      return;
    }
    let active = true;
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    return () => {
      if (active) {
        active = false;
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, [enabled]);
}

import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricAvailability {
  supported: boolean;
  enrolled: boolean;
}

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  if (Platform.OS === 'web') {
    return { supported: false, enrolled: false };
  }
  try {
    const supported = await LocalAuthentication.hasHardwareAsync();
    const enrolled = supported ? await LocalAuthentication.isEnrolledAsync() : false;
    return { supported, enrolled };
  } catch {
    return { supported: false, enrolled: false };
  }
}

export async function promptBiometricVerification(
  reason: string = 'Verify your identity to access sensitive clinical records'
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }
  try {
    const avail = await getBiometricAvailability();
    if (!avail.supported || !avail.enrolled) {
      return true;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      fallbackLabel: 'Use Device Passcode',
      cancelLabel: 'Cancel',
    });
    return res.success;
  } catch {
    return false;
  }
}

import { create } from 'zustand';
import { apiClient } from '../services/apiClient';

export interface HealthProfile {
  first_name?: string;
  birth_date: string;
  sex: 'female' | 'male' | 'other';
  height_cm?: number;
  weight_kg?: number;
  pregnant?: boolean;
  conditions: string[];
  allergies: string[];
  medications: Array<{ name: string; dose?: string; frequency?: string }>;
  lifestyle: Record<string, any>;
  goals: string[];
}

interface ProfileState {
  profile: HealthProfile | null;
  isLoading: boolean;
  error: string | null;
  isSaved: boolean;

  fetchProfile: () => Promise<void>;
  saveProfile: (profile: HealthProfile) => Promise<boolean>;
  updateField: <K extends keyof HealthProfile>(field: K, value: HealthProfile[K]) => void;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  isLoading: false,
  error: null,
  isSaved: false,

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiClient.getProfile();
      set({ profile: data, isLoading: false });
    } catch (err: any) {
      if (err.status === 404) {
        // Profile not created yet
        set({ profile: null, isLoading: false });
      } else {
        set({ error: err.message, isLoading: false });
      }
    }
  },

  saveProfile: async (profileData: HealthProfile) => {
    set({ isLoading: true, error: null, isSaved: false });
    try {
      const saved = await apiClient.saveProfile(profileData);
      set({ profile: saved, isLoading: false, isSaved: true });
      return true;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      return false;
    }
  },

  updateField: (field, value) => {
    const current = get().profile;
    if (current) {
      set({ profile: { ...current, [field]: value }, isSaved: false });
    }
  },
}));

import { DEFAULT_USER_PROFILE } from '@/domain/plan-generator';
import { UserProfileSchema, type UserProfile } from '@/domain/types';

const STORAGE_KEY_PROFILE = 'treininho:v1:profile';
const STORAGE_KEY_SAVED = 'treininho:v1:saved_profiles';

export interface SavedProfileEntry {
  id: string;
  label: string;
  updatedAtIso: string;
  profile: UserProfile;
}

export function loadLocalProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = UserProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PROFILE;
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function saveLocalProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // Quota indisponível em modo privado restrito
  }
}

export function loadSavedProfiles(): SavedProfileEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SAVED);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((item) => item && typeof item.id === 'string' && UserProfileSchema.safeParse(item.profile).success);
  } catch {
    return [];
  }
}

export function saveProfileSnapshot(label: string, profile: UserProfile): SavedProfileEntry[] {
  const existing = loadSavedProfiles();
  const entry: SavedProfileEntry = {
    id: `prof_${Date.now()}`,
    label: label.trim() || profile.name,
    updatedAtIso: new Date().toISOString(),
    profile,
  };
  const next = [entry, ...existing].slice(0, 10);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteSavedProfile(id: string): SavedProfileEntry[] {
  const next = loadSavedProfiles().filter((e) => e.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

/** Direito ao Esquecimento (Art. 18 LGPD): purga atômica local */
export function purgeAllLocalData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY_PROFILE);
  window.localStorage.removeItem(STORAGE_KEY_SAVED);
}

/** Portabilidade (Art. 18 LGPD): exportação JSON completa */
export function exportLocalDataJson(profile: UserProfile): string {
  return JSON.stringify(
    {
      app: 'Treininho',
      version: '1.0.0',
      exportedAtIso: new Date().toISOString(),
      currentProfile: profile,
      savedProfiles: loadSavedProfiles(),
    },
    null,
    2
  );
}

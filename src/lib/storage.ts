import { DEFAULT_USER_PROFILE } from '@/domain/plan-generator';
import { UserProfileSchema, type TafMetricKey, type UserProfile } from '@/domain/types';

const STORAGE_KEY_PROFILE = 'treininho:v1:profile';
const STORAGE_KEY_SAVED = 'treininho:v1:saved_profiles';
const STORAGE_KEY_LOGS = 'treininho:v1:progress_logs';
const STORAGE_KEY_CHECKLISTS = 'treininho:v1:checklists';

export interface SavedProfileEntry {
  id: string;
  label: string;
  updatedAtIso: string;
  profile: UserProfile;
}

export interface ProgressLogEntry {
  id: string;
  dateIso: string;
  weightKg: number;
  note: string;
  scores: Partial<Record<TafMetricKey, number>>;
}

export interface LocalChecklistsState {
  exercises: Record<string, boolean>;
  shopping: Record<string, boolean>;
  waterDateKey: string;
  waterMl: number;
}

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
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
    // Quota indisponível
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

export function loadProgressLogs(): ProgressLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LOGS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((e) => e && typeof e.id === 'string' && typeof e.dateIso === 'string');
  } catch {
    return [];
  }
}

export function addProgressLog(entry: Omit<ProgressLogEntry, 'id'>): ProgressLogEntry[] {
  const existing = loadProgressLogs();
  const created: ProgressLogEntry = {
    ...entry,
    id: `log_${Date.now()}`,
  };
  const next = [created, ...existing].slice(0, 60);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteProgressLog(id: string): ProgressLogEntry[] {
  const next = loadProgressLogs().filter((e) => e.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadLocalChecklists(): LocalChecklistsState {
  const today = todayDateKey();
  const fallback: LocalChecklistsState = {
    exercises: {},
    shopping: {},
    waterDateKey: today,
    waterMl: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CHECKLISTS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalChecklistsState>;
    const sameDay = parsed.waterDateKey === today;
    return {
      exercises: parsed.exercises ?? {},
      shopping: parsed.shopping ?? {},
      waterDateKey: today,
      waterMl: sameDay && typeof parsed.waterMl === 'number' ? parsed.waterMl : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveLocalChecklists(state: LocalChecklistsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_CHECKLISTS, JSON.stringify(state));
  } catch {
    // ignore
  }
}

/** Direito ao Esquecimento (Art. 18 LGPD): purga atômica local */
export function purgeAllLocalData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY_PROFILE);
  window.localStorage.removeItem(STORAGE_KEY_SAVED);
  window.localStorage.removeItem(STORAGE_KEY_LOGS);
  window.localStorage.removeItem(STORAGE_KEY_CHECKLISTS);
}

/** Portabilidade (Art. 18 LGPD): exportação JSON completa */
export function exportLocalDataJson(profile: UserProfile): string {
  return JSON.stringify(
    {
      app: 'Treininho',
      version: '2.0.0',
      exportedAtIso: new Date().toISOString(),
      currentProfile: profile,
      savedProfiles: loadSavedProfiles(),
      progressLogs: loadProgressLogs(),
      checklists: loadLocalChecklists(),
    },
    null,
    2
  );
}

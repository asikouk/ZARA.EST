import type { AppSettings, HistoryEntry, UserProfile } from '../types/analytics';

const HISTORY_KEY = 'zara_ci_history_v1';
const SETTINGS_KEY = 'zara_ci_settings_v1';
const PROFILE_KEY = 'zara_ci_profile_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  analysisLanguage: 'auto',
  defaultRemoveDuplicates: true,
  defaultStripHtml: true,
  confirmBeforeReset: true,
  minThemeSupportCount: 2,
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Thomas Moreau',
  role: 'Analyste Expérience Client',
  organization: 'Projet académique — Master Data & CX',
  email: 'thomas.moreau@projet-academique.edu',
};

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    // Smoothly upgrade the previous default placeholder name to match the new male portrait
    if (parsed.name === 'Camille Laurent' && parsed.email === 'analyste@projet-academique.edu') {
      return DEFAULT_PROFILE;
    }
    return { ...DEFAULT_PROFILE, ...parsed };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllStoredHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors
  }
}

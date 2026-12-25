// Persisted user state (localStorage only — no server, no account).

export interface UserSettings {
  reducedMotion: boolean;
  highContrast: boolean;
  colorBlindPalette: boolean;
  language: "tr" | "en";
  accent: "cyan" | "amber" | "emerald" | "pink";
}

export interface TapHistoryEntry {
  id: string;
  label: string;
  query: string;
  created: string;
  source: "live" | "local" | "error";
  rows: number;
  elapsedMs: number;
}

export interface DownloadPlan {
  id: string;
  label: string;
  paths: string[];
  created: string;
}

export interface UserProfile {
  favorites: string[]; // source IDs
  notes: Record<string, string>; // source ID -> note
  savedQueries: { id: string; label: string; query: string; created: string }[];
  selectedDownloads: string[]; // virtual FTP paths
  tapHistory: TapHistoryEntry[];
  downloadPlans: DownloadPlan[];
  lastTab?: string;
  settings: UserSettings;
}

const KEY = "heasarc.panel.profile.v1";
const WORKSPACES_KEY = "heasarc.panel.workspaces.v1";

export interface Workspace {
  id: string;
  name: string;
  created: string;
  profile: UserProfile;
}

export const DEFAULT_WORKSPACE_NAMES: [string, string][] = [
  ["Ders", "Lecture"],
  ["Crab", "Crab"],
  ["Sco X-1", "Sco X-1"],
];

export function loadWorkspaces(): Workspace[] {
  try {
    const raw = localStorage.getItem(WORKSPACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Workspace[]) : [];
  } catch {
    return [];
  }
}

export function saveWorkspaces(list: Workspace[]): void {
  try {
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(list));
  } catch {
    // storage disabled or full — ignore
  }
}

export function cloneProfile(profile: UserProfile): UserProfile {
  return JSON.parse(JSON.stringify(profile)) as UserProfile;
}

export function exportWorkspaces(list: Workspace[]): void {
  const blob = new Blob([JSON.stringify({ version: 1, workspaces: list }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "heasarc-workspaces.json";
  a.click();
  URL.revokeObjectURL(url);
}

export const DEFAULT_PROFILE: UserProfile = {
  favorites: [],
  notes: {},
  savedQueries: [],
  selectedDownloads: [],
  tapHistory: [],
  downloadPlans: [],
  settings: {
    reducedMotion: false,
    highContrast: false,
    colorBlindPalette: false,
    language: "tr",
    accent: "cyan",
  },
};

function cloneDefaults(): UserProfile {
  return JSON.parse(JSON.stringify(DEFAULT_PROFILE));
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return cloneDefaults();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...cloneDefaults(),
      ...parsed,
      settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings ?? {}) },
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      selectedDownloads: Array.isArray(parsed.selectedDownloads) ? parsed.selectedDownloads : [],
      notes: parsed.notes ?? {},
      savedQueries: Array.isArray(parsed.savedQueries) ? parsed.savedQueries : [],
      tapHistory: Array.isArray(parsed.tapHistory) ? parsed.tapHistory : [],
      downloadPlans: Array.isArray(parsed.downloadPlans) ? parsed.downloadPlans : [],
    };
  } catch {
    return cloneDefaults();
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // storage disabled or full — ignore, app still works in memory
  }
}

export function exportProfile(profile: UserProfile): void {
  const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "heasarc-panel-profile.json";
  a.click();
  URL.revokeObjectURL(url);
}

export async function importProfile(file: File): Promise<UserProfile> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<UserProfile>;
  const merged: UserProfile = {
    ...cloneDefaults(),
    ...parsed,
    settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings ?? {}) },
  };
  saveProfile(merged);
  return merged;
}

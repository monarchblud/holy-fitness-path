/**
 * Independent local user profile registry.
 *
 * Compatibility guarantee:
 * - The original `'default'` profile maps directly to the existing `daily-path:v1..v4:*` keys
 *   so upgrading users keep 100% of their saved quests, XP, journals, and settings seamlessly.
 * - Every additional local profile gets its own completely isolated key namespace:
 *   `daily-path:p:<profileId>:<baseKey>` — zero cross-user leakage.
 */
import { STORAGE_KEYS } from '../types/models';

export const PROFILE_REGISTRY_KEY = 'daily-path:profiles:v1';
export const DEFAULT_PROFILE_ID = 'default';

export interface UserProfileMeta {
  id: string;
  label: string;
  createdAt: string;
}

export interface ProfileRegistry {
  activeProfileId: string;
  profiles: UserProfileMeta[];
}

export function getStorageKeyForProfile(baseKey: string, profileId = DEFAULT_PROFILE_ID): string {
  if (!profileId || profileId === DEFAULT_PROFILE_ID) return baseKey;
  return `daily-path:p:${profileId}:${baseKey}`;
}

export function loadProfileRegistry(): ProfileRegistry {
  const nowIso = new Date().toISOString();
  const fallback: ProfileRegistry = {
    activeProfileId: DEFAULT_PROFILE_ID,
    profiles: [{ id: DEFAULT_PROFILE_ID, label: 'Primary Profile', createdAt: nowIso }],
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(PROFILE_REGISTRY_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProfileRegistry>;
    if (
      !parsed ||
      !Array.isArray(parsed.profiles) ||
      parsed.profiles.length === 0 ||
      typeof parsed.activeProfileId !== 'string'
    ) {
      return fallback;
    }
    const cleanProfiles = parsed.profiles.filter(
      (p): p is UserProfileMeta =>
        Boolean(p) && typeof p.id === 'string' && p.id.length > 0 && typeof p.label === 'string',
    );
    if (cleanProfiles.length === 0) return fallback;
    const activeExists = cleanProfiles.some((p) => p.id === parsed.activeProfileId);
    return {
      activeProfileId: activeExists ? parsed.activeProfileId : cleanProfiles[0].id,
      profiles: cleanProfiles,
    };
  } catch {
    return fallback;
  }
}

export function saveProfileRegistry(registry: ProfileRegistry): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PROFILE_REGISTRY_KEY, JSON.stringify(registry));
  } catch {
    // storage quota or restricted context
  }
}

export function getActiveProfileId(): string {
  return loadProfileRegistry().activeProfileId;
}

export function createLocalProfile(label: string): { registry: ProfileRegistry; profile: UserProfileMeta } {
  const registry = loadProfileRegistry();
  const cleanLabel = label.trim().slice(0, 48) || `Profile ${registry.profiles.length + 1}`;
  const id = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const profile: UserProfileMeta = {
    id,
    label: cleanLabel,
    createdAt: new Date().toISOString(),
  };
  const next: ProfileRegistry = {
    activeProfileId: id,
    profiles: [...registry.profiles, profile],
  };
  saveProfileRegistry(next);
  return { registry: next, profile };
}

export function setActiveProfile(profileId: string): ProfileRegistry {
  const registry = loadProfileRegistry();
  if (!registry.profiles.some((p) => p.id === profileId)) return registry;
  const next: ProfileRegistry = { ...registry, activeProfileId: profileId };
  saveProfileRegistry(next);
  return next;
}

export function renameLocalProfile(profileId: string, label: string): ProfileRegistry {
  const registry = loadProfileRegistry();
  const clean = label.trim().slice(0, 48);
  if (!clean) return registry;
  const next: ProfileRegistry = {
    ...registry,
    profiles: registry.profiles.map((p) => (p.id === profileId ? { ...p, label: clean } : p)),
  };
  saveProfileRegistry(next);
  return next;
}

export function deleteLocalProfile(profileId: string): ProfileRegistry {
  const registry = loadProfileRegistry();
  if (registry.profiles.length <= 1 || profileId === DEFAULT_PROFILE_ID) {
    return registry;
  }
  // Remove only this profile's isolated keys
  if (typeof window !== 'undefined' && window.localStorage) {
    for (const baseKey of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(getStorageKeyForProfile(baseKey, profileId));
    }
  }
  const remaining = registry.profiles.filter((p) => p.id !== profileId);
  const next: ProfileRegistry = {
    activeProfileId:
      registry.activeProfileId === profileId ? remaining[0].id : registry.activeProfileId,
    profiles: remaining,
  };
  saveProfileRegistry(next);
  return next;
}

/**
 */
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

export type OtaResult = 'updated' | 'none' | 'disabled' | 'error';

export async function checkAndFetchOta(): Promise<OtaResult> {
  if (__DEV__ || !Updates.isEnabled) return 'disabled';
  try {
    const res = await Updates.checkForUpdateAsync();
    if (!res.isAvailable) return 'none';
    await Updates.fetchUpdateAsync();
    return 'updated';
  } catch {
    return 'error';
  }
}

export async function applyOta(): Promise<void> {
  await Updates.reloadAsync();
}

export type OtaCheck =
  | { status: 'disabled' }
  | { status: 'none' }
  | { status: 'error'; message?: string }
  | { status: 'available'; updateId: string; createdAt: Date | null };

export async function checkOta(): Promise<OtaCheck> {
  if (__DEV__ || !Updates.isEnabled) return { status: 'disabled' };
  try {
    const res = await Updates.checkForUpdateAsync();
    if (!res.isAvailable) return { status: 'none' };
    const m = res.manifest as { id?: string; createdAt?: string } | undefined;
    return { status: 'available', updateId: m?.id ?? '', createdAt: m?.createdAt ? new Date(m.createdAt) : null };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : undefined };
  }
}

export async function downloadAndApplyOta(): Promise<void> {
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

export function installedAppVersion(): string {
  return Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? '';
}

export function currentOtaId(): string | null {
  return Updates.updateId ?? null;
}

export type AppUpdate = { version: string; url: string } | null;
const APP_VERSION_RE = /^\d+$/;

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

/**
 *
 */
export async function checkAppUpdate(): Promise<AppUpdate> {
  const base = (Constants.expoConfig?.extra as { updatesServer?: string } | undefined)?.updatesServer?.replace(/\/$/, '');
  const installed = installedAppVersion();
  if (!base || !installed) return null;
  try {
    const res = await fetch(`${base}/app-version/${Platform.OS}.json?_=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const j = (await res.json()) as { version?: unknown; url?: unknown };
    const version = typeof j?.version === 'string' ? j.version.trim() : '';
    const url = typeof j?.url === 'string' ? j.url.trim() : '';
    if (!APP_VERSION_RE.test(version) || !isHttpUrl(url)) return null;
    if (version > installed) {
      return { version, url };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 */
export function useOtaAutoUpdate(onReady: () => void) {
  const prompted = useRef(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const run = useCallback(() => {
    void checkAndFetchOta().then((r) => {
      if (r === 'updated' && !prompted.current) {
        prompted.current = true;
        onReadyRef.current();
      }
    });
  }, []);

  useEffect(() => {
    run();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') run();
    });
    return () => sub.remove();
  }, [run]);
}

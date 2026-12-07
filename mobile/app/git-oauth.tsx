/**
 *
 *
 */
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { authHeaders, basicAuthCredential as getBasicAuthCred, getBaseUrl, getGitOAuthUrl } from '@/api/client';
import { Icons } from '@/components/Icons';
import { Toast, TypingDots } from '@/components/ui';
import { GITLAB_DEFAULT_BASE, githubAppInstallUrl, gitPlatformLabel } from '@/git';
import { useTheme } from '@/theme';

const hostOf = (u: string) => u.match(/^https?:\/\/([^/]+)/)?.[1] ?? '';

const BROWSER_UA = Platform.select({
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Mobile Safari/537.36',
  default: undefined,
}) as string | undefined;

export default function GitOAuthScreen() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { platform } = useLocalSearchParams<{ platform?: string }>();

  const backendHost = useMemo(() => hostOf(getBaseUrl()), []);
  const label = gitPlatformLabel(platform);
  const isGithub = platform === 'github';

  const [webUrl, setWebUrl] = useState(() => (isGithub ? githubAppInstallUrl() : ''));
  const [preparing, setPreparing] = useState(!isGithub);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [currentUrl, setCurrentUrl] = useState('');
  const [toast, setToast] = useState('');

  const leftRef = useRef(false);
  const doneRef = useRef(false);

  useEffect(() => {
    if (isGithub) return;
    let active = true;
    (async () => {
      try {
        const url = await getGitOAuthUrl(platform || '', platform === 'gitlab' ? GITLAB_DEFAULT_BASE : undefined);
        if (!active) return;
        if (!url) throw new Error('empty');
        setWebUrl(url);
      } catch {
        if (active) setError(`Failed to get the ${label} authorization URL, please try again`);
      } finally {
        if (active) setPreparing(false);
      }
    })();
    return () => { active = false; };
  }, [isGithub, platform, label, reloadKey]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/git-identities'));

  const finalize = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFinalizing(true);
    setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/git-identities')), 700);
  }, [router]);

  const onNav = useCallback((navState: WebViewNavigation) => {
    if (navState.url && /^https?:/i.test(navState.url)) setCurrentUrl(navState.url);
    if (doneRef.current) return;
    const h = hostOf(navState.url);
    if (!h) return;
    if (h !== backendHost) {
      leftRef.current = true;
      return;
    }
    if (leftRef.current && !navState.loading) finalize();
  }, [backendHost, finalize]);

  const retry = useCallback(() => {
    doneRef.current = false;
    leftRef.current = false;
    setError('');
    setFinalizing(false);
    if (isGithub) setWebUrl(githubAppInstallUrl());
    else { setWebUrl(''); setPreparing(true); }
    setReloadKey((k) => k + 1);
  }, [isGithub]);

  const shareUrl = currentUrl || webUrl;
  const showToast = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(''), 1800); }, []);
  const copyUrl = useCallback(() => {
    if (!shareUrl) return;
    void Clipboard.setStringAsync(shareUrl);
    showToast('Link copied');
  }, [shareUrl, showToast]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top, backgroundColor: t.bg2, borderBottomWidth: 1, borderColor: t.line }}>
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
          <Pressable onPress={close} hitSlop={8} style={{ padding: 8 }}>
            <Icons.back size={22} color={t.tx} sw={2} />
          </Pressable>
          <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: t.tx, marginHorizontal: 2 }}>Link {label}</Text>
          <Pressable onPress={copyUrl} hitSlop={6} style={({ pressed }) => [{ padding: 7 }, pressed && { opacity: 0.5 }]}>
            <Icons.copy size={18} color={t.tx2} sw={1.9} />
          </Pressable>
          <Pressable onPress={retry} hitSlop={6} style={({ pressed }) => [{ padding: 7 }, pressed && { opacity: 0.5 }]}>
            <Icons.refresh size={19} color={t.tx2} sw={2} />
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {preparing || (!webUrl && !error) ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }]}>
            <ActivityIndicator color={t.ac} />
            <Text style={{ color: t.tx2, fontSize: 13, marginTop: 12 }}>Preparing authorization…</Text>
          </View>
        ) : error ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg, paddingHorizontal: 40, gap: 14 }]}>
            <Icons.alert size={28} color={t.red} sw={2} />
            <Text style={{ color: t.tx, fontSize: 14, textAlign: 'center' }}>{error}</Text>
            <Pressable onPress={retry} style={{ backgroundColor: t.ac, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 24 }}>
              <Text style={{ color: t.acInk, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            key={reloadKey}
            source={{ uri: webUrl, headers: authHeaders() }}
            basicAuthCredential={getBasicAuthCred()}
            userAgent={BROWSER_UA}
            onNavigationStateChange={onNav}
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            {...(Platform.OS === 'android' ? { cacheEnabled: true } : null)}
            startInLoadingState
            renderLoading={() => (
              <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }]}>
                <ActivityIndicator color={t.ac} />
              </View>
            )}
            style={{ flex: 1, backgroundColor: t.bg }}
          />
        )}

        {finalizing && (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.dark ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.8)' }]}>
            <View style={[{ backgroundColor: t.bg2, borderRadius: 18, paddingVertical: 22, paddingHorizontal: 26, alignItems: 'center', gap: 12, minWidth: 200 }, t.shCard]}>
              <ActivityIndicator color={t.ac} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ color: t.tx2, fontSize: 14 }}>Finishing linking</Text>
                <TypingDots color={t.tx2} />
              </View>
            </View>
          </View>
        )}
      </View>

      {toast ? <Toast text={toast} bottom={insets.bottom + 30} /> : null}
    </View>
  );
}

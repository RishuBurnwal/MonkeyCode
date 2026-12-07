/**
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Icons } from '@/components/Icons';
import { useTheme } from '@/theme';

const hostOf = (url: string) => url.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0] || url;

export function PreviewBrowser({ url, minimized, onMinimize, onClose }: {
  url: string | null;
  minimized: boolean;
  onMinimize: () => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const ref = useRef<WebView>(null);
  const ty = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [canGoBack, setCanGoBack] = useState(false);
  const [layoutH, setLayoutH] = useState(0);
  const offY = layoutH || winH;

  const open = !!url;
  useEffect(() => {
    Animated.timing(ty, { toValue: minimized ? offY : 0, duration: 240, useNativeDriver: true }).start();
  }, [minimized, offY, ty]);

  useEffect(() => {
    if (!open || minimized) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack) { ref.current?.goBack(); return true; }
      onMinimize();
      return true;
    });
    return () => sub.remove();
  }, [open, minimized, canGoBack, onMinimize]);

  if (!open) return null;

  return (
    <Animated.View onLayout={(e) => setLayoutH(e.nativeEvent.layout.height)} pointerEvents={minimized ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { zIndex: 60, backgroundColor: t.bg, transform: [{ translateY: ty }] }]}>
      <View style={{ paddingTop: top, backgroundColor: t.bg2, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
        <View style={{ height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
          <Pressable onPress={onMinimize} hitSlop={8} style={{ padding: 8 }}>
            <Icons.chevron size={21} color={t.tx} sw={2.2} style={{ transform: [{ rotate: '90deg' }] }} />
          </Pressable>
          <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: t.tx }}>Live preview</Text>
            <Text numberOfLines={1} style={{ fontSize: 11, color: t.tx3, fontFamily: 'monospace', maxWidth: '100%' }}>{hostOf(url)}</Text>
          </View>
          <Pressable onPress={() => ref.current?.reload()} hitSlop={8} style={{ padding: 8 }}><Icons.refresh size={18} color={t.tx2} sw={2} /></Pressable>
          <Pressable onPress={() => void Linking.openURL(url).catch(() => undefined)} hitSlop={8} style={{ padding: 8 }}><Icons.globe size={18} color={t.tx2} sw={2} /></Pressable>
          <Pressable onPress={onClose} hitSlop={8} style={{ padding: 8 }}><Icons.plus size={20} color={t.tx} sw={2.2} style={{ transform: [{ rotate: '45deg' }] }} /></Pressable>
        </View>
        {(loading || progress < 1) ? (
          <View style={{ height: 2, backgroundColor: t.bg4 }}>
            <View style={{ height: 2, width: `${Math.max(6, Math.round(progress * 100))}%`, backgroundColor: t.ac }} />
          </View>
        ) : null}
      </View>
      <WebView
        ref={ref}
        source={{ uri: url }}
        {...(Platform.OS === 'android' ? { cacheEnabled: true } : null)}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onLoadProgress={(e) => setProgress(e.nativeEvent.progress)}
        onNavigationStateChange={(s) => setCanGoBack(s.canGoBack)}
        startInLoadingState
        renderLoading={() => (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }]}>
            <ActivityIndicator color={t.ac} />
          </View>
        )}
        style={{ flex: 1, backgroundColor: t.bg }}
      />
    </Animated.View>
  );
}

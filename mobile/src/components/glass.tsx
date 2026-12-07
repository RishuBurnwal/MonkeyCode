/**
 */
import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

let glassEffectMod: typeof import('expo-glass-effect') | null | undefined;
function liquidGlassModule(): typeof import('expo-glass-effect') | null {
  if (glassEffectMod === undefined) {
    try {
      const mod = require('expo-glass-effect') as typeof import('expo-glass-effect');
      glassEffectMod = mod.isLiquidGlassAvailable() ? mod : null;
    } catch {
      glassEffectMod = null;
    }
  }
  return glassEffectMod;
}

interface GlassProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
  border?: boolean;
  shadow?: boolean;
}

export function Glass({ children, style, radius = 0, intensity = 36, border = true, shadow = false }: GlassProps) {
  const t = useTheme();
  const borderStyle = border ? { borderWidth: StyleSheet.hairlineWidth, borderColor: t.glassBrd } : null;
  const flatStyle = StyleSheet.flatten(style) ?? {};
  const baseRadius = flatStyle.borderRadius ?? radius;
  const radiusStyle = {
    borderRadius: baseRadius,
    borderTopLeftRadius: flatStyle.borderTopLeftRadius ?? baseRadius,
    borderTopRightRadius: flatStyle.borderTopRightRadius ?? baseRadius,
    borderBottomRightRadius: flatStyle.borderBottomRightRadius ?? baseRadius,
    borderBottomLeftRadius: flatStyle.borderBottomLeftRadius ?? baseRadius,
  };

  if (Platform.OS === 'android') {
    return (
      <View style={[radiusStyle, shadow && t.shLift, style]}>
        <View style={[StyleSheet.absoluteFill, radiusStyle, { backgroundColor: t.glassSolid }, borderStyle]} />
        {children}
      </View>
    );
  }

  const glassEffect = liquidGlassModule();
  if (glassEffect) {
    const { GlassView } = glassEffect;
    return (
      <View style={[radiusStyle, shadow && t.shLift, style]}>
        <GlassView glassEffectStyle="regular" colorScheme={t.glassTint} style={[StyleSheet.absoluteFill, radiusStyle]} />
        <View style={[StyleSheet.absoluteFill, radiusStyle, { backgroundColor: t.glassVeil }, borderStyle]} />
        {children}
      </View>
    );
  }

  return (
    <View style={[radiusStyle, shadow && t.shLift, style]}>
      <BlurView
        intensity={intensity}
        tint={t.glassTint}
        style={[StyleSheet.absoluteFill, radiusStyle, { overflow: 'hidden' }]}
      />
      <View style={[StyleSheet.absoluteFill, radiusStyle, { backgroundColor: t.glassVeil }, borderStyle]} />
      {children}
    </View>
  );
}

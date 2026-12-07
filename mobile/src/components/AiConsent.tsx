/**
 *
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { getBaseUrl } from '@/api/client';
import { useTheme } from '@/theme';

const AI_CONSENT_KEY = 'mc.aiConsent.v2';

export type AiConsentStatus = 'loading' | 'granted' | 'needed';

export function useAiConsent() {
  const [status, setStatus] = useState<AiConsentStatus>(Platform.OS === 'ios' ? 'loading' : 'granted');
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let alive = true;
    AsyncStorage.getItem(AI_CONSENT_KEY)
      .then((v) => { if (alive) setStatus(v === '1' ? 'granted' : 'needed'); })
      .catch(() => { if (alive) setStatus('needed'); });
    return () => { alive = false; };
  }, []);
  const grant = useCallback(() => {
    setStatus('granted');
    AsyncStorage.setItem(AI_CONSENT_KEY, '1').catch(() => undefined);
  }, []);
  return { status, grant };
}

export function AiConsentModal({ visible, onAgree, onDecline }: { visible: boolean; onAgree: () => void; onDecline: () => void }) {
  const t = useTheme();
  const openPrivacy = () => { Linking.openURL(`${getBaseUrl().replace(/\/+$/, '')}/privacy-policy`).catch(() => undefined); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline} statusBarTranslucent>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
      <View style={{ position: 'absolute', left: 26, right: 26, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }} pointerEvents="box-none">
        <View style={{ width: '100%', backgroundColor: t.bg2, borderRadius: 22, borderWidth: 1, borderColor: t.line2, padding: 22, ...t.shLift }}>
          <Text style={{ color: t.tx, fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Use the AI coding assistant</Text>
          <Text style={{ color: t.tx2, fontSize: 14, lineHeight: 22 }}>
            To provide AI coding assistance, the content you submit in a task (your instructions, code, files, images and so on) is sent to an AI model for processing, which may include third-party AI providers. By tapping "Agree and continue" you confirm that you understand and agree to this data processing.
          </Text>
          <Pressable onPress={openPrivacy} hitSlop={6} style={{ marginTop: 10 }}>
            <Text style={{ color: t.acTx, fontSize: 13, fontWeight: '600' }}>View the Privacy Policy</Text>
          </Pressable>
          <Pressable onPress={onAgree} style={({ pressed }) => [{ marginTop: 20, backgroundColor: t.ac, borderRadius: 14, paddingVertical: 14, alignItems: 'center' }, pressed && { opacity: 0.85 }]}>
            <Text style={{ color: t.acInk, fontSize: 15, fontWeight: '700' }}>Agree and continue</Text>
          </Pressable>
          <Pressable onPress={onDecline} style={{ marginTop: 8, paddingVertical: 12, alignItems: 'center' }}>
            <Text style={{ color: t.tx3, fontSize: 14, fontWeight: '600' }}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

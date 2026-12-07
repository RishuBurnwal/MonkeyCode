/**
 *   → send {type:'start', format:'pcm', disfluency} → {type:'ready'}
 *   → {type:'partial'|'final', index, text} → send {type:'stop'} → {type:'done'}
 *
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { getBaseUrl, openWebSocket } from '@/api/client';

let AudioRecord: {
  init: (o: object) => void;
  start: () => void;
  stop: () => void;
  on: (e: 'data', cb: (b64: string) => void) => { remove: () => void };
} | null = null;
try {
  if (NativeModules.RNLiveAudioStream) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    AudioRecord = require('react-native-live-audio-stream').default;
  }
} catch {
  AudioRecord = null;
}

export const SPEECH_AVAILABLE = !!AudioRecord;

export type SpeechStatus = 'idle' | 'connecting' | 'listening' | 'stopping';

const AUDIO_OPTIONS = {
  sampleRate: 16000,
  channels: 1,
  bitsPerSample: 16,
  audioSource: 6, // Android: VOICE_RECOGNITION
  bufferSize: 4096,
};

function speechWsUrl(): string {
  const base = getBaseUrl().replace(/\/+$/, '');
  const ws = base.replace(/^https/i, 'wss').replace(/^http/i, 'ws');
  return `${ws}/api/v1/users/tasks/speech-to-text-stream`;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = (globalThis as { atob: (s: string) => string }).atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function ensureMicPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone permission', message: 'Voice input needs the microphone', buttonPositive: 'Allow', buttonNegative: 'Cancel',
      });
      return res === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
}

export function useSpeechToText({ onText, onError }: { onText: (text: string) => void; onError?: (msg: string) => void }) {
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const wsRef = useRef<WebSocket | null>(null);
  const dataSubRef = useRef<{ remove: () => void } | null>(null);
  const recordingRef = useRef(false);
  const emitRef = useRef(false);
  const closingRef = useRef(false);
  const sentencesRef = useRef<Map<number, { partial?: string; final?: string }>>(new Map());
  const onTextRef = useRef(onText);
  const onErrorRef = useRef(onError);
  onTextRef.current = onText;
  onErrorRef.current = onError;

  const emitText = useCallback(() => {
    const idxs = [...sentencesRef.current.keys()].sort((a, b) => a - b);
    const text = idxs.map((i) => {
      const s = sentencesRef.current.get(i)!;
      return s.final ?? s.partial ?? '';
    }).join('');
    onTextRef.current(text);
  }, []);

  const stopAudio = useCallback(() => {
    recordingRef.current = false;
    try { AudioRecord?.stop(); } catch { /* noop */ }
    if (dataSubRef.current) { try { dataSubRef.current.remove(); } catch { /* noop */ } dataSubRef.current = null; }
  }, []);

  const cleanup = useCallback(() => {
    emitRef.current = false;
    stopAudio();
    if (wsRef.current) { try { wsRef.current.close(); } catch { /* noop */ } wsRef.current = null; }
  }, [stopAudio]);

  const fail = useCallback((msg: string) => {
    cleanup();
    setStatus('idle');
    onErrorRef.current?.(msg);
  }, [cleanup]);

  const startAudio = useCallback(() => {
    if (!AudioRecord) { fail('This version does not support voice input'); return; }
    try {
      AudioRecord.init(AUDIO_OPTIONS);
      dataSubRef.current = AudioRecord.on('data', (b64: string) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN || !recordingRef.current) return;
        try { ws.send(base64ToBytes(b64).buffer as ArrayBuffer); } catch { /* noop */ }
      });
      AudioRecord.start();
      recordingRef.current = true;
      emitRef.current = true;
      setStatus('listening');
    } catch {
      fail('Cannot start recording');
    }
  }, [fail]);

  const start = useCallback(async () => {
    if (!SPEECH_AVAILABLE) { onErrorRef.current?.('Voice input requires a rebuilt client (not supported in Expo Go yet)'); return; }
    if (status !== 'idle') return;
    sentencesRef.current.clear();
    closingRef.current = false;
    emitRef.current = false;
    setStatus('connecting');
    const ok = await ensureMicPermission();
    if (!ok) { setStatus('idle'); onErrorRef.current?.('Microphone permission was not granted'); return; }

    let ws: WebSocket;
    try { ws = openWebSocket(speechWsUrl()); } catch { fail('Cannot connect to the speech service'); return; }
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;
    ws.onopen = () => { try { ws.send(JSON.stringify({ type: 'start', format: 'pcm', disfluency: false })); } catch { /* noop */ } };
    ws.onmessage = (ev) => {
      let msg: { type?: string; index?: number; text?: string; error?: { message?: string } };
      try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ''); } catch { return; }
      switch (msg?.type) {
        case 'ready':
          startAudio();
          break;
        case 'partial': {
          if (!emitRef.current) break;
          const s = sentencesRef.current.get(msg.index!) || {};
          s.partial = msg.text || '';
          sentencesRef.current.set(msg.index!, s);
          emitText();
          break;
        }
        case 'final': {
          if (!emitRef.current) break;
          const s = sentencesRef.current.get(msg.index!) || {};
          s.final = msg.text || '';
          delete s.partial;
          sentencesRef.current.set(msg.index!, s);
          emitText();
          break;
        }
        case 'done':
          closingRef.current = true;
          cleanup();
          setStatus('idle');
          break;
        case 'error':
          fail(msg?.error?.message || 'Speech recognition error');
          break;
        default:
          break;
      }
    };
    ws.onerror = () => {
      if (closingRef.current) { cleanup(); setStatus('idle'); return; }
      fail('Speech connection error');
    };
    ws.onclose = () => {
      stopAudio();
      wsRef.current = null;
      setStatus((s) => (s === 'idle' ? s : 'idle'));
    };
  }, [status, startAudio, emitText, cleanup, stopAudio, fail]);

  const stop = useCallback((discard = false) => {
    if (status === 'idle') return;
    setStatus('stopping');
    closingRef.current = true;
    if (discard) emitRef.current = false;
    stopAudio();
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ type: 'stop' })); } catch { /* noop */ }
      setTimeout(() => { if (wsRef.current === ws) { cleanup(); setStatus('idle'); } }, 2500);
    } else {
      cleanup();
      setStatus('idle');
    }
  }, [status, stopAudio, cleanup]);

  const toggle = useCallback(() => { if (status === 'idle') start(); else stop(false); }, [status, start, stop]);

  useEffect(() => () => cleanup(), [cleanup]);

  return { status, toggle, stop, active: status !== 'idle', available: SPEECH_AVAILABLE };
}

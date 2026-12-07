/**
 */
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

const mockAudio: any = {
  init: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  _dataCb: null as null | ((b64: string) => void),
  on: jest.fn((_evt: string, cb: (b64: string) => void) => {
    mockAudio._dataCb = cb;
    return { remove: jest.fn() };
  }),
};
jest.mock('react-native-live-audio-stream', () => ({ __esModule: true, default: mockAudio }));

jest.mock('react-native', () => ({
  NativeModules: { RNLiveAudioStream: {} },
  PermissionsAndroid: {
    PERMISSIONS: { RECORD_AUDIO: 'rec' },
    RESULTS: { GRANTED: 'granted' },
    request: jest.fn().mockResolvedValue('granted'),
  },
  Platform: { OS: 'ios' },
}));

class MockWS {
  static OPEN = 1;
  static last: MockWS | null = null;
  url: string;
  readyState = 0;
  binaryType = '';
  onopen: ((e: any) => void) | null = null;
  onmessage: ((e: any) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  onclose: ((e: any) => void) | null = null;
  sent: any[] = [];
  constructor(url: string) { this.url = url; MockWS.last = this; }
  send(d: any) { this.sent.push(d); }
  close() { this.readyState = 3; this.onclose && this.onclose({}); }
}

jest.mock('@/api/client', () => ({
  getBaseUrl: () => 'https://test.local',
  openWebSocket: (url: string) => new MockWS(url),
}));

(global as any).WebSocket = MockWS;

const { useSpeechToText } = require('../useSpeechToText');

function renderHook<T>(hook: () => T): { result: { current: T } } {
  const result: { current: T } = { current: undefined as any };
  function Probe() { result.current = hook(); return null; }
  act(() => { TestRenderer.create(React.createElement(Probe)); });
  return { result };
}

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

test('mic toggle streams server transcription into onText and stops on second tap', async () => {
  const texts: string[] = [];
  const errors: string[] = [];
  const { result } = renderHook(() =>
    useSpeechToText({ onText: (t: string) => texts.push(t), onError: (m: string) => errors.push(m) }),
  );

  expect(result.current.available).toBe(true);

  await act(async () => { result.current.toggle(); });
  await flush();
  const ws = MockWS.last!;
  expect(ws).toBeTruthy();

  await act(async () => { ws.readyState = 1; ws.onopen && ws.onopen({}); });
  expect(ws.sent[0]).toContain('"type":"start"');

  await act(async () => { ws.onmessage && ws.onmessage({ data: JSON.stringify({ type: 'ready' }) }); });
  expect(mockAudio.start).toHaveBeenCalled();
  expect(result.current.status).toBe('listening');

  const before = ws.sent.length;
  await act(async () => { mockAudio._dataCb && mockAudio._dataCb(Buffer.from('abcd').toString('base64')); });
  expect(ws.sent.length).toBeGreaterThan(before);

  await act(async () => { ws.onmessage!({ data: JSON.stringify({ type: 'partial', index: 0, text: 'Hello' }) }); });
  await act(async () => { ws.onmessage!({ data: JSON.stringify({ type: 'final', index: 0, text: 'Hello World' }) }); });
  expect(texts[texts.length - 1]).toBe('Hello World');

  await act(async () => { result.current.stop(false); });
  expect(ws.sent.some((m: any) => typeof m === 'string' && m.includes('"type":"stop"'))).toBe(true);

  await act(async () => { ws.onmessage!({ data: JSON.stringify({ type: 'done' }) }); });
  expect(result.current.status).toBe('idle');
  expect(errors).toEqual([]);
});

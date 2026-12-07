import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { ApiError, getSubscription, getTaskDetail, getTaskRounds, listModels } from '@/api/client';
import { TaskControlClient, type PortForwardInfo, type RepoFileChange } from '@/api/control';
import { TaskStreamClient, type ReplyDeliveryStatus, type StreamState } from '@/api/stream';
import { MAX_ATTACHMENTS, pickImages, saveImageToAlbum, uploadImage } from '@/api/upload';
import { AiConsentModal, useAiConsent } from '@/components/AiConsent';
import type { Model, ProjectTask } from '@/api/types';
import { Glass } from '@/components/glass';
import { Icons, Spinner } from '@/components/Icons';
import { ModelIcon } from '@/components/ModelIcon';
import { CopySheet, ModelSheet, PreviewSheet, SkillSheet } from '@/components/sheets';
import { FilesPanel } from '@/components/FilesPanel';
import { MicButton } from '@/components/MicButton';
import { usePreview } from '@/components/PreviewProvider';
import { useSpeechToText } from '@/speech/useSpeechToText';
import { StreamBlock, type AnswerMap, type AnswerSubmitResult, type AnswerSubmitState } from '@/components/StreamBlocks';
import { EmptyView, IconButton, LoadingView, Ring, RunTimer, Scrim, Toast, TypingDots } from '@/components/ui';
import { modelLabel } from '@/config';
import { decodeChunks, type ChatMessage } from '@/messages/handler';
import { spacing, useTheme, type Theme } from '@/theme';
import { formatTokens, modelDisplayName, taskDisplayName } from '@/utils/format';

const ROUNDS_PER_FETCH = 1;
const POLL_INTERVAL = 10000;
const TASK_DRAFT_PREFIX = 'monkeycode:task-draft:';
type CmdKey = 'continue' | 'skill' | 'compact' | 'restart' | 'reset';
type Cmd = { key: CmdKey; label: string; tone: 'ac' | 'neutral' | 'amber' | 'red'; icon?: string; desc?: string };
type PendingAtt = { key: string; localUri: string; name: string; status: 'uploading' | 'done' | 'error'; url?: string };
const DIRECT_COMMANDS: Cmd[] = [
  { key: 'skill', label: 'Use skill', tone: 'ac' },
];
const QUICK_PROMPTS: { label: string; text: string }[] = [
  { label: 'Continue', text: 'Continue' },
  { label: 'You decide', text: 'You decide' },
  { label: 'Commit code', text: 'Commit code' },
];
const MORE_COMMANDS: Cmd[] = [
  { key: 'compact', label: 'Compact conversation', tone: 'neutral', icon: 'sparkle', desc: 'Compact the context to free up tokens' },
  { key: 'restart', label: 'Restart Agent', tone: 'amber', icon: 'refresh', desc: 'Restart the Agent and keep the current context' },
  { key: 'reset', label: 'Reset conversation', tone: 'red', icon: 'trash', desc: 'Clear the context and restart the Agent' },
];
function cmdTone(tone: string, t: Theme): { bg: string; color: string } {
  switch (tone) {
    case 'ac': return { bg: t.acGhost, color: t.acTx };
    case 'amber': return { bg: t.amberGhost, color: t.amber };
    case 'red': return { bg: t.redGhost, color: t.red };
    default: return { bg: t.bg4, color: t.tx2 };
  }
}

const CONDITION_LABELS: Record<string, string> = {
  Scheduled: 'Initializing',
  ImagePulled: 'Pulling the system image',
  ProjectCloned: 'Cloning the repository',
  ImageBuilt: 'Building the system image',
  ContainerCreated: 'Creating the development environment',
  ContainerStarted: 'Starting the development environment',
  Ready: 'The development environment is ready',
  Failed: 'Cannot create the development environment',
};
function taskConditionInfo(task: ProjectTask | null): { label: string; message?: string; failed: boolean } | null {
  const conds = task?.virtualmachine?.conditions;
  if (!conds || conds.length === 0) return null;
  const last = conds[conds.length - 1];
  return { label: CONDITION_LABELS[last.type ?? ''] ?? 'Preparing the development environment', message: last.message, failed: last.type === 'Failed' };
}

function ctxColor(pct: number, t: Theme): string {
  if (pct >= 0.8) return t.red;
  if (pct >= 0.6) return t.amber;
  return t.ac;
}

function taskDraftKey(taskId: string): string {
  return `${TASK_DRAFT_PREFIX}${taskId}`;
}

function normalizeAskStatus(message: ChatMessage, expirePending: boolean): ChatMessage {
  if (message.kind !== 'ask') return message;
  const completed = message.status === 'completed';
  const expired = message.status === 'failed' || message.status === 'expired';
  const nextStatus = completed ? 'completed' : expired || expirePending ? 'expired' : 'pending';
  return nextStatus === message.status ? message : { ...message, status: nextStatus };
}

export default function TaskDetailScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const aiConsent = useAiConsent();

  const [task, setTask] = useState<ProjectTask | null>(null);
  const [historyMessages, setHistoryMessages] = useState<ChatMessage[]>([]);
  const [liveState, setLiveState] = useState<StreamState | null>(null);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [models, setModels] = useState<Model[]>([]);
  const [plan, setPlan] = useState<string | undefined>(undefined);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [skillPickerOpen, setSkillPickerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<PendingAtt[]>([]);
  const [inputFocused, setInputFocused] = useState(false);
  const [restartBusy, setRestartBusy] = useState<null | 'restart' | 'reset'>(null);
  const [headerH, setHeaderH] = useState(insets.top + 104);
  const [lastCtx, setLastCtx] = useState<{ used: number; size: number } | null>(null);
  const [previewPorts, setPreviewPorts] = useState<PortForwardInfo[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { preview, open: openPreviewUrl, expand: expandPreview } = usePreview();
  const [portsRefreshing, setPortsRefreshing] = useState(false);
  const [fileChanges, setFileChanges] = useState<RepoFileChange[]>([]);
  const [filesOpen, setFilesOpen] = useState(false);
  const [answerSubmitStates, setAnswerSubmitStates] = useState<Record<string, AnswerSubmitState>>({});

  const clientRef = useRef<TaskStreamClient | null>(null);
  const liveStateRef = useRef<StreamState | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const cursorSeededRef = useRef(false);
  const restSeedingRef = useRef(false);
  const controlRef = useRef<TaskControlClient | null>(null);
  const attachmentsRef = useRef<PendingAtt[]>([]);
  const attachSeq = useRef(0);
  const draftDirtyRef = useRef(false);
  const [draftReadyTaskId, setDraftReadyTaskId] = useState<string | null>(null);

  const interactive = task?.status === 'processing';
  const starting = task?.status === 'pending';
  const startCond = starting ? taskConditionInfo(task) : null;

  const setLive = useCallback((s: StreamState | null) => { liveStateRef.current = s; setLiveState(s); }, []);
  const flashToast = useCallback((msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2400); }, []);
  const handleReplyStatus = useCallback((askId: string, status: ReplyDeliveryStatus) => {
    setAnswerSubmitStates((prev) => {
      if (status === 'rejected') {
        if (!(askId in prev)) return prev;
        const next = { ...prev };
        delete next[askId];
        return next;
      }
      return prev[askId] === status ? prev : { ...prev, [askId]: status };
    });
  }, []);
  const setUserInput = useCallback((value: React.SetStateAction<string>) => {
    draftDirtyRef.current = true;
    setInput(value);
  }, []);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);

  useEffect(() => {
    draftDirtyRef.current = false;
    setDraftReadyTaskId(null);
    setInput('');
    if (!id) return undefined;
    let active = true;
    AsyncStorage.getItem(taskDraftKey(id))
      .then((v) => { if (active && !draftDirtyRef.current && v != null) setInput(v); })
      .catch(() => undefined)
      .finally(() => { if (active) setDraftReadyTaskId(id); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!id || draftReadyTaskId !== id) return;
    const key = taskDraftKey(id);
    const op = input ? AsyncStorage.setItem(key, input) : AsyncStorage.removeItem(key);
    op.catch(() => undefined);
  }, [draftReadyTaskId, id, input]);

  const clearDraft = useCallback(() => {
    if (id) AsyncStorage.removeItem(taskDraftKey(id)).catch(() => undefined);
  }, [id]);

  const refreshPorts = useCallback(async () => {
    const ctrl = controlRef.current;
    if (!ctrl?.connected) return;
    setPortsRefreshing(true);
    const ports = await ctrl.getPortForwardList();
    setPortsRefreshing(false);
    if (ports != null) setPreviewPorts(ports);
  }, []);

  const refreshChanges = useCallback(async () => {
    const ctrl = controlRef.current;
    if (!ctrl?.connected) return;
    const c = await ctrl.getFileChanges();
    if (c != null) setFileChanges(c);
  }, []);

  const loadInitial = useCallback(async () => {
    if (!id) return;
    setLoading(true); setError('');
    try {
      const detail = await getTaskDetail(id);
      setTask(detail);
      if (detail?.status === 'finished' || detail?.status === 'error') {
        const rounds = await getTaskRounds({ id, limit: ROUNDS_PER_FETCH });
        setHistoryMessages(decodeChunks(rounds.chunks ?? []).messages);
        setCursor(rounds.next_cursor);
        setHasMore(!!rounds.has_more && !!rounds.next_cursor);
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load');
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { loadInitial(); }, [loadInitial]);

  useEffect(() => {
    if (!id || !interactive) return;
    const client = TaskStreamClient.attach(id, { onState: (s) => setLive(s), onReplyStatus: handleReplyStatus });
    clientRef.current = client; client.connect();
    return () => { client.disconnect(); if (clientRef.current === client) clientRef.current = null; setLive(null); cursorSeededRef.current = false; };
  }, [handleReplyStatus, id, interactive, setLive]);

  useEffect(() => { setAnswerSubmitStates({}); }, [id]);

  useEffect(() => {
    if (!id || !interactive) return;
    const control = new TaskControlClient(id, {
      onStatus: (connected) => { if (connected) { refreshPorts(); refreshChanges(); } },
      onPortChange: () => { refreshPorts(); },
      onRepoFileChange: () => { refreshChanges(); },
    });
    controlRef.current = control; control.connect();
    listModels().then(setModels).catch(() => undefined);
    getSubscription().then((s) => setPlan(s?.plan)).catch(() => undefined);
    return () => { control.dispose(); if (controlRef.current === control) controlRef.current = null; setPreviewPorts([]); setFileChanges([]); };
  }, [id, interactive, refreshPorts, refreshChanges]);

  const doSwitchModel = useCallback(async (model: Model) => {
    if (!model.id) return;
    const control = controlRef.current;
    if (!control || !control.connected) { setToast('The control channel is not ready yet, please try again shortly'); setTimeout(() => setToast(null), 2200); return; }
    setSwitching(true);
    const resp = await control.switchModel(model.id);
    setSwitching(false);
    if (resp?.success) {
      setTask((prev) => (prev ? { ...prev, model: { id: model.id, model: model.model, remark: model.remark } } : prev));
      setToast(`Switched to ${modelLabel(model)}`);
    } else {
      setToast(resp?.message || resp?.error || 'Switch failed, please try again');
    }
    setTimeout(() => setToast(null), 2400);
  }, []);

  const requestSwitchModel = useCallback((modelId: string) => {
    setModelPickerOpen(false);
    const model = models.find((m) => m.id === modelId);
    if (!model || model.id === task?.model?.id) return;
    doSwitchModel(model);
  }, [doSwitchModel, models, task?.model?.id]);

  useEffect(() => {
    if (!id || (!interactive && !starting)) return;
    const timer = setInterval(async () => {
      try { const detail = await getTaskDetail(id); if (detail) setTask(detail); } catch { /* ignore */ }
    }, starting ? 3000 : POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [id, interactive, starting]);

  useEffect(() => {
    if (!interactive || cursorSeededRef.current) return;
    const hc = liveState?.historyCursor;
    if (hc?.ready && hc.cursor) {
      cursorSeededRef.current = true;
      setCursor(hc.cursor);
      setHasMore(!!hc.hasMore);
    }
  }, [interactive, liveState?.historyCursor]);

  useEffect(() => {
    if (!interactive || !id || cursor || cursorSeededRef.current || restSeedingRef.current) return;
    if (liveState?.status !== 'finished') return;
    restSeedingRef.current = true;
    (async () => {
      try {
        const rounds = await getTaskRounds({ id, limit: ROUNDS_PER_FETCH });
        cursorSeededRef.current = true;
        setCursor(rounds.next_cursor);
        setHasMore(!!rounds.has_more && !!rounds.next_cursor);
      } catch { /* Allow the next retry. */ } finally { restSeedingRef.current = false; }
    })();
  }, [interactive, id, cursor, liveState?.status]);

  useEffect(() => {
    const c = liveState?.contextUsage;
    if (c && typeof c.size === 'number' && c.size > 0) {
      const used = c.used ?? 0, size = c.size;
      setLastCtx((prev) => (prev && prev.used === used && prev.size === size ? prev : { used, size }));
    }
  }, [liveState?.contextUsage]);
  useEffect(() => { setLastCtx(null); }, [id]);

  const loadEarlier = useCallback(async () => {
    if (!id || !cursor || historyLoading || !hasMore) return;
    setHistoryLoading(true);
    try {
      const rounds = await getTaskRounds({ id, cursor, limit: ROUNDS_PER_FETCH });
      const decoded = decodeChunks(rounds.chunks ?? []);
      setHistoryMessages((prev) => [...decoded.messages, ...prev]);
      setCursor(rounds.next_cursor);
      setHasMore(!!rounds.has_more && !!rounds.next_cursor);
    } catch { /* ignore */ } finally { setHistoryLoading(false); }
  }, [cursor, hasMore, historyLoading, id]);

  useEffect(() => {
    if (cursor && hasMore && !historyLoading && historyMessages.length === 0) void loadEarlier();
  }, [cursor, hasMore, historyLoading, historyMessages.length, loadEarlier]);

  const handleSend = useCallback((text: string, includeAttachments = true) => {
    const body = text.trim();
    const ready = includeAttachments ? attachmentsRef.current.filter((a) => a.status === 'done' && a.url) : [];
    if (!id || (!body && ready.length === 0)) return;
    if (includeAttachments && attachmentsRef.current.some((a) => a.status === 'uploading')) { flashToast('Images are still uploading…'); return; }
    const atts = ready.map((a) => ({ url: a.url as string, filename: a.name }));
    const prevLive = liveStateRef.current?.messages ?? [];
    if (prevLive.length) setHistoryMessages((prev) => [...prev, ...prevLive]);
    clientRef.current?.disconnect();
    setSending(true);
    const client = TaskStreamClient.newRound(id, body, atts, {
      onState: setLive,
      onReplyStatus: handleReplyStatus,
      onOpen: () => {
        if (includeAttachments) {
          setInput('');
          clearDraft();
          setAttachments([]);
        }
        setSending(false);
      },
      onClose: () => setSending(false),
      onError: () => setSending(false),
    });
    clientRef.current = client; client.connect();
  }, [id, setLive, flashToast, clearDraft, handleReplyStatus]);

  const onAttach = useCallback(async () => {
    const remaining = MAX_ATTACHMENTS - attachmentsRef.current.length;
    if (remaining <= 0) { flashToast(`Up to ${MAX_ATTACHMENTS} images`); return; }
    let picked;
    try { picked = await pickImages(remaining); }
    catch { flashToast('Cannot open the photo library'); return; }
    if (!picked.length) return;
    const items = picked.map((img) => ({ key: `a${(attachSeq.current += 1)}`, img }));
    setAttachments((prev) => [...prev, ...items.map(({ key, img }) => ({ key, localUri: img.uri, name: img.name, status: 'uploading' as const }))]);
    await Promise.all(items.map(async ({ key, img }) => {
      try {
        const up = await uploadImage(img);
        setAttachments((prev) => prev.map((a) => (a.key === key ? { ...a, status: 'done', url: up.url, name: up.filename } : a)));
      } catch (e) {
        setAttachments((prev) => prev.map((a) => (a.key === key ? { ...a, status: 'error' } : a)));
        flashToast(e instanceof Error ? e.message : 'Image upload failed');
      }
    }));
  }, [flashToast]);

  const removeAttachment = useCallback((key: string) => {
    setAttachments((prev) => prev.filter((a) => a.key !== key));
  }, []);

  const onSaveImage = useCallback((url: string) => {
    if (!url) return;
    Alert.alert('Save image', 'Save this image?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: async () => {
          try { await saveImageToAlbum(url); flashToast('Saved to the photo library'); }
          catch (e) { flashToast(e instanceof Error ? e.message : 'Save failed'); }
        },
      },
    ]);
  }, [flashToast]);

  const handleCancel = useCallback(() => clientRef.current?.sendCancel(), []);
  const handleAnswer = useCallback((askId: string, answers: AnswerMap): AnswerSubmitResult => {
    const result = clientRef.current?.sendReplyQuestion(askId, answers) ?? 'rejected';
    if (result === 'rejected') flashToast('The connection dropped and the answer was not sent, please try again');
    return result;
  }, [flashToast]);

  const [copyText, setCopyText] = useState<string | null>(null);
  const onCopy = useCallback((text: string) => setCopyText(text), []);
  const onCopyAll = useCallback((text: string) => { void Clipboard.setStringAsync(text); flashToast('Copied'); setCopyText(null); }, [flashToast]);
  const copyTaskId = useCallback(() => {
    if (!id) return;
    void Clipboard.setStringAsync(id);
    flashToast('Task ID copied');
  }, [flashToast, id]);

  const previewMinimized = !!preview && preview.taskId === id && preview.minimized;
  const openInBrowser = useCallback((url: string) => { setPreviewOpen(false); if (id) openPreviewUrl(url, id); }, [id, openPreviewUrl]);
  const openPreview = useCallback(() => {
    const accessible = previewPorts.filter((p) => p.access_url);
    if (accessible.length > 1) { setPreviewOpen(true); void refreshPorts(); return; }
    if (previewMinimized) { expandPreview(); return; }
    if (accessible.length === 1) { openInBrowser(accessible[0].access_url!); return; }
    setPreviewOpen(true);
    void refreshPorts();
  }, [previewMinimized, previewPorts, expandPreview, openInBrowser, refreshPorts]);

  const speechBaseRef = useRef('');
  const speech = useSpeechToText({
    onText: (text) => setUserInput(speechBaseRef.current + text),
    onError: (msg) => flashToast(msg),
  });
  const onMic = useCallback(() => {
    setUserInput((cur) => {
      if (speech.status === 'idle') speechBaseRef.current = cur ? (cur.endsWith(' ') ? cur : cur + ' ') : '';
      return cur;
    });
    speech.toggle();
  }, [setUserInput, speech]);

  const doRestart = useCallback(async (loadSession: boolean) => {
    const control = controlRef.current;
    if (!control || !control.connected) { flashToast('The control channel is not ready yet, please try again shortly'); return; }
    setRestartBusy(loadSession ? 'restart' : 'reset');
    const resp = await control.restart(loadSession);
    setRestartBusy(null);
    if (resp?.success) flashToast(loadSession ? 'Agent restarted' : 'Restarted with a cleared context');
    else flashToast(resp?.message || resp?.error || 'The operation failed, please try again');
  }, [flashToast]);

  const onCmd = useCallback((key: CmdKey) => {
    if (restartBusy) return;
    if (key === 'continue') handleSend('Continue', false);
    else if (key === 'compact') handleSend('/compact', false);
    else if (key === 'skill') {
      if ((liveStateRef.current?.availableCommands?.length ?? 0) === 0) { flashToast('No skill instructions are available right now'); return; }
      setSkillPickerOpen(true);
    }
    else if (key === 'restart') doRestart(true);
    else if (key === 'reset') {
      Alert.alert('Restart and clear context', 'This clears the current conversation context and restarts the Agent. Continue?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear and restart', style: 'destructive', onPress: () => doRestart(false) },
      ]);
    }
  }, [restartBusy, handleSend, doRestart, flashToast]);

  const liveAskExpired = liveState?.connectionState === 'closed' || liveState?.status === 'finished' || liveState?.status === 'error';
  const liveMessages = useMemo(
    () => (liveState?.messages ?? []).map((m) => normalizeAskStatus(m, !!liveAskExpired)),
    [liveState?.messages, liveAskExpired],
  );
  const messages = useMemo(
    () => [...historyMessages.map((m) => normalizeAskStatus(m, true)), ...liveMessages],
    [historyMessages, liveMessages],
  );
  const reversed = useMemo(() => messages.slice().reverse(), [messages]);

  const streamConnected = liveState?.connectionState === 'connected';
  const roundRunning = streamConnected && liveState?.status === 'connected';
  const streamingMessageId = roundRunning ? liveMessages[liveMessages.length - 1]?.id : undefined;
  const roundStartMs = useMemo(() => {
    if (!roundRunning) return null;
    const raw = liveMessages.find((m) => m.kind === 'user')?.time ?? liveMessages[0]?.time;
    if (!raw) return null;
    return raw > 1e12 ? raw : raw * 1000;
  }, [roundRunning, liveMessages]);

  const canAnswer = !!interactive && !!streamConnected;
  const canSwitchModel = !!interactive && !roundRunning && models.length > 0;
  const anyUploading = attachments.some((a) => a.status === 'uploading');
  const canSend = !!input.trim() || attachments.some((a) => a.status === 'done');
  const title = task ? taskDisplayName(task, 'Task details') : 'Task details';

  const ctxPct = lastCtx ? Math.min(1, Math.max(0, lastCtx.used / lastCtx.size)) : 0;
  const modelName = modelDisplayName(task?.model) || 'Conversation';
  const tokens = task?.stats?.total_tokens;

  const availableCommands = liveState?.availableCommands ?? [];
  const pickSkill = useCallback((name: string) => {
    setSkillPickerOpen(false);
    const cmd = (liveStateRef.current?.availableCommands ?? []).find((c) => c.name === name);
    setUserInput(`/${name}${cmd?.input?.hint ? ' ' : ''}`);
  }, [setUserInput]);

  const AgentHeader = (
    <Glass border style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 45, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }}
      // measure height for list top padding
    >
      <View onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}>
        <View style={{ height: insets.top }} />
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <IconButton icon="back" onPress={() => router.back()} />
          <Pressable onLongPress={copyTaskId} delayLongPress={450} hitSlop={{ top: 8, bottom: 8 }}
            style={{ position: 'absolute', left: 56, right: 56, alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ width: '100%', textAlign: 'center', fontSize: 16, fontWeight: '700', color: t.tx }}>{title}</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          {(interactive || fileChanges.length > 0) ? (
            <Pressable onPress={() => { setFilesOpen(true); refreshChanges(); }} hitSlop={6} style={{ padding: 8 }}>
              <Icons.folder size={21} color={fileChanges.length > 0 ? t.ac : t.tx2} sw={1.9} />
            </Pressable>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.pad, paddingBottom: 9 }}>
          {!interactive ? (
            <View style={{ width: 24, height: 24, borderRadius: 99, backgroundColor: t.acGhost, alignItems: 'center', justifyContent: 'center' }}>
              <Icons.checkCircle size={15} color={t.acTx} sw={2} />
            </View>
          ) : (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Ring value={ctxPct} size={24} sw={2.6} color={ctxColor(ctxPct, t)} />
              <Text style={{ position: 'absolute', fontFamily: 'monospace', fontSize: 8, fontWeight: '700', color: ctxColor(ctxPct, t) }}>{Math.round(ctxPct * 100)}</Text>
            </View>
          )}
          <Pressable onPress={() => canSwitchModel && setModelPickerOpen(true)} disabled={!canSwitchModel}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, paddingHorizontal: canSwitchModel ? 9 : 0, paddingVertical: canSwitchModel ? 4 : 0, borderRadius: 99, backgroundColor: canSwitchModel ? t.bg3 : 'transparent' }}>
            {switching ? <Spinner size={12} color={t.acTx} sw={1.8} /> : <ModelIcon model={task?.model?.model} size={15} />}
            <Text numberOfLines={1} style={{ color: t.tx2, fontSize: 12, fontWeight: '500', flexShrink: 1 }}>{modelName}</Text>
            {canSwitchModel ? <Icons.chevron size={12} color={t.tx3} sw={2} style={{ transform: [{ rotate: '90deg' }] }} /> : null}
          </Pressable>
          {tokens ? <Text style={{ marginLeft: 'auto', paddingLeft: 8, color: t.tx3, fontSize: 11.5, fontFamily: 'monospace', flexShrink: 0 }}>{formatTokens(tokens)} tokens</Text> : null}
        </View>
      </View>
    </Glass>
  );

  if (loading) return <View style={{ flex: 1, backgroundColor: t.bg }}><LoadingView label="Loading task details…" /></View>;
  if (error && !task) return <View style={{ flex: 1, backgroundColor: t.bg }}><EmptyView title="Failed to load" subtitle={error} icon="alert" /></View>;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding">
      <View style={{ flex: 1 }}>
        {starting ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, paddingTop: headerH }}>
            {startCond?.failed
              ? <Icons.alert size={30} color={t.red} sw={2.2} />
              : <Spinner size={30} color={t.ac} sw={2.4} />}
            <Text style={{ color: startCond?.failed ? t.red : t.tx, fontSize: 17, fontWeight: '600' }}>{startCond?.label ?? 'The task is starting…'}</Text>
            <Text style={{ color: t.tx2, fontSize: 13, textAlign: 'center', lineHeight: 19 }}>
              {startCond?.message || 'The cloud development environment is being prepared. You can start chatting once it is ready'}
            </Text>
          </View>
        ) : messages.length === 0 ? (
          interactive ? <View style={{ flex: 1, paddingTop: headerH }}><LoadingView label="Connecting to the conversation…" /></View>
            : <View style={{ flex: 1, paddingTop: headerH }}><EmptyView title="No conversation yet" subtitle="This task has no conversation to show" /></View>
        ) : (
          <FlatList
            ref={listRef}
            data={reversed}
            inverted
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => <StreamBlock message={item} isStreaming={item.id === streamingMessageId && item.kind === 'agent'} canAnswer={item.kind === 'ask' ? canAnswer : undefined} answerSubmitState={item.kind === 'ask' ? answerSubmitStates[item.askId] : undefined} onAnswer={handleAnswer} onCopy={onCopy} onSaveImage={onSaveImage} />}
            ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
            contentContainerStyle={{ paddingTop: 14, paddingBottom: headerH + 12, paddingHorizontal: spacing.pad }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onEndReached={loadEarlier}
            onEndReachedThreshold={0.4}
            ListFooterComponent={historyLoading ? <View style={{ paddingVertical: 16, alignItems: 'center' }}><ActivityIndicator size="small" color={t.tx2} /></View> : null}
            maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 120 }}
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={11}
          />
        )}
        {AgentHeader}
      </View>

      {/* composer / ended bar */}
      {interactive ? (
        <Glass border style={{ borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: spacing.pad, paddingTop: 11, paddingBottom: insets.bottom + 12 }}>
          {previewPorts.length > 0 ? (
            <Pressable onPress={openPreview} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.acGhost, borderWidth: 1, borderColor: t.acLine, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 10 }, pressed && { opacity: 0.7 }]}>
              <Icons.globe size={16} color={t.acTx} sw={2} />
              <Text style={{ color: t.acTx, fontSize: 13, fontWeight: '700' }}>Live preview</Text>
              <Text numberOfLines={1} style={{ flex: 1, color: t.tx3, fontSize: 12, fontFamily: 'monospace' }}>
                {previewPorts.length === 1 ? `Port ${previewPorts[0].port}` : `Port ${previewPorts.slice(0, 2).map((p) => p.port).join(' · ')}${previewPorts.length > 2 ? ` +${previewPorts.length - 2}` : ''}`}
              </Text>
              {previewPorts.length > 1 ? <View style={{ minWidth: 18, height: 18, borderRadius: 99, backgroundColor: t.ac, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Text style={{ fontSize: 10.5, fontWeight: '800', color: t.acInk }}>{previewPorts.length}</Text></View> : null}
              <Text style={{ color: t.acTx, fontSize: 12.5, fontWeight: '700' }}>{previewPorts.length > 1 ? 'Select' : previewMinimized ? 'Expand' : 'Visit'}</Text>
              {(previewMinimized && previewPorts.length <= 1)
                ? <Icons.chevron size={14} color={t.acTx} sw={2.4} style={{ transform: [{ rotate: '-90deg' }] }} />
                : <Icons.arrowRight size={13} color={t.acTx} sw={2.4} />}
            </Pressable>
          ) : null}
          {roundRunning ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9, paddingVertical: 2 }}>
              <Spinner size={14} color={t.acTx} sw={2.2} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ color: t.acTx, fontSize: 12.5, fontWeight: '600' }}>AI is working</Text>
                <TypingDots color={t.acTx} />
              </View>
              {roundStartMs ? <RunTimer startMs={roundStartMs} style={{ marginLeft: 'auto', color: t.tx3 }} /> : null}
            </View>
          ) : speech.active ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9, paddingVertical: 2 }}>
              {speech.status === 'connecting' || speech.status === 'stopping'
                ? <Spinner size={14} color={t.acTx} sw={2.2} />
                : <View style={{ width: 9, height: 9, borderRadius: 99, backgroundColor: t.red }} />}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ color: t.acTx, fontSize: 12.5, fontWeight: '600' }}>
                  {speech.status === 'connecting' ? 'Connecting to the speech service' : speech.status === 'stopping' ? 'Transcribing' : 'Recording, tap to stop'}
                </Text>
                {speech.status === 'connecting' || speech.status === 'stopping' ? <TypingDots color={t.acTx} /> : null}
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 9 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ gap: 7, paddingRight: 8, alignItems: 'center' }}>
                {QUICK_PROMPTS.map((p) => (
                  <Pressable key={p.label} disabled={!!restartBusy || sending} onPress={() => handleSend(p.text, false)}
                    style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9, backgroundColor: t.acGhost, opacity: (restartBusy || sending) ? 0.5 : 1 }}>
                    <Text style={{ color: t.acTx, fontSize: 12.5, fontWeight: '600' }}>{p.label}</Text>
                  </Pressable>
                ))}
                {DIRECT_COMMANDS.map((c) => {
                  const tone = cmdTone(c.tone, t);
                  return (
                    <Pressable key={c.key} disabled={!!restartBusy} onPress={() => onCmd(c.key)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9, backgroundColor: tone.bg, opacity: restartBusy ? 0.5 : 1 }}>
                      <Text style={{ color: tone.color, fontSize: 12.5, fontWeight: '600' }}>{c.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Pressable disabled={!!restartBusy} onPress={() => setMoreOpen(true)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9, backgroundColor: t.bg4, marginLeft: 8, opacity: restartBusy ? 0.5 : 1 }}>
                {restartBusy ? <Spinner size={13} color={t.tx2} sw={2} /> : <Icons.more size={17} color={t.tx2} sw={2} />}
                <Text style={{ color: t.tx2, fontSize: 12.5, fontWeight: '600' }}>More</Text>
              </Pressable>
            </View>
          )}
          {attachments.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginBottom: 9 }} contentContainerStyle={{ gap: 10, paddingTop: 6, paddingRight: 6 }}>
              {attachments.map((a) => (
                <View key={a.key} style={{ width: 60, height: 60 }}>
                  <Image source={{ uri: a.localUri }} style={{ width: 60, height: 60, borderRadius: 10, backgroundColor: t.bg3, opacity: a.status === 'done' ? 1 : 0.55 }} />
                  {a.status === 'uploading' ? (
                    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 10 }]}>
                      <Spinner size={18} color="#fff" sw={2.2} />
                    </View>
                  ) : a.status === 'error' ? (
                    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: t.redGhost, borderWidth: 1, borderColor: t.red, borderRadius: 10 }]}>
                      <Icons.alert size={18} color={t.red} sw={2} />
                    </View>
                  ) : null}
                  <Pressable onPress={() => removeAttachment(a.key)} hitSlop={8}
                    style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 99, backgroundColor: t.bg, borderWidth: 1, borderColor: t.line2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: t.tx2, fontSize: 14, lineHeight: 16, fontWeight: '700' }}>×</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 9 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.bg2, borderWidth: 1, borderColor: (inputFocused || speech.active) ? t.ac : t.line2, borderRadius: 22, paddingLeft: 10, paddingRight: 6, minHeight: 44, opacity: roundRunning ? 0.6 : 1 }}>
              <Pressable onPress={onAttach} disabled={roundRunning || sending || attachments.length >= MAX_ATTACHMENTS} hitSlop={8} style={{ paddingVertical: 4, paddingHorizontal: 2 }}>
                <Icons.attach size={20} color={attachments.length >= MAX_ATTACHMENTS ? t.line2 : t.tx3} sw={1.8} />
              </Pressable>
              <TextInput value={input} onChangeText={setUserInput} editable={!roundRunning && !sending && !speech.active}
                onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
                placeholder={speech.active ? 'Speak now…' : roundRunning ? '' : 'Continue this task…'} placeholderTextColor={speech.active ? t.acTx : t.tx3}
                multiline style={{ flex: 1, color: t.tx, fontSize: 15, paddingVertical: 11, maxHeight: 120 }} />
              <MicButton status={speech.status} active={speech.active} onPress={onMic} disabled={roundRunning} idleColor={t.tx3} />
            </View>
            <Pressable
              onPress={roundRunning ? handleCancel : () => { if (speech.active) speech.stop(true); handleSend(input); }}
              disabled={roundRunning ? false : (!canSend || sending || anyUploading)}
              style={{ width: 44, height: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: roundRunning ? t.red : canSend ? t.ac : t.bg3 }}>
              {roundRunning ? <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: '#fff' }} /> : sending ? <ActivityIndicator size="small" color={t.acInk} /> : <Icons.send size={20} color={canSend ? t.acInk : t.tx3} sw={2.2} />}
            </Pressable>
          </View>
        </Glass>
      ) : starting ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderColor: t.line, backgroundColor: t.bg2 }}>
          <Spinner size={15} color={t.ac} sw={2.2} /><Text style={{ color: t.tx2, fontSize: 13 }}>The task is starting, please wait</Text><TypingDots color={t.tx2} />
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: 14, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderColor: t.line, backgroundColor: t.bg2 }}>
          <Text style={{ color: t.tx3, fontSize: 13 }}>The task has finished and the conversation cannot continue</Text>
        </View>
      )}

      <ModelSheet visible={modelPickerOpen} title="Switch model" models={models} selectedId={task?.model?.id ?? ''} plan={plan} onPick={requestSwitchModel} onClose={() => setModelPickerOpen(false)} />
      <SkillSheet visible={skillPickerOpen} commands={availableCommands} onPick={pickSkill} onClose={() => setSkillPickerOpen(false)} />
      <FilesPanel visible={filesOpen} onClose={() => setFilesOpen(false)} control={controlRef.current} initialChanges={fileChanges} vmId={task?.virtualmachine?.id} />
      <PreviewSheet visible={previewOpen} ports={previewPorts} refreshing={portsRefreshing} activeUrl={preview && preview.taskId === id ? preview.url : undefined} onOpen={openInBrowser} onRefresh={refreshPorts} onClose={() => setPreviewOpen(false)} />
      <CopySheet visible={copyText != null} text={copyText ?? ''} onClose={() => setCopyText(null)} onCopyAll={onCopyAll} />

      <AiConsentModal visible={interactive && aiConsent.status === 'needed'} onAgree={aiConsent.grant} onDecline={() => router.back()} />

      <Modal visible={moreOpen} transparent animationType="slide" onRequestClose={() => setMoreOpen(false)} statusBarTranslucent>
        <Scrim onPress={() => setMoreOpen(false)} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.bg2, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line2, paddingBottom: insets.bottom + 14, ...t.shLift }}>
          <View style={{ width: 38, height: 4, borderRadius: 99, backgroundColor: t.line2, alignSelf: 'center', marginTop: 10, marginBottom: 8 }} />
          <Text style={{ paddingHorizontal: 18, paddingBottom: 6, fontSize: 17, fontWeight: '700', color: t.tx }}>More actions</Text>
          <View style={{ paddingHorizontal: 12, paddingTop: 2 }}>
            {MORE_COMMANDS.map((c) => {
              const tone = cmdTone(c.tone, t);
              const I = c.icon ? Icons[c.icon] : null;
              return (
                <Pressable key={c.key} onPress={() => { setMoreOpen(false); onCmd(c.key); }}
                  style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, paddingVertical: 13, borderRadius: 13 }, pressed && { backgroundColor: t.bg3 }]}>
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }}>
                    {I ? <I size={18} color={tone.color} sw={1.9} /> : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: c.tone === 'red' ? t.red : t.tx }}>{c.label}</Text>
                    {c.desc ? <Text style={{ fontSize: 12, color: t.tx3, marginTop: 2 }}>{c.desc}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {toast ? <Toast text={toast} bottom={insets.bottom + 96} /> : null}
    </KeyboardAvoidingView>
  );
}

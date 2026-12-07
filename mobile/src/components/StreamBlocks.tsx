/**
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { WebView } from 'react-native-webview';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import type { AskQuestion, ChatMessage } from '@/messages/handler';
import { buildAskAnswers, CUSTOM_ANSWER_KEY, type AnswerMap } from '@/messages/askAnswers';
import { resolveAssetUrl } from '@/api/client';
import { Icons, Spinner } from '@/components/Icons';
import { buildMermaidHtml, fenceLanguage, trimFenceContent } from '@/components/mermaidHtml';
import { useTheme, type Theme } from '@/theme';

export type { AnswerMap } from '@/messages/askAnswers';
export type AnswerSubmitResult = 'sent' | 'queued' | 'rejected';
export type AnswerSubmitState = Exclude<AnswerSubmitResult, 'rejected'>;

const MERMAID_RUNTIME_ASSET = require('../../assets/mermaid.min.mermaidjs');
let mermaidRuntimePromise: Promise<string> | null = null;

function loadMermaidRuntime(): Promise<string> {
  if (mermaidRuntimePromise) return mermaidRuntimePromise;
  mermaidRuntimePromise = (async () => {
    const asset = Asset.fromModule(MERMAID_RUNTIME_ASSET);
    await asset.downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    if (!uri) throw new Error('Mermaid runtime asset is unavailable');
    return FileSystem.readAsStringAsync(uri);
  })().catch((error) => {
    mermaidRuntimePromise = null;
    throw error;
  });
  return mermaidRuntimePromise;
}

function mdStyles(t: Theme) {
  return {
    body: { color: t.tx, fontSize: 14.5, lineHeight: 23 },
    paragraph: { color: t.tx, fontSize: 14.5, lineHeight: 23, marginTop: 0, marginBottom: 8 },
    heading1: { color: t.tx, fontSize: 20, fontWeight: '700', marginVertical: 6 },
    heading2: { color: t.tx, fontSize: 17, fontWeight: '700', marginVertical: 5 },
    heading3: { color: t.tx, fontSize: 15, fontWeight: '700', marginVertical: 4 },
    strong: { color: t.tx, fontWeight: '700' },
    em: { color: t.tx, fontStyle: 'italic' },
    link: { color: t.acTx },
    bullet_list: { marginVertical: 4 },
    ordered_list: { marginVertical: 4 },
    list_item: { color: t.tx, marginVertical: 1 },
    code_inline: { color: t.acTx, backgroundColor: t.bg3, borderRadius: 5, paddingHorizontal: 5, fontFamily: 'monospace', fontSize: 13 },
    code_block: { color: t.termTx, backgroundColor: t.termBg, borderRadius: 11, padding: 12, fontFamily: 'monospace', fontSize: 12 },
    fence: { color: t.termTx, backgroundColor: t.termBg, borderRadius: 11, padding: 12, fontFamily: 'monospace', fontSize: 12 },
    blockquote: { backgroundColor: t.bg3, borderColor: t.line2, borderLeftWidth: 3, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
    hr: { backgroundColor: t.line2, height: 1 },
  } as const;
}

function MarkdownImage({ uri, t, onSave }: { uri: string; t: Theme; onSave?: (url: string) => void }) {
  const [ratio, setRatio] = useState(1.6);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); setRatio(1.6); }, [uri]);
  if (failed || !uri) return null;
  return (
    <Pressable onPress={() => onSave?.(uri)} style={{ marginVertical: 6 }}>
      <Image source={{ uri }} resizeMode="contain"
        onLoad={(e) => { const s = e?.nativeEvent?.source; if (s?.width && s?.height) setRatio(s.width / s.height); }}
        onError={() => setFailed(true)}
        style={{ width: '100%', aspectRatio: ratio, borderRadius: 10, backgroundColor: t.bg3 }} />
    </Pressable>
  );
}

function MermaidDiagram({ code, t }: { code: string; t: Theme }) {
  const [height, setHeight] = useState(120);
  const [failed, setFailed] = useState(false);
  const [runtime, setRuntime] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadMermaidRuntime()
      .then((script) => { if (!cancelled) setRuntime(script); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { setHeight(120); setFailed(false); }, [code]);

  const html = useMemo(() => runtime ? buildMermaidHtml(code, t, runtime) : '', [code, runtime, t]);

  if (failed) {
    return <Text style={mdStyles(t).fence}>{code}</Text>;
  }

  return (
    <View style={{ marginVertical: 7, height: runtime ? height : 120, borderRadius: 12, overflow: 'hidden', backgroundColor: t.bg2 }}>
      {!runtime ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="small" color={t.acTx} />
        </View>
      ) : null}
      {runtime ? (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          javaScriptEnabled
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          onMessage={(event) => {
            try {
              const msg = JSON.parse(event.nativeEvent.data);
              if (msg.type === 'height' && Number.isFinite(msg.value)) setHeight(Math.max(32, Math.min(1600, Number(msg.value))));
              if (msg.type === 'error') setFailed(true);
            } catch { /* ignore malformed WebView messages */ }
          }}
          onError={() => setFailed(true)}
          style={{ height, backgroundColor: 'transparent' }}
        />
      ) : null}
    </View>
  );
}

function stableMermaidKey(node: { content?: string; index?: number; tokenIndex?: number }): string {
  const text = trimFenceContent(node.content);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 31) + text.charCodeAt(i)) | 0;
  return `mermaid-${node.tokenIndex ?? node.index ?? 0}-${text.length}-${hash >>> 0}`;
}

function markdownRules(t: Theme, onSave?: (url: string) => void, renderMermaid = true) {
  return {
    image: (node: { key: string; attributes?: { src?: string; alt?: string } }) => (
      <MarkdownImage key={node.key} uri={resolveAssetUrl(node.attributes?.src) ?? node.attributes?.src ?? ''} t={t} onSave={onSave} />
    ),
    fence: (node: { key: string; content?: string; sourceInfo?: string; info?: string; index?: number; tokenIndex?: number }, _children: unknown, _parent: unknown, styles: Record<string, any>, inheritedStyles: any = {}) => {
      const lang = fenceLanguage(node);
      const content = trimFenceContent(node.content);
      if (lang === 'mermaid' && renderMermaid) return <MermaidDiagram key={stableMermaidKey(node)} code={content} t={t} />;
      return <Text key={node.key} style={[inheritedStyles, styles.fence]}>{content}</Text>;
    },
  };
}

function useThrottledText(text: string, active: boolean, intervalMs = 100): string {
  const [renderText, setRenderText] = useState(text);
  const lastUpdateRef = useRef(0);
  const latestTextRef = useRef(text);
  const pendingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  latestTextRef.current = text;

  useEffect(() => () => {
    if (pendingRef.current) clearTimeout(pendingRef.current);
  }, []);

  useEffect(() => {
    if (!active) {
      if (pendingRef.current) clearTimeout(pendingRef.current);
      pendingRef.current = null;
      lastUpdateRef.current = Date.now();
      setRenderText(text);
      return;
    }

    const now = Date.now();
    const elapsed = now - lastUpdateRef.current;
    if (elapsed >= intervalMs) {
      if (pendingRef.current) clearTimeout(pendingRef.current);
      pendingRef.current = null;
      lastUpdateRef.current = now;
      setRenderText(text);
      return;
    }

    if (!pendingRef.current) {
      pendingRef.current = setTimeout(() => {
        pendingRef.current = null;
        lastUpdateRef.current = Date.now();
        setRenderText(latestTextRef.current);
      }, intervalMs - elapsed);
    }
  }, [active, intervalMs, text]);

  return renderText;
}

function AgentMarkdown({ text, isStreaming, t, onCopy, onSaveImage }: { text: string; isStreaming?: boolean; t: Theme; onCopy?: (text: string) => void; onSaveImage?: (url: string) => void }) {
  const displayText = useThrottledText(text, !!isStreaming);
  const rules = useMemo(() => markdownRules(t, onSaveImage, !isStreaming), [isStreaming, onSaveImage, t]);
  return (
    <Pressable onPress={() => Keyboard.dismiss()} onLongPress={() => onCopy?.(text)}>
      <Markdown style={mdStyles(t) as any} rules={rules}>{displayText}</Markdown>
    </Pressable>
  );
}

function toolIcon(kind?: string): string {
  switch (kind) {
    case 'read': return 'file';
    case 'edit': return 'edit';
    case 'create': return 'filePlus';
    case 'delete': case 'move': return 'file';
    case 'execute': return 'terminal';
    case 'search': return 'search';
    case 'fetch': return 'search';
    case 'think': return 'brain';
    default: return 'cube';
  }
}

function ThoughtBlock({ text, t, onCopy }: { text: string; t: Theme; onCopy?: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} onLongPress={() => onCopy?.(text)} style={{ paddingVertical: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Icons.brain size={14} color={t.tx3} sw={1.6} />
        <Text style={{ color: t.tx3, fontSize: 12.5, fontWeight: '500' }}>Reasoning</Text>
        <Icons.chevron size={13} color={t.tx3} sw={1.9} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }} />
      </View>
      {open ? <Text style={{ marginTop: 7, paddingLeft: 21, color: t.tx3, fontSize: 13, lineHeight: 20, fontStyle: 'italic' }}>{text}</Text> : null}
    </Pressable>
  );
}

function ErrorBlock({ text, t, onCopy }: { text: string; t: Theme; onCopy?: (s: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 200 || text.split('\n').length > 6;
  return (
    <Pressable onPress={long ? () => setExpanded((v) => !v) : undefined} onLongPress={() => onCopy?.(text)}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: t.redGhost, borderWidth: 1, borderColor: t.red, borderRadius: 13, padding: 12 }}>
      <Icons.alert size={16} color={t.red} sw={1.9} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={long && !expanded ? 6 : undefined} style={{ color: t.red, fontSize: 13.5, lineHeight: 20 }}>{text}</Text>
        {long ? <Text style={{ color: t.red, opacity: 0.75, fontSize: 11.5, fontWeight: '700', marginTop: 7 }}>{expanded ? 'Collapse' : 'Show the full error'} · Long press to copy</Text> : null}
      </View>
    </Pressable>
  );
}

type ToolMsg = Extract<ChatMessage, { kind: 'tool' }>;

const cleanStr = (v: unknown): string => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').trim() : '');

function toolAction(m: ToolMsg): string {
  const editing = m.status === 'failed' ? 'Failed to modify the file'
    : (m.status === 'pending' || m.status === 'in_progress') ? 'Modifying the file' : 'Modify file';
  switch (m.toolKind) {
    case 'edit': return editing;
    case 'read': return 'Read file';
    case 'execute': return 'Run command';
    case 'search': return 'Find content';
    case 'fetch': return 'Fetch web page';
    case 'delete': return 'Delete file';
    case 'move': return 'Move file';
    case 'think': return 'Thinking';
    default:
      if (typeof m.title === 'string' && m.title.length < 24 && /\p{Script=Han}/u.test(m.title)) return m.title;
      return 'Tool call';
  }
}

function toolTarget(m: ToolMsg): string {
  const ri = m.rawInput ?? {};
  const path = cleanStr(ri.file_path ?? ri.filePath ?? ri.path);
  if (path) return path;
  if (typeof ri.command === 'string') return cleanStr(ri.command);
  if (Array.isArray(ri.command) && ri.command.length) return cleanStr(ri.command[ri.command.length - 1]);
  if (ri.parsed_cmd?.[0]?.cmd) return cleanStr(ri.parsed_cmd[0].cmd);
  if (ri.pattern) return cleanStr(ri.pattern);
  if (ri.url) return cleanStr(ri.url);
  if (ri.query) return cleanStr(ri.query);
  return '';
}

function toolDetail(m: ToolMsg): string {
  const ri = m.rawInput ?? {};
  const ro = m.rawOutput ?? {};
  if (m.toolKind === 'edit') {
    const oldS = typeof ri.old_string === 'string' ? ri.old_string : '';
    const newS = typeof (ri.new_string ?? ri.content) === 'string' ? (ri.new_string ?? ri.content) : '';
    const minus = oldS ? oldS.split('\n').map((l: string) => '- ' + l).join('\n') : '';
    const plus = newS ? newS.split('\n').map((l: string) => '+ ' + l).join('\n') : '';
    const diff = [minus, plus].filter(Boolean).join('\n');
    if (diff) return diff;
  }
  let out = '';
  if (typeof ro.output === 'string') out = ro.output;
  else {
    if (typeof ro.stdout === 'string') out += ro.stdout;
    if (typeof ro.stderr === 'string' && ro.stderr) out += (out ? '\n' : '') + ro.stderr;
  }
  if (!out && Array.isArray(m.content) && m.content[0]?.content?.text) out = String(m.content[0].content.text);
  if (!out && typeof m.content === 'string') out = m.content;
  if (m.toolKind === 'execute') {
    const cmd = typeof ri.command === 'string' ? ri.command
      : Array.isArray(ri.command) ? ri.command[ri.command.length - 1]
      : (ri.parsed_cmd?.[0]?.cmd ?? '');
    return `$ ${cmd}\n${out || '(no command output)'}`.trim();
  }
  if (out) return out;
  try { return Object.keys(ri).length ? JSON.stringify(ri, null, 2) : ''; } catch { return ''; }
}

function ToolCard({ msg, t, onCopy }: { msg: ToolMsg; t: Theme; onCopy?: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const I = Icons[toolIcon(msg.toolKind)] ?? Icons.cube;
  const running = msg.status === 'in_progress' || msg.status === 'pending';
  const failed = msg.status === 'failed';
  const action = toolAction(msg);
  const target = toolTarget(msg);
  const detail = toolDetail(msg);
  const canExpand = !running && detail.trim().length > 0;
  const isEdit = msg.toolKind === 'edit';
  const copyText = detail || [action, target].filter(Boolean).join(' ');

  return (
    <View style={{ backgroundColor: t.bg2, borderWidth: 1, borderColor: t.line, borderRadius: 13, overflow: 'hidden' }}>
      <Pressable onPress={() => { if (canExpand) setOpen((o) => !o); }} onLongPress={() => onCopy?.(copyText)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
        <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: t.bg4, alignItems: 'center', justifyContent: 'center' }}>
          <I size={15} color={failed ? t.red : t.acTx} sw={1.8} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: failed ? t.red : t.tx }}>{action}</Text>
          {target ? <Text numberOfLines={1} style={{ fontSize: 11.5, color: t.tx3, fontFamily: 'monospace', marginTop: 1.5 }}>{target}</Text> : null}
        </View>
        {running ? <Spinner size={15} color={t.acTx} sw={2} />
          : failed ? <Icons.alert size={15} color={t.red} sw={2} />
          : <Icons.check size={16} color={t.acTx} sw={2.4} />}
        {canExpand ? <Icons.chevron size={13} color={t.tx3} sw={2} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }} /> : null}
      </Pressable>
      {open && canExpand ? (
        <View style={{ borderTopWidth: 1, borderColor: t.line, backgroundColor: t.termBg }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 12 }}>
            <View>
              {detail.split('\n').slice(0, 200).map((line, i) => {
                const color = isEdit && line.startsWith('+') ? '#3fb950'
                  : isEdit && line.startsWith('-') ? '#f85149'
                  : t.termTx;
                return <Text key={i} style={{ fontFamily: 'monospace', fontSize: 11.5, lineHeight: 17, color }}>{line || ' '}</Text>;
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function StreamBlockBase({ message, canAnswer, answerSubmitState, isStreaming, onAnswer, onCopy, onSaveImage }: { message: ChatMessage; canAnswer?: boolean; answerSubmitState?: AnswerSubmitState; isStreaming?: boolean; onAnswer?: (askId: string, answers: AnswerMap) => AnswerSubmitResult; onCopy?: (text: string) => void; onSaveImage?: (url: string) => void }) {
  const t = useTheme();
  switch (message.kind) {
    case 'user': {
      const atts = message.attachments ?? [];
      return (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => Keyboard.dismiss()} onLongPress={() => onCopy?.(message.text)} style={{ maxWidth: '84%', backgroundColor: t.acGhost, borderWidth: 1, borderColor: t.acLine, borderRadius: 16, borderBottomRightRadius: 5, paddingHorizontal: 14, paddingVertical: 10 }}>
            {atts.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, marginBottom: message.text ? 8 : 0 }}>
                {atts.map((a, i) => {
                  const uri = resolveAssetUrl(a.url);
                  return (
                    <Pressable key={i} onPress={() => uri && onSaveImage?.(uri)}>
                      <Image source={{ uri }} resizeMode="cover" style={{ width: 116, height: 116, borderRadius: 10, backgroundColor: t.bg3 }} />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            {message.text ? <Text style={{ color: t.tx, fontSize: 14.5, lineHeight: 21 }}>{message.text}</Text> : null}
          </Pressable>
        </View>
      );
    }
    case 'agent':
      return <AgentMarkdown text={message.text} isStreaming={isStreaming} t={t} onCopy={onCopy} onSaveImage={onSaveImage} />;
    case 'thought':
      return <ThoughtBlock text={message.text} t={t} onCopy={onCopy} />;
    case 'tool':
      return <ToolCard msg={message} t={t} onCopy={onCopy} />;
    case 'error':
      return <ErrorBlock text={message.text} t={t} onCopy={onCopy} />;
    case 'system':
      return <Text style={{ color: t.tx3, fontSize: 12, textAlign: 'center', paddingHorizontal: 12 }}>{message.text}</Text>;
    case 'ask':
      return <AskBlock askId={message.askId} status={message.status} questions={message.questions} canAnswer={!!canAnswer && message.status === 'pending'} answerSubmitState={answerSubmitState} onAnswer={onAnswer} t={t} />;
    default:
      return null;
  }
}

type MsgCmp = { id?: string; kind?: string; text?: string; title?: string; status?: string; questions?: unknown };
export const StreamBlock = React.memo(StreamBlockBase, (a, b) => {
  const m = a.message as MsgCmp;
  const n = b.message as MsgCmp;
  if (m.kind === 'ask' && (a.canAnswer !== b.canAnswer || a.answerSubmitState !== b.answerSubmitState || a.onAnswer !== b.onAnswer)) return false;
  if (m.kind === 'agent' && a.isStreaming !== b.isStreaming) return false;
  if (a.onCopy !== b.onCopy || a.onSaveImage !== b.onSaveImage) return false;
  return (
    m.id === n.id &&
    m.kind === n.kind &&
    m.text === n.text &&
    m.title === n.title &&
    m.status === n.status &&
    m.questions === n.questions
  );
});

function AskBlock({ askId, status, questions, canAnswer, answerSubmitState, onAnswer, t }: { askId: string; status: string; questions: AskQuestion[]; canAnswer: boolean; answerSubmitState?: AnswerSubmitState; onAnswer?: (askId: string, answers: AnswerMap) => AnswerSubmitResult; t: Theme }) {
  const [selected, setSelected] = useState<Record<number, Set<string>>>({});
  const [customAnswers, setCustomAnswers] = useState<Record<number, string>>({});
  const [submitState, setSubmitState] = useState<'idle' | AnswerSubmitState>('idle');

  useEffect(() => {
    setSelected({});
    setCustomAnswers({});
    setSubmitState('idle');
  }, [askId]);

  useEffect(() => {
    if (answerSubmitState) setSubmitState(answerSubmitState);
  }, [answerSubmitState, askId]);

  const toggle = (qi: number, label: string, multi: boolean) => {
    setSelected((prev) => {
      const next = { ...prev };
      const set = new Set(next[qi] ?? []);
      if (multi) {
        if (set.has(label)) set.delete(label);
        else set.add(label);
      }
      else { set.clear(); set.add(label); }
      next[qi] = set;
      return next;
    });
  };

  const submit = () => {
    if (!onAnswer) return;
    const answers = buildAskAnswers(questions, selected, customAnswers);
    if (!answers) return;
    const result = onAnswer(askId, answers);
    if (result !== 'rejected') setSubmitState(result);
  };

  const interactive = canAnswer && submitState === 'idle';
  const answered = status === 'completed';
  const expired = status === 'expired' || status === 'failed';
  const statusLabel = answered ? 'Answered' : expired ? 'The question expired' : null;
  const canSubmit = interactive && buildAskAnswers(questions, selected, customAnswers) !== null;

  return (
    <View style={{ backgroundColor: t.bg2, borderWidth: 1, borderColor: expired ? t.line : t.acLine, borderRadius: 13, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {expired ? <Icons.alert size={15} color={t.tx3} sw={1.8} /> : <Icons.sparkle size={15} color={t.acTx} sw={1.8} />}
        <Text style={{ color: expired ? t.tx3 : t.acTx, fontSize: 13.5, fontWeight: '700', flex: 1 }}>AI question</Text>
        {statusLabel ? <Text style={{ color: t.tx3, fontSize: 11.5 }}>{statusLabel}</Text> : null}
      </View>
      {questions.map((q, qi) => (
        <View key={qi} style={{ gap: 4 }}>
          {q.header ? <Text style={{ color: t.tx3, fontSize: 11.5, fontWeight: '600' }}>{q.header}</Text> : null}
          <Text style={{ color: t.tx, fontSize: 13.5, lineHeight: 20 }}>{q.question}</Text>
          <View style={{ gap: 6, marginTop: 4 }}>
            {q.options.map((opt) => {
              const isSel = answered
                ? Array.isArray(q.answer) ? q.answer.includes(opt.label) : q.answer === opt.label
                : (selected[qi]?.has(opt.label) ?? false);
              return (
                <Pressable key={opt.label} disabled={!interactive} onPress={() => toggle(qi, opt.label, q.multiSelect)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: isSel ? t.ac : t.line, backgroundColor: isSel ? t.acGhost : 'transparent', borderRadius: 11, paddingHorizontal: 11, paddingVertical: 10 }}>
                  {q.multiSelect
                    ? <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: isSel ? t.ac : t.line2, backgroundColor: isSel ? t.ac : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{isSel ? <Icons.check size={12} color={t.acInk} sw={3} /> : null}</View>
                    : <View style={{ width: 18, height: 18, borderRadius: 99, borderWidth: 1.5, borderColor: isSel ? t.ac : t.line2, alignItems: 'center', justifyContent: 'center' }}>{isSel ? <View style={{ width: 9, height: 9, borderRadius: 99, backgroundColor: t.ac }} /> : null}</View>}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: isSel ? t.tx : t.tx2, fontSize: 13.5, fontWeight: isSel ? '600' : '400' }}>{opt.label}</Text>
                    {opt.description ? <Text style={{ color: t.tx3, fontSize: 11.5, marginTop: 2 }}>{opt.description}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
            {(() => {
              const optionLabels = new Set(q.options.map((opt) => opt.label));
              const recordedAnswers = Array.isArray(q.answer) ? q.answer : q.answer ? [q.answer] : [];
              const recordedCustom = recordedAnswers.find((answer) => !optionLabels.has(answer));
              const customSelected = answered ? !!recordedCustom : (selected[qi]?.has(CUSTOM_ANSWER_KEY) ?? false);
              if (!interactive && !recordedCustom) return null;
              return (
                <View style={{ gap: 6 }}>
                  <Pressable disabled={!interactive} onPress={() => toggle(qi, CUSTOM_ANSWER_KEY, q.multiSelect)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: customSelected ? t.ac : t.line, backgroundColor: customSelected ? t.acGhost : 'transparent', borderRadius: 11, paddingHorizontal: 11, paddingVertical: 10 }}>
                    {q.multiSelect
                      ? <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: customSelected ? t.ac : t.line2, backgroundColor: customSelected ? t.ac : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{customSelected ? <Icons.check size={12} color={t.acInk} sw={3} /> : null}</View>
                      : <View style={{ width: 18, height: 18, borderRadius: 99, borderWidth: 1.5, borderColor: customSelected ? t.ac : t.line2, alignItems: 'center', justifyContent: 'center' }}>{customSelected ? <View style={{ width: 9, height: 9, borderRadius: 99, backgroundColor: t.ac }} /> : null}</View>}
                    <Text style={{ flex: 1, color: customSelected ? t.tx : t.tx2, fontSize: 13.5, fontWeight: customSelected ? '600' : '400' }}>Other</Text>
                  </Pressable>
                  {interactive && customSelected ? (
                    <TextInput
                      value={customAnswers[qi] ?? ''}
                      onChangeText={(value) => setCustomAnswers((prev) => ({ ...prev, [qi]: value }))}
                      placeholder="Enter your answer"
                      placeholderTextColor={t.tx3}
                      autoFocus
                      style={{ minHeight: 42, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, color: t.tx, fontSize: 13.5 }}
                    />
                  ) : recordedCustom ? (
                    <Text style={{ color: t.tx2, fontSize: 12.5, lineHeight: 18, paddingHorizontal: 4 }}>{recordedCustom}</Text>
                  ) : null}
                </View>
              );
            })()}
          </View>
        </View>
      ))}
      {interactive ? (
        <Pressable disabled={!canSubmit} onPress={submit} style={{ backgroundColor: t.ac, borderRadius: 12, paddingVertical: 11, alignItems: 'center', marginTop: 2, opacity: canSubmit ? 1 : 0.45 }}>
          <Text style={{ color: t.acInk, fontSize: 14, fontWeight: '700' }}>Submit answer</Text>
        </Pressable>
      ) : expired ? (
        <Text style={{ color: t.tx3, fontSize: 11.5, fontStyle: 'italic' }}>The question expired (you can type a message below instead)</Text>
      ) : !answered && submitState === 'queued' ? (
        <Text style={{ color: t.amber, fontSize: 11.5 }}>The answer will be sent automatically once the network is back</Text>
      ) : !answered && submitState === 'sent' ? (
        <Text style={{ color: t.tx3, fontSize: 11.5 }}>Answer sent, waiting to be processed</Text>
      ) : !answered && status !== 'pending' ? (
        <Text style={{ color: t.tx3, fontSize: 11.5, fontStyle: 'italic' }}>This question is no longer valid (you can type a message below instead)</Text>
      ) : null}
    </View>
  );
}

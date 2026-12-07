/**
 */
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { View } from 'react-native';
import { PreviewBrowser } from '@/components/PreviewBrowser';

type PreviewState = { url: string; taskId: string; minimized: boolean } | null;

interface PreviewApi {
  preview: PreviewState;
  open: (url: string, taskId: string) => void;
  expand: () => void;
  minimize: () => void;
  close: () => void;
}

const Ctx = createContext<PreviewApi | null>(null);

export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const [preview, setPreview] = useState<PreviewState>(null);
  const open = useCallback((url: string, taskId: string) => setPreview({ url, taskId, minimized: false }), []);
  const expand = useCallback(() => setPreview((p) => (p ? { ...p, minimized: false } : p)), []);
  const minimize = useCallback(() => setPreview((p) => (p ? { ...p, minimized: true } : p)), []);
  const close = useCallback(() => setPreview(null), []);
  const value = useMemo<PreviewApi>(() => ({ preview, open, expand, minimize, close }), [preview, open, expand, minimize, close]);

  return (
    <Ctx.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        <PreviewBrowser url={preview?.url ?? null} minimized={preview?.minimized ?? false} onMinimize={minimize} onClose={close} />
      </View>
    </Ctx.Provider>
  );
}

export function usePreview(): PreviewApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePreview must be used within PreviewProvider');
  return c;
}

/**
 */
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, deleteModel, listModels } from '@/api/client';
import type { Model } from '@/api/types';
import { Icons } from '@/components/Icons';
import { ModelIcon } from '@/components/ModelIcon';
import { Card, EmptyView, GlassNav, IconButton, LoadingView, PrimaryButton } from '@/components/ui';
import { modelLabel } from '@/config';
import { spacing, useTheme, type Theme } from '@/theme';

function ModelRow({ model, onPress, onDelete, divider, t }: { model: Model; onPress: () => void; onDelete: () => void; divider: boolean; t: Theme }) {
  const title = modelLabel(model) || 'Untitled model';
  const hasRemark = !!model.remark?.trim();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: divider ? StyleSheet.hairlineWidth : 0, borderColor: t.line }, pressed && { opacity: 0.55 }]}>
      <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: t.bg4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <ModelIcon model={model.model} size={21} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: '600', color: t.tx }}>{title}</Text>
        {hasRemark && model.model ? (
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: t.tx3, marginTop: 2, fontFamily: 'monospace' }}>{model.model}</Text>
        ) : null}
      </View>
      <IconButton icon="trash" iconSize={17} size={34} color={t.red} sw={1.8} onPress={onDelete} />
      <Icons.chevron size={16} color={t.tx3} sw={1.9} style={{ marginLeft: -6 }} />
    </Pressable>
  );
}

export default function MyModelsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const all = await listModels();
      setModels(all.filter((m) => m.id && m.owner?.type === 'private'));
      setError('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load, please try again');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void load().finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onDelete = useCallback((m: Model) => {
    const name = modelLabel(m) || 'this model';
    Alert.alert('Delete model', `Delete "${name}"? Tasks using this model will need another model.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteModel(m.id!);
            setModels((list) => list.filter((x) => x.id !== m.id));
            setError('');
          } catch (e) {
            Alert.alert('Delete failed', e instanceof ApiError ? e.message : 'Please try again later');
          }
        },
      },
    ]);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {loading ? (
        <LoadingView label="Loading models…" />
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 64, paddingHorizontal: spacing.pad, paddingBottom: insets.bottom + 96 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.tx3} />}
        >
          {models.length === 0 && error ? (
            <EmptyView icon="alert" title="Failed to load" subtitle={`${error}\nPull down to retry`} />
          ) : models.length === 0 ? (
            <EmptyView title="No custom models yet" subtitle={'Link your own LLM API\nto use it when creating tasks'} />
          ) : (
            <>
              {error ? (
                <Text style={{ textAlign: 'center', color: t.tx3, fontSize: 12, marginBottom: 10 }}>Refresh failed: {error}</Text>
              ) : null}
              <Card style={{ paddingHorizontal: 15, paddingVertical: 3 }}>
                {models.map((m, i) => (
                  <ModelRow key={m.id} model={m} divider={i !== 0} onPress={() => router.push({ pathname: '/model-form', params: { id: m.id! } })} onDelete={() => onDelete(m)} t={t} />
                ))}
              </Card>
            </>
          )}
        </ScrollView>
      )}

      <GlassNav title="My models" onBack={() => router.back()} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.pad, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: t.bg }}>
        <PrimaryButton block label="Add model" icon="plus" onPress={() => router.push('/model-form')} />
      </View>
    </View>
  );
}

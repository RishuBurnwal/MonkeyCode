import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, deleteTask, listTasks, stopTask } from '@/api/client';
import type { ProjectTask } from '@/api/types';
import { SwipeableRow } from '@/components/SwipeableRow';
import { TaskCard } from '@/components/TaskCard';
import { BigTitle, EmptyView, GlassTop, LoadingView } from '@/components/ui';
import { taskDisplayName } from '@/utils/format';
import { spacing, useTheme } from '@/theme';

const PAGE_SIZE = 20;

const FILTERS = [
  { k: 'running', label: 'In progress', status: 'pending,processing' },
  { k: 'done', label: 'Finished', status: 'finished,error' },
];
const statusFor = (k: string) => FILTERS.find((f) => f.k === k)?.status ?? '';

export default function TasksScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [fetching, setFetching] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('running');
  const [collapsed, setCollapsed] = useState(false);
  const loadingRef = useRef(false);

  const fetchPage = useCallback(async (pageNum: number, mode: 'first' | 'more' | 'refresh', status: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    if (mode === 'more') setLoadingMore(true);
    else if (mode === 'first') setFetching(true);
    setError('');
    try {
      const list = await listTasks({ page: pageNum, size: PAGE_SIZE, status });
      setTasks((prev) => (mode === 'more' ? [...prev, ...list] : list));
      setHasMore(list.length >= PAGE_SIZE);
      setPage(pageNum);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load');
      if (mode !== 'more') setTasks([]);
    } finally {
      loadingRef.current = false;
      setFetching(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    setTasks([]);
    setHasMore(true);
    fetchPage(1, 'first', statusFor(filter));
  }, [filter, fetchPage]);

  const didMountRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!didMountRef.current) { didMountRef.current = true; return; }
      fetchPage(1, 'refresh', statusFor(filter));
    }, [fetchPage, filter]),
  );

  const onRefresh = useCallback(() => { setRefreshing(true); setHasMore(true); fetchPage(1, 'refresh', statusFor(filter)); }, [fetchPage, filter]);
  const onEndReached = useCallback(() => {
    if (!loadingRef.current && hasMore) fetchPage(page + 1, 'more', statusFor(filter));
  }, [fetchPage, hasMore, page, filter]);

  const removeTask = useCallback((id: string) => setTasks((prev) => prev.filter((x) => x.id !== id)), []);

  const confirmStop = useCallback((task: ProjectTask) => {
    Alert.alert('Stop task', `Stop "${taskDisplayName(task)}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Stop', style: 'destructive', onPress: async () => {
        try { await stopTask(task.id); removeTask(task.id); }
        catch (e) { Alert.alert('Failed to stop', e instanceof ApiError ? e.message : 'Please try again later'); }
      } },
    ]);
  }, [removeTask]);

  const confirmDelete = useCallback((task: ProjectTask) => {
    Alert.alert('Delete task', `Delete "${taskDisplayName(task)}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteTask(task.id); removeTask(task.id); }
        catch (e) { Alert.alert('Delete failed', e instanceof ApiError ? e.message : 'Please try again later'); }
      } },
    ]);
  }, [removeTask]);

  const Header = (
    <View>
      <BigTitle title="AI task" />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: spacing.pad, paddingTop: 12, paddingBottom: 8 }}>
        {FILTERS.map((f) => {
          const on = filter === f.k;
          return (
            <Pressable key={f.k} onPress={() => filter !== f.k && setFilter(f.k)} style={[{ height: 34, paddingHorizontal: 16, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.acGhost : t.bg2 }, !on && t.shCard]}>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: on ? t.ac : t.tx2 }}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const running = item.status === 'pending' || item.status === 'processing';
          const del = { key: 'delete', label: 'Delete', icon: 'trash', color: '#fff', bg: t.red, onPress: () => confirmDelete(item) };
          const actions = running
            ? [{ key: 'stop', label: 'Stop', icon: 'stop', color: '#fff', bg: t.amber, onPress: () => confirmStop(item) }, del]
            : [del];
          return (
            <View style={{ paddingHorizontal: spacing.pad }}>
              <SwipeableRow actions={actions}>
                <TaskCard task={item} onPress={() => router.push(`/task/${item.id}`)} />
              </SwipeableRow>
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.gap }} />}
        ListHeaderComponent={Header}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 116, flexGrow: 1 }}
        scrollIndicatorInsets={{ top: insets.top + 46 }}
        onScroll={(e) => { const y = e.nativeEvent.contentOffset.y; setCollapsed((c) => (c !== y > 26 ? y > 26 : c)); }}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.ac} progressViewOffset={insets.top + 46} />}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          fetching ? (
            <View style={{ paddingTop: 60 }}><LoadingView label="Loading task…" /></View>
          ) : error ? (
            <View style={{ paddingTop: 40 }}><EmptyView title="Failed to load" subtitle={error} icon="alert" /></View>
          ) : (
            <View style={{ paddingTop: 40 }}><EmptyView title={filter === 'running' ? 'No tasks in progress' : 'No finished tasks yet'} subtitle={filter === 'running' ? 'Tap + in the bottom-right corner to start an AI task' : undefined} /></View>
          )
        }
        ListFooterComponent={
          loadingMore ? <View style={{ paddingVertical: 20, alignItems: 'center' }}><ActivityIndicator color={t.ac} /></View>
            : !hasMore && tasks.length > 0 ? <Text style={{ textAlign: 'center', color: t.tx3, fontSize: 11, paddingVertical: 18 }}>No more items</Text>
            : null
        }
      />
      <GlassTop title="Task" collapsed={collapsed} />
    </View>
  );
}

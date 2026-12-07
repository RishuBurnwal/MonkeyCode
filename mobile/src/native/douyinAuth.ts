import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';

type DouyinAuthResult = {
  code: string;
  grantedPermissions?: string;
  state?: string;
};

type DouyinAuthNativeModule = {
  authorize: (clientKey: string) => Promise<DouyinAuthResult>;
};

const NativeDouyinAuth = NativeModules.DouyinAuth as DouyinAuthNativeModule | undefined;

export function getDouyinClientKey(): string {
  const extra = Constants.expoConfig?.extra as { douyinClientKey?: string } | undefined;
  return (process.env.EXPO_PUBLIC_DOUYIN_CLIENT_KEY || extra?.douyinClientKey || '').trim();
}

export async function authorizeDouyin(): Promise<DouyinAuthResult> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
    throw new Error('Douyin sign-in is not supported on this platform');
  }
  if (!NativeDouyinAuth?.authorize) {
    throw new Error('This build does not support Douyin sign-in. Please install the latest version');
  }
  const clientKey = getDouyinClientKey();
  if (!clientKey) {
    throw new Error('The Douyin ClientKey configuration is missing');
  }
  const result = await NativeDouyinAuth.authorize(clientKey);
  if (!result?.code) {
    throw new Error('No Douyin authorization code received');
  }
  return result;
}

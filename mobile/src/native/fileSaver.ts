import { NativeModules, Platform } from 'react-native';

type FileSaverNativeModule = {
  saveFile(sourceUri: string, suggestedName: string, mimeType: string): Promise<string | null>;
};

const NativeFileSaver = NativeModules.FileSaver as FileSaverNativeModule | undefined;

export function isNativeFileSaverAvailable(): boolean {
  return Platform.OS === 'android' && typeof NativeFileSaver?.saveFile === 'function';
}

export async function saveFileToDevice(
  sourceUri: string,
  suggestedName: string,
  mimeType: string,
): Promise<string | null> {
  if (!isNativeFileSaverAvailable()) throw new Error('The system save feature is unavailable');
  return NativeFileSaver!.saveFile(sourceUri, suggestedName, mimeType);
}

/**
 *   1) POST /api/v1/uploader/presign { filename } -> { access_url, upload_url }
 */
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { request } from './client';

export const MAX_ATTACHMENTS = 3;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_ZIP_BYTES = 10 * 1024 * 1024;
export const MAX_WORKSPACE_FILE_BYTES = 10 * 1024 * 1024;

export interface PickedImage {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  width?: number;
}

export interface UploadedAttachment {
  url: string;
  filename: string;
}

export interface PickedFile {
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
}

let pendingZipPick: Promise<PickedFile | null> | null = null;
let pendingWorkspaceFilePick: Promise<PickedFile | null> | null = null;

const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

function fileNameFor(asset: ImagePicker.ImagePickerAsset, index: number): string {
  if (asset.fileName) return asset.fileName;
  const fromUri = asset.uri.split('/').pop()?.split('?')[0];
  if (fromUri && /\.[a-z0-9]+$/i.test(fromUri)) return fromUri;
  const ext = EXT_BY_MIME[asset.mimeType ?? ''] ?? 'jpg';
  return `image-${index}.${ext}`;
}

export async function pickImages(limit: number): Promise<PickedImage[]> {
  const n = Math.max(1, Math.min(limit, MAX_ATTACHMENTS));
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: n,
    quality: 0.7,
    exif: false,
  });
  if (res.canceled || !res.assets?.length) return [];
  return res.assets.slice(0, n).map((a, i) => ({
    uri: a.uri,
    name: fileNameFor(a, i),
    mimeType: a.mimeType ?? 'image/jpeg',
    size: a.fileSize,
    width: a.width,
  }));
}

export function pickZipFile(): Promise<PickedFile | null> {
  if (pendingZipPick) return pendingZipPick;

  pendingZipPick = (async () => {
    let res;
    try {
      res = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'],
        multiple: false,
        copyToCacheDirectory: true,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/document picking in progress/i.test(message)) {
        throw new Error('The file picker is in an unexpected state. Reopen the app and try again');
      }
      throw error;
    }
    if (res.canceled || !res.assets?.length) return null;

    const asset = res.assets[0];
    const name = asset.name || asset.uri.split('/').pop()?.split('?')[0] || 'project.zip';
    if (!name.toLowerCase().endsWith('.zip')) throw new Error('Select a .zip file');

    const size = typeof asset.size === 'number' && asset.size > 0 ? asset.size : await fileSizeOf(asset.uri);
    if (size <= 0) throw new Error('Cannot read the zip file size, please select it again');
    if (size > MAX_ZIP_BYTES) throw new Error('The zip file cannot exceed 10MB');

    return {
      uri: asset.uri,
      name,
      mimeType: asset.mimeType ?? 'application/zip',
      size,
    };
  })().finally(() => {
    pendingZipPick = null;
  });

  return pendingZipPick;
}

function pickedFileName(name: string | undefined, uri: string): string {
  const candidate = (name || uri.split('/').pop()?.split('?')[0] || 'upload').replace(/\\/g, '/').split('/').pop()?.trim() ?? '';
  const cleaned = candidate.replace(/[\u0000-\u001f\u007f]/g, '');
  return !cleaned || cleaned === '.' || cleaned === '..' ? 'upload' : cleaned;
}

export function pickWorkspaceFile(): Promise<PickedFile | null> {
  if (pendingWorkspaceFilePick) return pendingWorkspaceFilePick;

  pendingWorkspaceFilePick = (async () => {
    let res;
    try {
      res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        multiple: false,
        copyToCacheDirectory: true,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/document picking in progress/i.test(message)) {
        throw new Error('The file picker is in an unexpected state. Reopen the app and try again');
      }
      throw error;
    }
    if (res.canceled || !res.assets?.length) return null;

    const asset = res.assets[0];
    let size = typeof asset.size === 'number' && asset.size >= 0 ? asset.size : undefined;
    if (size === undefined) {
      try {
        const info = await FileSystem.getInfoAsync(asset.uri);
        if (info.exists && typeof (info as { size?: number }).size === 'number') size = (info as { size: number }).size;
      } catch { /* Errors are reported below. */ }
    }
    if (size === undefined || size < 0) throw new Error('Cannot read the file size, please select it again');
    if (size > MAX_WORKSPACE_FILE_BYTES) throw new Error('A single file cannot exceed 10MB');

    return {
      uri: asset.uri,
      name: pickedFileName(asset.name, asset.uri),
      mimeType: asset.mimeType ?? 'application/octet-stream',
      size,
    };
  })().finally(() => {
    pendingWorkspaceFilePick = null;
  });

  return pendingWorkspaceFilePick;
}

async function fileSizeOf(uri: string): Promise<number> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists && typeof (info as { size?: number }).size === 'number' ? (info as { size: number }).size : 0;
  } catch {
    return 0;
  }
}

async function compressUnderLimit(img: PickedImage): Promise<string> {
  const ow = typeof img.width === 'number' ? img.width : 0;
  const steps: { w: number; c: number }[] = [
    { w: 2048, c: 0.7 },
    { w: 1600, c: 0.7 },
    { w: 1280, c: 0.6 },
    { w: 1024, c: 0.55 },
    { w: 800, c: 0.45 },
  ];
  let best: { uri: string; size: number } | null = null;
  for (const s of steps) {
    const res = await ImageManipulator.manipulateAsync(
      img.uri,
      ow && ow <= s.w ? [] : [{ resize: { width: s.w } }],
      { compress: s.c, format: ImageManipulator.SaveFormat.JPEG },
    );
    const size = await fileSizeOf(res.uri);
    if (size > 0 && size <= MAX_IMAGE_BYTES) return res.uri;
    if (!best || (size > 0 && size < best.size)) best = { uri: res.uri, size };
  }
  return best?.uri ?? img.uri;
}

async function ensureUnderLimit(img: PickedImage): Promise<{ uri: string; name: string }> {
  if (typeof img.size === 'number' && img.size > 0 && img.size <= MAX_IMAGE_BYTES) {
    return { uri: img.uri, name: img.name };
  }
  const uri = await compressUnderLimit(img);
  const base = img.name.replace(/\.[^.]+$/, '') || 'image';
  return { uri, name: `${base}.jpg` };
}

function readLocalArrayBuffer(uri: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      if (xhr.response instanceof ArrayBuffer) resolve(xhr.response);
      else reject(new Error('Failed to read the local file'));
    };
    xhr.onerror = () => reject(new Error('Failed to read the local file'));
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
}

export async function uploadFileWithPresignedUrl(file: PickedFile): Promise<UploadedAttachment> {
  let resp;
  try {
    resp = await request<{ access_url?: string; upload_url?: string }>(
      '/api/v1/uploader/presign',
      { method: 'POST', body: { filename: file.name } },
    );
  } catch (e) {
    throw new Error(`Failed to get the upload URL (${e instanceof Error ? e.message : 'unknown'})`);
  }
  const uploadUrl = resp.data?.upload_url;
  const accessUrl = resp.data?.access_url;
  if (!uploadUrl || !accessUrl) throw new Error('Failed to get the upload URL: the response has no URL');

  let status: number;
  let responseBody = '';
  if (Platform.OS === 'android') {
    const put = await FileSystem.uploadAsync(uploadUrl, file.uri, {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    });
    status = put.status;
    responseBody = put.body ?? '';
  } else {
    const body = await readLocalArrayBuffer(file.uri);
    const put = await fetch(uploadUrl, { method: 'PUT', body, credentials: 'omit' });
    status = put.status;
    if (!put.ok) responseBody = await put.text().catch(() => '');
  }
  if (status < 200 || status >= 300) {
    const code = responseBody.match(/<Code>([^<]*)<\/Code>/)?.[1] ?? '';
    const message = responseBody.match(/<Message>([^<]*)<\/Message>/)?.[1] ?? '';
    throw new Error(`Upload failed (${status}${code ? ` ${code}` : ''}${message ? `: ${message}` : ''})`);
  }
  return { url: accessUrl, filename: file.name };
}

export interface WorkspaceUploadOptions {
  signal?: AbortSignal;
  onProgress?: (loaded: number, total: number | null) => void;
}

export async function uploadWorkspaceFile(vmId: string, path: string, file: PickedFile, options: WorkspaceUploadOptions = {}): Promise<void> {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || 'application/octet-stream',
  } as unknown as Blob);
  await request('/api/v1/users/files/upload', {
    method: 'POST',
    query: { id: vmId, path },
    formData,
    signal: options.signal,
    onUploadProgress: options.onProgress,
  });
}

export async function uploadImage(img: PickedImage): Promise<UploadedAttachment> {
  const { uri, name } = await ensureUnderLimit(img);
  return uploadFileWithPresignedUrl({ uri, name, mimeType: 'image/jpeg' });
}

async function downloadToCache(url: string): Promise<string> {
  const last = url.split('/').pop()?.split('?')[0] || 'image';
  const safe = last.replace(/[^\w.\-]/g, '_');
  const name = /\.[a-z0-9]+$/i.test(safe) ? safe : `${safe}.jpg`;
  const target = `${FileSystem.cacheDirectory ?? ''}save-${name}`;
  const dl = await FileSystem.downloadAsync(url, target);
  if (dl.status < 200 || dl.status >= 300) throw new Error(`Download failed (${dl.status})`);
  return dl.uri;
}

export async function saveImageToAlbum(url: string): Promise<void> {
  if (!url) throw new Error('The image URL is empty');
  let granted: boolean;
  try {
    const perm = await MediaLibrary.requestPermissionsAsync(true);
    granted = !!perm.granted;
  } catch {
    throw new Error('Saving to the photo library requires rebuilding the app');
  }
  if (!granted) throw new Error('Photo library permission was not granted. Allow photo access in the system settings');
  const localUri = await downloadToCache(url);
  await MediaLibrary.saveToLibraryAsync(localUri);
}

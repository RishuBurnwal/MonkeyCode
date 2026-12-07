/**
 *
 */
import { sha256 as nobleSha256 } from '@noble/hashes/sha256';

type HashFn = (input: Uint8Array) => Uint8Array;

let nativeHash: HashFn | null = null;
try {
  const qc = require('react-native-quick-crypto');
  const createHash = qc?.createHash ?? qc?.default?.createHash;
  if (typeof createHash === 'function') {
    const fn: HashFn = (input) => {
      const h = createHash('sha256');
      h.update(input);
      const out = h.digest();
      return out instanceof Uint8Array ? out : new Uint8Array(out);
    };
    fn(new Uint8Array([0x61]));
    nativeHash = fn;
  }
} catch {
  nativeHash = null;
}

export const NATIVE_SHA256 = !!nativeHash;

export const sha256Bytes: HashFn = nativeHash ?? ((input) => nobleSha256(input));

/**
 *
 *  1. POST /api/v1/public/captcha/challenge  -> { challenge:{c,s,d}, token }
 *  3. POST /api/v1/public/captcha/redeem  { token, solutions } -> { success, token }
 *
 */
import { utf8ToBytes } from '@noble/hashes/utils';
import { authHeaders } from './client';
import { sha256Bytes } from './sha256fast';

interface ChallengeResp {
  challenge: { c: number; s: number; d: number };
  token: string;
  expires?: number;
}

interface RedeemResp {
  success: boolean;
  token?: string;
  message?: string;
  expires?: number;
}

function fnv1a32(seed: string): number {
  let hash = 0x811c9dc5; // 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i) & 0xff;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function prng(seed: string, length: number): string {
  let state = fnv1a32(seed);
  let result = '';
  while (result.length < length) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    result += state.toString(16).padStart(8, '0');
  }
  return result.slice(0, length);
}

const MAX_NONCE = 5_000_000;

/**
 */
function solveOne(salt: string, target: string): number {
  const saltBytes = utf8ToBytes(salt);
  const sLen = saltBytes.length;
  const d = target.length;
  const targetNibbles = new Uint8Array(d);
  for (let k = 0; k < d; k++) targetNibbles[k] = parseInt(target[k], 16);

  const buf = new Uint8Array(sLen + 8);
  buf.set(saltBytes, 0);

  for (let nonce = 0; nonce < MAX_NONCE; nonce++) {
    const ns = '' + nonce;
    const nLen = ns.length;
    for (let j = 0; j < nLen; j++) buf[sLen + j] = ns.charCodeAt(j);
    const digest = sha256Bytes(buf.subarray(0, sLen + nLen));

    let ok = true;
    for (let k = 0; k < d; k++) {
      const byte = digest[k >> 1];
      const nib = (k & 1) === 0 ? byte >> 4 : byte & 0x0f;
      if (nib !== targetNibbles[k]) { ok = false; break; }
    }
    if (ok) return nonce;
  }
  throw new Error('Captcha computation timed out');
}

export function solveChallenges(challenge: ChallengeResp): number[] {
  const { c, s, d } = challenge.challenge;
  const { token } = challenge;
  const solutions: number[] = new Array(c);
  for (let i = 0; i < c; i++) {
    const idx = i + 1;
    const salt = prng(token + idx, s);
    const target = prng(token + idx + 'd', d);
    solutions[i] = solveOne(salt, target);
  }
  return solutions;
}

/**
 */
export async function obtainCaptchaToken(baseUrl: string): Promise<string> {
  const jsonHeaders = { 'Content-Type': 'application/json', ...authHeaders() };
  const challengeRes = await fetch(`${baseUrl}/api/v1/public/captcha/challenge`, {
    method: 'POST',
    headers: jsonHeaders,
  });
  if (!challengeRes.ok) {
    throw new Error(`Failed to get the captcha (${challengeRes.status})`);
  }
  const challenge = (await challengeRes.json()) as ChallengeResp;
  if (!challenge?.token || !challenge?.challenge) {
    throw new Error('Unexpected captcha response format');
  }

  const solutions = solveChallenges(challenge);

  const redeemRes = await fetch(`${baseUrl}/api/v1/public/captcha/redeem`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ token: challenge.token, solutions }),
  });
  const redeem = (await redeemRes.json()) as RedeemResp;
  if (!redeem?.success || !redeem.token) {
    throw new Error(redeem?.message || 'Captcha verification failed');
  }
  return redeem.token;
}

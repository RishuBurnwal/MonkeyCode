import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { obtainCaptchaToken } from '@/api/captcha';
import {
  completeBaizhiOAuthPhoneLogin as apiCompleteBaizhiOAuthPhoneLogin,
  loginBaizhiAlipayApp as apiLoginBaizhiAlipayApp,
  loginBaizhiDouyinApp as apiLoginBaizhiDouyinApp,
  loginBaizhiPhone as apiLoginBaizhiPhone,
  prepareBaizhiAlipayAppLogin as apiPrepareBaizhiAlipayAppLogin,
  sendBaizhiPhoneCodeForToken as apiSendBaizhiPhoneCode,
  type BaizhiAlipayAppAuth,
  type BaizhiAlipayAppLoginResult,
} from '@/api/baizhi';
import {
  appleLogin as apiAppleLogin,
  deleteAccount as apiDeleteAccount,
  DEFAULT_BASE_URL,
  getUserStatus,
  login as apiLogin,
  logout as apiLogout,
  setBaseUrl,
  setBasicAuth,
  setUnauthorizedHandler,
} from '@/api/client';
import type { UserStatus } from '@/api/types';

const STORAGE_BASE_URL = 'mc.baseUrl';
const STORAGE_EMAIL = 'mc.email';
const STORAGE_PASSWORD = 'mc.pw';
const STORAGE_BAIZHI_PHONE = 'mc.baizhiPhone';
const STORAGE_BASIC_AUTH = 'mc.basicAuth';
const STORAGE_LOGGED_IN = 'mc.loggedIn';
const STORAGE_APPLE_LOGIN = 'mc.appleLogin';

interface AuthState {
  ready: boolean;
  authenticated: boolean;
  appleSession: boolean;
  user: UserStatus | null;
  baseUrl: string;
  basicAuth: string;
  savedEmail: string;
  savedPassword: string;
  savedPhone: string;
  refreshUser: () => Promise<UserStatus>;
  login: (email: string, password: string, targetBaseUrl?: string) => Promise<void>;
  loginWithApple: (params: { identity_token: string; authorization_code?: string; full_name?: string }) => Promise<void>;
  prepareAlipayAppBaizhiLogin: () => Promise<BaizhiAlipayAppAuth>;
  startAlipayAppBaizhiLogin: (code: string, requestId: string) => Promise<BaizhiAlipayAppLoginResult>;
  startDouyinAppBaizhiLogin: (code: string) => Promise<void>;
  sendBaizhiPhoneCode: (phone: string, oauthToken?: string) => Promise<void>;
  completeBaizhiOAuthPhoneLogin: (token: string, phone: string, code: string) => Promise<void>;
  startBaizhiPhoneLogin: (phone: string, code: string) => Promise<void>;
  finishBaizhiOAuthLogin: (targetBaseUrl?: string, phoneToSave?: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateBaseUrl: (url: string) => Promise<void>;
  updateBasicAuth: (v: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hasUserIdentity(u: UserStatus | null | undefined): u is UserStatus {
  return !!u && !!(u.id || u.email || u.username);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [appleSession, setAppleSession] = useState(false);
  const [user, setUser] = useState<UserStatus | null>(null);
  const [baseUrl, setBaseUrlState] = useState(DEFAULT_BASE_URL);
  const [basicAuth, setBasicAuthState] = useState('');
  const [savedEmail, setSavedEmail] = useState('');
  const [savedPassword, setSavedPassword] = useState('');
  const [savedPhone, setSavedPhone] = useState('');

  const doLogout = useCallback(async () => {
    setAuthenticated(false);
    setUser(null);
    setAppleSession(false);
    await AsyncStorage.setItem(STORAGE_LOGGED_IN, '0');
    await apiLogout();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      AsyncStorage.setItem(STORAGE_LOGGED_IN, '0').catch(() => undefined);
      setAuthenticated(false);
      setUser(null);
      setAppleSession(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [storedBase, storedBasic, storedEmail, storedPassword, storedPhone, loggedIn, storedApple] = await Promise.all([
          AsyncStorage.getItem(STORAGE_BASE_URL),
          AsyncStorage.getItem(STORAGE_BASIC_AUTH),
          AsyncStorage.getItem(STORAGE_EMAIL),
          AsyncStorage.getItem(STORAGE_PASSWORD),
          AsyncStorage.getItem(STORAGE_BAIZHI_PHONE),
          AsyncStorage.getItem(STORAGE_LOGGED_IN),
          AsyncStorage.getItem(STORAGE_APPLE_LOGIN),
        ]);
        const url = storedBase || DEFAULT_BASE_URL;
        setBaseUrl(url);
        setBaseUrlState(url);
        setBasicAuth(storedBasic || '');
        setBasicAuthState(storedBasic || '');
        if (storedEmail) setSavedEmail(storedEmail);
        if (storedPassword) setSavedPassword(storedPassword);
        if (storedPhone) setSavedPhone(storedPhone);

        if (loggedIn === '1') {
          try {
            const u = await getUserStatus();
            if (hasUserIdentity(u)) {
              setUser(u);
              setAppleSession(storedApple === '1');
              setAuthenticated(true);
            }
          } catch {
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const refreshUser = useCallback(async () => {
    const u = await getUserStatus();
    if (hasUserIdentity(u)) {
      setUser(u);
      setAuthenticated(true);
    }
    return u;
  }, []);

  const login = useCallback(
    async (email: string, password: string, targetBaseUrl?: string) => {
      const cleanEmail = email.trim();
      const captchaToken = await obtainCaptchaToken(targetBaseUrl || baseUrl);
      await apiLogin(cleanEmail, password, captchaToken);
      let u: UserStatus = {};
      try {
        u = await getUserStatus();
      } catch {
      }
      await AsyncStorage.multiSet([
        [STORAGE_LOGGED_IN, '1'],
        [STORAGE_APPLE_LOGIN, '0'],
        [STORAGE_EMAIL, cleanEmail],
        [STORAGE_PASSWORD, password],
      ]);
      setSavedEmail(cleanEmail);
      setSavedPassword(password);
      setUser(u);
      setAppleSession(false);
      setAuthenticated(true);
    },
    [baseUrl],
  );

  const loginWithApple = useCallback(
    async (params: { identity_token: string; authorization_code?: string; full_name?: string }) => {
      const resp = await apiAppleLogin(params);
      await AsyncStorage.multiSet([
        [STORAGE_LOGGED_IN, '1'],
        [STORAGE_APPLE_LOGIN, '1'],
      ]);
      setUser(resp.data ?? {});
      setAppleSession(true);
      setAuthenticated(true);
    },
    [],
  );

  const startDouyinAppBaizhiLogin = useCallback(async (code: string) => {
    await apiLoginBaizhiDouyinApp(code.trim());
  }, []);

  const prepareAlipayAppBaizhiLogin = useCallback(async () => {
    return apiPrepareBaizhiAlipayAppLogin();
  }, []);

  const startAlipayAppBaizhiLogin = useCallback(async (code: string, requestId: string) => {
    return apiLoginBaizhiAlipayApp(code.trim(), requestId.trim());
  }, []);

  const sendBaizhiPhoneCode = useCallback(async (phone: string, oauthToken?: string) => {
    await apiSendBaizhiPhoneCode(phone.trim(), oauthToken?.trim());
  }, []);

  const completeBaizhiOAuthPhoneLogin = useCallback(async (token: string, phone: string, code: string) => {
    await apiCompleteBaizhiOAuthPhoneLogin(token.trim(), phone.trim(), code.trim());
  }, []);

  const startBaizhiPhoneLogin = useCallback(
    async (phone: string, code: string) => {
      const cleanPhone = phone.trim();
      await apiLoginBaizhiPhone(cleanPhone, code.trim());
    },
    [],
  );

  const finishBaizhiOAuthLogin = useCallback(
    async (_targetBaseUrl?: string, phoneToSave?: string) => {
      let u: UserStatus | null = null;
      let lastError: unknown;
      for (let i = 0; i < 4; i += 1) {
        try {
          const status = await getUserStatus();
          if (hasUserIdentity(status)) {
            u = status;
            break;
          }
        } catch (e) {
          lastError = e;
        }
        await sleep(250 + i * 250);
      }
      if (!u) {
        if (lastError) throw lastError;
        throw new Error('Sign-in was not completed');
      }
      const pairs: [string, string][] = [
        [STORAGE_LOGGED_IN, '1'],
        [STORAGE_APPLE_LOGIN, '0'],
      ];
      if (phoneToSave) pairs.push([STORAGE_BAIZHI_PHONE, phoneToSave]);
      await AsyncStorage.multiSet(pairs);
      if (phoneToSave) setSavedPhone(phoneToSave);
      setUser(u);
      setAppleSession(false);
      setAuthenticated(true);
    },
    [],
  );

  const deleteAccount = useCallback(async () => {
    await apiDeleteAccount();
    try {
      setSavedEmail('');
      setSavedPassword('');
      await AsyncStorage.multiSet([
        [STORAGE_EMAIL, ''],
        [STORAGE_PASSWORD, ''],
      ]);
      await doLogout();
    } catch {
      setAuthenticated(false);
      setUser(null);
    }
  }, [doLogout]);

  const updateBaseUrl = useCallback(async (url: string) => {
    const clean = url.replace(/\/+$/, '');
    setBaseUrl(clean);
    setBaseUrlState(clean);
    await AsyncStorage.setItem(STORAGE_BASE_URL, clean);
  }, []);

  const updateBasicAuth = useCallback(async (v: string) => {
    const clean = (v || '').trim();
    setBasicAuth(clean);
    setBasicAuthState(clean);
    await AsyncStorage.setItem(STORAGE_BASIC_AUTH, clean);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      authenticated,
      appleSession,
      user,
      baseUrl,
      basicAuth,
      savedEmail,
      savedPassword,
      savedPhone,
      refreshUser,
      login,
      loginWithApple,
      prepareAlipayAppBaizhiLogin,
      startAlipayAppBaizhiLogin,
      startDouyinAppBaizhiLogin,
      sendBaizhiPhoneCode,
      completeBaizhiOAuthPhoneLogin,
      startBaizhiPhoneLogin,
      finishBaizhiOAuthLogin,
      logout: doLogout,
      deleteAccount,
      updateBaseUrl,
      updateBasicAuth,
    }),
    [ready, authenticated, appleSession, user, baseUrl, basicAuth, savedEmail, savedPassword, savedPhone, refreshUser, login, loginWithApple, prepareAlipayAppBaizhiLogin, startAlipayAppBaizhiLogin, startDouyinAppBaizhiLogin, sendBaizhiPhoneCode, completeBaizhiOAuthPhoneLogin, startBaizhiPhoneLogin, finishBaizhiOAuthLogin, doLogout, deleteAccount, updateBaseUrl, updateBasicAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

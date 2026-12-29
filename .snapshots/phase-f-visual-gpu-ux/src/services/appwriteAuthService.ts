import { AppwriteException, ID, OAuthProvider } from 'appwrite';
import {
  appwriteAccount,
  getAppwriteConfigStatus,
  getValidatedAuthRedirectUrl,
  isRunningInEmbeddedIframe,
  type AppwriteAuthUser,
} from '../lib/appwriteClient';
import type {
  AppwriteIdentityInfo,
  AppwriteSessionInfo,
} from '../types/creatorflow';

export interface AccountClientLike {
  get(): Promise<AppwriteAuthUser>;
  create(params: {
    userId: string;
    email: string;
    password: string;
    name?: string;
  }): Promise<AppwriteAuthUser>;
  createEmailPasswordSession(params: {
    email: string;
    password: string;
  }): Promise<unknown>;
  deleteSession(params: { sessionId: string }): Promise<unknown>;
  createOAuth2Session(params: {
    provider: OAuthProvider;
    success?: string;
    failure?: string;
  }): void | string | Promise<unknown>;
  // Phase 12 optional Appwrite Account capabilities (backward-compatible with existing test mocks)
  updateName?(params: { name: string }): Promise<AppwriteAuthUser>;
  updatePassword?(params: {
    password: string;
    oldPassword?: string;
  }): Promise<AppwriteAuthUser>;
  createRecovery?(params: { email: string; url: string }): Promise<unknown>;
  updateRecovery?(params: {
    userId: string;
    secret: string;
    password: string;
  }): Promise<unknown>;
  createEmailVerification?(params: { url: string }): Promise<unknown>;
  updateEmailVerification?(params: {
    userId: string;
    secret: string;
  }): Promise<unknown>;
  listSessions?(): Promise<{
    total?: number;
    sessions?: Array<{
      $id: string;
      $createdAt?: string;
      expire?: string;
      current?: boolean;
      provider?: string;
      osName?: string;
      osVersion?: string;
      clientName?: string;
      clientType?: string;
      deviceName?: string;
      countryName?: string;
    }>;
  }>;
  deleteSessions?(): Promise<unknown>;
  listIdentities?(): Promise<{
    total?: number;
    identities?: Array<{
      $id: string;
      provider?: string;
      providerEmail?: string;
      $createdAt?: string;
    }>;
  }>;
  updateStatus?(): Promise<AppwriteAuthUser>;
  createJWT?(): Promise<{ jwt: string }>;
}

export function isSessionExpiredError(error: unknown): boolean {
  if (error instanceof AppwriteException && error.code === 401) {
    return true;
  }
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (code === 401) return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes('session has expired') ||
      msg.includes('unauthorized') ||
      msg.includes('missing scopes') ||
      msg.includes('user (role: guests)')
    );
  }
  return false;
}

export function mapAppwriteAuthError(error: unknown): string {
  if (error instanceof AppwriteException) {
    if (error.code === 401) {
      return 'Invalid email or password, incorrect current password, or your session has expired. Please sign in again.';
    }
    if (error.code === 409) {
      return 'An account with this email address already exists.';
    }
    if (error.code === 429) {
      return 'Too many authentication attempts. Please wait a moment and try again.';
    }
    if (error.code === 400 && error.message.toLowerCase().includes('password')) {
      return 'Password must be between 8 and 256 characters.';
    }
    if (
      error.code === 500 ||
      error.message.toLowerCase().includes('smtp') ||
      error.message.toLowerCase().includes('mail')
    ) {
      return 'Email delivery failed on Appwrite Cloud. Ensure an SMTP provider or Appwrite Messaging email provider is configured in your Appwrite Console.';
    }
    return error.message || 'Appwrite authentication request failed.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected authentication error occurred.';
}

export async function restoreAuthSession(
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser | null> {
  if (!account) return null;
  try {
    const user = await account.get();
    return user && user.$id ? user : null;
  } catch {
    return null;
  }
}

export async function requireAuthenticatedUser(
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser> {
  if (!account) {
    throw new Error(getAppwriteConfigStatus().diagnosticMessage);
  }
  try {
    const user = await account.get();
    if (!user || !user.$id) {
      throw new Error('Authentication required.');
    }
    return user;
  } catch (err) {
    if (isSessionExpiredError(err)) {
      throw new Error('Authentication required: please sign in to access cloud workspace data.');
    }
    throw err instanceof Error ? err : new Error('Authentication required.');
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser> {
  if (!account) {
    throw new Error(getAppwriteConfigStatus().diagnosticMessage);
  }
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both an email address and password.');
  }

  try {
    await account.createEmailPasswordSession({ email: trimmedEmail, password });
    return await account.get();
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name?: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser> {
  if (!account) {
    throw new Error(getAppwriteConfigStatus().diagnosticMessage);
  }
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both an email address and password.');
  }
  if (password.length < 8 || password.length > 256) {
    throw new Error('Password must be between 8 and 256 characters for Appwrite Auth.');
  }

  const derivedName = (name ?? '').trim() || trimmedEmail.split('@')[0] || 'Creator';

  try {
    await account.create({
      userId: ID.unique(),
      email: trimmedEmail,
      password,
      name: derivedName,
    });
    await account.createEmailPasswordSession({
      email: trimmedEmail,
      password,
    });
    return await account.get();
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function signOutCurrentSession(
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account) return;
  try {
    await account.deleteSession({ sessionId: 'current' });
  } catch (err) {
    if (isSessionExpiredError(err)) {
      return;
    }
    throw new Error(mapAppwriteAuthError(err));
  }
}

export function startGoogleOAuthFlow(
  account: AccountClientLike | null = appwriteAccount
): void {
  const status = getAppwriteConfigStatus();
  if (!account || !status.isConfigured) {
    throw new Error(status.diagnosticMessage);
  }

  if (isRunningInEmbeddedIframe()) {
    throw new Error(
      'Google OAuth redirect cannot run inside an embedded preview iframe due to browser storage partitioning and X-Frame-Options policies. Use Email/Password sign-in here, or open the standalone app URL in a top-level browser tab.'
    );
  }

  const { url: redirectUrl } = getValidatedAuthRedirectUrl();
  if (!redirectUrl) {
    throw new Error(
      'Unable to determine a valid HTTPS or localhost redirect URL for Appwrite OAuth callbacks.'
    );
  }

  try {
    account.createOAuth2Session({
      provider: OAuthProvider.Google,
      success: redirectUrl,
      failure: `${redirectUrl}${redirectUrl.includes('?') ? '&' : '?'}auth_error=oauth_failed`,
    });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

// ---------------- Phase 12: Account Profile, Recovery, Verification & Session Security ----------------

export async function updateAppwriteProfileName(
  name: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser> {
  if (!account || typeof account.updateName !== 'function') {
    throw new Error('Appwrite account name update is unavailable in this environment.');
  }
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 128) {
    throw new Error('Display name must be between 1 and 128 characters.');
  }
  try {
    return await account.updateName({ name: trimmed });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function changeAppwritePassword(
  newPassword: string,
  oldPassword: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteAuthUser> {
  if (!account || typeof account.updatePassword !== 'function') {
    throw new Error('Appwrite password update is unavailable in this environment.');
  }
  if (!oldPassword) {
    throw new Error('Please enter your current password to verify this change.');
  }
  if (newPassword.length < 8 || newPassword.length > 256) {
    throw new Error('New password must be between 8 and 256 characters.');
  }
  if (newPassword === oldPassword) {
    throw new Error('New password must be different from your current password.');
  }
  try {
    return await account.updatePassword({
      password: newPassword,
      oldPassword,
    });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function requestPasswordRecovery(
  email: string,
  account: AccountClientLike | null = appwriteAccount,
  overrideRedirectUrl?: string
): Promise<{ redirectUrl: string }> {
  if (!account || typeof account.createRecovery !== 'function') {
    throw new Error('Appwrite password recovery is unavailable in this environment.');
  }
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    throw new Error('Please enter a valid account email address.');
  }

  const baseUrl = overrideRedirectUrl || getValidatedAuthRedirectUrl().url;
  if (!baseUrl) {
    throw new Error(
      'Unable to build a valid HTTPS or localhost recovery callback URL. Configure VITE_AUTH_REDIRECT_URL or open the app over HTTPS.'
    );
  }
  const callbackUrl = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}auth_action=recovery`;

  try {
    await account.createRecovery({
      email: trimmedEmail,
      url: callbackUrl,
    });
    return { redirectUrl: callbackUrl };
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function completePasswordRecovery(
  userId: string,
  secret: string,
  newPassword: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account || typeof account.updateRecovery !== 'function') {
    throw new Error('Appwrite password recovery completion is unavailable.');
  }
  if (!userId.trim() || !secret.trim()) {
    throw new Error('Recovery link is missing required verification parameters.');
  }
  if (newPassword.length < 8 || newPassword.length > 256) {
    throw new Error('New password must be between 8 and 256 characters.');
  }
  try {
    await account.updateRecovery({
      userId: userId.trim(),
      secret: secret.trim(),
      password: newPassword,
    });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function requestEmailVerification(
  account: AccountClientLike | null = appwriteAccount,
  overrideRedirectUrl?: string
): Promise<{ redirectUrl: string }> {
  if (!account || typeof account.createEmailVerification !== 'function') {
    throw new Error('Appwrite email verification is unavailable in this environment.');
  }
  const baseUrl = overrideRedirectUrl || getValidatedAuthRedirectUrl().url;
  if (!baseUrl) {
    throw new Error(
      'Unable to build a valid HTTPS or localhost email verification callback URL.'
    );
  }
  const callbackUrl = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}auth_action=verify`;
  try {
    await account.createEmailVerification({ url: callbackUrl });
    return { redirectUrl: callbackUrl };
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function completeEmailVerification(
  userId: string,
  secret: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account || typeof account.updateEmailVerification !== 'function') {
    throw new Error('Appwrite email verification completion is unavailable.');
  }
  if (!userId.trim() || !secret.trim()) {
    throw new Error('Verification link is missing required parameters.');
  }
  try {
    await account.updateEmailVerification({
      userId: userId.trim(),
      secret: secret.trim(),
    });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function listActiveSessions(
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteSessionInfo[]> {
  if (!account || typeof account.listSessions !== 'function') {
    return [];
  }
  try {
    const res = await account.listSessions();
    const rawSessions = Array.isArray(res?.sessions) ? res.sessions : [];
    // Never include secrets, access tokens, or refresh tokens in returned objects
    return rawSessions.map((s) => ({
      id: String(s.$id || ''),
      current: Boolean(s.current),
      provider: String(s.provider || 'email'),
      osName: String(s.osName || 'Unknown OS'),
      osVersion: String(s.osVersion || ''),
      clientName: String(s.clientName || 'Web Client'),
      clientType: String(s.clientType || 'browser'),
      deviceName: String(s.deviceName || 'Desktop / Mobile Device'),
      countryName: String(s.countryName || 'Unknown Region'),
      createdAt: String(s.$createdAt || ''),
      expiresAt: String(s.expire || ''),
    }));
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function terminateSessionById(
  sessionId: string,
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account) {
    throw new Error(getAppwriteConfigStatus().diagnosticMessage);
  }
  if (!sessionId.trim()) {
    throw new Error('A valid session reference is required.');
  }
  try {
    await account.deleteSession({ sessionId: sessionId.trim() });
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function terminateAllSessions(
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account) {
    throw new Error(getAppwriteConfigStatus().diagnosticMessage);
  }
  try {
    if (typeof account.deleteSessions === 'function') {
      await account.deleteSessions();
    } else {
      await account.deleteSession({ sessionId: 'current' });
    }
  } catch (err) {
    if (isSessionExpiredError(err)) return;
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function listLinkedIdentities(
  account: AccountClientLike | null = appwriteAccount
): Promise<AppwriteIdentityInfo[]> {
  if (!account || typeof account.listIdentities !== 'function') {
    return [];
  }
  try {
    const res = await account.listIdentities();
    const raw = Array.isArray(res?.identities) ? res.identities : [];
    return raw.map((item) => ({
      id: String(item.$id || ''),
      provider: String(item.provider || 'email'),
      providerEmail: String(item.providerEmail || ''),
      createdAt: String(item.$createdAt || ''),
    }));
  } catch {
    return [];
  }
}

export async function disableOwnAppwriteAccount(
  account: AccountClientLike | null = appwriteAccount
): Promise<void> {
  if (!account || typeof account.updateStatus !== 'function') {
    throw new Error('Client-side account deactivation is unavailable in this Appwrite SDK.');
  }
  try {
    await account.updateStatus();
  } catch (err) {
    throw new Error(mapAppwriteAuthError(err));
  }
}

export async function createTransientAccountJwt(
  account: AccountClientLike | null = appwriteAccount
): Promise<string | null> {
  if (!account || typeof account.createJWT !== 'function') {
    return null;
  }
  try {
    const res = await account.createJWT();
    return typeof res?.jwt === 'string' && res.jwt.length > 0 ? res.jwt : null;
  } catch {
    return null;
  }
}

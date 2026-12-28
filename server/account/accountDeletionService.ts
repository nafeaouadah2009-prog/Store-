import { Client, Users } from 'node-appwrite';
import type { AccountDeletionCapability } from '../../src/types/creatorflow';

const DEFAULT_APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const DEFAULT_APPWRITE_PROJECT_ID = '6afc688a003b464d1a91';

export class AccountDeletionError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'AccountDeletionError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ServerAccountDeletionDeps {
  getEnv?: () => {
    endpoint: string;
    projectId: string;
    apiKey: string;
  };
  verifyJwtUser?: (params: {
    endpoint: string;
    projectId: string;
    jwt: string;
  }) => Promise<{ $id: string; email: string; name?: string }>;
  deleteAuthUser?: (params: {
    endpoint: string;
    projectId: string;
    apiKey: string;
    userId: string;
  }) => Promise<void>;
}

function isSafeAppwriteEndpoint(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function readServerAppwriteEnv() {
  const rawEndpoint = (
    process.env.APPWRITE_ENDPOINT ||
    process.env.VITE_APPWRITE_ENDPOINT ||
    DEFAULT_APPWRITE_ENDPOINT
  )
    .trim()
    .replace(/\/+$/, '');
  const rawProjectId = (
    process.env.APPWRITE_PROJECT_ID ||
    process.env.VITE_APPWRITE_PROJECT_ID ||
    DEFAULT_APPWRITE_PROJECT_ID
  ).trim();
  const rawApiKey = (process.env.APPWRITE_API_KEY || '').trim();

  const endpoint = isSafeAppwriteEndpoint(rawEndpoint)
    ? rawEndpoint
    : DEFAULT_APPWRITE_ENDPOINT;

  return {
    endpoint,
    projectId: rawProjectId || DEFAULT_APPWRITE_PROJECT_ID,
    apiKey: rawApiKey,
  };
}

async function defaultVerifyJwtUser(params: {
  endpoint: string;
  projectId: string;
  jwt: string;
}): Promise<{ $id: string; email: string; name?: string }> {
  // Always call the server-configured Appwrite endpoint (never a user-supplied URL)
  const response = await fetch(`${params.endpoint}/account`, {
    method: 'GET',
    headers: {
      'X-Appwrite-Project': params.projectId,
      'X-Appwrite-JWT': params.jwt,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new AccountDeletionError(
      401,
      'INVALID_SESSION_JWT',
      'Unable to verify your active Appwrite session. Please sign in again before deleting your account.'
    );
  }

  const data = (await response.json()) as {
    $id?: string;
    email?: string;
    name?: string;
  };
  if (!data || typeof data.$id !== 'string' || !data.$id) {
    throw new AccountDeletionError(
      401,
      'INVALID_SESSION_USER',
      'Verified Appwrite account identity could not be confirmed.'
    );
  }

  return {
    $id: data.$id,
    email: String(data.email || ''),
    name: typeof data.name === 'string' ? data.name : undefined,
  };
}

async function defaultDeleteAuthUser(params: {
  endpoint: string;
  projectId: string;
  apiKey: string;
  userId: string;
}): Promise<void> {
  const client = new Client()
    .setEndpoint(params.endpoint)
    .setProject(params.projectId)
    .setKey(params.apiKey);
  const users = new Users(client);
  await users.delete({ userId: params.userId });
}

export function createServerAccountDeletionService(deps?: ServerAccountDeletionDeps) {
  const getEnv = deps?.getEnv ?? readServerAppwriteEnv;
  const verifyJwtUser = deps?.verifyJwtUser ?? defaultVerifyJwtUser;
  const deleteAuthUser = deps?.deleteAuthUser ?? defaultDeleteAuthUser;

  function getCapability(): AccountDeletionCapability {
    const env = getEnv();
    const configured = Boolean(env.apiKey && env.apiKey.length >= 16);
    return {
      serverAccountDeletionConfigured: configured,
      canDeleteOwnedCloudData: true,
      canDisableAccountClientSide: true,
      requiredEnvVars: configured ? [] : ['APPWRITE_API_KEY (with users.write scope)'],
      note: configured
        ? 'Server-side Appwrite account removal is enabled. Deleting your account permanently removes your Appwrite Auth identity after verifying your active session JWT and explicit confirmation.'
        : 'Permanent Appwrite Auth user deletion requires a server-side APPWRITE_API_KEY (with users.write scope) in server environment secrets. Without it, you can still permanently delete all owned cloud workspace records and files from CreatorFlow, and disable your account via Appwrite.',
    };
  }

  async function deleteVerifiedAccount(input: {
    jwt: string;
    confirmEmail: string;
    confirmPhrase: string;
  }): Promise<{ deletedUserId: string; deletedAt: string }> {
    const env = getEnv();
    if (!env.apiKey || env.apiKey.length < 16) {
      throw new AccountDeletionError(
        503,
        'ACCOUNT_DELETION_NOT_CONFIGURED',
        'Server-side Appwrite account deletion is not configured yet. Add APPWRITE_API_KEY (with users.write scope) in server environment variables, or use the owned cloud data cleanup and account deactivation options.'
      );
    }

    const trimmedJwt = (input.jwt || '').trim();
    if (!trimmedJwt) {
      throw new AccountDeletionError(
        401,
        'AUTH_REQUIRED',
        'Missing verified Appwrite session token. Sign in and retry.'
      );
    }

    if ((input.confirmPhrase || '').trim() !== 'DELETE MY ACCOUNT') {
      throw new AccountDeletionError(
        400,
        'CONFIRMATION_REQUIRED',
        'Explicit confirmation phrase "DELETE MY ACCOUNT" is required.'
      );
    }

    const confirmEmail = (input.confirmEmail || '').trim().toLowerCase();
    if (!confirmEmail) {
      throw new AccountDeletionError(
        400,
        'EMAIL_CONFIRMATION_REQUIRED',
        'Please enter your account email address to confirm permanent deletion.'
      );
    }

    // Verify JWT directly against Appwrite to prevent any cross-account deletion
    const verifiedUser = await verifyJwtUser({
      endpoint: env.endpoint,
      projectId: env.projectId,
      jwt: trimmedJwt,
    });

    const verifiedEmail = (verifiedUser.email || '').trim().toLowerCase();
    if (!verifiedEmail || verifiedEmail !== confirmEmail) {
      throw new AccountDeletionError(
        403,
        'EMAIL_MISMATCH',
        'Confirmation email does not match the authenticated account.'
      );
    }

    await deleteAuthUser({
      endpoint: env.endpoint,
      projectId: env.projectId,
      apiKey: env.apiKey,
      userId: verifiedUser.$id,
    });

    return {
      deletedUserId: verifiedUser.$id,
      deletedAt: new Date().toISOString(),
    };
  }

  return {
    getCapability,
    deleteVerifiedAccount,
  };
}

export const serverAccountDeletionService = createServerAccountDeletionService();
